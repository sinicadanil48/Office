(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;if(root)root.OfficeExchange=api;})(typeof window!=="undefined"?window:globalThis,function(){
"use strict";
const TICK_MS=15000,MAX_TICKS=24,MAX_OFFLINE_DIVIDEND_MS=12*60*60*1000,FEE_RATE=.01;
const COMPANIES=Object.freeze([
Object.freeze({id:"northstar",ticker:"NSTR",name:"Northstar Systems",sector:"Технологии",icon:"✦",description:"Облачные платформы и корпоративное ПО",basePrice:142,volatility:.009,dividendPerMinute:.00008,phase:.35}),
Object.freeze({id:"vertex",ticker:"VRTX",name:"Vertex Labs",sector:"Искусственный интеллект",icon:"◈",description:"Машинное обучение и автоматизация",basePrice:94,volatility:.014,dividendPerMinute:.000055,phase:1.65}),
Object.freeze({id:"iron",ticker:"IRON",name:"Ironworks Group",sector:"Промышленность",icon:"▦",description:"Строительство и городская инфраструктура",basePrice:218,volatility:.006,dividendPerMinute:.00013,phase:2.8}),
Object.freeze({id:"solara",ticker:"SOLR",name:"Solara Energy",sector:"Энергетика",icon:"☼",description:"Чистая энергия и умные сети",basePrice:113,volatility:.011,dividendPerMinute:.000105,phase:4.1}),
Object.freeze({id:"nova",ticker:"NVMA",name:"Nova Media",sector:"Медиа",icon:"▶",description:"Цифровые сервисы и медиаплатформы",basePrice:76,volatility:.019,dividendPerMinute:.00006,phase:5.2})
]);
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v)),roundMoney=v=>Math.round((Number(v)||0)*100)/100,roundRate=v=>Math.round((Number(v)||0)*1e6)/1e6,asObject=v=>v&&typeof v==="object"&&!Array.isArray(v)?v:{};
function create(options){
const cfg=options||{},getState=typeof cfg.getState==="function"?cfg.getState:()=>({}),getBalance=typeof cfg.getBalance==="function"?cfg.getBalance:()=>0,adjustBalance=typeof cfg.adjustBalance==="function"?cfg.adjustBalance:()=>{},onChange=typeof cfg.onChange==="function"?cfg.onChange:()=>{},getBenefits=typeof cfg.getBenefits==="function"?cfg.getBenefits:()=>({}),getMarketSignals=typeof cfg.getMarketSignals==="function"?cfg.getMarketSignals:()=>({}),isReadOnly=typeof cfg.isReadOnly==="function"?cfg.isReadOnly:()=>false;
function marketBenefits(){const raw=asObject(getBenefits()||{});return {feeDiscount:clamp(Number(raw.feeDiscount)||0,0,.5),dividendMultiplier:clamp(Number(raw.dividendMultiplier)||1,1,2.5)};}
function marketSignals(){const raw=asObject(getMarketSignals()||{});return Object.fromEntries(COMPANIES.map(company=>{const value=Number(raw[company.id]);return [company.id,roundRate(clamp(Number.isFinite(value)?value:1,.8,1.2))];}));}
function ensure(now){
const owner=getState()||{},time=Number.isFinite(Number(now))?Number(now):Date.now();let market=asObject(owner.stockMarket);
if(!Object.keys(market).length){market={version:1,quotes:{},history:{},holdings:{},averageCost:{},realizedPnl:0,pendingDividend:0,lastDividendAt:time,lastTickAt:time,tick:0,transactions:[]};owner.stockMarket=market;}
market.version=1;market.quotes=asObject(market.quotes);market.history=asObject(market.history);market.holdings=asObject(market.holdings);market.averageCost=asObject(market.averageCost);
market.realizedPnl=roundMoney(market.realizedPnl);market.pendingDividend=Math.max(0,roundMoney(market.pendingDividend));market.tick=Math.max(0,Math.floor(Number(market.tick)||0));
market.lastTickAt=Number.isFinite(Number(market.lastTickAt))?Number(market.lastTickAt):time;market.lastDividendAt=Number.isFinite(Number(market.lastDividendAt))?Number(market.lastDividendAt):time;market.transactions=Array.isArray(market.transactions)?market.transactions.slice(-12):[];
COMPANIES.forEach(c=>{const q=Number(market.quotes[c.id]);market.quotes[c.id]=Number.isFinite(q)&&q>0?roundMoney(clamp(q,c.basePrice*.45,c.basePrice*2.1)):c.basePrice;const old=Array.isArray(market.history[c.id])?market.history[c.id]:[],history=old.map(Number).filter(n=>Number.isFinite(n)&&n>0).slice(-24);if(!history.length)history.push(market.quotes[c.id]);market.history[c.id]=history;market.holdings[c.id]=Math.max(0,Math.floor(Number(market.holdings[c.id])||0));market.averageCost[c.id]=market.holdings[c.id]>0?Math.max(0,roundMoney(market.averageCost[c.id])):0;});
return market;
}
function resolve(key){const v=String(key||"").toUpperCase();return COMPANIES.find(c=>c.id.toUpperCase()===v||c.ticker===v)||null;}
function notify(){try{onChange();}catch(error){/* Keep game state even if the UI callback fails. */}}
function log(m,tx){m.transactions.push({type:tx.type,ticker:tx.ticker,quantity:tx.quantity||0,price:roundMoney(tx.price||0),fee:roundMoney(tx.fee||0),cashDelta:roundMoney(tx.cashDelta||0),profit:roundMoney(tx.profit||0),createdAt:Number(tx.createdAt)||Date.now()});m.transactions=m.transactions.slice(-12);}
function advance(now){
const time=Number.isFinite(Number(now))?Number(now):Date.now(),m=ensure(time),signals=marketSignals();if(time<m.lastTickAt)m.lastTickAt=time;
const elapsed=Math.max(0,Math.floor((time-m.lastTickAt)/TICK_MS)),ticks=Math.min(MAX_TICKS,elapsed);
for(let s=0;s<ticks;s++){m.tick++;COMPANIES.forEach(c=>{const pulse=Math.sin(m.tick*.71+c.phase)*.55+Math.cos(m.tick*.19+c.phase*.7)*.3+Math.sin(m.tick*.09+c.phase*1.3)*.15,marketWave=Math.sin(m.tick*.115)*.0025,fundamentalDrift=(signals[c.id]-1)*.00015,movement=pulse*c.volatility+marketWave+fundamentalDrift,next=clamp(m.quotes[c.id]*(1+movement),c.basePrice*.45,c.basePrice*2.1);m.quotes[c.id]=roundMoney(next);m.history[c.id].push(m.quotes[c.id]);m.history[c.id]=m.history[c.id].slice(-24);});}
if(ticks){m.lastTickAt+=ticks*TICK_MS;if(time-m.lastTickAt>TICK_MS*MAX_TICKS)m.lastTickAt=time;}
const elapsedMs=Math.min(MAX_OFFLINE_DIVIDEND_MS,Math.max(0,time-m.lastDividendAt));
if(elapsedMs>0){const mins=elapsedMs/60000,benefits=marketBenefits(),accrued=COMPANIES.reduce((sum,c)=>sum+(m.holdings[c.id]||0)*m.quotes[c.id]*c.dividendPerMinute*mins*benefits.dividendMultiplier,0);m.pendingDividend=roundMoney(m.pendingDividend+accrued);m.lastDividendAt=time;}
return m;
}
function snapshot(now){
const time=Number.isFinite(Number(now))?Number(now):Date.now(),m=advance(time);
const signals=marketSignals(),rows=COMPANIES.map(c=>{const quantity=m.holdings[c.id]||0,price=m.quotes[c.id],averageCost=m.averageCost[c.id]||0,value=roundMoney(quantity*price),costBasis=roundMoney(quantity*averageCost),history=m.history[c.id].slice(-24);return{company:c,price,quantity,averageCost,value,costBasis,unrealizedPnl:roundMoney(value-costBasis),changePercent:(price/c.basePrice-1)*100,fundamentalSignal:signals[c.id],history};});
const portfolioValue=roundMoney(rows.reduce((s,r)=>s+r.value,0)),investedValue=roundMoney(rows.reduce((s,r)=>s+r.costBasis,0)),unrealizedPnl=roundMoney(portfolioValue-investedValue),marketIndex=rows.reduce((s,r)=>s+r.price/r.company.basePrice,0)/rows.length*1000,historyLength=Math.min(24,...rows.map(r=>r.history.length)),indexHistory=[];
for(let i=0;i<historyLength;i++){const ratios=rows.map(r=>r.history[r.history.length-historyLength+i]/r.company.basePrice);indexHistory.push(ratios.reduce((s,v)=>s+v,0)/ratios.length*1000);}
const benefits=marketBenefits();return{companies:rows,portfolioValue,investedValue,unrealizedPnl,realizedPnl:m.realizedPnl,totalPnl:roundMoney(unrealizedPnl+m.realizedPnl),pendingDividend:m.pendingDividend,claimableDividend:Math.floor(m.pendingDividend),cash:Number(getBalance())||0,feeRate:roundRate(FEE_RATE*(1-benefits.feeDiscount)),feeDiscount:benefits.feeDiscount,dividendMultiplier:benefits.dividendMultiplier,marketIndex:roundMoney(marketIndex),marketChangePercent:(marketIndex/1000-1)*100,indexHistory,transactions:m.transactions.slice().reverse(),tick:m.tick,nextTickIn:Math.max(0,TICK_MS-Math.max(0,time-m.lastTickAt)),lastTickAt:m.lastTickAt};
}
function buy(key,quantity,now){
if(isReadOnly())return{ok:false,reason:"readonly"};
const c=resolve(key);if(!c)return{ok:false,reason:"unknown_company"};const count=Math.floor(Number(quantity));if(!Number.isFinite(count)||count<1||count>10000)return{ok:false,reason:"invalid_quantity"};
const m=advance(now),benefits=marketBenefits(),price=m.quotes[c.id],gross=roundMoney(price*count),feeRate=FEE_RATE*(1-benefits.feeDiscount),fee=Math.max(1,Math.ceil(gross*feeRate)),total=roundMoney(gross+fee),balance=Number(getBalance())||0;if(balance<total)return{ok:false,reason:"insufficient_funds",required:total,balance};
const old=m.holdings[c.id]||0,oldCost=old*(m.averageCost[c.id]||0),next=old+count;adjustBalance(-total);m.holdings[c.id]=next;m.averageCost[c.id]=roundMoney((oldCost+total)/next);log(m,{type:"BUY",ticker:c.ticker,quantity:count,price,fee,cashDelta:-total,createdAt:now});notify();return{ok:true,ticker:c.ticker,quantity:count,price,fee,feeRate,total};
}
function sell(key,quantity,now){
if(isReadOnly())return{ok:false,reason:"readonly"};
const c=resolve(key);if(!c)return{ok:false,reason:"unknown_company"};const count=Math.floor(Number(quantity));if(!Number.isFinite(count)||count<1||count>10000)return{ok:false,reason:"invalid_quantity"};
const m=advance(now),owned=m.holdings[c.id]||0;if(owned<count)return{ok:false,reason:"not_enough_shares",owned};const benefits=marketBenefits(),price=m.quotes[c.id],gross=roundMoney(price*count),feeRate=FEE_RATE*(1-benefits.feeDiscount),fee=Math.max(1,Math.ceil(gross*feeRate)),proceeds=Math.max(0,roundMoney(gross-fee)),costBasis=roundMoney((m.averageCost[c.id]||0)*count),profit=roundMoney(proceeds-costBasis);
adjustBalance(proceeds);m.holdings[c.id]=owned-count;if(!m.holdings[c.id])m.averageCost[c.id]=0;m.realizedPnl=roundMoney(m.realizedPnl+profit);log(m,{type:"SELL",ticker:c.ticker,quantity:count,price,fee,cashDelta:proceeds,profit,createdAt:now});notify();return{ok:true,ticker:c.ticker,quantity:count,price,fee,feeRate,proceeds,profit};
}
function claimDividends(now){
if(isReadOnly())return{ok:false,reason:"readonly"};
const m=advance(now),amount=Math.floor(m.pendingDividend);if(amount<1)return{ok:false,reason:"no_dividends",pending:m.pendingDividend};m.pendingDividend=roundMoney(m.pendingDividend-amount);adjustBalance(amount);log(m,{type:"DIVIDEND",ticker:"—",price:amount,cashDelta:amount,createdAt:now});notify();return{ok:true,amount,remaining:m.pendingDividend};
}
return Object.freeze({companies:COMPANIES,feeRate:FEE_RATE,tickMs:TICK_MS,snapshot,buy,sell,claimDividends});
}
return Object.freeze({COMPANIES,FEE_RATE,TICK_MS,create});
});
