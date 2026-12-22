// Display-only approximate measurement: one sample per simulated second.
// Never writes money or shift results, and never estimates offline time.
const types=new Set(['slot','roulette','blackjack','poker','bar','seat']);
export function hallObservation(){
 const records=new Map();let carry=0;
 function sync(layout){
  const next=new Set(layout.filter(o=>types.has(o.type)).map(o=>o.id));
  for(const id of records.keys())if(!next.has(id))records.delete(id);
  for(const id of next)if(!records.has(id))records.set(id,{samples:0,capacityTotal:0,occupiedTotal:0});
  carry=0;
 }
 function advance(dt,read){
  if(!Number.isFinite(dt)||dt<=0||dt>.35)return;
  carry+=dt;if(carry+1e-8<1)return;carry=Math.max(0,carry-1);
  for(const [id,m] of records){
   const v=read(id);if(!v)continue;
   const capacity=v.type==='bar'?v.queue?.capacity:v.seats,used=v.type==='bar'?capacity-v.queue?.ready:v.occupied;
   if(!Number.isSafeInteger(capacity)||capacity<=0||!Number.isSafeInteger(used)||used<0||used>capacity)continue;
   // Nonworking physical dealer/counter positions do not qualify as seats.
   if(['bar','roulette','blackjack','poker'].includes(v.type)&&!v.worker)continue;
   m.samples++;m.capacityTotal+=capacity;m.occupiedTotal+=used;
  }
 }
 function view(id){
  const m=records.get(id);if(!m)return null;
  return {samples:m.samples,percent:m.capacityTotal?Math.round(m.occupiedTotal/m.capacityTotal*100):null};
 }
 return {sync,advance,view,break:()=>{carry=0}};
}
