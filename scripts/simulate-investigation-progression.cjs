"use strict";
// Drive the same offline session commands as the game; skip only human input time.
// Calendar rollover is tracked separately and never adds wages.
const assert=require("node:assert/strict");
global.window=global;
require("../GridSystem");require("../economy-config");require("../dev/investigation/plan");
const legacy=require("../office-investigation");
const P=global.BranchPlan,s=P.open(null,legacy),C=s.caseEngine,day=86400000,week=7*day;
const started=Date.UTC(2026,11,21,0,1);
let now=started,workMs=0,wageMs=0,courseMs=0,calendarDays=0,trained=0;
const points=()=>s.data.cases.balance;
const marks={};
function mark(name){marks[name]={activeSeconds:Math.round(workMs/1000),calendarDays,coins:s.data.budget,points:points()};}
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
 advance(Math.ceil((needed+.01)*1000/s.totalIncome())+2,"budget");
}
function add(type,level){
 assert.ok(s.selectFloor(level));
 if(s.data.floor.layout.some(o=>o.type===type))return;
 afford(P.cost(s.data.floor.layout,type));
 const event={action:"buy",type,x:2,y:1.5,rot:0};
 let place=P.firstPlacement(s.data.floor,event);
 if(type==="branch_map"&&P.equipmentStatus){
  for(let i=0;i<80;i++){
   const candidate={...event,x:(i%10)*.5,y:Math.floor(i/10)*.5},result=P.change(s.data.floor,candidate);
   if(result&&P.equipmentStatus(result.layout).some(e=>e.id===type&&e.active)){place=candidate;break;}
  }
 }
 assert.ok(place,"place "+type+" on "+level);
 assert.ok(s.save(P.change(s.data.floor,{...event,...place})));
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
 for(const opt of picks){
  assert.ok(s.assign(opt.id,undefined,now),opt.id);
  advance(C.caseView(s.data.cases,now).remainingMs,"stage");
 }
 const receipt=s.collect(now);assert.ok(receipt.ok,file.id);
 return receipt.receipt;
}
function upgrade(id){
 if(s.data.cases.upgrades.includes(id)||points()<P.upgradesCatalog[id].cost)return false;
 const r=C.purchaseUpgrade(s.data.cases,id);
 return r.ok&&s.save(s.data.floor,r.state);
}
add("sysadmin",1);
for(const file of C.STORY.filter(f=>f.level===1)){
 run(file);if(!marks.firstCase)mark("firstCase");
}
assert.ok(s.unlockFloor());mark("floor2");
for(const file of C.STORY.filter(f=>f.level===2)){
 if(file.id==="mirror")assert.ok(upgrade("terminal"));
 run(file);
}
assert.ok(s.unlockExpert());mark("floor3");
for(const file of C.STORY.filter(f=>f.level===3))run(file);
run(C.finale);mark("baseStory");
assert.ok(s.unlockExpansion(4));mark("floor4");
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
 afford(gate.requiredBudget);
}
assert.ok(s.unlockExpansion(5));mark("floor5");
for(const file of C.EXPANSION.filter(f=>f.level===5))run(file);
mark("summit");
// One of each role and each department prop, plus the shared items on every floor.
for(const level of P.FLOORS){
 for(const type of Object.keys(P.catalog).filter(t=>P.availableOn(t,level)))add(type,level);
}
mark("fullCatalog");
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
console.log(JSON.stringify({marks,trainingSessions:trained,budgetWaitSeconds:Math.round(wageMs/1000),courseWaitSeconds:Math.round(courseMs/1000),rank:P.distinction(s.data.cases).title},null,2));
