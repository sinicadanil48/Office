const assert = require("node:assert/strict");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../index.html"),"utf8");
const section=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const desk={type:"desk",id:"a"};
const calls=[];
vm.runInNewContext(section("function showPerson(","function officeSheetWorkplaceEntry")+"\nshowPerson({o:state.layout[0],slot:0})",{
 state:{layout:[desk]},showEmployeeSheet:entry=>calls.push(entry.o)
});
assert.deepEqual(calls,[desk]);
assert.match(source,/if\(i>=0\).*showUpgradeCard\(i\)/);
assert.match(section('$("sellObject").onclick','function objectPlacementBounds'),/!officeConfirm\([\s\S]*return;[\s\S]*sellOfficeObject\(o\)/);
assert.match(source,/const officeConfirm=text=>window\.confirm\(window\.OfficeI18n\?\.text\(text\)\?\?text\)/);
assert.match(section("function sellOfficeObject","function showPaintingActions"),/if\(state.viewing\)return;[\s\S]*state.layout.splice/);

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

const test=require("node:test");
test("finished match replaces both cached rows and rejects a late pre-match response",async()=>{
 const pending=[];
 const context={state:{towerBattle:{rating:1000}},normalizeTowerBattleState:b=>b,save:noop,
  towerBattleLiveClient:{leaderboard:()=>new Promise(resolve=>pending.push(resolve))},tgUser:{},tg:{initData:"test"},
  leagueGeneration:0,towerBattleLiveProfile:null,renderTop:noop};
 vm.runInNewContext(section("function applyLiveResult(", '$("leaderboard").addEventListener'),context);
 const old=context.refreshLiveLeague();
 context.applyLiveResult({you:"one",playerOne:{rating:1000},myRatingDelta:-16,profile:{rating:984}});
 const rows=[{player_id:"friend",rating:1016},{player_id:"me",rating:984}];
 pending[1]({players:rows});pending[0]({players:[]});await old;
 assert.equal(context.state.towerBattle.rating,984);
 assert.deepEqual(context.towerBattleLiveLeaderboard,rows);
});

test("settings only removes the two shortcut cards, not development and saving",()=>{
 const settings=section('id="page-settings"','</section>\n<section');
 for(const id of ["officeLanguage","settingMotion","settingHaptics","settingSoundFx","settingsRestartGame"])assert.ok(settings.includes('id="'+id+'"'),id);
 for(const id of ["settingsMapCenter","settingsCloudStatus","settingsSyncNow"])assert.ok(!source.includes(id),id);
 assert.match(source,/<button[^>]+data-page="development"/);
 assert.match(source,/async function syncPlayer\(/);
 assert.match(source,/function localSave\(/);
});
