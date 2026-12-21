"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),THREE=require("three"),models=require("../office-investigation-models");
for(const [kind,count,budget] of [["Exterior",1,2100],["Interior",4,3800]])test("Investigation "+kind+" is grounded, finite and budgeted",()=>{
 const root=models["create"+kind](THREE),bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),dims=models[kind.toUpperCase()+"_SIZE"];
 assert.ok(Math.abs(bounds.min.y)<.001);assert.ok(Math.abs(size.x-dims.width)<.001);assert.ok(Math.abs(size.y-dims.height)<.001);assert.ok(Math.abs(size.z-dims.depth)<.001);
 let meshes=0,tris=0;
 root.traverse(o=>{if(!o.isMesh)return;meshes++;const p=o.geometry.getAttribute("position");tris+=p.count/3;assert.equal(o.geometry.getAttribute("normal").count,p.count);assert.equal(o.geometry.getAttribute("color").count,p.count);assert.ok(p.array.every(Number.isFinite));});
 assert.equal(meshes,count);assert.ok(tris<=budget,tris);
 if(kind==="Interior"){
  const actors=root.children.filter(o=>o.userData.role);
  assert.deepEqual(actors.map(o=>o.userData.role),["analyst","search","lead"]);
  assert.equal(new Set(actors.map(o=>o.rotation.y)).size,3);
  for(const o of actors){
   const b=new THREE.Box3().setFromObject(o),anchor=models.ROLES[o.userData.role];
   assert.deepEqual(o.position.toArray(),[anchor.x,anchor.y,anchor.z]);
   assert.ok(Math.abs(b.min.y-anchor.y)<.01);
   assert.ok(o.children[0].geometry.getAttribute("position").count/3<=500);
  }
 }
});
test("Branch plan has separated, non-overlapping tile and grout surfaces",()=>{
 const scene=models.createInterior(THREE);scene.updateMatrixWorld(true);
 const mesh=scene.children[0],down=new THREE.Vector3(0,-1,0);
 const cast=x=>new THREE.Raycaster(new THREE.Vector3(x,4,0.5),down).intersectObject(mesh,false)[0].point.y;
 assert.ok(Math.abs(cast(-.5)-.165)<.001);
 assert.ok(Math.abs(cast(0)-.162)<.001);
});
