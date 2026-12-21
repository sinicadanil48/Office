"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),T=require("three");
global.window=global;
require("../GridSystem");
require("../economy-config");
global.OfficeInvestigationModels=require("../office-investigation-models");
const cases=require("../office-investigation");
require("../dev/investigation/plan");
require("../dev/investigation/tower");
require("../dev/investigation/performance");
require("../dev/investigation/navigation");
require("../city-camera");
require("../dev/investigation/room");
const P=global.BranchPlan,buy=(type,x,y,rot=0)=>({action:"buy",type,x,y,rot});
test("CIA tower uses one untextured mesh at the penthouse datum and a sidewalk-level target",()=>{
 const site=InvestigationTower.createSite(T,{x:-26,sidewalkZ:30}),geo=site.art.geometry;
 assert.equal(site.pickMeshes.length,1);
 assert.equal(site.art.name,"ЦРУ · CIA");
 assert.ok(geo.attributes.position.count/3<6000);
 assert.equal(site.art.material.map,null);
 assert.ok(geo.attributes.position.array.every(Number.isFinite));
 const box=new T.Box3().setFromObject(site.art);
 assert.ok(Math.abs(box.max.y-15.475)<1e-5);
 assert.equal(box.min.z,21);
 const point=site.floorPoint(new T.Vector3());
 assert.ok(Math.abs(point.z-30)<.01);
 const ray=new T.Raycaster(new T.Vector3(point.x,point.y,34),new T.Vector3(0,0,-1));
 assert.ok(site.isFirstFloor(ray.intersectObject(site.art)[0]));
 point.y=7;assert.ok(!site.isFirstFloor({point}));
});
test("Branch placement, half-cell bounds, access, dynamic prices and refundable moves",()=>{
 const start=P.initial();
 for(const action of [buy("plant_palm",0,2.5),buy("server",0,3.5),buy("sysadmin",1,3),buy("plant_palm",.3,1),buy("bad",2,2)])
  assert.equal(P.change(start,action),null);
 const a=P.change(start,buy("sysadmin",1,1));
 assert.equal(a.budget,145000);
 assert.equal(P.change(a,buy("server",1,1)),null);
 assert.equal(P.change(a,buy("plant_palm",1,2)),null);
 const b=P.change(a,buy("sysadmin",3,1));
 assert.equal(b.budget,127600);
 assert.equal(P.change(b,{action:"move",id:2,x:1,y:1,rot:1}),null);
 const moved=P.change(b,{action:"move",id:2,x:3,y:2,rot:1});
 assert.equal(moved.budget,b.budget);
 const sold=P.change(moved,{action:"sell",id:1});
 assert.equal(sold.budget,127600+9570);
 assert.equal(P.change(sold,{action:"sell",id:1}),null);
 assert.deepEqual(start,P.initial());
 const chief=P.change(P.initial(),buy("ceo",1,1));
 assert.equal(P.change(chief,buy("ceo",3,1)),null);
});
test("A barrier cannot disconnect a desk from the door via the phantom ninth row",()=>{
 const layout=[buy("sysadmin",3,1),...Array.from({length:3},(_,y)=>buy("server",1.5,y))];
 const before=layout.reduce(P.change,P.initial());
 assert.ok(before);
 assert.equal(P.change(before,buy("server",1.5,3)),null);
});
test("Local transactions preserve the case receipt and refuse conflicting or corrupted saves",()=>{
 const map=new Map([["player","unchanged"]]);
 const store={getItem:k=>map.get(k)??null,setItem:(k,v)=>{assert.equal(k,P.key);map.set(k,v);}};
 const one=P.open(store,cases),other=P.open(store,cases);
 let ledger=cases.startCase(one.data.cases,"cargo",1).state;
 ledger=cases.assignTask(ledger,"cargo_notes",2).state;
 ledger=cases.assignTask(ledger,"cargo_summary",12003).state;
 ledger=cases.collectCase(ledger,28004).state;
 assert.equal(ledger.balance,1200);
 one.save(P.initial(),ledger);
 one.save(P.change(one.data.floor,buy("security",2,1)));
 assert.deepEqual(P.open(store,cases).data.cases,P.caseEngine.normalizeState(ledger));
 assert.equal(P.open(store,cases).data.floor.budget,131400);
 assert.throws(()=>other.save(P.initial()));
 map.set(P.key,"broken");assert.throws(()=>P.open(store,cases));
 assert.equal(map.get(P.key),"broken");assert.equal(map.get("player"),"unchanged");
});
test("Empty scene gains a walking worker, then a working pose at the desk",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild([]);assert.equal(room.items.children.length,0);
 const plan=P.change(P.initial(),buy("sysadmin",2,1));
 room.rebuild(plan.layout,1);
 const w=room.workers[0],v=w.group.position.clone();
 w.step(.1,false);assert.ok(v.distanceTo(w.group.position)>.15);
 for(let i=0;i<90;i++)w.step(.1,false);
 v.copy(w.group.position);
 const arm=w.group.getObjectByName("Sleeve"),start=arm.rotation.x;
 w.step(.14,false);assert.equal(v.distanceTo(w.group.position),0);assert.notEqual(start,arm.rotation.x);
 room.rebuild([]);assert.equal(room.workers.length,0);
});
test("Offline preview is absent from the public entry and forbids connections",()=>{
 const html=require("../scripts/build-investigation-preview.cjs")();
 assert.match(html,/connect-src 'none'/);
 assert.match(html,/<title>Office · Штаб-квартира ЦРУ/);
 assert.doesNotMatch(html,/ФСБ/);
 assert.doesNotMatch(html,/<script[^>]+src=|supabase\.co|telegram\.org|api\/save/i);
 assert.doesNotMatch(fs.readFileSync(require.resolve("../index.html"),"utf8"),/dev\/investigation|BranchPlan|InvestigationTower/);
});
test("Staff income is foreground-only while case points fund the lab, not furniture",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)},s=P.open(storage,cases),C=P.caseEngine;
 assert.equal(s.accrue(120),0);
 assert.equal(s.selectFloor(2),false);assert.equal(s.unlockFloor(),false);
 s.save(P.change(s.data.floor,buy("sysadmin",1,1)));
 assert.equal(s.accrue(1),350);assert.equal(s.data.floor.budget,145350);
 const budget=s.data.budget;
 function close(id,level,options,clock){
  assert.ok(C.startCase(s.data.cases,id,clock,level).ok);
  s.save(s.data.floor,C.startCase(s.data.cases,id,clock,level).state);
  for(const opt of options){
   assert.ok(C.assignTask(s.data.cases,opt,clock).ok);
   s.save(s.data.floor,C.assignTask(s.data.cases,opt,clock).state);
   clock=C.currentCase(s.data.cases,clock).readyAt;
  }
  assert.ok(C.collectCase(s.data.cases,clock).ok);
  s.save(s.data.floor,C.collectCase(s.data.cases,clock).state);
  assert.equal(C.collectCase(s.data.cases,clock).ok,false);
 }
 assert.equal(C.startCase(s.data.cases,"signal",1,2).ok,false);
 close("cargo",1,["cargo_notes","cargo_summary"],1);
 assert.equal(s.data.budget,budget);
 assert.equal(s.data.cases.balance,12);assert.ok(s.unlockFloor());assert.equal(s.unlockFloor(),false);
 assert.equal(s.data.cases.balance,0);
 assert.ok(s.selectFloor(2));assert.equal(s.data.floor.layout.length,0);assert.equal(s.data.budget,budget);
 assert.equal(P.change(s.data.floor,buy("sysadmin",1,1)),null);
 const lab=P.change(s.data.floor,buy("lab_forensics",1,1));assert.ok(lab);
 assert.ok(P.grid(lab.layout).objects.get(lab.serial).entries.length);
 s.save(lab);
 assert.equal(s.accrue(1),1250);
 close("signal",2,["signal_logs","signal_report"],20000);
 const loaded=P.open(storage,cases);
 assert.equal(loaded.data.cases.balance,21);
 assert.equal(loaded.data.selected,2);assert.equal(loaded.data.floors[0].layout.length,1);
 assert.equal(loaded.data.floors[1].layout.length,1);assert.equal(loaded.data.budget,budget-36000+1250);
 assert.equal(C.available(loaded.data.cases,2),null);
 assert.equal(C.startCase(loaded.data.cases,"mirror",40000,2).ok,false);
 const permit=C.purchaseUpgrade(loaded.data.cases,"terminal");
 assert.ok(permit.ok);loaded.save(loaded.data.floor,permit.state);
 assert.equal(loaded.data.cases.balance,12);
 assert.equal(C.available(loaded.data.cases,2).id,"mirror");
 const extra=P.change(loaded.data.floor,buy("lab_analyst",3,1));
 assert.ok(extra);assert.ok(P.grid(extra.layout).objects.get(extra.serial).entries.length);
});
test("Original v1 receipts and construction progress migrate once using the same key",()=>{
 const initial=P.change(P.initial(),buy("sysadmin",1,1));
 const file=cases.normalizeState({unlocked:true,completed:[{id:"cargo",finishedAt:99,quality:2}],upgrades:["terminal"]});
 let raw=JSON.stringify({version:1,floor:initial,cases:file});
 const storage={getItem:()=>raw,setItem:(k,v)=>{assert.equal(k,P.key);raw=v;}};
 const s=P.open(storage,cases);
 assert.equal(s.data.budget,145000);assert.equal(s.data.cases.balance,3);
 assert.equal(s.data.cases.completed.length,1);assert.equal(s.data.floor.layout[0].type,"sysadmin");
 s.accrue(1);
 const next=P.open(storage,cases);
 assert.equal(next.data.version,2);assert.equal(next.data.budget,145350);
 assert.deepEqual(next.data.cases,s.data.cases);
});
test("New lab jobs have reachable workstations; existing receipts unlock the optional route dossier unchanged",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)},s=P.open(storage,cases),C=P.caseEngine;
 let before={unlocked:true,balance:44,reputation:6,completed:[
  {id:"cargo",finishedAt:1,quality:2,reward:12,reputation:2},
  {id:"signal",finishedAt:2,quality:2,reward:21,reputation:2},
  {id:"mirror",finishedAt:3,quality:2,reward:32,reputation:2}
 ],active:null,upgrades:["terminal"],unlockedFloor:true};
 assert.deepEqual(C.normalizeState(before),before);
 s.save(s.data.floor,before);assert.ok(s.selectFloor(2));
 assert.equal(C.available(s.data.cases,2).id,"waypoint");
 for(const [type,role,rate] of [["lab_mapper","mapper",1050],["lab_auditor","auditor",1200]]){
  assert.equal(P.catalog[type].role,role);
  const added=P.change(s.data.floor,buy(type,2,1));assert.ok(added,type);
  assert.equal(P.income(added.layout),rate);
  assert.ok(P.grid(added.layout).objects.get(added.serial).entries.length);
 }
 let ledger=C.startCase(before,"waypoint",10,2).state;
 for(const [id,role,alternative] of [["waypoint_map","mapper","analyst"],["waypoint_audit","auditor","forensics"]]){
  const started=ledger.active.steps.length?C.currentCase(ledger,10).readyAt:10;
  assert.deepEqual(C.currentCase(ledger,started).options.map(o=>o.role),[role,alternative]);
  const next=C.assignTask(ledger,id,started);assert.ok(next.ok);ledger=next.state;
 }
 const done=C.collectCase(ledger,20000);
 assert.ok(done.ok);assert.equal(done.receipt.reward,66);assert.equal(done.state.balance,110);
 assert.equal(C.collectCase(done.state,20000).ok,false);
 assert.equal(s.data.budget,160000);
});
test("Laboratory uses a separate shell and both new rigs move from the elevator to work",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild([],null,1);
 const lobby=room.scene.getObjectByName("Ground-floor lobby");
 assert.ok(lobby.visible&&!room.scene.getObjectByName("Laboratory shell · internal elevator"));
 room.rebuild([],null,2);
 const lab=room.scene.getObjectByName("Laboratory shell · internal elevator");
 assert.ok(lab.visible&&!lobby.visible);
 assert.notEqual(lab.geometry.attributes.position.count,lobby.geometry.attributes.position.count);
 assert.ok(lab.geometry.attributes.position.array.every(Number.isFinite));
 for(const [type,role] of [["lab_mapper","mapper"],["lab_auditor","auditor"]]){
  const placed=P.change({...P.initial(),level:2},buy(type,2,1));
  assert.ok(placed,type);
  room.rebuild(placed.layout,1,2);
  const worker=room.workers[0],start=worker.group.position.clone();
  assert.equal(worker.group.name,role);
  worker.step(.1,false);assert.ok(start.distanceTo(worker.group.position)>.12);
  for(let i=0;i<80;i++)worker.step(.1,false);
  const arms=worker.group.children.filter(node=>node.name==="Sleeve"),pose=arms.map(arm=>arm.rotation.x),position=worker.group.position.clone();
  worker.step(.1,false);assert.notDeepEqual(arms.map(arm=>arm.rotation.x),pose);assert.ok(position.distanceTo(worker.group.position)<1e-8);
 }
});
test("Private v3 saves migrate; expertise requires the lab dossier, charges only points once and persists three floors",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const s=P.open(storage,cases),C=P.caseEngine;
 const legacy={version:2,selected:2,budget:420000,carry:.25,floors:[
  {level:1,layout:[{...buy("security",1,1),id:1}],serial:1},
  {level:2,layout:[{...buy("lab_forensics",1,1),id:1}],serial:1}
 ],cases:C.normalizeState({unlockedFloor:true,completed:["cargo","signal","mirror"].map((id,i)=>({id,finishedAt:i+1,quality:2})),upgrades:["terminal"]})};
 db.set(P.key,JSON.stringify(legacy));
 const v=P.open(storage,cases);
 assert.equal(v.data.selected,2);assert.equal(v.data.budget,420000);assert.equal(v.data.carry,.25);
 assert.equal(v.data.floors[0].layout.length,1);assert.equal(v.data.floors[1].layout.length,1);assert.equal(v.data.floors[2].layout.length,0);
 assert.equal(v.data.floorUnlocked,2);assert.equal(v.unlockExpert(),false);assert.equal(v.selectFloor(3),false);
 const unlocked=C.normalizeState({...legacy.cases,completed:[...legacy.cases.completed,{id:"waypoint",finishedAt:4,quality:2}]});
 assert.equal(C.available(unlocked,3),null);assert.equal(C.startCase(unlocked,"sealed",5,3).ok,false);
 v.save(v.data.floor,unlocked);
 const points=v.data.cases.balance;
 assert.ok(v.unlockExpert());assert.equal(v.unlockExpert(),false);assert.equal(v.data.cases.balance,points-P.EXPERT_COST);
 assert.equal(v.data.budget,420000);assert.ok(v.selectFloor(3));
 assert.equal(P.change(v.data.floor,buy("lab_forensics",1,1)),null);
 const extra=P.change(v.data.floor,buy("expert_materials",1,1));
 assert.ok(extra);v.save(extra);
 assert.equal(v.data.budget,346000);
 const w=P.open(storage,cases);
 assert.equal(w.data.floorUnlocked,3);assert.equal(w.data.selected,3);assert.equal(w.data.floor.layout[0].type,"expert_materials");
 const before=w.data.budget;
 assert.equal(w.accrue(1),3050);assert.equal(w.data.budget,before+3050);
 let clock=Date.now();
 const start=C.startCase(w.data.cases,"sealed",clock,3);assert.ok(start.ok);
 w.save(w.data.floor,start.state);
 for(const [idx,id] of ["sealed_index","sealed_lab","sealed_material"].entries()){
  const phase=C.currentCase(w.data.cases,clock);
  assert.equal(phase.stageIndex,idx);
  assert.ok(w.canAssign(phase.options[0]));assert.ok(!w.canAssign(phase.options[1]));
  const step=C.assignTask(w.data.cases,id,clock);assert.ok(step.ok);
  w.save(w.data.floor,step.state);
  clock=C.currentCase(w.data.cases,clock).readyAt;
 }
 assert.equal(C.collectCase(w.data.cases,clock-1).ok,false);
 const result=C.collectCase(w.data.cases,clock);assert.ok(result.ok);assert.equal(result.receipt.reward,74);
 w.save(w.data.floor,result.state);
 assert.equal(C.collectCase(w.data.cases,clock).ok,false);
 const again=P.open(storage,cases);
 assert.equal(again.data.cases.balance,points-P.EXPERT_COST+74);
 assert.equal(C.available(again.data.cases,3).id,"edition");
 assert.equal(again.data.budget,before+3050);
 assert.ok(s.data.floorUnlocked===1);
});
test("Expertise has a distinct shell, accessible stations, and work animations for both roles",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild([],null,2);
 const lab=room.scene.getObjectByName("Laboratory shell · internal elevator");
 assert.ok(!room.scene.getObjectByName("Expertise shell · archive and internal elevator"));
 room.rebuild([],null,3);
 const shell=room.scene.getObjectByName("Expertise shell · archive and internal elevator");
 assert.ok(shell.visible&&!lab.visible);
 assert.notEqual(shell.geometry.attributes.position.count,lab.geometry.attributes.position.count);
 assert.ok(shell.geometry.attributes.position.array.every(Number.isFinite));
 for(const [type,role,rate] of [["expert_materials","materials",1650],["expert_restore","restore",2050]]){
  const plan=P.change({...P.initial(),level:3},buy(type,2,1));
  assert.ok(plan);assert.equal(P.income(plan.layout),rate);
  room.rebuild(plan.layout,1,3);
  const w=room.workers[0],entry=w.group.position.clone();
  assert.equal(w.group.name,role);w.step(.1,false);assert.ok(entry.distanceTo(w.group.position)>.12);
  for(let i=0;i<80;i++)w.step(.1,false);
  const arm=w.group.getObjectByName("Sleeve"),pose=arm.rotation.x,position=w.group.position.clone();
  w.step(.11,false);assert.notEqual(arm.rotation.x,pose);assert.ok(position.distanceTo(w.group.position)<1e-8);
 }
});
test("Demo unlocks all floors, spends no points or rubles, and preserves normal save byte for byte",()=>{
 const db=new Map([["player","untouched"]]),store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(store,cases);
 normal.save(P.change(normal.data.floor,buy("sysadmin",1,1)));
 const snapshot=db.get(P.key),demo=P.open(store,cases,true),C=demo.caseEngine;
 assert.deepEqual([...db.keys()],["player",P.key]);
 assert.equal(normal.data.floorUnlocked,1);assert.equal(demo.data.floorUnlocked,5);
 assert.equal(demo.data.budget,0);assert.equal(demo.data.cases.balance,0);
 assert.ok(demo.selectFloor(3));
 const free=P.change(demo.data.floor,buy("expert_materials",2,1));
 assert.equal(free.budget,0);assert.equal(demo.save(free),true);
 assert.equal(P.change(free,buy("expert_restore",2,1)),null);
 assert.equal(P.change(free,{action:"sell",id:1}).budget,0);
 assert.equal(demo.accrue(60),0);
 for(const id of ["terminal","training","logistics"]){
  const u=C.purchaseUpgrade(demo.data.cases,id);
  assert.ok(u.ok);assert.equal(u.state.balance,0);assert.ok(demo.save(demo.data.floor,u.state));
  assert.equal(C.purchaseUpgrade(u.state,id).ok,false);
 }
 assert.equal(normal.caseEngine.purchaseUpgrade(normal.data.cases,"terminal").ok,false);
 const t=Date.now();
 let state=C.startCase(demo.data.cases,"sealed",t,3).state;
 for(const id of ["sealed_index","sealed_lab","sealed_material"]){
  assert.equal(C.currentCase(state,t).phase,"choose");
  state=C.assignTask(state,id,t).state;
 }
 const result=C.collectCase(state,t);
 assert.ok(result.ok);assert.equal(result.state.balance,74);
 assert.ok(demo.save(demo.data.floor,result.state));
 assert.equal(db.get(P.key),snapshot);
 assert.equal(db.get("player"),"untouched");
 const reread=P.open(store,cases,true);
 assert.equal(reread.data.floor.level,3);assert.equal(reread.data.floor.layout.length,1);assert.equal(reread.data.cases.balance,74);
 assert.equal(normal.save(reread.data.floor),false);
 assert.equal(P.open(store,cases).data.floor.layout[0].type,"sysadmin");
});
test("Regular upgrades consume case points once, improve only the stated system, and an abandoned case can restart",()=>{
 const normal=P.open(null,cases),C=normal.caseEngine;
 const ledger=C.normalizeState({unlockedFloor:true,completed:["cargo","signal","mirror","waypoint"].map((id,i)=>({id,finishedAt:i+1,quality:2})),upgrades:["terminal"]});
 normal.save(P.change(normal.data.floor,buy("sysadmin",1,1)),ledger);
 assert.equal(normal.accrue(1),350);
 let u=C.purchaseUpgrade(ledger,"training");
 assert.ok(u.ok);assert.equal(u.state.balance,ledger.balance-24);assert.equal(P.adjustedIncome(normal.data.floor.layout,u.state),350);
 u=C.purchaseUpgrade(u.state,"logistics");
 assert.ok(u.ok);assert.equal(u.state.balance,ledger.balance-60);
 normal.save(normal.data.floor,u.state);
 assert.equal(normal.accrue(1),403);
 const t=10000;
 const active=C.startCase(u.state,C.available(u.state,1).id,t,1);assert.ok(active.ok);
 const opt=C.currentCase(active.state,t).options[0];
 const baseline=C.startCase(ledger,C.available(ledger,1).id,t,1);
 assert.equal(opt.durationMs,Math.round(C.currentCase(baseline.state,t).options[0].durationMs*.8));
 const cancel=C.abandonCase(C.assignTask(active.state,opt.id,t).state);
 assert.ok(cancel.ok);assert.equal(cancel.state.balance,u.state.balance);
 assert.deepEqual(cancel.state.completed,u.state.completed);
 assert.ok(C.startCase(cancel.state,C.available(cancel.state,1).id,t,1).ok);
});
test("Campaign gate, final four phases, weekly rotation, late completion and ranks survive reload without duplicate rewards",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const s=P.open(storage,cases),C=s.caseEngine,onday=Date.UTC(2026,11,21),week=604800000;
 const W=C.finale.id;
 assert.equal(C.startOperation(s.data.cases,W,onday).ok,false);
 assert.equal(C.weekly(s.data.cases,onday).length,0);
 assert.equal(C.finale.stages.length,4);
 assert.deepEqual(C.finale.stages.slice(0,3).map(st=>[...new Set(st.options.map(o=>o.floor))]),[[1],[2],[3]]);
 let time=onday-100000;
 const receipts=C.STORY.map(f=>({id:f.id,quality:f.stages.length,finishedAt:time++}));
 const almost=C.normalizeState({unlockedFloor:true,expertFloor:true,completed:receipts.slice(0,-1),upgrades:["terminal"]});
 assert.equal(C.startOperation(almost,W,onday).ok,false);
 const ready=C.normalizeState({...almost,completed:receipts});
 assert.equal(C.storyDone(ready),8);assert.ok(C.finaleAvailable(ready));
 assert.equal(C.startCase(ready,W,onday,3).ok,false);
 s.save(s.data.floor,ready);
 assert.ok(s.selectFloor(3));
 const build=P.change(s.data.floor,buy("expert_materials",2,1));assert.ok(build);s.save(build);
 function run(ledger,start,id,finishAfter=0){
  let t=start;
  const open=C.startOperation(ledger,id,t);assert.ok(open.ok,id);
  let state=open.state;
  const f=C.resolveFile(id);
  for(let i=0;i<f.stages.length;i++){
   assert.equal(C.currentCase(state,t).stageIndex,i);
   const step=C.assignTask(state,f.stages[i].options[0].id,t);assert.ok(step.ok);
   state=step.state;t=C.currentCase(state,t).readyAt;
  }
  assert.equal(C.collectCase(state,t-1).ok,false);
  const done=C.collectCase(state,Math.max(t,finishAfter));assert.ok(done.ok);return done;
 }
 const final=run(s.data.cases,onday,W);
 assert.equal(final.receipt.reward,160);
 assert.equal(final.state.balance,ready.balance+160);
 assert.equal(P.distinction(final.state).bonus,10);
 assert.equal(P.adjustedIncome(build.layout,final.state),1815);
 assert.equal(C.startOperation(final.state,W,onday+100000).ok,false);
 const batch=C.weekly(final.state,onday),next=C.weekly(final.state,onday+week);
 assert.equal(batch.length,3);assert.equal(next.length,3);
 assert.ok(next.every(f=>!batch.some(b=>f.title===b.title)));
 assert.equal(C.startOperation(final.state,next[0].id,onday).ok,false);
 let ledger=final.state;
 for(let i=0;i<3;i++){
  const start=i===2?onday+week-60000:onday+110000+i*60000;
  const result=run(ledger,start,batch[i].id,i===2?onday+week+1:0);
  assert.equal(C.startOperation(result.state,batch[i].id,start+120000).ok,false);
  assert.equal(result.state.balance,ledger.balance+batch[i].reward);
  ledger=result.state;
 }
 assert.equal(P.distinction(ledger).bonus,13);
 assert.equal(P.distinction(ledger).n,3);
 assert.ok(C.startOperation(ledger,next[0].id,onday+week+2).ok);
 s.save(s.data.floor,ledger);
 const loaded=P.open(storage,cases);
 assert.equal(loaded.data.cases.balance,ledger.balance);
 assert.equal(loaded.data.floor.layout[0].type,"expert_materials");
 assert.equal(C.weekly(loaded.data.cases,onday+week)[0].title,next[0].title);
 assert.equal(C.resolveFile(batch[0].id).title,batch[0].title);
});
test("Demo can test the finale and weekly board independently without importing a campaign flag",()=>{
 const normal=P.open(null,cases),demo=P.open(null,cases,true),C=demo.caseEngine,t=Date.now();
 assert.equal(C.storyDone(demo.data.cases),0);
 assert.ok(C.finaleAvailable(demo.data.cases));assert.equal(C.weekly(demo.data.cases,t).length,4);
 assert.equal(normal.caseEngine.weekly(normal.data.cases,t).length,0);
 assert.equal(normal.caseEngine.finaleAvailable(normal.data.cases),false);
});
test("Staff experience follows the chosen worker, promotions affect income and future assignments, and moves keep the career",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const s=P.open(storage,cases),C=s.caseEngine,t0=1700000000000;
 s.save(P.change(s.data.floor,buy("sysadmin",1,1)));
 s.save(P.change(s.data.floor,buy("sysadmin",3,1)));
 s.save(P.change(s.data.floor,buy("ceo",2,3)));
 assert.equal(s.promote(1,2),false);
 function solve(ids,time,name){
  const init=C.startCase(s.data.cases,name,time,1);
  assert.ok(init.ok);s.save(s.data.floor,init.state);
  for(const [opt,id] of ids){
   assert.ok(s.assign(opt,id,time));
   const phase=C.currentCase(s.data.cases,time);
   assert.equal(phase.activeWorker.id,id);
   assert.equal(s.promote(1,id),false);
   assert.equal(s.save(P.change(s.data.floor,{action:"sell",id})),false);
   time=phase.readyAt;
  }
  const done=s.collect(time);assert.ok(done.ok);assert.equal(s.collect(time).ok,false);
  return [done,time];
 }
 const [a,t]=solve([["cargo_notes",2],["cargo_review",2]],t0,"cargo");
 assert.equal(a.gains[0].xp,3);assert.equal(P.xp(s.findWorker(1,1)),0);
 assert.equal(P.xp(s.findWorker(1,2)),3);assert.equal(s.promote(1,2),false);
 const [,later]=solve([["archive_dates",2],["archive_summary",3]],t+1,"archive");
 assert.equal(P.xp(s.findWorker(1,2)),5);assert.equal(P.xp(s.findWorker(1,3)),1);
 const rubles=s.data.budget;
 assert.ok(s.promote(1,2));assert.equal(s.data.budget,rubles-24000);
 assert.equal(P.payroll(s.findWorker(1,2)),403);
 const moved=P.change(s.data.floor,{action:"move",id:2,x:3.5,y:1,rot:0});
 assert.ok(moved);s.save(moved);
 const reload=P.open(storage,cases),worker=reload.findWorker(1,2);
 assert.equal(worker.x,3.5);assert.equal(P.xp(worker),5);assert.equal(P.tier(worker),2);
 let next=C.startCase(reload.data.cases,"exhibit",later+1,1);assert.ok(next.ok);reload.save(reload.data.floor,next.state);
 assert.ok(reload.assign("exhibit_brief",3,later+1));
 const t2=C.currentCase(reload.data.cases,later+1).readyAt;
 const opt=C.currentCase(reload.data.cases,t2).options.find(o=>o.id==="exhibit_record");
 assert.ok(reload.assign(opt.id,2,t2));assert.equal(C.currentCase(reload.data.cases,t2).remainingMs,Math.round(opt.durationMs*.85));
});
test("Expert dispatch requires senior staff on two floors and pays and awards XP exactly once",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(storage,cases),s=P.open(storage,cases,true),C=s.caseEngine,t=Date.UTC(2026,11,21);
 const add=(level,type)=>{assert.ok(s.selectFloor(level));assert.ok(s.save(P.change(s.data.floor,buy(type,2,1))));};
 add(1,"security");add(2,"lab_forensics");add(3,"expert_materials");
 const file=C.weekly(s.data.cases,t).find(f=>f.expert);
 assert.equal(file.stages.length,3);assert.equal(normal.caseEngine.weekly(normal.data.cases,t).length,0);
 assert.equal(s.candidates(file.stages[0].options[0],3).length,0);
 let start=C.startOperation(s.data.cases,file.id,t);assert.ok(start.ok);s.save(s.data.floor,start.state);
 assert.equal(s.assign(file.stages[0].options[0].id,1,t),false);
 assert.ok(s.promote(1,1));
 assert.ok(s.assign(file.stages[0].options[0].id,1,t));
 assert.ok(s.assign(file.stages[1].options[0].id,1,t));
 assert.equal(s.assign(file.stages[2].options[0].id,1,t),false);
 assert.ok(s.promote(3,1));assert.ok(s.promote(3,1));assert.equal(s.promote(3,1),false);
 assert.ok(s.assign(file.stages[2].options[0].id,1,t));
 const done=s.collect(t);
 assert.ok(done.ok);assert.equal(done.receipt.reward,175);
 assert.equal(s.collect(t).ok,false);
 assert.equal(done.gains.length,3);
 assert.equal(P.xp(s.findWorker(1,1)),1);assert.equal(P.xp(s.findWorker(3,1)),1);
 assert.equal(P.tier(s.findWorker(3,1)),3);assert.equal(s.data.budget,0);
 assert.equal(P.open(storage,cases,true).data.cases.balance,175);assert.equal(P.open(storage,cases).data.cases.balance,0);
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild(s.data.floor.layout,1,3);
 assert.ok(room.workers[0].group.getObjectByName("Qualification badge"));
});

