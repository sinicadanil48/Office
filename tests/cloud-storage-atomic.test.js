const test=require("node:test"),A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../telegram-cloud-backup.js"),"utf8"),
 key="corporate_skyscraper_v1_tg_12345",legacyMeta="office_skyscraper_v1_meta",meta="office_skyscraper_v2_meta",prefix="office_skyscraper_v1_part_";
const flush=()=>new Promise(r=>setImmediate(r));
const raw=(stamp,balance,size=1250,ch="A")=>JSON.stringify({lastVisit:stamp,balance,layout:ch.repeat(size)});
function seed(old){let chars=Array.from(old),parts=[];for(let i=0;i<chars.length;i+=900)parts.push(chars.slice(i,i+900).join(""));return new Map([[legacyMeta,JSON.stringify({version:1,count:parts.length,length:old.length})],...parts.map((p,i)=>[prefix+i,p])]);}
function boot(store,initial,fault=()=>null){
 let local=initial,reloads=0,writes=0,warn=[];
 const cs={getItem:(k,cb)=>cb(null,store.get(k)||""),getItems:(keys,cb)=>cb(null,Object.fromEntries(keys.map(k=>[k,store.get(k)||""]))),setItem(k,v,cb){
  writes++;A.ok(Buffer.byteLength(v)<=4096);A.ok(store.has(k)||store.size<1024);
  const a=fault(k,v,cb,store);if(a==="hold")return;if(a==="reject")return cb(Error("native failure"));if(a==="false")return cb(null,false);
  store.set(k,a==="corrupt"?v.replace(/A|B|C/,"X"):v);cb(null,true);
 }};
 const window={Telegram:{WebApp:{initDataUnsafe:{user:{id:12345}},CloudStorage:cs}},setInterval(){},addEventListener(){},location:{reload(){reloads++}}};
 vm.runInNewContext(source,{window,document:{addEventListener(){}},localStorage:{getItem:k=>local,setItem(k,v){A.equal(k,key);local=v}},console:{warn(...m){warn.push(m)}}});
 return {save:()=>window.OfficeTelegramBackupSave(),set(v){local=v},get local(){return local},get reloads(){return reloads},get writes(){return writes},warn};
}
const restored=async(store)=>{let b=boot(store,null);await flush();return b};
test("partial legacy upgrade cannot corrupt last valid generation, including equal-length hybrid",async()=>{
 const old=raw(100,5000),fresh=raw(200,95000,1500,"B"),store=seed(old);
 let fail=true;
 const b=boot(store,fresh,k=>fail&&k===prefix+"a_1"?"reject":null);await flush();
 A.equal(JSON.parse(store.get(legacyMeta)).version,1);A.equal(store.has(meta),false);A.equal((await restored(store)).local,old);
 fail=false;await b.save();A.equal(JSON.parse(store.get(meta)).version,2);A.equal((await restored(store)).local,fresh);
});
test("interrupted chunk or manifest update preserves committed v2; retry swaps banks",async()=>{
 const old=raw(100,5000),next=raw(200,6000,1300,"B"),third=raw(300,7000,1400,"C"),store=seed(old);
 let fail="";let b=boot(store,next,k=>k===fail?"false":null);await flush();A.equal(JSON.parse(store.get(meta)).current.bank,"a");
 b.set(third);fail=prefix+"b_1";await b.save();A.equal((await restored(store)).local,next);
 fail=meta;await b.save();A.equal((await restored(store)).local,next);
 fail="";await b.save();A.equal(JSON.parse(store.get(meta)).current.bank,"b");A.equal((await restored(store)).local,third);
});
test("silent corruption before commit is rejected; corruption after commit restores archived prior generation",async()=>{
 const old=raw(100,5000),next=raw(200,6000,1300,"B"),third=raw(300,7000,1400,"C"),store=seed(old);
 let corrupt=false;let b=boot(store,next,k=>corrupt&&k===prefix+"b_1"?"corrupt":null);await flush();b.set(third);corrupt=true;await b.save();
 A.equal((await restored(store)).local,next);corrupt=false;await b.save();A.equal((await restored(store)).local,third);
 const k=prefix+"b_1";store.set(k,store.get(k).replace("C","B"));A.equal((await restored(store)).local,next);
});
test("concurrent saves within one instance await every callback before retry",async()=>{
 const old=raw(100,5000),next=raw(200,6000,1900,"B"),store=seed(old);let held;
 let b=boot(store,next,(k,v,cb)=>{if(k===prefix+"a_1")return "reject";if(k===prefix+"a_2"){held=()=>{store.set(k,v);cb(null,true)};return "hold"}});
 await flush();const writes=b.writes;await b.save();A.equal(b.writes,writes);A.ok(held);held();await flush();A.equal((await restored(store)).local,old);
});
test("maximum-sized generations stay below 1024-key quota and 4096-byte values; no growth across cycles",async()=>{
 const old=raw(100,5000,229000),store=seed(old);let b=boot(store,raw(200,6000,229000,"🦊"));await flush();
 for(let i=0;i<5;i++){b.set(raw(300+i,7000+i,229000,i%2?"B":"🦊"));await b.save();}
 A.ok(store.size<=770,store.size);A.equal(JSON.parse(store.get(meta)).version,2);A.equal((await restored(store)).local,b.local);
 const prev=store.get(meta);b.set(raw(999,9000,231000));await b.save();A.equal(store.get(meta),prev);
});
test("later cloud manifest change fences local write",async()=>{
 let old=raw(100,5),next=raw(200,6),later=raw(300,7),store=seed(old);let a=boot(store,next);await flush();
 let other=boot(store,later);await flush();a.set(raw(250,8));await a.save();A.equal((await restored(store)).local,later);
});
test("two devices writing one inactive bank cannot restore a mixed snapshot",async()=>{
 const old=raw(100,5000),first=raw(200,6000,1300,"B"),second=raw(300,7000,1400,"C"),store=seed(old);
 let held;let a=boot(store,first,(k,v,cb)=>{if(k===prefix+"a_1"){held=()=>{store.set(k,v);cb(null,true)};return "hold"}});await flush();
 let b=boot(store,second);await flush();A.equal((await restored(store)).local,second);
 // The service offers no CAS. This late callback collides with the current
 // bank, but the manifest hash rejects it and the untouched previous wins.
 held();await flush();A.equal((await restored(store)).local,old);A.ok(a.warn.length);
});

test("an already open v1 client cannot replace the committed v2 manifest",async()=>{
 const old=raw(100,50),fresh=raw(200,100),store=seed(old);const b=boot(store,fresh);await flush();
 // Simulate older running webview writing its original indexed chunks and manifest.
 for(const [k,v] of seed(raw(999,999)))store.set(k,v);
 A.equal((await restored(store)).local,fresh);b.set(raw(300,200));await b.save();
 A.equal((await restored(store)).local,b.local);
});

test("confirmed post-reset generation beats newer timestamps from a prior wallet",async()=>{
 const old=JSON.stringify({saveEpoch:6,lastVisit:2000,balance:100000}),fresh=JSON.stringify({saveEpoch:7,lastVisit:1500,balance:2500}),store=seed(old);
 const b=boot(store,fresh);await flush();
 A.equal(b.reloads,0);A.equal((await restored(store)).local,fresh);
 b.set(JSON.stringify({saveEpoch:6,lastVisit:3000,balance:500000}));await b.save();
 A.equal((await restored(store)).local,fresh);
});
