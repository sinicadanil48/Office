const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),THREE=require('three');
require('../office-contacts');
const OfficeRest=require('../office-rest'),OfficeNavigation=require('../office-navigation');
const read=f=>fs.readFileSync(require.resolve('../'+f),'utf8'),html=read('index.html');
const clip=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
function fixture(type){
 const root=new THREE.Group(),source=[{id:'desk',type:'desk',x:1,y:1,rot:0},{id:'service',type,x:4,y:4,rot:0}];
 const layout=structuredClone(source),models=layout.map(object=>{
  const g=new THREE.Group(),b=OfficeContacts.bounds(object);g.position.set(b.x+b.w/2,0,b.y+b.h/2);g.userData.object=object;root.add(g);return g;
 });
 const seat=OfficeContacts.models.desk.seats[0],ch=new THREE.Group();
 Object.assign(ch.userData,{state:'sit',update(){},react(){}});
 ch.position.set(seat.x,seat.y,seat.z);models[0].add(ch);
 Object.assign(models[0].userData,{character:ch,seatLocalPos:ch.position.clone(),seatLocalRotY:seat.facing});
 let c,time=0;
 const env={window:{OfficeNavigation},OfficeRest,OfficeNavigation,OfficeContacts,THREE,threeScene:new THREE.Scene(),officeSyncCharacterScale(){},
  performance:{now:()=>time*1000},OfficeEconomy:{calculateComfortScore:()=>({})},companyRecordReceipt:()=>assert.fail('local receipt'),save:()=>assert.fail('main save')};
 const api=vm.runInNewContext(clip('function officeActorWorldPos','function officeReconcileNavigationOnLayoutChange')+
  clip('function officeChooseSeatAccess','function attachCyberLockIndicator')+clip('function animateOfficeDoors','let threeRenderRaf')+
  read('empire/worker-life.js')+';({OfficeCharacterController,officeCollectActiveNavActors,animateOfficeDoors,life:window.OfficeEmpireWorkerLife})',env);
 const tools={...api,walls:new Set(),OfficeCharacterController:class extends api.OfficeCharacterController{constructor(args){super(args);c=this}}};
 const life=api.life.create(root,layout,models,1,tools,new Set());
 c.stationWait=c.socialCooldown=c.timer=c.needsTimer=500;
 return {life,c,models,source,step(){time+=.05;life.update(time)}};
}
for(const type of ['coffee','watercooler','foodmachine','lounge_sofa'])test('branch shared controller completes '+type+' and docks without main state',()=>{
 const {life,c,models,source,step}=fixture(type);
 assert.equal(c.scope.rewardsEnabled,false);
 const sofa=type==='lounge_sofa';
 c.stress=sofa?55:0;c._loungeCooldown=0;
 assert.ok(sofa?c.tryRestBreak(.05,.25):c._startAppliance(models[1],type));
 const phases=new Set();
 for(let i=0;i<1400&&c.phase!=='working';i++){step();phases.add(c.phase)}
 assert.ok(phases.has(sofa?'loungeRest':type==='coffee'?'drinking':'needPause'),[...phases].join(','));
 assert.equal(c.phase,'working');assert.equal(c.character.parent,models[0]);
 assert.equal(source[0].employeeSim,undefined);life.dispose();
});