test("A fresh regular save follows the next step from first hire through all floors and contracts across stage reloads",()=>{
 const host=new Map([["player","production-untouched"]]);
 const store={getItem:k=>host.get(k)??null,setItem:(k,v)=>{assert.ok([P.key,P.demoKey].includes(k));host.set(k,v);}};
 let s=P.open(store,cases),C=s.caseEngine,t=Date.UTC(2026,11,21,12);
 const pick=()=>s.nextObjective(t);
 const elapsed={cases:0,waiting:0,training:0},completed=[],openAt={};
 let beforeDemo;
 function hire(o,level){
  const floor=o.floor||level;
  const type=Object.keys(P.catalog).find(type=>P.catalog[type].floor===floor&&P.catalog[type].role===o.role);
  assert.ok(type);
  assert.ok(s.selectFloor(floor));
  let next;
  for(let i=0;i<100&&!next;i++){
   for(let x=0;x<5&&!next;x+=.5)for(let y=0;y<4&&!next;y+=.5)next=P.change(s.data.floor,buy(type,x,y));
   if(!next){assert.ok(s.accrue(2)>0);t+=2000;elapsed.waiting+=2;}
  }
  assert.ok(next, type);
  assert.ok(s.save(next));
 }
 function run(file){
  assert.ok(s.selectFloor(file.level));
  const result=file.kind?C.startOperation(s.data.cases,file.id,t):C.startCase(s.data.cases,file.id,t,file.level);
  assert.ok(result.ok,file.id);
  assert.ok(s.save(s.data.floor,result.state));
  assert.equal(pick().kind,"resume");
  for(let i=0;i<file.stages.length;i++){
   const current=C.currentCase(s.data.cases,t);
   assert.equal(current.phase,"choose");
   const option=[...current.options].sort((a,b)=>a.quality-b.quality).find(o=>s.canAssign(o));
   assert.ok(option,file.id);
   assert.ok(s.assign(option.id,undefined,t));
   assert.equal(C.currentCase(s.data.cases,t).phase,"running");
   assert.equal(s.collect(t).ok,false);
   const elapsedMs=C.currentCase(s.data.cases,t).remainingMs;
   const liveBudget=s.data.budget,deadline=t+elapsedMs,normalReceipt=host.get(P.key);
   if(file.id==="cargo"&&i===0){
    const demo=P.open(store,cases,true);
    assert.equal(demo.data.floorUnlocked,5);
    assert.ok(demo.selectFloor(5));assert.ok(demo.furnishSample());
    assert.equal(demo.data.budget,0);
    beforeDemo=host.get(P.demoKey);
   }
   s=P.open(store,cases);
   assert.equal(s.data.budget,liveBudget);
   assert.equal(s.data.selected,file.level);
   assert.equal(s.officeCase(deadline-1).seconds,1);
   assert.equal(s.officeCase(deadline).phase,i===file.stages.length-1?"ready":"choose");
   assert.equal(s.data.budget,liveBudget,"the remaining timer does not accrue background wages");
   assert.equal(host.get(P.key),normalReceipt,"reload and reading a later wall time leave the receipt byte-for-byte unchanged");
   t+=elapsedMs;elapsed.cases+=elapsedMs/1000;
   for(let left=elapsedMs/1000;left>1e-10;left-=2)assert.ok(s.accrue(Math.min(2,left)));
  }
  const collected=s.collect(t);
  assert.ok(collected.ok,file.id);
  assert.equal(s.collect(t).ok,false);
  completed.push(file.id);
  s=P.open(store,cases);
 }
 assert.equal(pick().kind,"starter");
 hire({role:"analyst"},1);
 for(let i=0;i<48;i++){
  const o=pick();
  if(o.kind==="rotation")break;
  if((o.kind==="weekly"&&o.file.expert)||o.kind==="practice")break;
  if(o.kind==="case"||o.kind==="finale"||o.kind==="weekly")run(o.file);
  else if(o.kind==="recruit"){
   if(o.file.expert)break;
   hire([...o.options].sort((a,b)=>a.quality-b.quality)[0],o.floor);
  }else if(o.kind==="floor2"||o.kind==="floor3"){
   const balance=s.data.cases.balance;
   assert.ok(o.kind==="floor2"?s.unlockFloor():s.unlockExpert());
   assert.equal(s.data.cases.balance,balance-o.cost);
   openAt[o.floor]=elapsed.cases+elapsed.waiting;
  }else if(o.kind==="expansion"){
   const balance=s.data.cases.balance;
   if(o.floor===5){
    const pre=s.expansionReadiness(5);
    assert.ok(pre.done&&pre.points);
    assert.equal(pre.equipment,false);assert.equal(s.unlockExpansion(5),false);
    assert.ok(s.selectFloor(4));
    for(const role of ["dispatch","logistician"]){
     const worker=s.data.floor.layout.find(o=>P.catalog[o.type].role===role);
     while(P.xp(s.findWorker(4,worker.id))<4){
      assert.ok(s.beginCourse(4,worker.id,t));
      const ms=s.courseInfo(t).remaining;
      for(let left=ms;left>0;left-=2000)s.accrue(Math.min(2000,left)/1000);
      t+=ms;elapsed.training+=ms/1000;
      assert.ok(s.finishCourse(t));
     }
     assert.ok(s.promote(4,worker.id));
    }
    assert.equal(s.expansionReadiness(5).senior,true);
    assert.equal(s.unlockExpansion(5),false);
    let useful;
    for(let i=0;i<80;i++){
     const next=P.change(s.data.floor,buy("branch_map",i%10*.5,Math.floor(i/10)*.5));
     if(next&&P.equipmentStatus(next.layout).some(e=>e.id==="branch_map"&&e.active)){useful=next;break;}
    }
    assert.ok(useful);assert.ok(s.save(useful));
    if(!s.expansionReadiness(5).budget){
     assert.equal(s.unlockExpansion(5),false);
     while(!s.expansionReadiness(5).budget){s.accrue(2);t+=2000;elapsed.waiting+=2;}
    }
   }
   const budget=s.data.budget, gate=s.expansionReadiness(o.floor);
   assert.ok(s.unlockExpansion(o.floor));assert.equal(s.unlockExpansion(o.floor),false);
   assert.equal(s.data.cases.balance,balance-o.cost);
   assert.equal(s.data.budget,budget-gate.requiredBudget);
   openAt[o.floor]=elapsed.cases+elapsed.waiting+elapsed.training;
  }else if(o.kind==="terminal"){
   const result=C.purchaseUpgrade(s.data.cases,"terminal");
   assert.ok(result.ok);
   assert.ok(s.save(s.data.floor,result.state));
  }else assert.fail(o.kind);
 }
 assert.deepEqual(completed.slice(0,9),C.CASES.map(file=>file.id));
 assert.equal(s.data.floorUnlocked,5);
 assert.deepEqual(completed.slice(9,13),C.EXPANSION.map(file=>file.id));
 assert.equal(P.distinction(s.data.cases).n,3);
 assert.equal(P.distinction(s.data.cases).bonus,13);
 assert.equal(C.expertEnabled(s.data.cases),true);
 assert.ok(openAt[5]>=450&&openAt[5]<650,"first opening of floor 5 in simulated active time");
 assert.ok(elapsed.waiting<=120,"training and other active play fund most of the expansion");
 const joint=C.coordination(s.data.cases,t);
 assert.ok(joint);
 const rank=P.distinction(s.data.cases),elapsedBefore=elapsed.cases;
 for(const stage of joint.stages){
  const basic=stage.options[0];
  if(!s.candidates(basic,5).length)hire(basic,5);
 }
 run(joint);
 assert.equal(s.data.cases.completed.at(-1).reward,165);
 assert.ok(elapsed.cases-elapsedBefore>=40&&elapsed.cases-elapsedBefore<=65);
 assert.deepEqual(P.distinction(s.data.cases),rank);
 assert.equal(host.get("player"),"production-untouched");
 assert.equal(host.get(P.demoKey),beforeDemo);
});

