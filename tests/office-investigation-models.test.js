"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),THREE=require("three"),models=require("../office-investigation-models");
for(const [kind,count,budget] of [["Exterior",1,1600],["Interior",4,2600]])test("Investigation "+kind+" is grounded, finite and budgeted",()=>{
 const root=models["create"+kind](THREE),bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),dims=models[kind.toUpperCase()+"_SIZE"];
 assert.ok(Math.abs(bounds.min.y)<.001);assert.ok(Math.abs(size.x-dims.width)<.001);assert.ok(Math.abs(size.y-dims.height)<.001);assert.ok(Math.abs(size.z-dims.depth)<.001);
 let meshes=0,tris=0;
 root.traverse(o=>{if(!o.isMesh)return;meshes++;const p=o.geometry.getAttribute("position");tris+=p.count/3;assert.equal(o.geometry.getAttribute("normal").count,p.count);assert.equal(o.geometry.getAttribute("color").count,p.count);assert.ok(p.array.every(Number.isFinite));});
 assert.equal(meshes,count);assert.ok(tris<=budget,tris);
 if(kind==="Interior")assert.deepEqual(root.children.filter(o=>o.userData.role).map(o=>o.userData.role),["analyst","search","lead"]);
});
