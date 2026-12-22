const assert=require("node:assert/strict"),{test}=require("node:test"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const start=source.indexOf("async function atlasPerform("),end=source.indexOf("const officeAtlas=(()=>{",start);
assert(start>=0&&end>start);
function host({lose=false,unsolicited=false,wrongDelta=false,nonPassiveReplay=false,queuedFailure=false,stale=false}={}){
 let serverEpoch=5,serverBalance=1000000,serverRevision=3,credits=0,commands=0,saved=0,id=0;const receipts=new Map(),requests=[];
 let unblock;const prior=queuedFailure?new Promise(r=>unblock=r):Promise.resolve();
 let ctx={crypto:{randomUUID:()=>String(++id)},officeWalletNeedsReload:false,cloudReady:true,cloudError:"",officeSaveEpoch:serverEpoch,
 atlasState:{revision:serverRevision,hall:{layout:[{id:7,type:"seat",x:7,y:6}]}},atlasBasis:{epoch:serverEpoch,balance:serverBalance},
 state:{balance:serverBalance,totalEarned:0},atlasBusy:false,cityPropertyPanel:null,cloudSaveQueue:prior,saveTimer:0,clearTimeout(){},
 atlasPassiveEnabled:true,atlasAccountReady(requireCloud=true){return !ctx.officeWalletNeedsReload&&(!requireCloud||ctx.cloudReady);},
 atlasOwns:()=>true,atlasActionAllowed(){return ctx.atlasAccountReady();},
 officeEpoch:n=>n,stopUnsafeOfficeWallet(){ctx.officeWalletNeedsReload=true;ctx.cloudReady=false;},
 async saveOfficeCloudSnapshot(){saved++;assert.equal(ctx.officeSaveEpoch,serverEpoch);serverBalance=ctx.state.balance;ctx.officeSaveEpoch=++serverEpoch;ctx.atlasBasis={epoch:serverEpoch,balance:serverBalance};},
 rememberAtlasBasis(epoch,balance){ctx.atlasBasis={epoch,balance};},atlasSyncDeed(){},localSave(){},updateUI(){},updateTowerOverviewUI(){},armAtlasIncome(){},console:{warn(){}},
 async officeCloudRequest(endpoint,request){
  requests.push(request);
  if(stale)return {ok:false,reason:"stale-wallet"};
  const prior=receipts.get(request.requestId);
  if(prior)return {...prior,replayed:true};
  assert.equal(request.saveEpoch,serverEpoch);assert.equal(request.revision,serverRevision);
  const passive=endpoint==="atlas-passive-tick",delta=passive?137500:request.operation.kind==="sell"?125000:0;
  if(passive){credits++;assert.equal(request.rateVersion,2);}else{commands++;serverRevision++;}
  serverBalance+=delta;serverEpoch++;
  const reply={ok:true,delta:wrongDelta?137501:delta,saveEpoch:serverEpoch,revision:serverRevision,mainBalance:serverBalance,replayed:passive?unsolicited:nonPassiveReplay};
  if(passive)reply.passiveRate=5500;else reply.hall={layout:request.operation.kind==="sell"?[]:[{id:7,type:"seat",x:7,y:5}]};
  receipts.set(request.requestId,reply);
  if(passive&&lose)throw Error("response lost after commit");
  return reply;
 }
 };
 vm.createContext(ctx);vm.runInContext(source.slice(start,end)+";globalThis.perform=atlasPerform;",ctx);
 return {ctx,requests,stats:()=>({credits,commands,saved,serverEpoch}),release(){ctx.cloudReady=false;unblock?.();}};
}
test("a lost positive passive receipt is retried once with the same id and settles once; move and sell still work",async()=>{
 const h=host({lose:true}),{ctx}=h;let active=true;
 const tick=ctx.perform({kind:"passive-tick",frameId:"frame",active:()=>active},3);
 await Promise.resolve();active=false;
 assert.equal((await tick).ok,true);assert.equal(h.stats().credits,1);assert.equal(ctx.state.balance,1137500);assert.equal(ctx.state.totalEarned,137500);
 assert.equal(h.requests.length,2);assert.equal(h.requests[0].requestId,h.requests[1].requestId);
 assert.equal((await ctx.perform({kind:"move",id:7,x:7,y:5,turn:0},2)).reason,"stale-hall");
 assert.equal((await ctx.perform({kind:"move",id:7,x:7,y:5,turn:0},3)).ok,true);
 assert.equal((await ctx.perform({kind:"sell",id:7},4)).ok,true);
 assert.equal(ctx.state.balance,1262500);assert.equal(ctx.atlasState.hall.layout.length,0);assert.equal(h.stats().commands,2);assert(!ctx.officeWalletNeedsReload);
});
test("unsolicited passive receipt, excess delta, nonpassive replay and stale wallet are fenced",async()=>{
 for(const args of [{unsolicited:true},{wrongDelta:true}]){
  const {ctx}=host(args);assert.equal((await ctx.perform({kind:"passive-tick",frameId:"f",active:()=>true},3)).reason,"reload");assert(ctx.officeWalletNeedsReload);
 }
 for(const args of [{nonPassiveReplay:true},{stale:true}]){
  const {ctx}=host(args);assert.equal((await ctx.perform({kind:"sell",id:7},3)).reason,"reload");assert(ctx.officeWalletNeedsReload);
 }
});
test("a known earlier autosave failure during the command queue is recovered before move",async()=>{
 const h=host({queuedFailure:true}),{ctx}=h;
 const pending=ctx.perform({kind:"move",id:7,x:7,y:5,turn:0},3);h.release();
 assert.equal((await pending).ok,true);assert.equal(h.stats().saved,1);assert.equal(h.stats().commands,1);assert(ctx.cloudReady);assert(!ctx.officeWalletNeedsReload);
});
