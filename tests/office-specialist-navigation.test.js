const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const THREE=require("three");
require("../office-contacts");
const OfficeContacts=global.OfficeContacts,OfficeRest=require("../office-rest"),Nav=require("../office-navigation");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const at=html.indexOf(a),end=html.indexOf(b,at);assert.ok(at>=0&&end>at);return html.slice(at,end);};
const item=(type,id,x,y,rot=0)=>({id,type,x,y,rot,level:1});
function lab(layout,offset=0){
 const scene=new THREE.Scene(),furniture=new THREE.Group(),roles=new Map(),types=new Map();
 scene.add(furniture);furniture.position.set(offset,0,offset);
 let nav=new Nav.NavWorld({layout,gridSize:9,floorOffset:offset});
 const rt={nav,smart:new Nav.SmartObjectManager(nav),steerer:new Nav.CooperativeSteerer(nav)};
 let clock=0;
 const env={THREE,window:{OfficeNavigation:Nav},OfficeRest,OfficeContacts,threeScene:scene,threeFurnitureGroup:furniture,threeOfficeControllers:roles,threeBranchStaffModels:[],threeAgencyStaffModels:[],officeNpcRuntime:{visitor:null},state:{viewing:false},activeFloorId:2,
  currentLayout:()=>layout,employeeKey:o=>o.id,brokenDeskLike:()=>false,getOfficeNavRuntime:()=>rt,
  officeActorWorldPos:a=>a.getWorldPosition(new THREE.Vector3()),officeCollectActiveNavActors:()=>[],activeFloorWorldOffset:()=>offset,
  officeSyncCharacterScale(){},performance:{now:()=>clock},markOffice(){},officeStaffWorkState:()=>"work",disposeThreeTree(){}};
 const registry=vm.runInNewContext(clip("function officeChooseSeatAccess","function attachCyberLockIndicator")+clip(html.includes("function agencyStaffResetPath")?"function agencyStaffResetPath":"function agencyStaffChooseTarget","function rebuildThreeScene")+ ";({register:officeRegisterStationBreakActor,updateAgency:agencyStaffUpdate,chooseAgency:agencyStaffChooseTarget,access:officeChooseSeatAccess})",env);
 for(const o of layout){
  const b=OfficeContacts.bounds(o);if(!b)continue;
  const g=new THREE.Group();g.userData.object=o;g.position.set(b.x+b.w/2,0,b.y+b.h/2);g.rotation.y=o.rot*Math.PI/2;furniture.add(g);types.set(o.id,g);
 }
 function createWorker(o,index=0){
  const a=OfficeContacts.models[o.type].operators[index],g=types.get(o.id),holder=new THREE.Group(),ch=new THREE.Group();
  g.add(holder);holder.position.set(a.x,a.y,a.z);holder.rotation.y=a.facing;holder.add(ch);ch.userData.state=a.y>0?"work_sit":"work";
  ch.userData.update=()=>{};scene.updateMatrixWorld(true);
  return registry.register(ch,holder,o,null,true,o,"operator:"+index);
 }
 const step=(fn,dt=.05)=>{clock+=dt*1000;fn(dt,clock/1000);};
 const setNav=()=>{nav=new Nav.NavWorld({layout,gridSize:9,floorOffset:offset});rt.nav=nav;rt.smart.updateNavWorld(nav);rt.steerer.updateNavWorld(nav);};
 return {scene,furniture,createWorker,step,registry,rt,setNav,groups:types};
}

test("all eleven specialization stations can leave for coffee and dock again in all rotations",()=>{
 const types=["itservice","itdev","itinfra","itsec","media_ads","media_studio","trade_terminal","invest_terminal","agency_studio","agency_project","agency_contract_hub"];
 for(const type of types)for(let rot=0;rot<4;rot++){
  const office=item(type,"job",2,3,rot),coffee=item("coffee","coffee",5,4);
  const f=lab([office,coffee],.35);
  for(let i=0;i<OfficeContacts.models[type].operators.length;i++){
   const c=f.createWorker(office,i);c.timer=240;
   const initial=c.character.getWorldPosition(new THREE.Vector3());
   assert.equal(c.queueForCoffee(f.groups.get("coffee")),true,type+":"+rot+":"+i);
   const phases=new Set();
   for(let j=0;j<800;j++){
    f.step((dt,time)=>c.update(dt,time));phases.add(c.phase);
    if(c.phase==="working")break;
   }
   assert.ok(phases.has("drinking")&&phases.has("returning"),type+":"+rot+":"+i+" "+[...phases]);
   assert.equal(c.character.parent,c.deskGroup);
   assert.ok(c.character.getWorldPosition(new THREE.Vector3()).distanceTo(initial)<1e-8);
   c.dispose();
  }
 }
});

