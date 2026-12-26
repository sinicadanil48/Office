(function(){
"use strict";
if(window.__officeWebGLUnavailable)return;
let started=false;
function start(){
if(started||window.__officeWebGLUnavailable)return;started=true;
const tg=window.Telegram&&window.Telegram.WebApp,user=tg?.initDataUnsafe?.user,cs=tg?.CloudStorage;
if(!user?.id||!cs||typeof cs.getItem!=="function"||typeof cs.getItems!=="function"||typeof cs.setItem!=="function"){window.__officeCloudRestoreResolve?.();return;}
const localKey="corporate_skyscraper_v1_tg_"+String(user.id),legacyMetaKey="office_skyscraper_v1_meta",metaKey="office_skyscraper_v2_meta",prefix="office_skyscraper_v1_part_",chunkSize=900;
let busy=false,lastSaved=0,warned=false,readFinished=false,lateBackup=false,readUncertain=false;
function call(method,...args){return new Promise((resolve,reject)=>{let settled=false;const done=(err,value)=>{if(settled)return;settled=true;err?reject(err):resolve(value);};try{cs[method](...args,done);}catch(err){done(err);}});}
// Two disjoint generations retain the last committed snapshot while a new
// one uploads. A manifest is committed only after all chunks read back exactly.
// v1 remains a migration source; a separate manifest survives already-open old clients.
// The two named banks bound growth; the manifest also keeps a prior generation
// as a recovery path if two devices collide on the inactive bank.
// A verified wallet generation takes precedence over the client clock. Legacy snapshots
// without an epoch still use their existing lastVisit order.
function newer(a,b){const x=a?.saveEpoch,y=b?.saveEpoch;if(Number.isSafeInteger(x)&&x>=0&&Number.isSafeInteger(y)&&y>=0&&x!==y)return x>y;return (Number(a?.lastVisit)||0)>(Number(b?.lastVisit)||0);}
function integrity(raw){let a=2166136261,b=3335557771;for(let i=0;i<raw.length;i++){const c=raw.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x85ebca6b);}return (a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0");}
function descriptorOK(d){return d&&["legacy","a","b"].includes(d.bank)&&Number.isInteger(d.count)&&d.count>=1&&d.count<=256&&Number.isInteger(d.length)&&d.length>0&&(d.bank==="legacy"||typeof d.hash==="string"&&/^[0-9a-f]{16}$/.test(d.hash));}
const partKey=(bank,i)=>prefix+(bank==="legacy"?"":bank+"_")+i;
async function readGeneration(d){if(!descriptorOK(d))return null;const keys=Array.from({length:d.count},(_,i)=>partKey(d.bank,i)),values=await call("getItems",keys),raw=keys.map(k=>String(values?.[k]||"")).join("");if(!raw||raw.length!==d.length||d.hash&&integrity(raw)!==d.hash)return null;try{const snapshot=JSON.parse(raw);return snapshot&&typeof snapshot==="object"&&!Array.isArray(snapshot)?{raw,snapshot,descriptor:{...d,hash:integrity(raw)}}:null;}catch(_err){return null;}}
async function readCommitted(){const rawMeta=await call("getItem",metaKey);
 if(!rawMeta){
  const legacyRaw=await call("getItem",legacyMetaKey);if(!legacyRaw)return {backup:null,empty:true,rawMeta:"",legacyRaw:""};
  const meta=JSON.parse(legacyRaw);
  if(meta.version!==1)return {backup:null,empty:false,rawMeta:"",legacyRaw};
  const backup=await readGeneration({bank:"legacy",count:meta.count,length:Number(meta.length)});return {backup,empty:false,rawMeta:"",legacyRaw};
 }
 const meta=JSON.parse(rawMeta);
 if(meta.version!==2||!descriptorOK(meta.current)||meta.current.bank==="legacy")return {backup:null,empty:false,rawMeta};
 const backup=await readGeneration(meta.current)??await readGeneration(meta.previous);return {backup,empty:false,rawMeta};
}
async function readBackup(){try{const r=await readCommitted();if(!r.empty&&!r.backup)readUncertain=true;return r.backup;}catch(err){readUncertain=true;if(!warned){console.warn("Telegram CloudStorage read unavailable:",err);warned=true;}return null;}}
async function restoreIfNewer(){const backup=await readBackup();if(!backup)return false;
// The startup barrier may have timed out while the native callback was pending.
// Never restore or replace an existing backup after verified gameplay has started.
if(window.__officeCloudRestorePending===false||window.__officePlayerReady===true){lateBackup=true;return false;}let localRaw="",local=null;try{localRaw=localStorage.getItem(localKey)||"";local=localRaw?JSON.parse(localRaw):null;}catch(e){if(!warned){console.warn("Local save unreadable; Telegram restore skipped:",e);warned=true;}return false;}if(newer(backup.snapshot,local)){try{localStorage.setItem(localKey,backup.raw);window.location.reload();return true;}catch(err){console.warn("Telegram CloudStorage restore failed:",err);}}return false;}
async function saveBackup(force){if(!readFinished||lateBackup||readUncertain||window.__officeCloudRestorePending!==undefined&&window.__officePlayerReady!==true||busy||(!force&&Date.now()-lastSaved<15000))return;busy=true;try{
 const raw=localStorage.getItem(localKey);if(!raw)return;const snapshot=JSON.parse(raw);if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot))return;
 const committed=await readCommitted();if(!committed.empty&&!committed.backup){readUncertain=true;return;}
 const old=committed.backup;if(old?.raw===raw){lastSaved=Date.now();return;}
 // A different device may have advanced since startup. Do not write an
 // older local save over a newer, still valid cloud save.
 if(old&&newer(old.snapshot,snapshot))return;
 const bank=old?.descriptor.bank==="a"?"b":"a",chars=Array.from(raw),parts=[];for(let i=0;i<chars.length;i+=chunkSize)parts.push(chars.slice(i,i+chunkSize).join(""));if(!parts.length||parts.length>256)throw new Error("Save is too large for CloudStorage backup.");
 const current={bank,count:parts.length,length:raw.length,hash:integrity(raw)};
 const writes=await Promise.allSettled(parts.map(async(part,i)=>{if(await call("setItem",partKey(bank,i),part)===false)throw Error("CloudStorage chunk was not saved");}));if(writes.some(w=>w.status==="rejected"))throw Error("CloudStorage chunk upload incomplete");
 if((await readGeneration(current))?.raw!==raw)throw Error("CloudStorage chunk verification failed");
 if(String(await call("getItem",metaKey)||"")!==committed.rawMeta)throw Error("CloudStorage manifest changed during backup");
 if(committed.legacyRaw!==undefined&&String(await call("getItem",legacyMetaKey)||"")!==committed.legacyRaw)throw Error("Legacy backup changed during migration");
 if(await call("setItem",metaKey,JSON.stringify({version:2,current,previous:old?.descriptor??null,savedAt:Date.now()}))===false)throw Error("CloudStorage manifest was not saved");
 // Already-open legacy clients may still write v1, but cannot overwrite v2.
 // Mark v1 unsupported only after the new generation is durable.
 if(committed.legacyRaw!==undefined)try{await call("setItem",legacyMetaKey,JSON.stringify({version:2}));}catch(_error){}
 lastSaved=Date.now();
 }catch(err){if(!warned){console.warn("Telegram CloudStorage save unavailable:",err);warned=true;}}finally{busy=false;}}
restoreIfNewer().then(restored=>{readFinished=true;if(!restored)saveBackup(true);}).catch(err=>{readFinished=true;readUncertain=true;if(!warned){console.warn("Telegram CloudStorage startup error:",err);warned=true;}}).finally(()=>window.__officeCloudRestoreResolve?.());
window.OfficeTelegramBackupSave=()=>saveBackup(true);
window.setInterval(()=>saveBackup(false),15000);window.addEventListener("pagehide",()=>saveBackup(true));document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveBackup(true);});
}
window.OfficeTelegramBackupStart=start;
// Older cached HTML calls this script at the end; new HTML defers the first native read until WebGL is verified.
if(!document.currentScript?.hasAttribute?.("data-office-defer"))start();
})();