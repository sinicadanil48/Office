(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeTowerBattles=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const DEFENSE_EFFECTIVENESS=.88;
 function getRoundHitRouting(round={}){
  const playerCounterDamage=Math.max(0,Number(round.playerCounterDamage)||0);
  const opponentCounterDamage=Math.max(0,Number(round.opponentCounterDamage)||0);
  const playerIncomingDamage=Math.max(0,Number(round.opponentDamage)||0)+opponentCounterDamage;
  const opponentIncomingDamage=Math.max(0,Number(round.playerDamage)||0)+playerCounterDamage;
  return Object.freeze({
   playerAttackHitsOpponent:round.playerLanded===true,
   opponentAttackHitsPlayer:round.opponentLanded===true,
   playerDamageTaken:playerIncomingDamage,
   opponentDamageTaken:opponentIncomingDamage
  });
 }
 function damageForHit(attack,defense,critical=false,sabotage=false){
  const ratio=Math.max(.35,numeric(attack,1))/Math.max(1,numeric(defense,1));
  return Math.max(14,Math.min(38,14+ratio*12+(critical?8:0)+(sabotage?5:0)));
 }
 function numeric(value,fallback=0){const n=Number(value);return Number.isFinite(n)?n:fallback;}
 function count(value,max=1000){return Math.max(0,Math.min(max,Math.floor(numeric(value,0))));}
 function calculatePower(metrics={}){
  const prestige=Math.max(0,numeric(metrics.prestige));
  const income=Math.max(0,numeric(metrics.income));
  const floors=count(metrics.floors,20),desks=count(metrics.desks,200);
  const security=count(metrics.security,100),technology=count(metrics.technology,100);
  const wins=count(metrics.wins,1000),objects=count(metrics.objects,2000);
  const upgradeLevels=count(metrics.upgradeLevels??metrics.upgrades,1000);
  const upgradedObjects=count(metrics.upgradedObjects,500);
  const advancedObjects=count(metrics.advancedObjects,500);
  const developmentNodes=count(metrics.developmentNodes,100);
  const branchDepth=count(metrics.branchDepth,40),branches=count(metrics.branches,5);
  const employees=count(metrics.employees,200);
  const prestigeAttack=Math.min(145,Math.sqrt(prestige)*1.8);
  const prestigeDefense=Math.min(115,Math.sqrt(prestige)*1.52);
  const incomeScore=Math.min(58,Math.log1p(income)*5.2);
  const attack=Math.round(80+prestigeAttack+incomeScore+floors*11+desks*5.5+
   technology*9+developmentNodes*3.15+branchDepth*2.4+branches*4+
   upgradeLevels*2.35+upgradedObjects*1.1+advancedObjects*4.4+employees*1.35+
   Math.min(35,wins)*.8+Math.min(180,objects)*.18);
  const defense=Math.round(82+prestigeDefense+floors*14+security*23+desks*1.35+
   technology*6.2+developmentNodes*2.35+branchDepth*2+branches*4.6+
   upgradeLevels*1.85+upgradedObjects*1.35+advancedObjects*3.1+employees*1.1+
   Math.min(35,wins)*.6+Math.min(180,objects)*.32);
  const overall=Math.round((attack+defense)/2+incomeScore*.18);
  const normalized=Object.freeze({prestige,income,floors,desks,security,technology,wins,objects,
   upgradeLevels,upgradedObjects,advancedObjects,developmentNodes,branchDepth,branches,employees});
  return Object.freeze({attack,defense,overall,metrics:normalized});
 }
 function safePower(value){
  const attack=Math.max(1,numeric(value&&value.attack,1));
  const defense=Math.max(1,numeric(value&&value.defense,1));
  const overall=Math.max(1,numeric(value&&value.overall,(attack+defense)/2));
  return Object.freeze({attack,defense,overall,metrics:value&&value.metrics||Object.freeze({})});
 }
 const ATTACK_TACTICS=Object.freeze([
  Object.freeze({id:"assault",label:"Лобовой штурм",attack:1.13,breach:.035,variance:.18,critical:.025}),
  Object.freeze({id:"breach",label:"Таранный прорыв",attack:1.055,breach:.15,variance:.13,critical:.04}),
  Object.freeze({id:"precision",label:"Точный удар",attack:1.025,breach:.025,variance:.075,critical:.17}),
  Object.freeze({id:"disruption",label:"Кибердиверсия",attack:1.0,breach:.105,variance:.22,critical:.11})
 ]);
 const DEFENSE_TACTICS=Object.freeze([
  Object.freeze({id:"balanced",label:"Периметр",defense:1.025,variance:.13,counter:.015}),
  Object.freeze({id:"adaptive",label:"Адаптивный щит",defense:1.09,variance:.105,counter:.045}),
  Object.freeze({id:"bastion",label:"Бастион",defense:1.17,variance:.065,counter:0}),
  Object.freeze({id:"counter",label:"Контрудар",defense:1.035,variance:.19,counter:.17})
 ]);
 const SPECIALIZATIONS=Object.freeze([
  Object.freeze({id:"vanguard",label:"Авангард",role:"Штурмовая платформа",attack:1.06,defense:.985,ability:"overdrive",abilityLabel:"Перегрузка",abilityDescription:"Один раунд: +22% к атаке"}),
  Object.freeze({id:"bastion",label:"Бастион",role:"Укреплённая платформа",attack:.985,defense:1.07,ability:"fortify",abilityLabel:"Абсолютный щит",abilityDescription:"Один раунд: +24% к обороне и защита от пробития"}),
  Object.freeze({id:"engineer",label:"Инженер",role:"Технологическая платформа",attack:1.025,defense:1.025,ability:"emp",abilityLabel:"ЭМИ-импульс",abilityDescription:"Один раунд: −18% к атаке соперника"})
 ]);
 const getSpecialization=id=>SPECIALIZATIONS.find(item=>item.id===id)||SPECIALIZATIONS[0];
 const LEAGUES=Object.freeze([
  Object.freeze({id:"rookie",name:"Новичок",min:100,max:999}),
  Object.freeze({id:"bronze",name:"Бронза",min:1000,max:1199}),
  Object.freeze({id:"silver",name:"Серебро",min:1200,max:1449}),
  Object.freeze({id:"gold",name:"Золото",min:1450,max:1699}),
  Object.freeze({id:"platinum",name:"Платина",min:1700,max:1999}),
  Object.freeze({id:"diamond",name:"Алмаз",min:2000,max:2349}),
  Object.freeze({id:"master",name:"Мастер",min:2350,max:5000})
 ]);
 function getLeague(rating){
  const value=Math.max(100,Math.min(5000,Math.floor(numeric(rating,1000))));
  return LEAGUES.slice().reverse().find(item=>value>=item.min)||LEAGUES[0];
 }
 function leagueProgress(rating){
  const value=Math.max(100,Math.min(5000,Math.floor(numeric(rating,1000))));
  const league=getLeague(value),index=LEAGUES.findIndex(item=>item.id===league.id);
  const next=LEAGUES[index+1]||null;
  return Object.freeze({league,next,progress:next?Math.max(0,Math.min(1,(value-league.min)/(next.min-league.min))):1,pointsToNext:next?Math.max(0,next.min-value):0});
 }
 function randomValue(rng){
  let value=.5;
  try{value=Number(rng());}catch(error){value=.5;}
  return Number.isFinite(value)?Math.max(0,Math.min(.999999,value)):.5;
 }
 function choose(items,rng){return items[Math.floor(randomValue(rng)*items.length)];}
 function pick(items,id,rng){return items.find(item=>item.id===id)||choose(items,rng);}
 function resolveBattle(playerInput,opponentInput,random=Math.random,plans={}){
  if(typeof random!=="function"){plans=random&&typeof random==="object"?random:{};random=Math.random;}
  const options=plans&&typeof plans==="object"?plans:{};
  const player=safePower(playerInput),opponent=safePower(opponentInput);
  const rng=typeof random==="function"?random:Math.random;
  const playerClass=getSpecialization(options.playerSpecialization),opponentClass=getSpecialization(options.opponentSpecialization);
  const playerAbility=options.playerAbility===false?null:(options.playerAbility||playerClass.ability);
  const opponentAbility=options.opponentAbility===false?null:(options.opponentAbility||opponentClass.ability);
  let playerAbilityUsed=false,opponentAbilityUsed=false,playerWins=0,opponentWins=0;
  const rounds=[];
  for(let round=1;round<=3;round++){
   const attackingSide=randomValue(rng)<.5?"player":"opponent";
   const playerAttackTactic=pick(ATTACK_TACTICS,options.playerAttack,rng);
   const opponentAttackTactic=pick(ATTACK_TACTICS,options.opponentAttack,rng);
   const playerDefenseTactic=pick(DEFENSE_TACTICS,options.playerDefense,rng);
   const opponentDefenseTactic=pick(DEFENSE_TACTICS,options.opponentDefense,rng);
   const playerAbilityNow=!!playerAbility&&!playerAbilityUsed&&round===(Number(options.playerAbilityRound)||2);
   const opponentAbilityNow=!!opponentAbility&&!opponentAbilityUsed&&round===(Number(options.opponentAbilityRound)||2);
   if(playerAbilityNow)playerAbilityUsed=true;
   if(opponentAbilityNow)opponentAbilityUsed=true;
   let playerAttackFactor=playerClass.attack,playerDefenseFactor=playerClass.defense;
   let opponentAttackFactor=opponentClass.attack,opponentDefenseFactor=opponentClass.defense;
   if(playerAbilityNow&&playerAbility==="overdrive")playerAttackFactor*=1.22;
   if(playerAbilityNow&&playerAbility==="fortify")playerDefenseFactor*=1.24;
   if(playerAbilityNow&&playerAbility==="emp")opponentAttackFactor*=.82;
   if(opponentAbilityNow&&opponentAbility==="overdrive")opponentAttackFactor*=1.22;
   if(opponentAbilityNow&&opponentAbility==="fortify")opponentDefenseFactor*=1.24;
   if(opponentAbilityNow&&opponentAbility==="emp")playerAttackFactor*=.82;

   const playerAttackSwing=1+(randomValue(rng)-.5)*2*playerAttackTactic.variance;
   const opponentAttackSwing=1+(randomValue(rng)-.5)*2*opponentAttackTactic.variance;
   const playerDefenseSwing=1+(randomValue(rng)-.5)*2*playerDefenseTactic.variance;
   const opponentDefenseSwing=1+(randomValue(rng)-.5)*2*opponentDefenseTactic.variance;
   const playerCritical=randomValue(rng)<playerAttackTactic.critical;
   const opponentCritical=randomValue(rng)<opponentAttackTactic.critical;
   const playerCounter=randomValue(rng)<playerDefenseTactic.counter;
   const opponentCounter=randomValue(rng)<opponentDefenseTactic.counter;
   const playerSabotage=playerAttackTactic.id==="disruption"&&randomValue(rng)<.14;
   const opponentSabotage=opponentAttackTactic.id==="disruption"&&randomValue(rng)<.14;

   const playerAttackScore=Math.max(1,Math.round(player.attack*playerAttackFactor*playerAttackTactic.attack*
    (1+playerAttackTactic.breach*.24)*playerAttackSwing*(playerCritical?1.18:1)));
   const opponentAttackScore=Math.max(1,Math.round(opponent.attack*opponentAttackFactor*opponentAttackTactic.attack*
    (1+opponentAttackTactic.breach*.24)*opponentAttackSwing*(opponentCritical?1.18:1)));
   const playerDefenseScore=Math.max(1,Math.round(player.defense*playerDefenseFactor*playerDefenseTactic.defense*playerDefenseSwing));
   const opponentDefenseScore=Math.max(1,Math.round(opponent.defense*opponentDefenseFactor*opponentDefenseTactic.defense*opponentDefenseSwing));
   const effectivePlayerDefense=opponentDefenseScore*DEFENSE_EFFECTIVENESS*(1-playerAttackTactic.breach*(opponentAbilityNow&&opponentAbility==="fortify" ? .45 : 1))*(playerSabotage?(opponentAbilityNow&&opponentAbility==="fortify" ? .93 : .86):1);
   const effectiveOpponentDefense=playerDefenseScore*DEFENSE_EFFECTIVENESS*(1-opponentAttackTactic.breach*(playerAbilityNow&&playerAbility==="fortify" ? .45 : 1))*(opponentSabotage?(playerAbilityNow&&playerAbility==="fortify" ? .93 : .86):1);
   const playerLanded=playerAttackScore>effectivePlayerDefense;
   const opponentLanded=opponentAttackScore>effectiveOpponentDefense;
   const playerMargin=playerAttackScore-effectivePlayerDefense+(playerCounter?effectiveOpponentDefense*.16:0);
   const opponentMargin=opponentAttackScore-effectiveOpponentDefense+(opponentCounter?effectivePlayerDefense*.16:0);
   let winnerSide;
   if(playerLanded&&!opponentLanded)winnerSide="player";
   else if(opponentLanded&&!playerLanded)winnerSide="opponent";
   else if(playerMargin===opponentMargin)winnerSide=randomValue(rng)<.5?"player":"opponent";
   else winnerSide=playerMargin>opponentMargin?"player":"opponent";
   const playerWon=winnerSide==="player",attackingSideWon=winnerSide===attackingSide;
   if(playerWon)playerWins++;else opponentWins++;
   const attackerScore=attackingSide==="player"?playerAttackScore:opponentAttackScore;
   const defenderScore=attackingSide==="player"?effectivePlayerDefense:effectiveOpponentDefense;
   const attackerTactic=attackingSide==="player"?playerAttackTactic:opponentAttackTactic;
   const defenderTactic=attackingSide==="player"?opponentDefenseTactic:playerDefenseTactic;
   rounds.push(Object.freeze({
    round,attackerScore,defenderScore,margin:attackerScore-defenderScore,
    winner:attackingSideWon?"attacker":"defender",winnerSide,attackingSide,
    attackerTactic:attackerTactic.id,defenderTactic:defenderTactic.id,
    counterTactic:attackingSide==="player"?opponentAttackTactic.id:playerAttackTactic.id,
    attackerLabel:attackerTactic.label,defenderLabel:defenderTactic.label,
    critical:attackingSide==="player"?playerCritical:opponentCritical,
    blocked:attackingSideWon?false:attackingSide==="player"?!playerLanded:!opponentLanded,
    playerAttack:playerAttackScore,opponentAttack:opponentAttackScore,
    playerDefense:playerDefenseScore,opponentDefense:opponentDefenseScore,
    playerEffectiveDefense:effectivePlayerDefense,opponentEffectiveDefense:effectiveOpponentDefense,
    playerLanded,opponentLanded,playerCritical,opponentCritical,playerSabotage,opponentSabotage,
    playerCounter,opponentCounter,
    playerCounterDamage:playerCounter?Math.min(8,4+effectiveOpponentDefense/150):0,
    opponentCounterDamage:opponentCounter?Math.min(8,4+effectivePlayerDefense/150):0,
    playerDamage:playerLanded?damageForHit(playerAttackScore,effectivePlayerDefense,playerCritical,playerSabotage):0,
    opponentDamage:opponentLanded?damageForHit(opponentAttackScore,effectiveOpponentDefense,opponentCritical,opponentSabotage):0,
    playerAttackTactic:playerAttackTactic.id,opponentAttackTactic:opponentAttackTactic.id,
    playerDefenseTactic:playerDefenseTactic.id,opponentDefenseTactic:opponentDefenseTactic.id,
    playerAbility:playerAbilityNow?playerAbility:null,opponentAbility:opponentAbilityNow?opponentAbility:null,
    playerAbilityUsed:playerAbilityNow,opponentAbilityUsed:opponentAbilityNow,defenseEffectiveness:DEFENSE_EFFECTIVENESS
   }));
  }
  const winner=playerWins>opponentWins?"attacker":"defender";
  return Object.freeze({
   winner,attackerWins:playerWins,defenderWins:opponentWins,
   attackerPower:player,defenderPower:opponent,
   playerTactics:Object.freeze({attack:options.playerAttack||"assault",defense:options.playerDefense||"bastion"}),
   playerSpecialization:playerClass.id,opponentSpecialization:opponentClass.id,
   playerAbility:playerClass.ability,opponentAbility:opponentClass.ability,
   rounds:Object.freeze(rounds),
   playerUpset:player.overall<opponent.overall&&winner==="attacker",
   opponentUpset:opponent.overall<player.overall&&winner==="defender"
  });
 }

 return Object.freeze({version:8,DEFENSE_EFFECTIVENESS,getRoundHitRouting,damageForHit,calculatePower,resolveBattle,ATTACK_TACTICS,DEFENSE_TACTICS,SPECIALIZATIONS,getSpecialization,LEAGUES,getLeague,leagueProgress});
});
