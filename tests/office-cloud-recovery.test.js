const test=require("node:test"),A=require("node:assert/strict"),fs=require("fs"),vm=require("vm");
const h=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const x=h.indexOf(a),y=h.indexOf(b,x);A.ok(x>=0&&y>x);return h.slice(x,y)};
const source=clip("function officeRestoreCloudEarned(","function decodeCloudLayout(")+clip("function officeEpoch(input)","function applyOfficeInvestigationCloud")+clip("function stopUnsafeOfficeWallet(","function save(){")+clip("async function loadPlayer(){","const officeToasts=[];");
function fixture({localEpoch=17,verifiedStamp=200000,localStamp=210000,remoteEpoch=17,remoteStamp=200000,atlas=true,remoteMissing=false,recoveryFailure=false}={}){
 let calls=0,written,uploaded=[],failure=recoveryFailure;
 const local={saveEpoch:localEpoch,lastVisit:localStamp,verifiedCloudEpoch:localEpoch,verifiedCloudStamp:verifiedStamp==null?null:typeof verifiedStamp==="string"?verifiedStamp:new Date(verifiedStamp).toISOString(),balance:12600,layout:[{type:"desk",id:"verified"},{type:"desk",id:"offline purchase"}]};
 const ctx={
  window:{__officeCloudRestoreReady:Promise.resolve()},tg:{initData:"fixture"},state:{balance:0,layout:[]},buildingFloors:[],threeSceneSignature:"",playerLoading:true,unverifiedSince:null,cloudReady:false,cloudError:"",officeWalletNeedsReload:false,officeWalletFenceReason:"",cloudSaveQueue:Promise.resolve(),saveTimer:null,setTimeout,clearTimeout,officeSaveEpoch:null,officeVerifiedCloudSnapshot:null,
  officeLocalReadFailed:false,officeGuestIdentityUnavailable:false,atlasProtocol:false,atlasAccess:false,atlasOffer:false,atlasPassiveEnabled:false,atlasState:null,atlasBasis:null,
  readLocalSnapshot:()=>structuredClone(local),snapshotStamp:s=>s.lastVisit,
  officeCloudRequest:async(action,payload)=>{
   if(action==="load"){if(++calls===1)throw Error("synthetic 503");return {player:remoteMissing?null:{updated_at:typeof remoteStamp==="string"?remoteStamp:new Date(remoteStamp).toISOString(),layout:[]},investigation:{saveEpoch:remoteEpoch,state:{},revision:0},atlas:{enabled:atlas,access:atlas,saveEpoch:remoteEpoch,mainBalance:10000,purchasedAt:123}};}
   if(action==="save"){uploaded.push(payload);if(failure)throw Error("synthetic save transport failure");return {saveEpoch:remoteEpoch+(atlas?1:0),player:{updated_at:new Date(230000).toISOString(),balance:12600}};}
   throw Error(action);
  },
  cloudPayload:()=>({balance:ctx.state.balance,layout:ctx.state.layout}),
  restoreLocalPlayerSnapshot:s=>{ctx.state.balance=s.balance;ctx.state.layout=s.layout;},applyEndgameTowerSkin(){},localSave(){written={epoch:ctx.officeSaveEpoch,marker:ctx.unverifiedSince,verified:ctx.officeVerifiedCloudSnapshot};},updateUI(){},developmentRenderMap(){},resize(){},toast(){},console:{warn(){}},
  rememberAtlasBasis(epoch,value){ctx.atlasBasis=epoch==null?null:{epoch,balance:value};},atlasSyncDeed(){},applyOfficeInvestigationCloud(){},
 };
 vm.runInNewContext(source,ctx);
 return {ctx,local,get written(){return written},uploaded,allowRetry(){failure=false;}};
}
test("failed initial cloud read retains known wallet epoch and re-verifies exact Atlas account before upload",async()=>{
 const f=fixture();await f.ctx.loadPlayer();A.equal(f.written.epoch,17);A.equal(f.written.marker,210000);A.deepEqual(f.ctx.state.layout,f.local.layout);
 A.equal(await f.ctx.syncPlayer(false),true);A.equal(f.uploaded.length,1);A.equal(f.uploaded[0].saveEpoch,17);A.equal(f.uploaded[0].atlasProtocol,"atlas-v1");A.equal(f.uploaded[0].player.balance,12600);A.deepEqual(f.uploaded[0].player.layout,f.local.layout);A.equal(f.written.epoch,18);A.equal(f.written.marker,null);A.equal(f.written.verified.stamp,new Date(230000).toISOString());
});
test("newer remote generation, changed verified timestamp and deleted known company never upload recovered local data",async()=>{
 for(const opts of [{remoteEpoch:18},{remoteStamp:205000},{verifiedStamp:"1970-01-01T00:03:20.000001Z",remoteStamp:"1970-01-01T00:03:20.000999Z"},{remoteMissing:true,atlas:false,remoteEpoch:0,localEpoch:0,verifiedStamp:200000}]){
  const f=fixture(opts);await f.ctx.loadPlayer();A.equal(await f.ctx.syncPlayer(false),false);A.equal(f.uploaded.length,0);A.equal(f.ctx.officeWalletNeedsReload,true);A.ok(f.written.marker!==null);A.equal(f.ctx.state.balance,12600);
 }
});
test("legacy null generation upgrades only matching non-Atlas or genuinely new account",async()=>{
 const good=fixture({localEpoch:null,verifiedStamp:null,remoteEpoch:0,atlas:false});await good.ctx.loadPlayer();A.equal(await good.ctx.syncPlayer(false),true);A.equal(good.uploaded[0].saveEpoch,0);A.equal(good.uploaded[0].atlasProtocol,undefined);
 const notNew=fixture({localEpoch:null,verifiedStamp:null,remoteEpoch:0,atlas:false,remoteMissing:true});await notNew.ctx.loadPlayer();A.equal(await notNew.ctx.syncPlayer(false),false);A.equal(notNew.uploaded.length,0);
 const fresh=fixture({localEpoch:null,verifiedStamp:null,localStamp:0,remoteEpoch:0,atlas:false,remoteMissing:true});await fresh.ctx.loadPlayer();A.equal(await fresh.ctx.syncPlayer(false),true);A.equal(fresh.uploaded[0].saveEpoch,0);
 const enrolled=fixture({localEpoch:null,verifiedStamp:null,remoteEpoch:0,atlas:true});await enrolled.ctx.loadPlayer();A.equal(await enrolled.ctx.syncPlayer(false),false);A.equal(enrolled.uploaded.length,0);
});
test("failed recovery write retains original unverified marker; retry re-reads authoritative generation",async()=>{
 const f=fixture({recoveryFailure:true});await f.ctx.loadPlayer();A.equal(await f.ctx.syncPlayer(false),false);A.equal(f.ctx.unverifiedSince,210000);A.equal(f.uploaded.length,1);f.allowRetry();A.equal(await f.ctx.syncPlayer(false),true);A.equal(f.uploaded.length,2);A.equal(f.written.marker,null);
});
test("normal reload recognises same verified generation and timestamp even when original unverified marker equals remote timestamp",()=>{
 A.match(h,/verified===data\.updated_at&&\(pending\|\|localStamp>cloudStamp\)/);
 A.match(h,/pending\?localStamp>=cloudStamp/);
 A.match(h,/preserveOfficeRecovery\(local\);restoreOfflineWalletBasis\(local\);unverifiedSince=localStamp/);
});