test("Daily practice rotates at UTC midnight, survives rollover mid-case, and neither duplicates rewards nor changes rank",()=>{
 const s=P.open(null,cases),C=s.caseEngine,t=Date.UTC(2026,11,22)-5000;
 assert.equal(C.daily(s.data.cases,t),null);
 assert.equal(C.purchaseUpgrade(s.data.cases,"academy").ok,false);
 const receipts=C.CASES.map((file,i)=>({id:file.id,finishedAt:t-90000+i,quality:file.stages.length}));
 let ledger=C.normalizeState({unlockedFloor:true,expertFloor:true,completed:receipts,upgrades:["terminal"]});
 const rank=P.distinction(ledger);
 const academy=C.purchaseUpgrade(ledger,"academy");
 assert.ok(academy.ok);
 assert.equal(academy.state.balance,ledger.balance-P.upgradesCatalog.academy.cost);
 assert.equal(C.purchaseUpgrade(academy.state,"academy").ok,false);
 ledger=academy.state;
 const first=C.daily(ledger,t);
 assert.notEqual(first.id,C.daily(ledger,t+5000).id);
 assert.equal(C.startOperation(ledger,C.daily(ledger,t+5000).id,t).ok,false);
 const start=C.startOperation(ledger,first.id,t);
 assert.ok(start.ok);
 assert.ok(s.selectFloor(1));
 s.save(s.data.floor,ledger);
 for(const stage of first.stages){
  const opt=stage.options[0],floor=opt.floor;
  assert.ok(s.selectFloor(floor));
  const type=Object.keys(P.catalog).find(type=>P.catalog[type].floor===floor&&P.catalog[type].role===opt.role);
  s.save(P.change(s.data.floor,buy(type,1,1)));
 }
 s.save(s.data.floor,start.state);
 let now=t;
 for(const stage of first.stages){
  const opt=stage.options[0];
  assert.ok(s.assign(opt.id,undefined,now));
  now=C.currentCase(s.data.cases,now).readyAt;
 }
 assert.equal(C.currentCase(s.data.cases,now).definition.id,first.id);
 const collected=s.collect(now);
 assert.ok(collected.ok);
 assert.equal(s.data.cases.balance,ledger.balance+first.reward);
 assert.equal(collected.gains.length,2);
 assert.ok(collected.gains.every(g=>g.xp===2));
 assert.deepEqual(P.distinction(s.data.cases),rank);
 assert.equal(s.collect(now).ok,false);
 assert.equal(C.startOperation(s.data.cases,first.id,now).ok,false);
 assert.ok(C.startOperation(s.data.cases,C.daily(s.data.cases,now).id,now).ok);
 assert.deepEqual(C.normalizeState(s.data.cases),s.data.cases);
});

test("HQ projects apply only the stated effects and do not spend points in isolated demo",()=>{
 const s=P.open(null,cases,true),C=s.caseEngine,start=s.data.cases;
 const projects=["academy","commissions","workflow"];
 const upgraded=projects.reduce((a,id)=>{
  const x=C.purchaseUpgrade(a,id);assert.ok(x.ok);return x.state;
 },start);
 assert.equal(upgraded.balance,start.balance);
 assert.equal(P.adjustedIncome([{type:"sysadmin"}],upgraded),403);
 assert.equal(P.adjustedIncome([{type:"sysadmin"}],start),350);
 assert.equal(C.duration(C.finale.stages[0].options[0],upgraded.upgrades),0);
 const regular=P.open(null,cases).caseEngine,option=regular.finale.stages[0].options[0];
 assert.equal(regular.duration(option,["workflow"]),Math.round(regular.duration(option,[])*.88));
 assert.equal(regular.duration(option,["academy","commissions"]),regular.duration(option,[]));
});

test("3D diagnostics report CPU and draw calls separately, with no fabricated FPS for a static frame",()=>{
 const B=BranchPerformance,m=B.measure(1000,8000);
 const frame={calls:140,triangles:7650};
 assert.equal(m.result().fps,null);
 m.record(990,1,frame);
 m.record(1000,4,frame);
 assert.equal(m.result().frames,1);
 assert.equal(m.result().fps,null);
 m.record(1040,6,{calls:160,triangles:7850});
 m.record(9100,8,frame);
 assert.deepEqual(m.result(),{frames:2,fps:25,maxGap:40,cpu:5,peak:6,calls:150,triangles:7750});
});

test("HUD refresh only resizes the backing buffer when the viewport changes",()=>{
 const viewport=BranchPerformance.viewport(),events=[];
 const write=(w,h)=>events.push([w,h]);
 for(let i=0;i<80;i++)viewport.resize(390,844,write);
 viewport.resize(844,390,write);
 viewport.resize(844,390,write);
 assert.deepEqual(events,[[390,844],[844,390]]);
});

test("Static office transforms and ray targets survive cached matrices; staff keep moving",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const layout=P.change(P.initial(),buy("sysadmin",1,1)).layout;
 room.rebuild(layout,1,1);
 const fixed=room.items.children.find(o=>o.isMesh&&o.userData.item?.id===1);
 assert.ok(fixed);
 const initial=fixed.matrixWorld.clone();
 assert.equal(fixed.matrixAutoUpdate,false);
 assert.equal(fixed.matrixWorldAutoUpdate,false);
 const center=new T.Box3().setFromObject(fixed).getCenter(new T.Vector3());
 const ray=new T.Raycaster(center.clone().add(new T.Vector3(0,6,0)),new T.Vector3(0,-1,0));
 assert.ok(ray.intersectObject(fixed).length);
 const worker=room.workers[0],position=worker.group.position.clone();
 for(let i=0;i<12;i++){
  worker.step(.045,false);
  room.scene.updateMatrixWorld();
 }
 assert.ok(worker.group.position.distanceTo(position)>.12);
 assert.ok(initial.equals(fixed.matrixWorld));
 assert.ok(ray.intersectObject(fixed).length);
});

test("Building and moving furniture retains existing walking workers and a moved desk reroutes its own worker",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 let plan=P.change(P.initial(),buy("sysadmin",1,1));
 room.rebuild(plan.layout,1,1);
 const first=room.workers[0];
 for(let i=0;i<8;i++)first.step(.045,false);
 assert.equal(first.walking(),true);
 const before=first.group.position.clone();
 plan=P.change(plan,buy("security",3.5,1));
 assert.ok(plan);
 room.rebuild(plan.layout,2,1);
 assert.equal(room.workers[0],first);
 assert.equal(first.group.position.distanceTo(before),0);
 for(let i=0;i<160;i++)first.step(.04,false);
 assert.equal(first.walking(),false);
 const dock=first.group.position.clone();
 plan=P.change(plan,{action:"move",id:1,x:1,y:.5,rot:1});
 assert.ok(plan);
 room.rebuild(plan.layout,null,1);
 assert.equal(room.workers.find(a=>a.group.userData.item.id===1),first);
 assert.equal(first.group.position.distanceTo(dock),0);
 assert.equal(first.walking(),true);
 for(let i=0;i<160;i++)first.step(.04,false);
 assert.equal(first.walking(),false);
 assert.ok(first.group.position.distanceTo(dock)>.5);
 const front=new T.Vector3(0,0,1).applyQuaternion(first.group.quaternion);
 assert.ok(Math.abs(front.x)>.95);
});
test("Assignment marker is attached only to selected staff, removed on completion and scoped to the floor",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const p=P.change(P.change(P.initial(),buy("sysadmin",1,1)),buy("security",3,1));
 room.rebuild(p.layout,null,1);
 const [first,second]=room.workers;
 room.displayAssignments(new Set([2]));
 assert.equal(first.group.getObjectByName("Assigned to case"),undefined);
 assert.ok(second.group.getObjectByName("Assigned to case").visible);
 room.displayAssignments(new Set());
 assert.equal(second.group.getObjectByName("Assigned to case").visible,false);
 const lab=P.change({...P.initial(),level:2},buy("lab_analyst",1,1));
 room.rebuild(lab.layout,null,2);
 assert.notEqual(room.workers[0],first);
 assert.equal(room.workers[0].group.getObjectByName("Assigned to case"),undefined);
});

test("Layout combinations grant a bounded floor-local bonus and update on move or sale",()=>{
 const s=P.open(null,cases),C=s.caseEngine;
 let plan=s.data.floor;
 function place(type,predicate=()=>true){
  for(let x=0;x<5;x+=.5)for(let y=0;y<4;y+=.5){
   const next=P.change(plan,buy(type,x,y));
   if(next&&predicate(next)){plan=next;return;}
  }
  assert.fail(type);
 }
 place("sysadmin");
 place("security");
 assert.equal(P.adjustedIncome(plan.layout,s.data.cases),850);
 place("server",p=>P.layoutBonus(p.layout).network);
 assert.equal(P.layoutBonus(plan.layout).bonus,4);
 place("lounge_sofa");
 place("plant_palm",p=>P.layoutBonus(p.layout).lounge);
 assert.deepEqual(P.layoutBonus(plan.layout),{lounge:true,network:true,bonus:10});
 assert.equal(P.adjustedIncome(plan.layout,s.data.cases),935);
 const palm=plan.layout.find(o=>o.type==="plant_palm");
 let moved;
 for(let x=0;x<5&&!moved;x+=.5)for(let y=0;y<4&&!moved;y+=.5){
  const next=P.change(plan,{action:"move",id:palm.id,x,y,rot:0});
  if(next&&!P.layoutBonus(next.layout).lounge)moved=next;
 }
 const sold=P.change(plan,{action:"sell",id:palm.id});
 assert.ok(moved);
 for(const changed of [moved,sold]){
  assert.deepEqual(P.layoutBonus(changed.layout),{lounge:false,network:true,bonus:4});
  assert.equal(P.adjustedIncome(changed.layout,s.data.cases),884);
 }
 assert.equal(s.save(plan),true);
 assert.equal(s.accrue(1),935);
 assert.equal(s.data.cases.balance,0);
 assert.equal(s.unlockFloor(),false);
 const secondFloor=s.data.floors[1];
 assert.equal(P.layoutBonus(secondFloor.layout).bonus,0);
 assert.equal(P.adjustedIncome(secondFloor.layout,C.normalizeState(s.data.cases)),0);
});

test("Duplicates of the same role do not qualify for the network; multiple sets cannot multiply the bonus",()=>{
 const rects=[{type:"sysadmin",x:1,y:0,rot:0},{type:"sysadmin",x:1,y:1,rot:0},
  {type:"server",x:2,y:0,rot:0},{type:"lounge_sofa",x:1,y:3,rot:0},{type:"plant_palm",x:3,y:3,rot:0}];
 assert.equal(P.layoutBonus(rects).network,false);
 assert.equal(P.layoutBonus(rects).lounge,true);
 const variants=[...rects,{...rects[1],type:"security"},{...rects[2],x:2.5},{...rects[3],x:1.5},{...rects[4],x:3.5}];
 assert.equal(P.layoutBonus(variants).network,true);
 assert.equal(P.layoutBonus(variants).bonus,10);
});

test("Finance breakdown exactly matches earned rates floor by floor, including stacked bonuses",()=>{
 const p=P.open(null,cases),C=p.caseEngine;
 const stamp=Date.UTC(2026,11,21);
 const completed=C.CASES.map((f,i)=>({id:f.id,finishedAt:stamp+i,quality:f.stages.length*2}));
 const ledger=C.normalizeState({unlockedFloor:true,expertFloor:true,completed,upgrades:["logistics","commissions"]});
 assert.ok(ledger.upgrades.includes("commissions"));
 const layout=[
  {id:1,type:"security",x:.5,y:1,rot:0,career:{tier:2,xp:4}},
  {id:2,type:"sysadmin",x:.5,y:2,rot:0},
  {id:3,type:"server",x:2,y:1,rot:0},
  {id:4,type:"lounge_sofa",x:2,y:0,rot:0},
  {id:5,type:"plant_palm",x:4,y:0,rot:0}];
 const second=[{id:1,type:"lab_analyst",x:.5,y:1,rot:0}],d=P.incomeDetails(layout,ledger);
 assert.equal(d.staffCount,2);
 assert.equal(d.base,850);
 assert.equal(d.bonuses.find(x=>x.key==="training").amount,75);
 assert.equal(d.bonuses.find(x=>x.key==="layout").percent,10);
 assert.equal(P.incomeDetails(second,ledger).bonuses.find(x=>x.key==="layout").percent,0);
 for(const rows of [layout,second,[]]){
  const snap=P.incomeDetails(rows,ledger);
  assert.equal(snap.total,P.adjustedIncome(rows,ledger));
  assert.equal(snap.base+snap.bonuses.reduce((sum,b)=>sum+b.amount,0),snap.total);
 }
});

test("Private backup preview is read-only and restore preserves the previous snapshot and other saves",()=>{
 const host=new Map([["player","production-untouched"]]);
 const store={getItem:k=>host.get(k)??null,setItem:(k,v)=>host.set(k,v)};
 const normal=P.open(store,cases),dem=P.open(store,cases,true);
 const t=Date.UTC(2026,11,21,12);
 const blank=normal.exportFile(t),demoFile=dem.exportFile(t);
 assert.ok(normal.save(P.change(normal.data.floor,buy("sysadmin",1,1))));
 const active=normal.caseEngine.startCase(normal.data.cases,"cargo",t,1);
 assert.ok(normal.save(normal.data.floor,active.state));
 const option=normal.caseEngine.currentCase(normal.data.cases,t).options[0];
 assert.ok(normal.assign(option.id,undefined,t));
 const progress=normal.exportFile(t+1),before=host.get(P.key);
 assert.equal(normal.previewBackup(progress).objects,1);
 assert.equal(normal.previewBackup(blank).objects,0);
 assert.equal(host.get(P.key),before);
 assert.throws(()=>normal.importBackup(demoFile),/wrong-mode/);
 assert.throws(()=>dem.importBackup(progress),/wrong-mode/);
 assert.throws(()=>normal.importBackup("{"),SyntaxError);
 const fake=JSON.parse(progress);fake.game.cases.active.steps[0].worker.id=99;
 assert.throws(()=>normal.importBackup(JSON.stringify(fake)),/format/);
 assert.equal(host.get(P.key),before);
 normal.importBackup(blank);
 assert.equal(normal.data.floor.layout.length,0);
 normal.importBackup(normal.previousBackup());
 assert.equal(normal.data.floor.layout.length,1);
 assert.equal(normal.data.cases.active.steps[0].worker.id,1);
 assert.equal(host.get("player"),"production-untouched");
 assert.equal(host.has(P.demoKey),false);
 assert.equal(P.open(store,cases).data.floor.layout.length,1);
});

test("Backup refuses overwrite when another browser tab saved after preview",()=>{
 const host=new Map(),storage={getItem:k=>host.get(k)??null,setItem:(k,v)=>host.set(k,v)};
 const open=P.open(storage,cases),other=P.open(storage,cases);
 const file=open.exportFile(0);
 assert.equal(open.previewBackup(file).floors,1);
 other.save(P.change(other.data.floor,buy("sysadmin",1,1)));
 assert.throws(()=>open.importBackup(file),/Concurrent edit/);
 assert.equal(open.previousBackup(),null);
 assert.equal(P.open(storage,cases).data.floor.layout.length,1);
});

test("Special files require campaign, reputation and previous file, grant a single real receipt without changing weekly rank",()=>{
 const now=Date.UTC(2026,11,21,12);
 const s=P.open(null,cases),C=s.caseEngine,[a,b,c]=C.priorityFiles;
 const valid=C.CASES.map((f,i)=>({id:f.id,finishedAt:now-60000+i,quality:f.stages.length*2}));
 const plain=C.normalizeState({unlockedFloor:true,expertFloor:true,completed:valid,upgrades:["terminal"]});
 const low=C.normalizeState({...plain,completed:valid.map((r,i)=>({...r,quality:C.CASES[i].stages.length}))});
 const pre=C.normalizeState({...plain,completed:valid.slice(0,-1)});
 assert.equal(C.priorityUnlocked(pre,a),false);
 assert.equal(C.priorityUnlocked(low,a),false);
 assert.equal(C.startOperation(low,a.id,now).ok,false);
 assert.equal(C.priorityUnlocked(plain,a),true);
 assert.equal(C.priorityUnlocked({...plain,reputation:80},b),false);
 assert.equal(C.priorityUnlocked({...plain,reputation:80},c),false);
 const active=C.startOperation(plain,a.id,now);
 assert.ok(active.ok);
 let ledger=active.state,clock=now;
 for(const stage of a.stages){
  const first=stage.options[0],worker={floor:first.floor,id:1,tier:first.minTier};
  if(first.minTier>1)assert.equal(C.assignTask(ledger,first.id,clock,{...worker,tier:1}).ok,false);
  const started=C.assignTask(ledger,first.id,clock,worker);
  assert.ok(started.ok);
  ledger=C.normalizeState(started.state);
  clock=C.currentCase(ledger,clock).readyAt;
 }
 const result=C.collectCase(ledger,clock);
 assert.ok(result.ok);
 assert.equal(result.state.balance,plain.balance+a.reward);
 assert.equal(result.state.reputation,plain.reputation+a.stages.length);
 assert.deepEqual(P.distinction(result.state),P.distinction(plain));
 assert.equal(C.startOperation(result.state,a.id,clock).ok,false);
 assert.equal(C.priorityUnlocked({...result.state,reputation:80},b),true);
 assert.equal(C.priorityUnlocked({...result.state,reputation:80},c),false);
 assert.deepEqual(C.normalizeState(result.state),result.state);
 const demo=P.open(null,cases,true);
 assert.ok(demo.caseEngine.priorityFiles.every(f=>demo.caseEngine.priorityUnlocked(demo.data.cases,f)));
});

