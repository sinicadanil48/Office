import { resolveOfficeUser } from "../_shared/browser-auth.mjs";
import { executeAtlasCommand, executeAtlasPassive } from "./atlas-command.mjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const encoder = new TextEncoder();
const PLAYER_FIELDS = "id,username,balance,income,prestige,mode,layout,updated_at";

class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

function asObject(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, any>
    : {};
}

function safeNumber(value: unknown, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(9_000_000_000_000_000, number)) : fallback;
}

async function verifyTelegram(initData: string, botToken: string) {
  if (!initData || !botToken) throw new HttpError("Telegram authentication is not configured", 503);
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash") || "";
  const authDate = safeNumber(params.get("auth_date"), 0);
  const nowSeconds = Date.now() / 1000;

  if (!receivedHash || !authDate || nowSeconds - authDate > 86400 || authDate - nowSeconds > 60) {
    throw new HttpError("Telegram session expired. Reopen the game from Telegram.", 401);
  }

  params.delete("hash");
  const checkString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => key + "=" + value)
    .join("\n");

  const keyMaterial = await crypto.subtle.importKey(
    "raw", encoder.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const secret = await crypto.subtle.sign("HMAC", keyMaterial, encoder.encode(botToken));
  const hmacKey = await crypto.subtle.importKey(
    "raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, encoder.encode(checkString)));
  const expectedHash = [...signature].map((byte) => byte.toString(16).padStart(2, "0")).join("");

  if (expectedHash.length !== receivedHash.length) throw new HttpError("Invalid Telegram signature", 401);
  let difference = 0;
  for (let index = 0; index < expectedHash.length; index++) {
    difference |= expectedHash.charCodeAt(index) ^ receivedHash.charCodeAt(index);
  }
  if (difference !== 0) throw new HttpError("Invalid Telegram signature", 401);

  const userRaw = params.get("user");
  if (!userRaw) throw new HttpError("Telegram user is missing", 401);
  let user: Record<string, any>;
  try {
    user = JSON.parse(userRaw);
  } catch {
    throw new HttpError("Invalid Telegram user payload", 401);
  }
  if (!user?.id) throw new HttpError("Telegram user id is missing", 401);
  return user;
}

function telegramName(user: Record<string, any>) {
  const name = user.username
    ? "@" + String(user.username)
    : String(user.first_name || "Директор");
  return name.slice(0, 48);
}

function nullableRevision(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 2_147_483_647) {
    throw new HttpError("Invalid wallet revision", 400);
  }
  return value;
}

