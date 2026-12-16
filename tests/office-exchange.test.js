const assert=require("node:assert/strict");
const Exchange=require("../office-exchange.js");
let now=1700000000000;
const state={balance:100000,totalEarned:0,stockMarket:null};
const exchange=Exchange.create({getState:()=>state,getBalance:()=>state.balance,adjustBalance:amount=>{state.balance=Math.max(0,state.balance+Math.round(amount));if(amount>0)state.totalEarned+=Math.round(amount);}});
const initial=exchange.snapshot(now);
assert.equal(initial.companies.length,5);assert.equal(initial.marketIndex,1000);assert.equal(initial.portfolioValue,0);assert.ok(state.stockMarket&&state.stockMarket.quotes);
const bought=exchange.buy("NSTR",100,now);assert.equal(bought.ok,true);assert.equal(state.stockMarket.holdings.northstar,100);assert.equal(state.balance,100000-bought.total);assert.ok(state.stockMarket.averageCost.northstar>bought.price);
const rejected=exchange.sell("NSTR",101,now);assert.equal(rejected.ok,false);assert.equal(rejected.reason,"not_enough_shares");
now+=15*60*1000;const moved=exchange.snapshot(now);assert.ok(moved.tick>initial.tick);assert.equal(moved.companies.find(r=>r.company.ticker==="NSTR").quantity,100);assert.ok(moved.pendingDividend>1);
const cashBefore=state.balance,claimed=exchange.claimDividends(now);assert.equal(claimed.ok,true);assert.ok(claimed.amount>=1);assert.equal(state.balance,cashBefore+claimed.amount);assert.ok(exchange.snapshot(now).pendingDividend<1);
const sold=exchange.sell("NSTR",25,now+1000);assert.equal(sold.ok,true);assert.equal(state.stockMarket.holdings.northstar,75);assert.equal(state.balance>cashBefore,true);assert.equal(state.stockMarket.transactions.at(-1).type,"SELL");
assert.equal(exchange.sell("UNKNOWN",1,now).reason,"unknown_company");assert.equal(exchange.buy("NSTR",0,now).reason,"invalid_quantity");
const restored=Exchange.create({getState:()=>state,getBalance:()=>state.balance,adjustBalance:amount=>{state.balance+=amount;}});assert.equal(restored.snapshot(now).companies.find(r=>r.company.id==="northstar").quantity,75);assert.ok(restored.snapshot(now).transactions.length>=3);

const benefitState={balance:100000,stockMarket:null};
const specialistExchange=Exchange.create({
 getState:()=>benefitState,
 getBalance:()=>benefitState.balance,
 adjustBalance:amount=>{benefitState.balance=Math.max(0,benefitState.balance+amount);},
 getBenefits:()=>({feeDiscount:.22,dividendMultiplier:1.28})
});
const specialistSnapshot=specialistExchange.snapshot(now);
assert.equal(specialistSnapshot.feeDiscount,.22);
assert.equal(specialistSnapshot.dividendMultiplier,1.28);
assert.equal(specialistSnapshot.feeRate,.0078);
const specialistBuy=specialistExchange.buy("NSTR",10,now);
assert.equal(specialistBuy.fee,12,"Investment specialists must lower the actual purchase commission");

const baseDividendState=JSON.parse(JSON.stringify(state));
baseDividendState.stockMarket.lastDividendAt=now;
baseDividendState.stockMarket.lastTickAt=now;
baseDividendState.stockMarket.pendingDividend=0;
const specialistDividendState=JSON.parse(JSON.stringify(baseDividendState));
const baseDividendExchange=Exchange.create({
 getState:()=>baseDividendState,getBalance:()=>baseDividendState.balance,adjustBalance:amount=>{baseDividendState.balance+=amount;},
 getBenefits:()=>({feeDiscount:0,dividendMultiplier:1})
});
const specialistDividendExchange=Exchange.create({
 getState:()=>specialistDividendState,getBalance:()=>specialistDividendState.balance,adjustBalance:amount=>{specialistDividendState.balance+=amount;},
 getBenefits:()=>({feeDiscount:.22,dividendMultiplier:1.28})
});
const baseDividend=baseDividendExchange.snapshot(now+60000).pendingDividend;
const specialistDividend=specialistDividendExchange.snapshot(now+60000).pendingDividend;
assert.ok(baseDividend>0&&specialistDividend>baseDividend,"Portfolio specialists must improve dividends from shares already held");
assert.ok(Math.abs(specialistDividend/baseDividend-1.28)<.02,"Dividend benefits must follow the configured specialist multiplier");


const neutralMarketState={balance:100000,stockMarket:null};
const strongMarketState={balance:100000,stockMarket:null};
const neutralMarket=Exchange.create({getState:()=>neutralMarketState,getBalance:()=>neutralMarketState.balance,getMarketSignals:()=>({northstar:1})});
const strongMarket=Exchange.create({getState:()=>strongMarketState,getBalance:()=>strongMarketState.balance,getMarketSignals:()=>({northstar:1.2})});
const marketStart=now+10000000;
neutralMarket.snapshot(marketStart);
strongMarket.snapshot(marketStart);
for(let index=1;index<=5;index++){
 const at=marketStart+index*24*Exchange.TICK_MS;
 neutralMarket.snapshot(at);
 strongMarket.snapshot(at);
}
const neutralQuote=neutralMarket.snapshot(marketStart+5*24*Exchange.TICK_MS).companies.find(row=>row.company.id==="northstar");
const strongQuote=strongMarket.snapshot(marketStart+5*24*Exchange.TICK_MS).companies.find(row=>row.company.id==="northstar");
assert.equal(strongQuote.fundamentalSignal,1.2,"Market snapshots must expose the current sector fundamentals");
assert.ok(strongQuote.price>neutralQuote.price,"Stronger corporate fundamentals must improve the corresponding sector share price over time");


const readonlyState={balance:1000,stockMarket:null};
const readonlyExchange=Exchange.create({
 getState:()=>readonlyState,
 getBalance:()=>readonlyState.balance,
 isReadOnly:()=>true,
 adjustBalance:amount=>{readonlyState.balance+=amount;}
});
assert.equal(readonlyExchange.buy("NSTR",1,now).reason,"readonly","Guest company views must reject stock purchases");
assert.equal(readonlyExchange.sell("NSTR",1,now).reason,"readonly","Guest company views must reject stock sales");
assert.equal(readonlyExchange.claimDividends(now).reason,"readonly","Guest company views must reject dividend claims");
assert.equal(readonlyState.balance,1000,"Read-only exchange actions must never move guest cash");
assert.equal(readonlyState.stockMarket,null,"Read-only exchange actions must not create or mutate a guest portfolio");

console.log("Office exchange simulation tests passed");