test("Paid training gives a rare specialist XP after re-opening, without case points, reputation or double reward",()=>{
 const host=new Map(),storage={getItem:k=>host.get(k)??null,setItem:(k,v)=>host.set(k,v)};
 const t=Date.UTC(2026,11,21),raw=P.open(storage,cases),C=raw.caseEngine;
 let ledger=C.normalizeState({unlockedFloor:true,completed:[{id:"cargo",finishedAt:t-4,quality:4},{id:"archive",finishedAt:t-3,quality:4}],upgrades:["terminal"]});
 assert.ok(raw.save(P.change(raw.data.floor,buy("sysadmin",1,1)),ledger));assert.ok(raw.selectFloor(2));
 assert.ok(raw.save(P.change(raw.data.floor,buy("lab_mapper",1,1))));
 const budget=raw.data.budget;
 assert.ok(raw.beginCourse(2,1,t));
 assert.equal(raw.data.budget,budget-P.tuition(2));
 assert.equal(raw.beginCourse(1,1,t),false);
 assert.equal(raw.candidates({role:"mapper",floor:2},2).length,0);
 assert.equal(raw.save(P.change(raw.data.floor,{action:"sell",id:1})),false);
 const file=raw.exportFile(t);
 assert.ok(raw.previewBackup(file));
 const loaded=P.open(storage,cases);
 assert.equal(loaded.courseInfo(t+1000).remaining,P.COURSE_MS-1000);
 assert.equal(loaded.finishCourse(t+P.COURSE_MS-1),null);
 assert.deepEqual(loaded.finishCourse(t+P.COURSE_MS),{floor:2,id:1,xp:2});
 assert.equal(loaded.finishCourse(t+P.COURSE_MS),null);
 assert.equal(loaded.candidates({role:"mapper",floor:2},2).length,1);
 assert.equal(P.xp(loaded.findWorker(2,1)),2);
 assert.deepEqual(loaded.data.cases,ledger);
 assert.equal(loaded.data.budget,budget-P.tuition(2));
 const demo=P.open(null,cases,true);
 assert.throws(()=>demo.importBackup(file),/wrong-mode/);
});

test("Demo courses are free and instant while ordinary courses need a terminal and a free worker",()=>{
 const t=Date.UTC(2026,11,21),s=P.open(null,cases),d=P.open(null,cases,true);
 for(const game of [s,d])assert.ok(game.save(P.change(game.data.floor,buy("sysadmin",1,1))));
 assert.equal(s.beginCourse(1,1,t),false);
 assert.equal(s.courseInfo(t),null);
 assert.ok(d.beginCourse(1,1,t));
 assert.equal(d.courseInfo(t).remaining,0);
 assert.equal(d.data.budget,0);
 assert.ok(d.finishCourse(t));
 assert.equal(d.promote(1,1),true);
 assert.equal(P.tier(d.findWorker(1,1)),2);
 assert.equal(d.data.cases.balance,0);
});

test("Scene insets reserve portrait space above the controls and a separate landscape rail",()=>{
 const bounds=BranchPerformance.sceneInsets;
 assert.deepEqual(bounds(320,568,{bottom:74},{top:406,left:10},false),{top:81,right:10,bottom:169,left:10});
 assert.deepEqual(bounds(568,320,{bottom:62},{top:159,left:318},true),{top:69,right:259,bottom:9,left:10});
});

test("Only the vestibule doors open the branch and the arrow anchors over them in the city camera",()=>{
 const site=InvestigationTower.createSite(T,{x:-26,sidewalkZ:30}),camera=new T.PerspectiveCamera();
 const z=site.floorPoint(new T.Vector3()).z;
 const rayAt=(x,y)=>new T.Raycaster(new T.Vector3(x,y,z+6),new T.Vector3(0,0,-1)).intersectObjects(site.pickMeshes,false)[0];
 assert.equal(site.isDoor(rayAt(-26,1.3)),true);
 assert.equal(site.isDoor(rayAt(-23.2,1.3)),false);
 assert.equal(site.isDoor(rayAt(-26,5)),false);
 const orbit=OfficeCityCamera.create({addEventListener(){}},camera,{roadZ:13},5,{propertySites:[site],onPreset(){},reduced:()=>true});
 orbit.select("property:investigation",1);
 orbit.update(320,568,2);
 const p=site.doorPoint(new T.Vector3()).project(camera);
 assert.equal(site.isDoorFacing(camera.position),true);
 assert.ok(Math.abs(p.x)<.7&&p.y>-.7&&p.y<.5&&p.z>=-1&&p.z<=1);
 assert.equal(site.isDoorFacing(new T.Vector3(-26,1,18)),false);
 orbit.dispose();
});

test("Office gestures separate taps from pan/pinch, and bounded zoom can be reset",()=>{
 const N=BranchNavigation,g=N.pointerGesture();
 g.start(1,100,100);assert.equal(g.move(1,103,103),null);assert.equal(g.end(1).tap,true);
 g.start(1,100,100);const drag=g.move(1,130,108);assert.equal(drag.count,1);assert.equal(drag.dx,30);
 assert.equal(g.end(1).tap,false);
 g.start(1,60,120);g.start(2,120,120);
 const pinch=g.move(2,180,120);assert.equal(pinch.scale,2);assert.equal(pinch.multiple,true);
 assert.equal(g.end(2).tap,false);assert.equal(g.end(1).tap,false);
 assert.equal(g.end(1),null);
 assert.deepEqual(N.base(),{zoom:1,x:0,y:0});
 assert.equal(N.view(N.base(),30,999,999,320,568).zoom,2.6);
 assert.equal(N.view(N.base(),.2,0,0,320,568).zoom,1);
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.fit(320,568,72,160);
 const span=room.camera.right-room.camera.left;
 room.fit(320,568,72,160,0,0,{zoom:2,x:40,y:20});
 assert.ok(Math.abs((room.camera.right-room.camera.left)*2-span)<1e-8);
 assert.ok(room.camera.right+room.camera.left<0);
});

test("Old three-floor demo backups migrate without touching normal progress, and empty new floors have distinct shells",()=>{
 const stored=new Map([["player","production-untouched"]]);
 const store={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
 const old=P.open(store,cases,true);
 const blank=JSON.parse(old.exportFile(0));blank.game.floors=blank.game.floors.slice(0,3);delete blank.game.cases.expansion;
 const untouched=JSON.stringify(blank.game);
 stored.set(P.demoKey,untouched);
 const fresh=P.open(store,cases,true);
 assert.equal(stored.get(P.demoKey),untouched);
 assert.equal(fresh.data.floorUnlocked,5);
 assert.equal(fresh.previewBackup(JSON.stringify(blank)).floors,5);
 fresh.importBackup(JSON.stringify(blank));
 assert.ok(fresh.selectFloor(4));
 assert.equal(fresh.data.floor.layout.length,0);
 assert.ok(fresh.selectFloor(5));
 assert.equal(fresh.data.floor.layout.length,0);
 assert.equal(stored.has(P.key),false);
 assert.equal(stored.get("player"),"production-untouched");
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const upper=["Operations coordination shell","Executive office shell"];
 for(const floor of [4,5]){
  const type=floor===4?"ops_dispatch":"hq_strategist";
  assert.ok(fresh.selectFloor(floor));
  const next=P.change(fresh.data.floor,buy(type,2,1));
  assert.ok(next,type);
  assert.ok(fresh.save(next));
  room.rebuild(next.layout,1,floor);
  assert.equal(room.scene.getObjectByName(upper[floor-4]).visible,true);
  assert.equal(!!room.scene.getObjectByName(upper[5-floor])?.visible,false);
  assert.equal(room.workers[0].walking(),true);
  const old=room.workers[0].group.position.clone();
  for(let i=0;i<20;i++)room.workers[0].step(.05,false);
  assert.ok(old.distanceTo(room.workers[0].group.position)>.35);
  assert.ok(fresh.beginCourse(floor,1,1));
  assert.equal(fresh.finishCourse(1).xp,2);
 }
 const restored=P.open(store,cases,true);
 assert.equal(restored.data.selected,5);
 assert.equal(restored.data.floors[3].layout[0].type,"ops_dispatch");
 assert.equal(restored.data.floors[4].layout[0].type,"hq_strategist");
});

test("Preflight flags missing cross-floor roles without consuming points, cases, or changing assignments",()=>{
 const host=new Map(),storage={getItem:k=>host.get(k)??null,setItem:(k,v)=>host.set(k,v)};
 const s=P.open(storage,cases,true),C=s.caseEngine,t=Date.UTC(2026,11,21,12);
 const file=C.EXPANSION.find(f=>f.id==="director-budget");
 const hire=(floor,type)=>{
  assert.ok(s.selectFloor(floor)); const plan=P.change(s.data.floor,buy(type,2,1));assert.ok(plan);
  assert.ok(s.save(plan));
 };
 hire(5,"hq_strategist");
 assert.equal(s.readiness(file).ready,2);
 assert.equal(s.readiness(file).missing,1);
 assert.equal(s.readiness(file).stages[1].stage.title,"Оценить ресурсы");
 hire(4,"ops_dispatch");
 assert.equal(s.readiness(file).ready,3);
 assert.ok(s.beginCourse(4,1,t));
 assert.equal(s.readiness(file).ready,2);
 assert.ok(s.finishCourse(t));
 assert.equal(s.readiness(file).ready,3);
 assert.equal(s.data.cases.balance,0);
 assert.equal(s.data.cases.active,null);
 assert.equal(s.readiness(C.STORY[0]).stages.every(x=>x.duty),true);
 assert.equal(P.open(storage,cases,true).readiness(file).ready,3);
});

test("Fourth and fifth floor architecture remains within the shell with budget for mobile rendering",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const names=["Operations coordination shell","Executive office shell"];
 const colors=[];
 for(const [i,name] of names.entries()){
  room.rebuild([],null,4+i);
  const object=room.scene.getObjectByName(name),geo=object.geometry;
  assert.ok(object.visible);
  assert.ok(geo.attributes.position.count/3<3500);
  assert.ok(geo.attributes.position.array.every(Number.isFinite));
  const box=new T.Box3().setFromObject(object);
  assert.ok(box.min.x>=-5.01&&box.max.x<=5.01&&box.min.z>=-4.1&&box.max.z<=4.05&&box.max.y<2.9);
  colors.push(new Set(Array.from({length:geo.attributes.color.count},(_,i)=>
   [geo.attributes.color.getX(i),geo.attributes.color.getY(i),geo.attributes.color.getZ(i)].join(":"))));
 }
 assert.ok(colors.every(c=>c.size>=18));
 assert.ok([...colors[0]].filter(c=>!colors[1].has(c)).length>=14);
});

test("Furnishing is atomic, optional, and restricted to an empty upper demo floor",()=>{
 const host=new Map(),storage={getItem:k=>host.get(k)??null,setItem:(k,v)=>host.set(k,v)};
 const normal=P.open(storage,cases,false);
 assert.equal(normal.furnishSample(),false);
 const s=P.open(storage,cases,true);
 assert.equal(s.furnishSample(),false);
 for(const level of [4,5]){
  assert.ok(s.selectFloor(level));
  for(const other of s.data.floors.filter(f=>f.level!==level)){
   if(other.level===4&&level===5)assert.equal(other.layout.length,4);
   else assert.equal(other.layout.length,0);
  }
  assert.equal(s.data.floor.layout.length,0);
  assert.ok(s.canFurnishSample());
  assert.ok(s.furnishSample());
  assert.equal(s.data.floor.layout.length,4);
  assert.equal(P.layoutBonus(s.data.floor.layout).bonus,level===4?4:6);
  assert.equal(s.data.floor.budget,0);
  assert.equal(s.data.cases.balance,0);
  assert.equal(s.canFurnishSample(),false);
  assert.equal(s.furnishSample(),false);
 }
 const restored=P.open(storage,cases,true);
 assert.equal(restored.data.floor.layout.length,4);
 assert.ok(restored.save(P.change(restored.data.floor,{action:"sell",id:2})));
 assert.equal(restored.furnishSample(),false);
 assert.equal(restored.data.floor.layout.length,3);
 assert.equal(host.has(P.key),false);
 const then=P.open(storage,cases,true);
 assert.ok(then.selectFloor(4));
 assert.throws(()=>restored.selectFloor(4),/Concurrent edit/);
});

test("An unconfirmed or stale sample never replaces work from another tab",()=>{
 const host=new Map(),storage={getItem:k=>host.get(k)??null,setItem:(k,v)=>host.set(k,v)};
 const s=P.open(storage,cases,true);assert.ok(s.selectFloor(4));
 const stale=P.open(storage,cases,true);
 assert.ok(s.save(P.change(s.data.floor,buy("ops_dispatch",2,1))));
 assert.ok(stale.canFurnishSample());
 assert.throws(()=>stale.furnishSample(),/Concurrent edit/);
 const latest=P.open(storage,cases,true);
 assert.equal(latest.data.floor.layout.length,1);
 assert.equal(latest.furnishSample(),false);
});

test("The four upper workstations fit their build footprint and are actually different meshes",()=>{
 const s=P.open(null,cases,true),room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const signatures=new Set();
 for(const level of [4,5]){
  s.selectFloor(level);
  assert.ok(s.furnishSample());
  room.rebuild(s.data.floor.layout,null,level);
  for(const mesh of room.items.children.filter(o=>o.isMesh&&P.catalog[o.name]?.role)){
   const pos=mesh.geometry.attributes.position;
   const box=new T.Box3().setFromBufferAttribute(pos);
   assert.ok(box.min.x>=-1.001&&box.max.x<=1.001&&box.min.z>=-1.001&&box.max.z<=1.001,mesh.name);
   assert.ok(pos.count/3<780,mesh.name+":"+pos.count/3);
   assert.ok(pos.array.every(Number.isFinite));
   signatures.add(JSON.stringify([pos.count,...pos.array.slice(-90)]));
  }
 }
 assert.equal(signatures.size,4);
});

test("Every upper workstation faces its own seat in all four rotations after arrival and moves",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 for(const [type,level,side] of [["ops_dispatch",4,1],["ops_logistics",4,1],["hq_strategist",5,-1],["hq_controller",5,1]]){
  for(let rot=0;rot<4;rot++){
   const other=level===4?5:4;
   room.rebuild([],null,other);
   let desk={id:1,type,x:1.5,y:1,rot};
   const g=P.grid([desk]);const entries=g.objects.get(1).entries;
   assert.ok(g.findPath(P.door,entries),type+" "+rot);
   const assertSeat=worker=>{
    const mesh=room.items.children.find(o=>o.name===type);
    room.scene.updateMatrixWorld(true);
    const chair=room.items.worldToLocal(mesh.localToWorld(new T.Vector3(0,0,.70)));
    assert.ok(chair.distanceTo(worker.group.position)<1e-5,type+" "+desk.rot+" seat "+chair.toArray()+" vs "+worker.group.position.toArray());
    const forward=new T.Vector3(0,0,1).applyQuaternion(worker.group.quaternion);
    assert.ok(forward.dot(mesh.position.clone().sub(chair).normalize())>.999,type+" faces desk");
    assert.ok(worker.group.getObjectByName("Leg").rotation.x<-1.35);
    assert.ok(worker.group.getObjectByName("Shin").rotation.x>1.4);
   };
   room.rebuild([desk],1,level);
   const worker=room.workers[0],at=worker.group.position.clone();
   assert.ok(worker.walking());
   assert.ok(Math.abs(worker.group.getObjectByName("Leg").rotation.x)<1e-8);
   let prev=at;
   for(let f=0;f<250;f++){
    worker.step(.05,false);
    const point=worker.group.position.clone();
    const d=prev.distanceTo(point);
    assert.ok(d<=.05*2.45+1e-7,type+" movement spike");
    prev=point;
   }
   assert.equal(worker.walking(),false);assertSeat(worker);
   const turn0=worker.group.getObjectByName("Head").rotation.y;
   worker.step(.22,false);
   assert.notEqual(worker.group.getObjectByName("Head").rotation.y,turn0);
   desk={...desk,x:3,y:1.5,rot:(rot+1)%4};
   assert.ok(P.check([],desk));
   room.rebuild([desk],null,level);
   assert.equal(room.workers[0],worker);assert.ok(worker.walking());
   const last=worker.group.position.clone();worker.step(.03,false);
   assert.equal(worker.group.position.distanceTo(last),0,"stands before walking");
   for(let f=0;f<250;f++)worker.step(.05,false);
   assert.equal(worker.walking(),false);assertSeat(worker);
   worker.step(0,true);assertSeat(worker);
   const fixed=worker.group.getObjectByName("Sleeve").rotation.x;
   worker.step(.05,true);assert.equal(worker.group.getObjectByName("Sleeve").rotation.x,fixed);
   const model=room.items.children.find(o=>o.name===type);
   assert.ok(Math.abs(Math.cos(model.rotation.y-desk.rot*Math.PI/2)-side)<1e-6);
  }
 }
});

