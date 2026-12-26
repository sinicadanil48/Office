const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const {setImmediate:flush}=require("node:timers/promises");
const source=fs.readFileSync(require.resolve("../telegram-cloud-backup.js"),"utf8"),html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const clip=(a,b)=>{const start=html.indexOf(a),end=html.indexOf(b,start);assert.ok(start>=0&&end>start);return html.slice(start,end);};
const key="corporate_skyscraper_v1_tg_123",metaKey="office_skyscraper_v1_meta";
function backupFixture(){
 const raw=JSON.stringify({lastVisit:200,balance:2}),local=new Map([[key,JSON.stringify({lastVisit:100,balance:9})]]);
 let pendingCall,reads=0,writes=0,localWrites=0,reloads=0,settled=0;const listeners={},remoteData=new Map();let startupRead=true;
 const window={__officeCloudRestorePending:true,Telegram:{WebApp:{initDataUnsafe:{user:{id:123}},CloudStorage:{
  getItem(k,cb){reads++;if(startupRead){startupRead=false;pendingCall=cb}else cb(null,remoteData.get(k)||"")},getItems(keys,cb){cb(null,Object.fromEntries(keys.map(k=>[k,remoteData.get(k)||""])))},setItem(k,v,cb){writes++;remoteData.set(k,v);cb(null,true)}
 }}},__officeCloudRestoreResolve(){settled++;window.__officeCloudRestorePending=false;},setInterval(fn){listeners.interval=fn;},addEventListener(k,v){listeners[k]=v},location:{reload(){reloads++}}};
 const doc={currentScript:{hasAttribute:name=>name==="data-office-defer"},visibilityState:"hidden",addEventListener(k,v){listeners[k]=v;}};
 vm.runInNewContext(source,{window,document:doc,localStorage:{getItem:k=>local.get(k)||null,setItem(k,v){localWrites++;local.set(k,v)}},console,Date,JSON,Promise,Array,Math,String,Number,Error});
 return {window,local,raw,finish(remote=true,err=null){if(remote){remoteData.set(metaKey,JSON.stringify({version:1,count:1,length:raw.length}));remoteData.set("office_skyscraper_v1_part_0",raw)}pendingCall(err,remoteData.get("office_skyscraper_v2_meta")||"");},get reads(){return reads},get writes(){return writes},get localWrites(){return localWrites},get reloads(){return reloads},get settled(){return settled},fire(){listeners.interval();listeners.pagehide();listeners.visibilitychange();}};
}
test("early-loaded backup script waits for successful renderer gate before native access",async()=>{
 const f=backupFixture();assert.equal(f.reads,0);f.window.OfficeTelegramBackupStart();f.window.OfficeTelegramBackupStart();assert.equal(f.reads,1);f.finish();await flush();
 assert.equal(f.local.get(key),f.raw);assert.equal(f.localWrites,1);assert.equal(f.reloads,1);assert.equal(f.settled,1);
});
test("late native backup cannot overwrite a verified newer local session or erase the retained backup",async()=>{
 const f=backupFixture();f.window.OfficeTelegramBackupStart();
 f.window.__officeCloudRestorePending=false;f.window.__officePlayerReady=true;f.local.set(key,JSON.stringify({lastVisit:300,balance:9000}));
 f.finish();await flush();f.window.OfficeTelegramBackupSave();f.fire();await flush();
 assert.equal(f.localWrites,0);assert.equal(f.reloads,0);assert.equal(f.writes,0);assert.equal(JSON.parse(f.local.get(key)).balance,9000);
});
test("backup writes wait until the game is settled, and read errors retain unknown remote content",async()=>{
 const f=backupFixture();f.window.OfficeTelegramBackupStart();f.finish(false);await flush();
 f.fire();await flush();assert.equal(f.writes,0);f.window.__officePlayerReady=true;f.window.OfficeTelegramBackupSave();await flush();assert.ok(f.writes>0);
 const uncertain=backupFixture();uncertain.window.OfficeTelegramBackupStart();uncertain.finish(false,Error("native read unavailable"));await flush();
 uncertain.window.__officePlayerReady=true;uncertain.window.OfficeTelegramBackupSave();uncertain.fire();await flush();assert.equal(uncertain.writes,0);
});
test("nearest placement is exactly the old stable nearest valid candidate, with minimal validity checks",()=>{
 const finder=vm.runInNewContext(clip("const officeBuildCellOrder=","function beginBuildPreview")+";officeNearestBuildCell",{});
 for(const size of [5,7,9,13]){
  const center=size/2,all=[];for(let y=0;y<size;y+=.5)for(let x=0;x<size;x+=.5)all.push({x,y,d:(x-center)**2+(y-center)**2});
  const valid=(x,y)=>(x*2+y*2)%7===0&&x!==center;
  const expected=all.filter(o=>valid(o.x,o.y)).sort((a,b)=>a.d-b.d)[0];let checks=0;
  const found=finder(size,null,(x,y)=>{checks++;return valid(x,y)});
  assert.equal(found.x,expected.x);assert.equal(found.y,expected.y);assert.ok(checks<all.length);
  checks=0;const forced=finder(size,{x:0,y:0},(x,y)=>{checks++;return valid(x,y)});assert.equal(forced.x,0);assert.equal(forced.y,0);assert.equal(checks,1);
  const none=finder(size,null,()=>false);assert.equal(none.x,Math.floor(center));assert.equal(none.y,Math.floor(center));
 }
});
test("core buy/move/sell invokes the existing local-save debounce once and revalidates the preview on confirm",()=>{
 const buy=clip("function confirmBuildPreview()","function selectBuild");const sale=clip("function sellOfficeObject(o)","function showPaintingActions");
 assert.match(buy,/updateBuildPreviewVisual\(true\)/);assert.equal((buy.match(/save\(\);updateUI\(\)/g)||[]).length,3);assert.doesNotMatch(buy,/syncPlayer/);
 assert.match(sale,/save\(\);updateUI\(\)/);assert.doesNotMatch(sale,/syncPlayer/);
 assert.match(html,/function save\(\).*localSave\(\);scheduleOfficeSync\(\)/);
 assert.match(html,/function scheduleOfficeSync\(\)\{clearTimeout\(saveTimer\);saveTimer=setTimeout\(\(\)=>\{saveTimer=null;void syncPlayer\(false\);\},400\)/);
 // Server-confirmed real estate remains behind the existing authorization/epoch queue.
 assert.match(html,/propertyNeedsWalletFlush\(atlasBasis\?\.epoch,officeSaveEpoch,atlasBasis\?\.balance,state.balance,hint\)\)await saveOfficeCloudSnapshot/);
});
