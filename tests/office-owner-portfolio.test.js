const test=require('node:test'),A=require('node:assert/strict');
const root='../supabase/functions/office-hospitality/';
const uid=()=>{let n=0;return ()=>('70000000-0000-4000-8000-'+(++n).toString(16).padStart(12,'0'))};
test('Owner portfolio version gate rejects cached clients and untouched old user data',async()=>{
 const {economyProtocol}=await import(root+'protocol.mjs');
 A.equal(economyProtocol({enabled:false,portfolio_v2_enabled:false},undefined),null);
 A.equal(economyProtocol({enabled:true,portfolio_v2_enabled:false},undefined),'legacy');
 A.equal(economyProtocol({enabled:true,portfolio_v2_enabled:false},'portfolio-v2'),null);
 A.equal(economyProtocol({enabled:true,portfolio_v2_enabled:true},undefined),null);
 A.equal(economyProtocol({enabled:true,portfolio_v2_enabled:true},'portfolio-v2'),null);
 A.equal(economyProtocol({enabled:true,portfolio_v2_enabled:true},'portfolio-v3'),'portfolio');
});
test('Both owned halls advance on one active frame, paid objects are rebalanced, no duplicate ticks or offline earning',async()=>{
 const {freshAuthority,command}=await import(root+'portfolio-rules/authority.mjs'),{portfolioIncomeStatus}=await import(root+'portfolio-rules/income-window.mjs');
 const id=uid();let now=100000,a=freshAuthority(3e6,['cafe','hotel']),property='cafe',frame=id();
 const req=action=>({requestId:id(),property,frame,revision:a.revision,epoch:a.epoch,action});
 function run(action){const q=req(action),r=command(a,q,now);A.ok(r.ok,r.reason);a=r.state;return {r,q}}
 const start=a.balance;run({kind:'open'});for(let i=0;i<3;i++)run({kind:'build',at:i,type:0});A.equal(a.balance,start-40000);
 const oldFrame=frame;property='hotel';frame=id();run({kind:'open'});for(let i=0;i<3;i++)run({kind:'build',at:i,type:0});A.equal(a.balance,start-40000-95000);
 A.equal(command(a,{...req({kind:'tick'}),property:'cafe',frame:oldFrame},now+1000).reason,'stale-frame');
 const prior=a.balance;for(let i=0;i<30;i++){now+=15000;const q=run({kind:'tick'}).q,replay=command(a,q,now);A.ok(replay.replayed);A.equal(replay.result.delta,0);A.equal(a.halls.cafe.time,a.halls.hotel.time)}
 A.ok(a.halls.cafe.served>0&&a.halls.hotel.served>0);A.equal(a.balance,prior+a.halls.cafe.rev+a.halls.hotel.rev-a.halls.cafe.expenses-a.halls.hotel.expenses);
 const time=a.halls.cafe.time;now+=60000;run({kind:'tick'});A.equal(a.halls.cafe.time,time);A.equal(a.halls.hotel.time,time);
 now+=5000;property='cafe';frame=id();run({kind:'open'});A.ok(Math.abs(a.halls.cafe.time-time-5)<.001);A.equal(a.halls.cafe.time,a.halls.hotel.time);run({kind:'close'});
 const p=portfolioIncomeStatus(a);A.ok(p.estimated&&Number.isFinite(p.total));A.equal(p.total,p.cafe.rate+p.hotel.rate);
});
test('Price changes affect future objects and new orders, never historical purchase refunds or locked guest bills',async()=>{
 const E=await import(root+'portfolio-rules/engine.mjs'),OLD=await import(root+'rules/engine.mjs'),C=await import(root+'portfolio-rules/contracts.mjs');
 for(const k of ['cafe','hotel']){
  const s=E.fresh(false),b=s[k];s.wallet=5e6;for(let i=0;i<3;i++)A.ok(E.place(s,b,i,0));A.equal(b.costs,k==='cafe'?40000:95000);
  b.served=99;b.rep=89;A.equal(E.expand(s,b),false);b.served=100;A.ok(E.expand(s,b));b.served=499;A.equal(E.expand(s,b),false);b.served=500;A.ok(E.expand(s,b));
  const old=OLD.fresh(false),ob=old[k];old.wallet=1e6;for(let i=0;i<3;i++)OLD.place(old,ob,i,0);const paid=ob.rooms[2].paid;const restored=JSON.parse(JSON.stringify(old));E.upgrade(restored);const before=restored.wallet;A.ok(E.sell(restored,restored[k],2));A.equal(restored.wallet-before,Math.floor(paid*.55));
  const legacy=OLD.fresh(false),hall=legacy[k];legacy.wallet=1e6;OLD.place(legacy,hall,0,0);if(k==='cafe')hall.enabled=[true,false,false,false];OLD.arrival(hall);hall.open=false;
  for(let i=0;i<1000&&!(hall.guests[0]?.bill>0);i++)OLD.step(legacy,hall,.05);A.ok(hall.guests[0]?.bill>0);
  const saved=structuredClone(legacy);for(let i=0;i<4000;i++){OLD.step(legacy,hall,.05);E.step(saved,saved[k],.05);}
  A.equal(saved[k].served,legacy[k].served);A.equal(saved.wallet,legacy.wallet);
 }
 const s=E.fresh(false),b=s.cafe;E.place(s,b,0,0);b.level=2;A.ok(C.takeContract(b,'coffee'));b.contracts.active.status='ready';const start=s.wallet;A.ok(C.claimContract(s,b));A.equal(s.wallet-start,18000);
 b.contracts.active={id:'coffee',base:{},status:'ready',deadline:b.time};const old=s.wallet;A.ok(C.claimContract(s,b));A.equal(s.wallet-old,6000);
});