test("Roster and assignment suggestions respect training, qualifications, and exact case stage",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(storage,cases,false);
 assert.deepEqual(normal.roster().map(f=>f.unlocked),[true,false,false,false,false]);
 let s=P.open(storage,cases,true);const C=s.caseEngine,t=Date.UTC(2026,11,21);
 const add=(level,type,x,y)=>{
  assert.ok(s.selectFloor(level));const next=P.change(s.data.floor,buy(type,x,y));assert.ok(next);assert.ok(s.save(next));
 };
 add(4,"ops_dispatch",1,1);
 add(5,"hq_strategist",1,1);
 add(5,"hq_strategist",3,1);
 add(5,"hq_controller",3,2.5);
 assert.ok(s.promote(5,2));
 const file=C.EXPANSION.find(f=>f.id==="director-budget"),[stage1,stage2,stage3]=file.stages;
 const strat=stage1.options[0],controller=stage3.options[1];
 assert.deepEqual(s.assignmentOptions(strat,5).people.map(w=>w.id),[2,1]);
 assert.equal(s.assignmentOptions(strat,5).recommended.id,2);
 assert.equal(s.assignmentOptions(controller,5).recommended,null,"below tier II");
 assert.ok(s.beginCourse(5,2,t));
 assert.equal(s.assignmentOptions(strat,5).recommended.id,1,"do not recommend a worker in training");
 assert.equal(s.assignmentOptions(strat,5).training,1);
 assert.deepEqual(s.roster()[4].counts,{free:2,case:0,training:1});
 assert.ok(s.finishCourse(t));
 let result=C.startCase(s.data.cases,file.id,t,5);assert.ok(result.ok);assert.ok(s.save(s.data.floor,result.state));
 const key=()=>s.assignmentKey(C.currentCase(s.data.cases,t+100));
 const first=key();
 assert.ok(s.beginCourse(5,2,t+1));
 assert.equal(s.assign(strat.id,2,t+2,first),false);
 assert.equal(s.data.cases.active.steps.length,0);
 assert.ok(s.finishCourse(t+2));
 assert.ok(s.assign(strat.id,1,t+3,first),"manual selection beats suggestion");
 assert.deepEqual(s.roster()[4].counts,{free:2,case:1,training:0});
 assert.equal(s.assign(stage2.options[0].id,1,t+4,first),false,"old stage refuses even a now-valid action");
 assert.ok(s.assign(stage2.options[0].id,1,t+4,key()),"same id on different floor is not the same employee");
 assert.equal(s.roster()[3].counts.case,1);
 const repeated=stage3.options[0];
 s=P.open(storage,cases,true);
 assert.ok(s.assignmentOptions(repeated,5).people.some(w=>w.id===1),"earlier participant may work another sequential stage");
 assert.ok(s.assign(repeated.id,1,t+5,key()));
 assert.equal(s.roster()[4].counts.case,1,"a worker counts once across multiple stages");
 assert.ok(s.collect(t+5).ok);
 assert.deepEqual(s.roster()[4].counts,{free:3,case:0,training:0});
 assert.equal(db.has(P.key),false);
});


test("Cash and promotion estimates use actual floor rates, not a fictional reward",()=>{
 const s=P.open(null,cases,true),C=s.caseEngine,t=Date.UTC(2026,11,21);
 assert.deepEqual(P.cashForecast(125000,100000,1000),{missing:25000,seconds:25});
 assert.deepEqual(P.cashForecast(125000,100001,1000),{missing:24999,seconds:25});
 assert.deepEqual(P.cashForecast(125000,0,0),{missing:125000,seconds:null});
 assert.deepEqual(P.cashForecast(125000,125000,0),{missing:0,seconds:0});
 assert.equal(P.payback(125000,2400),53);
 assert.equal(P.payback(220000,0),null);
 assert.ok(s.selectFloor(4));assert.ok(s.furnishSample());
 const add=C.purchaseUpgrade(s.data.cases,"logistics",t);assert.ok(add.ok);
 assert.ok(s.save(s.data.floor,add.state));
 const rate=()=>P.adjustedIncome(s.data.floor.layout,s.data.cases);
 const before=rate(),predicted=P.nextPay(s.data.floor.layout,s.data.cases,1);
 assert.ok(predicted>0);
 assert.ok(s.promote(4,1));assert.equal(rate()-before,predicted);
 assert.ok(s.promote(4,1));assert.equal(P.nextPay(s.data.floor.layout,s.data.cases,1),null);
 assert.equal(P.nextPay(s.data.floor.layout,s.data.cases,3),null);
});

test("Construction previews and unchanged furniture reuse geometry, while sales and floor changes dispose it",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(T,group,dimensions){
  if(dimensions.length)group.add(new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.Texture()})));
 }});
 const layout=[{id:1,type:"ops_dispatch",x:.5,y:.5,rot:0},{id:2,type:"plant_palm",x:4,y:3,rot:0}];
 room.rebuild(layout,null,4);
 const [contact,first,person,second]=room.items.children;
 const count={contact:0,texture:0,first:0,second:0,ghost:0,tile:0};
 contact.geometry.addEventListener("dispose",()=>count.contact++);
 contact.material.map.addEventListener("dispose",()=>count.texture++);
 first.geometry.addEventListener("dispose",()=>count.first++);
 second.geometry.addEventListener("dispose",()=>count.second++);
 room.rebuild(layout,null,4);
 assert.deepEqual(room.items.children,[contact,first,person,second]);
 room.rebuild([{...layout[0],career:{tier:1,xp:2}},layout[1]],null,4);
 assert.deepEqual(room.items.children,[contact,first,person,second]);
 const draft={...layout[0]};
 room.mark(draft,true);
 const preview=room.scene.getObjectByName("Branch construction preview");
 const [ghost,tile]=preview.children;
 ghost.geometry.addEventListener("dispose",()=>count.ghost++);
 tile.geometry.addEventListener("dispose",()=>count.tile++);
 assert.equal(first.visible,false);assert.equal(person.visible,false);assert.equal(second.visible,true);
 for(let i=0;i<80;i++){
  const proposal={...draft,x:1+i%3*.5,y:1+i%2*.5,rot:i%4};
  room.mark(proposal,false);assert.deepEqual(preview.children,[ghost,tile]);
  assert.equal(ghost.rotation.y,proposal.rot*Math.PI/2);
  assert.equal(ghost.material.emissive.clone().multiplyScalar(1/.27).getHex(),0xff443c);
 }
 room.mark(null);
 assert.ok(first.visible&&person.visible);
 assert.equal(preview.children.length,0);
 assert.equal(count.ghost,1);assert.equal(count.tile,1);
 const moved={...layout[0],x:2,rot:1};
 room.rebuild([moved,layout[1]],null,4);
 assert.equal(room.items.children[1],first);assert.equal(first.userData.item,moved);
 assert.equal(room.items.children[3],second);assert.equal(first.rotation.y,Math.PI/2);
 room.scene.updateMatrixWorld(true);
 assert.ok(room.items.worldToLocal(first.getWorldPosition(new T.Vector3())).distanceTo(first.position)<1e-8);
 assert.deepEqual([count.contact,count.texture,count.first,count.second],[1,1,0,0]);
 room.rebuild([moved],null,4);
 assert.equal(count.second,1);assert.equal(count.first,0);
 room.rebuild([],null,5);
 assert.equal(count.first,1);assert.equal(count.second,1);
 assert.equal(room.items.children.length,0);assert.equal(room.workers.length,0);
});

test("New lobby and city vestibule share a door without blocking the entrance or build area",()=>{
 const site=InvestigationTower.createSite(T,{x:-26,sidewalkZ:30});
 const door=site.floorPoint(new T.Vector3());
 const eyes=[new T.Vector3(door.x,3.8,37),new T.Vector3(door.x-4,5,39),new T.Vector3(door.x+4,5,39)];
 for(const eye of eyes){
  assert.ok(site.isDoorFacing(eye));
  const ray=new T.Raycaster(eye,door.clone().sub(eye).normalize());
  assert.ok(site.isDoor(ray.intersectObject(site.art)[0]));
 }
 const edge=new T.Vector3(door.x+1.53,1.42,door.z);
 const flank=new T.Raycaster(eyes[0],edge.clone().sub(eyes[0]).normalize());
 assert.ok(!site.isDoor(flank.intersectObject(site.art)[0]));
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild([],null,1);room.scene.updateMatrixWorld(true);
 const shell=room.scene.getObjectByName("Ground-floor lobby"),a=shell.geometry.attributes.position;
 assert.ok(shell.visible);assert.ok(a.count/3<1400);
 assert.equal(room.items.children.length,0);
 assert.equal(P.grid([]).accessibleObjects(P.door).size,0);
 for(const x of [1,2.5,4])assert.ok(P.change(P.initial(),buy("sysadmin",x,1)));
 // All internal structure over desktop height stays tight against the two cutaway walls.
 for(let i=0;i<a.count;i++)if(a.getY(i)>.55)assert.ok(a.getX(i)<-4.39||a.getZ(i)<-3.54);
 room.rebuild([],null,5);
 const full=room.scene.getObjectByName("Executive office shell");
 assert.equal(shell.visible,false);assert.equal(full.visible,true);
});

test("Headquarters goals derive from actual layouts, position tiers, and expert receipts without writes",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(storage,cases,false);
 assert.equal(normal.headquarters().opened,false);
 assert.equal(normal.headquarters().unlocked,false);
 let s=P.open(storage,cases,true);const C=s.caseEngine,t=Date.UTC(2026,11,21,12);
 const goal=id=>s.headquarters().goals.find(g=>g.id===id);
 function add(floor,type,points=[]){
  assert.ok(s.selectFloor(floor));
  const options=points.length?points:Array.from({length:80},(_,i)=>[i%10*.5,Math.floor(i/10)*.5]);
  for(const [x,y] of options){
   const f=P.change(s.data.floor,buy(type,x,y));if(!f)continue;
   assert.ok(s.save(f));return f.serial;
  }
  assert.fail("layout for "+type);
 }
 const singleRole={1:"security",2:"lab_forensics",3:"expert_materials",4:"ops_dispatch",5:"hq_controller"};
 for(const floor of P.FLOORS){
  const id=add(floor,singleRole[floor],[[.5,.5]]);
  assert.ok(s.promote(floor,id));
  if(floor<=3){add(floor,"lounge_sofa",[[3,2.5]]);add(floor,"plant_palm",[[1.5,3.5]]);}
 }
 assert.equal(s.headquarters().opened,true);
 assert.equal(s.headquarters().unlocked,false);
 assert.equal(goal("senior").done,5);
 assert.equal(goal("layout").done,3);
 assert.equal(goal("expert").done,0);
 const snapshot=db.get(P.demoKey);const direct=s.headquarters();assert.deepEqual(s.headquarters(),direct);
 assert.equal(db.get(P.demoKey),snapshot);
 function run(file,quality){
  assert.ok(s.selectFloor(file.level));
  const o=file.kind?C.startOperation(s.data.cases,file.id,t):C.startCase(s.data.cases,file.id,t,file.level);
  assert.ok(o.ok,file.id);assert.ok(s.save(s.data.floor,o.state));
  for(const stage of file.stages){
   const opt=stage.options[quality],list=s.candidates(opt,file.level),key=s.assignmentKey(C.currentCase(s.data.cases,t));
   assert.ok(list.length,opt.id);assert.ok(s.assign(opt.id,list[0].id,t,key));
  }
  const done=s.collect(t);
  assert.ok(done.ok);return done.receipt;
 }
 // Only the required first-floor records advance the fourth floor.
 add(2,"lab_analyst"); add(4,"ops_logistics");
 // Play the lower expansion files so the fifth-floor council is actually the next case.
 const original=C.EXPANSION;
 run(original[0],0);
 run(original[1],0);
 add(5,"hq_strategist");
 run(original[2],0);
 run(original[3],0);
 assert.equal(s.headquarters().unlocked,true);
 const weekly=C.weekly(s.data.cases,t),expert=weekly.find(f=>f.expert);
 const highTypes={1:"ceo",2:"lab_auditor",3:"expert_restore"};
 for(const [floor,type] of Object.entries(highTypes)){
  const id=add(+floor,type);assert.ok(s.promote(+floor,id));
  if(+floor===1)assert.ok(s.promote(+floor,id));
 }
 for(const file of weekly.filter(f=>!f.expert))run(file,0);
 assert.equal(goal("expert").done,0,"ordinary contracts don't count");
 assert.equal(run(expert,1).quality,6);
 assert.equal(goal("expert").done,6);
 assert.equal(s.headquarters().done,3);
 assert.ok(s.promote(3,1));
 const mapper=add(2,"lab_mapper"),analyst=add(1,"sysadmin");
 assert.ok(s.promote(2,mapper));assert.ok(s.promote(1,analyst));
 for(const file of C.priorityFiles)run(file,0);
 assert.equal(goal("special").done,3);
 assert.equal(s.headquarters().done,4);
 const exact=s.headquarters();
 s=P.open(storage,cases,true);
 assert.deepEqual(s.headquarters(),exact);
 assert.equal(db.has(P.key),false);
});

test("Lab and expertise have distinct perimeter-only architecture and preserve arrival routes",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const names=["Laboratory shell · internal elevator","Expertise shell · archive and internal elevator"];
 const staff=["lab_forensics","expert_restore"];
 for(const level of [2,3]){
  const type=staff[level-2],name=names[level-2];
  for(let rot=0;rot<4;rot++){
   room.rebuild([],null,1);
   const item={id:1,type,x:2,y:1,rot};
   assert.ok(P.check([],item));
   const g=P.grid([item]);assert.ok(g.findPath(P.door,g.objects.get(1).entries));
   room.rebuild([item],1,level);
   assert.ok(room.workers[0].walking());
   for(let j=0;j<250;j++)room.workers[0].step(.05,false);
   const worker=room.workers[0];
   assert.ok(!worker.walking());
   const samples=[];
   for(let j=0;j<190;j++){worker.step(.05,false);samples.push(...worker.group.children.filter(o=>o.name==="Sleeve").map(o=>o.rotation.z));}
   assert.ok(samples.some(x=>level===2?x<-.10:x>.13),"distinct final working gesture");
   worker.step(.05,true);assert.ok(worker.group.children.filter(o=>o.name==="Sleeve").every(o=>o.rotation.z===0));
  }
  const shell=room.scene.getObjectByName(name),pos=shell.geometry.attributes.position;
  assert.ok(shell.visible);
  assert.ok(pos.count/3<2200);
  assert.ok(pos.array.every(Number.isFinite));
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>.52)assert.ok(pos.getX(i)<-4.39||pos.getZ(i)<-3.49);
 }
});

test("Lab and expertise furnish examples opt in on their own demo floors only",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const s=P.open(storage,cases,true);
 for(const level of [2,3]){
  assert.ok(s.selectFloor(level));assert.ok(s.canFurnishSample());assert.ok(s.furnishSample());
  assert.equal(P.layoutBonus(s.data.floor.layout).bonus,level===2?4:6);
  assert.equal(s.data.floor.layout.filter(o=>P.catalog[o.type].floor===level).length,2);
  assert.equal(s.canFurnishSample(),false);assert.equal(s.furnishSample(),false);
  assert.equal(s.data.floor.budget,0);assert.equal(s.data.cases.balance,0);
 }
 assert.equal(s.data.floors[0].layout.length,0);
 assert.equal(db.has(P.key),false);
});

test("Office signals switch at the real deadline, survive reload, and highlight only the current actor",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 let s=P.open(storage,cases,false);const C=s.caseEngine,t=Date.UTC(2026,11,21,12);
 const first=C.STORY[0],option=first.stages[0].options[0];
 const type=Object.keys(P.catalog).find(type=>P.catalog[type].floor===1&&P.catalog[type].role===option.role);
 assert.ok(type);
 const placed=P.change(s.data.floor,buy(type,2,1));assert.ok(s.save(placed));
 const attempt=C.startCase(s.data.cases,first.id,t,1);assert.ok(attempt.ok);assert.ok(s.save(s.data.floor,attempt.state));
 assert.equal(s.officeCase(t).phase,"choose");
 assert.ok(s.assign(option.id,1,t));
 const deadline=t+C.duration(option,s.data.cases.upgrades);
 let signal=s.officeCase(t+1);
 assert.equal(signal.stage,1);assert.equal(signal.phase,"running");
 assert.deepEqual([signal.worker.floor,signal.worker.id,signal.worker.item.type],[1,1,type]);
 assert.equal(signal.participants.size,1);
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild(s.data.floor.layout,null,1);
 assert.equal(room.displayAssignments(new Set([1]),signal.worker.id),true);
 assert.equal(room.displayAssignments(new Set([1]),signal.worker.id),false);
 const marker=room.workers[0].group.getObjectByName("Assigned to case");
 assert.equal(marker.material.color.getHex(),0x89fbe0);
 const stored=db.get(P.key);
 s=P.open(storage,cases,false);
 assert.equal(s.officeCase(deadline-1).seconds,1);
 signal=s.officeCase(deadline);
 assert.equal(signal.phase,"choose");assert.equal(signal.stage,2);
 assert.equal(signal.seconds,0);assert.equal(signal.worker,null);
 assert.equal(signal.participants.get("1:1").id,1);
 assert.equal(db.get(P.key),stored,"time display never writes");
 assert.equal(room.displayAssignments(new Set([1])),true);
 assert.equal(room.workers[0].group.getObjectByName("Assigned to case"),marker);
 assert.equal(marker.material.color.getHex(),0xf8d78e);
 const duty=first.stages[1].options.find(o=>!s.candidates(o,1).length)||first.stages[1].options[0];
 assert.ok(s.assign(duty.id,undefined,deadline));
 const end=deadline+C.duration(duty,s.data.cases.upgrades);
 assert.equal(s.officeCase(end).phase,"ready");
 assert.ok(s.collect(end).ok);assert.equal(s.officeCase(end),null);
});

