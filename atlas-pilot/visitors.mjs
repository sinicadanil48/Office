const types=new Set(["bar","slot","roulette","blackjack","poker"]);
export const isVisitStation=o=>types.has(o.type);
const mix=x=>{
 x=((x^61)^(x>>>16))|0;x=Math.imul(x,9);x^=x>>>4;
 x=Math.imul(x,0x27d4eb2d);x^=x>>>15;return (x>>>0)/4294967296;
};
// Visitor types influence choices and patience, never money or player game results.
export const visitorProfiles=Object.freeze({
 table:Object.freeze({types:['poker','blackjack','roulette'],stops:1,stay:12,linger:.6,patience:4.7}),
 slot:Object.freeze({types:['slot'],stops:0,stay:0,linger:.35,patience:2.9}),
 social:Object.freeze({types:['bar','seat'],stops:0,stay:-5,linger:1.0,patience:5.7}),
 explore:Object.freeze({types:[],stops:1,stay:5,linger:0,patience:3.9})
});
const profileIds=Object.keys(visitorProfiles);
export function visitPlan(stations,slot,n,salt=0,forcedProfile=null){
 const seed=(slot+1)*127+n*719+salt;
 const profile=Object.hasOwn(visitorProfiles,forcedProfile)?forcedProfile:profileIds[Math.floor(mix(seed+313)*profileIds.length)];
 const style=visitorProfiles[profile];
 const score=o=>mix(seed+o.id*17)-(style.types.includes(o.type)?.92:0);
 const ordered=stations.slice().sort((a,b)=>score(a)-score(b));
 return {
  profile,patience:style.patience,stations:ordered,
  delay:n===0?2.45+slot*1.65+mix(seed)*2.65:2.8+mix(seed)*6.8,
  stops:(ordered.length>1?2+Math.floor(mix(seed+38)*3):1+Math.floor(mix(seed+38)*3))+style.stops,
  min:17+mix(seed+91)*16+style.stay*.3,
  max:75+mix(seed+88)*24+style.stay,
  linger:2.3+mix(seed+64)*3.1+style.linger,
 };
}
