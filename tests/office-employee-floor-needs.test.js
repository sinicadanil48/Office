'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
test('real floor-retirement loop saves current needs and discards stale same-floor snapshots',()=>{
 const start=html.indexOf('  // Walking actors can be parented directly to the scene. Retire actors from the previous floor before rebuilding.');
 const end=html.indexOf('  const employees=new Map();',start);assert.ok(start>=0&&end>start);
 const retired={employeeSim:{energy:80,hunger:75,thirst:76,needStep:0,needsTimer:10}},kept={employeeSim:{energy:40,needStep:2}};
 const scene={},rig={parent:scene},controller={character:rig,energy:97.67,hunger:69.051,thirst:67.407,mood:100,stress:0,social:2,relations:{peer:-8},socialCooldown:21,conflictCooldown:-32,needStep:1,needsTimer:9};
 const controllers=new Map([[retired,controller],[kept,{character:null}]]),snapshots=new WeakMap([[retired,{energy:80,needStep:0}],[kept,{energy:40,needStep:2}]]);
 let disposed=0,removed=0;scene.remove=a=>{assert.equal(a,rig);removed++};
 vm.runInNewContext(html.slice(start,end),{activeObjects:new Set([kept]),threeOfficeControllers:controllers,employeeRuntimeSnapshots:snapshots,threeScene:scene,disposeThreeTree:a=>{assert.equal(a,rig);disposed++}});
 assert.equal(retired.employeeSim.energy,97.67);assert.equal(retired.employeeSim.hunger,69.051);assert.equal(retired.employeeSim.thirst,67.407);assert.equal(retired.employeeSim.needStep,1);assert.equal(retired.employeeSim.needsTimer,9);assert.equal(retired.employeeSim.relations.peer,-8);
 assert.equal(snapshots.has(retired),false);assert.equal(controllers.has(retired),false);assert.equal(removed,1);assert.equal(disposed,1);
 assert.equal(kept.employeeSim.energy,40);assert.equal(kept.employeeSim.needStep,2);assert.equal(snapshots.has(kept),true);assert.equal(controllers.has(kept),true);
});
