const fs=require('fs'),vm=require('vm'),A=require('node:assert/strict'),crypto=require('crypto'),test=require('node:test');
test('Embedded hospitality wallet uses live Office balance and current estimated total without replay credit',async()=>{
const f=fs.readFileSync(__dirname+'/../hospitality-pilot/authority-app.mjs','utf8');
const read=(start,end)=>f.slice(f.indexOf(start),f.indexOf(end,f.indexOf(start)));
const s={wallet:100};
const els={balance:{},ownerIncome:{hidden:false},content:{innerHTML:''}};
const ctx=vm.createContext({s,tab:'',bodyMarkup:'',embeddedAuthority:{liveWallet:()=>({balance:250,rate:24.51,estimated:true})},money:n=>'$'+n,$:id=>els[id],tr:(a,b)=>a,locale:()=> 'ru',lang:0,b:{rooms:[]},E:{price:()=>200,capacity:()=>3},mode:false,notify:()=>{throw Error('wrong rejection')},closeSheet:()=>{},refresh:()=>{}});
vm.runInContext(read('function liveOffice()','function header()')+read('function begin(t','function pick(')+';let placing=null;globalThis.placement=()=>placing;',ctx);
ctx.updateOwnerWallet();A.equal(els.balance.textContent,'$250');A.equal(els.ownerIncome.textContent,'≈$24,51/с');
ctx.begin(0);A.equal(ctx.placement().t,0);A.equal(s.wallet,100);A.equal(ctx.officeRateText({rate:-0.38,estimated:true}),'≈−$0,38/с');
ctx.embeddedAuthority.liveWallet=()=>({balance:100,rate:21.3,estimated:false});ctx.notify=()=>{ctx.rejected=true};ctx.begin(1);A.equal(ctx.rejected,true);
ctx.embeddedAuthority.liveWallet=()=>({balance:500,rate:24.51,estimated:true,breakdown:{office:15,casino:0,cafe:{rate:.31,ready:true,observed:300},hotel:{rate:9.2,ready:true,observed:300}}});
ctx.L=a=>a[0];ctx.names={cafe:['Кафе'],hotel:['Отель']};ctx.row=(a,b,c)=>a+' '+b+' '+c;ctx.note=a=>a;ctx.b.rev=400;ctx.b.expenses=90;
vm.runInContext(read('function portfolio(','function staffPerformancePanel(){'),ctx);
const markup=ctx.portfolio();A.match(markup,/Общий баланс.*500/);A.match(markup,/Кафе.*≈\$0,31/);A.match(markup,/Отель.*≈\$9,2/);A.match(markup,/Накопленная статистика, не отдельный кошелёк.*310/);A.doesNotMatch(markup,/тестовый бюджет/);
ctx.embeddedAuthority.liveWallet=()=>({balance:500,rate:24.51,estimated:true,breakdown:{office:15,casino:0,cafe:{rate:0,ready:false,observed:0},hotel:{rate:0,ready:false,observed:0},serviceTotal:9.51,estimated:true}});
const combined=ctx.portfolio();A.match(combined,/Кафе и отель · вместе.*≈\$9,51/);A.doesNotMatch(combined,/Собирается статистика/);
// A continuously changing parent wallet must be sampled once per refresh,
// with the exact same values painted into both the header and the open sheet.
ctx.tab='portfolio';let reads=0;
ctx.embeddedAuthority.liveWallet=()=>({balance:1010+(++reads),rate:523.78+reads,estimated:true,breakdown:null});
ctx.updateOwnerWallet();A.equal(reads,1);A.equal(els.balance.textContent,'$1011');A.match(els.content.innerHTML,/Общий баланс.*1011/);A.match(els.content.innerHTML,/Общий доход в секунду.*≈\$524,78/);
ctx.updateOwnerWallet();A.equal(reads,2);A.equal(els.balance.textContent,'$1012');A.match(els.content.innerHTML,/Общий баланс.*1012/);A.match(els.content.innerHTML,/Общий доход в секунду.*≈\$525,78/);

 const A0=await import('../supabase/functions/office-hospitality/portfolio-rules/authority.mjs'),C=await import('../supabase/functions/office-hospitality/portfolio-rules/coordinator.mjs');
 let a=A0.freshAuthority(3e6,['cafe','hotel']),now=100000,frame=crypto.randomUUID(),last;
 const repo={status:async()=>({enabled:true,authority:{...a,serverNow:now}}),receipt:async(_,id)=>a.receipts[id]||null,commit:async(_,q)=>{a={...q.next,receipts:{...a.receipts,[q.requestId]:q.tombstone}};return {ok:true,delta:q.tombstone.ack.delta,epoch:a.epoch,revision:a.revision,hall:a.halls[q.property]}}};
 const run=async(action)=>{last={requestId:crypto.randomUUID(),property:'cafe',frame,revision:a.revision,epoch:a.epoch,action};const r=await C.executeHospitality(repo,'owner',last);A.equal(r.ok,true);return r;};
 await run({kind:'open'});for(let i=0;i<3;i++)await run({kind:'build',at:i,type:0});
 for(let i=0;i<20;i++){now+=15000;await run({kind:'tick'})}
 const before=a.balance;const p=await C.executeHospitality(repo,'owner',last);A.equal(p.replayed,true);A.equal(p.delta,0);A.equal(a.balance,before);A.ok(p.portfolioIncome.estimated);A.equal(p.portfolioIncome.total,p.portfolioIncome.cafe.rate+p.portfolioIncome.hotel.rate);
 console.log('PASS: stale local balance vs live parent, decimal signed rate, reject genuinely low live balance, exact replay includes current portfolio and zero duplicate credit.')
});
