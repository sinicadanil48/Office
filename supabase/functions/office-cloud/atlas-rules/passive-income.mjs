import {managementAccess} from "./company.mjs";
export const STATION_RATES=Object.freeze({slot:4,blackjack:9,roulette:11,poker:15});
export const STATION_RATE_LIMIT=72;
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
