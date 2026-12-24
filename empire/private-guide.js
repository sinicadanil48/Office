/* Closed branch academy. Pure read-only summaries; deliberately no awards,
 * storage or account mutations. The authoritative native actions remain sole
 * source of currency, purchases and mission receipts. */
(function(root){
 'use strict';
 const count=v=>Math.max(0,Number.isFinite(Number(v))?Number(v):0);
 const integer=v=>Math.floor(count(v));
 const clamp=(n,max)=>Math.min(max,count(n));
 function snapshot(input){
  const a=input.account||{},unit=Math.max(1,integer(input.unit)||180),carry=clamp(a.repCarry,unit),rate=count(input.rate),plan=input.plan||null;
  const finishedFloors=clamp(input.builtFloors,5),types=integer(input.types),bestTypes=Math.max(types,integer(input.bestTypes)),required=integer(input.required),have=integer(input.have),repNeed=integer(input.repNeed),cost=count(input.cost),cash=count(input.cash),trust=integer(a.trust),free=input.free===true;
  const missionLeft=integer(input.missionLeft),events=Object.keys(a.events||{}).filter(k=>!!a.events[k]).length,discoveries=Object.values(a.discoveries||{}).filter(Boolean).length,operations=integer(a.operations);
  return {unit,carry,rate,next:Math.ceil(Math.max(0,unit-carry)),eta:rate>0?Math.ceil(Math.max(0,unit-carry)/rate):null,trust,earned:integer(a.trustEarned),spent:integer(a.spent),work:count(a.work),types,bestTypes,events,discoveries,operations,missionLeft,mission:!!a.assignment,builtFloors:finishedFloors,free,cash,
   daily:input.daily,missionReward:input.missionReward||6,gate:plan?{extraText:input.extraText||"",extraReady:input.extraReady!==false,floor:integer(plan.id),cost,required,have,repNeed,repLeft:Math.max(0,repNeed-trust),cashLeft:Math.max(0,cost-cash),typesLeft:Math.max(0,required-have),ready:free||(trust>=repNeed&&cash>=cost&&have>=required&&input.extraReady!==false)}:null,
   steps:[{id:'build',complete:bestTypes>=3},{id:'work',complete:count(a.work)>=unit},{id:'mission',complete:operations>0},{id:'event',complete:events>0},{id:'growth',complete:finishedFloors>=2},{id:'final',complete:finishedFloors===5}]};
 }
 const api={snapshot};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PrivateGuide=api;
})(globalThis);
