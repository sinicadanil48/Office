const test=require("node:test"),A=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const h=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const x=h.indexOf(a),y=h.indexOf(b,x);A.ok(x>=0&&y>x);return h.slice(x,y)};
const source=clip("function scheduleGameLoop(){",'window.addEventListener("pageshow"');
function harness({factor=1,cityRate=7}={}){
 let now=0,wall=10_000_000,motion=[],rent=0,saves=0,absences=[],shown=0;
 const ctx={gameFrameId:0,offlineIncomeReady:true,playerLoading:false,window:{__officeCloudRestorePending:false,setTimeout:()=>1},document:{hidden:false,body:{classList:{contains:()=>false}}},
  performance:{now:()=>now},Date:{now:()=>wall},last:0,incomeTimer:0,lastIncomeRecalcAt:0,lastBalanceDisplayAt:0,cachedGameIncome:0,cachedGameGrossIncome:0,cachedGameCityIncome:0,
  state:{balance:0,totalEarned:0,viewing:null},floorPageActive:true,towerOverviewActive:false,threeRenderer:{},flushOfficeOfflineResult(){},spawnVip(){},updateVipHint(){},officeNpcTick(dt){motion.push(dt)},companyFinancialsFor:()=>({netIncomePerSecond:5+cityRate,grossIncomePerSecond:5+cityRate}),companyCityIncomeAt:()=>cityRate,
  creditCityRent(){rent++;},refreshAdUI(){},drawDeal(){},updatePassiveIncomeHUD(){},profitFactor:()=>factor,localSave(){saves++},floorObjectRates:()=>new Map(),currentLayout:()=>[],updateLiveBalanceDisplay(){},cityPropertyPanel:null,draw(){},settleOfficeOfflineIncome(from,to){absences.push([from,to]);return {elapsed:(to-from)/1000};},showOfflineIncomeResult(){shown++},
 };
 vm.runInNewContext(source,ctx);
 return {ctx,motion,absences,get rent(){return rent},get saves(){return saves},get shown(){return shown},step(ms){now+=ms;wall+=ms;ctx.tick(now);},resume(){ctx.document.hidden=false;ctx.last=now;}};
}
test("office foreground income is invariant at 50ms vs 1s visible cadence, NPC step stays clamped",()=>{
 for(const [ms,count] of [[50,1200],[1000,60],[2000,30]]){
  const f=harness();for(let i=0;i<count;i++)f.step(ms);
  A.ok(Math.abs(f.ctx.state.balance-300)<1e-8,ms+"ms balance "+f.ctx.state.balance);
  A.ok(Math.abs(f.ctx.state.totalEarned-300)<1e-8);
  A.ok(f.motion.every(dt=>dt<=.25));A.ok(f.saves>=19);A.equal(f.absences.length,0);
 }
});
test("profit modifier applies coherently to balance and totalEarned, excludes separate city rent",()=>{
 const f=harness({factor:1.5,cityRate:23});for(let i=0;i<60;i++)f.step(1000);
 A.equal(f.ctx.state.balance,450);A.equal(f.ctx.state.totalEarned,450);A.ok(f.rent>0);
});
test("queued hidden callbacks never pay active income; after actual resume elapsed restarts, guest is excluded",()=>{
 const f=harness();f.step(1000);f.ctx.document.hidden=true;f.step(600000);
 A.equal(f.ctx.state.balance,5);A.equal(f.absences.length,0);f.resume();f.step(1000);A.equal(f.ctx.state.balance,10);
 f.ctx.state.viewing={};f.step(1000);A.equal(f.ctx.state.balance,10);
});
test("unusually long visible stall is routed once through existing offline settlement rather than full active credit",()=>{
 const f=harness();f.step(1000);f.step(120000);
 A.equal(f.ctx.state.balance,5);A.equal(f.absences.length,1);A.equal(f.absences[0][1]-f.absences[0][0],120000);A.equal(f.shown,1);A.ok(f.saves>0);
 f.step(1000);A.equal(f.ctx.state.balance,10);A.equal(f.absences.length,1);
});
