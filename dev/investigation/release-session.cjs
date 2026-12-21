"use strict";

// Transport-independent rules for an admitted, authenticated branch.
// Only a storage adapter may call this with a persisted record and trusted clock.
// Store commit with a compare-and-swap on the same player's previous revision.
const SCHEMA=1,LEASE_MS=15_000,RECENT_LIMIT=64;
const shape=(x)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&
 (Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const id=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,88}$/.test(x);
const counter=x=>Number.isSafeInteger(x)&&x>=0;
const timestamp=x=>counter(x)&&x<=8_640_000_000_000_000;
const level=x=>[1,2,3,4,5].includes(x);
const coord=x=>typeof x==="number"&&x>=0&&x<=5&&Number.isInteger(2*x);
const numberId=x=>counter(x)&&x>0;
const rotation=x=>[0,1,2,3].includes(x);
const fields=(x,required={},optional={})=>shape(x)&&
 Object.keys(x).every(k=>Object.hasOwn(required,k)||Object.hasOwn(optional,k))&&
 Object.entries(required).every(([k,test])=>Object.hasOwn(x,k)&&test(x[k]))&&
 Object.entries(optional).every(([k,test])=>!Object.hasOwn(x,k)||test(x[k]));
const schema={
 sync:{},
 starter:{x:coord,y:coord,rot:rotation},
 buy:{floor:level,type:id,x:coord,y:coord,rot:rotation},
 move:{floor:level,itemId:numberId,x:coord,y:coord,rot:rotation},
 sell:{floor:level,itemId:numberId},
 start:{floor:level,fileId:id},
 assign:{floor:level,optionId:id},
 collect:{floor:level},
 abandon:{floor:level},
 upgrade:{upgradeId:id},
 unlock:{floor:level},
 promote:{floor:level,itemId:numberId},
 course:{floor:level,itemId:numberId},
 parallelCourse:{floor:level,itemId:numberId},
 finishCourse:{}
};
function decode(command){
 if(!shape(command)||typeof command.action!=="string"||!Object.hasOwn(schema,command.action))return null;
 const {action}=command,required={action:x=>x===action,requestId:id,revision:counter,...schema[action]};
 const optional=action==="assign"?{workerId:numberId}:{};
 if(!fields(command,required,optional))return null;
 return Object.fromEntries([...Object.keys(required),...Object.keys(optional)]
  .filter(key=>Object.hasOwn(command,key)).map(key=>[key,command[key]]));
}

// JSONB preserves array order, not object key order. Preserve normalization
// invariants without coupling persisted saves to their serialization order.
function sameData(a,b){
 if(a===b)return true;
 if(Array.isArray(a)||Array.isArray(b))
  return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>sameData(x,b[i]));
 if(!shape(a)||!shape(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameData(a[k],b[k]));
}

