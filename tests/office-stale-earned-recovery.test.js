const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const clip=(a,b)=>{const x=html.indexOf(a),y=html.indexOf(b,x);A.ok(x>=0&&y>x);return html.slice(x,y)};
const source=clip('function officeRestoreCloudEarned(','function decodeCloudLayout(');
const c={};vm.runInNewContext(source,c);
test('explicitly rejected stale local receipts cannot inflate known canonical earnings or unlock threshold',()=>{
 A.equal(c.officeRestoreCloudEarned(100035.51,{totalEarned:99641.98,totalEarnedKnown:true},true),99641.98);
 A.equal(c.officeRestoreCloudEarned(700000,{totalEarned:0,totalEarnedKnown:true},true),0);
 A.equal(c.officeRestoreCloudEarned(100,{totalEarned:750,totalEarnedKnown:true},true),750);
});
test('legitimate non-rejected local progression and legacy missing cloud lifetime metric continue existing fallback',()=>{
 A.equal(c.officeRestoreCloudEarned(100035.51,{totalEarned:99641.98,totalEarnedKnown:true},false),100035.51);
 A.equal(c.officeRestoreCloudEarned(12450,{totalEarned:0,totalEarnedKnown:false},true),12450);
 A.equal(c.officeRestoreCloudEarned(1200,{totalEarned:2000,totalEarnedKnown:true},false),2000);
});
test('actual cloud rejection branch preserves recovery copy and calls authority helper; same-basis replay remains independent',()=>{
 const load=clip('async function loadPlayer(){','const officeToasts=[];');
 A.match(load,/if\(local&&localWalletMatches&&[^\n]+restoreLocalPlayerSnapshot\(local\);upload=true;/);
 A.match(load,/const rejectedLocal=!!\(local&&\(pausedLocalIPO\|\|local\.unverifiedSince!=null\|\|!localWalletMatches\|\|verified!==null&&verified!==data\.updated_at&&localStamp>cloudStamp\)\);\s*if\(rejectedLocal\)preserveOfficeRecovery\(local\);/);
 A.match(load,/state\.totalEarned=officeRestoreCloudEarned\(state\.totalEarned,decoded,rejectedLocal\)/);
 A.match(load,/state\.achievementClaims=Array\.isArray\(decoded\.achievementClaims\)\?\[\.\.\.new Set\(decoded\.achievementClaims\)\]/);
 A.match(clip('function decodeCloudLayout(','function cloudLayout('),/totalEarnedKnown:typeof meta\?\.totalEarned==="number"&&Number\.isFinite\(meta\.totalEarned\)&&meta\.totalEarned>=0/);
});
