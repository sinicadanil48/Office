// Display-only service net rate: observed, not an additional wallet credit.
// Sample cumulative net operating results every 15 active simulation seconds.
// Contracts are exceptional rewards, excluded from the recurring estimate.
const PERIOD=15,WINDOW=300,MAX=21;
function net(b){return (b.rev||0)-(b.expenses||0)-(b.contracts?.bonuses||0)}
function good(m){return m?.version===2&&Array.isArray(m.samples)&&m.samples.length<=MAX&&m.samples.every(x=>Number.isFinite(x.t)&&x.t>=0&&Number.isFinite(x.net))}
export function observeIncome(b){
 const t=b.time,now=net(b);if(!Number.isFinite(t)||t<0||!Number.isFinite(now))return;
 if(!good(b.incomeWindow)||!b.incomeWindow.samples.length||b.incomeWindow.samples.at(-1).t>t)b.incomeWindow={version:2,samples:[{t,net:now}]};
 const list=b.incomeWindow.samples,last=list.at(-1);if(t-last.t+1e-8<PERIOD)return;
 list.push({t,net:now});
 while(list.length>MAX||list.length>=2&&t-list[0].t>WINDOW+PERIOD)list.shift();
}
export function observedServiceRate(b){
 const m=b?.incomeWindow;
 if(!good(m)||m.samples.length<2)return {rate:0,observed:0,ready:false};
 const first=m.samples[0],last=m.samples.at(-1),observed=last.t-first.t;
 if(observed<60||observed>WINDOW+PERIOD+1)return {rate:0,observed:Math.max(0,observed),ready:false};
 const raw=(last.net-first.net)/observed;
 return {rate:Number.isFinite(raw)?raw:0,observed,ready:true};
}
export function portfolioIncomeStatus(state){
 const owned=state.owned||[],cafe=owned.includes('cafe')?observedServiceRate(state.halls.cafe):{rate:0,observed:0,ready:false},hotel=owned.includes('hotel')?observedServiceRate(state.halls.hotel):{rate:0,observed:0,ready:false};
 return {cafe,hotel,total:cafe.rate+hotel.rate,estimated:cafe.ready||hotel.ready};
}
