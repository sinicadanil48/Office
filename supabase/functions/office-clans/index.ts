import { resolveOfficeUser } from "../_shared/browser-auth.mjs";
import {canonical,wire,requirement} from "../_shared/elo-wire.mjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const encoder = new TextEncoder();
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" }
});
const asObject = (value: unknown): Record<string, any> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};
const safeInt = (value: unknown, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : fallback;
};
class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}
function cleanText(value: unknown, max: number) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().replace(/\s+/g, " ").slice(0, max);
}
function telegramName(user: Record<string, any>, fallback = "Директор") {
  return String(user.username ? "@" + user.username : user.first_name || fallback).slice(0, 48);
}
function hasFirstOfficeFloor(layout: unknown) {
  const rows = Array.isArray(layout) ? layout : [];
  const meta = asObject(rows.find((row: any) => row?.type === "__meta"));
  const floors = Array.isArray(meta.buildingFloors) ? meta.buildingFloors : [];
  const first = floors.find((floor: any) => Number(floor?.id) === 1);
  if (first && (first.built === true || Number(first.createdAt) > 0)) return true;
  const layouts = asObject(meta.floorLayouts);
  return Array.isArray(layouts["1"]) && layouts["1"].length > 0;
}
async function verifyTelegram(initData: string, botToken: string) {
  if (!initData || !botToken) throw new HttpError("Telegram authentication is not configured", 503);
  if (initData.length > 12000) throw new HttpError("Telegram authentication payload is too large", 413);
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash") || "";
  const authDate = safeInt(params.get("auth_date"), 0);
  const nowSeconds = Date.now() / 1000;
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash) ||
      !authDate || nowSeconds - authDate > 86400 || authDate - nowSeconds > 60) {
    throw new HttpError("Telegram session expired. Reopen the game from Telegram.", 401);
  }
  params.delete("hash");
  const checkString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => key + "=" + value).join("\n");
  const material = await crypto.subtle.importKey("raw", encoder.encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", material, encoder.encode(botToken));
  const hmacKey = await crypto.subtle.importKey("raw", secret,
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, encoder.encode(checkString)));
  const expected = [...signature].map(byte => byte.toString(16).padStart(2, "0")).join("");
  if (expected.length !== receivedHash.length) throw new HttpError("Invalid Telegram signature", 401);
  let difference = 0;
  for (let index = 0; index < expected.length; index++) difference |= expected.charCodeAt(index) ^ receivedHash.charCodeAt(index);
  if (difference !== 0) throw new HttpError("Invalid Telegram signature", 401);
  const rawUser = params.get("user");
  if (!rawUser) throw new HttpError("Telegram user is missing", 401);
  let user: Record<string, any>;
  try { user = JSON.parse(rawUser); } catch { throw new HttpError("Invalid Telegram user payload", 401); }
  if (!user?.id || !/^\d+$/.test(String(user.id))) throw new HttpError("Telegram user id is invalid", 401);
  return user;
}
function toClanCard(row: Record<string, any>, includeMemberIds = false, clientVersion = 1) {
  const nested = Array.isArray(row.office_clan_members) ? row.office_clan_members : [];
  const memberCount = nested.length;
  const ratings = nested.map((m: any) => canonical(m?.elo,m?.elo_version));
  const rating = ratings.length ? Math.round(ratings.reduce((a: number,b: number)=>a+b,0)/ratings.length) : 0;
  const level = Number(row.level) || 1;
  const treasury = Number(row.treasury) || 0;
  const memberPower = nested.reduce((sum: number, m: any) =>
    sum + (canonical(m?.elo,m?.elo_version)+1000) * 20 + (Number(m?.contribution_points) || 0) * 2, 0);
  const members = nested.map((m: any) => ({
    ...(includeMemberIds ? { id: String(m.player_id || "") } : {}), username: String(m.username || "@акционер"),
    role: String(m.role || "member"), elo: wire(m.elo,m.elo_version,clientVersion),
    contribution_points: Number(m.contribution_points) || 0,
    weekly_treasury_contribution: Number(m.weekly_treasury_contribution) || 0,
    last_seen_at: m.last_seen_at || null
  }));
  return {
    id: String(row.id), name: row.name, tag: row.tag, color: row.color, emblem: row.emblem,
    description: row.description || "", entry_type: row.entry_type || "open",
    min_elo: requirement(row.min_elo,row.elo_version,clientVersion), min_prestige: Number(row.min_prestige) || 0,
    min_level: Number(row.min_level) || 0, treasury: Number(row.treasury) || 0,
    xp: Number(row.xp) || 0, level: Number(row.level) || 1, rating:wire(rating,2,clientVersion),
    member_count: memberCount,
    members,
    power: memberPower + level * 2500 + Math.floor(treasury / 40),
    created_at: row.created_at
  };
}
async function loadOverview(admin: any, playerId: string, playerRow: Record<string, any>, username: string, clientVersion = 1) {
  const { data: member, error: memberError } = await admin.from("office_clan_members")
    .select("*").eq("player_id", playerId).maybeSingle();
  if (memberError) throw memberError;
  const clanId = member?.clan_id || null;
  if (member) {
    const { error } = await admin.from("office_clan_members").update({ last_seen_at: new Date().toISOString() })
      .eq("player_id", playerId);
    if (error) throw error;
  }
  const [clanResult, membersResult, clansResult, territoriesResult, messagesResult, eventsResult,
    applicationsResult, invitationsResult, profileResult] = await Promise.all([
    clanId ? admin.from("office_clans").select("*").eq("id", clanId).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    clanId ? admin.from("office_clan_members").select("*").eq("clan_id", clanId)
      .order("contribution_points", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    admin.from("office_clans")
      .select("id,name,tag,color,emblem,description,entry_type,elo_version,min_elo,min_prestige,min_level,treasury,xp,level,created_at,office_clan_members(player_id,username,role,elo,elo_version,contribution_points,last_seen_at,weekly_treasury_contribution)")
      .order("updated_at", { ascending: false }).limit(80),
    admin.from("office_territories").select("*").order("id"),
    clanId ? admin.from("office_clan_messages").select("id,player_id,username,message,created_at")
      .eq("clan_id", clanId).order("created_at", { ascending: false }).limit(40)
      : Promise.resolve({ data: [], error: null }),
    clanId ? admin.from("office_clan_events").select("id,actor_player_id,actor_username,kind,message,metadata,created_at")
      .eq("clan_id", clanId).order("created_at", { ascending: false }).limit(50)
      : Promise.resolve({ data: [], error: null }),
    clanId && ["president","vice"].includes(String(member?.role))
      ? admin.from("office_clan_applications").select("*").eq("clan_id", clanId)
        .eq("status", "pending").order("created_at", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    !clanId ? admin.from("office_clan_invitations")
      .select("id,clan_id,invited_by,created_at,expires_at,office_clans(id,name,tag,color,emblem,level,treasury,xp,elo_version,min_elo,min_prestige)")
      .eq("target_player_id", playerId).eq("status", "pending").gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    admin.from("tower_battle_live_profiles")
      .select("rating,elo_version,battles,wins,streak,updated_at").eq("player_id", playerId).maybeSingle()
  ]);
  for (const result of [clanResult,membersResult,clansResult,territoriesResult,messagesResult,
    eventsResult,applicationsResult,invitationsResult,profileResult]) {
    if (result.error) throw result.error;
  }
  const currentMembers = membersResult.data || [];
  const profile = profileResult.data || { rating: 1000, battles: 0, wins: 0, streak: 0, updated_at: null };
  const lastActivity = Date.parse(profile.updated_at || "");
  const freshActivity = Number.isFinite(lastActivity) && Date.now() - lastActivity <= 30 * 60 * 1000;
  const canContribute = !!member && freshActivity && Number(profile.battles || 0) > Number(member.last_battle_count || 0);
  const clans = (clansResult.data || []).map((row: any) => toClanCard(row,false,clientVersion));
  if (clanResult.data && !clans.some((clan: any) => clan.id === String(clanResult.data.id))) {
    clans.unshift(toClanCard({ ...clanResult.data, office_clan_members: currentMembers },false,clientVersion));
  }
  const currentClan = clanResult.data ? toClanCard({
    ...clanResult.data,
    office_clan_members: currentMembers
  }, true,clientVersion) : null;
  const onlineCutoff = Date.now() - 120000;
  const normalizedMembers = currentMembers.map((row: any) => ({
    ...row, elo:wire(row.elo,row.elo_version,clientVersion),
    online: Date.parse(row.last_seen_at || "") >= onlineCutoff,
    treasury_contribution: Number(row.weekly_treasury_contribution) || 0
  }));
  const invitations = (invitationsResult.data || []).map((row: any) => ({
    id: row.id, clan_id: row.clan_id,
    invited_by: "Руководство клана", created_at: row.created_at, clan: row.office_clans ? {...row.office_clans,min_elo:requirement(row.office_clans.min_elo,row.office_clans.elo_version,clientVersion)}:null
  }));
  return {
    eloVersion:clientVersion,
    unlocked: hasFirstOfficeFloor(playerRow.layout),
    balance: Number(playerRow.balance) || 0,
    player: {
      id: playerId, username, rating: wire(profile.rating,profile.elo_version,clientVersion),
      prestige: Number(playerRow.prestige) || 0
    },
    activity: {
      rating: wire(profile.rating,profile.elo_version,clientVersion), battles: Number(profile.battles) || 0,
      wins: Number(profile.wins) || 0, streak: Number(profile.streak) || 0,
      updatedAt: profile.updated_at || null, fresh: freshActivity, canContribute
    },
    member: member ? {...member,elo:wire(member.elo,member.elo_version,clientVersion)}:null,
    clan: currentClan,
    members: normalizedMembers,
    clans,
    territories: territoriesResult.data || [],
    applications: (applicationsResult.data || []).map((app: any) => ({
      id: app.id, username: app.username, elo: wire(app.elo,app.elo_version,clientVersion), prestige: app.prestige,
      level: app.level, created_at: app.created_at
    })),
    invitations,
    events: (eventsResult.data || []).map((evt: any) => ({
      id: evt.id, actor_username: evt.actor_username, kind: evt.kind,
      message: evt.message, metadata: evt.metadata, created_at: evt.created_at
    })).reverse(),
    messages: (messagesResult.data || []).reverse()
  };
}
Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const raw = await request.text();
    if (raw.length > 20000) throw new HttpError("Request body is too large", 413);
    let body: Record<string, any>;
    try { body = JSON.parse(raw); } catch { throw new HttpError("Invalid JSON request", 400); }
    const env = Deno.env;
    const url = env.get("SUPABASE_URL") || "";
    const serviceKey = env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const botToken = env.get("TELEGRAM_BOT_TOKEN") || "";
    if (!url || !serviceKey || !botToken) throw new HttpError("Office clan server is not configured", 503);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const telegramUser = (typeof body.browserAccessToken==="string"&&body.browserAccessToken ? await resolveOfficeUser(admin,body,env.get("OFFICE_BROWSER_AUTH_ENABLED")==="true",(raw:string)=>verifyTelegram(raw,botToken),HttpError) : await verifyTelegram(String(body.initData || ""), botToken));
    const playerId = String(telegramUser.id);
    const username = telegramName(telegramUser);
    const { data: playerRow, error: playerError } = await admin.from("players")
      .select("id,username,balance,prestige,layout,mode").eq("id", playerId).maybeSingle();
    if (playerError) throw playerError;
    if (!playerRow) throw new HttpError("Cloud profile not found. Save your game and reopen the clan panel.", 409);

    const action = String(body.action || "overview");
    const floorRequired = new Set([
      "create","join","request_join","invite","respond_invitation","review_application",
      "update_settings","donate","contribute","fortify"
    ]);
    if (floorRequired.has(action) && !hasFirstOfficeFloor(playerRow.layout)) {
      throw new HttpError("first_floor_required", 403);
    }
    let result: any = null;
    if (action === "overview") {
      const now = new Date().toISOString();
      const { error } = await admin.from("office_territories").update({
        challenger_clan_id: null, attack_score: 0, defense_score: 0,
        war_started_at: null, war_ends_at: null
      }).not("war_ends_at", "is", null).lte("war_ends_at", now);
      if (error) throw error;
      const { error: fortificationError } = await admin.from("office_territories").update({
        fortification_bonus: 0, fortified_until: null
      }).not("fortified_until", "is", null).lte("fortified_until", now);
      if (fortificationError) throw fortificationError;
    } else if (action === "create") {
      const name = cleanText(body.name, 36);
      const tag = cleanText(body.tag, 4).toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (name.length < 3 || !/^[A-Z0-9]{3,4}$/.test(tag)) throw new HttpError("invalid_name_or_tag", 400);
      const { data, error } = await admin.rpc("office_clan_create_elo", {
        p_client_elo_version: Number(body.clientEloVersion)===2?2:1,
        p_player_id: playerId, p_username: username, p_name: name, p_tag: tag,
        p_color: String(body.color || "#4ec5c1"), p_emblem: cleanText(body.emblem || "◈", 3),
        p_min_elo: Math.max(0, Math.min(5000, safeInt(body.minElo,Number(body.clientEloVersion)===2?0:1000))),
        p_min_prestige: Math.max(0, safeInt(body.minPrestige)),
        p_description: cleanText(body.description, 240),
        p_entry_type: ["open","request","closed"].includes(String(body.entryType)) ? String(body.entryType) : "open"
      });
      if (error) throw new HttpError(error.message || "clan_create_failed", 400);
      const minLevel = Math.max(0, Math.min(5, safeInt(body.minLevel)));
      if (minLevel > 0) {
        const { error: levelError } = await admin.rpc("office_clan_settings_elo", {
          p_client_elo_version: Number(body.clientEloVersion)===2?2:1,
          p_player_id: playerId, p_description: null, p_entry_type: null,
          p_min_elo: null, p_min_prestige: null, p_min_level: minLevel,
          p_color: null, p_emblem: null
        });
        if (levelError) throw new HttpError(levelError.message || "clan_level_requirement_failed", 400);
      }
      result = data;
    } else if (action === "join") {
      const { data, error } = await admin.rpc("office_clan_join", {
        p_player_id: playerId, p_username: username, p_clan_id: String(body.clanId || "")
      });
      if (error) throw new HttpError(error.message || "clan_join_failed", 400);
      result = data;
    } else if (action === "request_join") {
      const { data, error } = await admin.rpc("office_clan_request_join", {
        p_player_id: playerId, p_username: username, p_clan_id: String(body.clanId || "")
      });
      if (error) throw new HttpError(error.message || "clan_application_failed", 400);
      result = data;
    } else if (action === "invite") {
      const target = String(body.targetPlayerId || "").trim();
      if (!/^\d{5,20}$/.test(target)) throw new HttpError("invalid_telegram_id", 400);
      const { data, error } = await admin.rpc("office_clan_invite", {
        p_actor_player_id: playerId, p_target_player_id: target
      });
      if (error) throw new HttpError(error.message || "clan_invite_failed", 400);
      result = data;
    } else if (action === "respond_invitation") {
      const { data, error } = await admin.rpc("office_clan_respond_invitation", {
        p_player_id: playerId, p_invitation_id: String(body.invitationId || ""),
        p_accept: body.accept === true
      });
      if (error) throw new HttpError(error.message || "invitation_response_failed", 400);
      result = data;
    } else if (action === "review_application") {
      const { data, error } = await admin.rpc("office_clan_review_application", {
        p_actor_player_id: playerId, p_application_id: String(body.applicationId || ""),
        p_decision: body.decision === "approve" ? "approve" : "reject"
      });
      if (error) throw new HttpError(error.message || "application_review_failed", 400);
      result = data;
    } else if (action === "update_settings") {
      const { data, error } = await admin.rpc("office_clan_settings_elo", {
          p_client_elo_version: Number(body.clientEloVersion)===2?2:1,
        p_player_id: playerId,
        p_description: body.description === undefined ? null : cleanText(body.description, 240),
        p_entry_type: body.entryType === undefined ? null : String(body.entryType),
        p_min_elo: body.minElo === undefined ? null : Math.max(0, Math.min(5000, safeInt(body.minElo))),
        p_min_prestige: body.minPrestige === undefined ? null : Math.max(0, safeInt(body.minPrestige)),
        p_min_level: body.minLevel === undefined ? null : Math.max(0, safeInt(body.minLevel)),
        p_color: body.color === undefined ? null : String(body.color),
        p_emblem: body.emblem === undefined ? null : cleanText(body.emblem, 3)
      });
      if (error) throw new HttpError(error.message || "clan_settings_failed", 400);
      result = data;
    } else if (action === "donate") {
      const amount = safeInt(body.amount);
      const { data, error } = await admin.rpc("office_clan_donate", {
        p_player_id: playerId, p_amount: amount
      });
      if (error) throw new HttpError(error.message || "clan_donation_failed", 400);
      result = data;
    } else if (action === "leave") {
      const { data, error } = await admin.rpc("office_clan_leave", { p_player_id: playerId });
      if (error) throw new HttpError(error.message || "clan_leave_failed", 400);
      result = data;
    } else if (action === "chat") {
      const message = cleanText(body.message, 180);
      const { data, error } = await admin.rpc("office_clan_send_message", {
        p_player_id: playerId, p_message: message
      });
      if (error) throw new HttpError(error.message || "chat_failed", 400);
      result = data;
    } else if (action === "set_role") {
      const role = String(body.role || "member");
      const { data, error } = await admin.rpc("office_clan_set_role", {
        p_player_id: playerId, p_target_player_id: String(body.targetPlayerId || ""),
        p_role: role === "shareholder" ? "member" : role
      });
      if (error) throw new HttpError(error.message || "role_update_failed", 400);
      result = data;
    } else if (action === "transfer_leadership") {
      const { data, error } = await admin.rpc("office_clan_transfer_leadership", {
        p_player_id: playerId, p_target_player_id: String(body.targetPlayerId || "")
      });
      if (error) throw new HttpError(error.message || "leadership_transfer_failed", 400);
      result = data;
    } else if (action === "remove_member") {
      const { data, error } = await admin.rpc("office_clan_remove_member", {
        p_player_id: playerId, p_target_player_id: String(body.targetPlayerId || "")
      });
      if (error) throw new HttpError(error.message || "member_remove_failed", 400);
      result = data;
    } else if (action === "contribute") {
      const { data, error } = await admin.rpc("office_clan_contribute", {
        p_player_id: playerId, p_territory_id: String(body.territoryId || "")
      });
      if (error) throw new HttpError(error.message || "territory_contribution_failed", 400);
      result = data;
    } else if (action === "fortify") {
      const { data, error } = await admin.rpc("office_clan_fortify", {
        p_player_id: playerId, p_territory_id: String(body.territoryId || "")
      });
      if (error) throw new HttpError(error.message || "territory_fortification_failed", 400);
      result = data;
    } else {
      throw new HttpError("Unknown clan action", 400);
    }
    const { data: latestPlayer, error: latestPlayerError } = await admin.from("players")
      .select("id,username,balance,prestige,layout,mode").eq("id", playerId).maybeSingle();
    if (latestPlayerError) throw latestPlayerError;
    if (!latestPlayer) throw new HttpError("Cloud profile not found after clan action", 409);
    const overview = await loadOverview(admin, playerId, latestPlayer, username,Number(body.clientEloVersion)===2?2:1);
    return json({ ok: true, result, ...overview });
  } catch (error) {
    console.error("Office clan function error", error);
    const message = error instanceof Error ? error.message : "Unexpected Office clan server error";
    const status = error instanceof HttpError ? error.status : 400;
    return json({ error: message }, status);
  }
});