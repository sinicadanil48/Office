// NPC behaviour only: outcomes, mood and temper never settle a player's round.
const sequences=[
 ["loss","loss","win","loss","win","loss","win","win"],
 ["win","loss","win","loss","loss","win","loss","win"],
 ["loss","loss","loss","win","loss","win","win","loss"],
 ["win","win","loss","win","loss","loss","loss","win"]
];
export function guestOutcome(ordinal,guest,round){
 const pattern=sequences[(Math.max(1,ordinal)-1+guest)%sequences.length];
 return pattern[round%pattern.length];
}
export function newGuestMood(guest){
 return {value:62+6*(guest%3),streak:0,rounds:0};
}
export function settleGuestMood(state,outcome){
 const win=outcome==="win";
 const streak=win?0:state.streak+1;
 const delta=win?19:streak>=2?-26:-19;
 const value=Math.min(100,Math.max(0,state.value+delta));
 const tone=value>=75?"happy":value>=50?"calm":value>=27?"tense":"angry";
 return {value,streak,tone,rounds:state.rounds+1,disturbance:!win&&streak>=2&&tone==="angry"};
}
