(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeTowerBattles=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 function numeric(value,fallback=0){
  const n=Number(value);
  return Number.isFinite(n)?n:fallback;
 }
 function count(value,max=1000){
  return Math.max(0,Math.min(max,Math.floor(numeric(value,0))));
 }
 function calculatePower(metrics={}){
  const prestige=Math.max(0,numeric(metrics.prestige));
  const income=Math.max(0,numeric(metrics.income));
  const floors=count(metrics.floors,20);
  const desks=count(metrics.desks,200);
  const security=count(metrics.security,100);
  const technology=count(metrics.technology,100);
  const wins=count(metrics.wins,1000);
  const attack=Math.round(68+Math.min(2200,prestige)*.055+Math.min(12000,income)*.006+desks*8+technology*13+floors*11+Math.min(30,wins)*1.5);
  const defense=Math.round(74+floors*18+security*27+technology*8+Math.min(1800,prestige)*.03+Math.min(20,wins));
  const overall=Math.round((attack+defense)/2+Math.min(12000,income)*.002);
  return Object.freeze({attack,defense,overall,metrics:Object.freeze({prestige,income,floors,desks,security,technology,wins})});
 }
 function safePower(value){
  const attack=Math.max(1,numeric(value&&value.attack,1));
  const defense=Math.max(1,numeric(value&&value.defense,1));
  const overall=Math.max(1,numeric(value&&value.overall,(attack+defense)/2));
  return {attack,defense,overall};
 }
 function resolveBattle(attacker,defender,random=Math.random){
  const a=safePower(attacker),d=safePower(defender);
  const rng=typeof random==="function"?random:Math.random;
  let attackerWins=0,defenderWins=0;
  const rounds=[];
  for(let round=1;round<=3;round++){
   const ar=.9+Math.max(0,Math.min(.999999,numeric(rng(),.5)))*.2;
   const dr=.9+Math.max(0,Math.min(.999999,numeric(rng(),.5)))*.2;
   const attackerScore=Math.round(a.attack*ar);
   const defenderScore=Math.round(d.defense*dr);
   const winner=attackerScore===defenderScore?(numeric(rng(),.5)>=.5?"attacker":"defender"):(attackerScore>defenderScore?"attacker":"defender");
   if(winner==="attacker")attackerWins++;else defenderWins++;
   rounds.push(Object.freeze({round,attackerScore,defenderScore,winner}));
  }
  return Object.freeze({
   winner:attackerWins>defenderWins?"attacker":"defender",
   attackerWins,defenderWins,
   attackerPower:a,defenderPower:d,
   rounds:Object.freeze(rounds)
  });
 }
 return Object.freeze({version:1,calculatePower,resolveBattle});
});
