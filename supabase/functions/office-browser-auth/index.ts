import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { requireBrowserUser, browserIdentity, hashLink, randomLink } from '../_shared/browser-auth.mjs';
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store','Content-Type':'application/json'};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
class HttpError extends Error{status:number;constructor(message:string,status=400){super(message);this.status=status;}}
async function telegramIdentity(raw:string){
 const bot=Deno.env.get('TELEGRAM_BOT_TOKEN')||'';
 if(!bot||typeof raw!=='string'||raw.length>12000)throw new HttpError('Telegram authentication unavailable',401);
 const params=new URLSearchParams(raw),hash=params.get('hash')||'',authDate=Number(params.get('auth_date'));
 if(!/^[a-f0-9]{64}$/.test(hash)||!Number.isFinite(authDate)||Date.now()/1000-authDate>600||authDate-Date.now()/1000>60)throw new HttpError('Reopen the Telegram game',401);
 params.delete('hash');const check=[...params.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');
 const encoder=new TextEncoder();const key=await crypto.subtle.importKey('raw',encoder.encode('WebAppData'),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const secret=await crypto.subtle.sign('HMAC',key,encoder.encode(bot));const signing=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const expected=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',signing,encoder.encode(check))),x=>x.toString(16).padStart(2,'0')).join('');let diff=0;for(let i=0;i<64;i++)diff|=hash.charCodeAt(i)^expected.charCodeAt(i);if(diff)throw new HttpError('Invalid Telegram authentication',401);
 const user=JSON.parse(params.get('user')||'null');if(!Number.isSafeInteger(user?.id)||user.id<=0||user.id>=4503599627370496)throw new HttpError('Invalid Telegram identity',401);
 return {id:String(user.id),name:String(user.username?'@'+user.username:user.first_name||'Director').slice(0,48),start:params.get('start_param')||''};
}
Deno.serve(async(req:Request)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 if(Deno.env.get('OFFICE_BROWSER_AUTH_ENABLED')!=='true')return json({error:'Browser pilot disabled'},403);
 try{
  const raw=await req.text();if(raw.length>20000)throw new HttpError('Request too large',413);const body=JSON.parse(raw);
  const admin=createClient(Deno.env.get('SUPABASE_URL')||'',Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'',{auth:{persistSession:false,autoRefreshToken:false}});
  const rpc=async(name:string,args:Record<string,unknown>)=>{const {data,error}=await admin.rpc(name,args);if(error)throw new HttpError('Identity service unavailable',503);return data};
  if(body.action==='claim-link'){
   if(body.browserAccessToken||body.confirm!==true)throw new HttpError('Explicit Telegram confirmation required',400);
   const user=await telegramIdentity(body.initData);const code=user.start.match(/^office-link-([A-Za-z0-9_-]{43})$/)?.[1];if(!code)throw new HttpError('Invalid link',400);
   return json(await rpc('office_browser_link_claim',{p_hash:await hashLink(code),p_tg_player:user.id,p_name:user.name}));
  }
  const user=await requireBrowserUser(admin,body,true,HttpError);
  if(body.action==='identity'||body.action==='allocate')return json({identity:await browserIdentity(admin,user,body.action==='allocate',HttpError),anonymous:user.is_anonymous===true});
  if(body.action==='create-link'){
   if(user.is_anonymous===true||!user.email_confirmed_at)throw new HttpError('Confirm your email before linking Telegram',403);
   const code=randomLink();const result=await rpc('office_browser_link_start',{p_auth_user:user.id,p_hash:await hashLink(code)});
   return json(result?.ok?{ok:true,link:'https://t.me/OfficeCorporationBot?startapp=office-link-'+code,expiresIn:600}:result);
  }
  return json({error:'Unknown action'},400);
 }catch(e){return e instanceof HttpError?json({error:e.message},e.status):json({error:'Identity service unavailable'},503)}
});
