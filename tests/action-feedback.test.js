const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const s=html.indexOf(a),e=html.indexOf(b,s);assert.ok(s>=0&&e>s);return html.slice(s,e)};
test("presentation ghosts never enter the authoritative Atlas or hospitality state",async()=>{
 const {atlasPendingVisuals,hospitalityPendingVisuals,pendingCount}=await import("../property-pending-visuals.mjs");
 const ledger={balance:1000,layout:[{id:7,type:"slot",x:1,y:2,turn:0,paidCost:350000}]};
 const before=JSON.stringify(ledger);
 const entries=[{signature:"a",action:{kind:"move",id:7,type:"slot",x:3,y:4,turn:1}},{signature:"b",action:{kind:"build",type:"seat",x:0,y:0,turn:0}},{signature:"c",confirmed:true,action:{kind:"sell",id:7}}];
 const visuals=atlasPendingVisuals(entries,ledger.layout);
 assert.equal(visuals.length,2);assert.equal(pendingCount(entries),2);assert.equal(visuals[0].x,3);assert.equal(visuals[1].type,"seat");assert.equal(JSON.stringify(ledger),before);
 assert.equal(atlasPendingVisuals([{signature:"sell",action:{kind:"sell",id:7}}],ledger.layout)[0].x,1);
 const hall={rooms:[{t:0,paid:140000},null],equipment:[{t:2,paid:50000},null],lobby:[],decor:[]},beforeHall=JSON.stringify(hall);
 const room=hospitalityPendingVisuals([{signature:"move",action:{kind:"move",from:0,at:1}},{signature:"eq",action:{kind:"sellEquipment",slot:0}}],hall);
 assert.deepEqual(room.map(({kind,group,at,type})=>({kind,group,at,type})),[{kind:"move",group:"room",at:1,type:0},{kind:"sellEquipment",group:"equipment",at:0,type:2}]);
 assert.equal(JSON.stringify(hall),beforeHall);assert.deepEqual(hospitalityPendingVisuals([],hall),[]);
});
test("feedback layer appears at enqueue while the exact server receipt is pending and clears on reject/cancel",async()=>{
 const {actionQueue}=await import("../property-action-queue.mjs"),{atlasPendingVisuals}=await import("../property-pending-visuals.mjs");
 let resolveServer,started=false,visuals=[],ledger={balance:500,layout:[]};
 const q=actionQueue(async()=>{started=true;return await new Promise(resolve=>{resolveServer=resolve})},{change:entries=>{visuals=atlasPendingVisuals(entries,ledger.layout)}});
 const intent={kind:"build",type:"slot",x:1,y:1,turn:0};
 const first=q.submit(intent,["cell:1:1"]);assert.ok(first.accepted);assert.equal(visuals.length,1);assert.equal(ledger.balance,500);assert.equal(ledger.layout.length,0);
 assert.equal(q.submit(intent,["cell:1:1"]).accepted,false);
 await Promise.resolve();assert.equal(started,true);resolveServer({ok:false,reason:"stale-wallet"});await first.promise;await q.idle();assert.deepEqual(visuals,[]);assert.equal(ledger.balance,500);
});
test("Atlas only creates meshes for changed/added placements and disposes removed ones exactly once",async()=>{
 const {reconcileAtlasModels}=await import("../property-pending-visuals.mjs");
 let created=0,removed=0,kept=0;const ops={create:o=>({id:o.id,instance:++created}),remove:()=>removed++,keep:()=>kept++};
 const items=Array.from({length:12},(_,i)=>({id:i+1,type:"slot",x:i,y:2,turn:0}));
 let models=reconcileAtlasModels(new Map(),items,ops);const untouched=models.get(3).model;assert.equal(created,12);
 const next=items.filter(o=>o.id!==2).map(o=>o.id===1?{...o,y:3}:o).concat({id:13,type:"seat",x:2,y:4,turn:0});
 models=reconcileAtlasModels(models,next,ops);assert.equal(created,14);assert.equal(removed,2);assert.equal(kept,10);assert.equal(models.get(3).model,untouched);assert.equal(models.size,12);
});
test("deferred panels paint immediate feedback first and stale callback never overwrites newer view",async()=>{
 const {afterPaint}=await import("../property-pending-visuals.mjs");let n=0,id=0;const queue=new Map();
 const deferred=afterPaint(()=>n++,fn=>{queue.set(++id,fn);return id},i=>queue.delete(i));
 const tick=()=>{const work=[...queue.values()];queue.clear();for(const fn of work)fn()};
 deferred.schedule();assert.equal(n,0);tick();assert.equal(n,0);deferred.schedule();tick();assert.equal(n,0);tick();assert.equal(n,1);
 deferred.schedule();tick();deferred.clear();tick();assert.equal(n,1);
});
test("core local action commits can coalesce a visual rebuild, and a floor change discards stale work",()=>{
 let frames=new Map(),timers=new Map(),id=0,rebuilds=0,navigation=0,animations=0,stops=0,renders=0;
 const object={id:"a"},object2={id:"b"},layout=[object,object2];const win={activeFloorId:1,state:{viewing:null},currentLayout:()=>layout,document:{hidden:false},towerOverviewActive:false,floorPageActive:true,threeSceneSignature:"old",threeFurnitureGroup:{children:[{visible:true,userData:{object}},{visible:true,userData:{object:object2}}]},officeSettings:{reduceMotion:false},matchMedia:()=>({matches:false}),officeEffects:{animate(){animations++}},rebuildThreeScene(){rebuilds++},officeReconcileNavigationOnLayoutChange(){navigation++},stopThreeRenderLoop(){stops++},requestThreeRender(){renders++},requestAnimationFrame:f=>{frames.set(++id,f);return id},cancelAnimationFrame:i=>frames.delete(i),setTimeout:f=>{timers.set(++id,f);return id},clearTimeout:i=>timers.delete(i)};
 const api=vm.runInNewContext(clip("var officeLayoutCommit=","function animateSale")+";({finishPlacement,flushOfficeLayoutCommit})",win);
 const tick=()=>{const work=[...frames.values()];frames.clear();for(const fn of work)fn()};
 api.finishPlacement(object);api.finishPlacement(object2);assert.equal(stops,1);assert.equal(rebuilds,0);tick();assert.equal(rebuilds,0);tick();assert.equal(rebuilds,1);assert.equal(navigation,1);assert.equal(animations,2);assert.equal(renders,1);assert.equal(timers.size,0);
 api.finishPlacement(object);win.activeFloorId=2;tick();tick();assert.equal(rebuilds,1);
 win.activeFloorId=1;api.finishPlacement(object);win.document.hidden=true;tick();tick();assert.equal(rebuilds,1);assert.equal(win.threeSceneSignature,"");
});
