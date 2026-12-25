const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
global.window=global;
global.THREE=require('three');
require('../office-contacts');
require('../office-models');
require('../office-catalog');
require('../office-motion');
const Grid=require('../GridSystem');
const {NavWorld,SmartObjectManager,rotateDir}=require('../office-navigation');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const types=Array.from(html.matchAll(/data-type="([^"]+)" data-category="/g),m=>m[1]);
const {bounds,models,SEAT}=OfficeContacts;
const near=(x,y,msg)=>assert.ok(Math.abs(x-y)<1e-5,msg+' '+x+' vs '+y);
test('catalog, builders and contacts have exactly the same keys',()=>{
 assert.equal(types.length,40);
 for(const map of [models,OfficeCatalog.builders])assert.deepEqual(Object.keys(map).sort(),[...types].sort());
});
function release(g){
 g.traverse(n=>{
  if(OfficeCatalog.release(n))return;
  n.geometry?.dispose();n.material?.dispose();
 });
}
for(const type of types)test(type+' rendered surfaces and clearance',()=>{
 const m=models[type],{w,d}=m.footprint;
 const g=OfficeCatalog.build(type,4);
 OfficeModels.equip(g,type);
 const b=new THREE.Box3().setFromObject(g);
 assert.ok(!b.isEmpty()&&Number.isFinite(b.max.y));
 if(m.mount!=='art')near(b.min.y,0,'floor');
 assert.ok(Math.max(b.max.x,-b.min.x)<=w/2+.0001,'width '+JSON.stringify(b));
 if(d)assert.ok(Math.max(b.max.z,-b.min.z)<=d/2+.0001,'depth '+JSON.stringify(b));
 for(const a of [m.anchorOffset,m.client,m.stand,m.repair,...m.seats,...m.staff||[],...m.approachTiles]){
  assert.ok([a.x,a.y,a.z,a.facing,...Object.values(a.hand),...Object.values(a.lookAtTarget)].every(Number.isFinite));
  assert.ok((a.lookAtTarget.x-a.x)*Math.sin(a.facing)+(a.lookAtTarget.z-a.z)*Math.cos(a.facing)>0);
  if(a.y===0)assert.ok(Math.abs(a.x)>=w/2||Math.abs(a.z)>=d/2||m.staff?.includes(a));
  for(const dx of [-.066,0,.066]){
   const ray=new THREE.Raycaster(new THREE.Vector3(a.x+dx,a.y+.467,a.z),new THREE.Vector3(0,-1,0),0,.468);
   const hit=ray.intersectObject(g,true)[0];
   if(a.y>0)near(hit?.point.y,SEAT,'seat surface');
   else assert.ok(!hit,'occupied anchor '+JSON.stringify(a));
  }
 }
 release(g);
});
for(const size of [5,7])test('rotated access, move and sale on '+size*2+' cells',()=>{
 for(const type of types)for(let rot=0;rot<4;rot++){
  const m=models[type],o={id:'fixture',type,x:1,y:1,rot};
  const grid=new Grid(size).rebuild([o],bounds,size);
  const smart=new SmartObjectManager(new NavWorld({layout:[o],gridSize:size,floorOffset:0}));
  const b=bounds(o);
  if(b){
   const plan=grid.blueprint(type,b,rot);
   const entries=m.approachTiles.map(a=>{
    const [x,z]=rotateDir([a.x,a.z],rot);
    return [b.x*2+b.w+x*2-.5,b.y*2+b.h+z*2-.5].join('/');
   });
   assert.deepEqual(plan.entries.map(p=>p.x+'/'+p.z).sort(),entries.sort(),type);
   assert.equal(plan.passages.length,0);
   for(const a of plan.entries){
    assert.ok(grid.getCell(a).isWalkable);
    assert.ok(!plan.occupied.some(p=>p.x===a.x&&p.z===a.z));
   }
   if(entries.length||type==='meeting'||type==='server'){
    const claim=smart.claimApproachWorld('a',o,'social');
    assert.ok(claim&&smart.nav.isPointWalkableWorld(claim.x,claim.z),type);
   }
  }else assert.equal(grid.objects.size,0);
  o.x=3;o.y=3;
  smart.pruneInvalid(new Set([o]));
  assert.equal(smart.slots.size,0,type);
  grid.rebuild([o],bounds,size);
  assert.equal(grid.getCell({x:2,z:2}).occupiedById,null);
  smart.updateNavWorld(new NavWorld({layout:[o],gridSize:size,floorOffset:0}));
  if(b)smart.claimApproachWorld('b',o,'social');
  grid.rebuild([],bounds,size);smart.pruneInvalid(new Set());
  assert.equal(smart.slots.size+grid.objects.size+grid.walls.length,0);
  assert.ok(grid.cells.flat().every(c=>c.isBuildable&&c.isWalkable&&!c.interactionSlots.length&&!c.passageSlots.length));
 }
});
function rigFactory(settings,clothingTexture=()=>null,boardActive=()=>false){
 const shadows=html.slice(html.indexOf('function markOfficePhysicalShadows('),html.indexOf('function setThreeAtmosphere('));
 const source=shadows+html.slice(html.indexOf('const officeWorkRate='),html.indexOf('const OFFICE_CORPORATE_UNIFORMS='));
 const make=new Function('officeUnitBox','officeUniformBox','officeBoardTorsoBox','officeClothingTexture','officeSettings','OfficeShaderArt','boardActive',source+';return createOfficeCharacter')(
  new THREE.BoxGeometry(),new THREE.BoxGeometry(),new THREE.BoxGeometry(),clothingTexture,settings,{isUltra:()=>false},boardActive);
 return make;
}
test('uniform sleeves are plain fabric for every variant, recoloring and VIP toggles',()=>{
 let premium=false;
 const textures=new Map();const texture=(kind,index)=>{
  const key=kind+':'+index;if(!textures.has(key))textures.set(key,new THREE.Texture());return textures.get(key);
 };
 const make=rigFactory({reduceMotion:false},texture,()=>premium);
 for(const isBoss of [false,true])for(let variantIndex=0;variantIndex<5;variantIndex++){
  premium=false;
  const ch=make({isBoss,variantIndex}),rig=ch.userData.rig;
  const left=rig.left.shoulder.children.find(n=>n.isMesh),right=rig.right.shoulder.children.find(n=>n.isMesh);
  const torso=rig.torso.children.find(n=>n.isMesh);
  assert.equal(left.material,right.material,'shared sleeve material preserves batching');
  assert.equal(left.material.map,null);assert.notEqual(left.material,torso.material);
  assert.ok(torso.material.map?.isTexture,'front retains clothing details');
  assert.equal(left.material.color.getHex(),torso.material.color.getHex());
  ch.userData.setClothing({shirt:0x4165b5,styleIndex:2});
  assert.equal(left.material.color.getHex(),0x4165b5);assert.equal(right.material.map,null);
  assert.equal(torso.material.map,texture('shirt',2));
  premium=true;ch.userData.setClothing();
  assert.equal(left.material.color.getHex(),0x262933);assert.equal(right.material.map,null);
  assert.equal(torso.material.map,texture('board-torso',0));
  premium=false;ch.userData.setClothing();
  assert.equal(left.material.color.getHex(),0x4165b5);assert.equal(left.material.map,null);
  assert.equal(torso.material.map,texture('shirt',2));
 }
});
test('rig feet meet the floor in seated and standing poses',()=>{
 const make=rigFactory({reduceMotion:false});
 for(const boss of [true,false]){
  const ch=make({isBoss:boss}),rig=ch.userData.rig;
  let time=0;
  for(const pose of ['sit','idle','wait','repair','work','talk','drink','eat','meeting_present','meeting_listen','sleep','idle_broken']){
   ch.userData.state=pose;
   ch.position.y=/^(sit|meeting_|sleep|idle_broken)/.test(pose)?SEAT:0;
   for(let i=0;i<24;i++)ch.userData.update(time+=.033);
   ch.updateMatrixWorld(true);
   for(const leg of rig.legs)near(new THREE.Box3().setFromObject(leg.foot).min.y,0,pose);
  }
 }
});
test('last user retires shared geometry',()=>{
 const a=OfficeCatalog.build('desk'),b=OfficeCatalog.build('desk');
 const geo=a.children.at(-1).geometry;
 assert.equal(geo,b.children.at(-1).geometry);
 let count=0;geo.addEventListener('dispose',()=>count++);
 release(a);assert.equal(count,0);
 release(b);assert.equal(count,1);
});
test('seated workers face their own controls at the same scale in all rotations',()=>{
 const make=rigFactory({reduceMotion:false}),p=new THREE.Vector3(),forward=new THREE.Vector3();
 for(const m of Object.values(models)){
  const g=OfficeCatalog.build(m.type);
  for(const [i,a] of m.seats.entries()){
   const ch=make({isBoss:m.type==='ceo',variantIndex:i});
   OfficeCatalog.seat(g,ch,i);
   for(let rot=0;rot<4;rot++){
    g.rotation.y=rot*Math.PI/2;g.updateMatrixWorld(true);
    ch.getWorldScale(p);near(p.y,1,m.type);
    const target=g.localToWorld(new THREE.Vector3().copy(a.lookAtTarget));
    target.sub(ch.getWorldPosition(p));target.y=0;
    near(target.normalize().dot(ch.getWorldDirection(forward)),1,m.type);
    const rig=ch.userData.rig;
    for(const arm of [rig.left,rig.right]){
     const wrist=g.worldToLocal(arm.hand.getWorldPosition(p));
     assert.ok(Math.abs(wrist.z-a.hand.z)<.026&&Math.abs(wrist.y-a.hand.y)<.022,m.type+' wrist');
    }
   }
  }
  g.traverse(n=>OfficeCatalog.release(n));
 }
});
test('reduced motion, large dt and actual displacement drive the rig',()=>{
 const settings={reduceMotion:false},ch=rigFactory(settings)({}),data=ch.userData;
 const {pelvis,head,legs}=data.rig;
 data.update(0);data.state='walk';data.update(90);
 assert.ok(data.rising&&pelvis.position.y<OfficeContacts.HIP);
 for(let i=1;i<=30;i++){ch.position.z+=.011;data.update(90+i/60)}
 assert.ok(!data.rising);
 assert.notEqual(legs[0].hip.rotation.x,legs[1].hip.rotation.x);
 settings.reduceMotion=true;data.state='wait';data.update(91);
 const still=head.rotation.y;data.update(100);near(head.rotation.y,still,'reduced motion');
});
test('department positions clear the floor and studio actor faces the lens',()=>{
 for(const [type,m] of Object.entries(models)){
  if(!m.operators)continue;
  const g=OfficeCatalog.build(type);
  g.updateMatrixWorld(true);
  assert.equal(m.operators.length,({agency_project:2,agency_studio:2,agency_contract_hub:3})[type]||1);
  for(const a of m.operators.filter(a=>!a.y)){
   const ray=new THREE.Raycaster(new THREE.Vector3(a.x,.46,a.z),new THREE.Vector3(0,-1,0),0,.46);
   assert.equal(ray.intersectObject(g,true).length,0,type);
  }
  release(g);
 }
 const actor=models.agency_studio.standAnchor;
 assert.ok(actor.z<actor.lookAtTarget.z);
});
