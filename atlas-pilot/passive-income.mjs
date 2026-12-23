import {managementAccess} from "./company.mjs?v=ultra8-v9-mobile-safe1";
import {objectPrices} from "./economy.mjs";
const TARGET_PAYBACK_S=2400;
// Use replacement price, never the historic purchase price from the saved instance.
export const STATION_RATES=Object.freeze(Object.fromEntries(["slot","blackjack","roulette","poker"].map(type=>[type,Math.floor(objectPrices[type]/TARGET_PAYBACK_S)])));
// The sum of all catalog station limits is $5,475/s, below this safety ceiling.
export const STATION_RATE_LIMIT=5500;
export const PASSIVE_INTERVAL_MS=15000;
const cache=new WeakMap();
export function stationIncome(hall){
 const layout=hall?.layout;
 if(!Array.isArray(layout)||hall.testPurchases===true)return {rate:0,nominal:0,byId:{}};
 const prior=cache.get(layout);if(prior)return prior;
 const access=managementAccess(layout).availability,byId={};
 let nominal=0;
 for(const o of layout){
  if(!Object.hasOwn(STATION_RATES,o.type))continue;
  const rate=o.paid===true&&Number.isSafeInteger(o.paidCost)&&o.paidCost>0&&!o.testGranted&&access[o.id]>0?STATION_RATES[o.type]:0;
  byId[o.id]=rate;nominal+=rate;
 }
 const result=Object.freeze({rate:Math.min(STATION_RATE_LIMIT,nominal),nominal,byId:Object.freeze(byId)});
 cache.set(layout,result);return result;
}
