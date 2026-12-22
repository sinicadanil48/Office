const A=require('node:assert/strict'),test=require('node:test');
const uuid=n=>'40000000-1111-4111-8111-'+String(n).padStart(12,'0');
test('Atlas passive station income requires paid reachable objects and ignores forged rates',async()=>{
 const {executeAtlasPassive}=await import('../supabase/functions/office-cloud/atlas-command.mjs');
 const {stationIncome,STATION_RATES,STATION_RATE_LIMIT}=await import('../supabase/functions/office-cloud/atlas-rules/passive-income.mjs');
 const {stationIncome:displayRate,STATION_RATES:displayRates,STATION_RATE_LIMIT:displayLimit}=await import('../atlas/passive-income.mjs');
 const {objectPrices}=await import('../atlas/economy.mjs');
 A.deepEqual(STATION_RATES,{slot:145,blackjack:625,roulette:750,poker:1000});
 A.deepEqual(STATION_RATES,displayRates);A.equal(STATION_RATE_LIMIT,5500);A.equal(displayLimit,5500);
 for(const [type,rate] of Object.entries(STATION_RATES)){A.ok(objectPrices[type]/rate>=2400&&objectPrices[type]/rate<2420);}
 const {emptyHall}=await import('../supabase/functions/office-cloud/atlas-rules/rules.mjs');
 const hall=layout=>({...emptyHall(1),layout,serial:layout.length});
 const object=(id,type,x,y,turn=0)=>({id,type,x,y,turn,paid:true,paidCost:1});
 const installed=hall([object(1,'slot',1,2)]);
 A.equal(stationIncome(installed).rate,145);A.equal(displayRate(installed).rate,145);
 A.equal(stationIncome({...installed,testPurchases:true}).rate,0);
 A.equal(stationIncome(hall([{...object(1,'slot',1,2),paidCost:0}])).rate,0);
 A.equal(stationIncome(hall([{...object(1,'slot',1,2),testGranted:true}])).rate,0);
 A.equal(stationIncome(hall([object(1,'slot',1,2),object(2,'seat',5,0),object(3,'seat',6,0)])).rate,0);
 for(const [type,rate] of [['blackjack',625],['roulette',750],['poker',1000]]){
  let working=false,blocked=false;
  for(let x=0;x<10;x++)for(let y=0;y<8;y++)for(let turn=0;turn<4;turn++){
   const h=hall([object(1,type,x,y,turn)]),r=stationIncome(h).rate;
   A.equal(r,displayRate(h).rate);working||=r===rate;blocked||=r===0;
  }A.ok(working);A.ok(blocked);
 }
 const calls=[],repo={status:async()=>({enabled:true,purchasedAt:44,saveEpoch:1,revision:2,hall:installed}),receipt:async()=>null,passive:async(...a)=>{calls.push(a);return {ok:true}}};
 A.equal((await executeAtlasPassive(repo,'synthetic',{requestId:uuid(1),frameId:uuid(2),saveEpoch:1,revision:2,rate:9000,delta:200000,rateVersion:2})).ok,true);
 A.deepEqual(calls,[["synthetic",uuid(1),uuid(2),1,2,145]]);
 for(const body of [{},{rateVersion:77}]){
  A.equal((await executeAtlasPassive(repo,'synthetic',{requestId:uuid(3),frameId:uuid(2),saveEpoch:1,revision:2,...body})).ok,true);
  A.equal(calls.at(-1).at(-1),4);
 }
 A.equal((await executeAtlasPassive(repo,'synthetic',{requestId:uuid(1),frameId:uuid(2),saveEpoch:0,revision:2})).reason,'stale-wallet');
});
test('positive passive credit uses the same transaction-local branch epoch as ordinary Atlas commands',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const read=n=>fs.readFileSync(path.join(__dirname,'../supabase/migrations',n),'utf8');
 const old=read('20261222131923_office_atlas_passive_rate_ceiling.sql');
 const patched=read('20261222151449_office_atlas_passive_snapshot_guard.sql');
 const trigger=read('20261221000857_office_investigation_ledger.sql');
 A.match(trigger,/before update of layout on public.players/);
 A.match(trigger,/current_setting\('office.investigation_save_epoch',true\) is distinct from old.office_wallet_epoch::text/);
 A.doesNotMatch(old,/set_config\('office.investigation_save_epoch'/);
 A.match(patched,/if v_delta>0 then[\s\S]*?set_config\('office.investigation_save_epoch',p.office_wallet_epoch::text,true\);\s*update public.players set balance=balance\+v_delta,layout=public.office_atlas_credit_earned\(layout,v_delta\),\s*office_wallet_epoch=office_wallet_epoch\+1,updated_at=clock_timestamp\(\)\s*where id=p_uid returning \* into p;\s*perform set_config\('office.investigation_save_epoch','',true\);\s*end if;/);
 A.match(patched,/p.office_wallet_epoch is distinct from p_expected_epoch/);
 A.match(patched,/select \* into p from public.players where id=p_uid for update/);
 A.match(patched,/p_rate not between 0 and 5500/);
 A.match(patched,/insert into public.office_atlas_receipts/);
});