test("Joint checks rotate through all floors, use qualified routes and pay only once per UTC week",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(storage,cases,false);
 let s=P.open(storage,cases,true);const C=s.caseEngine,t=Date.UTC(2026,11,21),week=7*86400000;
 assert.equal(normal.caseEngine.coordination(normal.data.cases,t),null);
 assert.equal(C.coordination(s.data.cases,t),null);
 function add(floor,type){
  assert.ok(s.selectFloor(floor));
  for(let i=0;i<80;i++){
   const f=P.change(s.data.floor,buy(type,i%10*.5,Math.floor(i/10)*.5));
   if(!f)continue;
   assert.ok(s.save(f));assert.ok(s.promote(floor,f.serial));return;
  }
  assert.fail(type);
 }
 for(const [type,meta] of Object.entries(P.catalog))if(meta.floor)add(meta.floor,type);
 function run(file,time,deep,after=time){
  assert.ok(s.selectFloor(file.level));
  const result=file.kind?C.startOperation(s.data.cases,file.id,time):C.startCase(s.data.cases,file.id,time,file.level);
  assert.ok(result.ok,file.id);assert.ok(s.save(s.data.floor,result.state));
  const rank=P.distinction(s.data.cases);
  let projected;
  for(const [i,stage] of file.stages.entries()){
   const opt=stage.options[deep?1:0],when=i===0?time:after;
   const candidate=s.candidates(opt,file.level)[0];
   assert.ok(candidate,opt.id);
   if(file.kind==="coordination"){
    const projection=s.caseForecast(when),range=projection.options.find(o=>o.id===opt.id).range;
    assert.ok(range);
    assert.equal(projection.quality,i*(deep?2:1));
    if(i===file.stages.length-1)projected=range;
   }
   if(file.kind==="coordination")assert.equal(C.assignTask(s.data.cases,opt.id,when,null).ok,false);
   assert.ok(s.assign(opt.id,candidate.id,when));
   if(i===0&&after!==time)s=P.open(storage,cases,true);
  }
  const done=s.collect(after);
  assert.ok(done.ok);assert.equal(s.collect(after).ok,false);
  if(file.kind==="coordination"){
   assert.deepEqual(projected,{min:done.receipt.reward,max:done.receipt.reward});
   assert.deepEqual(P.distinction(s.data.cases),rank);
  }
  return done.receipt;
 }
 for(const file of C.EXPANSION)run(file,t,false);
 const first=C.coordination(s.data.cases,t),second=C.coordination(s.data.cases,t+week),third=C.coordination(s.data.cases,t+2*week);
 assert.equal(C.coordination(s.data.cases,t+week-1).id,first.id);
 assert.equal(new Set([first.title,second.title,third.title]).size,3);
 for(const f of [first,second,third]){
  assert.deepEqual(f.stages.map(stage=>stage.options[0].floor).sort(),[1,2,3,4,5]);
  assert.ok(f.stages.every(stage=>stage.options[0].minTier===1&&stage.options[1].minTier===2));
 }
 for(const r of [first,second,third])assert.equal(C.resolveFile(r.id).title,r.title);
 assert.equal(C.startOperation(s.data.cases,second.id,t).ok,false);
 const start=t+week-3,end=t+week+1;
 const basic=run(first,start,false,end);
 assert.equal(basic.reward,165);assert.equal(basic.quality,5);
 assert.equal(C.startOperation(s.data.cases,first.id,end).ok,false);
 const advanced=run(second,end,true);
 assert.equal(advanced.reward,248);assert.equal(advanced.quality,10);
 assert.equal(C.startOperation(s.data.cases,second.id,end+1).ok,false);
 assert.equal(s.data.cases.completed.filter(r=>r.id.startsWith("coordination-")).length,2);
 assert.equal(C.weekly(s.data.cases,end).length,4,"existing contracts unchanged");
 const saved=P.open(storage,cases,true);
 assert.equal(saved.data.cases.balance,s.data.cases.balance);
 assert.equal(db.has(P.key),false);
});

test("Layout inspector reflects economic links, distinct roles, moves, and removes its geometry when hidden",()=>{
 const role=(id,type,x,y,rot=0)=>({id,type,x,y,rot});
 const anchor=role(1,"server",2,1),two=role(2,"ops_dispatch",1,1),same=role(3,"ops_dispatch",3,1),distinct=role(4,"ops_logistics",3,2);
 const near=[anchor,two,same,distinct],duplicate=near.slice(0,3);
 assert.equal(P.inspectLayout([], "network").status,"missing-anchor");
 assert.equal(P.inspectLayout([anchor], "network").status,"missing-target");
 assert.equal(P.inspectLayout(duplicate,"network").status,"different-role");
 const ready=P.inspectLayout(near,"network");
 assert.equal(ready.status,"ready");
 assert.deepEqual(ready.matches.map(w=>w.item.id),[2,4]);
 assert.equal(P.layoutBonus(near).network,true);
 const far=[role(1,"server",0,0),role(2,"ops_dispatch",1,0),role(4,"ops_logistics",4,3)];
 const f=P.inspectLayout(far,"network");
 assert.equal(f.status,"far");assert.equal(f.linked,1);
 assert.equal(P.layoutBonus(far).network,false);
 const sofa=role(5,"lounge_sofa",1,1),palm=role(6,"plant_palm",3,1);
 assert.equal(P.inspectLayout([sofa,palm],"lounge").status,"ready");
 const moved=role(5,"lounge_sofa",1,1,1),distant=role(6,"plant_palm",4,3);
 assert.equal(P.inspectLayout([moved,distant],"lounge").status,"far");
 assert.equal(P.layoutBonus([moved,distant]).lounge,false);
 for(let i=0;i<80;i++){
  const layout=[role(1,"server",i%7*.5,i%5*.5),role(2,"ops_dispatch",3,1),role(4,"ops_logistics",1,3),role(5,"lounge_sofa",1,1,i%4),role(6,"plant_palm",i%8*.5,i%6*.5)];
  for(const key of ["network","lounge"])assert.equal(P.inspectLayout(layout,key).status==="ready",P.layoutBonus(layout)[key]);
 }
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const links=room.scene.getObjectByName("Layout links");
 assert.equal(links.children.length,0);
 room.showLayoutLinks(ready);
 assert.equal(links.children.length,1);
 const mesh=links.children[0];
 assert.equal(mesh.geometry.attributes.position.count,28);
 let disposed=0;mesh.geometry.addEventListener("dispose",()=>disposed++);
 room.showLayoutLinks(ready);assert.equal(links.children[0],mesh);
 room.showLayoutLinks(f);assert.equal(disposed,1);assert.equal(links.children.length,1);
 room.showLayoutLinks(null);assert.equal(links.children.length,0);
});

test("First-floor employees reach correctly rotated workplaces and use role-specific working poses",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 for(const type of ["sysadmin","ceo","security"]){
  const desk=type!=="security";
  for(let rot=0;rot<4;rot++){
   room.rebuild([],null,2);
   const item={id:1,type,x:1.5,y:1,rot};
   const g=P.grid([item]);assert.ok(g.findPath(P.door,g.objects.get(1).entries),type+" "+rot);
   room.rebuild([item],1,1);
   const worker=room.workers[0],model=room.items.children.find(o=>o.name===type);
   assert.ok(worker.walking());
   for(let i=0;i<230;i++)worker.step(.05,false);
   assert.equal(worker.walking(),false);
   const contact=room.items.worldToLocal(model.localToWorld(new T.Vector3(0,0,desk?.70:.583)));
   assert.ok(worker.group.position.distanceTo(contact)<1e-8,type+" at workstation");
   const forward=new T.Vector3(0,0,1).applyQuaternion(worker.group.quaternion);
   assert.ok(forward.dot(model.position.clone().sub(contact).normalize())>.999);
   const leg=worker.group.getObjectByName("Leg"),shin=worker.group.getObjectByName("Shin");
   assert.equal(!!shin,desk);
   if(desk){assert.ok(leg.rotation.x<-1.35);assert.ok(shin.rotation.x>1.4);}
   else{
    assert.ok(Math.abs(leg.rotation.x)<1e-8);
    const poses=[];
    for(let i=0;i<160;i++){worker.step(.05,false);poses.push(...worker.group.children.filter(o=>o.name==="Sleeve").map(o=>o.rotation.z));}
    assert.ok(poses.some(x=>x<-.17),"operative leans to the field tablet");
   }
   const pos=model.geometry.attributes.position,box=new T.Box3().setFromBufferAttribute(pos);
   assert.ok(box.min.x>=-1.001&&box.max.x<=1.001&&box.min.z>=-1.001&&box.max.z<=1.001,type);
   assert.ok(pos.count/3<660,type+" mesh budget");
  }
 }
});

test("Course preparation recommends the closest qualified worker and counts a paid course only once",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const t=Date.UTC(2026,11,21),s=P.open(storage,cases),C=s.caseEngine;
 const ledger=C.normalizeState({unlockedFloor:true,completed:[{id:"cargo",finishedAt:t-4,quality:4},{id:"archive",finishedAt:t-3,quality:4}],upgrades:["terminal"]});
 assert.ok(s.save(P.change(s.data.floor,buy("sysadmin",1,1)),ledger));assert.ok(s.selectFloor(2));
 assert.ok(s.save(P.change(s.data.floor,buy("lab_mapper",1,1))));
 assert.ok(s.save(P.change(s.data.floor,buy("lab_mapper",3,1))));
 const observe=(goal,now=t)=>s.preparation(2,"mapper",goal,now);
 assert.deepEqual(observe(2).map(p=>p.item.id),[1,2]);
 assert.equal(observe(2)[0].cost,88000);
 assert.equal(observe(2)[0].ms,180000);
 for(let i=0;i<20;i++)s.accrue(2);
 assert.ok(s.beginCourse(2,2,t));
 const halfway=observe(2,t+45000);
 assert.equal(halfway[0].item.id,2);
 assert.equal(halfway[0].status,"training");
 assert.equal(halfway[0].courses,1);
 assert.equal(halfway[0].ms,135000);
 assert.equal(halfway[0].cost,62000);
 assert.equal(halfway[1].status,"occupied");
 assert.equal(s.preparation(2,"auditor",3,t).length,0);
 const before=db.get(P.key);
 assert.deepEqual(observe(2,t+45000),halfway);
 assert.equal(db.get(P.key),before,"forecast is read-only");
 assert.ok(s.finishCourse(t+P.COURSE_MS));
 assert.equal(observe(3,t+P.COURSE_MS)[0].cost,238000);
 assert.ok(s.beginCourse(2,2,t+P.COURSE_MS));
 assert.ok(s.finishCourse(t+P.COURSE_MS*2));
 assert.equal(observe(2)[0].status,"promote");
 assert.ok(s.promote(2,2));
 assert.equal(observe(2)[0].status,"ready");
 assert.equal(observe(2)[0].cost,0);
 assert.equal(observe(3)[0].cost,176000);
 assert.deepEqual(P.open(storage,cases).preparation(2,"mapper",3,t),observe(3));
});

test("Private city flight is continuous, pauses across hidden time, and lands on the real sidewalk door",()=>{
 const nav=BranchNavigation,site=InvestigationTower.createSite(T,{x:-26,sidewalkZ:30}),entry=nav.entryPreset(site.framing);
 const w=320,h=640,canvas=Object.assign(new EventTarget(),{clientWidth:w,clientHeight:h});
 const camera=new T.PerspectiveCamera(),clock=nav.flightClock();
 let reduced=false;
 const orbit=OfficeCityCamera.create(canvas,camera,{roadZ:34},5,{propertySites:[site,entry],pick(){},onPreset(){},reduced:()=>reduced});
 orbit.update(w,h,clock.tick(1000));
 const start=camera.position.clone();
 assert.ok(orbit.select("property:entry",clock.now()));
 orbit.update(w,h,clock.now());assert.ok(start.distanceTo(camera.position)<1e-8);
 for(let i=1;i<=16;i++)orbit.update(w,h,clock.tick(1000+33*i));
 const halfway=camera.position.clone();
 assert.ok(start.distanceTo(halfway)>4);
 clock.pause();orbit.update(w,h,clock.tick(61000));
 assert.ok(halfway.distanceTo(camera.position)<1e-8,"time spent hidden must not jump to the end");
 let prev=halfway;
 for(let i=1;i<=35;i++){
  orbit.update(w,h,clock.tick(61000+33*i));
  assert.ok(prev.distanceTo(camera.position)<5,"no frame jump");
  prev=camera.position.clone();
 }
 const end=camera.position.clone();
 const door=site.doorPoint(new T.Vector3()).project(camera),click=site.floorPoint(new T.Vector3()).project(camera);
 const y=(1-door.y)*h/2;
 assert.ok(y>110&&y<510&&Math.abs(door.x)<.80,"arrow remains outside the HUD");
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(click.x,click.y),camera);
 assert.ok(site.isDoor(ray.intersectObject(site.art)[0]),"tap reaches the actual door");
 const snap=orbit.version();
 for(let i=1;i<=5;i++)orbit.update(w,h,clock.tick(63000+33*i));
 assert.equal(orbit.version(),snap,"settled view stops moving the camera");
 for(const [width,height] of [[390,844],[568,320]]){
  orbit.update(width,height,clock.now());
  const ndc=site.doorPoint(new T.Vector3()).project(camera);
  assert.ok(Math.abs(ndc.x)<.8&&Math.abs(ndc.y)<.8,"door stays in frame on rotation");
 }
 reduced=true;assert.ok(orbit.select("home",clock.now()));orbit.update(w,h,clock.now());
 assert.ok(camera.position.distanceTo(end)>20,"reduced motion moves directly home");
 assert.ok(orbit.select("property:entry",clock.now()));orbit.update(w,h,clock.now());
 assert.ok(camera.position.distanceTo(end)<1e-6);
 orbit.dispose();
});

test("The first-floor shortcut follows hire, field case and lab unlock without flags or charges",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 let s=P.open(storage,cases),C=s.caseEngine,t=Date.UTC(2026,11,21,12);
 const starter=s.entryObjective();
 assert.deepEqual(starter,{kind:"starter",type:"sysadmin",price:15000});
 assert.equal(db.size,0,"looking at the shortcut never writes");
 assert.equal(s.canUnlockLab(),false);
 assert.equal(s.unlockFloor(),false);
 assert.equal(s.save(P.change(s.data.floor,buy(starter.type,2,1.5))),true);
 assert.equal(s.data.budget,145000);
 const step=s.entryObjective(); assert.equal(step.kind,"case"); assert.equal(step.file.id,"cargo");
 assert.ok(s.save(s.data.floor,C.startCase(s.data.cases,step.file.id,t).state));
 for(const stage of step.file.stages){
  assert.equal(s.entryObjective(),null,"the active case owns the HUD");
  assert.ok(s.assign(stage.options[0].id,undefined,t));
  t=C.currentCase(s.data.cases,t).readyAt;
  s=P.open(storage,cases);
 }
 assert.equal(s.data.cases.balance,0);
 assert.equal(s.collect(t).receipt.reward,12);
 const before=db.get(P.key);
 assert.deepEqual(s.entryObjective(),{kind:"floor2",cost:12});
 const demo=P.open(storage,cases,true);
 assert.equal(demo.entryObjective(),null);
 assert.ok(demo.selectFloor(5));assert.equal(db.get(P.key),before);
 s=P.open(storage,cases);
 assert.ok(s.canUnlockLab());assert.ok(s.unlockFloor());assert.equal(s.unlockFloor(),false);
 assert.equal(s.data.cases.balance,0);
 assert.equal(s.data.budget,145000);assert.equal(s.entryObjective(),null);
 assert.equal(s.nextObjective(t).file.level,1,"other field cases remain available");
});

test("Build diagnostics distinguish collisions, door and desk routes without changing legal placements or balances",()=>{
 const layout=[buy("ops_dispatch",3,1),...Array.from({length:3},(_,y)=>buy("server",1.5,y))].reduce(P.change,{...P.initial(),budget:1e6,level:4});
 const before=JSON.stringify(layout);
 assert.equal(P.inspectChange(layout,buy("plant_palm",3,1)).issue.code,"occupied");
 assert.deepEqual(P.inspectChange(layout,buy("plant_palm",0,2.5)).issue.cells,[{x:0,z:5}]);
 assert.equal(P.inspectChange(layout,buy("plant_palm",0,2.5)).issue.code,"door");
 assert.equal(P.inspectChange(layout,buy("plant_palm",3,2)).issue.code,"reserved");
 const closure=buy("server",1.5,3);
 const issue=P.inspectChange(layout,closure).issue;
 assert.equal(issue.code,"route");
 assert.equal(issue.item.type,"ops_dispatch");
 assert.deepEqual(issue.cells.map(p=>[p.x,p.z]),[[6,4],[7,4]]);
 assert.equal(P.change(layout,closure),null);
 assert.equal(P.inspectChange(layout,buy("ops_dispatch",4.5,3.5)).issue.code,"edge");
 const spot=P.firstPlacement(layout,buy("plant_palm",2,1.5));
 assert.ok(spot&&P.change(layout,{...buy("plant_palm",2,1.5),...spot}));
 assert.equal(JSON.stringify(layout),before);
 for(let rot=0;rot<4;rot++){
  const empty={...P.initial(),budget:1e6,level:4};
  const item=buy("ops_dispatch",3,1.5,rot);
  const started=P.change(empty,item);
  assert.ok(started);
  const move={action:"move",id:started.serial,x:2,y:1.5,rot};
  assert.equal(P.inspectChange(started,move).issue,null);
  assert.equal(P.change(started,move).budget,started.budget);
  assert.equal(P.inspectChange({...empty,budget:0},item).issue.code,"budget");
  assert.equal(P.change({...empty,budget:0,demo:true},item).budget,0);
 }
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild(layout.layout,null,4);
 room.mark(closure,false,issue.cells);
 const frame=room.scene.getObjectByName("Placement obstruction");
 assert.ok(frame.visible);assert.equal(frame.geometry.drawRange.count,16);
 const geo=frame.geometry;
 room.mark(closure,false,issue.cells.slice(0,1));assert.equal(frame.geometry,geo);
 assert.equal(geo.drawRange.count,8);
 room.mark({...closure,x:2},true);assert.equal(frame.visible,false);
 let released=0;geo.addEventListener("dispose",()=>released++);
 room.mark(null);assert.equal(released,1);
 assert.equal(room.scene.getObjectByName("Placement obstruction"),undefined);
});

test("Active case gestures blend at real workstations and leave the walk and reduced-motion poses intact",()=>{
 const steps=(r,n,dt=.05,still=false)=>{for(let i=0;i<n;i++)r.workers[0].step(dt,still);};
 const joints=r=>{
  const w=r.workers[0].group;
  return ["Head","Sleeve","Leg","Shin"].flatMap(n=>w.children.filter(o=>o.name===n))
   .flatMap(m=>[m.rotation.x,m.rotation.y,m.rotation.z]);
 };
 const difference=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 for(const [type,level] of [["sysadmin",1],["security",1],["lab_forensics",2],["expert_restore",3],["ops_dispatch",4],["hq_strategist",5]]){
  const pos={id:1,type,x:2,y:1,rot:0};
  const idle=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}}),intent=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
  idle.rebuild([pos],1,level);intent.rebuild([pos],1,level);
  assert.equal(intent.displayAssignments(new Set([1]),1),true);
  assert.equal(intent.displayAssignments(new Set([1]),1),false);
  steps(idle,4);steps(intent,4);
  assert.ok(intent.workers[0].walking());
  assert.deepEqual(joints(idle),joints(intent),type+" assignment doesn't affect walk");
  assert.ok(idle.workers[0].group.position.equals(intent.workers[0].group.position));
  steps(idle,96);steps(intent,96);
  assert.equal(intent.workers[0].walking(),false);
  assert.ok(intent.workers[0].group.position.equals(idle.workers[0].group.position));
  assert.ok(difference(joints(idle),joints(intent))>.12,type+" has a readable working gesture");
  const marker=intent.workers[0].group.getObjectByName("Assigned to case");
  const active=intent.workers[0].group.children.length;
  assert.ok(intent.displayAssignments(new Set([1])));
  steps(idle,9);steps(intent,9);
  assert.equal(intent.workers[0].group.getObjectByName("Assigned to case"),marker);
  assert.equal(intent.workers[0].group.children.length,active);
  assert.equal(difference(joints(idle),joints(intent)),0,type+" completed stage returns to ordinary posture");
  assert.ok(intent.displayAssignments(new Set([1]),1));
  steps(intent,1,1,true);const still=joints(intent);
  steps(intent,15,1,true);assert.deepEqual(joints(intent),still);
  assert.ok(intent.displayAssignments(new Set()));
  steps(intent,1,1,true);
  assert.equal(marker.visible,false);assert.deepEqual(joints(intent),still);
  intent.rebuild([],null,level===5?4:level+1);
  assert.equal(intent.workers.length,0);
  intent.rebuild([pos],null,level);
  assert.ok(!intent.workers[0].group.getObjectByName("Assigned to case"));
  assert.ok(intent.displayAssignments(new Set([1]),1),"a running stage can light the returned floor");
 }
});

