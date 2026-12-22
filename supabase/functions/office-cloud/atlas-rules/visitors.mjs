const types=new Set(["bar","slot","roulette","blackjack","poker"]);
export const isVisitStation=o=>types.has(o.type);
const mix=x=>{
 x=((x^61)^(x>>>16))|0;x=Math.imul(x,9);x^=x>>>4;
 x=Math.imul(x,0x27d4eb2d);x^=x>>>15;return (x>>>0)/4294967296;
};
export function visitPlan(stations,slot,n,salt=0){
 const seed=(slot+1)*127+n*719+salt;
 const ordered=stations.slice().sort((a,b)=>mix(seed+a.id*17)-mix(seed+b.id*17));
 return {
  stations:ordered,
  delay:n===0?2.45+slot*1.65+mix(seed)*2.65:2.8+mix(seed)*6.8,
  stops:ordered.length>1?2+Math.floor(mix(seed+38)*3):1+Math.floor(mix(seed+38)*3),
  min:17+mix(seed+91)*16,
  max:75+mix(seed+88)*24,
  linger:2.3+mix(seed+64)*3.1,
 };
}
