import {objectPrices} from "./economy.mjs";
const types=new Set(["slot","blackjack","roulette","poker","bar"]);
export const isMaintainable=o=>!!o&&types.has(o.type);
export const condition=o=>Number.isSafeInteger(o?.condition)?Math.max(0,Math.min(100,o.condition)):100;
export const maintenanceCost=o=>!isMaintainable(o)||condition(o)===100?0:Math.max(250,Math.ceil(objectPrices[o.type]*(100-condition(o))*.00012));
export function maintenanceStats(layout){
 const targets=layout.filter(isMaintainable),worn=targets.filter(o=>condition(o)<55),needs=targets.filter(o=>condition(o)<100);
 const worst=needs.slice().sort((a,b)=>condition(a)-condition(b)||a.id-b.id)[0]??null;
 return {total:targets.length,worn:worn.length,needs:needs.length,average:targets.length?Math.round(targets.reduce((n,o)=>n+condition(o),0)/targets.length):100,worst};
}
export function maintenancePenalty(layout,availability){
 const worn=layout.filter(o=>isMaintainable(o)&&condition(o)<55&&availability[o.id]>0);
 return {wornGames:worn.filter(o=>o.type!=="bar").length,wornBars:worn.filter(o=>o.type==="bar").length};
}
// Only equipment that was present and reachable at the beginning of a completed shift wears.
export function wearAfterShift(layout,ids,played,drinks){
 if(!Array.isArray(ids)||!ids.length)return layout;
 const use=new Set(ids),eligible=layout.filter(o=>use.has(o.id)&&isMaintainable(o));
 const games=eligible.filter(o=>o.type!=="bar").length,bars=eligible.filter(o=>o.type==="bar").length;
 return layout.map(o=>{
  if(!use.has(o.id)||!isMaintainable(o))return o;
  const amount=o.type==="bar"?(drinks>0?Math.min(10,4+Math.ceil(drinks/(bars||1))):0):(played>0?Math.min(12,6+Math.ceil(played/(games||1))):0);
  return amount?{...o,condition:Math.max(0,condition(o)-amount)}:o;
 });
}