test("Case forecasts use actual payouts, refuse a promise without staff, and never write to storage",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const s=P.open(storage,cases),C=s.caseEngine,t=Date.UTC(2026,11,21,12);
 const file=C.CASES[0],[first,last]=file.stages;
 assert.ok(s.save(P.change(s.data.floor,buy("sysadmin",1,1))));
 assert.ok(s.save(s.data.floor,C.startCase(s.data.cases,file.id,t).state));
 const before=db.get(P.key),start=C.currentCase(s.data.cases,t),key=s.assignmentKey(start);
 assert.deepEqual(s.caseForecast(t).options.map(o=>o.range),[{min:12,max:15},{min:15,max:18}]);
 assert.equal(db.get(P.key),before);
 assert.ok(s.assign(first.options[1].id,undefined,t,key));
 assert.equal(s.caseForecast(t),null);
 const after=C.currentCase(s.data.cases,t).readyAt;
 const projected=s.caseForecast(after);
 assert.deepEqual(projected.options.map(o=>o.range),[{min:15,max:15},{min:18,max:18}]);
 assert.equal(s.assign(last.options[1].id,undefined,after,key),false,"a displayed option cannot be replayed for another stage");
 assert.ok(s.assign(last.options[1].id,undefined,after));
 const end=C.currentCase(s.data.cases,after).readyAt;
 assert.equal(s.collect(end).receipt.reward,projected.options[1].range.min);
 assert.ok(s.unlockFloor());assert.ok(s.selectFloor(2));
 const lab=C.CASES.find(f=>f.id==="signal");
 assert.ok(s.save(s.data.floor,C.startCase(s.data.cases,lab.id,end,2).state));
 assert.equal(s.caseForecast(end).missing,1);
 assert.ok(s.caseForecast(end).options.every(o=>!o.available&&o.range===null));
 assert.ok(s.save(P.change(s.data.floor,buy("lab_analyst",1,1))));
 const staffed=s.caseForecast(end);
 assert.equal(staffed.missing,0);
 assert.deepEqual(staffed.options.map(o=>o.range),[{min:26,max:26},null]);
 const demo=P.open(storage,cases,true);
 assert.equal(demo.caseEngine.duration(last.options[1],[],3),0);
 assert.equal(demo.caseForecast(t),null);
});

test("Upper lift walls reach the slab edge, while the two camera-facing sides stay cut away",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.scene.updateMatrixWorld(true);
 for(const [i,name] of ["Operations coordination shell","Executive office shell"].entries()){
  room.rebuild([],null,i+4);
  const mesh=room.scene.getObjectByName(name);
  for(const z of [-3.975,-3.6,-2.55,-.15,.42,1.50,2.55,3.35,3.74,3.925,3.975]){
   for(const y of [.44,1.2,2.5]){
    const ray=new T.Raycaster(new T.Vector3(-3.9,y,z),new T.Vector3(-1,0,0),0,1.13);
    const hits=ray.intersectObject(mesh,false);
    assert.ok(hits.length,`${name} must close the wall at z=${z}, y=${y}`);
   }
  }
  for(const [x,z,dx,dz] of [[4.05,1,1,0],[1,3.05,0,1]]){
   const open=new T.Raycaster(new T.Vector3(x,1.2,z),new T.Vector3(dx,0,dz),0,1.1);
   assert.equal(open.intersectObject(mesh,false).length,0,"camera-side view remains unobstructed");
  }
 }
});

test("Six new non-income furnishings fit and rotate on their own floors, keeping costs and demo saves separate",()=>{
 const types=["branch_reception","branch_scanner","branch_archive","branch_map","branch_cabinet","branch_coffee"];
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(storage,cases),demo=P.open(storage,cases,true);
 const names=new Set();
 for(const [i,type] of types.entries()){
  const level=i<5?i+1:5,entry=P.catalog[type];
  assert.ok(P.availableOn(type,level));assert.equal(P.availableOn(type,level===1?2:1),i===5);
  assert.ok(entry.section);assert.equal(entry.role,undefined);
  for(let rot=0;rot<4;rot++){
   const event=buy(type,2,1.5,rot),before={...P.initial(),level},b=P.bounds(event);
   const p=P.change(before,event);
   assert.ok(p,type+" on its own floor");assert.equal(p.budget,before.budget-entry.price);
   const item=p.layout[0],mesh=BranchRoom.fixture(T,item);
   const box=new T.Box3().setFromObject(mesh),at=mesh.position;
   assert.ok(names.add(mesh.name));
   assert.ok(Number.isFinite(box.min.x));
   assert.ok(box.min.x>=at.x-b.w-1e-4&&box.max.x<=at.x+b.w+1e-4,type+" width");
   assert.ok(box.min.z>=at.z-b.h-1e-4&&box.max.z<=at.z+b.h+1e-4,type+" depth");
   assert.ok(mesh.geometry.attributes.position.count/3<950,type+" mobile geometry budget");
   assert.equal(P.income(p.layout),0);
   assert.equal(P.change(p,{action:"sell",id:item.id}).budget,p.budget+Math.floor(entry.price*.55));
   assert.equal(P.change({...before,level:level===1?2:1},event)!==null,i===5);
  }
  assert.ok(demo.selectFloor(level));
  let event=buy(type,2,1.5);
  event={...event,...P.firstPlacement(demo.data.floor,event)};
  assert.ok(demo.save(P.change(demo.data.floor,event)));
 }
 const restored=P.open(storage,cases,true);
 assert.equal(restored.data.budget,0);
 assert.deepEqual(restored.data.floors.flatMap(f=>f.layout.map(o=>o.type)),types);
 assert.ok(normal.save(P.change(normal.data.floor,buy("branch_reception",2,1.5))));
 const ordinary=P.open(storage,cases);
 assert.equal(ordinary.data.budget,150500);
 assert.deepEqual(ordinary.data.floor.layout.map(o=>o.type),["branch_reception"]);
 assert.equal(names.size,6);
});

test("Payroll only re-evaluates changed floors or economic bonuses across a full five-floor branch",()=>{
 const layouts=P.FLOORS.map(level=>{
  let plan={...P.initial(),level,demo:true,budget:0};
  const items=Object.entries(P.catalog)
   .filter(([type,o])=>P.availableOn(type,level)&&(o.role||o.section||["server","lounge_sofa","plant_palm"].includes(type)))
   .map(([type])=>type);
  for(const type of items.concat(items.filter(type=>P.catalog[type].role))){
   const event=buy(type,2,1.5),place=P.firstPlacement(plan,event);
   if(place)plan=P.change(plan,{...event,...place});
  }
  assert.ok(plan.layout.length>=8);
  return plan.layout;
 });
 const reads=layouts.map(()=>0);
 const floors=layouts.map((layout,i)=>({layout:new Proxy(layout,{get(target,key){
  if(key==="reduce"||key==="map"||key==="filter")reads[i]++;
  return Reflect.get(target,key);
 }})}));
 const baseline=(list,ledger)=>list.reduce((sum,f)=>sum+P.adjustedIncome(f.layout,ledger),0);
 const rate=P.payrollReader(),ledger={completed:[],upgrades:[]};
 const rawFloors=layouts.map(layout=>({layout}));
 const first=baseline(rawFloors,ledger);
 assert.equal(rate.total(floors,ledger),first);
 reads.fill(0);
 for(let i=0;i<500;i++){
  assert.equal(rate.total(floors,ledger),first);
  assert.equal(rate.floor(floors[4].layout,ledger),P.adjustedIncome(layouts[4],ledger));
 }
 assert.deepEqual(reads,[0,0,0,0,0]);
 // Closing an unranked case may replace the ledger without changing the income factor.
 assert.equal(rate.total(floors,{...ledger}),first);assert.deepEqual(reads,[0,0,0,0,0]);
 const promoted=layouts[2].map((o,i)=>i===0?{...o,career:{tier:2,xp:4}}:o);
 const swapped=floors.slice(),reference=rawFloors.slice();
 swapped[2]=reference[2]={layout:promoted};
 assert.equal(rate.total(swapped,ledger),baseline(reference,ledger));
 assert.deepEqual(reads,[0,0,0,0,0],"unchanged floors remain cached after a promotion");
 const logistics={completed:[],upgrades:["logistics"]};
 assert.equal(rate.total(swapped,logistics),baseline(reference,logistics));
 assert.ok(reads[0]>0);assert.ok(reads[4]>0);
 const sold=promoted.slice(1);
 swapped[2]=reference[2]={layout:sold};
 assert.equal(rate.total([...swapped],logistics),baseline(reference,logistics));
});

test("Only a visited room allocates its shell, and an elevator return reuses exactly the original mesh",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const names=["Ground-floor lobby","Laboratory shell · internal elevator","Expertise shell · archive and internal elevator","Operations coordination shell","Executive office shell"];
 const all=()=>names.map(name=>room.scene.getObjectByName(name)).filter(Boolean);
 assert.equal(all().length,0,"city view never allocates room geometry");
 const layouts=P.FLOORS.map(()=>[]);
 room.rebuild(layouts[0],null,1);const first=all()[0];
 assert.equal(all().length,1);assert.ok(first.visible);
 room.rebuild(layouts[4],null,5);const upper=room.scene.getObjectByName(names[4]);
 assert.equal(all().length,2);assert.ok(!first.visible&&upper.visible);
 room.rebuild(layouts[0],null,1);
 assert.equal(all()[0],first);assert.ok(first.visible&&!upper.visible);
 for(const level of P.FLOORS)room.rebuild(layouts[level-1],null,level);
 assert.equal(all().length,5);
 assert.equal(all().filter(shell=>shell.visible).length,1);
 assert.equal(room.scene.getObjectByName(names[4]).geometry,upper.geometry);
});

test("Every branch catalog item has a distinct, compact offline thumbnail from its actual mesh",()=>{
 const data=require("../scripts/investigation-thumbnails.cjs")();
 const html=require("../scripts/build-investigation-preview.cjs")();
 const names=Object.keys(P.catalog);
 assert.deepEqual(Object.keys(data),names);
 assert.equal(new Set(Object.values(data)).size,names.length);
 let bytes=0;
 for(const image of Object.values(data)){
  assert.match(image,/^data:image\/png;base64,/);
  const buffer=Buffer.from(image.split(",")[1],"base64");bytes+=buffer.length;
  assert.equal(buffer.toString("hex",0,8),"89504e470d0a1a0a");
  assert.equal(buffer.readUInt32BE(16),112);assert.equal(buffer.readUInt32BE(20),68);
  assert.ok(html.includes(image));assert.equal(html.split(image).length,2,"embed once, not once per room");
  const raw=require("node:zlib").inflateSync(buffer.subarray(41,buffer.length-16));
  const stride=112*4+1;
  let coverage=0;
  for(let y=0;y<68;y++){
   let alpha=0;
   for(let x=0;x<112;x++){alpha=(alpha+raw[y*stride+4+x*4])&255;if(alpha>127)coverage++;}
  }
  assert.ok(coverage>900&&coverage<5500,"visible model and padding");
 }
 assert.ok(bytes<65_000);
 assert.match(html,/alt="" src="'\+thumb/,"image is decorative next to the named purchase control");
 assert.match(html,/buildPreview\(type,b,category\)/,"recommended workstations also show their actual geometry");
 assert.match(html,/itemPreview\(q.item.type\)/,"sale confirmation uses the same item image");
});

test("Sale forecasts use exact credits, prevent busy departures and warn about truly lost layout income",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const d=P.open(storage,cases,true);assert.ok(d.selectFloor(5));assert.ok(d.furnishSample());
 const f=d.data.floor,palm=f.layout.find(x=>x.type==="plant_palm"),worker=f.layout.find(x=>x.type==="hq_strategist");
 assert.ok(d.promote(5,worker.id));
 let ordinaryPlan={...d.data.floor,budget:100000,demo:false};
 // Removing the palm breaks the lounge bonus; transferring it out of range yields the same income change.
 const {type,id}=palm;
 const moved=P.change(ordinaryPlan,{action:"move",id,x:0,y:0,rot:1});
 assert.ok(moved);
 const proposal=P.layoutImpact(ordinaryPlan,moved,d.data.cases);
 assert.ok(proposal.delta<0);assert.deepEqual(proposal.lost,["lounge"]);assert.equal(proposal.budgetDelta,0);
 const removal=P.change(ordinaryPlan,{action:"sell",id});
 assert.deepEqual(P.layoutImpact(ordinaryPlan,removal,d.data.cases).lost,["lounge"]);
 assert.equal(P.layoutImpact(ordinaryPlan,removal,d.data.cases).delta,proposal.delta);
 assert.equal(P.staffIncome(ordinaryPlan.layout,d.data.cases).get(worker.id),Math.round(3450*1.15*1.06));
 const demoQuote=d.saleQuote(5,id);
 assert.equal(demoQuote.budgetDelta,0);assert.deepEqual(demoQuote.lost,["lounge"]);
 assert.equal(P.tier(d.saleQuote(5,worker.id).item),2);
 assert.ok(d.saleQuote(5,worker.id).delta<-3450);
 const s=P.open(storage,cases,false);
 assert.ok(s.save(P.change(s.data.floor,buy("sysadmin",1,1))));
 const from=s.data.budget,quote=s.saleQuote(1,1);
 assert.equal(quote.budgetDelta,P.cost(s.data.floor.layout,"sysadmin",true));
 const readOnly=db.get(P.key);
 assert.equal(s.saleQuote(1,1).delta,-350);assert.equal(db.get(P.key),readOnly);
 const t=Date.UTC(2026,11,21),C=s.caseEngine,started=C.startCase(s.data.cases,"cargo",t);
 assert.ok(s.save(s.data.floor,started.state));
 assert.ok(s.assign(C.CASES[0].stages[0].options[0].id,1,t));
 assert.equal(s.saleQuote(1,1).blocked,"case");
 const busy=db.get(P.key);
 assert.equal(s.save(P.change(s.data.floor,{action:"sell",id:1})),false);assert.equal(db.get(P.key),busy);
 assert.ok(s.save(s.data.floor,C.abandonCase(s.data.cases).state));
 assert.ok(s.save(P.change(s.data.floor,{action:"sell",id:1})));
 assert.equal(s.data.budget,from+quote.budgetDelta);assert.equal(s.totalIncome(),0);
 assert.ok(s.save({...s.data.floor,budget:999999999}));
 assert.ok(s.save(P.change(s.data.floor,buy("sysadmin",1,1))));
 assert.ok(s.save({...s.data.floor,budget:999999999}));
 assert.equal(s.saleQuote(1,2).budgetDelta,1,"do not quote the uncapped nominal refund");
});

test("3D reports export only scene measurements, never interrupted samples or invented FPS",()=>{
 const B=BranchPerformance;
 const colorless={scene:"entry",css:[320,640],buffer:[640,1280],pixelRatio:2,moving:true,webgl:true,
  url:"https://private.example",userAgent:"Not an export field",account:"not a field"};
 const timer=B.reportRun(1000,colorless);
 assert.equal(timer.finish(8999),null);
 for(const t of [997,1000,1033,1066,9001])timer.record(t,2,{calls:77,triangles:9220});
 const report=timer.finish(9020);
 assert.equal(report.ms,8000);assert.equal(report.frames,3);assert.ok(Math.abs(report.fps-30.303)<.01);
 assert.equal(report.cpu,2);assert.equal(report.calls,77);
 const text=B.reportText(report.view,report);
 assert.match(text,/Город · вход/);
 assert.match(text,/320 × 640/);assert.match(text,/640 × 1280/);assert.match(text,/8 с/);
 assert.match(text,/77/);assert.match(text,/9220/);assert.doesNotMatch(text,/private|export field|account|https:|userAgent/i);
 assert.equal(timer.finish(9050),null);
 const background=B.reportRun(0,colorless);
 background.record(50,5,{calls:1,triangles:3});background.cancel("hidden");
 background.record(7500,1,{calls:1,triangles:3});
 assert.equal(background.finish(8000),null);
 const motionOff=B.reportRun(0,{...colorless,moving:false,scene:4});
 motionOff.record(100,2,{calls:4,triangles:40});motionOff.record(200,2,{calls:4,triangles:40});
 const settled=motionOff.finish(8000);
 assert.equal(settled.frames,2);assert.equal(settled.fps,null);assert.equal(settled.maxGap,null);
 assert.match(B.reportText(settled.view,settled),/статичная сцена/);
 const missing=B.reportText({...colorless,webgl:false});
 assert.match(missing,/WebGL недоступен. Замера нет/);
 assert.doesNotMatch(missing,/640 × 1280|Кадры\/с/);
});

test("Executive wall extension matches the lift's walnut panel at its exposed face",()=>{
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 room.rebuild([],null,5);
 room.scene.updateMatrixWorld(true);
 const shell=room.scene.getObjectByName("Executive office shell"),colors=shell.geometry.attributes.color;
 const colorAt=(z,y)=>{
  const ray=new T.Raycaster(new T.Vector3(-3.9,y,z),new T.Vector3(-1,0,0));
  const hit=ray.intersectObject(shell,false)[0];
  assert.ok(hit);
  return new T.Color(colors.getX(hit.face.a),colors.getY(hit.face.a),colors.getZ(hit.face.a)).getHex();
 };
 const actual=colorAt(3.75,1.45),neighbor=colorAt(1.50,2.71);
 assert.equal(actual,neighbor);
 assert.equal(actual,0x5e4936);
 assert.equal(colorAt(3.75,.28),0x594532);
});

