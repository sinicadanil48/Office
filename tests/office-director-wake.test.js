const assert=require("node:assert/strict");
const test=require("node:test");
const fs=require("node:fs");
const vm=require("node:vm");
const THREE=require("three");
require("../office-contacts");
const {NavWorld,SmartObjectManager,createSeatFsmState,CooperativeSteerer,walkingYaw,createStuckMonitor}=require("../office-navigation");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const source=html.slice(html.indexOf("function officeFaceAcceptedStep"),html.indexOf("function attachCyberLockIndicator"));
function fixture(rotation=0,walls=[]){
 const boss={id:"director",type:"ceo",x:1,y:1,rot:rotation},victim={id:"worker",type:"desk",x:4,y:3,rot:rotation};
 const layout=[boss,victim,...walls],nav=new NavWorld({layout,gridSize:7,floorOffset:0}),rt={nav,smart:new SmartObjectManager(nav),steerer:new CooperativeSteerer(nav)};
 const scene=new THREE.Scene(),actors=new Map(),special=new Map(),marks=[];
 const c=vm.runInNewContext(source+";OfficeCharacterController",{
  THREE,OfficeRest:require("../office-rest"),activeFloorId:0,threeFurnitureGroup:null,window:{OfficeNavigation:{getObjectKey:o=>o.id,createSeatFsmState,walkingYaw,createStuckMonitor}},
  state:{viewing:false},threeOfficeControllers:actors,officeStationBreakActors:special,currentLayout:()=>layout,getOfficeNavRuntime:()=>rt,
  officeActorWorldPos:a=>a.getWorldPosition(new THREE.Vector3()),officeCollectActiveNavActors:()=>[],
  officeChooseSeatAccess:(rt,o,seat,from)=>rt.smart.getSeatAccessWorld(o,seat,from),
  activeFloorWorldOffset:()=>0,officeSyncCharacterScale(){},OfficeContacts:global.OfficeContacts,performance,markOffice:(...args)=>marks.push(args)
 });
 function setup(o){
  const deskGroup=new THREE.Group(),character=new THREE.Group(),anchor=global.OfficeContacts.models[o.type].seats[0];
  deskGroup.position.set(o.x+.5,0,o.y+.5);deskGroup.rotation.y=o.rot*Math.PI/2;
  deskGroup.userData.object=o;deskGroup.userData.seatLocalPos=new THREE.Vector3(anchor.x,anchor.y,anchor.z);
  deskGroup.userData.seatLocalRotY=anchor.facing;
  character.position.copy(deskGroup.userData.seatLocalPos);
  character.userData.update=()=>{};character.userData.state="sit";deskGroup.add(character);scene.add(deskGroup);
  scene.updateMatrixWorld(true);
  return new c({deskGroup,character,scene});
 }
 const director=setup(boss),worker=setup(victim);actors.set(boss,director);actors.set(victim,worker);
 worker.phase="resting";worker.energy=7;worker.character.userData.state="sleep";
 return {director,worker,marks,layout,nav};
}
for(const rotation of [0,1,2,3])test("director routes to sleeper and wakes only on arrival, rotation "+rotation,()=>{
 const {director,worker,marks}=fixture(rotation);
 assert.equal(director.checkDirectorWake(2),true);assert.equal(director.phase,"directorWakeTo");assert.equal(worker.energy,7);
 const move=director.move.bind(director);
 director.move=()=>false;
 director.updateDirectorWake(.034);assert.equal(worker.phase,"resting");
 director.move=move;
 for(let f=0;f<1200&&director.phase==="directorWakeTo";f++)director.updateDirectorWake(.034);
 assert.equal(director.phase,"directorWakeReturning");assert.equal(worker.phase,"working");assert.equal(worker.energy,34);assert.equal(marks.length,1);
 for(let f=0;f<1200&&director.phase==="directorWakeReturning";f++)director.updateDirectorWake(.034);
 assert.equal(director.phase,"working");assert.equal(director.character.parent,director.deskGroup);
 assert.ok(director.character.position.distanceTo(director.deskGroup.userData.seatLocalPos)<1e-8);
});
test("director doesn't wake employees deliberately resting or relocated while walking",()=>{
 const {director,worker,layout}=fixture();
 worker.phase="needPause";assert.equal(director.checkDirectorWake(2),false);
 worker.phase="resting";assert.equal(director.checkDirectorWake(2),true);
 layout.splice(layout.indexOf(worker.object),1);director.updateDirectorWake(.034);
 assert.equal(director.phase,"directorWakeReturning");assert.equal(worker.energy,7);
});
test("director cannot wake through a completely closed partition",()=>{
 const walls=Array.from({length:7},(_,y)=>({id:"wall"+y,type:"wall_partition",x:3,y,rot:1}));
 const {director,worker}=fixture(0,walls);
 assert.equal(director.checkDirectorWake(2),false);assert.equal(worker.phase,"resting");
});
