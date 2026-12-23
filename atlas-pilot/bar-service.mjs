import {barMenu,drinkType,mixTime,sipTime} from "./bar-menu.mjs?v=ultra8-v9-mobile-safe1";
const MAX_QUEUE=2, WAIT_LIMIT=7.6;
// In-room simulated orders only. No economy, payment, gambling or persistence.
export function makeBarService(bars,totals={served:0,walked:0,assisted:0},training=()=>false){
 const duration=(ticket,helper=false)=>mixTime(ticket.drink,helper)/(training()?1.2:1);
 totals.menu??=Object.fromEntries(Object.keys(barMenu).map(k=>[k,0]));
 const queues=new Map(bars.map(id=>[id,[]])),helpers=new Map(),assignments=new Map();
 function find(id){for(const q of queues.values())for(const t of q)if(t.id===id)return t;return null;}
 function helper(id,bar,at){if(at)helpers.set(id,bar);else helpers.delete(id);}
 function enqueue(bar,id,drink="citrus"){
  const q=queues.get(bar);
  if(!q||q.length>=MAX_QUEUE||find(id))return null;
  const t={bar,id,drink:drinkType(drink),state:"wait",age:0,spent:0,server:null};q.push(t);return t;
 }
 function release(ticket,abandoned=false){
  if(!ticket||["gone","left"].includes(ticket.state))return false;
  const q=queues.get(ticket.bar),index=q?.indexOf(ticket)??-1;if(index<0)return false;
  if(assignments.get(ticket.server)===ticket)assignments.delete(ticket.server);
  q.splice(index,1);
  if(abandoned&&ticket.state!=="done"){ticket.state="left";totals.walked++;}
  else ticket.state="gone";
  return true;
 }
 function tick(dt){
  for(const [bar,q] of queues){
   for(const t of [...q]){
    t.age+=dt;
    if(t.state==="wait"&&t.age>WAIT_LIMIT){release(t,true);continue;}
    if(t.state==="mix"){
     t.spent+=dt;
     if(t.spent<duration(t,t.server!=="counter:"+bar))continue;
     assignments.delete(t.server);t.state="sip";t.spent=0;
     totals.served++;totals.menu[t.drink]=(totals.menu[t.drink]??0)+1;
     if(!String(t.server).startsWith("counter:"))totals.assisted++;
    }else if(t.state==="sip"){
     t.spent+=dt;if(t.spent>=sipTime(t.drink))t.state="done";
    }
   }
   const counter="counter:"+bar;
   const helperId=[...helpers].find(([,target])=>target===bar)?.[0];
   const making=assignments.get(counter);
   // An on-site waiter can carry the prepared drink to the patron. If
   // another ticket is already waiting, work the two orders in parallel.
   if(helperId&&!assignments.has(helperId)&&making&&making.spent>=.65&&!q.some(o=>o.state==="wait")){
    assignments.delete(counter);making.server=helperId;assignments.set(helperId,making);
   }
   for(const server of helperId?[counter,helperId]:[counter]){
    if(assignments.has(server))continue;
    const t=q.find(o=>o.state==="wait");
    if(t){t.state="mix";t.spent=0;t.server=server;assignments.set(server,t);}
   }

  }
 }
 function station(id){
  const q=queues.get(id);if(!q)return null;
  let waiting=0,mixing=0,drinking=0;for(const t of q){if(t.state==="wait")waiting++;else if(t.state==="mix")mixing++;else if(t.state==="sip")drinking++;}
  return {capacity:MAX_QUEUE,waiting,mixing,drinking,ready:MAX_QUEUE-q.length,helper:[...helpers.values()].includes(id),orders:q.map(t=>({drink:t.drink,state:t.state}))};
 }
 function snapshot(){
  const all=[...queues.values()].flat();
  return {bars:queues.size,capacity:MAX_QUEUE,waiting:all.filter(t=>t.state==="wait").length,
   mixing:all.filter(t=>t.state==="mix").length,drinking:all.filter(t=>t.state==="sip").length,
   counters:[...queues.keys()].map(id=>({id,...station(id)})),
   served:totals.served,walked:totals.walked,assisted:totals.assisted,menu:{...totals.menu},helpReady:helpers.size};
 }
 function delay(id){
  const q=queues.get(id);
  if(!q||q.length>=MAX_QUEUE)return Infinity;
  const t=q[0];if(!t||t.state==="sip"||t.state==="done")return 0;
  for(const bar of helpers.values())if(bar===id)return 0;
  return t.state==="wait"?duration(t):Math.max(0,duration(t,t.server!=="counter:"+id)-t.spent);
 }
 return {delay,enqueue,release,tick,helper,snapshot,station,divert(){totals.walked++;},assignment:id=>assignments.get(id)??null,
  hasSpace:id=>(queues.get(id)?.length??MAX_QUEUE)<MAX_QUEUE,
  demand:id=>queues.get(id)?.some(t=>t.state==="wait"||t.state==="mix"&&t.server==="counter:"+id)??false,
  serving:id=>assignments.get("counter:"+id)??null};
}
export function serviceMood(mood,kind,bonus=0){
 const value=Math.min(100,Math.max(0,mood.value+(kind==="served"?12+bonus:-8)));
 return {...mood,value,tone:value>=75?"happy":value>=50?"calm":value>=27?"tense":"angry"};
}
export function barFrontTiles(bounds,turn){
 const {x,y,w,h}=bounds;
 const range=(count,f)=>Array.from({length:count},(_,i)=>f(i));
 const cells=turn===0?range(w,i=>[x+i,y+h]):turn===2?range(w,i=>[x+i,y-1]):
  turn===1?range(h,i=>[x+w,y+i]):range(h,i=>[x-1,y+i]);
 return cells.sort((a,b)=>Math.hypot(a[0]+.5-x-w/2,a[1]+.5-y-h/2)-Math.hypot(b[0]+.5-x-w/2,b[1]+.5-y-h/2));
}
