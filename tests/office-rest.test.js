const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const vm=require("node:vm");
const THREE=require("three");
require("../office-contacts");
const OfficeRest=require("../office-rest");
const Navigation=require("../office-navigation");
const {NavWorld,SmartObjectManager,CooperativeSteerer}=Navigation;
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const actorSource=html.slice(html.indexOf("function officeWalkTimedOut"),html.indexOf("function attachCyberLockIndicator"));
const sysSource=html.slice(html.indexOf("class SysadminRepairController"),html.indexOf("const _sysadminLocalSave"));
const make=(id,type,x,y,rot=0)=>({id,type,x,y,rot,level:1});
function fixture(layout){
 let clock=0;const now=()=>clock;
 const nav=new NavWorld({layout,gridSize:9,floorOffset:0}),rt={nav,smart:new SmartObjectManager(nav),steerer:new CooperativeSteerer(nav)};
 const scene=new THREE.Scene(),furniture=new THREE.Group(),roles=new Map(),marks=[];
 scene.add(furniture);
 const env={
  THREE,window:{OfficeNavigation:Navigation},OfficeRest,OfficeContacts:global.OfficeContacts,activeFloorId:1,state:{viewing:false},threeScene:scene,
  threeFurnitureGroup:furniture,threeOfficeControllers:roles,officeNpcRuntime:{visitor:null},threeBranchStaffModels:[],
  currentLayout:()=>layout,employeeKey:o=>o.id,brokenDeskLike:()=>false,getOfficeNavRuntime:()=>rt,
  officeActorWorldPos:a=>a.getWorldPosition(new THREE.Vector3()),officeCollectActiveNavActors:()=>[],
  officeChooseSeatAccess:(rt,o,seat,from)=>rt.smart.getSeatAccessWorld(o,seat,from),
  activeFloorWorldOffset:()=>0,officeSyncCharacterScale(){},performance:{now},markOffice:(...args)=>marks.push(args)
 };
 const {Controller,Admin,station,stationActors}=vm.runInNewContext(actorSource+"\n"+sysSource+"\n;({Controller:OfficeCharacterController,Admin:SysadminRepairController,station:officeRegisterStationBreakActor,stationActors:officeStationBreakActors})",env);
 const group=o=>{
  const g=new THREE.Group(),b=global.OfficeContacts.bounds(o);
  g.userData.object=o;g.position.set(b.x+b.w/2,0,b.y+b.h/2);g.rotation.y=o.rot*Math.PI/2;furniture.add(g);
  return g;
 };
 const services=layout.filter(o=>!["desk","sysadmin","itdev","reception","manager"].includes(o.type)).map(group);
 const find=type=>services.find(g=>g.userData.object.type===type);
 const worker=(o,register=false,owner=o,slot="worker")=>{
  const g=group(o),a=global.OfficeContacts.models[o.type].seats[0]||global.OfficeContacts.models[o.type].stand,rig=new THREE.Group();
  g.userData.seatLocalPos=new THREE.Vector3(a.x,a.y,a.z);g.userData.seatLocalRotY=a.facing;g.userData.character=rig;
  rig.position.copy(g.userData.seatLocalPos);rig.rotation.y=a.facing;
  rig.userData.state="sit";rig.userData.update=()=>{};g.add(rig);
  scene.updateMatrixWorld(true);
  if(register)return station(rig,g,o,null,true,owner,slot);
  const c=new Controller({character:rig,deskGroup:g,scene,getCoffeeMachineGroup:()=>find("coffee"),getNeedMachineGroup:find});
  c.timer=130;roles.set(o,c);return c;
 };
 const step=(actors,dt=.05)=>{clock+=dt*1000;for(const c of actors)c.update(dt,clock/1000);};
 return {worker,step,find,marks,Admin,scene,stationActors,env};
}
test("a queue has one owner, increases waiting stress, and can trigger a bounded conflict",()=>{
 const machine=make("coffee","coffee",2,3);
 const a={_navActorId:"a",stress:28,mood:90,relations:{},conflictCooldown:0};
 const b={_navActorId:"b",stress:42,mood:90,relations:{},conflictCooldown:0};
 const c={_navActorId:"c",stress:60,mood:90,conflictCooldown:0};
 const t1=OfficeRest.join(machine,a),t2=OfficeRest.join(machine,b),t3=OfficeRest.join(machine,c);
 assert.equal(OfficeRest.first(t1),true);assert.equal(OfficeRest.first(t2),false);
 assert.equal(OfficeRest.stress(t1,20,1,()=>true),null);
 assert.equal(OfficeRest.stress(t2,9,8000,()=>true),null);
 assert.equal(OfficeRest.stress(t2,2,10000,()=>true),a);
 assert.ok(b.stress>42&&b.mood<90);assert.equal(b.relations.a,-8);assert.equal(a.relations.b,-8);
 assert.equal(OfficeRest.stress(t3,14,14000,()=>true),null);
 OfficeRest.leave(t1);assert.equal(OfficeRest.first(t2),true);
 machine.x++;assert.equal(OfficeRest.current(t2),false);
 assert.equal(OfficeRest.first(OfficeRest.join(machine,a)),true);
});
for(const type of ["coffee","watercooler","foodmachine"])test("queued "+type+" serves workers in order with real navigation",()=>{
 const one=make("a","desk",1,2),two=make("b","desk",3,2),fixtureData=fixture([one,two,make("shared",type,4,4)]);
 const a=fixtureData.worker(one),b=fixtureData.worker(two);
 const request=c=>type==="coffee"?c.queueForCoffee(fixtureData.find(type)):c.beginNeed(type);
 assert.equal(request(a),true);assert.equal(request(b),true);
 const phases=new Set(), served=[];
 const busy=c=>["needPause","drinking"].includes(c.phase);
 for(let i=0;i<1300;i++){
  fixtureData.step([a,b]);
  phases.add(b.phase);
  assert.ok(!(busy(a)&&busy(b)),type+" serves just one worker");
  for(const c of [a,b])if(busy(c)&&!served.includes(c.object.id))served.push(c.object.id);
  if(served.length===2&&a.phase==="working"&&b.phase==="working")break;
 }
 assert.deepEqual(served,["a","b"]);
 assert.ok(phases.has(type==="coffee"?"coffeeWaiting":"needWaiting"));
 assert.equal(a.character.parent,a.deskGroup);
 assert.equal(b.character.parent,b.deskGroup);
});
for(const type of ["lounge_sofa","lounge_pod"])test("specialist walks to "+type+", sits, recovers, and returns to their exact home",()=>{
 const person=make("spec","itdev",2,2),place=make("lounge",type,4,4),tv=make("tv","lounge_tv",6,4),consoleObj=make("cn","lounge_console",6,5);
 const f=fixture([person,place,tv,consoleObj]),c=f.worker(person,true);
 const initial=c.character.position.clone();
 c.energy=52;c.mood=52;c.stress=53;c._loungeCooldown=0;
 c.hunger=c.thirst=82;c.timer=200;
 const states=new Set();
 for(let i=0;i<1300;i++){
  f.step([c]);states.add(c.phase);
  if(c.phase==="loungeRest")assert.ok(c.character.position.y>0);
  if(states.has("loungeReturning")&&c.phase==="working")break;
 }
 assert.ok(states.has("loungeRest")&&states.has("loungeExiting"),[...states].join(","));
 assert.equal(c.character.parent,c.deskGroup);
 assert.ok(c.character.position.distanceTo(initial)<1e-8);
 assert.ok(c.energy>=70&&c.stress<29&&c.mood>=63);
});
test("console lounge set needs both accessories nearby and cannot be double-counted",()=>{
 const sofa=make("s","lounge_sofa",1,2),tv=make("t","lounge_tv",2,2),cn=make("c","lounge_console",3,2);
 assert.equal(OfficeRest.loungeSet([tv],sofa),false);
 assert.equal(OfficeRest.loungeSet([tv,cn],sofa),true);
 assert.deepEqual(OfficeRest.restEffect([tv,cn,cn],sofa),{energy:28,mood:24,stress:32});
 cn.x=7;
 assert.deepEqual(OfficeRest.restEffect([tv,cn],sofa),{energy:20,mood:13,stress:18});
 const a=OfficeRest.claimSeat(sofa,0,{}),b=OfficeRest.claimSeat(sofa,1,{});
 assert.ok(a&&b);assert.equal(OfficeRest.claimSeat(sofa,1,{}),null);
 OfficeRest.freeSeat(a);assert.ok(OfficeRest.claimSeat(sofa,0,{}));
});
test("sysadmin yields their break to repair and walks back along the lounge exit",()=>{
 const item=make("sys","sysadmin",1,1),sofa=make("s","lounge_sofa",4,4),f=fixture([item,sofa]);
 const c=f.worker(item),admin=new f.Admin(c.character,c.deskGroup,f.scene);
 let urgent=false;admin.chooseBroken=()=>urgent?{}:null;
 admin.startRepair=()=>{admin.phase="toDesk";return true;};
 admin.update(.05,0);
 assert.ok(admin._restGuide);
 const g=admin._restGuide;g.energy=44;g.stress=49;g._loungeCooldown=0;g.timer=200;
 const path=new Set();
 for(let i=0;i<1200;i++){
  f.step([admin]);path.add(g.phase);
  if(g.phase==="loungeRest")urgent=true;
  if(admin.phase==="toDesk")break;
 }
 assert.ok(path.has("loungeRest")&&path.has("loungeExiting")&&path.has("loungeReturning"),[...path].join(","));
 assert.equal(admin.phase,"toDesk");assert.equal(admin.character.parent,admin.deskGroup);
});
test("two installed appliances share demand before forming a queue",()=>{
 const a0=make("a","desk",1,2),b0=make("b","desk",3,2);
 const f=fixture([a0,b0,make("near","coffee",4,4),make("spare","coffee",5,6)]);
 const a=f.worker(a0),b=f.worker(b0);
 assert.equal(a.queueForCoffee(f.find("coffee")),true);
 assert.equal(b.queueForCoffee(f.find("coffee")),true);
 assert.notEqual(a._appliance.ticket.machine,b._appliance.ticket.machine);
 assert.ok(OfficeRest.first(a._appliance.ticket)&&OfficeRest.first(b._appliance.ticket));
});