test("Every branch object has a purpose and department equipment rewards useful placement but never duplicates",()=>{
 for(const type of Object.keys(P.catalog))assert.ok(P.purpose(type).length>20,type);
 const o=(id,type,x,y)=>({id,type,x,y,rot:0});
 const first=[o(1,"security",2,1.5),o(2,"branch_reception",2,3)];
 assert.equal(P.layoutBonus(first).bonus,5);
 assert.equal(P.layoutBonus(first.concat(o(3,"branch_reception",3,2))).bonus,5);
 assert.equal(P.layoutBonus([first[1]]).bonus,0);
 const map=o(3,"branch_map",2,1);
 const workers=[o(1,"ops_dispatch",1,1),o(2,"ops_logistics",3,1)];
 assert.equal(P.layoutBonus([...workers,map]).bonus,10);
 assert.equal(P.equipmentStatus([workers[0],map])[0].active,false);
 assert.equal(P.equipmentStatus([...workers,{...map,x:4,y:3}])[0].active,false);
 const sofa=o(1,"lounge_sofa",1.5,2);
 assert.equal(P.layoutBonus([sofa,o(2,"branch_coffee",3.5,2)]).bonus,3);
 const f={...P.initial(),layout:[...workers,map],serial:3,level:4};
 const after=P.change(f,{action:"sell",id:3});
 assert.deepEqual(P.layoutImpact(f,after,{}).lost,["branch_map"]);
 assert.equal(P.layoutImpact(f,after,{}).delta,-530);
});

test("A workstation locator uses each floor's precise furniture ID without changing the saved plan",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(storage,cases,false),s=P.open(storage,cases,true);
 const room=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 const types=["sysadmin","lab_analyst","expert_materials","ops_dispatch","hq_strategist"];
 for(const [i,type] of types.entries()){
  const level=i+1;
  assert.ok(s.selectFloor(level));
  for(let j=0;j<2;j++){
   const event=buy(type,2,1.5),place=P.firstPlacement(s.data.floor,event);
   assert.ok(s.save(P.change(s.data.floor,{...event,...place})));
  }
  const b=s.data.floor.layout[1],a=s.data.floor.layout[0],stored=db.get(P.demoKey);
  assert.notDeepEqual([a.x,a.y],[b.x,b.y]);
  assert.strictEqual(s.locate(level,b.id),b);
  assert.strictEqual(s.locate(level,a.id),a);
  room.rebuild(s.data.floor.layout,null,level);
  room.showLayoutLinks({anchor:b,status:"ready",matches:[]});
  const group=room.scene.getObjectByName("Layout links"),geo=group.children[0].geometry;
  const box=new T.Box3().setFromBufferAttribute(geo.attributes.position),center=box.getCenter(new T.Vector3()),f=P.bounds(b);
  assert.ok(Math.abs(center.x-(2*f.x+f.w-5))<1e-5);
  assert.ok(Math.abs(center.z-(2*f.y+f.h-4))<1e-5);
  room.showLayoutLinks(null);assert.equal(group.children.length,0);
  assert.equal(db.get(P.demoKey),stored);
 }
 assert.equal(normal.locate(5,1),null);
 assert.equal(s.locate(5,999),null);
});

test("The director gate locates a working map rather than an identical distant copy",()=>{
 const items=[
  {id:1,type:"ops_dispatch",x:1,y:1,rot:0},{id:2,type:"ops_logistics",x:3,y:1,rot:0},
  {id:3,type:"branch_map",x:4,y:3,rot:0},{id:4,type:"branch_map",x:2,y:1,rot:0}
 ];
 assert.equal(P.equipmentStatus(items).find(o=>o.id==="branch_map").item.id,4);
 assert.equal(P.equipmentStatus(items.slice(0,3)).find(o=>o.id==="branch_map").item.id,3);
});

test("the campaign has no calendar locks, exact building debits and a two-to-three-visit active route",()=>{
 const {execFileSync}=require("node:child_process"),bin=require.resolve("../scripts/simulate-investigation-progression.cjs");
 const simulate=(...args)=>JSON.parse(execFileSync(process.execPath,[bin,...args],{encoding:"utf8"}));
 const report=simulate(),focused=simulate("quality","50"),income=simulate("income");
 assert.ok(report.marks.floor2.activeSeconds<1200);
 assert.ok(report.marks.floor5.elapsedHours<2);
 assert.equal(report.marks.summit.visits,3);
 assert.equal(focused.marks.summit.visits,2);
 assert.equal(report.marks.allPermanent.calendarDays,14);
 assert.ok(report.marks.summit.activeSeconds<income.marks.summit.activeSeconds*.85);
 assert.ok(report.budgetWaitSeconds<income.budgetWaitSeconds*.10);
 assert.equal(report.marks.summit.projects,8);
 assert.ok(report.marks.summit.orders<=28,"named projects replace a substantial share of ordinary orders");
 assert.ok(focused.marks.summit.orders<report.marks.summit.orders);
 assert.ok(focused.marks.summit.activeSeconds<report.marks.summit.activeSeconds);
 assert.ok(report.marks.summit.activeSeconds>70*60,"first clear still takes multiple ordinary sessions");
 assert.ok(report.funding.every(f=>f.seconds<=180));
 assert.deepEqual(report.progressFundings.map(f=>f.fee),[1450000,8500000,22000000,52000000]);
 const script=fs.readFileSync(require.resolve("../dev/investigation/preview"),"utf8");
 assert.match(script,/P\.open\(storage,OfficeInvestigation,demo,\{campaign:true,market:true\}\)/);
 assert.doesNotMatch(script,/Можно сегодня|Следующий визит|Три дня развития/);
 const demo=P.open(null,cases,true,{campaign:true,market:true});
 assert.equal(demo.data.floorUnlocked,5);
 assert.equal(demo.campaignGate(5),null);
 assert.equal(demo.fundingOrder(2),null);
 assert.equal(demo.fundingProject(2),null);
});

test("the private branch consistently labels cash in dollars, keeping case points separate",()=>{
 const ui=fs.readFileSync(require.resolve("../dev/investigation/preview"),"utf8");
 assert.doesNotMatch(ui,/₽|рубл/i);
 assert.ok(ui.includes('const dollars=n=>"$"+money(n)'));
 assert.match(ui,/dollars\(payroll\(\)\)\+'\/с'/);
 assert.match(ui,/money\(data\.cases\.balance\)\+' ◆/);
});

test("equipment inspector reuses the bonus predicate and explains missing dependencies and distance",()=>{
 const make=(id,type,x,y)=>({id,type,x,y,rot:0});
 for(const [floor,gear,types] of [[1,"branch_reception",["security"]],[2,"branch_scanner",["lab_forensics"]],
  [3,"branch_archive",["expert_materials","expert_restore"]],[4,"branch_map",["ops_dispatch","ops_logistics"]],
  [5,"branch_cabinet",["hq_strategist","hq_controller"]],[2,"branch_coffee",["lounge_sofa"]]]){
  assert.ok(P.equipmentFor(floor).includes(gear));
  const anchor=make(3,gear,2,1.5),deps=types.map((t,i)=>make(i+1,t,1+i*2,1.5));
  const empty=P.inspectLayout(deps,gear);
  assert.equal(empty.status,"missing-anchor");assert.deepEqual(empty.missing,[]);
  const broken=[anchor];
  assert.equal(P.inspectLayout(broken,gear).status,"missing-target");
  assert.equal(P.inspectLayout(broken,gear).missing.length,types.length);
  const ready=[...deps,anchor],info=P.inspectLayout(ready,gear);
  assert.equal(info.status,"ready",gear);assert.equal(info.active,true);
  assert.equal(info.matches.length,types.length);assert.equal(info.linked,types.length);
  assert.equal(info.matches.every(m=>m.linked&&m.gap<=info.limit),true);
  assert.strictEqual(P.equipmentStatus(ready)[0],info);
  assert.equal(P.layoutBonus(ready).bonus,info.bonus);
  assert.ok(Object.isFrozen(info.matches));
 }
 assert.equal(P.inspectLayout([],"constructor"),null);
 assert.deepEqual(P.equipmentFor(3),["branch_archive","branch_coffee"]);
});

test("equipment lines switch to the working duplicate, redraw after moving, and can be removed",()=>{
 const a={id:1,type:"ops_dispatch",x:1,y:1,rot:0},b={id:2,type:"ops_logistics",x:3,y:1,rot:0},
  far={id:3,type:"branch_map",x:4,y:3,rot:0},near={id:4,type:"branch_map",x:2,y:1,rot:0};
 const layout=[a,b,far,near],inactive=layout.slice(0,3),active=P.inspectLayout(layout,"branch_map");
 const distant=P.inspectLayout(inactive,"branch_map");
 assert.equal(active.anchor.id,4);assert.equal(distant.anchor.id,3);assert.equal(distant.status,"far");
 assert.ok(distant.matches.some(x=>x.gap>distant.limit&&!x.linked));
 assert.equal(P.layoutBonus(inactive).bonus,0);
 const floor={...P.initial(),layout,serial:4,level:4};
 let moved=null;
 for(let i=0;i<80&&!moved;i++){
  const event={action:"move",id:2,x:(i%10)*.5,y:Math.floor(i/10)*.5,rot:0};
  if(event.x!==b.x||event.y!==b.y)moved=P.change(floor,event);
 }
 assert.ok(moved);
 const recalc=P.inspectLayout(moved.layout,"branch_map");
 assert.notStrictEqual(recalc,active);
 assert.strictEqual(P.equipmentStatus(moved.layout)[0],recalc);
 const scene=BranchRoom.create(T,{atmosphere:()=>({}),contacts(){}});
 scene.showLayoutLinks(active);
 const group=scene.scene.getObjectByName("Layout links"),colors=group.children[0].geometry.attributes.color;
 assert.equal(group.children[0].geometry.attributes.position.count,28);
 const mint=new T.Color(0x8ff9d8),amber=new T.Color(0xf5c57e);
 assert.ok(Math.abs(colors.getY(0)-mint.g)<1e-5);
 scene.showLayoutLinks(distant);
 assert.ok(Math.abs(group.children[0].geometry.attributes.color.getY(0)-amber.g)<1e-5);
 scene.showLayoutLinks(null);
 assert.equal(group.children.length,0);
});

test("owner preview reset stores and restores the exact local normal save including an active assignment",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const normal=P.open(storage,cases,false,{campaign:true}),demo=P.open(storage,cases,true,{campaign:true});
 assert.equal(normal.resetStatus().allowed,false);assert.equal(normal.resetProgress(),false);
 assert.equal(demo.resetProgress(),false);
 assert.ok(demo.selectFloor(3));assert.ok(demo.furnishSample());const demoBytes=db.get(P.demoKey);
 db.set("host-office","keep");db.set(P.key+".previous","keep-copy");
 const first=buy("sysadmin",2,1.5);
 assert.ok(normal.save(P.change(normal.data.floor,{...first,...P.firstPlacement(normal.data.floor,first)})));
 const C=normal.caseEngine,file=C.available(normal.data.cases,1);
 const r=C.startCase(normal.data.cases,file.id,1000,1);assert.ok(r.ok);
 assert.ok(normal.save(normal.data.floor,r.state));
 assert.ok(normal.assign(file.stages[0].options[0].id,undefined,1000));
 const original=db.get(P.key);
 assert.equal(normal.resetStatus().allowed,true);assert.ok(normal.resetProgress(1200));
 assert.equal(normal.data.floorUnlocked,1);assert.equal(normal.data.budget,P.initial().budget);
 assert.equal(normal.data.floor.layout.length,0);assert.equal(normal.data.cases.active,null);
 assert.equal(normal.resetProgress(1201),false);
 assert.equal(db.get(P.demoKey),demoBytes);assert.equal(db.get("host-office"),"keep");assert.equal(db.get(P.key+".previous"),"keep-copy");
 assert.equal(demo.resetBackup(),null);
 const reopened=P.open(storage,cases,false,{campaign:true});
 const copy=reopened.resetBackup();assert.equal(reopened.previewBackup(copy).objects,1);
 reopened.importBackup(copy);assert.equal(db.get(P.key),original);
 assert.equal(db.get(P.demoKey),demoBytes);
});

test("reset does not erase the game if its recovery copy cannot be written or another tab changed it",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>{
  if(k===P.key+".before-reset")throw Error("Quota exceeded");
  db.set(k,v);
 }};
 const s=P.open(storage,cases);
 const event=buy("sysadmin",2,1.5);
 assert.ok(s.save(P.change(s.data.floor,{...event,...P.firstPlacement(s.data.floor,event)})));
 const raw=db.get(P.key);
 assert.throws(()=>s.resetProgress(1000),/Quota exceeded/);
 assert.equal(db.get(P.key),raw);
 assert.equal(s.data.floor.layout.length,1);
 const second=P.open(storage,cases);assert.ok(second.accrue(1));
 assert.throws(()=>s.resetProgress(1000),/Concurrent edit/);
 assert.notEqual(db.get(P.key),raw);
 assert.equal(s.resetBackup(),null);
});

test("release market keeps the first desk affordable, raises later desk payback, and preserves actual paid refunds",()=>{
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
 const old=P.open(storage,cases);
 assert.ok(old.save(P.change(old.data.floor,buy("sysadmin",1,1))));
 const oldRefund=old.saleQuote(1,1).budgetDelta,oldBudget=old.data.budget;
 const market=()=>P.open(storage,cases,false,{campaign:true,market:true});
 let s=market();assert.equal(s.data.budget,oldBudget);assert.equal(s.totalIncome(),350);
 assert.equal(s.saleQuote(1,1).budgetDelta,oldRefund);
 const exact=s.price(1,"sysadmin");
 assert.ok(exact>73500);
 assert.ok(s.save(P.change(s.data.floor,buy("sysadmin",2.5,1))));
 assert.equal(s.findWorker(1,2).paidPrice,exact);
 assert.equal(s.saleQuote(1,1).budgetDelta,oldRefund,"a new purchase doesn't inflate the old resale");
 assert.equal(s.saleQuote(1,2).budgetDelta,Math.floor(exact*.55));
 assert.ok(s.save(P.change(s.data.floor,{action:"move",id:2,x:3,y:1,rot:0})));
 s=market();
 assert.equal(s.findWorker(1,2).paidPrice,exact);assert.equal(s.findWorker(1,2).x,3);
 const backup=s.exportFile(1000);
 s.importBackup(backup);
 assert.equal(s.saleQuote(1,2).budgetDelta,Math.floor(exact*.55));
 const d=P.open(storage,cases,true,{campaign:true,market:true});
 assert.equal(d.price(1,"sysadmin"),0);
 assert.ok(d.save(P.change(d.data.floor,buy("sysadmin",2,1.5))));
 assert.equal(d.findWorker(1,1).paidPrice,undefined);
 assert.ok(P.cost([],"sysadmin",false,true)<P.initial().budget);
 for(const [type,def] of Object.entries(P.catalog))if(def.role){
  const seconds=P.payback(P.cost([],type,false,true),def.income);
  assert.ok(seconds>=210&&seconds<=721,type);
 }
});

test("one-off operating budget is only credited after a confirmed case and does not change demo or repeat rewards",()=>{
 const run=(s,now)=>{
  const C=s.caseEngine,file=C.STORY[0],start=C.startCase(s.data.cases,file.id,now,1);
  assert.ok(start.ok&&s.save(s.data.floor,start.state));
  const balance=s.data.budget;
  for(const stage of file.stages){
   assert.ok(s.assign(stage.options[0].id,undefined,now));
   now=C.caseView(s.data.cases,now).readyAt;
  }
  assert.equal(s.data.budget,balance);
  const completed=s.collect(now);assert.ok(completed.ok);
  assert.equal(s.collect(now).ok,false);
  assert.equal(s.data.budget,balance+completed.credit);
  assert.equal(P.caseBudget(C.resolveFile("weekly-0-0")),0);
  return completed.credit;
 };
 assert.equal(run(P.open(null,cases,false,{market:true}),Date.UTC(2026,11,21)),52000);
 const d=P.open(null,cases,true,{market:true});
 assert.equal(run(d,Date.UTC(2026,11,21)),0);
 assert.equal(d.data.budget,0);
});

test("the side desk trains spare staff without losing a future stage, and persists both clocks",()=>{
 const host=new Map(),storage={getItem:k=>host.get(k)??null,setItem:(k,v)=>host.set(k,v)};
 const open=()=>P.open(storage,cases,false,{campaign:true,market:true});
 const t=Date.UTC(2026,11,21),s=open(),C=s.caseEngine;
 const ledger=C.normalizeState({completed:[
  {id:"cargo",finishedAt:t-4,quality:2},{id:"archive",finishedAt:t-3,quality:2},
  {id:"preparation-1",finishedAt:t-2,quality:2},{id:"certification-2",finishedAt:t-1,quality:4}
 ],upgrades:["terminal"]});
 const layout=[
  {id:1,type:"sysadmin",x:2,y:1.5,rot:0},{id:2,type:"security",x:1,y:1.5,rot:0},
  {id:3,type:"ceo",x:2,y:.5,rot:0,career:{tier:1,xp:2}},{id:4,type:"branch_reception",x:0,y:0,rot:0}
 ];
 assert.ok(s.save({...s.data.floor,layout,budget:700000,serial:4},ledger));
 const file=s.fundingProject(1);
 assert.ok(s.canStartCampaign(file,t));
 assert.ok(s.save(s.data.floor,C.startOperation(s.data.cases,file.id,t).state));
 assert.ok(s.assign(file.stages[0].options[0].id,2,t));
 const course=s.parallelTraining(t),setup=s.parallelSetup(t),hire=s.parallelHire(t);
 assert.equal(course.item.id,3);assert.ok(course.overlap>=30_000);
 assert.equal(setup.file.id,"project-field-handover");assert.equal(setup.missing,"server");
 assert.equal(hire.floor,1);assert.ok(hire.gain>0&&hire.payback>0);
 assert.equal(s.beginParallelCourse(1,1,t),false,"only IT analyst on the next stage");
 assert.equal(s.beginParallelCourse(1,2,t),false,"employee is in the running stage");
 assert.equal(s.data.budget,700000);
 assert.ok(s.beginParallelCourse(1,3,t));
 assert.equal(s.data.budget,700000-P.tuition(1));
 const fresh=open();
 assert.equal(fresh.data.cases.active.steps[0].worker.id,2);
 assert.equal(fresh.parallelTraining(t+1000).kind,"course-running");
 const next=C.caseView(fresh.data.cases,t).readyAt;
 assert.ok(fresh.courseInfo(next).remaining>0);
 assert.ok(fresh.assign(file.stages[1].options[0].id,1,next));
 assert.equal(fresh.parallelTraining(t+P.COURSE_MS).kind,"course-claim");
 assert.deepEqual(fresh.finishCourse(t+P.COURSE_MS),{floor:1,id:3,xp:2});
 assert.equal(fresh.finishCourse(t+P.COURSE_MS),null);
 assert.equal(open().data.budget,700000-P.tuition(1));
 assert.equal(open().data.cases.active.steps.length,2);
 const demo=P.open(null,cases,true,{campaign:true,market:true});
 assert.equal(demo.parallelTraining(t),null);assert.equal(demo.parallelHire(t),null);
});
