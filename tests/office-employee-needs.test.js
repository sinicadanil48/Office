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
  currentLayout:()=>layout,employeeKey:o=>o.id,brokenDeskLike:o=>o?.broken===true,sysadminIsBroken:o=>o?.broken===true,getOfficeNavRuntime:()=>rt,
  officeActorWorldPos:a=>a.getWorldPosition(new THREE.Vector3()),officeCollectActiveNavActors:()=>[],
  officeChooseSeatAccess:(rt,o,seat,from)=>rt.smart.getSeatAccessWorld(o,seat,from),
  activeFloorWorldOffset:()=>0,officeSyncCharacterScale(){},performance:{now},markOffice:(...args)=>marks.push(args),disposeThreeTree(){}
 };
 const {Controller,Admin,station,stationActors}=vm.runInNewContext(actorSource+"\n"+sysSource+"\n;({Controller:OfficeCharacterController,Admin:SysadminRepairController,station:officeRegisterStationBreakActor,stationActors:officeStationBreakActors})",env);
 const group=o=>{
  const g=new THREE.Group(),b=global.OfficeContacts.bounds(o);
  g.userData.object=o;g.position.set(b.x+b.w/2,0,b.y+b.h/2);g.rotation.y=o.rot*Math.PI/2;furniture.add(g);
  return g;
 };
 const services=layout.filter(o=>["coffee","watercooler","foodmachine"].includes(o.type)).map(group);
 const find=type=>services.find(g=>g.userData.object.type===type);
 const worker=(o,register=false,owner=o,slot="worker")=>{
  const g=group(o),model=global.OfficeContacts.models[o.type],a=model?.seats?.[0]||model?.stand||{x:0,y:0,z:0,facing:0},rig=new THREE.Group();
  g.userData.seatLocalPos=new THREE.Vector3(a.x,a.y,a.z);g.userData.seatLocalRotY=a.facing;g.userData.character=rig;
  rig.position.copy(g.userData.seatLocalPos);rig.rotation.y=a.facing;
  rig.userData.state="sit";rig.userData.update=()=>{};g.add(rig);
  scene.updateMatrixWorld(true);
  if(register){const c=station(rig,g,o,null,true,owner,slot);if(o.type.endsWith("_roaming"))c.stationHome.roaming=true;return c;}
  const c=new Controller({character:rig,deskGroup:g,scene,getCoffeeMachineGroup:()=>find("coffee"),getNeedMachineGroup:find});
  c.timer=130;roles.set(o,c);return c;
 };
 const step=(actors,dt=.05)=>{clock+=dt*1000;for(const c of actors)c.update(dt,clock/1000);};
 return {worker,step,find,marks,Admin,scene,stationActors,env};
}

const services=()=>[make("coffee","coffee",6,2),make("water","watercooler",6,4),make("food","foodmachine",6,6)];
for(const [type,stationHome] of [["desk",false],["ceo",false],["security",false],["itdev",true],["reception",true],["manager",true],["agency_roaming",true],["branch_roaming",true],["desk_broken",false]])test("natural scheduled coffee, water and food with actual navigation: "+type,()=>{
 const person=make("person",type==="desk_broken"?"desk":type,2,2);if(type==="desk_broken")person.broken=true;
 const f=fixture([...(type.endsWith("_roaming")?[]:[person]),...services()]),c=f.worker(person,stationHome);
 c.energy=80;c.thirst=75;c.hunger=75;c.needsTimer=0;c.needStep=0;
 c.stationWait=2000;c.socialCooldown=2000;c._loungeCooldown=2000;
 const completed=new Set(),visits=[],trans=[];let prior;
 for(let i=0;i<14000;i++){
  const type=c._appliance?.type,phase=c.phase;if(prior!==phase){trans.push([phase,Math.round(i*.05),c.character.position.x,c.character.position.z]);prior=phase;}
  f.step([c]);
  if(type&&c._appliance==null&&["drinking","needPause"].includes(phase)){completed.add(type);visits.push([type,(i*.05).toFixed(2)]);}
  if(completed.size===3&&["working","broken"].includes(c.phase)&&c.character.parent===c.deskGroup)break;
 }
 console.log(type,visits,c.phase,c.character.parent===c.deskGroup,completed.size<3?trans.slice(0,20):"");
 assert.deepEqual([...completed].sort(),["coffee","foodmachine","watercooler"]);
 assert.ok(["working","broken"].includes(c.phase)); assert.equal(c.character.parent,c.deskGroup);
});
test("branch hires are assigned once company-wide and overflow remains on correct floor",()=>{
 const roleStart=html.indexOf("const BUSINESS_BRANCH_STAFF_ROLES="),roleEnd=html.indexOf("function businessBranchStaff()",roleStart);
 const roles=vm.runInNewContext(html.slice(roleStart,roleEnd)+";BUSINESS_BRANCH_STAFF_ROLES",{window:{}});
 const staff=roles.map(r=>({id:r.id,role:r.id}));
 const entries=[{floorId:2,object:make("media","media_ads",1,1)},{floorId:3,object:make("studio","media_studio",1,1)},{floorId:4,object:make("trade","trade_terminal",1,1)},{floorId:5,object:make("invest","invest_terminal",1,1)}];
 const code=html.slice(html.indexOf("function officeBranchVisualAssignments"),html.indexOf("function addBusinessBranchStaffModels"));
 const env={state:{viewing:false},buildingFloors:[1,2,3,4,5].map(id=>({id})),activeFloorId:2,companyPlacedEntries:()=>entries,businessBranchStaff:()=>staff,BUSINESS_BRANCH_STAFF_ROLES:roles,OfficeContacts:global.OfficeContacts,agencyWorkplaceSeatSlots:t=>global.OfficeContacts.models[t].operators||[]};
 const out=vm.runInNewContext(code+";officeBranchVisualAssignments()",env);
 assert.equal(out.length,6);assert.equal(new Set(out.map(a=>a.person.id)).size,6);
 assert.equal(out.filter(a=>a.station).length,4);assert.equal(out.filter(a=>!a.station).length,2);
 assert.equal(new Set(out.filter(a=>a.station).map(a=>a.station.id+":"+a.slot)).size,4);
 for(const a of out)assert.equal(a.floorId,entries.find(e=>e.object.type===a.role.objectType).floorId);
});
test("ordinary sysadmin repair backlog no longer prevents a protected actual coffee/water/food break",()=>{
 const employee=make("sys","sysadmin",2,2),f=fixture([employee,...services()]),c=f.worker(employee),admin=new f.Admin(c.character,c.deskGroup,f.scene);
 let repairs=0;
 admin.chooseBroken=()=>({});
 admin.startRepair=()=>{repairs++;admin.phase="toDesk";return true;};
 admin._repairDuty=95;
 const phases=new Set(),done=new Set();
 for(let i=0;i<2000;i++){
  const g=admin._restGuide,type=g?._appliance?.type,phase=g?.phase;
  f.step([admin]);
  if(type&&g._appliance==null&&["drinking","needPause"].includes(phase))done.add(type);
  phases.add(admin.phase);
  if(repairs)break;
 }
 assert.equal(done.size,1);assert.ok(phases.has("staffBreak"));assert.ok(repairs===1);assert.equal(c.character.parent,c.deskGroup);
});