function createReleaseRules(P,legacy){
 const engine=P.open(null,legacy,false,{campaign:true,market:true}).caseEngine;
 function open(game){
  let raw=null;
  if(game!==null){
   const cases=engine.normalizeState(game.cases);
   if(!sameData(game.cases,cases))throw TypeError("Invalid persisted case ledger");
   raw=JSON.stringify({...game,cases});
  }
  const local={getItem:k=>k===P.key?raw:null,setItem(k,v){if(k!==P.key)throw Error("Non-server session write");raw=v;}};
  return P.open(local,legacy,false,{campaign:true,market:true});
 }
 const snapshot=(session,now)=>JSON.parse(session.exportFile(now)).game;
 function initial({owner,now}){
  if(!id(owner)||!timestamp(now))throw TypeError("Invalid trusted admission");
  // The host must create this record only after its admission transaction
  // says the player owns a branch. No wallet mutation takes place here.
  const game=snapshot(open(null),now);
  game.budget=0;
  return {schema:SCHEMA,owner,revision:0,settledAt:now,starterId:null,recent:[],game};
 }
 function requireRecord(record,owner){
  if(!record||record.schema!==SCHEMA||!id(owner)||record.owner!==owner||
   !counter(record.revision)||!timestamp(record.settledAt)||!Array.isArray(record.recent)||
   record.recent.length>RECENT_LIMIT||record.starterId!==null&&!numberId(record.starterId)||
   record.game?.version!==2)throw TypeError("Invalid trusted branch record");
 }
 function view(record,now){
  // Return a detached snapshot. Do not send the storage owner or idempotency history to clients.
  const game=structuredClone(record.game);
  return {revision:record.revision,serverNow:now,floor:game.selected,
   unlockedFloors:game.cases.expansion||(game.cases.expertFloor?3:game.cases.unlockedFloor?2:1),
   starterAvailable:record.starterId===null,
   starterWorkplace:game.floors[0].layout.some(o=>o.id===record.starterId)?{floor:1,itemId:record.starterId}:null,
   budget:game.budget,cases:game.cases,floors:game.floors,course:game.course??null};
 }
 function settle(session,elapsed){
  // RC policy: server-observed online lease only. No configured offline entitlement yet.
  for(let left=Math.min(LEASE_MS,elapsed);left>0;left-=2000)session.accrue(Math.min(2000,left)/1000);
 }
 function apply(record,command,{owner,now}){
  requireRecord(record,owner);
  if(!timestamp(now)||now<record.settledAt)throw TypeError("Invalid server clock");
  const c=decode(command),fail=(reason)=>({ok:false,reason,commit:null,view:view(record,now)});
  if(!c)return fail("invalid-command");
  const previous=record.recent.find(entry=>entry.requestId===c.requestId);
  const signature=JSON.stringify(c);
  if(previous){
   if(previous.signature!==signature)return fail("request-conflict");
   return {ok:true,replayed:true,commit:null,view:view(record,now)};
  }
  if(c.revision!==record.revision)return fail("stale-revision");
  if(record.revision===Number.MAX_SAFE_INTEGER)return fail("revision-limit");
  const s=open(record.game),C=s.caseEngine;
  settle(s,now-record.settledAt);
  let starterId=record.starterId,result=false;
  const select=floor=>s.selectFloor(floor);
  const action=c.action;
  if(action==="sync")result=true;
  else if(action==="starter"){
   if(starterId!==null||!select(1))return fail("starter-unavailable");
   // Reuse ordinary placement checks; bypass the debit only for the admitted first desk.
   const plan=P.change({...s.data.floor,demo:true},{action:"buy",type:"sysadmin",x:c.x,y:c.y,rot:c.rot});
   if(!plan)return fail("invalid-placement");
   const {demo,...next}=plan;
   starterId=next.serial;
   next.layout=next.layout.map(o=>o.id===starterId?{...o,paidPrice:0}:o);
   result=s.save(next);
  }else if(["buy","move","sell"].includes(action)){
   if(!select(c.floor))return fail("floor-locked");
   const f=s.data.floor;
   const self=c.floor===1&&c.itemId===starterId;
   if(action==="sell"){
    const itm=s.locate(c.floor,c.itemId);
    if(!itm)return fail("item-not-found");
    // Prevent an accidental dead end on a zero-balance account.
    if(P.catalog[itm.type]?.role&&s.data.floors.flatMap(x=>x.layout).filter(x=>P.catalog[x.type]?.role).length===1)
     return fail("keep-one-workplace");
   }
   const next=P.change(f,{action,id:c.itemId,type:c.type,x:c.x,y:c.y,rot:c.rot});
   if(!next)return fail("invalid-placement-or-budget");
   if(action==="sell"&&self)next.budget=f.budget;
   result=s.save(next);
  }else if(action==="unlock"){
   result=c.floor===2?s.unlockFloor():c.floor===3?s.unlockExpert():s.unlockExpansion(c.floor);
  }else if(action==="upgrade"){
   const r=C.purchaseUpgrade(s.data.cases,c.upgradeId);
   result=r.ok&&s.save(s.data.floor,r.state);
  }else if(action==="finishCourse"){
   result=!!s.finishCourse(now);
  }else if(!select(c.floor))return fail("floor-locked");
  else if(action==="promote")result=s.promote(c.floor,c.itemId);
  else if(action==="course")result=s.beginCourse(c.floor,c.itemId,now);
  else if(action==="parallelCourse")result=s.beginParallelCourse(c.floor,c.itemId,now);
  else if(action==="start"){
   const file=C.resolveFile(c.fileId);
   if(file?.level!==c.floor)return fail("case-unavailable");
   if(file.kind&&(s.readiness(file).missing||(["certification","preparation","procurement","project"].includes(file.kind)&&!s.canStartCampaign(file,now))))
    return fail("case-team-or-equipment");
   if(!file.kind&&c.floor>1&&P.income(s.data.floor.layout)===0)return fail("no-staff");
   const r=file.kind?C.startOperation(s.data.cases,c.fileId,now):C.startCase(s.data.cases,c.fileId,now,c.floor);
   result=r.ok&&s.save(s.data.floor,r.state);
  }else{
   const turn=C.caseView(s.data.cases,now);
   if(turn.definition?.level!==c.floor)return fail("case-unavailable");
   if(action==="assign")result=s.assign(c.optionId,c.workerId,now,s.assignmentKey(turn));
   else if(action==="collect")result=s.collect(now).ok;
   else if(action==="abandon"){
    const r=C.abandonCase(s.data.cases);result=r.ok&&s.save(s.data.floor,r.state);
   }
  }
  if(!result)return fail("action-unavailable");
  const commit={schema:SCHEMA,owner:record.owner,revision:record.revision+1,settledAt:now,starterId,
   recent:[...record.recent.slice(1-RECENT_LIMIT),{requestId:c.requestId,signature}],game:snapshot(s,now)};
  return {ok:true,replayed:false,commit,view:view(commit,now)};
 }
 function inspect(record,{owner,now}){
  requireRecord(record,owner);
  if(!timestamp(now)||now<record.settledAt)throw TypeError("Invalid server clock");
  return view(record,now);
 }
 return {initial,apply,inspect,parseCommand:decode};
}
module.exports={createReleaseRules,LEASE_MS};
