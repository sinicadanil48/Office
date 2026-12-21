// Staging only. The transport supplies the authenticated host context; this
// queue owns no credentials or durable browser state.
const uuid=x=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,88}$/.test(x);
const revision=x=>Number.isSafeInteger(x)&&x>=0;
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&
 (Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const validView=x=>object(x)&&uuid(x.admission)&&revision(x.revision);
const unavailable=new Set(["not-enabled","host-auth-required"]);
const terminal=new Set([...unavailable,"invalid-command","stale-revision","stale-admission",
 "request-conflict","revision-limit","starter-unavailable","invalid-placement","item-not-found",
 "keep-one-workplace","invalid-placement-or-budget","floor-locked","case-unavailable",
 "case-team-or-equipment","no-staff","action-unavailable"]);
const reserved=new Set(["admission","revision","requestId"]);
const loadPayload=Object.freeze({operation:"status"});

// send() takes the operation envelope, and returns the decoded store result
// (not the HTTP status/envelope). A timed-out request may still reach the host;
// the receipt makes retrying its exact payload safe.
export function createReleaseClient({send,requestId=()=>globalThis.crypto.randomUUID(),timeoutMs=10_000}={}){
 if(typeof send!=="function"||typeof requestId!=="function"||
    !Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>60_000)throw TypeError("Invalid branch transport");
 let view=null, disabled=null, pending=null, running=false, retrying=null;
 let basis={invalid:null};
 const queue=[];
 const fail=reason=>({ok:false,reason,view:structuredClone(view)});
 function invalidate(reason){basis.invalid=reason;basis={invalid:null};}
 function adopt(next,reason,expected){
  if(view){
   if(next?.admission!==view.admission)invalidate(next?"stale-admission":reason);
   else if(reason==="stale-revision"||reason==="stale-admission"||reason==="request-conflict"||
    next.revision!==(expected??view.revision))invalidate(reason==="stale-admission"?reason:"stale-revision");
  }
  view=next;
 }
 function state(){
  const phase=pending?"uncertain":running?"busy":disabled?"disabled":view?"ready":"unloaded";
  return {phase,view:structuredClone(view)};
 }
 async function exchange(payload){
  let timer;
  try{
   const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeoutMs);});
   const r=await Promise.race([deadline,send(payload)]);
   if(!object(r)||typeof r.ok!=="boolean"||
      !r.ok&&!terminal.has(r.reason)||
      (r.ok||r.view!=null)&&!validView(r.view)||
      (r.reason==="stale-admission"||r.reason==="stale-revision")&&!validView(r.view))return null;
   const next=structuredClone(r.view??null);
   return r.ok?{ok:true,replayed:r.replayed===true,view:next}:{ok:false,reason:r.reason,view:next};
  }catch{return null;}
  finally{clearTimeout(timer);}
 }
 function observe(r,expected){
  if(!r.ok&&unavailable.has(r.reason)){disabled=r.reason;adopt(null,r.reason);}
  else if(r.view){disabled=null;adopt(r.view,r.reason,expected);}
  return {...r,view:structuredClone(r.view)};
 }
 async function mutate(payload,recovery=false){
  const c=payload.command;
  const r=await exchange(payload);
  // A paused or expired host may refuse a retry without checking the receipt.
  // Do not mistake that refusal for evidence that the earlier write failed.
  if(!r||recovery&&!r.ok&&unavailable.has(r.reason)||
    r.ok&&(r.view.admission!==c.admission||r.view.revision<c.revision+1)||
    r.view?.admission===view?.admission&&r.view?.revision<view?.revision){
   pending=payload;return fail("response-pending");
  }
  pending=null;
  return observe(r,c.revision+(r.ok?1:0));
 }
 async function run(job){
  if(job.operation==="status"){
   const r=await exchange(loadPayload);
   if(!r||r.view?.admission===view?.admission&&r.view?.revision<view?.revision)
    return fail("branch-unavailable");
   return observe(r);
  }
  if(job.basis.invalid)return fail(job.basis.invalid);
  if(job.admission!==view?.admission)return fail("stale-admission");
  let token;
  try{token=requestId();}catch{return fail("request-id-unavailable");}
  if(!id(token))return fail("request-id-unavailable");
  const command=Object.freeze({...job.intent,admission:job.admission,revision:view.revision,requestId:token});
  return mutate(Object.freeze({operation:"command",command}));
 }
 function pump(){
  if(running||pending||!queue.length)return;
  running=true;
  const job=queue.shift();
  // Clear running before resolving so a caller can immediately retry a loss.
  run(job).then(result=>{
   running=false;job.resolve(result);pump();
  },()=>{
   running=false;job.resolve(fail("branch-unavailable"));pump();
  });
 }
 function enqueue(job){
  return new Promise(resolve=>{queue.push({...job,resolve});pump();});
 }
 function load(){
  return pending?Promise.resolve(fail("response-pending")):enqueue({operation:"status"});
 }
 function execute(intent){
  if(pending)return Promise.resolve(fail("response-pending"));
  if(!view)return Promise.resolve(fail(disabled??"not-loaded"));
  if(!object(intent)||typeof intent.action!=="string"||
     Object.entries(intent).some(([k,v])=>reserved.has(k)||
      !(typeof v==="string"||typeof v==="number"&&Number.isFinite(v)||typeof v==="boolean")))
   return Promise.resolve(fail("invalid-command"));
  return enqueue({operation:"command",intent:{...intent},admission:view.admission,basis});
 }
 function retry(){
  if(retrying)return retrying;
  if(!pending)return Promise.resolve(fail("nothing-to-retry"));
  const payload=pending;
  running=true;
  retrying=mutate(payload,true).then(result=>{
   running=false;retrying=null;pump();return result;
  },()=>{
   pending=payload;running=false;retrying=null;return fail("response-pending");
  });
  return retrying;
 }
 return {load,execute,sync:()=>execute({action:"sync"}),retry,state};
}
