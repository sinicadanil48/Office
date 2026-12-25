import { resolveOfficeUser } from "../_shared/browser-auth.mjs";
import {canonical,delta,profile as canonicalProfile} from "../_shared/elo-wire.mjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const ATTACKS = new Set(["assault", "breach", "precision", "disruption"]);
const DEFENCES = new Set(["balanced", "adaptive", "bastion", "counter"]);
const SPECIALIZATIONS = new Set(["vanguard", "bastion", "engineer"]);
const ABILITIES: Record<string, string> = { vanguard: "overdrive", bastion: "fortify", engineer: "emp" };
const VALID_ABILITIES = new Set(["none", "overdrive", "fortify", "emp"]);
const encoder = new TextEncoder();

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify({ ...Object(data), eloVersion: 2 }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}
function safeNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}
function asObject(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};
}
function extractMeta(layout: unknown) {
  const list = Array.isArray(layout) ? layout : [];
  return asObject(list.find((item: any) => item && item.type === "__meta"));
}
function computePower(record: Record<string, any>, liveWins = 0) {
  const meta = extractMeta(record.layout);
  const legacy = Array.isArray(record.layout) ? record.layout.filter((item: any) => item && item.type !== "__meta" && item.type !== "boss") : [];
  const layouts = asObject(meta.floorLayouts);
  const objects = Object.keys(layouts).length
    ? Object.values(layouts).flatMap((items: any) => Array.isArray(items) ? items : []).filter((item: any) => item && item.type !== "__meta" && item.type !== "boss")
    : legacy;
  const floors = Math.min(20, Array.isArray(meta.buildingFloors)
    ? meta.buildingFloors.filter((floor: any) => Number(floor?.id) > 0 && floor?.built !== false).length
    : Object.keys(layouts).filter((id) => Number(id) > 0).length);
  const progress = (Array.isArray(meta.developmentProgress) ? meta.developmentProgress : []).slice(0, 100);
  const techIds = ["it","media","agency","trade","invest","itservice","itdev","itinfra","itsec","mediaads","mediastudio","agencyteam","agencylarge","trademarket","investportfolio"];
  const branchIds = ["it","media","agency","trade","invest"];
  const advancedTypes = new Set(["server","sysadmin","itservice","itdev","itinfra","itsec","agency_studio","agency_project","agency_contract_hub","media_ads","media_studio","trade_terminal","invest_terminal","ceo"]);
  const business = asObject(meta.businessBonus);
  const agencyStaff = Array.isArray(business.agencyStaff) ? business.agencyStaff : [];
  const branchStaff = Array.isArray(business.branchOps?.staff) ? business.branchOps.staff : [];
  const employees = Math.min(200, [...agencyStaff, ...branchStaff].filter((person: any) => person && person.hired !== false && person.assigned !== false).length);
  const upgradeLevels = Math.min(1000, objects.reduce((sum: number, item: any) => sum + Math.max(0, Math.min(20, (Number(item.level) || 1) - 1)), 0));
  const upgradedObjects = Math.min(500, objects.filter((item: any) => (Number(item.level) || 1) > 1).length);
  const upgradedAdvanced = Math.min(500, objects.filter((item: any) => advancedTypes.has(item.type)).length);
  const prestige = Math.max(0, safeNumber(record.prestige));
  const income = Math.max(0, safeNumber(record.income));
  const security = Math.min(100, objects.filter((item: any) => item.type === "security" || item.type === "itsec").length);
  const desks = Math.min(200, objects.filter((item: any) => item.type === "desk").length);
  const technology = Math.min(100, progress.filter((id: string) => techIds.includes(id)).length);
  const branches = branchIds.filter((id) => progress.includes(id)).length;
  const incomeScore = Math.min(58, Math.log1p(income) * 5.2);
  const attack = Math.round(
    80 + Math.min(145, Math.sqrt(prestige) * 1.8) + incomeScore + floors * 11 + desks * 5.5 +
    technology * 9 + progress.length * 3.15 + technology * 2.4 + branches * 4 +
    upgradeLevels * 2.35 + upgradedObjects * 1.1 + upgradedAdvanced * 4.4 + employees * 1.35 +
    Math.min(35, safeNumber(liveWins)) * 0.8 + Math.min(180, objects.length) * 0.18
  );
  const defense = Math.round(
    82 + Math.min(115, Math.sqrt(prestige) * 1.52) + floors * 14 + security * 23 + desks * 1.35 +
    technology * 6.2 + progress.length * 2.35 + technology * 2 + branches * 4.6 +
    upgradeLevels * 1.85 + upgradedObjects * 1.35 + upgradedAdvanced * 3.1 + employees * 1.1 +
    Math.min(35, safeNumber(liveWins)) * 0.6 + Math.min(180, objects.length) * 0.32
  );
  const overall = Math.round((attack + defense) / 2 + incomeScore * 0.18);
  return { attack, defense, overall };
}
async function verifyTelegram(initData: string, botToken: string) {
  if (!initData || !botToken) throw new Error("Telegram authentication is not configured");
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash") || "";
  const authDate = safeNumber(params.get("auth_date"), 0);
  const nowSeconds = Date.now() / 1000;
  if (!receivedHash || !authDate || nowSeconds - authDate > 86400 || authDate - nowSeconds > 60) {
    throw new Error("Telegram session expired. Reopen the game from Telegram.");
  }
  params.delete("hash");
  const checkString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => key + "=" + value).join("\n");
  const keyMaterial = await crypto.subtle.importKey("raw", encoder.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", keyMaterial, encoder.encode(botToken));
  const hmacKey = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, encoder.encode(checkString)));
  const expectedHash = [...signature].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  if (expectedHash.length !== receivedHash.length) throw new Error("Invalid Telegram signature");
  let difference = 0;
  for (let index = 0; index < expectedHash.length; index++) difference |= expectedHash.charCodeAt(index) ^ receivedHash.charCodeAt(index);
  if (difference !== 0) throw new Error("Invalid Telegram signature");
  const userRaw = params.get("user");
  if (!userRaw) throw new Error("Telegram user is missing");
  const user = JSON.parse(userRaw);
  if (!user?.id) throw new Error("Telegram user id is missing");
  return user;
}
function publicMatch(row: Record<string, any>, playerId: string, profile?: Record<string, any>) {
  const isOne = row.player_one_id === playerId;
  const roundKey = String(row.current_round);
  const actions = asObject(asObject(row.round_actions)[roundKey]);
  const opponentId = isOne ? row.player_two_id : row.player_one_id;
  return {
    id: row.id,
    status: row.status,
    you: isOne ? "one" : "two",
    currentRound: row.current_round,
    deadlineAt: row.round_deadline_at,
    combatState: row.combat_state || null,
    playerOne: { name: row.player_one_name, power: row.player_one_power, rating: canonical(row.player_one_rating,row.elo_version), specialization: SPECIALIZATIONS.has(row.player_one_loadout?.specialization) ? row.player_one_loadout.specialization : "vanguard" },
    playerTwo: { name: row.player_two_name, power: row.player_two_power, rating: canonical(row.player_two_rating,row.elo_version), specialization: SPECIALIZATIONS.has(row.player_two_loadout?.specialization) ? row.player_two_loadout.specialization : "vanguard" },
    playerOneScore: row.player_one_score,
    playerTwoScore: row.player_two_score,
    roundResults: (row.round_results || []).map((round: Record<string, any>) => {
      const winnerId = round.winner_id;
      const clean = { ...round, winner: winnerId === row.player_one_id ? "one" : "two" };
      delete clean.winner_id;
      return clean;
    }),
    mySubmitted: Boolean(actions[playerId]),
    opponentSubmitted: Boolean(actions[opponentId]),
    winner: row.winner_id === row.player_one_id ? "one" : row.winner_id === row.player_two_id ? "two" : null,
    myRatingDelta: isOne ? delta(row.player_one_rating,row.player_one_rating_delta,row.elo_version) : delta(row.player_two_rating,row.player_two_rating_delta,row.elo_version),
    opponentRatingDelta: isOne ? delta(row.player_two_rating,row.player_two_rating_delta,row.elo_version) : delta(row.player_one_rating,row.player_one_rating_delta,row.elo_version),
    profile: canonicalProfile(profile)
  };
}
async function publishMatch(admin: any, match: Record<string, any>, userIds: string[]) {
  const channel = admin.channel("tower-battle:" + match.id);
  try {
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, 2500);
      channel.subscribe((status: string) => {
        if (status === "SUBSCRIBED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          clearTimeout(timeout);
          resolve();
        }
      });
    });
    const payload = {
      type: "broadcast",
      event: "state",
      payload: { match_id: match.id, status: match.status, current_round: match.current_round }
    };
    await channel.send(payload);
  } catch (error) {
    console.warn("Battle broadcast failed", error);
  } finally {
    try { await admin.removeChannel(channel); } catch { /* Broadcast is best-effort; clients poll as fallback. */ }
  }
}
Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await request.json();
    const env = Deno.env;
    const url = env.get("SUPABASE_URL") || "";
    const serviceKey = env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const botToken = env.get("TELEGRAM_BOT_TOKEN") || "";
    if (!url || !serviceKey || !botToken) return json({ error: "Live PvP server is not configured" }, 503);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const telegramUser = (typeof body.browserAccessToken==="string"&&body.browserAccessToken ? await resolveOfficeUser(admin,body,env.get("OFFICE_BROWSER_AUTH_ENABLED")==="true",(raw:string)=>verifyTelegram(raw,botToken)) : await verifyTelegram(String(body.initData || ""), botToken));
    const playerId = String(telegramUser.id);
    const { data: playerRow, error: playerError } = await admin.from("players")
      .select("id,username,income,prestige,layout,mode")
      .eq("id", playerId).maybeSingle();
    if (playerError) throw playerError;
    if (!playerRow) return json({ error: "Cloud profile not found. Save your game and try again." }, 409);
    // The old client-side ELO was not tamper-resistant; the live league starts from a clean server-owned zero rating.
    const initialRating = 0;
    const username = String(telegramUser.username ? "@" + telegramUser.username : telegramUser.first_name || playerRow.username || "Директор");

    const action = String(body.action || "");
    if (action === "profile") {
      const { data: profile, error } = await admin.rpc("tower_battle_get_profile", { p_player_id: playerId, p_username: username, p_initial_rating: initialRating });
      if (error) throw error;
      const { data: activeMatch, error: matchError } = await admin.from("tower_battle_live_matches")
        .select("*")
        .eq("status", "active")
        .or("player_one_id.eq." + playerId + ",player_two_id.eq." + playerId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (matchError) throw matchError;
      if (activeMatch) {
        const { data: freshState, error: stateError } = await admin.rpc("tower_battle_get_match_state", {
          p_match_id: activeMatch.id,
          p_player_id: playerId
        });
        if (stateError) throw stateError;
        return json({ profile: canonicalProfile(profile), match: publicMatch(freshState, playerId, profile) });
      }
      return json({ profile: canonicalProfile(profile), match: null });
    }
    if (action === "leaderboard") {
      const cutoff = new Date(Date.now() - 14 * 86400000).toISOString();
      const { data: competitors, error: competitorError } = await admin.from("players")
        .select("id,username,income,prestige,layout,updated_at")
        .eq("mode", "compete")
        .gte("updated_at", cutoff)
        .order("updated_at", { ascending: false })
        .limit(500);
      if (competitorError) throw competitorError;
      const ids = (competitors || []).map((item: any) => String(item.id));
      const { data: profiles, error: profileError } = ids.length
        ? await admin.from("tower_battle_live_profiles")
          .select("player_id,rating,elo_version,wins,losses,battles,streak,best_streak,season_points,updated_at")
          .in("player_id", ids)
        : { data: [], error: null };
      if (profileError) throw profileError;
      const byId = new Map((profiles || []).map((item: any) => [String(item.player_id), item]));
      const rows = (competitors || []).map((item: any) => {
        const profile: any = byId.get(String(item.id)) || {};
        return {
          player_id: String(item.id),
          username: String(item.username || "Директор"),
          rating: canonical(profile.rating,profile.elo_version),
          wins: Number(profile.wins) || 0,
          losses: Number(profile.losses) || 0,
          battles: Number(profile.battles) || 0,
          power: computePower(item, Number(profile.wins) || 0),
          updated_at: item.updated_at
        };
      }).sort((a: any, b: any) => b.rating - a.rating || Date.parse(b.updated_at) - Date.parse(a.updated_at)).slice(0, 50);
      return json({ players: rows });
    }

    if (action === "join") {
      if (playerRow.mode !== "compete") return json({ error: "Enable competitive mode before joining the live league." }, 403);
      const { data: liveProfile, error: liveProfileError } = await admin.rpc("tower_battle_get_profile", { p_player_id: playerId, p_username: username, p_initial_rating: initialRating });
      if (liveProfileError) throw liveProfileError;
      const power = computePower(playerRow, Number(liveProfile?.wins) || 0);
      const meta = extractMeta(playerRow.layout);
      const saved = asObject(meta.towerBattle);
      const loadout = {
        attack: ATTACKS.has(saved.tactic) ? saved.tactic : "assault",
        defense: DEFENCES.has(saved.defenseTactic) ? saved.defenseTactic : "bastion",
        specialization: SPECIALIZATIONS.has(saved.specialization) ? saved.specialization : "vanguard"
      };
      const { data, error } = await admin.rpc("tower_battle_join_queue", {
        p_player_id: playerId,
        p_username: username,
        p_initial_rating: initialRating,
        p_power: power,
        p_loadout: loadout
      });
      if (error) throw error;
      if (data?.status === "matched") {
        const { data: row, error: stateError } = await admin.rpc("tower_battle_get_match_state", { p_match_id: data.match_id, p_player_id: playerId });
        if (stateError) throw stateError;
        const state = publicMatch(row, playerId);
        await publishMatch(admin, row, [row.player_one_id, row.player_two_id]);
        return json({ status: "matched", match: state });
      }
      return json({ status: "waiting", rating: canonical(data?.rating,data?.elo_version) });
    }
    if (action === "queue_status") {
      const { data, error } = await admin.rpc("tower_battle_queue_status", { p_player_id: playerId });
      if (error) throw error;
      if (data?.status === "matched") {
        const { data: row, error: stateError } = await admin.rpc("tower_battle_get_match_state", { p_match_id: data.match_id, p_player_id: playerId });
        if (stateError) throw stateError;
        return json({ status: "matched", match: publicMatch(row, playerId) });
      }
      return json(data || { status: "idle" });
    }
    if (action === "cancel") {
      const { data, error } = await admin.rpc("tower_battle_cancel_queue", { p_player_id: playerId });
      if (error) throw error;
      if (data?.status === "matched") {
        const { data: row, error: stateError } = await admin.rpc("tower_battle_get_match_state", { p_match_id: data.match_id, p_player_id: playerId });
        if (stateError) throw stateError;
        return json({ status: "matched", match: publicMatch(row, playerId) });
      }
      return json(data || { status: "cancelled" });
    }
    if (action === "state") {
      const { data, error } = await admin.rpc("tower_battle_tick", {
        p_match_id: String(body.matchId || ""),
        p_player_id: playerId,
        p_ability: null
      });
      if (error) throw error;
      const { data: profile, error: profileError } = await admin.rpc("tower_battle_get_profile", { p_player_id: playerId, p_username: username, p_initial_rating: initialRating });
      if (profileError) throw profileError;
      return json({ match: publicMatch(data, playerId, profile) });
    }
    if (action === "ability") {
      const ability = String(body.ability || "");
      if (!["volley", "shield", "emp"].includes(ability)) return json({ error: "Choose a valid active combat ability." }, 400);
      const { data, error } = await admin.rpc("tower_battle_tick", {
        p_match_id: String(body.matchId || ""),
        p_player_id: playerId,
        p_ability: ability
      });
      if (error) throw error;
      const { data: profile, error: profileError } = await admin.rpc("tower_battle_get_profile", { p_player_id: playerId, p_username: username, p_initial_rating: initialRating });
      if (profileError) throw profileError;
      const state = publicMatch(data, playerId, profile);
      if (data.status === "completed") await publishMatch(admin, data, [data.player_one_id, data.player_two_id]);
      return json({ match: state });
    }
    if (action === "submit") {
      if (!ATTACKS.has(body.attack) || !DEFENCES.has(body.defense)) return json({ error: "Choose a valid attack and defence doctrine." }, 400);
      const ability = String(body.ability || "none");
      if (!VALID_ABILITIES.has(ability)) return json({ error: "Choose a valid corporation ability." }, 400);
      const { data: activeMatch, error: activeMatchError } = await admin.from("tower_battle_live_matches")
        .select("player_one_id,player_two_id,player_one_loadout,player_two_loadout")
        .eq("id", String(body.matchId || ""))
        .eq("status", "active")
        .maybeSingle();
      if (activeMatchError) throw activeMatchError;
      if (!activeMatch) return json({ error: "Match is not active." }, 409);
      if (playerId !== activeMatch.player_one_id && playerId !== activeMatch.player_two_id) return json({ error: "Player is not part of this match." }, 403);
      const myLoadout = playerId === activeMatch.player_one_id ? activeMatch.player_one_loadout : activeMatch.player_two_loadout;
      const specialization = SPECIALIZATIONS.has(myLoadout?.specialization) ? myLoadout.specialization : "vanguard";
      if (ability !== "none" && ABILITIES[specialization] !== ability) return json({ error: "This ability does not belong to your corporation specialization." }, 400);
      const { data, error } = await admin.rpc("tower_battle_submit_action", {
        p_match_id: String(body.matchId || ""),
        p_player_id: playerId,
        p_round: Number(body.round),
        p_attack: body.attack,
        p_defense: body.defense,
        p_ability: ability
      });
      if (error) throw error;
      const { data: profile, error: profileError } = await admin.rpc("tower_battle_get_profile", { p_player_id: playerId, p_username: username, p_initial_rating: initialRating });
      if (profileError) throw profileError;
      const state = publicMatch(data, playerId, profile);
      if (data.status === "completed" || data.round_results?.length) {
        await publishMatch(admin, data, [data.player_one_id, data.player_two_id]);
      }
      return json({ match: state });
    }
    return json({ error: "Unknown live battle action" }, 400);
  } catch (error) {
    console.error("Tower battle function error", error);
    return json({ error: error instanceof Error ? error.message : "Unexpected live battle server error" }, 400);
  }
});
