const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../telegram-cloud-backup.js"),"utf8");
const key="corporate_skyscraper_v1_tg_12345",metaKey="office_skyscraper_v1_meta",partKey="office_skyscraper_v1_part_0";
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({remote=true,readBlocked=false,malformed=false,localStamp=100}={}){
 const raw=JSON.stringify({lastVisit:200,balance:1}),localRaw=malformed?"{damaged":JSON.stringify({lastVisit:localStamp,balance:9800});
 const local=new Map([[key,localRaw]]),cloudMap=new Map(remote?[[metaKey,JSON.stringify({version:1,count:1,length:raw.length})],[partKey,raw]]:[]);
 const localWrites=[],cloudWrites=[],listeners={},timers=[],warns=[];let reloads=0,resolves=0;
 const cs={getItem:(k,cb)=>cb(null,cloudMap.get(k)||""),getItems:(keys,cb)=>cb(null,Object.fromEntries(keys.map(k=>[k,cloudMap.get(k)||""]))),setItem:(k,v,cb)=>{cloudWrites.push(k);cloudMap.set(k,v);cb(null,true)}};
 const localStorage={getItem(k){if(readBlocked)throw Object.assign(Error("blocked read"),{name:"SecurityError"});return local.get(k)||null},setItem(k,v){localWrites.push(k);local.set(k,v)}};
 const window={Telegram:{WebApp:{initDataUnsafe:{user:{id:12345}},CloudStorage:cs}},__officeCloudRestoreResolve(){resolves++},setInterval(fn){timers.push(fn);return 1},addEventListener(n,f){listeners[n]=f},location:{reload(){reloads++}}};
 const document={visibilityState:"hidden",addEventListener(n,f){listeners[n]=f}};
 vm.runInNewContext(source,{window,document,localStorage,console:{warn(...args){warns.push(args)}},Date,JSON,Promise,Array,Math,String,Number,Error});
 return {local,localRaw,raw,cloudMap,localWrites,cloudWrites,warns,get resolves(){return resolves},get reloads(){return reloads},fire(){for(const f of timers)f();listeners.pagehide();listeners.visibilitychange();}};
}
test("unreadable existing local data is never overwritten by Telegram restore; async periodic backup safely returns",async()=>{for(const remote of [false,true]){const f=fixture({remote,readBlocked:true});await flush();f.fire();await flush();assert.equal(f.reloads,0);assert.equal(f.resolves,1);assert.deepEqual(f.localWrites,[]);assert.deepEqual(f.cloudWrites,[]);assert.equal(f.local.get(key),f.localRaw);assert.ok(f.warns.length<=1);}});
test("corrupt local JSON is not uploaded over a valid Telegram backup nor blindly overwritten",async()=>{const f=fixture({malformed:true});await flush();f.fire();await flush();assert.equal(f.reloads,0);assert.equal(f.resolves,1);assert.equal(f.local.get(key),f.localRaw);assert.deepEqual(f.cloudWrites,[]);assert.equal(f.cloudMap.get(partKey),f.raw);});
test("ordinary readable older local state still restores valid newer Telegram backup",async()=>{const f=fixture();await flush();assert.equal(f.local.get(key),f.raw);assert.equal(f.reloads,1);assert.equal(f.resolves,1);assert.deepEqual(f.localWrites,[key]);});
test("ordinary newer local state stays intact and is backed up as before",async()=>{const f=fixture({localStamp:300});await flush();assert.equal(f.local.get(key),f.localRaw);assert.equal(f.reloads,0);assert.equal(f.resolves,1);const m=JSON.parse(f.cloudMap.get("office_skyscraper_v2_meta"));assert.equal(m.version,2);assert.ok(f.cloudWrites.includes("office_skyscraper_v1_part_"+m.current.bank+"_0"));assert.equal(f.cloudMap.get("office_skyscraper_v1_part_"+m.current.bank+"_0"),f.localRaw);assert.equal(f.cloudMap.get(partKey),f.raw);});