test("finished coffee restores 24 energy once, not when claimed or interrupted",()=>{
 const employee=make("a","desk",1,2),coffee=make("machine","coffee",4,4);
 const f=fixture([employee,coffee]),c=f.worker(employee);
 c.energy=34;
 assert.equal(c.queueForCoffee(f.find("coffee")),true);
 for(let i=0;i<800&&c.phase!=="drinking";i++)f.step([c]);
 assert.equal(c.phase,"drinking");
 assert.equal(c.energy,34);
 for(let i=0;i<130;i++)f.step([c]);
 assert.equal(c.energy,58);
 assert.equal(employee.employeeSim.energy,58);
 const f2=fixture([employee,coffee]),d=f2.worker(employee);d.energy=86;
 assert.equal(d.queueForCoffee(f2.find("coffee")),true);
 for(let i=0;i<800&&d.phase!=="drinking";i++)f2.step([d]);
 assert.equal(d.phase,"drinking");
 d.forceDock();f2.step([d]);
 assert.ok(d.energy<=86);
 assert.equal(OfficeRest.load(coffee),0);
});
test("individual specialists restore needs after floor rebuild and save round trip",()=>{
 const reception=make("front","reception",2,2);
 const f=fixture([reception]),one=f.worker(reception,true,reception,"reception:0"),two=f.worker(reception,true,reception,"reception:1");
 Object.assign(one,{energy:57,mood:63,stress:48,relations:{other:-8}});
 Object.assign(two,{energy:82,mood:90,stress:9});
 f.step([one,two],.25);
 const before=[one,two].map(c=>[c.energy,c.mood,c.stress]);
 one.dispose();two.dispose();
 const restored=JSON.parse(JSON.stringify(reception)),f2=fixture([restored]);
 const first=f2.worker(restored,true,restored,"reception:0"),second=f2.worker(restored,true,restored,"reception:1");
 assert.deepEqual([first,second].map(c=>[c.energy,c.mood,c.stress]),before);
 assert.equal(first.relations.other,-8);
 assert.equal(second.relations.other,undefined);
 assert.equal(restored.employeeSim,undefined,"specialists do not overwrite the office income inputs");
});
test("a layout rebuild releases coffee and seat reservations before capturing employee phase",()=>{
 const employee=make("a","desk",1,2),coffee=make("c","coffee",4,4);
 const f=fixture([employee,coffee]),c=f.worker(employee);
 assert.equal(c.queueForCoffee(f.find("coffee")),true);
 const wrapper=html.slice(html.indexOf("const officePreserveWrapper=function()"),html.indexOf("const employees=new Map();",html.indexOf("const officePreserveWrapper=function()")));
 const clear=vm.runInNewContext(wrapper+"};officePreserveWrapper;",{currentLayout:()=>[employee,coffee],threeOfficeControllers:new Map([[employee,c]]),sysadminControllers:new Map()});
 clear();
 assert.equal(OfficeRest.load(coffee),0);
 assert.equal(c.phase,"working");
 assert.equal(c.character.parent,c.deskGroup);
});

