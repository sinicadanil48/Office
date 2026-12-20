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
const actorSource=html.slice(html.indexOf("function officeFaceAcceptedStep"),html.indexOf("function attachCyberLockIndicator"));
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
 const worker=(o,register=false)=>{
  const g=group(o),a=global.OfficeContacts.models[o.type].seats[0]||global.OfficeContacts.models[o.type].stand,rig=new THREE.Group();
  g.userData.seatLocalPos=new THREE.Vector3(a.x,a.y,a.z);g.userData.seatLocalRotY=a.facing;g.userData.character=rig;
  rig.position.copy(g.userData.seatLocalPos);rig.rotation.y=a.facing;
  rig.userData.state="sit";rig.userData.update=()=>{};g.add(rig);
  scene.updateMatrixWorld(true);
  if(register)return station(rig,g,o);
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
