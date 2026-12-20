const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm");
const cfg=require("../economy-config");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const extract=(a,b)=>{const start=html.indexOf(a),end=html.indexOf(b,start);assert.ok(start>=0&&end>start);return html.slice(start,end);};

test("a fresh login buys one starter desk and steady income raises bounded rewards",()=>{
 const reward=(income,floors,streak=1)=>cfg.getDailyReward({income,floors,streak}).reward;
 assert.equal(reward(0,0),cfg.OBJECT_ECONOMICS.desk.baseCost);
 assert.equal(reward(5,0,7),810);
 assert.equal(reward(40,1),3600);
 assert.equal(reward(180,2,7),24000);
 assert.equal(reward(2000,5,7),266000);
 assert.ok(reward(40,1)<cfg.FLOOR_COSTS[2]*.1);
 assert.ok(reward(180,2,7)<cfg.FLOOR_COSTS[3]*.02);
 assert.equal(reward(1e20,0,90),1250);
 assert.equal(reward(1e20,100,90),500000);
 assert.equal(reward(5,0,31),reward(5,0,7));
 assert.equal(reward(NaN,Infinity,-3),550);
});

test("UTC rollover preserves the streak; skips restart it and claiming twice never pays twice",()=>{
 let now=21*86400000-20,objects=[{type:"desk"}],receipts=[],saved=0;
 const ctx={window:{OfficeEconomyConfig:cfg},Date:{now:()=>now},state:{dailyBonus:{lastClaimDay:19,streak:3}},
  TYPES:{desk:{base:5}},companyAllObjects:()=>objects,buildingFloors:[0,1],OfficeBuildingFloors:{towerProgress:()=>({built:1})},
  playerLoading:false,businessMutationBlocked:()=>!!ctx.state.viewing,companyRecordReceipt:x=>receipts.push(x),
  save:()=>saved++,syncPlayer(){},updateUI(){},officeOpenQuickPanel(){},toast(){},money:String,haptic(){}};
 vm.runInNewContext(extract("function officeDailyDay","function officeEmployeeRoster")+extract("function officeClaimDaily","function officeClaimAchievement"),ctx);
 assert.equal(ctx.officeDailyStatus().streak,4);
 ctx.playerLoading=true;ctx.officeClaimDaily();ctx.playerLoading=false;
 ctx.state.viewing=true;ctx.officeClaimDaily();ctx.state.viewing=false;
 assert.equal(receipts.length,0);
 const first=ctx.officeDailyStatus().reward;ctx.officeClaimDaily();ctx.officeClaimDaily();
 assert.deepEqual(receipts,[first]);assert.equal(saved,1);
 objects=Array.from({length:20},()=>({type:"desk"}));
 assert.equal(ctx.officeDailyStatus().reward,first,"today's receipt is not repriced after construction");
 now-=86400000;
 ctx.officeClaimDaily();assert.equal(receipts.length,1,"clock rollback doesn't reissue the reward");
 now=21*86400000;
 assert.equal(ctx.officeDailyStatus().streak,5);assert.equal(ctx.officeDailyStatus().claimed,false);
 ctx.officeClaimDaily();assert.equal(receipts.length,2);
 now+=2*86400000;assert.equal(ctx.officeDailyStatus().streak,1);
});

test("corporate restart and rebirth do not reset eligibility for an already collected login reward",()=>{
 const reset=extract("function resetCorporateProgressState","function endgameResetCompany");
 assert.doesNotMatch(reset,/\bdailyBonus\s*[:=]/);
 assert.match(html,/function cloudLayout\(\)[^\n]*dailyBonus:state\.dailyBonus/);
 assert.match(html,/function localSave\(\)[^\n]*dailyBonus:state\.dailyBonus/);
});