function loungeFixture(rot=0){
 const desks=[make("a","desk",1,1),make("b","desk",3,1),make("c","desk",6,1)];
 const sofa=make("s","lounge_sofa",4,4,rot),tv=make("tv","lounge_tv",2,4,1),pad=make("pad","lounge_console",6,6,2);
 const layout=[...desks,sofa,tv,pad],f=fixture(layout);
 const actors=desks.map(d=>f.worker(d));
 const states=[],screen=[],masks=[];
 f.find(tv.type).userData.setLoungeState=value=>screen.push(value);
 f.find(pad.type).userData.setLoungeState=value=>masks.push(value);
 for(const c of actors){
  c.stationWait=c.socialCooldown=c.timer=c._loungeCooldown=500;
  c.character.userData.setGamepad=index=>{c.held=index;};
 }
 const start=c=>{
  c.stress=54;c._loungeCooldown=0;
  return c.tryRestBreak(.05,.25);
 };
 function until(done){
  for(let i=0;i<1200;i++){
   f.step(actors);
   states.push(actors.map(c=>c._restSpot?.step||c.phase));
   if(done())return;
  }
  assert.fail(JSON.stringify(states.slice(-2)));
 }
 return {...f,layout,sofa,tv,pad,actors,start,until,screen,masks,states};
}
test("two simultaneous requests reserve separate seats and pads, only one visitor starts the TV",()=>{
 const f=loungeFixture(1),[a,b,c]=f.actors;
 assert.ok(f.start(a)&&f.start(b));
 assert.equal(f.start(c),false);
 assert.equal(a._restSpot.step,"tv");assert.equal(b._restSpot.step,"wait");
 f.until(()=>a.phase==="loungeRest"&&b.phase==="loungeRest");
 assert.deepEqual([...new Set(f.states.map(s=>s[0]))],["tv","pad","seat"]);
 assert.deepEqual([...new Set(f.states.map(s=>s[1]))],["wait","pad","seat"]);
 assert.deepEqual([a.held,b.held],[0,1]);
 assert.equal(f.masks.at(-1),3);
 assert.notEqual(a._restSpot.claim.index,b._restSpot.claim.index);
 a.timer=0;b.timer=6;
 f.until(()=>!a._restSpot);
 assert.equal(a.held,null);assert.equal(f.masks.at(-1),2);assert.equal(f.screen.at(-1),1);
 assert.ok(f.start(c));assert.equal(c._restSpot.step,"pad");
 c.forceDock();
 f.until(()=>!b._restSpot);
 assert.equal(f.screen.at(-1),0);assert.equal(f.masks.at(-1),0);
});
test("the next visitor takes over a cancelled TV trip, drops the pad on interruption and frees both places",()=>{
 const f=loungeFixture(3),[a,b]=f.actors;
 assert.ok(f.start(a)&&f.start(b));
 a.startReturn();
 f.until(()=>b.held!=null);
 assert.ok(f.states.some(s=>s[1]==="tv"));
 b.startReturn();
 assert.equal(b.held,null);
 assert.equal(f.screen.at(-1),0);assert.equal(f.masks.at(-1),0);
 f.until(()=>a.phase==="working"&&b.phase==="working");
 assert.ok(f.start(a)&&f.start(b));
});
for(const event of ["sale","rotation","move","floor"])test("lounge releases a held pad after "+event,()=>{
 const f=loungeFixture(2),[a]=f.actors;
 assert.ok(f.start(a));f.until(()=>a.held!=null);
 const {claim}=a._restSpot;
 if(event==="sale")f.layout.splice(f.layout.indexOf(f.tv),1);
 if(event==="rotation")f.pad.rot++;
 if(event==="move")f.sofa.x++;
 if(event==="floor")f.env.activeFloorId++;
 f.until(()=>a.phase==="working");
 assert.equal(OfficeRest.ownsSeat(claim),false);
 assert.equal(a.held,null);assert.equal(f.screen.at(-1),0);assert.equal(f.masks.at(-1),0);
});
test("an enclosed TV cannot strand a visitor or turn the display on remotely",()=>{
 const desk=make("d","desk",1,1),sofa=make("s","lounge_sofa",4,4);
 const f=fixture([desk,sofa,make("tv","lounge_tv",2,4),make("pad","lounge_console",5,6),
  ...[[1,4],[2,3],[2,4.5],[3,4]].map(([x,y],i)=>make("p"+i,"server",x,y))]);
 const c=f.worker(desk);c._loungeCooldown=0;c.stress=49;
 assert.equal(c.tryRestBreak(.05,.25),false);
 assert.equal(c.phase,"working");assert.equal(c.character.parent,c.deskGroup);
 assert.ok(OfficeRest.claimSeat(sofa,0,c)&&OfficeRest.claimSeat(sofa,1,c));
});

