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
  AbortController,setTimeout,clearTimeout,console:{warn(){}},OFFICE_CLOUD_ENDPOINT:"local",SUPABASE_KEY:"fixture",
  state:{},cloudPayload:()=>({balance:2500}),localSave:()=>actions.push("local"),
  fetch:async(_,init)=>{actions.push(JSON.parse(init.body).action);return {ok:true,json:async()=>ctx.reply}}
 };
 vm.runInNewContext(section("async function officeCloudRequest","let cloudReady=")+
  "let cloudReady=false,cloudError='';"+section("let cloudSaveQueue=","function save(){"),ctx);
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
 ctx.reply={player:null};
 assert.equal(await ctx.syncPlayer(),true);
 assert.equal(actions.at(-1),"save");
});
test("hung Supabase request is aborted and a later read can proceed",async()=>{
 const {ctx}=cloudHarness();
 ctx.setTimeout=fn=>setTimeout(fn,1);
 ctx.fetch=(_,init)=>new Promise((resolve,reject)=>init.signal.addEventListener("abort",()=>reject(Error("timeout"))));
 await assert.rejects(ctx.officeCloudRequest("load"),/timeout/);
 ctx.fetch=async()=>({ok:true,json:async()=>({player:null})});
 assert.equal((await ctx.officeCloudRequest("load")).player,null);
});