test("specialist with no usable exit stays at work, without turning or reserving a shared appliance",()=>{
 const station=item("itinfra","job",2,3),coffee=item("coffee","coffee",5,4),sofa=item("lounge_sofa","sofa",5,6);
 const f=lab([station,coffee,sofa]);const c=f.createWorker(station),pose=c.character.quaternion.clone();
 f.rt.smart.getSeatAccessWorld=()=>[];
 assert.equal(c.queueForCoffee(f.groups.get("coffee")),false);
 c.energy=42;c._loungeCooldown=0;
 assert.equal(c.tryRestBreak(.05,.2),false);
 assert.equal(OfficeRest.load(coffee),0);
 assert.equal(c.phase,"working");assert.equal(c.character.parent,c.deskGroup);assert.ok(c.character.quaternion.equals(pose));
});

test("agency worker retries a blocked docking route and follows the verified entry when it opens",()=>{
 const station=item("agency_project","job",3,3),wall=item("wall_partition","wall",3,3);
 const f=lab([station,wall],.35);
 const holder=new THREE.Group(),character=new THREE.Group();holder.add(character);f.furniture.add(holder);
 const a=OfficeContacts.models[station.type].operators[0],g=f.groups.get("job");
 const world=g.localToWorld(new THREE.Vector3(a.x,a.y,a.z));
 const seat={x:world.x-.35,z:world.z-.35};
 holder.position.set(seat.x,0,seat.z-.25);
 character.userData={contact:a,update(){}};
 const agent={holder,character,seat,station,person:{id:"hire"},targets:[],wait:1,phase:0,baseRotation:0,stationRotation:0,workTimer:0,grid:18,speed:.7,_navActorId:"agency-test",
  dockPhase:true,dockRoute:[{x:world.x,z:world.z}],target:{x:6,y:5}};
 const orig=f.rt.nav.isSegmentClearWorld.bind(f.rt.nav),oldWallClear=f.rt.nav.wallClearWorld.bind(f.rt.nav);
 // Make the initial corridor stale, as when an office is edited while someone is on the way.
 f.rt.nav.isSegmentClearWorld=()=>false;
 f.rt.nav.wallClearWorld=()=>false;
 f.step((dt,time)=>f.registry.updateAgency(agent,dt,time));
 assert.equal(agent.dockPhase,false);assert.equal(agent.target,null);assert.equal(character.userData.state,"idle");
 f.rt.nav.isSegmentClearWorld=orig;
 f.rt.nav.wallClearWorld=oldWallClear;
 f.rt.nav.layout.splice(f.rt.nav.layout.indexOf(wall),1);
 f.setNav();
 // Start from open floor rather than the old obstructed dock point.
 holder.position.set(1.25,0,2.25);
 for(let i=0;i<900&&!agent.docked;i++)f.step((dt,time)=>f.registry.updateAgency(agent,dt,time));
 assert.equal(agent.docked,true);assert.ok(Math.hypot(holder.position.x-seat.x,holder.position.z-seat.z)<1e-8);
});

test("employee with a permanently blocked return docks and can take another break without restarting",()=>{
 for(const type of ["itinfra","media_studio","trade_terminal"]){
  const office=item(type,"job",2,3),coffee=item("coffee","coffee",5,4);
  const f=lab([office,coffee]),c=f.createWorker(office);
  assert.equal(c.queueForCoffee(f.groups.get("coffee")),true,type);
  for(let i=0;i<800&&c.phase!=="returning";i++)f.step((dt,time)=>c.update(dt,time));
  assert.equal(c.phase,"returning",type);
  const getAccess=f.rt.smart.getSeatAccessWorld,findPath=f.rt.nav.findPathWorld;
  f.rt.smart.getSeatAccessWorld=()=>[];f.rt.nav.findPathWorld=()=>null;
  c._seatFsm.approachWorld=null;
  for(let i=0;i<300&&c.phase!=="working";i++)f.step((dt,time)=>c.update(dt,time));
  assert.equal(c.phase,"working",type);
  assert.equal(c.character.parent,c.deskGroup);
  f.rt.smart.getSeatAccessWorld=getAccess;f.rt.nav.findPathWorld=findPath;
  assert.equal(c.queueForCoffee(f.groups.get("coffee")),true,type);
  c.dispose();
 }
});
