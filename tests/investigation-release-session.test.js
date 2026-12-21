"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
globalThis.window=globalThis;
require("../GridSystem");require("../economy-config");require("../dev/investigation/plan");
const legacy=require("../office-investigation");
const {createReleaseRules,LEASE_MS}=require("../dev/investigation/release-session.cjs");
const P=globalThis.BranchPlan,release=createReleaseRules(P,legacy);
const start=1_800_000_000_000,day=86_400_000;
const databaseRoundTrip=x=>Array.isArray(x)?x.map(databaseRoundTrip):
 x!==null&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(key=>[key,databaseRoundTrip(x[key])])):x;
function player(owner="player_1"){
 let now=start,record=release.initial({owner,now}),sequence=0,view=null;
 function send(action,fields={},commit=true){
  const cmd={action,requestId:"req_"+(++sequence),revision:record.revision,...fields};
  const r=release.apply(record,cmd,{owner,now});
  if(commit&&r.commit){record=r.commit;view=r.view;}
  return {...r,cmd};
 }
 const wait=(ms)=>{now+=ms;};
 return {send,wait,owner,get record(){return record;},get view(){return view;},get now(){return now;},reload(){record=databaseRoundTrip(record);}};
}
function place(p,type,floor,starter=false){
 const one=p.record.game.floors[floor-1],f={...one,budget:p.record.game.budget,market:true};
 const e={action:"buy",type,x:2,y:1.5,rot:0};
 let pos=P.firstPlacement(starter?{...f,demo:true}:f,e);
 if(type==="branch_map"||type==="branch_archive"||type==="branch_scanner"||type==="branch_reception"){
  pos=null;
  for(let i=0;i<320;i++){
   const j=i%80,c={x:(j%10)*.5,y:Math.floor(j/10)*.5,rot:Math.floor(i/80)};
   const n=P.change(f,{...e,...c});
   if(n&&P.inspectLayout(n.layout,type).active){pos=c;break;}
  }
 }
 assert.ok(pos,"place "+type);
 const r=p.send(starter?"starter":"buy",starter?{...pos,rot:0}:{floor,type,...pos,rot:pos.rot??0});
 assert.ok(r.ok,r.reason+" "+type);
 return p.record.game.floors[floor-1].layout.find(o=>o.type===type);
}
test("zero-budget admission, invalid commands, separate owners, bounded income, and replay",()=>{
 const a=player(),b=player("player_2");
 assert.equal(a.record.game.budget,0);
 assert.equal(a.send("buy",{floor:1,type:"sysadmin",x:2,y:1.5,rot:0}).ok,false);
 assert.equal(a.send("starter",{x:2,y:1.5,rot:0,budget:5}).reason,"invalid-command");
 const grant=a.send("starter",{x:2,y:1.5,rot:0});assert.ok(grant.ok);
 assert.equal(grant.view.budget,0);assert.equal(grant.view.starterAvailable,false);assert.deepEqual(grant.view.starterWorkplace,{floor:1,itemId:1});
 assert.equal(b.record.starterId,null);
 assert.throws(()=>release.apply(a.record,grant.cmd,{owner:b.owner,now:b.now}),/trusted branch record/);
 assert.equal(a.send("starter",{x:3,y:1.5,rot:0}).reason,"starter-unavailable");
 assert.equal(a.send("sell",{floor:1,itemId:1}).reason,"keep-one-workplace");
 a.wait(4*day);const pay=a.send("sync");
 assert.equal(pay.view.budget,350*(LEASE_MS/1000));
 assert.equal(a.send("sync").view.budget,pay.view.budget);
 const repeat=release.apply(a.record,pay.cmd,{owner:a.owner,now:a.now});
 assert.ok(repeat.replayed);assert.equal(repeat.commit,null);assert.equal(repeat.view.revision,a.record.revision);
 assert.equal(a.send("sync",{revision:0}).reason,"stale-revision");
 assert.equal(release.apply(a.record,{...pay.cmd,revision:a.record.revision},{owner:a.owner,now:a.now}).reason,"request-conflict");
 assert.throws(()=>release.apply(a.record,pay.cmd,{owner:a.owner,now:a.now-1}),/clock/);
 pay.view.floors[0].layout.pop();assert.equal(a.record.game.floors[0].layout.length,1);
 a.reload();assert.equal(a.record.game.budget,5250);assert.equal(b.record.game.budget,0);
});
test("ordinary branch commands fund all five floors with server wages, supply orders and no calendar gate",()=>{
 const p=player("campaign"),C=P.caseEngine??P.open(null,legacy).caseEngine,done=()=>p.record.game.cases.completed.map(x=>x.id);
 const sync=ms=>{p.wait(ms);assert.ok(p.send("sync").ok);};
 const afford=price=>{
  let i=0;while(p.record.game.budget<price){assert.ok(i++<360,"not enough earning capacity");sync(LEASE_MS);}
 };
 function add(type,floor){
  const layout=p.record.game.floors[floor-1].layout;
  return layout.find(o=>o.type===type)||(afford(P.cost(layout,type,false,true)),place(p,type,floor));
 }
 function train(floor,item,target){
  const read=()=>p.record.game.floors[floor-1].layout.find(o=>o.id===item.id);
  while(P.tier(read())<target){
   while(P.xp(read())<P.grades[P.tier(read())+1].xp){
    afford(P.tuition(floor));assert.ok(p.send("course",{floor,itemId:item.id}).ok);
    sync(P.COURSE_MS);assert.ok(p.send("finishCourse").ok);
   }
   afford(P.promotionCost(read(),floor));assert.ok(p.send("promote",{floor,itemId:item.id}).ok);
  }
  return read();
 }
 function run(file,which="first"){
  const picks=file.stages.map(stage=>which==="last"?stage.options.at(-1):stage.options[0]);
  for(const opt of picks){
   if(file.level===1&&!file.kind)continue;
   const floor=opt.floor||file.level;
   const type=Object.keys(P.catalog).find(type=>P.catalog[type].floor===floor&&P.catalog[type].role===opt.role);
   const item=add(type,floor);
   if(P.tier(item)<(opt.minTier||1))train(floor,item,opt.minTier);
  }
  const r=p.send("start",{floor:file.level,fileId:file.id});assert.ok(r.ok,file.id+" "+r.reason);
  p.reload();
  for(const opt of picks){
   const q=p.send("assign",{floor:file.level,optionId:opt.id});assert.ok(q.ok,opt.id+" "+q.reason);
   assert.equal(p.send("collect",{floor:file.level}).ok,false);
   const wait=C.caseView(p.record.game.cases,p.now).remainingMs;
   sync(wait);p.reload();
  }
  const before=p.record.game.budget;
  const receipt=p.send("collect",{floor:file.level});assert.ok(receipt.ok,file.id);
  if(file.kind==="project"){
   const quality=picks.reduce((total,x)=>total+x.quality,0),paid=P.caseBudget(file,quality);
   assert.equal(receipt.view.budget-before,paid);
   assert.equal(p.send("collect",receipt.cmd).replayed,true);
   assert.equal(p.record.game.budget,before+paid);
  }
  assert.ok(done().includes(file.id));
  assert.equal(p.send("collect",{floor:file.level}).ok,false);
 }
 function unlock(floor,roles){
  assert.equal(p.send("unlock",{floor}).ok,false);
  const review=C.certification[floor-2];
  for(const [type,rank] of roles){
   const item=add(type,review.level);
   if(rank>1)train(review.level,item,rank);
  }
  const firstProject=C.projects.find(f=>f.level===review.level&&f.slot===0);
  assert.equal(p.send("start",{floor:review.level,fileId:firstProject.id}).ok,false);
  assert.equal(C.campaignRelease(p.record.game.cases,review,p.now).eligible,true);
  const prep=C.preparations[floor-2],orderId="procurement-"+(floor-1)+"-1";
  assert.equal(p.send("start",{floor:review.level,fileId:orderId}).ok,false);
  run(prep);
  assert.equal(p.send("start",{floor:review.level,fileId:firstProject.id}).ok,false,"project needs working equipment");
  add(review.equipment,review.level);
  run(firstProject,review.level===1?"first":"last");
  assert.equal(p.send("start",{floor:review.level,fileId:firstProject.id}).ok,false,"project paid only once");
  const order=C.procurement(p.record.game.cases,review.level);
  assert.equal(order.id,orderId);
  assert.equal(p.send("start",{floor:review.level,fileId:orderId.replace(/-1$/,"-2")}).ok,false);
  const prior=p.record.game.budget;
  run(order);
  assert.ok(p.record.game.budget>=prior+P.caseBudget(order));
  assert.equal(p.send("start",{floor:review.level,fileId:orderId}).ok,false);
  run(review,"last");
  const fees={2:1450000,3:8500000,4:22000000,5:52000000};
  afford(fees[floor]);
  const budget=p.record.game.budget;
  assert.ok(p.send("unlock",{floor}).ok,"unlock "+floor);
  assert.equal(p.record.game.budget,budget-fees[floor]);
  assert.equal(p.send("unlock",{floor}).ok,false);
  assert.equal(p.record.game.budget,budget-fees[floor]);
  p.reload();
  assert.equal(p.send("sync").view.unlockedFloors,floor);
 }
 place(p,"sysadmin",1,true);
 C.STORY.filter(f=>f.level===1).forEach(f=>run(f));
 unlock(2,[["security",1],["ceo",1]]);
 for(const f of C.STORY.filter(f=>f.level===2)){
  if(f.id==="mirror")assert.ok(p.send("upgrade",{upgradeId:"terminal"}).ok);
  run(f);
 }
 unlock(3,[["lab_mapper",1],["lab_auditor",1]]);
 for(const f of C.STORY.filter(f=>f.level===3))run(f);
 run(C.finale);
 unlock(4,[["expert_restore",1]]);
 for(const f of C.EXPANSION.filter(f=>f.level===4))run(f);
 unlock(5,[["ops_dispatch",2],["ops_logistics",2]]);
 assert.ok(p.now<p.record.game.cases.completed[0].finishedAt+day,"no calendar gate");
 for(const f of C.EXPANSION.filter(f=>f.level===5))run(f);
 assert.ok(done().includes("director-summit"));
 const beforeSale=p.record.game.budget;
 const farewell=p.send("sell",{floor:1,itemId:1});assert.ok(farewell.ok);
 assert.equal(farewell.view.budget,beforeSale);
 assert.equal(farewell.view.starterAvailable,false);assert.equal(farewell.view.starterWorkplace,null);
});

test("the persistence boundary uses one winning revision for two devices and restores the winning result",()=>{
 const owner="same_owner",deviceA={action:"starter",requestId:"phone_1",revision:0,x:2,y:1.5,rot:0};
 const deviceB={...deviceA,requestId:"tablet_1",x:3};
 let row=release.initial({owner,now:start});
 const proposals=[deviceA,deviceB].map(cmd=>release.apply(row,cmd,{owner,now:start}));
 assert.ok(proposals.every(p=>p.ok));
 function compareAndSwap(expected,commit){
  if(row.revision!==expected||owner!==commit.owner)return false;
  row=databaseRoundTrip(commit);return true;
 }
 assert.equal(compareAndSwap(0,proposals[0].commit),true);
 assert.equal(compareAndSwap(0,proposals[1].commit),false);
 const retry=release.apply(row,deviceA,{owner,now:start+100});
 assert.equal(retry.replayed,true);assert.equal(retry.commit,null);
 assert.equal(retry.view.floors[0].layout[0].x,2);
 assert.equal(release.apply(row,deviceB,{owner,now:start+100}).reason,"stale-revision");
 assert.equal(row.game.floors[0].layout.length,1);
});
