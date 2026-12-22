// Display choreography only. This module has no game rules, RNG or wallet access.
export const scenicGames=Object.freeze({
 slot:{run:.66,reveal:2.14,react:3.34,farewell:6.25,end:8.10},
 roulette:{run:.80,reveal:4.20,react:4.84,farewell:7.02,end:8.68},
 blackjack:{run:.68,reveal:4.10,react:4.72,farewell:7.10,end:8.82},
});
export function scenicRound(type,guest,station,visit,seatSide=0,displayOutcome){
 const timing=scenicGames[type];if(!timing)return null;
 const outcome=displayOutcome??((guest+visit+station)%2?"win":"loss"),symbol=1+(station+guest+visit)%6;
 return {type,station,outcome,seatSide,timing,digits:outcome==="win"?[symbol,symbol,symbol]:[symbol,symbol%6+1,(symbol+1)%6+1]};
}
export function scenicBeat(round,t){
 const {run,reveal,react,farewell}=round.timing;
 if(t<run)return "ready";
 if(t<reveal)return round.type==="blackjack"?"deal":"play";
 if(t<react)return "study";
 if(t<farewell)return round.outcome;
 return "farewell";
}
export const easeUnit=x=>{const n=Math.max(0,Math.min(1,x));return n*n*(3-2*n);};
