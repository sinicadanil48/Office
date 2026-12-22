// One transport operation at a time. UI may continue browsing or queue
// independent, explicit intentions, but cannot replay a stale target or debit
// optimistically. Resource locks are held until the receipt resolves.
export function actionQueue(run,{change=()=>{},limit=8}={}){
 let active=null,waiting=[],scheduled=false,waiters=[];
 const entries=()=>[...(active?[active]:[]),...waiting];
 const conflicts=(a,b)=>a.includes('*')||b.includes('*')||a.some(k=>b.includes(k));
 const blocked=keys=>entries().some(e=>!e.confirmed&&conflicts(keys,e.keys));
 const idle=()=>entries().length?new Promise(r=>waiters.push(r)):Promise.resolve();
 function changed(){try{change(entries())}catch(error){console.warn("Pending indicator",error)}if(!entries().length){const list=waiters;waiters=[];for(const done of list)done()}}
 function pump(){if(active||scheduled||!waiting.length)return;scheduled=true;queueMicrotask(async()=>{
  scheduled=false;if(active||!waiting.length)return;
  active=waiting.shift();const item=active;
  try{item.resolve(await run(item))}catch(error){item.resolve({ok:false,reason:'uncertain',error});cancelWaiting('uncertain')}
  finally{active=null;changed();pump()}
 })}
 function submit(action,keys,context=null){
  const copy=structuredClone(action),signature=JSON.stringify(copy,Object.keys(copy).sort()),all=entries();
  if(all.some(e=>e.signature===signature)||blocked(keys)||all.length>=limit)return {accepted:false,promise:Promise.resolve({ok:false,reason:'pending'})};
  let resolve;const promise=new Promise(r=>resolve=r);
  waiting.push({action:copy,keys:[...keys],context,signature,resolve});changed();pump();return {accepted:true,promise};
 }
 function cancelWaiting(reason='cancelled'){const old=waiting;waiting=[];for(const e of old)e.resolve({ok:false,reason});changed()}
 return {submit,blocked,entries,idle,cancelWaiting};
}
export function hospitalityKeys(a){
 const k=a.kind;
 if(['build','sell','fit','unfit','reserve','reserveWindow','reserveParty','cancelBooking','renovate','express'].includes(k))return ['room:'+a.at];
 if(k==='eventReserve')return ['event','room:'+a.at];
 if(k==='eventCancel')return ['event'];
 if(k==='move')return ['room:'+a.from,'room:'+a.at];
 if(['equipment','sellEquipment','moveEquipment'].includes(k))return [...(k==='moveEquipment'?['equipment:'+a.from]:[]),'equipment:'+a.slot];
 if(['lobby','sellLobby','moveLobby'].includes(k))return [...(k==='moveLobby'?['lobby:'+a.from]:[]),'lobby:'+a.slot];
 if(['decor','sellDecor','moveDecor'].includes(k))return [...(k==='moveDecor'?['decor:'+a.from]:[]),'decor:'+a.slot];
 if(['hire','train'].includes(k))return ['crew:'+a.role];
 if(['restock','roomStock'].includes(k))return ['stock:'+a.item];
 if(['help','extra'].includes(k))return ['guest:'+a.guest];
 if(k==='tariff')return ['tariff:'+a.item];
 if(k==='menu')return ['menu:'+a.item];
 if(k==='wholesale')return ['stock:0','stock:1','stock:2','stock:3'];
 if(['admissions','auto','roomAuto','special','hallTheme'].includes(k))return [k];
 if(['contractTake','contractCancel','contractClaim'].includes(k))return ['contract'];
 // Toggle/menu/expand/wholesale and shift-like changes read hall-wide state.
 // Do not queue against another pending mutation where their meaning changes.
 return ['*'];
}
export function hospitalityTarget(hall,keys){
 return keys.map(k=>{const [group,raw]=k.split(':'),i=Number(raw),list=group==='room'?hall?.rooms:hall?.[group];
  if(['room','equipment','lobby','decor'].includes(group)){const entry=list?.[i];return entry?[entry.t,entry.paid??null,entry.upgrade??0]:null;}
  if(group==='guest')return !!hall?.guests?.some(g=>g.id===i);
  if(group==='crew')return [hall?.crew?.filter(w=>w.j===i).length??0,hall?.training?.[i]??null];
  return null;});
}
export function atlasKeys(a,bounds){
 if(['build','move'].includes(a.kind)){
  const {w,h}=bounds(a),keys=[];for(let x=a.x;x<a.x+w;x++)for(let y=a.y;y<a.y+h;y++)keys.push('cell:'+x+':'+y);
  if(a.kind==='move')keys.push('object:'+a.id);
  return keys;
 }
 if(a.kind==='sell')return ['object:'+a.id];
 if(['team','guard','theme'].includes(a.kind))return [a.kind];
 return ['*'];
}
export function atlasTarget(layout,a){if(!['move','sell','repair'].includes(a.kind))return null;const item=layout?.find(o=>o.id===a.id);return item?[item.id,item.type,item.x,item.y,item.turn]:null}
