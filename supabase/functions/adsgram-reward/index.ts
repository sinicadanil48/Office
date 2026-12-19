import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
const encoder = new TextEncoder();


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

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, {headers:corsHeaders});
  const callback = req.method === "GET";
  if (!callback && req.method !== "POST") return json({},405);
  try {
    const params = new URL(req.url).searchParams;
    const body = callback ? {} : await req.json();
    const action = callback ? "callback" : body.action;
    if (!callback && !["status","begin","cancel","claim","consume"].includes(action)) return json({},400);
    const uid = callback ? Number(params.get("userid")) :
      Number((await verifyTelegram(body.initData, Deno.env.get("TELEGRAM_BOT_TOKEN") || "")).id);
    if (!Number.isSafeInteger(uid) || uid<=0) return json({},400);
    const {data,error} = await db.rpc("office_ads_action",{
      p_uid:uid, p_action:action, p_block:callback ? params.get("block_id") : body.block,
      p_placement:body.placement || "", p_id:body.id || null,
      p_token:callback ? params.get("key") || "" : ""
    });
    if (error) return json({},503);
    return json(data, data.status==="denied" ? 403 : 200);
  } catch (e) { return json({}, e instanceof HttpError ? e.status : 400); }
});