test("failed chair exit cancels the errand and releases the appliance even when rising animation never reports completion",()=>{
 const desk=make("a","desk",1,2),water=make("shared","watercooler",4,4),f=fixture([desk,water]),c=f.worker(desk);
 assert.ok(c.beginNeed("watercooler"));
 c.character.userData.rising=true;
 for(let i=0;i<165&&c.phase!=="working";i++)f.step([c]);
 assert.equal(OfficeRest.load(water),0);
 assert.equal(c.phase,"working");assert.equal(c.character.parent,c.deskGroup);
 c.character.userData.rising=false;
 assert.ok(c.beginNeed("watercooler"));
});

test("front waiter gives up an unreachable service spot without blocking the next worker",()=>{
 const a0=make("a","desk",1,2),b0=make("b","desk",3,2),water=make("water","watercooler",4,4);
 const f=fixture([a0,b0,water]),a=f.worker(a0),b=f.worker(b0);
 assert.ok(a.beginNeed("watercooler"));assert.ok(b.beginNeed("watercooler"));
 for(let i=0;i<800&&b.phase!=="needWaiting";i++)f.step([a,b]);
 assert.equal(b.phase,"needWaiting");
 const c={_navActorId:"next"};
 assert.ok(OfficeRest.join(water,c));
 a.startReturnNeed();
 b._serviceApproach=()=>null;
 for(let i=0;i<108&&b.phase==="needWaiting";i++)f.step([b]);
 assert.equal(b.phase,"needReturning");
 assert.equal(OfficeRest.load(water),1);
});

test("sysadmin recovers from a persistently empty return path and sits again",()=>{
 const desk=make("sys","sysadmin",1,2),f=fixture([desk]),c=f.worker(desk),admin=new f.Admin(c.character,c.deskGroup,f.scene);
 admin.chooseBroken=()=>null;
 f.scene.attach(c.character);c.character.position.set(6,0,6);admin.phase="return";admin._seatFsm.mode="RETURN_APPROACH";
 admin.returnToSeat=()=>{admin.retryTimer=0;};
 admin.move=()=>false;
 for(let i=0;i<250&&admin.phase!=="idle";i++)f.step([admin]);
 assert.equal(admin.phase,"idle");assert.equal(c.character.parent,c.deskGroup);
 assert.equal(admin._walkCheckpoint,null);assert.equal(c.character.userData.state,"sit");
});
