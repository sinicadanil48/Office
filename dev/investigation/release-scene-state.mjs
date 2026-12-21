// Pilot-only presentation. The host supplies the authenticated POST; this
// module never reads storage or writes the game state directly.
import {createReleaseClient} from "./release-client.mjs";
import {createPilotHostSend} from "./release-host-send.mjs";

const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==="object"?
 Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const clone=structuredClone;
const allowedTime=n=>Number.isSafeInteger(n)&&n>=0&&n<=8_640_000_000_000_000;
const dfltClock=()=>performance.now();

export function projectReleaseView(P,L,view){
 if(!view||!allowedTime(view.serverNow)||typeof view.starterAvailable!=="boolean")throw TypeError("Invalid pilot view");
 const options={campaign:true,market:true},C=P.open(null,L,false,options).caseEngine;
 const cases=C.normalizeState(view.cases);
 if(!same(view.cases,cases))throw TypeError("Invalid pilot case ledger");
 const game={version:2,selected:view.floor,floors:view.floors,budget:view.budget,carry:0,cases,
  ...(view.course?{course:view.course}:{})};
 const encoded=JSON.stringify(game);
 const session=P.open({getItem:k=>k===P.key?encoded:null,setItem(){throw Error("Read-only pilot view");}},L,false,options);
 if(session.data.floorUnlocked!==view.unlockedFloors)throw TypeError("Invalid pilot floor");
 const starter=P.catalog.sysadmin;
 const firstPlan={...session.data.floors[0],budget:session.data.budget,demo:true,market:true};
 const placements=view.starterAvailable?Array.from({length:80},(_,i)=>({x:(i%10)/2,y:Math.floor(i/10)/2,rot:0}))
  .filter(p=>P.check(firstPlan.layout,{...p,type:"sysadmin",id:firstPlan.serial+1})):[];
 const suggested=placements.length&&P.firstPlacement(firstPlan,{action:"buy",type:"sysadmin",rot:0});
 return Object.freeze({
  budget:session.data.budget,level:1,unlockedFloors:session.data.floorUnlocked,
  income:session.totalIncome(),points:cases.balance,layout:clone(session.data.floors[0].layout),
  starter:placements.length?{title:starter.title,cells:placements,suggested:suggested&&{...suggested,rot:0}}:null,
  history:cases.completed.map(item=>({title:C.resolveFile(item.id).title,...item})),
  describe(now){
   const active=C.caseView(cases,now);
   if(active.definition){
    const file=active.definition;
    return {phase:active.phase,floor:file.level,id:file.id,title:file.title,description:file.description,total:file.stages.length,
     step:active.stageIndex+1,stage:active.stageTitle,seconds:Math.ceil(active.remainingMs/1000),
     option:active.activeTask?.title,worker:clone(active.activeWorker??null),
     points:active.payout.reward,cash:P.caseBudget(file,active.payout.quality),
     options:active.phase==="choose"?active.options.map(o=>{
      const who=session.assignmentOptions(o,file.level).recommended;
      const fallback=file.level===1&&!file.kind&&(o.minTier||1)===1;
      return {id:o.id,title:o.title,staff:who?P.nameFor(who.item):fallback?"Дежурный сотрудник":null,
       seconds:C.duration(o,cases.upgrades,who?.tier??1)/1000,quality:o.quality,workerId:who?.id};
     }):[]};
   }
   const next=C.available(cases,1);
   return next?{phase:"available",floor:1,id:next.id,title:next.title,description:next.description,
    points:next.reward,cash:P.caseBudget(next)}:{phase:"done"};
  }
 });
}
export function createReleaseSceneController({plan,legacy,post,clock=dfltClock,requestId,timeoutMs}={}){
 const client=createReleaseClient({send:createPilotHostSend(post),requestId,timeoutMs});
 let source=null,projection=null,stamp=null,at=0,localBusy=false,lastNote=null;
 const listeners=new Set();
 const emit=()=>{for(const cb of listeners)cb();};
 function refresh(){
  const {view}=client.state();
  if(!view){stamp=null;projection=null;source=null;return;}
  const next=JSON.stringify([view.admission,view.revision,view.serverNow]);
  if(next!==stamp){
   source=view;stamp=next;at=clock();
   try{projection=projectReleaseView(plan,legacy,view);}
   catch{projection=null;lastNote={ok:false,reason:"invalid-view"};}
  }
 }
 function state(){
  const phase=localBusy?"busy":client.state().phase,p=projection;
  const elapsed=Math.max(0,Math.floor(clock()-at)||0);
  const guidance=source&&p?p.describe(Math.min(8_640_000_000_000_000,source.serverNow+elapsed)):null;
  return {phase,case:guidance,scene:p?clone({
   budget:p.budget,income:p.income,points:p.points,layout:p.layout,level:p.level,
   unlockedFloors:p.unlockedFloors,starter:p.starter,history:p.history
  }):null,note:lastNote?{...lastNote}:null};
 }
 async function run(cb,action){
  if(localBusy)return false;
  localBusy=true;emit();
  try{
   const r=await cb();
   if(!r.ok||action!=="sync")lastNote={ok:r.ok,reason:r.reason,action,replayed:r.replayed===true};
   refresh();
   return r.ok&&!!projection;
  }finally{localBusy=false;emit();}
 }
 function choose(action,arg){
  if(client.state().phase!=="ready"||!projection)return false;
  const o=state().case;
  if(action==="starter"&&projection.starter?.cells.some(c=>c.x===arg?.x&&c.y===arg?.y&&c.rot===arg?.rot))
   return run(()=>client.execute({action,x:arg.x,y:arg.y,rot:arg.rot}),action);
  if(!projection.layout.some(i=>plan.catalog[i.type]?.role)||o.floor!==1)return false;
  if(action==="start"&&o.phase==="available"&&o.id===arg)return run(()=>client.execute({action,floor:1,fileId:o.id}),action);
  if(action==="assign"&&o.phase==="choose"){
   const option=o.options.find(c=>c.id===arg&&c.staff);
   if(option)return run(()=>client.execute({action,floor:1,optionId:option.id,...(option.workerId?{workerId:option.workerId}:{})}),action);
  }
  if(action==="collect"&&o.phase==="ready")return run(()=>client.execute({action,floor:1}),action);
  return false;
 }
 return {
  state,choose,load:()=>run(client.load,"load"),retry:()=>run(client.retry,"retry"),
  sync:()=>projection&&client.state().phase==="ready"?run(client.sync,"sync"):false,
  subscribe(cb){listeners.add(cb);return ()=>listeners.delete(cb);}
 };
}
