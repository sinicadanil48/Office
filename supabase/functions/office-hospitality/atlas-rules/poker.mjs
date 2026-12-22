// A shared, autonomous staged table scene. These props never touch player
// money, odds, receipts, or actual game-result logic.
export const pokerPhases=[
 ["deal",3.0],["chips",2.5],["raise",2.4],["fold",2.2],
 ["reveal",3.0],["showdown",2.7],["result",2.2]
];
export function pokerTable(id){
 const seats=new Map(),members=new Map();let serial=0,waiting=0,hand=null;
 function join(slot,guest){
  if(![-1,0,1].includes(slot)||guest==null)return false;
  if(seats.has(slot))return seats.get(slot)===guest;
  if([...seats.values()].includes(guest))return false;
  seats.set(slot,guest);return true;
 }
 function leave(slot,guest){
  if(seats.get(slot)!==guest)return false;
  seats.delete(slot);
  // A forcibly interrupted actor must never leave a phantom member/result.
  // Normal guests leave only between complete hands.
  if(hand&&members.get(slot)===guest){hand=null;members.clear();waiting=0;}
  if(seats.size<2)waiting=0;
  return true;
 }
 // NPC cohorts reserve distinct chairs and join/leave as one transaction.
 function joinGroup(entries){
  if(seats.size||hand||entries.length<2||entries.length>3)return false;
  if(new Set(entries.map(e=>e.slot)).size!==entries.length||new Set(entries.map(e=>e.guest)).size!==entries.length||
     entries.some(e=>![-1,0,1].includes(e.slot)||e.guest==null))return false;
  for(const e of entries)seats.set(e.slot,e.guest);
  waiting=0;return true;
 }
 function leaveGroup(entries){
  for(const e of entries)if(seats.get(e.slot)===e.guest)seats.delete(e.slot);
  hand=null;members.clear();waiting=0;
 }
 function tick(dt){
  if(!hand){
   if(seats.size<2){waiting=0;return;}
   waiting+=dt;
   if(waiting<2.8)return;waiting=0;serial++;
   const ordered=[...seats].sort((a,b)=>a[0]-b[0]),active=ordered.map(([slot,guest])=>({slot,guest}));
   const winner=active[(serial+id)%active.length].slot,fold=active.length>=3?active.filter(o=>o.slot!==winner)[serial%2].slot:active.filter(o=>o.slot!==winner)[0].slot;
   const raise=active.find(o=>o.slot!==fold)?.slot??winner;
   hand={number:serial,time:0,active,winner,fold,raise};members.clear();
   for(const o of active)members.set(o.slot,o.guest);
   return;
  }
  hand.time+=dt;
  if(hand.time>=pokerPhases.reduce((n,[,t])=>n+t,0)){
   hand=null;members.clear();waiting=0;
  }
 }
 function view(){
  if(!hand)return {phase:"waiting",seats:[...seats.keys()],number:serial};
  let elapsed=hand.time,phase="result";
  for(const [name,duration] of pokerPhases){phase=name;if(elapsed<duration)break;elapsed-=duration;}
  return {...hand,phase,elapsed,seats:[...seats.keys()]};
 }
 function participant(slot,guest){
  const v=view();
  if(!hand||members.get(slot)!==guest||seats.get(slot)!==guest)return {phase:"waiting",number:serial,joined:false};
  const folded=slot===v.fold&&["reveal","showdown"].includes(v.phase);
  const action=folded?"wait":v.phase==="deal"?"study":v.phase==="chips"?"chips":v.phase==="raise"&&slot===v.raise?"raise":v.phase==="fold"&&slot===v.fold?"fold":v.phase==="result"?(v.winner===slot?"win":"loss"):v.phase==="reveal"||v.phase==="showdown"?"study":"wait";
  return {...v,joined:true,action,outcome:v.winner===slot?"win":"loss"};
 }
 return {id,join,leave,joinGroup,leaveGroup,tick,view,participant};
}
