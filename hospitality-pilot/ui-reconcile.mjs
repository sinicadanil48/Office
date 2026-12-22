const clone=structuredClone;
function mergeObject(target,source,keep=[]){
 for(const k of Object.keys(target))if(!Object.hasOwn(source,k)&&!keep.includes(k))delete target[k];
 for(const [k,v] of Object.entries(source))if(!keep.includes(k))target[k]=clone(v);
 return target;
}
function byKey(old,next,key,merge){
 const found=new Map((old??[]).map(o=>[key(o),o]));
 return next.map(o=>{const prev=found.get(key(o));return prev?merge(prev,o):clone(o)});
}
function indexed(old,next){
 return next.map((o,i)=>o==null?null:old?.[i]&&old[i].t===o.t?mergeObject(old[i],o):clone(o))
}
function mergeGuest(old,next){
 const partner=old.partner;
 mergeObject(old,next,['partner']);
 if(next.partner)old.partner=partner?mergeObject(partner,next.partner):clone(next.partner);else delete old.partner;
 return old
}
// Keep models attached to the same live entity when their canonical identity
// survives reconciliation. The local clone may predict motion; its numbers
// and mutations are never submitted to the authoritative transport.
export function reconcileHall(old,next){
 if(!old||old.h!==next.h)return clone(next);
 const keep=['rooms','crew','guests','decor','equipment','lobby','supplier'];
 mergeObject(old,next,keep);
 old.rooms=indexed(old.rooms,next.rooms);
 old.crew=byKey(old.crew,next.crew,o=>o.j+':'+o.n,mergeObject);
 old.guests=byKey(old.guests,next.guests,o=>o.id,mergeGuest);
 for(const k of ['decor','equipment','lobby'])if(Array.isArray(next[k]))old[k]=indexed(old[k],next[k]);else delete old[k];
 if(next.supplier)old.supplier=old.supplier?mergeObject(old.supplier,next.supplier):clone(next.supplier);else delete old.supplier;
 return old
}
