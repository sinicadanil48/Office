const test=require('node:test'),assert=require('node:assert/strict');
test('cold re-entry into either owned tower settles exactly the same capped passive income as separate settlement and never adds inactive work',async()=>{
 const {summarize,transition,emptyBranches}=await import('../supabase/functions/office-empire/rules.mjs');
 let seq=0;const branches=emptyBranches();branches.unlocked=[2,0,1];
 for(const p of [0,1]){const a=branches.accounts[p];a.trust=23;a.trustEarned=31;a.workEarned=15;a.work=625;a.rooms={gridSize:7,activeFloorId:1,buildingFloors:Array.from({length:5},(_,i)=>({id:i+1,built:true,gridSize:7})),floorLayouts:{}};for(let f=1;f<=5;f++)a.rooms.floorLayouts[f]=[{type:'desk',id:('local-'+p+'-'+f),x:1,y:1,rot:0,level:1,floor:f,privatePaidCost:1}];}
 const now=1800000000000;
 const raw=(cap,path,floor)=>({branches:structuredClone(branches),balance:10000000000,epoch:1,revision:0,serverNow:now,offlineCap:cap,passiveAt:now,carry:.37,session:{id:'old',path,floor,lastAt:now},main:{prestige:2500,layout:[{type:'__meta',buildingFloors:[1,2,3,4,5].map(id=>({id,built:true})),floorLayouts:{5:[]},totalEarned:5000}]}});
 const cmd=(r,operation,at)=>{r.serverNow=at;const n=transition(r,{requestId:'new-'+(++seq),operation});Object.assign(r,n,{balance:r.balance+n.delta,epoch:r.epoch+1,revision:r.revision+1});return n};
 for(const cap of [14400,28800])for(const path of [0,1])for(const f of [1,3,5])for(const seconds of [120,3600,14400,28800,86400]){
  const r=raw(cap,path,f),s=structuredClone(r),rate=summarize(r).netRate,earned=Math.floor(rate*Math.min(cap,seconds)+r.carry),before=r.branches.accounts.map(a=>[a.trust,a.work,a.workEarned,a.trustEarned]);assert.ok(rate>0);
  const a=cmd(r,{kind:'enter',path,floor:f},now+seconds*1000),settle=cmd(s,{kind:'settle'},now+seconds*1000),enter=cmd(s,{kind:'enter',path,floor:f},now+seconds*1000);
  assert.equal(a.earned,earned);assert.equal(settle.earned,earned);assert.equal(enter.earned,0);assert.equal(r.balance,s.balance);assert.equal(r.session.path,path);assert.equal(r.session.floor,f);assert.deepEqual(r.branches.accounts.map(a=>[a.trust,a.work,a.workEarned,a.trustEarned]),before);
  assert.equal(cmd(r,{kind:'settle'},now+seconds*1000).earned,0);
 }
});
test('all three property deeds earn the same capped offline income independent of the last room and cannot pay the same interval twice',()=>{
 const city=require('../city-properties.js'),rate=city.CATALOG.reduce((n,x)=>n+x.incomePerSecond,0),now=1800000000000;
 const owned={owned:city.CATALOG.map(x=>({id:x.id,purchasedAt:now-86400000*2}))};
 for(const last of ['penthouse','cia','hacker','cafe','hotel','casino','city'])for(const vip of [false,true])for(const seconds of [120,3600,14400,28800,86400]){
  // Navigation preference is deliberately not an input to earning.
  const data=city.settleRent(owned,now-seconds*1000,now,vip),expected=rate*Math.min(seconds,(vip?8:4)*3600);
  assert.ok(Math.abs(data.reward-expected)<1e-8,last);assert.equal(data.cursor,now);assert.equal(city.settleRent(owned,data.cursor,now,vip).reward,0);
 }
});
