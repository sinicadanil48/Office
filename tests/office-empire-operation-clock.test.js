const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(require.resolve('../empire/private-task-ui.js'),'utf8'),ctx={};
vm.runInNewContext(src,ctx);
const {createOperationClock,update}=ctx.PrivateTaskUI;
function fixture(path=0,remaining=103.4){
 const types=['desk','security','sysadmin'],floor=1,mission={floor,index:0,goals:types.map(type=>({type,target:120}))};
 const account={assignment:mission,stationWork:Object.fromEntries(types.map(type=>['1:'+type,120-remaining])),rooms:{floorLayouts:{1:types.map(type=>({type})),2:[]}}};
 const authority={revision:1,session:{id:'s',path,floor,lastAt:10000},branches:{accounts:[null,null]}};authority.branches.accounts[path]=account;
 const data=()=>({path,floor:authority.session.floor,mission,goals:mission.goals.map(g=>({type:g.type,left:Math.ceil(Math.max(0,g.target-account.stationWork['1:'+g.type]))})),left:mission.goals.reduce((sum,g)=>sum+Math.ceil(Math.max(0,g.target-account.stationWork['1:'+g.type])),0)});
 return {authority,mission,account,data};
}
for(const path of [0,1])test('operation clock interpolates server rate in tower '+path+' without mutating authority',()=>{
 let time=0;const clock=createOperationClock(()=>time),{authority,data}=fixture(path);
 const before=JSON.stringify(authority);clock.observe(authority);
 assert.equal(clock.project(authority,data()).goals[0].displayLeft,104);
 time=1000;assert.equal(clock.project(authority,data()).goals[0].displayLeft,103);
 time=4000;assert.equal(clock.project(authority,data()).goals[0].displayLeft,101);
 time=15000;const projection=clock.project(authority,data());assert.equal(projection.goals[0].displayLeft,93);assert.equal(projection.left,312);
 time=60000;assert.equal(clock.project(authority,data()).goals[0].displayLeft,93,'stalled network must cap prediction');
 assert.equal(JSON.stringify(authority),before);
});
test('hidden, another floor, a sold station and fresh server snapshots are respected',()=>{
 let time=0;const clock=createOperationClock(()=>time),{authority,account,data}=fixture();clock.observe(authority);time=8000;
 account.rooms.floorLayouts[1].pop();let p=clock.project(authority,data());assert.equal(p.goals[2].displayLeft,104);assert.equal(p.goals[0].displayLeft,98);
 clock.suspend();time=100000;assert.equal(clock.project(authority,data()).goals[0].displayLeft,104);
 authority.revision++;authority.session.lastAt+=15000;account.stationWork['1:desk']+=11.25;
 assert.equal(clock.project(authority,data()).goals[0].displayLeft,93);time+=4000;assert.equal(clock.project(authority,data()).goals[0].displayLeft,90);
 authority.session.floor=2;assert.equal(clock.project(authority,data()).goals[0].displayLeft,93);
});
test('projection never unlocks claim and actual completion updates button',()=>{
 let time=0;const clock=createOperationClock(()=>time),{authority,account,data}=fixture(0,2.1);
 const node=()=>({textContent:'',disabled:false,style:{},setAttribute(){}}),nodes={};
 const query=(s)=>nodes[s]??=(s.startsWith('[data-goal=')?{querySelector:node}:node());
 const pane={dataset:{kind:'operation'},querySelector:query};
 clock.observe(authority);time=10000;let p=clock.project(authority,data());assert.equal(p.displayLeft,3);assert.equal(p.left,9);
 update(pane,p);assert.equal(query('#ptClaim').disabled,true);assert.match(query('#ptOperationStatus').textContent,/3/);
 for(const k of Object.keys(account.stationWork))account.stationWork[k]=120;
 authority.revision++;authority.session.lastAt+=10000;p=clock.project(authority,data());assert.equal(p.displayLeft,0);
 update(pane,p);assert.equal(query('#ptClaim').disabled,false);
 authority.session.floor=2;update(pane,clock.project(authority,data()));assert.equal(query('#ptClaim').disabled,true);
});
test('both clock updates and cleanup use existing timers, network unchanged',()=>{
 const ui=fs.readFileSync(require.resolve('../empire/ui.js'),'utf8');
 assert.match(ui,/bridge\.command\(\{kind:'heartbeat'.*15000\)/);
 assert.match(ui,/walletTimer=setInterval\(.*PrivateTaskUI\.update\(auxiliary,operationData\(\)\).*1000\)/);
 assert.match(ui,/clearInterval\(walletTimer\);document\.removeEventListener\("visibilitychange",pauseOperationClock\)/);
});
