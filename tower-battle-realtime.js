(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeTowerBattleRealtime=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const EXCHANGE_MS=1800,COOLDOWN_MS=7000,SHIELD_MS=3000,EMP_MS=2600,VOLLEY_MS=2100,MAX_DURATION_MS=25200;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const numeric=(n,fallback=0)=>Number.isFinite(Number(n))?Number(n):fallback;
 function createState(now=Date.now()){
  const time=numeric(now,Date.now());
  return {
   status:"active",winnerSide:null,startedAt:time,nextExchangeAt:time+EXCHANGE_MS,exchangeIndex:0,
   hp:{player:100,opponent:100},
   cooldowns:{player:{volley:0,shield:0,emp:0},opponent:{volley:0,shield:0,emp:0}},
   effects:{player:{shieldUntil:0,volleyUntil:0,empUntil:0},opponent:{shieldUntil:0,volleyUntil:0,empUntil:0}},
   lastExchange:null,lastAbility:null,abilitySeq:0,finishedAt:0
  };
 }
 function damageFor(attacker,defender){
  const ratio=clamp(numeric(attacker&&attacker.attack,100)/Math.max(1,numeric(defender&&defender.defense,100)),.72,1.35);
  return clamp(9*ratio,6.6,12.15);
 }
 function useAbility(state,side,ability,now=Date.now()){
  if(!state||state.status!=="active"||!(side==="player"||side==="opponent")||!["volley","shield","emp"].includes(ability))return {ok:false,reason:"invalid"};
  const time=numeric(now,Date.now()),ready=numeric(state.cooldowns?.[side]?.[ability],0);
  if(time<ready)return {ok:false,reason:"cooldown",readyAt:ready};
  const own=state.effects[side],enemy=state.effects[side==="player"?"opponent":"player"];
  if(ability==="volley")own.volleyUntil=time+VOLLEY_MS;
  if(ability==="shield")own.shieldUntil=time+SHIELD_MS;
  if(ability==="emp"){enemy.empUntil=time+EMP_MS;enemy.shieldUntil=0;}
  state.cooldowns[side][ability]=time+COOLDOWN_MS;
  state.abilitySeq=(state.abilitySeq||0)+1;
  state.lastAbility={side,ability,at:time,seq:state.abilitySeq};
  return {ok:true,state};
 }
 function applyShield(incoming,shielded){
  if(!shielded)return {damage:incoming,reflected:0};
  const absorbed=incoming*.8;
  return {damage:incoming-absorbed,reflected:absorbed*.18};
 }
 function step(state,playerPower,opponentPower,now=Date.now(),rng=Math.random){
  if(!state||state.status!=="active")return state;
  const time=numeric(now,Date.now()),random=typeof rng==="function"?rng:Math.random;
  let guard=0;
  while(state.status==="active"&&time>=state.nextExchangeAt&&guard++<16){
   const at=state.nextExchangeAt,player=state.effects.player,opponent=state.effects.opponent;
   const playerCrit=random()<.09,opponentCrit=random()<.09;
   let playerRaw=damageFor(playerPower,opponentPower)*(player.volleyUntil>at?1.72:1)*(playerCrit?1.18:1);
   let opponentRaw=damageFor(opponentPower,playerPower)*(opponent.volleyUntil>at?1.72:1)*(opponentCrit?1.18:1);
   if(player.empUntil>at)playerRaw*=.52;
   if(opponent.empUntil>at)opponentRaw*=.52;
   const toOpponent=applyShield(playerRaw,opponent.shieldUntil>at);
   const toPlayer=applyShield(opponentRaw,player.shieldUntil>at);
   const damagePlayer=toPlayer.damage+toOpponent.reflected;
   const damageOpponent=toOpponent.damage+toPlayer.reflected;
   const oldPlayer=state.hp.player,oldOpponent=state.hp.opponent;
   state.hp.player=clamp(oldPlayer-damagePlayer,0,100);
   state.hp.opponent=clamp(oldOpponent-damageOpponent,0,100);
   state.exchangeIndex++;
   state.lastExchange={
    index:state.exchangeIndex,at,playerDamageToOpponent:damageOpponent,opponentDamageToPlayer:damagePlayer,
    playerRawDamage:playerRaw,opponentRawDamage:opponentRaw,playerCritical:playerCrit,opponentCritical:opponentCrit,
    playerShielded:opponent.shieldUntil>at,opponentShielded:player.shieldUntil>at
   };
   state.nextExchangeAt+=EXCHANGE_MS;
   if(state.hp.player<=0||state.hp.opponent<=0){
    state.status="completed";
    state.winnerSide=state.hp.player===state.hp.opponent?"draw":state.hp.player>state.hp.opponent?"player":"opponent";
    state.finishedAt=at;
   }else if(at-state.startedAt>=MAX_DURATION_MS){
    state.status="completed";
    state.winnerSide=state.hp.player===state.hp.opponent?"draw":state.hp.player>state.hp.opponent?"player":"opponent";
    state.finishedAt=at;
   }
  }
  return state;
 }
 function snapshot(state){
  return Object.freeze({
   status:state.status,winnerSide:state.winnerSide,startedAt:state.startedAt,exchangeIndex:state.exchangeIndex,
   hp:Object.freeze({...state.hp}),
   cooldowns:Object.freeze({player:Object.freeze({...state.cooldowns.player}),opponent:Object.freeze({...state.cooldowns.opponent})}),
   effects:Object.freeze({player:Object.freeze({...state.effects.player}),opponent:Object.freeze({...state.effects.opponent})}),
   lastExchange:state.lastExchange?Object.freeze({...state.lastExchange}):null,
   lastAbility:state.lastAbility?Object.freeze({...state.lastAbility}):null,
   finishedAt:state.finishedAt
  });
 }
 return Object.freeze({version:1,EXCHANGE_MS,COOLDOWN_MS,SHIELD_MS,EMP_MS,VOLLEY_MS,MAX_DURATION_MS,createState,damageFor,useAbility,step,snapshot});
});