const test=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('three');
require('../office-contacts');
require('../office-models');
require('../office-catalog');
const {OBJECT_ECONOMICS}=require('../economy-config');
const {NavWorld,SmartObjectManager,rotateDir}=require('../office-navigation');

test('each lounge furnishing uses one shared opaque mesh and grants no passive income',()=>{
 for(const type of ['lounge_sofa','lounge_tv','lounge_console','lounge_pod']){
  const first=OfficeCatalog.build(type),second=OfficeCatalog.build(type);
  try{
   assert.equal(first.children.length,1,type);
   assert.equal(first.children[0].material.transparent,false,type);
   assert.equal(first.children[0].geometry,second.children[0].geometry,type);
   assert.equal(OBJECT_ECONOMICS[type].baseIncome,0,type);
  }finally{OfficeCatalog.release(first.children[0]);OfficeCatalog.release(second.children[0]);}
 }
});
test('lounge visitor contacts are on seat surfaces and accessible in all four rotations',()=>{
 for(const [type,count] of [['lounge_sofa',2],['lounge_pod',1]]){
  const m=OfficeContacts.models[type],root=OfficeCatalog.build(type);
  try{
   assert.equal(m.seats.length,0,'visitor seats must not spawn office staff');
   assert.equal(m.loungeSpots.length,count);
   for(const {seat,approach} of m.loungeSpots){
    for(const dx of [-.066,0,.066]){
     const ray=new THREE.Raycaster(new THREE.Vector3(seat.x+dx,seat.y+.467,seat.z),new THREE.Vector3(0,-1,0),0,.468);
     const hit=ray.intersectObject(root,true)[0];
     assert.ok(Math.abs(hit?.point.y-seat.y)<1e-5,type+' pedestrian sits flush to upholstery');
     const corridor=new THREE.Raycaster(new THREE.Vector3(approach.x+dx,.223,approach.z),new THREE.Vector3(0,0,-1),0,approach.z-seat.z);
     assert.equal(corridor.intersectObject(root,true).length,0,type+' clear entry above seat');
    }
   }
   for(let rot=0;rot<4;rot++){
    const obj={id:type,type,x:2,y:2,rot},nav=new NavWorld({layout:[obj],gridSize:7,floorOffset:0}),smart=new SmartObjectManager(nav);
    const {w,h}=OfficeContacts.bounds(obj);
    for(const {approach} of m.loungeSpots){
     const [dx,dz]=rotateDir([approach.x,approach.z],rot);
     assert.ok(nav.isPointWalkableWorld(obj.x+w/2+dx,obj.y+h/2+dz),type+' clear approach '+rot);
    }
    assert.ok(smart.claimApproachWorld('visitor',obj,'relax'),type+' can reserve approach '+rot);
   }
  }finally{OfficeCatalog.release(root.children[0]);}
 }
});

test('changing a TV or a pad dock keeps one draw, preserves picking and isolates other sets',()=>{
 for(const [type,states] of [['lounge_tv',[1]],['lounge_console',[1,2,3]]]){
  const a=OfficeCatalog.build(type),b=OfficeCatalog.build(type);
  const body=a.children[0],base=body.geometry,variants=new Set();
  for(const state of states){
   a.userData.setLoungeState(state);
   assert.equal(a.children.length,1);assert.equal(a.children[0],body);
   assert.equal(b.children[0].geometry,base);assert.notEqual(body.geometry,base);
   variants.add(body.geometry);
   if(type==='lounge_console')assert.ok(body.geometry.attributes.position.count<base.attributes.position.count);
  }
  assert.equal(variants.size,states.length);
  a.userData.setLoungeState(0);assert.equal(body.geometry,base);
  let disposed=0;
  variants.forEach(geo=>geo.addEventListener('dispose',()=>disposed++));
  OfficeCatalog.release(body);assert.equal(disposed,0);
  OfficeCatalog.release(b.children[0]);assert.equal(disposed,states.length);
 }
});