test("successful initial load reporting no company cannot resurrect a known local snapshot already seeded into game state",async()=>{
 const f=fixture({localEpoch:0,verifiedStamp:200000,remoteEpoch:0,remoteMissing:true,atlas:false});
 // Actual initialization spreads the saved fields into state before network load.
 A.match(h,/state=\{\.\.\.state,\.\.\.saved,viewing:null,selected:null,sellMode:false\}/);
 Object.assign(f.ctx.state,structuredClone(f.local));
 const original=structuredClone(f.ctx.state),recovery=new Map();let calls=0;
 f.ctx.KEY="synthetic-local";f.ctx.localStorage={setItem:(k,v)=>recovery.set(k,v)};
 f.ctx.officeCloudRequest=async(action)=>{calls++;A.equal(action,"load");return {player:null,investigation:{saveEpoch:0,state:{},revision:0},atlas:{enabled:false}}};
 await A.rejects(f.ctx.loadPlayer(),e=>e.code==="remote-missing-recovery");
 A.equal(f.ctx.officeWalletNeedsReload,true);A.equal(f.ctx.playerLoading,true);
 A.deepEqual(f.ctx.state,original);A.equal(f.written,undefined);A.equal(f.uploaded.length,0);
 A.deepEqual(JSON.parse(recovery.get("synthetic-local_offline_recovery")),f.local);
 A.equal(await f.ctx.syncPlayer(false),false);A.equal(calls,1);A.equal(f.written,undefined);
 A.match(h,/error\?\.code==="remote-missing-recovery"\?"В облаке нет сохранения/);
});
