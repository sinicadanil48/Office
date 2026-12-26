const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const html=require("node:fs").readFileSync(require.resolve("../index.html"),"utf8");
function section(start,end){
 const a=html.indexOf(start),b=html.indexOf(end,a);
 assert.ok(a>=0&&b>a,start);
 return html.slice(a,b);
}
test("damaged legacy records do not poison valid desks, contracts or battle history",()=>{
 const ctx={KEY:"save",localStorage:{getItem:()=>"{broken"}};
 vm.runInNewContext(section("function createTowerBattleState()","let state={balance:2500"),ctx);
 assert.equal(ctx.readLocalSnapshot(),null);
 const desk={type:"desk",id:"42",level:5};
 const contract={reward:550,finishAt:12345};
 const save=ctx.cleanSnapshot({balance:"Infinity",layout:[null,desk,42],floorLayouts:{1:[false,desk]},
  businessBonus:{active:contract,extraActive:{},offers:[null,{id:"ok"}]},
  towerBattle:{rating:1000,history:[null,{rounds:[null,{},false],reward:"Infinity"}]}});
 assert.equal(save.balance,0);
 assert.equal(save.layout.length,1);
 assert.equal(save.floorLayouts[1][0],desk);
 assert.equal(save.businessBonus.active,contract);
 assert.equal(save.businessBonus.extraActive,null);
 assert.equal(save.businessBonus.offers.length,1);
 const battle=ctx.normalizeTowerBattleState(save.towerBattle);
 assert.equal(battle.rating,0);
 assert.equal(battle.history[0].rounds.length,1);
 assert.equal(battle.history[0].reward,0);
 assert.equal(ctx.cleanSnapshot({balance:"428.75"}).balance,428.75);
 assert.equal(ctx.cleanSnapshot({balance:-9}).balance,0);
});

function cloudHarness(){
 const actions=[],ctx={
  window:{__officeCloudRestoreReady:Promise.resolve()},tg:{initData:"test"},
  AbortController,setTimeout,clearTimeout,saveTimer:null,console:{warn(){}},OFFICE_CLOUD_ENDPOINT:"local",SUPABASE_KEY:"fixture",
  state:{},$:()=>null,isDevTelegramUser:false,cloudPayload:()=>({balance:2500}),localSave:()=>actions.push("local"),applyOfficeInvestigationCloud(){},atlasSyncDeed(){},
  fetch:async(_,init)=>{const req=JSON.parse(init.body);actions.push(req.action);return {ok:true,json:async()=>req.action==="save"?{saveEpoch:req.saveEpoch,player:{updated_at:new Date(100).toISOString(),balance:2500}}:ctx.reply}}
 };
 vm.runInNewContext(section("async function officeCloudRequest","let cloudReady=")+
  "let cloudReady=false,cloudError='';"+section("let investigationCloudReady=","function applyOfficeInvestigationCloud")+section("let cloudSaveQueue=","function save(){"),ctx);
 return {actions,ctx};
}
test("startup sync cannot overwrite Supabase before load or after a failed read",async()=>{
 const {ctx,actions}=cloudHarness();
 assert.equal(await ctx.syncPlayer(),false);
 assert.deepEqual(actions,[]);
 vm.runInNewContext("playerLoading=false;unverifiedSince=5",ctx);
 for(const reply of [{},{player:{}},{player:{updated_at:new Date(100).toISOString(),layout:[]}}]){
  ctx.reply=reply;
  assert.equal(await ctx.syncPlayer(),false);
 }
 assert.equal(actions.includes("save"),false);
 assert.equal(ctx.snapshotStamp({lastVisit:200,unverifiedSince:0}),0);
 ctx.reply={player:{updated_at:new Date(100).toISOString(),layout:[]},investigation:{saveEpoch:0},atlas:{enabled:false}};
 assert.equal(await ctx.syncPlayer(),false);assert.equal(actions.includes("save"),false);
 const fresh=cloudHarness();vm.runInNewContext("playerLoading=false;unverifiedSince=0",fresh.ctx);
 fresh.ctx.reply={player:null,investigation:{saveEpoch:0},atlas:{enabled:false}};
 assert.equal(await fresh.ctx.syncPlayer(),true);assert.ok(fresh.actions.includes("save"));
});
test("a refreshed wallet revision cannot authorize a stale local balance write",async()=>{
 const {ctx,actions}=cloudHarness();
 vm.runInNewContext("playerLoading=false;unverifiedSince=5;officeSaveEpoch=0",ctx);
 ctx.reply={player:null,investigation:{saveEpoch:1},atlas:{enabled:false}};
 assert.equal(await ctx.syncPlayer(),false);
 assert.equal(actions.includes("save"),false);
 assert.equal(vm.runInNewContext("officeWalletNeedsReload",ctx),true);
 assert.equal(vm.runInNewContext("officeSaveEpoch",ctx),0);
});
test("hung Supabase request is aborted and a later read can proceed",async()=>{
 const {ctx}=cloudHarness();
 ctx.setTimeout=fn=>setTimeout(fn,1);
 ctx.fetch=(_,init)=>new Promise((resolve,reject)=>init.signal.addEventListener("abort",()=>reject(Error("timeout"))));
 await assert.rejects(ctx.officeCloudRequest("load"),/timeout/);
 ctx.fetch=async()=>({ok:true,json:async()=>({player:null,investigation:{saveEpoch:0},atlas:{enabled:false}})});
 assert.equal((await ctx.officeCloudRequest("load")).player,null);
});
test("visible ranking and player screens poll, hidden tabs do not",()=>{
 let polls=0,active="page-top";
 const ctx={document:{hidden:false},refreshLeaderboard:()=>polls++,
  $:id=>({classList:{contains:()=>id===active}}),setInterval:(fn,delay)=>{if(delay===20000)ctx.poll=fn}};
 const timer=html.split("\n").find(line=>line.includes("refreshLeaderboard();},20000)"));
 vm.runInNewContext(timer,ctx);
 ctx.poll();active="page-office";ctx.poll();
 active="page-floor";ctx.poll();
 ctx.document.hidden=true;active="page-top";ctx.poll();
 assert.equal(polls,2);
});
test("interrupted SDK with no callback cancels once and releases the UI lock",async()=>{
 const actions=[];
 const window={dispatchEvent(){},Adsgram:{init:()=>({show:()=>new Promise(()=>{})})}};
 const fetch=async(_,options)=>{
  const {action}=JSON.parse(options.body);actions.push(action);
  return {ok:true,json:async()=>({status:"ok",remaining:8,id:"view",now:new Date().toISOString()})};
 };
 vm.runInNewContext(require("node:fs").readFileSync("adsService.js","utf8"),{
  window,fetch,AbortController,Event,performance,clearTimeout,
  setTimeout:(fn,delay)=>setTimeout(fn,delay===90000?1:delay)
 });
 const ads=window.OfficeAds;
 await ads.refresh("fixture");
 await assert.rejects(ads.showRewardedAd("vip"),/истекло/);
 assert.equal(ads.busy,false);
 assert.deepEqual(actions,["status","begin","cancel"]);
});
