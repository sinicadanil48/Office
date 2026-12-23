(function(){
"use strict";
if(window.__officeWebGLUnavailable)return;
let started=false;
function start(){
if(started||window.__officeWebGLUnavailable)return;started=true;
const tg=window.Telegram&&window.Telegram.WebApp,user=tg?.initDataUnsafe?.user,cs=tg?.CloudStorage;
if(!user?.id||!cs||typeof cs.getItem!=="function"||typeof cs.getItems!=="function"||typeof cs.setItem!=="function"){window.__officeCloudRestoreResolve?.();return;}
const localKey="corporate_skyscraper_v1_tg_"+String(user.id),metaKey="office_skyscraper_v1_meta",prefix="office_skyscraper_v1_part_",chunkSize=900;
let busy=false,lastSaved=0,warned=false,readFinished=false,lateBackup=false,readUncertain=false;
function call(method,...args){return new Promise((resolve,reject)=>{let settled=false;const done=(err,value)=>{if(settled)return;settled=true;err?reject(err):resolve(value);};try{cs[method](...args,done);}catch(err){done(err);}});}
async function readBackup(){try{const rawMeta=await call("getItem",metaKey);if(!rawMeta)return null;const meta=JSON.parse(rawMeta);if(meta.version!==1||!Number.isInteger(meta.count)||meta.count<1||meta.count>256){readUncertain=true;return null;}const keys=Array.from({length:meta.count},(_,i)=>prefix+i),values=await call("getItems",keys),raw=keys.map(k=>String(values?.[k]||"")).join("");if(!raw||raw.length!==Number(meta.length)){readUncertain=true;return null;}return{raw,snapshot:JSON.parse(raw)};}catch(err){readUncertain=true;if(!warned){console.warn("Telegram CloudStorage read unavailable:",err);warned=true;}return null;}}
async function restoreIfNewer(){const backup=await readBackup();if(!backup)return false;
// The startup barrier may have timed out while the native callback was pending.
// Never restore or replace an existing backup after verified gameplay has started.
if(window.__officeCloudRestorePending===false||window.__officePlayerReady===true){lateBackup=true;return false;}let localRaw="",local=null;try{localRaw=localStorage.getItem(localKey)||"";local=localRaw?JSON.parse(localRaw):null;}catch(e){if(!warned){console.warn("Local save unreadable; Telegram restore skipped:",e);warned=true;}return false;}const remoteStamp=Number(backup.snapshot?.lastVisit)||0,localStamp=Number(local?.lastVisit)||0;if(remoteStamp>localStamp||(!localRaw&&remoteStamp>0)){try{localStorage.setItem(localKey,backup.raw);window.location.reload();return true;}catch(err){console.warn("Telegram CloudStorage restore failed:",err);}}return false;}
async function saveBackup(force){if(!readFinished||lateBackup||readUncertain||window.__officeCloudRestorePending!==undefined&&window.__officePlayerReady!==true||busy||(!force&&Date.now()-lastSaved<15000))return;busy=true;try{const raw=localStorage.getItem(localKey);if(!raw)return;const snapshot=JSON.parse(raw);if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot))return;const chars=Array.from(raw),parts=[];for(let i=0;i<chars.length;i+=chunkSize)parts.push(chars.slice(i,i+chunkSize).join(""));if(!parts.length||parts.length>256)throw new Error("Save is too large for CloudStorage backup.");await Promise.all(parts.map((part,i)=>call("setItem",prefix+i,part)));await call("setItem",metaKey,JSON.stringify({version:1,count:parts.length,length:raw.length,savedAt:Date.now()}));lastSaved=Date.now();}catch(err){if(!warned){console.warn("Telegram CloudStorage save unavailable:",err);warned=true;}}finally{busy=false;}}
restoreIfNewer().then(restored=>{readFinished=true;if(!restored)saveBackup(true);}).catch(err=>{readFinished=true;readUncertain=true;if(!warned){console.warn("Telegram CloudStorage startup error:",err);warned=true;}}).finally(()=>window.__officeCloudRestoreResolve?.());
window.OfficeTelegramBackupSave=()=>saveBackup(true);
window.setInterval(()=>saveBackup(false),15000);window.addEventListener("pagehide",()=>saveBackup(true));document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveBackup(true);});
}
window.OfficeTelegramBackupStart=start;
// Older cached HTML calls this script at the end; new HTML defers the first native read until WebGL is verified.
if(!document.currentScript?.hasAttribute?.("data-office-defer"))start();
})();