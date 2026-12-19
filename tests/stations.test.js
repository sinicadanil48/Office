const test=require('node:test'),assert=require('node:assert/strict');
const {NavWorld,SmartObjectManager}=require('../office-navigation');
global.window={};
require('../office-models');
const {tasks,designs}=window.OfficeModels;
test('every department has a reachable approach and a clear return route in both grid sizes',()=>{
 assert.deepEqual(Object.keys(tasks).sort(),Object.keys(designs).sort());
 assert.equal(Object.keys(tasks).length,14);
 for(const type of Object.keys(tasks))for(const gridSize of [5,7])for(let rot=0;rot<4;rot++){
  const obj={type,x:2,y:2,rot,id:'station'};
  const nav=new NavWorld({gridSize,floorOffset:0,layout:[obj,{type:'desk',x:2,y:1,id:'block'}]});
  const manager=new SmartObjectManager(nav),start={x:.75,z:.75};
  const approachTiles=manager.getApproachPointsLocal(obj,'social');
  assert.ok(approachTiles.length,type);
  for(const p of approachTiles)assert.ok(nav.isPointWalkableLocal(p.x,p.z),type);
  const target=manager.claimApproachWorld('worker',obj,'social',start,{reachableOnly:true});
  assert.ok(target,type);
  for(const [a,b] of [[start,target],[target,start]]){
   const path=nav.findPathWorld(a,[b]);
   assert.ok(path?.length,type);
   assert.ok(Math.hypot(path.at(-1).x-b.x,path.at(-1).z-b.z)<.26,type);
  }
  manager.releaseActor('worker');
  assert.equal(manager.slots.size,0);
 }
});

test('all catalog stations explain their payout and contribute to deals',()=>{
 const cfg=window.OfficeEconomyConfig=require('../economy-config');
 const models=window.OfficeModels;
 const html=require('node:fs').readFileSync(require.resolve('../index.html'),'utf8');
 const catalog=[...html.matchAll(/data-type="([^"]+)" data-category="(?:itbranch|security|trade|media|agency|invest)"/g)].map(m=>m[1]);
 catalog.push("sysadmin");assert.deepEqual(catalog.sort(),Object.keys(tasks).sort());
 for(const type of catalog){
  assert.ok(models.explain(type).includes('+$'+models.bonus(type)));
  assert.equal(cfg.clicker.quote({},0,[{type}],0,0).departments,1);
 }
});
