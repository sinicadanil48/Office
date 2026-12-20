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

    const telegramUser = await verifyTelegram(String(body.initData || ""), botToken);
    const playerId = String(telegramUser.id);
    const username = telegramName(telegramUser);
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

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
        if (!player && legacyUrl && legacyAnonKey) {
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
        return json({ player });
      }

      case "profile": {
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
        const { data, error } = await admin.from("players")
          .upsert(player, { onConflict: "id" })
          .select(PLAYER_FIELDS)
          .single();
        if (error) throw error;
        return json({ player: data });
      }

      case "delete": {
        const { error } = await admin.from("players").delete().eq("id", playerId);
        if (error) throw error;
        return json({ deleted: true });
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
