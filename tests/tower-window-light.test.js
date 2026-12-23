const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('three');
require('../city-light');
const api=globalThis.OfficeCityLight;
test('all panes of each built floor share one warm evening material',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 assert.ok(html.includes('if(!mainStack)OfficeCityLight.towerWindowMaterial(glassMat,floorId,CORPORATE_TOWER_STYLE.glassEmissive)'));
 assert.ok(html.includes('box(level,w.width,w.height,.032,glassMat,w.center,glassY,glassPos);else box(level,.032,w.height,w.width,glassMat,glassPos,glassY,w.center)'));
 for(let floor=1;floor<=5;floor++){
  const m=api.towerWindowMaterial(new THREE.MeshStandardMaterial(),floor,0x25424b);
  assert.ok(m.userData.towerNightWindow.intensity>1);
 }
});
test('existing glass switches emissive color/intensity only on actual evening change',()=>{
 const scene=new THREE.Scene(),city=new THREE.Group(),renderer={toneMappingExposure:1,shadowMap:{type:THREE.PCFShadowMap}};
 const light=api.create(THREE,scene,renderer,true);
 const material=()=>new THREE.MeshStandardMaterial({color:0x67a5ad,transparent:true,opacity:.74,depthWrite:false,emissive:0x25424b,emissiveIntensity:.32});
 const [dark,warm,soft]=[material(),api.towerWindowMaterial(material(),1,0x25424b),api.towerWindowMaterial(material(),3,0x25424b)];
 for(const m of [dark,warm,soft])city.add(new THREE.Mesh(new THREE.BoxGeometry(),m));
 light.apply(city,false);
 for(const m of [dark,warm,soft]){assert.equal(m.emissive.getHex(),0x25424b);assert.equal(m.emissiveIntensity,.32);}
 light.apply(city,true);
 assert.equal(dark.emissive.getHex(),0x25424b);
 assert.equal(warm.emissive.getHex(),0xffc484);
 assert.equal(soft.emissive.getHex(),0xffdda1);
 assert.ok(warm.emissiveIntensity>soft.emissiveIntensity);
 for(const m of [dark,warm,soft]){assert.equal(m.color.getHex(),0x67a5ad);assert.equal(m.opacity,.74);assert.equal(m.depthWrite,false);}
 light.apply(city,false);
 for(const m of [dark,warm,soft]){assert.equal(m.emissive.getHex(),0x25424b);assert.equal(m.emissiveIntensity,.32);}
 assert.equal(city.children.length,3);
 light.dispose();
});