function normalizePlayer(value: unknown, playerId: string, username: string) {
  const source = asObject(value);
  if (String(source.id || "") !== playerId) {
    throw new HttpError("Player identity does not match the Telegram account", 403);
  }
  if (!Array.isArray(source.layout)) throw new HttpError("Invalid player layout", 400);
  if (source.layout.length > 8000) throw new HttpError("Player layout is too large", 413);

  return {
    id: playerId,
    username,
    balance: safeNumber(source.balance, 0),
    income: safeNumber(source.income, 0),
    prestige: safeNumber(source.prestige, 0),
    mode: source.mode === "compete" ? "compete" : "peace",
    layout: source.layout,
    updated_at: new Date().toISOString()
  };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const rawBody = await request.text();
    if (rawBody.length > 2_000_000) throw new HttpError("Request body is too large", 413);

    let body: Record<string, any>;
    try {
      body = JSON.parse(rawBody);
    } catch {
      throw new HttpError("Invalid JSON request", 400);
    }

    const env = Deno.env;
    const url = env.get("SUPABASE_URL") || "";
    const serviceKey = env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const botToken = env.get("TELEGRAM_BOT_TOKEN") || "";
    if (!url || !serviceKey || !botToken) {
      throw new HttpError("Office cloud server is not configured", 503);
    }

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const telegramUser = (typeof body.browserAccessToken==="string"&&body.browserAccessToken ? await resolveOfficeUser(admin,body,env.get("OFFICE_BROWSER_AUTH_ENABLED")==="true",(raw:string)=>verifyTelegram(raw,botToken),HttpError) : await verifyTelegram(String(body.initData || ""), botToken));
    const playerId = String(telegramUser.id);
    const username = telegramName(telegramUser);

    // Change this constant only AFTER the additive schema has been verified.
    // Access and self-enrollment are separate restricted DB switches, default OFF.
    const atlasSchemaReady=true; // additive migration verified; DB feature flags remain OFF.
    const atlasRpc=async (name:string,params:Record<string,unknown>)=>{
      const {data,error}=await admin.rpc(name,params);if(error)throw error;return data;
    };
    const actionName=String(body.action||"");
    const flags=atlasSchemaReady&&(actionName==="load"||actionName.startsWith("atlas-"))?await atlasRpc("office_atlas_features",{}):null;
    const atlasEnabled=atlasSchemaReady&&flags?.access===true;
    const atlasSelfEnroll=atlasEnabled&&flags?.selfEnroll===true;
    const atlasPassive=atlasEnabled&&flags?.passive===true&&(flags.passivePilot==null||flags.passivePilot===playerId);
    const atlasRepo={
      status:(uid:string)=>atlasRpc("office_atlas_status",{p_uid:uid}),
      receipt:(uid:string,id:string,operation:unknown)=>atlasRpc("office_atlas_receipt",{p_uid:uid,p_request_id:id,p_request:operation}),
      commit:(uid:string,id:string,operation:unknown,epoch:number,revision:number,now:number,hall:unknown,delta:number)=>
        atlasRpc("office_atlas_commit",{p_uid:uid,p_request_id:id,p_request:operation,p_expected_epoch:epoch,p_expected_revision:revision,p_server_now:now,p_next_hall:hall,p_delta:delta})
    };

    switch (String(body.action || "")) {
      case "load": {
        const { data: currentPlayer, error } = await admin.from("players")
          .select(PLAYER_FIELDS)
          .eq("id", playerId)
          .maybeSingle();
        if (error) throw error;
        let player = currentPlayer || null;

        // Optional one-time import from the previous project. The legacy anon key
        // is supplied as a server secret and is never sent back to the browser.
        const legacyUrl = env.get("LEGACY_SUPABASE_URL") || "";
        const legacyAnonKey = env.get("LEGACY_SUPABASE_ANON_KEY") || "";
        if (!player && (!telegramUser.browser||telegramUser.linkedTelegram===true) && legacyUrl && legacyAnonKey) {
          try {
            const legacy = createClient(legacyUrl, legacyAnonKey, {
              auth: { persistSession: false, autoRefreshToken: false }
            });
            const { data: legacyPlayer, error: legacyError } = await legacy.from("players")
              .select(PLAYER_FIELDS)
              .eq("id", playerId)
              .maybeSingle();
            if (legacyError) throw legacyError;
            if (legacyPlayer) {
              const migrated = normalizePlayer(legacyPlayer, playerId, username);
              const legacyUpdatedAt = Date.parse(legacyPlayer.updated_at || "");
              if (Number.isFinite(legacyUpdatedAt) && legacyUpdatedAt > 0) {
                migrated.updated_at = new Date(legacyUpdatedAt).toISOString();
              }
              const { data: copiedPlayer, error: copyError } = await admin.from("players")
                .upsert(migrated, { onConflict: "id" })
                .select(PLAYER_FIELDS)
                .single();
              if (copyError) throw copyError;
              player = copiedPlayer;
            }
          } catch (legacyError) {
            // A retired legacy project must not prevent a new/local player from playing.
            console.warn("Legacy player migration skipped", legacyError);
          }
        }
        const { data: status, error: statusError } = await admin.rpc("office_investigation_action", {
          p_uid: playerId, p_action: "status", p_id: null, p_revision: null
        });
        if (statusError) throw statusError;
        const { player: snapshot, ...investigation } = asObject(status);
        const atlas=atlasSchemaReady?await atlasRepo.status(playerId):{enabled:false};
        // A concurrent save between the two read phases must not create a mixed-generation load.
        if(atlas?.enabled&&atlas.saveEpoch!==investigation.saveEpoch)return json({error:"Office wallet needs a fresh load",code:"stale-wallet"},409);
        return json({ player: Object.hasOwn(asObject(status), "player") ? snapshot : player, investigation,
          atlas:{...atlas,access:atlasEnabled&&atlas?.enabled===true,offer:atlasSelfEnroll&&!atlas?.enabled,passiveEnabled:atlasPassive} });
      }

      // Personal support receipts must never be embedded in the public player
      // snapshot. The verified Telegram identity above is the only recipient.
      // Neither operation trusts a recipient ID or an amount in request JSON.
      case "support-notice-pending": {
        const epoch = nullableRevision(body.saveEpoch);
        if(epoch === null) throw new HttpError("Missing wallet revision",400);
        const {data,error}=await admin.rpc("office_support_notice_pending",{p_uid:playerId,p_client_epoch:epoch});
        if(error) throw error;
        const response=json(data);
        response.headers.set("Cache-Control","private, no-store");
        return response;
      }
      case "support-notice-seen": {
        const noticeId=body.noticeId;
        if(typeof noticeId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(noticeId))throw new HttpError("Invalid notice",400);
        const {data,error}=await admin.rpc("office_support_notice_seen",{p_uid:playerId,p_notice_id:noticeId});
        if(error) throw error;
        const response=json({ok:data===true});
        response.headers.set("Cache-Control","private, no-store");
        return response;
      }

      case "profile": {
        // Preserve the deployed API audience: this repository-only endpoint is not part of this rollout.
        if (env.get("OFFICE_CLOUD_PROFILE_ENABLED") !== "true") throw new HttpError("Unknown Office cloud action", 400);
        const targetPlayerId = String(body.targetPlayerId || "").trim();
        if (!targetPlayerId || targetPlayerId.length > 128) {
          throw new HttpError("Invalid target player id", 400);
        }
        const { data: targetPlayer, error } = await admin.from("players")
          .select(PLAYER_FIELDS)
          .eq("id", targetPlayerId)
          .maybeSingle();
        if (error) throw error;
        return json({ player: targetPlayer || null });
      }

      case "save": {
        const player = normalizePlayer(body.player, playerId, username);
        const { data, error } = await admin.rpc(body.empireProtocol==="empire-v1"?"office_empire_save_main":(atlasSchemaReady&&body.atlasProtocol==="atlas-v1"?"office_atlas_save_main":"office_save_investigation_safe"), {
          p_uid: playerId, p_player: player, p_save_epoch: nullableRevision(body.saveEpoch), ...(body.empireProtocol==="empire-v1"?{p_atlas:atlasSchemaReady&&body.atlasProtocol==="atlas-v1"}:{})
        });
        if (error) throw error;
        if (data?.ok !== true) return json({ error: "Office wallet needs a fresh load", code: "stale-wallet" }, 409);
        return json({ player: data.player, saveEpoch: data.saveEpoch });
      }

      case "dev-credit-1m":
      case "dev-credit-10m": {
        if (telegramUser.browser||playerId !== "9250724696") throw new HttpError("Owner access required", 403);
        const epoch = nullableRevision(body.saveEpoch);
        if (epoch === null) throw new HttpError("Missing wallet revision", 400);
        const amount = body.action === "dev-credit-1m" ? 1_000_000 : 10_000_000;
        const { data, error } = await admin.rpc("office_dev_credit", {
          p_uid: playerId, p_amount: amount, p_wallet_epoch: epoch
        });
        if (error) throw error;
        if (data?.credited !== amount) return json({ error: "Office wallet needs a fresh load", code: "stale-wallet" }, 409);
        return json(data);
      }

      case "investigation": {
        const action = String(body.operation || "");
        if (!["status", "unlock", "start", "assign", "collect", "upgrade"].includes(action)) {
          throw new HttpError("Invalid investigation operation", 400);
        }
        const id = body.entryId == null ? null : body.entryId;
        if (id !== null && (typeof id !== "string" || !/^[a-z_]{1,40}$/.test(id))) {
          throw new HttpError("Invalid investigation item", 400);
        }
        const { data, error } = await admin.rpc("office_investigation_action", {
          p_uid: playerId, p_action: action, p_id: id, p_revision: nullableRevision(body.revision)
        });
        if (error) throw error;
        const { player: _snapshot, ...reply } = asObject(data);
        return json(reply);
      }

      case "delete": {
        const { data, error } = await admin.rpc(body.empireProtocol==="empire-v1"?"office_empire_reset_main":(atlasSchemaReady&&body.atlasProtocol==="atlas-v1"?"office_atlas_reset_main":"office_reset_investigation_safe"), {
          p_uid: playerId, p_save_epoch: nullableRevision(body.saveEpoch), ...(body.empireProtocol==="empire-v1"?{p_atlas:atlasSchemaReady&&body.atlasProtocol==="atlas-v1"}:{})
        });
        if (error) throw error;
        if (data?.deleted !== true) return json({ error: "Office wallet needs a fresh load", code: "stale-wallet" }, 409);
        return json(data);
      }

      case "atlas-enroll": {
        if(!atlasSelfEnroll||body.atlasProtocol!=="atlas-v1")return json({ok:false,reason:"disabled"});
        if(typeof body.snapshotAt!=="string"||body.snapshotAt.length>64||!Number.isFinite(Date.parse(body.snapshotAt)))throw new HttpError("Invalid Atlas activation revision",400);
        const epoch=nullableRevision(body.saveEpoch);if(epoch===null)throw new HttpError("Missing Atlas activation epoch",400);
        const reply=await atlasRpc("office_atlas_enroll_current",{p_uid:playerId,p_save_epoch:epoch,p_snapshot_at:body.snapshotAt});
        if(reply.reason==="stale-wallet")return json({error:"Office wallet needs a fresh load",code:"stale-wallet"},409);
        return json(reply);
      }
      case "atlas-status": {
        if(!atlasEnabled)return json({enabled:false});
        return json(await atlasRepo.status(playerId));
      }
      case "atlas-passive-tick": {
        if(!atlasPassive)return json({ok:false,reason:"disabled"});
        const result=await executeAtlasPassive({...atlasRepo,passive:(uid:string,id:string,frameId:string,epoch:number,revision:number,rate:number)=>
          atlasRpc("office_atlas_passive_tick",{p_uid:uid,p_request_id:id,p_frame_id:frameId,p_expected_epoch:epoch,p_expected_revision:revision,p_rate:rate})},playerId,body);
        if(result.reason==="stale-wallet")return json({error:"Office wallet needs a fresh load",code:"stale-wallet"},409);
        return json(result);
      }
      case "atlas-command": {
        if(!atlasEnabled)return json({ok:false,reason:"disabled"});
        const result=await executeAtlasCommand(atlasRepo,playerId,body);
        if(result.reason==="stale-wallet")return json({error:"Office wallet needs a fresh load",code:"stale-wallet"},409);
        return json(result);
      }
      case "atlas-release-claim":
      case "atlas-release-seen": {
        if(!atlasEnabled||(!atlasSelfEnroll&&!(await atlasRepo.status(playerId))?.enabled))return json({status:"disabled"});
        if(body.version!=="atlas-release-v1")throw new HttpError("Unknown Atlas release",400);
        if(body.action==="atlas-release-claim")return json(await atlasRpc("office_atlas_release_claim",{p_uid:playerId,p_version:body.version}));
        if(typeof body.token!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.token))throw new HttpError("Invalid Atlas release receipt",400);
        return json(await atlasRpc("office_atlas_release_seen",{p_uid:playerId,p_version:body.version,p_token:body.token}));
      }

      case "hospitality-release-claim":
      case "hospitality-release-seen": {
        if(body.version!=="hospitality-release-v1")throw new HttpError("Unknown hospitality release",400);
        if(body.action==="hospitality-release-claim")return json(await atlasRpc("office_hospitality_release_claim",{p_uid:playerId,p_version:body.version}));
        if(typeof body.token!=="string"||! /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.token))throw new HttpError("Invalid hospitality release receipt",400);
        return json(await atlasRpc("office_hospitality_release_seen",{p_uid:playerId,p_version:body.version,p_token:body.token}));
      }

      case "standings": {
        const ranking=String(body.ranking || "");
        if (!["prestige","cycles","league"].includes(ranking)) throw new HttpError("Unknown ranking.", 400);
        const { data, error } = await admin.rpc("office_company_standings", { p_uid: playerId, p_mode: ranking });
        if (error) throw error;
        return json(data);
      }

      case "leaderboard": {
        const cutoff = new Date(Date.now() - 14 * 86400000).toISOString();
        const [prestigeResult, leagueResult, recentResult] = await Promise.all([
          admin.from("players").select(PLAYER_FIELDS).order("prestige", { ascending: false }).limit(50),
          admin.from("players").select(PLAYER_FIELDS).eq("mode", "compete")
            .gte("updated_at", cutoff).order("updated_at", { ascending: false }).limit(500),
          admin.from("players").select(PLAYER_FIELDS).order("updated_at", { ascending: false }).limit(500)
        ]);
        if (prestigeResult.error) throw prestigeResult.error;
        if (leagueResult.error) throw leagueResult.error;
        if (recentResult.error) throw recentResult.error;
        return json({
          prestigeRows: prestigeResult.data || [],
          leagueRows: leagueResult.data || [],
          players: recentResult.data || []
        });
      }

      default:
        throw new HttpError("Unknown Office cloud action", 400);
    }
  } catch (error) {
    console.error("Office cloud function error", error);
    const status = error instanceof HttpError ? error.status : 500;
    return json({
      error: error instanceof Error ? error.message : "Unexpected Office cloud server error"
    }, status);
  }
});
