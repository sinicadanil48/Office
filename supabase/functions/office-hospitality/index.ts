import { resolveOfficeUser } from "../_shared/browser-auth.mjs";
import {economyProtocol} from "./protocol.mjs";
import {rolloutAccess} from "./rollout.mjs";
import {portfolioIncomeStatus} from "./portfolio-rules/income-window.mjs";
import {freshAuthority as portfolioFresh,readStatus as portfolioStatus} from "./portfolio-rules/authority.mjs";
import {executeHospitality as executePortfolio} from "./portfolio-rules/coordinator.mjs";
import {executeAtlasCommand} from "./atlas-command.mjs";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { freshAuthority, readStatus } from "./rules/authority.mjs";
import { executeHospitality } from "./rules/coordinator.mjs";
import { spendableOfficeBalance } from "./rules/wallet-adapter.mjs";
const OWNER_ID="9250724696";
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


const seed=freshAuthority(0,[]).halls,portfolioSeed=portfolioFresh(0,[]).halls;
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:corsHeaders});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const raw=await req.text();if(raw.length>16000)throw new HttpError("Request too large",413);
  const body=asObject(JSON.parse(raw));
  const admin=createClient(Deno.env.get("SUPABASE_URL")||"",Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"",{auth:{persistSession:false,autoRefreshToken:false}});
  const verified=(typeof body.browserAccessToken==="string"&&body.browserAccessToken ? await resolveOfficeUser(admin,body,Deno.env.get("OFFICE_BROWSER_AUTH_ENABLED")==="true",(raw:string)=>verifyTelegram(raw,Deno.env.get("TELEGRAM_BOT_TOKEN")||""),HttpError) : await verifyTelegram(typeof body.initData==="string"?body.initData:"",Deno.env.get("TELEGRAM_BOT_TOKEN")||""));
  const uid=String(verified.id);
  const rpc=async(name:string,args:Record<string,unknown>)=>{const {data,error}=await admin.rpc(name,args);if(error)throw error;return data};
  const {data:config,error:configError}=await admin.from("office_hospitality_pilot_config").select("enabled,atlas_enabled,portfolio_v2_enabled,public_enabled,owner_id").eq("singleton",true).eq("owner_id",OWNER_ID).maybeSingle();
  if(configError)throw configError;
  const access=rolloutAccess(config,uid);
  // A probe never reads a player ledger, changes a wallet or enrolls anyone.
  if(body.action==="pilot-status")return json(access);
  if(!access.enabled)return json({enabled:false,ok:false,reason:"disabled"},403);
  const portfolio=access.portfolioEnabled,selected=economyProtocol({...config,enabled:access.enabled},body.protocol);
  if((body.action==="status"||body.action==="command")&&selected===null)return json({ok:false,reason:"reload",enabled:true});
  const repo={
   status:(uid:string)=>rpc("office_hospitality_status",{p_uid:uid,p_seed:portfolio?portfolioSeed:seed}),
   async receipt(uid:string,id:string){const {data,error}=await admin.from("office_hospitality_receipts").select("request_hash,ack").eq("player_id",uid).eq("request_id",id.toLowerCase()).maybeSingle();if(error)throw error;return data?{hash:data.request_hash,ack:data.ack}:null},
   commit:(uid:string,c:Record<string,any>)=>rpc("office_hospitality_commit",{
    p_uid:uid,p_request_id:c.requestId,p_property:c.property,p_expected_epoch:c.expectedEpoch,p_expected_revision:c.expectedRevision,
    p_server_now:c.serverNow,p_next_halls:c.next.halls,p_next_session:c.next.session,p_delta:c.tombstone.ack.delta,p_earned:c.tombstone.ack.earned,
    p_hash:c.tombstone.hash,p_ack:c.tombstone.ack})
  };
  if(body.action==="atlas-command"){
   if(!access.atlasEnabled)return json({ok:false,reason:"disabled"});
   const ar={
    status:(uid:string)=>rpc("office_atlas_status",{p_uid:uid}),
    receipt:(uid:string,id:string,operation:unknown)=>rpc("office_atlas_receipt",{p_uid:uid,p_request_id:id,p_request:operation}),
    commit:(uid:string,id:string,operation:unknown,epoch:number,revision:number,now:number,hall:unknown,delta:number)=>rpc("office_atlas_owner_commit",{p_uid:uid,p_request_id:id,p_request:operation,p_expected_epoch:epoch,p_expected_revision:revision,p_server_now:now,p_next_hall:hall,p_delta:delta})
   };
   const result=await executeAtlasCommand(ar,uid,body);
   if(result.reason==="stale-wallet")return json({error:"Office wallet needs a fresh load",code:"stale-wallet"},409);
   return json(result);
  }
  if(body.action==="status"){
   if(!["cafe","hotel"].includes(body.property))return json({ok:false,reason:"invalid"},400);
   const s=await repo.status(uid);
   if(!s?.enabled||!s.authority)return json({enabled:false,ok:false,reason:"disabled"});
   const a=s.authority,mainBalance=a.balance;
   a.balance=spendableOfficeBalance(mainBalance);
   const status=(portfolio?portfolioStatus:readStatus)(a,body.property);
   return json(status?{enabled:true,ok:true,...status,mainBalance,...(portfolio?{serverNow:a.serverNow,portfolioIncome:portfolioIncomeStatus(a)}:{})}:{enabled:true,ok:false,reason:"locked"});
  }
  if(body.action==="command"){
   const result=await (portfolio?executePortfolio:executeHospitality)(repo,uid,body.request);
   return json(result);
  }
  return json({ok:false,reason:"invalid"},400);
 }catch(e){if(e instanceof HttpError)return json({error:e.message},e.status);console.error("Property hospitality request failed", e instanceof Error?e.message:"Unknown error");return json({error:"Service unavailable"},503)}
});