const OfficeContacts=global.OfficeContacts,Nav=Navigation;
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


test("all eleven specialist workplace types and every seat use three real facilities and return",()=>{
 const types=["itservice","itdev","itinfra","itsec","media_ads","media_studio","trade_terminal","invest_terminal","agency_studio","agency_project","agency_contract_hub"];
 let routes=0;
 for(const type of types)for(let rot=0;rot<4;rot++){
  const office=item(type,"job",2,3,rot),layout=[office,item("coffee","coffee",6,2),item("watercooler","water",6,4),item("foodmachine","food",6,6)];
  for(let i=0;i<OfficeContacts.models[type].operators.length;i++){
   const f=lab(layout,.35),c=f.createWorker(office,i);c.needsTimer=0;c.needStep=0;c.energy=80;c.thirst=75;c.hunger=75;
   const done=new Set(),initial=c.character.getWorldPosition(new THREE.Vector3());
   for(let j=0;j<11000;j++){
    const t=c._appliance?.type,p=c.phase;f.step((dt,time)=>c.update(dt,time));
    if(t&&c._appliance==null&&["drinking","needPause"].includes(p))done.add(t);
    if(done.size===3&&c.phase==="working")break;
   }
   assert.deepEqual([...done].sort(),["coffee","foodmachine","watercooler"],type+":"+rot+":"+i);
   assert.equal(c.character.parent,c.deskGroup);
   assert.ok(c.character.getWorldPosition(new THREE.Vector3()).distanceTo(initial)<1e-8);
   routes++;
  }
 }
 console.log("specialist rotations/seat routes verified",routes);
});

test('an interrupted employee trip retries the unmet need after a floor rebuild',()=>{
 for(const type of ['desk','itdev','agency_roaming','branch_roaming']){
  const person=make('person',type,2,2),facilities=services(),layout=[...(type.endsWith('_roaming')?[]:[person]),...facilities],station=type!=='desk',f=fixture(layout),c=f.worker(person,station);
  c.energy=80;c.thirst=75;c.hunger=75;c.needsTimer=0;c.needStep=0;c.stationWait=c.socialCooldown=c._loungeCooldown=2000;
  for(let i=0;i<100&&!c._appliance;i++)f.step([c]);assert.equal(c._appliance?.type,'coffee');assert.equal(c.needStep,0);
  if(station)c.dispose();else c.forceDock();assert.equal(OfficeRest.load(facilities[0]),0);
  const nf=fixture(layout),nc=nf.worker(person,station);nc.stationWait=nc.socialCooldown=nc._loungeCooldown=2000;
  assert.equal(nc.needStep,0,type);assert.ok(nc.needsTimer<=14,type+' timer '+nc.needsTimer);
  let retry;for(let i=0;i<400;i++){nf.step([nc]);if(nc._appliance){retry=nc._appliance.type;break;}}assert.equal(retry,'coffee',type);
  let completed=false;for(let i=0;i<2000;i++){const p=nc.phase,t=nc._appliance?.type;nf.step([nc]);if(t==='coffee'&&!nc._appliance&&p==='drinking'){completed=true;break;}}assert.equal(completed,true,type);assert.equal(nc.needStep,1,type);
 }
});
