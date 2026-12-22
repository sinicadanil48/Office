const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),crypto=require('crypto');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const fast=vm.runInNewContext(html.match(/function propertyNeedsWalletFlush\([^]*?\n\}/)[0]+';propertyNeedsWalletFlush');
test('safe verified basis skips only a known covered amount; never bypasses stale or local spent wallet',()=>{
 assert.equal(fast(3,3,3000000,3000120,220000),false);assert.equal(fast(3,3,3000000,3000120,0),false);
 for(const a of [[2,3,3000000,3000120,0],[3,3,3000000,2999999,0],[3,3,3000000,3000120,null],[3,3,100000,220000,220000],[3,3,null,100,0],[3,3,3000000,3000120,-1]])assert.equal(fast(...a),true,JSON.stringify(a));
 assert.match(html,/ownerFast=!passive&&typeof ownerAtlasPilot!=="undefined"&&ownerAtlasPilot&&typeof propertyFeatureEnabled!=="undefined"&&propertyFeatureEnabled&&!recoverCloud/);assert.match(html,/id="dealTap"[^>]*><strong>КЛИКАЙ!<\/strong>/);
});
test('status and receipt are requested concurrently before a single atomic commit',async()=>{
 const {executeHospitality}=await import('../supabase/functions/office-hospitality/portfolio-rules/coordinator.mjs');const A=await import('../supabase/functions/office-hospitality/portfolio-rules/authority.mjs');
 const authority=A.freshAuthority(3000000,['hotel']);let started=[];let release;const barrier=new Promise(r=>release=r);let commits=0;
 const repo={status:async()=>{started.push('status');await barrier;return {enabled:true,authority:{...authority,serverNow:1000}}},receipt:async()=>{started.push('receipt');await barrier;return null},commit:async(uid,c)=>{commits++;return {ok:true,delta:c.tombstone.ack.delta}}};
 const q={requestId:crypto.randomUUID(),property:'hotel',frame:crypto.randomUUID(),revision:0,epoch:0,action:{kind:'open'}};
 const pending=executeHospitality(repo,'owner',q);await new Promise(r=>setImmediate(r));assert.deepEqual(started,['status','receipt']);release();assert.equal((await pending).ok,true);assert.equal(commits,1);
});
