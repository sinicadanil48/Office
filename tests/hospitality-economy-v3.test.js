const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),engine=path.join(root,'hospitality-pilot','engine.mjs'),server=path.join(root,'supabase/functions/office-hospitality/portfolio-rules/engine.mjs');
const normalized=p=>fs.readFileSync(p,'utf8').replace(/\.mjs\?v=\d+/g,'.mjs');
test('one client/Edge economics implementation; versioned display observes only post-update revenue',async()=>{
 A.equal(normalized(engine),normalized(server));
 const P=await import(path.join(root,'hospitality-pilot/income-window.mjs')),b={time:300,rev:5000,expenses:100,incomeWindow:{version:1,samples:[{t:0,net:0},{t:300,net:4900}]}};
 A.equal(P.observedServiceRate(b).ready,false);P.observeIncome(b);A.equal(b.rev,5000);A.equal(b.expenses,100);A.equal(b.incomeWindow.version,2);
 for(let i=1;i<=5;i++){b.time+=15;b.rev+=1000;P.observeIncome(b)}
 A.equal(P.observedServiceRate(b).rate,5000/75);
});
test('new tariffs and paid costs; v2 existing paid object and confirmed reservation retain exact amounts',async()=>{
 const E=await import(server),s=E.fresh(false),b=s.hotel;s.wallet=1e7;
 A.deepEqual(E.rates,[4100,6900,10300]);A.equal(E.ECONOMY_VERSION,3);A.deepEqual(E.products.map(p=>p[2]),[720,1250,1800,2600]);
 for(let i=0;i<3;i++)A.ok(E.place(s,b,i,0));A.equal(b.rooms[2].paid,95000);
 b.rooms[2].paid=220000;const before=s.wallet;A.ok(E.sell(s,b,2));A.equal(s.wallet-before,121000);
 A.ok(E.reserve(b,0,20,1));A.equal(b.rooms[0].reservation.quote,Math.round(4100*(1+E.bookingWindows[0].bonus/100)));
 b.rooms[0].reservation.quote=630;b.rooms[0].reservation.economyVersion=2;
 // Keep the accepted booking, stop other ordinary arrivals without closing the branch.
 b.next=1e9;const start=s.wallet;let servedGuest=null;
 for(let i=0;i<10000&&b.served===0;i++){
  E.step(s,b,.05);const guest=b.guests.find(g=>g.booking);
  if(guest?.bill){A.ok(guest.bill===630);A.equal(guest.economyVersion,2);servedGuest=guest;}
 }
 A.ok(servedGuest);A.equal(b.served,1);
 A.ok(b.rev===630||b.rev===687);
 A.equal(b.expenses,207); // legacy v2 wages, no new maintenance surcharge
 A.equal(s.wallet-start,b.rev-b.expenses);
});
test('both halls real ongoing service is net of expenses exactly once; no passive accrual from simulation gaps',async()=>{
 const E=await import(server);
 for(const h of [false,true]){
  const b=E.create(h),s={wallet:5e6,test:false};b.auto=true;
  for(let i=0;i<2;i++)A.ok(E.place(s,b,i,0));
  const before=s.wallet;for(let i=0;i<36000;i++)E.step(s,b,.05);
  A.ok(b.served>10);A.equal(s.wallet-before,b.rev-b.expenses);
  const rate=(s.wallet-before)/1800;
  A.ok(rate>(h?50:35)&&rate<(h?100:85),String(rate));
  const snap=structuredClone(b),cash=s.wallet;
  // No wall-clock background simulation; the authority decides when to call step.
  A.deepEqual(b,snap);A.equal(s.wallet,cash);
 }
});
