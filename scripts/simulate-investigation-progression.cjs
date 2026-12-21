"use strict";
// Drive the same offline session commands as the game; skip only human input time.
// Compare an uninterrupted typical run with 40-minute play sessions; pauses never add wages.
const assert=require("node:assert/strict");
global.window=global;
require("../GridSystem");require("../economy-config");require("../dev/investigation/plan");
const legacy=require("../office-investigation");
const P=global.BranchPlan,day=86400000,week=7*day;
const started=Date.UTC(2026,11,21,0,1),store=new Map();
const reopen=()=>P.open({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},legacy,false,{campaign:true,market:true});
let s=reopen();const C=s.caseEngine;
const strategy=process.argv[2]||"balanced";
const sessionMinutes=Number(process.argv[3]||40),sessionMs=sessionMinutes*60_000;
assert.ok(["balanced","income","quality"].includes(strategy)&&Number.isFinite(sessionMs)&&sessionMs>=60_000);
let fullCatalogAttempt=false;
let now=started,workMs=0,wageMs=0,courseMs=0,calendarDays=0,trained=0,orders=0,projects=0;
const progressFundings=[];
const points=()=>s.data.cases.balance;
const marks={},funding=[];
function mark(name){marks[name]={activeSeconds:Math.round(workMs/1000),elapsedHours:+((now-started)/3600000).toFixed(3),calendarDays,visits:Math.max(1,Math.ceil(workMs/sessionMs)),orders,projects,coins:s.data.budget,points:points()};}
function advance(ms,bucket){
 for(let left=ms;left>0;left-=2000)s.accrue(Math.min(2000,left)/1000);
 now+=ms;workMs+=ms;
 if(bucket==="budget")wageMs+=ms;
 if(bucket==="course")courseMs+=ms;
}
function afford(cost){
 const needed=Math.max(0,cost-s.data.budget);
 if(!needed)return;
 assert.ok(s.totalIncome()>0,"has a staffed desk before waiting on budget");
 const delay=Math.ceil((needed+.01)*1000/s.totalIncome())+2;
 funding.push({floor:s.data.selected,needed,seconds:Math.round(delay/1000)});
 advance(delay,"budget");
}
function add(type,level){
 assert.ok(s.selectFloor(level));
 if(s.data.floor.layout.some(o=>o.type===type))return;
 afford(s.price(level,type));
 const event={action:"buy",type,x:2,y:1.5,rot:0};
 let place=P.firstPlacement(s.data.floor,event);
 if(P.purpose(type).includes("→")&&P.equipmentStatus){
  for(let i=0;i<320;i++){
   const n=i%80,candidate={...event,x:(n%10)*.5,y:Math.floor(n/10)*.5,rot:Math.floor(i/80)},result=P.change(s.data.floor,candidate);
   if(result&&P.equipmentStatus(result.layout).some(e=>e.id===type&&e.active)){place=candidate;break;}
  }
 }
 if(!place){
  for(let i=0;i<320;i++){
   const j=i%80,candidate={x:(j%10)*.5,y:Math.floor(j/10)*.5,rot:Math.floor(i/80)};
   if(P.change(s.data.floor,{...event,...candidate})){place=candidate;break;}
  }
 }
 if(!place&&fullCatalogAttempt&&!P.catalog[type].role)return false;
 assert.ok(place,"place "+type+" on "+level);
 assert.ok(s.save(P.change(s.data.floor,{...event,...place})));
}
function furnishProject(file){
 const floor=file.level;
 assert.ok(s.selectFloor(floor));
 const setup=s.projectSetup(file);
 if(setup.active)return;
 if(setup.gear)add(setup.type,floor);
 else{
  // Pick a placement that actually earns the advertised network/rest bonus.
  if(setup.kind==="lounge")add("plant_palm",floor);
  const old=s.data.floor.layout.find(o=>o.type===setup.type);
  afford(old?0:s.price(floor,setup.type));
  const e=old?{action:"move",id:old.id}:{action:"buy",type:setup.type};
  let changed=false;
  for(let i=0;i<320&&!changed;i++){
   const j=i%80,next=P.change(s.data.floor,{...e,x:(j%10)*.5,y:Math.floor(j/10)*.5,rot:Math.floor(i/80)});
   if(next&&P.inspectLayout(next.layout,setup.kind).status==="ready")changed=s.save(next);
  }
  assert.ok(changed,"active site furnishing "+file.id);
 }
 assert.equal(s.projectSetup(file).active,true);
}
function train(level,item,target){
 let person=s.findWorker(level,item.id);
 while(P.tier(person)<target){
  while(P.xp(person)<P.grades[P.tier(person)+1].xp){
   afford(P.tuition(level));
   assert.ok(s.beginCourse(level,person.id,now));
   advance(s.courseInfo(now).remaining,"course");
   assert.ok(s.finishCourse(now));trained++;person=s.findWorker(level,person.id);
  }
  afford(P.promotionCost(person,level));
  assert.ok(s.promote(level,person.id));person=s.findWorker(level,person.id);
 }
 return person;
}
function ensure(opt,file){
 const level=opt.floor||file.level;
 const type=Object.keys(P.catalog).find(type=>P.catalog[type].floor===level&&P.catalog[type].role===opt.role);
 assert.ok(type,opt.role);
 add(type,level);
 const item=s.data.floor.layout.find(o=>o.type===type);
 if((opt.minTier||1)>P.tier(item))train(level,item,opt.minTier);
}
function run(file,quality="basic"){
 const picks=file.stages.map(stage=>quality==="high"?stage.options.at(-1):stage.options[0]);
 if(file.level!==1||file.kind)for(const opt of picks)ensure(opt,file);
 assert.ok(s.selectFloor(file.level));
 const res=file.kind?C.startOperation(s.data.cases,file.id,now):C.startCase(s.data.cases,file.id,now,file.level);
 assert.ok(res.ok,file.id);assert.ok(s.save(s.data.floor,res.state));
 if(file.kind==="project"){s=reopen();assert.equal(s.data.cases.active?.id,file.id);}
 if(file.kind==="certification"){
  s=reopen();assert.equal(s.data.cases.active?.id,file.id);
  assert.equal(s.campaignAgenda(now).action.kind,"resume","active before suggestions");
 }
 for(const opt of picks){
  assert.ok(s.assign(opt.id,undefined,now),opt.id);
  advance(C.caseView(s.data.cases,now).remainingMs,"stage");
 }
 const receipt=s.collect(now);assert.ok(receipt.ok,file.id);
 return receipt.receipt;
}
function certify(level,workers){
 const {file,preparation,completed}=s.campaignGate(level,now);
 assert.equal(completed,false);
 const route=s.campaignAgenda(now);
 assert.equal(route.target,level);
 assert.equal(route.route.find(d=>d.level===level).status,"today");
 assert.notEqual(route.action.kind,"open-floor");

 const open=()=>level===2?s.unlockFloor():level===3?s.unlockExpert():s.unlockExpansion(level);
 assert.equal(open(),false,"balance alone cannot open a floor "+level);
 run(preparation);
 for(const type of workers)add(type,file.level);
 const kit=file.equipment;
 add(kit,file.level);
 assert.equal(s.campaignGate(level,now).equipped,true,kit);
 assert.ok(s.canStartCampaign(file,now),"cert ready "+level);
 assert.equal(s.campaignAgenda(now).action.kind,"certification");
 run(file,"high");s=reopen();
 assert.equal(s.campaignGate(level,now).completed,true);
 assert.equal(C.startOperation(s.data.cases,file.id,now).ok,false,"certificate is one time");
 const fee=s.floorFee(level),source=level-1;
 // Standard runs fund construction by completing supply orders. A passive run
 // can reach the same goal by income alone; no order is compulsory.
 if(s.data.budget<fee)assert.equal(open(),false,"actual shortage blocks spending");
 while(strategy!=="income"&&s.data.budget<fee){
  const next=s.fundingProject(source);
  if(!next)break;
  // Staff and link a tangible office feature for each named project, rather
  // than assuming its payout in the simulation. High-quality play trains
  // its preferred staff before doing the project.
  for(const stage of next.stages)ensure(stage.options[strategy==="quality"?1:0],next);
  furnishProject(next);
  assert.ok(s.canStartCampaign(next,now),next.id);
  run(next,strategy==="quality"?"high":"basic");projects++;
  s=reopen();
 }
 while(strategy!=="income"&&s.data.budget<fee){
  const next=s.fundingOrder(source);
  if(!next)break;
  const before=s.data.budget;
  run(next,strategy==="quality"?"high":"basic");orders++;
  assert.ok(s.data.budget>before);
  s=reopen();
 }
 afford(fee);
 const before=s.data.budget;
 assert.equal(s.campaignAgenda(now).action.kind,"open-floor");
 assert.ok(open(),"open floor "+level);s=reopen();
 assert.equal(s.data.budget,before-fee,"charge exactly once");
 assert.equal(open(),false,"cannot charge again");
 progressFundings.push({floor:level,fee,cumulativeOrders:orders,cumulativeProjects:projects,cumulativeSeconds:Math.round(workMs/1000)});
 assert.equal(s.data.floorUnlocked,level);
}
function upgrade(id){
 if(s.data.cases.upgrades.includes(id)||points()<P.upgradesCatalog[id].cost)return false;
 const r=C.purchaseUpgrade(s.data.cases,id);
 return r.ok&&s.save(s.data.floor,r.state);
}
assert.equal(s.campaignAgenda(now).action.kind,"starter");
add("sysadmin",1);
assert.equal(s.campaignAgenda(now).action.kind,"case");
for(const file of C.STORY.filter(f=>f.level===1)){
 run(file);if(!marks.firstCase)mark("firstCase");
}
if(strategy==="quality")assert.ok(upgrade("terminal"));
certify(2,["security","ceo"]);mark("floor2");
for(const file of C.STORY.filter(f=>f.level===2)){
 if(file.id==="mirror"&&!s.data.cases.upgrades.includes("terminal"))assert.ok(upgrade("terminal"));
 run(file);
}
certify(3,["lab_mapper","lab_auditor"]);mark("floor3");
for(const file of C.STORY.filter(f=>f.level===3))run(file);
run(C.finale);mark("baseStory");
certify(4,["expert_restore"]);mark("floor4");
for(const file of C.EXPANSION.filter(f=>f.level===4))run(file);
if(s.expansionReadiness){
 const gate=s.expansionReadiness(5);
 if(!gate.senior){
  for(const type of ["ops_dispatch","ops_logistics"]){
   add(type,4);
   const item=s.data.floor.layout.find(o=>o.type===type);
   train(4,item,2);
  }
 }
 if(!gate.equipment){
  add("ops_logistics",4);
  add("branch_map",4);
 }

}
certify(5,["ops_dispatch","ops_logistics"]);mark("floor5");
assert.ok(marks.floor5.elapsedHours<8,"one sitting is allowed");
assert.equal(s.campaignAgenda(now),null);
for(const file of C.EXPANSION.filter(f=>f.level===5))run(file);
mark("summit");
// One of each role and as many decorative props as fit with the project layout.
fullCatalogAttempt=true;
for(const level of P.FLOORS){
 for(const type of Object.keys(P.catalog).filter(t=>P.availableOn(t,level)))add(type,level);
}
fullCatalogAttempt=false;
mark("furnishedCatalog");
for(const level of P.FLOORS)for(const item of s.data.floors[level-1].layout.filter(o=>P.catalog[o.type].role))train(level,item,3);
mark("allRolesTier3");
const joint=C.coordination(s.data.cases,now);if(joint)run(joint,"high");
for(let slot=0;slot<5;slot++){
 for(const file of C.weekly(s.data.cases,now))if(!s.data.cases.completed.some(r=>r.id===file.id))run(file,"high");
 // The expert contract may unlock after this week's third completion.
 for(const file of C.weekly(s.data.cases,now).filter(f=>f.expert))if(!s.data.cases.completed.some(r=>r.id===file.id))run(file,"high");
 for(const file of C.priorityFiles)if(C.priorityUnlocked(s.data.cases,file)&&!s.data.cases.completed.some(r=>r.id===file.id))run(file,"high");
 for(const id of Object.keys(P.upgradesCatalog))upgrade(id);
 if(P.distinction(s.data.cases).n>=12&&s.data.cases.upgrades.length===Object.keys(P.upgradesCatalog).length)break;
 now=started+(++calendarDays)*week;
}
calendarDays*=7;
assert.equal(s.data.floors.flatMap(f=>f.layout).filter(o=>P.catalog[o.type].role).length,13);
assert.equal(P.distinction(s.data.cases).n>=12,true);
assert.equal(s.data.cases.upgrades.length,Object.keys(P.upgradesCatalog).length);
assert.ok(C.priorityFiles.every(f=>s.data.cases.completed.some(r=>r.id===f.id)));
mark("allPermanent");
console.log(JSON.stringify({strategy,sessionMinutes,marks,progressFundings,trainingSessions:trained,budgetWaitSeconds:Math.round(wageMs/1000),courseWaitSeconds:Math.round(courseMs/1000),funding,rank:P.distinction(s.data.cases).title},null,2));
