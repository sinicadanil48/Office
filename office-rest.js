(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.OfficeRest=api;
})(typeof window==="object"?window:null,()=>{
 const appliances=new WeakMap(),seats=new WeakMap();
 const clamp=(n,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n));
 const POSES=new Set(["loungeTo","loungeEntering","loungeRest","loungeExiting","loungeReturning"]);
 const NEEDS=new Set(["coffee","foodmachine","watercooler"]);
 const footprintKey=o=>[o.x,o.y,Number(o.rot)||0].join("/");
 function join(machine,actor){
  if(!machine||!NEEDS.has(machine.type)||!actor)return null;
  let queue=appliances.get(machine);
  const position=footprintKey(machine);
  if(!queue||queue.position!==position){queue={position,tickets:[],conflictAt:0};appliances.set(machine,queue);}
  if(queue.tickets.length>=4||queue.tickets.some(t=>t.actor===actor))return null;
  const ticket={machine,actor,queue,wait:0};queue.tickets.push(ticket);return ticket;
 }
 const load=machine=>{const q=appliances.get(machine);return q?.position===footprintKey(machine)?q.tickets.length:0;};
 const current=t=>!!t&&appliances.get(t.machine)===t.queue&&t.queue.position===footprintKey(t.machine)&&t.queue.tickets.includes(t);
 const first=t=>current(t)&&t.queue.tickets[0]===t;
 function leave(t){if(!t)return;const a=t.queue.tickets,i=a.indexOf(t);if(i>=0)a.splice(i,1);}
 function stress(t,dt,now,near){
  if(!current(t)||first(t)||!(dt>0))return null;
  t.wait+=dt;
  const actor=t.actor;
  if(t.wait<3)return null;
  actor.stress=clamp(actor.stress+dt*1.35);
  actor.mood=clamp(actor.mood-dt*.42);
  if(t.wait<10||actor.stress<42||actor.conflictCooldown>0||t.queue.conflictAt>now)return null;
  const prev=t.queue.tickets[t.queue.tickets.indexOf(t)-1]?.actor;
  if(!prev||prev.conflictCooldown>0||!near(prev))return null;
  t.queue.conflictAt=now+35000;
  for(const [a,b] of [[actor,prev],[prev,actor]]){
   a.stress=clamp(a.stress+7);a.mood=clamp(a.mood-8);a.conflictCooldown=45;
   const key=(!b.stationHome&&b.object?.id)||b._restRelationId||b._navActorId||b.object?.id||b.object?.type;
   const relationships=a.relations??(a.relations={});
   if(key)relationships[key]=clamp((Number(relationships[key])||0)-8,-50,100);
  }
  return prev;
 }
 function claimSeat(obj,index,actor){
  const key=footprintKey(obj);
  let group=seats.get(obj);
  if(!group||group.key!==key){group={key,spots:new Map()};seats.set(obj,group);}
  if(group.spots.has(index))return null;
  const seat={obj,index,actor,group};group.spots.set(index,seat);return seat;
 }
 const ownsSeat=s=>!!s&&seats.get(s.obj)===s.group&&s.group.key===footprintKey(s.obj)&&s.group.spots.get(s.index)===s;
 // Accessories may serve more than one sofa. Keep leases on the physical
 // objects, outside the persisted layout and independent of the seat index.
 const screens=new WeakMap(),pads=new WeakMap();
 function nearby(layout,sofa,type){
  if(sofa?.type!=="lounge_sofa")return [];
  const distance=o=>Math.hypot(o.x-sofa.x,o.y-sofa.y);
  return layout.filter(o=>o.type===type&&distance(o)<=3).sort((a,b)=>distance(a)-distance(b));
 }
 function loungeSet(layout,sofa){
  if(sofa?.type!=="lounge_sofa")return false;
  const near=type=>(layout||[]).some(o=>o.type===type&&Math.hypot(o.x-sofa.x,o.y-sofa.y)<=3);
  return near("lounge_tv")&&near("lounge_console");
 }
 function reserveGame(claim,layout){
  if(!ownsSeat(claim)||claim.game)return false;
  const tv=nearby(layout,claim.obj,"lounge_tv")[0];
  const consoleObj=nearby(layout,claim.obj,"lounge_console").find(o=>!pads.get(o)?.every(Boolean));
  if(!tv||!consoleObj)return false;
  const screen=screens.get(tv)||{on:false,players:new Set()};
  const slots=pads.get(consoleObj)||[null,null],index=slots.indexOf(null);
  const game={tv,consoleObj,screen,slots,index,held:false,tvKey:footprintKey(tv),consoleKey:footprintKey(consoleObj)};
  screens.set(tv,screen);screen.players.add(game);
  pads.set(consoleObj,slots);slots[index]=game;
  claim.game=game;
  return true;
 }
 function activeSeat(s,layout){
  if(!ownsSeat(s)||!layout.includes(s.obj))return false;
  const g=s.game;
  return !g||layout.includes(g.tv)&&layout.includes(g.consoleObj)&&
   footprintKey(g.tv)===g.tvKey&&footprintKey(g.consoleObj)===g.consoleKey;
 }
 // Ordered membership transfers the switch-on duty if the leader leaves.
 function gameStep(g){
  if(!g||g.held)return "seat";
  if(g.screen.on)return "pad";
  return g.screen.players.values().next().value===g?"tv":"wait";
 }
 function freeSeat(s){
  if(!s||s.group.spots.get(s.index)!==s)return;
  s.group.spots.delete(s.index);
  const g=s.game;
  if(!g)return;
  g.slots[g.index]=null;g.held=false;
  g.screen.players.delete(g);
  if(!g.screen.players.size)g.screen.on=false;
 }
 function restEffect(layout,item){
  if(item?.type==="lounge_pod")return {energy:25,mood:12,stress:25};
  return loungeSet(layout,item)?{energy:28,mood:24,stress:32}:{energy:20,mood:13,stress:18};
 }
 function applyRest(actor,bonus){
  actor.energy=clamp(actor.energy+bonus.energy);
  actor.mood=clamp(actor.mood+bonus.mood);
  actor.stress=clamp(actor.stress-bonus.stress);
 }
 // Animation and reservations are scene-local; needs belong to the saved worker.
 const STATS=["energy","hunger","thirst","mood","stress","social","socialCooldown","conflictCooldown","needStep","needsTimer"];
 function stationState(owner,slot){
  const sim=owner?.restStates?.[slot];
  if(!sim||typeof sim!=="object")return {};
  return {...sim,relations:{...sim.relations}};
 }
 function saveStationState(owner,slot,actor){
  if(!owner)return;
  if(!owner.restStates||typeof owner.restStates!=="object"||Array.isArray(owner.restStates))owner.restStates={};
  const sim=owner.restStates[slot]??(owner.restStates[slot]={});
  for(const key of STATS)if(Number.isFinite(actor[key]))sim[key]=actor[key];
  sim.relations=actor.relations;
 }
 const coffeeEnergy=24;
 return {POSES,join,load,current,first,leave,stress,claimSeat,ownsSeat,freeSeat,activeSeat,reserveGame,gameStep,loungeSet,restEffect,applyRest,stationState,saveStationState,coffeeEnergy};
});
