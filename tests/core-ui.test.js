const assert = require("node:assert/strict");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../index.html"),"utf8");
const section=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const desk={type:"desk",id:"a"};
const calls=[];
vm.runInNewContext(section("function showPerson(","function canEncourage")+"\nshowPerson({o:state.layout[0],slot:0})",{
 state:{layout:[desk]},showUpgradeCard:(index)=>calls.push(index)
});
assert.deepEqual(calls,[0]);
assert.match(source,/if\(i>=0\).*showUpgradeCard\(i\)/);
assert.match(section('$("sellObject").onclick','function objectPlacementBounds'),/!confirm\([\s\S]*return;[\s\S]*state.layout.splice/);

// Exercise the real delegated handler and all payout paths, including a repeated tap.
const orders={},received=[];
let tap;
const noop=()=>{};
const env={businessEnsure:()=>orders,businessMutationBlocked:()=>false,companyRecordReceipt:v=>received.push(v),
 businessRecordClientSuccess:noop,save:noop,syncPlayer:noop,updateUI:noop,businessRender:noop,officeAudio:null,
 spawnFloatingReward:null,money:String,toast:noop,officeTelegramNotify:noop,haptic:noop,officeSettings:{reduceMotion:true},
 $:()=>({addEventListener:(_,fn)=>tap=fn})};
vm.runInNewContext(section("function businessClaim()", "const AGENCY_STAFF_ROLES")+
 section('$("page-tasks").addEventListener','function businessRender()'),env);
for(const [i,key] of ["active","extraActive","extraActive2"].entries()){
 orders[key]={reward:i+5,finishAt:Date.now()+10000,title:key};
 const event={target:{closest:s=>s==="[data-claim-slot]"?{dataset:{claimSlot:key}}:null}};
 tap(event);assert.ok(orders[key]);
 orders[key].finishAt=0;tap(event);tap(event);
}
assert.deepEqual(received,[5,6,7]);assert.equal(orders.completed,3);
