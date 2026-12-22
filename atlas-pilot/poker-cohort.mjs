// A cohort is selected on one synchronous scene snapshot. The route cache is
// deliberately scoped to this call only: no route survives guest movement,
// placement edits, reservations, or the next scan.
export function matchPokerCohort(item,guests,n,options,reserved,occupiedSeats,key,stats=null){
 let best=null,score=Infinity;
 const available=options.filter(slot=>!occupiedSeats.has(slot.key)),wanted=new Set(guests.filter(g=>g.wants(item))),cache=new Map();
 if(guests.length<n||available.length<n||!wanted.size)return null;
 function distance(m,chosen){
  const blockedTiles=chosen.filter(other=>other!==m).map(other=>key(...other.slot.tile)).sort((a,b)=>a-b);
  const k=JSON.stringify([m.slot.key,key(...m.slot.tile),blockedTiles]);let memo=cache.get(m.guest);
  if(!memo){memo=new Map();cache.set(m.guest,memo)}
  if(memo.has(k)){if(stats)stats.memoHits=(stats.memoHits||0)+1;return memo.get(k)}
  const blocked=new Set(reserved);for(const t of blockedTiles)blocked.add(t);
  const route=m.guest.route(item,m.slot,blocked),len=route.length;
  const result=len>0&&len<=17?len:Infinity;memo.set(k,result);
  if(stats)stats.routeCalls=(stats.routeCalls||0)+1;return result;
 }
 function search(chosen,start,hasWanted){
  if(chosen.length===n){
   if(!hasWanted)return;
   if(stats)stats.leaves=(stats.leaves||0)+1;
   let cost=0;
   for(const m of chosen){
    cost+=distance(m,chosen);
    // Every remaining valid route has positive length. Equal scores keep
    // the first original enumeration, so no later candidate can win.
    if(cost>=score||!Number.isFinite(cost))return;
   }
   score=cost;best=chosen.slice();return;
  }
  for(let i=start;i<=guests.length-(n-chosen.length);i++)for(const slot of available){
   if(chosen.some(m=>m.slot.key===slot.key||key(...m.slot.tile)===key(...slot.tile)))continue;
   search([...chosen,{guest:guests[i],slot}],i+1,hasWanted||wanted.has(guests[i]));
  }
 }
 search([],0,false);return best;
}
