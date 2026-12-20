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
const bot = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
async function webhookKey(){
 const {data,error}=await db.rpc("office_board_webhook_key");
 if(error||typeof data!=="string"||data.length<32)throw new HttpError("Webhook unavailable",503);
 return data;
}
const stars = 250;


async function telegram(method:string, payload:Record<string, unknown>){
 const response = await fetch("https://api.telegram.org/bot"+bot+"/"+method,{
  method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload),
  signal:AbortSignal.timeout(6000)
 });
 const data = await response.json();
 if(!response.ok || !data.ok)throw new HttpError("Telegram unavailable",502);
 return data.result;
}
async function payment(uid:number, action:string, amount:number, id?:string, charge?:string){
 const {data,error}=await db.rpc("office_board_payment",{
  p_uid:uid,p_action:action,p_stars:amount,p_id:id||null,p_charge:charge||null
 });
 if(error)throw new HttpError("Payment unavailable",503);
 return data;
}
// Only expose cosmetic entitlement for the caller and their opponent in this match.
async function battleBadges(uid:number, rawMatchId:unknown){
 if(!Number.isSafeInteger(uid)||uid<=0)throw new HttpError("Invalid user",401);
 let rival:number|null=null;
 if(rawMatchId!==undefined&&rawMatchId!==null){
  if(typeof rawMatchId!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(rawMatchId)){
   throw new HttpError("Invalid match",400);
  }
  const {data:match,error}=await db.from("tower_battle_live_matches")
   .select("player_one_id,player_two_id").eq("id",rawMatchId)
   .or("player_one_id.eq."+uid+",player_two_id.eq."+uid).maybeSingle();
  if(error)throw new HttpError("Battle badges unavailable",503);
  if(!match||![match.player_one_id,match.player_two_id].includes(String(uid)))throw new HttpError("Match unavailable",404);
  const opponent=Number(match.player_one_id===String(uid)?match.player_two_id:match.player_one_id);
  if(Number.isSafeInteger(opponent)&&opponent>0)rival=opponent;
 }
 const ids=rival===null?[uid]:[uid,rival];
 const {data:members,error}=await db.rpc("office_board_badges",{p_ids:ids});
 if(error)throw new HttpError("Battle badges unavailable",503);
 const paid=async(id:number|null)=>{
  if(id===null)return null;
  const until=members?.[id];
  if(typeof until!=="string"||!(Date.parse(until)>Date.now()))return null;
  const {data:state,error}=await db.rpc("office_board_trial_control",{p_uid:id,p_action:"status"});
  // Non-testers have no trial access; owner trials are explicitly excluded.
  return !error&&(state==="member"||state==="forbidden")
   ?new Date(Math.min(Date.parse(until),Date.now()+90000)).toISOString():null;
 };
 const [own,opponent]=await Promise.all([paid(uid),paid(rival)]);
 return {own,rival:opponent,now:Date.now()};
}
Deno.serve(async (req:Request)=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:corsHeaders});
 if(req.method!=="POST")return json({},405);
 try{
  const body=await req.json();
  if(new URL(req.url).pathname.endsWith("/telegram")){
   const secret=await webhookKey();
   if(req.headers.get("X-Telegram-Bot-Api-Secret-Token")!==secret)return json({},403);
   const check=body.pre_checkout_query, msg=body.message;
   const event=check||msg?.successful_payment||msg?.refunded_payment;
   if(!event?.invoice_payload?.startsWith("board:"))return json({ok:true});
   const uid=Number((check||msg).from?.id), id=event.invoice_payload.slice(6);
   const valid=Number.isSafeInteger(uid)&&uid>0&&event.currency==="XTR"&&Number.isInteger(event.total_amount)
    &&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);
   if(check){
    const ok=valid&&event.total_amount===stars&&(await payment(uid,"check",stars,id)).ok;
    await telegram("answerPreCheckoutQuery",{pre_checkout_query_id:check.id,ok,
     ...(!ok?{error_message:"Откройте новый счёт в Board Pass."}:{})});
   }else if(valid){
    const result=await payment(uid,msg.successful_payment?"paid":"refund",event.total_amount,id,event.telegram_payment_charge_id);
    if(!result.ok)return json({},409);
   }
   return json({ok:true});
  }
  const user=await verifyTelegram(String(body.initData||""),bot);
  if(["price","trial","trial-off"].includes(body.action)){
   const mode=body.action==="price"?"status":body.action==="trial"?"enable":"disable";
   const {data:state,error}=await db.rpc("office_board_trial_control",{p_uid:Number(user.id),p_action:mode});
   if(error||!["trial","off","member","forbidden"].includes(state))return json({},503);
   if(mode!=="status")return state==="forbidden"?json({},403):json({ok:true,state});
   return json({stars,available:(await db.rpc("office_board_payments_ready")).data===true,canTest:state!=="forbidden",
    trialState:state==="forbidden"?null:state});
  }
  if(body.action==="battle-badges")return json(await battleBadges(Number(user.id),body.matchId));
  if(body.action==="badges"){
   const ids=Array.isArray(body.ids)?body.ids.slice(0,100).map(Number).filter(Number.isSafeInteger):[];
   const {data,error}=await db.rpc("office_board_badges",{p_ids:ids});
   return error?json({},503):json({members:data,now:Date.now()});
  }
  if(body.action!=="invoice"||(await db.rpc("office_board_payments_ready")).data!==true)return json({},403);
  await webhookKey();
  const bill=await payment(Number(user.id),"invoice",stars);
  if(!bill.ok)return json({},400);
  const url=await telegram("createInvoiceLink",{title:"Board Pass · 30 дней",
   description:"Совет директоров • 30 дней без автопродления",payload:"board:"+bill.id,
   currency:"XTR",provider_token:"",prices:[{label:"Board Pass",amount:stars}]});
  return json({url});
 }catch(e){return json({},e instanceof HttpError?e.status:503);}
});
