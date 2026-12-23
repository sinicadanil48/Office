// Presentation only. Pending intents are never merged into confirmed halls,
// wallets, guest routing, income, pricing, or command payloads.
const pending=entries=>(entries??[]).filter(item=>!item.confirmed);
export const pendingCount=entries=>pending(entries).length;
export function atlasPendingVisuals(entries,layout){
 const out=[];
 for(const item of pending(entries)){
  const a=item.action;
  if(a.kind==='build'||a.kind==='move')out.push({key:item.signature,kind:a.kind,type:a.type,id:a.id,x:a.x,y:a.y,turn:a.turn});
  else if(a.kind==='sell'){const o=layout.find(o=>o.id===a.id);if(o)out.push({key:item.signature,kind:'sell',id:o.id,type:o.type,x:o.x,y:o.y,turn:o.turn});}
 }
 return out;
}
export function hospitalityPendingVisuals(entries,hall){
 if(!hall)return [];
 const out=[];
 for(const item of pending(entries)){
  const a=item.action;
  let group,at,type;
  if(['build','move','sell'].includes(a.kind)){group='room';at=a.at;type=a.kind==='build'?a.type:hall.rooms?.[a.kind==='move'?a.from:a.at]?.t;}
  else if(['equipment','moveEquipment','sellEquipment'].includes(a.kind)){group='equipment';at=a.slot;type=a.kind==='equipment'?a.type:hall.equipment?.[a.kind==='moveEquipment'?a.from:a.slot]?.t;}
  else if(['lobby','moveLobby','sellLobby'].includes(a.kind)){group='lobby';at=a.slot;type=a.kind==='lobby'?a.type:hall.lobby?.[a.kind==='moveLobby'?a.from:a.slot]?.t;}
  else if(['decor','moveDecor','sellDecor'].includes(a.kind)){group='decor';at=a.slot;type=a.kind==='decor'?a.type:hall.decor?.[a.kind==='moveDecor'?a.from:a.slot]?.t;}
  else continue;
  if(Number.isInteger(at)&&Number.isInteger(type))out.push({key:item.signature,kind:a.kind,group,at,type});
 }
 return out;
}
export const isSale=kind=>kind==='sell'||String(kind).startsWith('sell');
// Preserve unchanged confirmed model identities. Replacement and disposal are
// supplied by the renderer; this helper does not know the wallet or game rules.
export function reconcileAtlasModels(current,layout,{create,remove,keep=()=>{}}){
 const remaining=new Map(current),next=new Map();
 for(const object of layout){
  const key=JSON.stringify([object.id,object.type,object.x,object.y,object.turn]);
  const old=remaining.get(object.id);remaining.delete(object.id);
  if(old?.key===key){keep(old.model,object);next.set(object.id,old);}
  else{if(old)remove(old.model);next.set(object.id,{key,model:create(object)});}
 }
 for(const old of remaining.values())remove(old.model);
 return next;
}
// Defer expensive UI work until the browser has had a chance to paint the
// immediate visual acknowledgement. New contexts supersede older callbacks.
export function afterPaint(run,raf=callback=>globalThis.requestAnimationFrame(callback),cancel=id=>globalThis.cancelAnimationFrame(id)){
 let frame=0,version=0;
 function clear(){version++;if(frame)cancel(frame);frame=0;}
 return {schedule(){clear();const ticket=version;frame=raf(()=>{if(ticket!==version)return;frame=raf(()=>{frame=0;if(ticket===version)run();});});},clear};
}
