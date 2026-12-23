const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('three');
require('../city-light');
const api=globalThis.OfficeCityLight;
test('tower lighting is stable, mixed, and responds to office occupancy',()=>{
 for(let floor=1;floor<=5;floor++)for(const axis of ['x','z'])for(const side of [-1,1])for(let n=3;n<=8;n++){
  const occupied=api.towerWindowTones(floor,axis,side,n,true),empty=api.towerWindowTones(floor,axis,side,n,false);
  assert.deepEqual(occupied,api.towerWindowTones(floor,axis,side,n,true));
  assert.ok(occupied.includes(0));
  assert.ok(occupied.filter(Boolean).length>empty.filter(Boolean).length);
  assert.ok(occupied.every(x=>[0,1,2].includes(x)));
 }
});
test('existing glass switches emissive color/intensity only on actual evening change',()=>{
 const scene=new THREE.Scene(),city=new THREE.Group(),renderer={toneMappingExposure:1,shadowMap:{type:THREE.PCFShadowMap}};
 const light=api.create(THREE,scene,renderer,true);
 const material=()=>new THREE.MeshStandardMaterial({color:0x67a5ad,transparent:true,opacity:.74,depthWrite:false,emissive:0x25424b,emissiveIntensity:.32});
 const [dark,warm,soft]=[material(),api.towerWindowMaterial(material(),1,0x25424b),api.towerWindowMaterial(material(),2,0x25424b)];
 for(const m of [dark,warm,soft])city.add(new THREE.Mesh(new THREE.BoxGeometry(),m));
 light.apply(city,false);
 for(const m of [dark,warm,soft]){assert.equal(m.emissive.getHex(),0x25424b);assert.equal(m.emissiveIntensity,.32);}
 light.apply(city,true);
 assert.equal(dark.emissive.getHex(),0x25424b);
 assert.equal(warm.emissive.getHex(),0xffb76b);
 assert.equal(soft.emissive.getHex(),0xffdda1);
 assert.ok(warm.emissiveIntensity>soft.emissiveIntensity);
 for(const m of [dark,warm,soft]){assert.equal(m.color.getHex(),0x67a5ad);assert.equal(m.opacity,.74);assert.equal(m.depthWrite,false);}
 light.apply(city,false);
 for(const m of [dark,warm,soft]){assert.equal(m.emissive.getHex(),0x25424b);assert.equal(m.emissiveIntensity,.32);}
 assert.equal(city.children.length,3);
 light.dispose();
});
