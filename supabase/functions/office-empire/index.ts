import { resolveOfficeUser } from "../_shared/browser-auth.mjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {summarize,transition} from "./rules.mjs";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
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
  if (!Number.isSafeInteger(user?.id)||user.id<=0) throw new HttpError("Telegram user id is missing", 401);
  return user;
}


Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:corsHeaders});
 if(req.method!=="POST")return json({ok:false,reason:"method"},405);
 try{
  const text=await req.text();if(text.length>16384)throw new HttpError("Request too large",413);
  const body=asObject(JSON.parse(text));
  if(body.protocol!=="empire-v1")return json({ok:false,enabled:false,reason:"client-upgrade-required"});
  const admin=createClient(Deno.env.get("SUPABASE_URL")||"",Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",{auth:{persistSession:false,autoRefreshToken:false}});
  const user=(typeof body.browserAccessToken==="string"&&body.browserAccessToken ? await resolveOfficeUser(admin,body,Deno.env.get("OFFICE_BROWSER_AUTH_ENABLED")==="true",(raw:string)=>verifyTelegram(raw,Deno.env.get("TELEGRAM_BOT_TOKEN")||""),HttpError) : await verifyTelegram(typeof body.initData==="string"?body.initData:"",Deno.env.get("TELEGRAM_BOT_TOKEN")||""));
  const uid=String(user.id);
  const rpc=async(name:string,args:Record<string,unknown>)=>{const {data,error}=await admin.rpc(name,{p_uid:uid,...args});if(error)throw new Error("storage");return data;};
  const get=()=>rpc("office_empire_status",{});
  const read=await get();if(!read?.enabled)return json({ok:false,enabled:false,reason:read?.reason==="needs-enrollment"?"needs-enrollment":"disabled"});
  let raw=read.raw, view=summarize(raw);
  if(body.action==="status")return json({ok:true,enabled:true,authority:view});
  if(body.action!=="command")throw new HttpError("Invalid action");
  const r=asObject(body.request),op=asObject(r.operation);
  if(typeof r.requestId!=="string"||!(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(r.requestId))||!Number.isSafeInteger(r.expectedEpoch)||!Number.isSafeInteger(r.expectedRevision)||typeof op.kind!=="string"||JSON.stringify(op).length>1024)throw new HttpError("Invalid command");
  const prior=await rpc("office_empire_receipt",{p_request_id:r.requestId,p_request:op});
  if(prior){const {snapshot,...result}=prior;return json({...result,enabled:snapshot?.enabled===true,authority:snapshot?.enabled?summarize(snapshot.raw):view});}
  if(raw.epoch!==r.expectedEpoch||raw.revision!==r.expectedRevision)return json({ok:false,enabled:true,reason:"stale-wallet",authority:view});
  let next;try{next=transition(raw,r);}catch(e){return json({ok:false,enabled:true,reason:e instanceof Error?e.message:"invalid-command",authority:view});}
  const out=await rpc("office_empire_commit",{p_request_id:r.requestId,p_request:op,p_expected_epoch:raw.epoch,p_expected_revision:raw.revision,p_snapshot_at:raw.snapshotAt,p_server_now:raw.serverNow,p_next_branches:next.branches,p_next_session:next.session??null,p_carry:next.carry,p_delta:next.delta,p_earned:next.earned});
  const {snapshot,...result}=out;const updated=snapshot??await get();return json({...result,enabled:updated?.enabled===true,authority:updated?.enabled?summarize(updated.raw):undefined});
 }catch(e){return json({ok:false,reason:e instanceof HttpError?e.message:"unavailable"},e instanceof HttpError?e.status:503);}
});
