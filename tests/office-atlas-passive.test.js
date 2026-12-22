const A=require('node:assert/strict'),test=require('node:test');
const uuid=n=>'40000000-1111-4111-8111-'+String(n).padStart(12,'0');
test('Atlas passive station income requires paid reachable objects and ignores forged rates',async()=>{
 const {executeAtlasPassive}=await import('../supabase/functions/office-cloud/atlas-command.mjs');
 const {stationIncome}=await import('../supabase/functions/office-cloud/atlas-rules/passive-income.mjs');
 const {stationIncome:displayRate}=await import('../atlas/passive-income.mjs');
 const {emptyHall}=await import('../supabase/functions/office-cloud/atlas-rules/rules.mjs');
 const hall=layout=>({...emptyHall(1),layout,serial:layout.length});
 const object=(id,type,x,y,turn=0)=>({id,type,x,y,turn,paid:true,paidCost:1});
 const installed=hall([object(1,'slot',1,2)]);
 A.equal(stationIncome(installed).rate,4);A.equal(displayRate(installed).rate,4);
 A.equal(stationIncome({...installed,testPurchases:true}).rate,0);
 A.equal(stationIncome(hall([{...object(1,'slot',1,2),paidCost:0}])).rate,0);
 A.equal(stationIncome(hall([{...object(1,'slot',1,2),testGranted:true}])).rate,0);
 A.equal(stationIncome(hall([object(1,'slot',1,2),object(2,'seat',5,0),object(3,'seat',6,0)])).rate,0);
 for(const [type,rate] of [['blackjack',9],['roulette',11],['poker',15]]){
  let working=false,blocked=false;
  for(let x=0;x<10;x++)for(let y=0;y<8;y++)for(let turn=0;turn<4;turn++){
   const h=hall([object(1,type,x,y,turn)]),r=stationIncome(h).rate;
   A.equal(r,displayRate(h).rate);working||=r===rate;blocked||=r===0;
  }A.ok(working);A.ok(blocked);
 }
 const calls=[],repo={status:async()=>({enabled:true,purchasedAt:44,saveEpoch:1,revision:2,hall:installed}),receipt:async()=>null,passive:async(...a)=>{calls.push(a);return {ok:true}}};
 A.equal((await executeAtlasPassive(repo,'synthetic',{requestId:uuid(1),frameId:uuid(2),saveEpoch:1,revision:2,rate:9000,delta:200000})).ok,true);
 A.deepEqual(calls,[["synthetic",uuid(1),uuid(2),1,2,4]]);
 A.equal((await executeAtlasPassive(repo,'synthetic',{requestId:uuid(1),frameId:uuid(2),saveEpoch:0,revision:2})).reason,'stale-wallet');
});
