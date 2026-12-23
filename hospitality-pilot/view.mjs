import {isSale} from "../property-pending-visuals.mjs?v=ultra8-feedback1";
import {propertyUltra,westWindows,markPropertyCasters} from "../property-ultra.mjs?v=ultra8-v9-mobile-safe1";
import {hallThemeId} from "./hall-themes.mjs?v=art4";
import {makeRenderer} from "./render.mjs?v=ultra8-v9-mobile-safe1"
import * as T from './three.module.js'
import {dish,mealAction,tray as breakfastTray} from "./food.mjs?v=ultra8-v9-mobile-safe1"
import {free} from './atelier.mjs?v=ultra8-v9-mobile-safe1'
import {createAtlasFigure} from './actors.mjs?v=ultra8-v9-mobile-safe1'
import {actorBatches} from './actor-batches.mjs?v=ultra8'
import {city,room,furniture,suitcase,service,guestAmenities,cafeAppliance,hotelFitting,hotelLobbySeat,wallDecor,tableReservationSign} from './models.mjs?v=ultra8-v9-mobile-safe1'
import {gestures} from './gestures.mjs?v=43'
import {spot,equipmentSpot,cafeEquipment,roomFittings,cleanPhase,hotelLobby,lobbySpot,hotelLobbyCatalog,readyPlates,decor,decorSpot,ENTRANCE_Z} from './engine.mjs?v=44'
// Fixed local transforms need not rebuild their matrix on every Three render.
// Moving parts (doors, animated dishes, and actor rigs) keep the normal path.
function lockLocal(node){node.updateMatrix();node.matrixAutoUpdate=false;return node}
function lockTree(node,animated=null){node.traverse(n=>{if(n!==animated)lockLocal(n)});return node}
export function sleepPosition(x,z,i,ground,sleep,side=0){
 const [cx,cz]=spot(i)
 return [x+(cx+.26+side-x)*sleep,ground+(1.02-ground)*sleep,z+(cz+.73-z)*sleep]
}
export function view(canvas,pick,shared=false,embedded=false){
 if(!globalThis.OfficeShaderArt.frameInterval)globalThis.OfficeShaderArt.setMode?.("balanced",false)
 const renderer=makeRenderer(canvas)
 renderer.outputColorSpace=T.SRGBColorSpace
 const camera=new T.OrthographicCamera(-10,10,10,-10,.05,160),scene=new T.Scene(),town=embedded?new T.Group():city(shared)
 const art=propertyUltra(T,scene,renderer,"hospitality");
 const pointer=new T.Vector3(),actors=new Map(),props=new Map(),machines=new Map(),lobbyProps=new Map(),decorProps=new Map(),ray=new T.Raycaster()
 scene.add(lockTree(town));lockLocal(scene)
 const canInstance=!renderer.software&&(renderer.capabilities?.isWebGL2||renderer.extensions?.has('ANGLE_instanced_arrays'));
 const bodies=canInstance?actorBatches(T,scene):null;if(bodies){scene.matrixWorldAutoUpdate=false;ray.layers.enable(1)}
 let cameraW=0,cameraH=0,cameraZoom=0,cameraTx=0,cameraTy=0,cameraX=NaN,cameraY=NaN,cameraSpan=NaN
 let hall,b,empty,label,plateGroup,pendingRoot,plateKey="",previewAt,previewType,ghost,ox=0,oy=0,oz=0,target=0,cityAll=false,wide=0,high=0,ratio=0,paused=false,dirty=true,dead=false,feedbackHold=false,feedbackFrame=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight,nextRatio=globalThis.OfficeShaderArt.pixelRatio(Math.min(devicePixelRatio||1,1.75));
  if(w>0&&h>0&&(w!==wide||h!==high||nextRatio!==ratio)){
   wide=w;high=h;ratio=nextRatio;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);dirty=true
  }
 }
 function focus(id){
  cityAll=id==='all';target=id==='casino'?28:id==='hotel'?14:cityAll?(shared?14:7):0;dirty=true
 }
 function reset(){control.reset()}
 function plan(i,t){
  if(previewAt===i&&previewType===t)return
  if(ghost){hall?.remove(ghost);free(ghost);ghost=null}
  previewAt=i;previewType=t;dirty=true
  if(i!=null&&b){
   const [x,z]=spot(i);ghost=furniture(b.h,t);ghost.position.set(x,.06,z);lockTree(ghost)
   ghost.traverse(m=>{if(m.material){m.material.color.setHex(0x99ffd5);m.material.opacity=.82;m.material.transparent=true}})
   hall.add(ghost)
  }
 }
 const pendingModels=new Map();
 function pendingVisuals(entries){
  if(!hall||!pendingRoot)return;
  // Do not block the first DOM acknowledgement with a room render.
  if(entries.some(o=>!pendingModels.has(o.key))){
   if(feedbackFrame)cancelAnimationFrame(feedbackFrame);feedbackHold=true;
   feedbackFrame=requestAnimationFrame(()=>{feedbackFrame=requestAnimationFrame(()=>{feedbackFrame=0;feedbackHold=false;dirty=true})});
  }
  const keys=new Set(entries.map(o=>o.key));
  for(const [key,root] of pendingModels)if(!keys.has(key)){pendingRoot.remove(root);free(root);pendingModels.delete(key);}
  for(const o of entries){
   if(pendingModels.has(o.key))continue;
   const sale=isSale(o.kind),root=new T.Group();
   const pos=o.group==="room"?spot(o.at):o.group==="equipment"?equipmentSpot(o.at):o.group==="lobby"?lobbySpot(o.at):decorSpot(o.at);
   const x=pos[0],z=o.group==="decor"?pos[2]:pos[1],y=o.group==="decor"?pos[1]:.07;
   const marker=new T.Mesh(new T.RingGeometry(o.group==="room"?1.17:.37,o.group==="room"?1.38:.48,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:sale?0xff6a69:0xffbd63,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide}));
   marker.position.set(x,y,z);marker.renderOrder=5;root.add(lockTree(marker));
   if(!sale&&o.group==="room"&&ghost&&previewAt===o.at&&previewType===o.type){root.add(ghost);ghost.traverse(m=>{if(m.material){m.material.opacity=.58;m.material.transparent=true;m.material.depthWrite=false}m.castShadow=false;m.receiveShadow=false});ghost=null;}
   pendingModels.set(o.key,root);pendingRoot.add(lockLocal(root));
  }
  dirty=true;
 }
 let artLayoutSignature="";
 function open(data,title){
  art.dispose();globalThis.OfficeShaderArt.clearRoomShadow();artLayoutSignature="";
  plan(null);if(hall){bodies?.clear();scene.remove(hall);free(hall);actors.clear();props.clear();machines.clear();lobbyProps.clear();decorProps.clear();pendingModels.clear();pendingRoot=null;hall=null}
  reset();b=data;town.visible=!data
  if(data){label=title;empty=!b.rooms.some(Boolean);hall=room(b.h,title,hallThemeId(b));lockTree(hall,hall.userData.entrance);plateGroup=lockLocal(new T.Group());pendingRoot=lockLocal(new T.Group());plateKey="";hall.add(plateGroup,pendingRoot);scene.add(hall);art.register(hall.userData.artFloor,hall,[-6.1,-5.3,12.2,10.6],westWindows(),[],[town,()=>ghost,pendingRoot])}
  else ox=target
 }
 function cameraSetup(){
  let w=wide,h=high,{zoom,tx,ty}=control.pose()
  let span=b?Math.max(17.6,15*w/h)/zoom:cityAll?Math.max(shared?42:28,(shared?29:19)*w/h):Math.max(target?13.4:10.6,(target?18:12.8)*w/h)
  let x=b?0:ox,z=0,y=b?.9:oy-(h>w&&!cityAll?span*.109:0)
  if(cameraW===w&&cameraH===h&&cameraZoom===zoom&&cameraTx===tx&&cameraTy===ty&&cameraX===x&&cameraY===y&&cameraSpan===span&&camera.userData.inside===!!b)return
  cameraW=w;cameraH=h;cameraZoom=zoom;cameraTx=tx;cameraTy=ty;cameraX=x;cameraY=y;cameraSpan=span;camera.userData.inside=!!b
  camera.left=-span/2;camera.right=span/2;camera.top=span*h/w/2;camera.bottom=-camera.top
  camera.updateProjectionMatrix()
  camera.position.set(x+(b?10:6),y+(b?23:24),z+(b?18:20));camera.lookAt(x,y,z)
  if(b){camera.translateX(tx);camera.translateY(ty)}
  camera.updateMatrixWorld()
 }
 function sync(elapsed){
  let artRootsChanged=false;
  // Leave the hall intact when any furniture changes. Only slot models are replaced.
  empty=!b.rooms.some(Boolean)
  const theme=hallThemeId(b);
  if(hall.userData.hallTheme!==theme){
   const replacement=room(b.h,label,theme),retired=new T.Group();lockTree(replacement,replacement.userData.entrance);
   for(const node of hall.userData.staticParts)retired.add(node);
   for(const node of replacement.userData.staticParts)hall.add(node);
   Object.assign(hall.userData,replacement.userData);free(retired);art.register(hall.userData.artFloor,hall,[-6.1,-5.3,12.2,10.6],westWindows(),[],[town,()=>ghost,pendingRoot]);
  }
  const guestsById=new Map(b.guests.map(g=>[g.id,g])),hotelSpots=b.h?b.rooms.flatMap((r,i)=>r?[spot(i)]:[]):[]
  const entrance=hall.userData.entrance
  if(entrance)entrance.rotation.y=Math.PI/2*Math.max(0,Math.min(1,b.entryDoor||0))
  function syncFittings(record,r){
   if(!b.h)return
   const fits=roomFittings(r),key=fits.map(o=>o?.t??'').join(',')
   if(key!==record.fitKey){free(record.fittings);record.fitKey=key;fits.forEach((fit,slot)=>{if(!fit)return;const m=hotelFitting(fit.t);m.position.set(fit.t===0?-1.03:1.31,fit.t===0?.93:.15,fit.t===0?-.08:.38);if(fit.t===0)m.rotation.y=Math.PI;record.fittings.add(lockTree(m))})}
   const guest=guestsById.get(r.busy),active=guest&&['stay','request','service','breakfast-wait','breakfast-deliver','breakfast-eat'].includes(guest.k)
   for(const m of record.fittings.children)if(m.userData.display){m.userData.display.forEach((v,i)=>v.visible=!!active&&i===Math.floor(b.time/2.5)%2)}
  }
  function syncMeals(record,r){
   if(b.h)return
   const occupant=guestsById.get(r.busy),g=occupant&&['eat','pay'].includes(occupant.k)?occupant:null,types=g?[g.product,...(g.partner?[g.secondProduct]:[]),...(g.extra&&Number.isInteger(g.extra.dish)?[g.extra.dish]:[])]:[],key=types.join(',')
   if(key!==record.mealKey){free(record.meals);record.mealKey=key;types.forEach((d,j)=>{if(!Number.isInteger(d))return;const m=dish(T,d);m.position.set(j===0?-.23:j===1?.23:0,1.035,j===2?.38:.10);record.meals.add(m)})}
   for(let j=0;j<record.meals.children.length;j++){
    const m=record.meals.children[j],phase=g?.k==='eat'&&j<(g.partner?2:1)?mealAction(types[j],g.t,j===1):null
    m.userData.item.visible=!(phase?.drink&&phase.hand)
    if(types[j]>=2)m.userData.item.scale.y=Math.max(.16,1-(phase?.elapsed??(g?.k==='pay'?13:0))*.06)
   }
  }
  function syncReservation(record,r){
   if(b.h)return;
   if(r.cafeReserved&&!record.reservedSign){const m=tableReservationSign();m.position.set(0,1.055,.26);record.node.add(lockTree(m));record.reservedSign=m}
   else if(!r.cafeReserved&&record.reservedSign){record.node.remove(record.reservedSign);free(record.reservedSign);record.reservedSign=null}
  }
  function syncBreakfast(record,r){
   if(!b.h)return;
   const g=guestsById.get(r.busy),active=g?.k==='breakfast-eat';
   if(active&&!record.breakfast){const meal=breakfastTray(T,2,0);meal.scale.setScalar(.9);meal.position.set(.38,.855,.18);record.node.add(lockTree(meal));record.breakfast=meal}
   else if(!active&&record.breakfast){record.node.remove(record.breakfast);free(record.breakfast);record.breakfast=null}
  }
  b.rooms.forEach((r,i)=>{
   let old=props.get(i)
   if(old&&r===old.r&&old.level===(r.upgrade||0)){
    if(old.door)old.door.position.x=-.65+.98*(r.door||0)
    if(r)old.extra.visible=!!(b.h&&r.dirty&&['waiting','travel','linen'].includes(cleanPhase(r)))
    syncMeals(old,r);syncFittings(old,r);syncBreakfast(old,r);syncReservation(old,r)
    if(old.amenities){
     const g=guestsById.get(r.busy)
     old.bag.visible=!!g&&['stay','request','service','breakfast-wait','breakfast-deliver','breakfast-eat'].includes(g.k);old.bag2.visible=!!(old.bag.visible&&g.partner)
     old.amenities.children.forEach((m,j)=>m.visible=!!g?.amenityDelivered&&g.requestType===j)
    }
    return
   }
   if(old){hall.remove(old.node);free(old.node);props.delete(i);artRootsChanged=true;art.dirty()}
   if(!r)return
   artRootsChanged=true;
   const node=new T.Group(),[x,z]=spot(i)
   node.position.set(x,0,z);lockLocal(node);let model=furniture(b.h,r.t,r.upgrade||0,false,i),door=model.userData.door;node.add(lockTree(model,door));if(door)door.position.x=-.65+.98*(r.door||0)
   let extra=service(b.h);extra.visible=!!(b.h&&r?.dirty&&['waiting','travel','linen'].includes(cleanPhase(r)));node.add(lockTree(extra))
   const meals=b.h?null:new T.Group(),fittings=b.h?new T.Group():null;if(meals)node.add(lockLocal(meals));if(fittings)node.add(lockLocal(fittings))
   const amenities=b.h?guestAmenities():null,bag=b.h?suitcase():null,bag2=b.h?suitcase():null
   if(amenities){
    let g=guestsById.get(r.busy)
    bag.scale.setScalar(.68);bag.position.set(-.77,.16,-.87);bag.visible=!!g&&['stay','request','service','breakfast-wait','breakfast-deliver','breakfast-eat'].includes(g.k)
    amenities.children.forEach((m,j)=>m.visible=!!g?.amenityDelivered&&g.requestType===j)
    bag2.scale.setScalar(.60);bag2.position.set(-.37,.16,-1.05);bag2.visible=!!(bag.visible&&g?.partner);node.add(lockTree(amenities),lockTree(bag),lockTree(bag2))
   }
   markPropertyCasters(node);art.dirty();hall.add(node);const record={node,artModel:model,r,extra,door,meals,mealKey:"",fittings,fitKey:"",amenities,bag,bag2,level:r.upgrade||0};props.set(i,record);syncMeals(record,r);syncFittings(record,r);syncBreakfast(record,r);syncReservation(record,r)
  })
  if(b.h)hotelLobby(b).forEach((item,i)=>{
   const old=lobbyProps.get(i);if(old?.item===item)return
   if(old){hall.remove(old.node);free(old.node);lobbyProps.delete(i)}
   if(item){const node=hotelLobbySeat(item.t),[x,z]=lobbySpot(i);node.position.set(x,0,z);markPropertyCasters(node);art.dirty();hall.add(lockTree(node));lobbyProps.set(i,{node,item})}
  })
  if(!b.h)cafeEquipment(b).forEach((item,i)=>{
   let prior=machines.get(i);if(prior?.item===item)return
   if(prior){hall.remove(prior.node);free(prior.node);machines.delete(i)}
   if(item){const node=cafeAppliance(item.t),[x,z]=equipmentSpot(i);node.position.set(x,0,z);markPropertyCasters(node);art.dirty();hall.add(lockTree(node));machines.set(i,{item,node})}
  })
  decor(b).forEach((item,i)=>{
   const previous=decorProps.get(i);if(previous?.item===item)return
   if(previous){hall.remove(previous.node);free(previous.node);decorProps.delete(i)}
   if(item){const node=wallDecor(item.t,b.h);node.position.set(...decorSpot(i));hall.add(lockTree(node));decorProps.set(i,{item,node})}
  })
  // Static geometry stamp excludes busy guests, meals, repair, timers and UI.
  // Replaced snapshot objects refresh references but same layout will not regenerate.
  const artSignature=(b.h?"hotel:":"cafe:")+b.rooms.map(r=>r?String(r.t)+"/"+(r.upgrade||0):"-").join(",")+"|"+(b.h?hotelLobby(b):cafeEquipment(b)).map(o=>o?.t??"-").join(",");
  if(artRootsChanged||artSignature!==artLayoutSignature){
   const points=b.rooms.flatMap((r,i)=>{if(!r)return [];const [x,z]=spot(i);return [[x,z,b.h?1.38:1.10,.9]]});
   globalThis.OfficeShaderArt.setRoom(b.h?"hotel":"cafe",points,[6.1,5.3]);
   if(!renderer.software)globalThis.OfficeShaderArt.setRoomShadow(T,[...props.values()].map(v=>v.artModel),[6.1,5.3],artSignature);
   artLayoutSignature=artSignature;
  }
  if(!b.h){
   const plates=readyPlates(b),key=JSON.stringify(plates)
   if(key!==plateKey){free(plateGroup);plateKey=key;for(const p of plates){p.dishes.forEach((item,j)=>{const a=dish(T,item);a.scale.setScalar(.78);a.position.set(p.x+(j-(p.dishes.length-1)/2)*.26,1.12,-3.24);plateGroup.add(lockTree(a))})}}
  }
  // Outside travel remains in the simulation for accurate door timings and queues.
  // Render only people that have crossed the actual entrance threshold: no floating on a removed exterior platform.
  const all=empty?[]:[...b.crew,...b.guests,...b.guests.flatMap(g=>g.partner?[g.partner]:[]),...b.rooms.flatMap(r=>r?.renovation?.worker?[r.renovation.worker]:[]),...(b.supplier?[b.supplier]:[])].filter(a=>a.z<=ENTRANCE_Z+.01)
  const present=new Set(all)
  actors.forEach((f,a)=>{if(!present.has(a)){bodies?.remove(f);hall.remove(f.group);free(f.group);actors.delete(a)}})
  for(let a of all){
   let f=actors.get(a)
   if(!f){
    const role=a.supplier?'courier':a.contractor?'repair':a.j==null?'guest':(b.h?['blackjack-dealer','maid','guard']:['bar','roulette-dealer','waiter'])[a.j]
    const appearance=a.contractor?32+a.room:a.j==null?a.id+(a.companion?13:0):a.j+a.n;f=createAtlasFigure(T,role,appearance);actors.set(a,f);markPropertyCasters(f.group);hall.add(f.group);bodies?.add(f,role,appearance)
    f.group.scale.setScalar(.92);f.turn=a.a;f.sit=0;f.rest=0
    if(b.h&&!a.contractor&&(a.j===2||a.j==null)){
     f.bag=suitcase();f.bag.position.set(.32,0,0);f.bag.scale.setScalar(.78);f.group.add(f.bag)
    }
   }
   let g=a.j==null&&!a.companion?a:guestsById.get(a.id),walk=a.path.length>0,k=a.companion?g?.k:a.k
   if(f.bag)f.bag.visible=a.j===2?g?.k==='carry':['line','check','leave','out','exit'].includes(a.companion?g?.k:a.k)
   const breakfastSeat=b.h&&!walk&&!a.companion&&a.j==null&&k==='breakfast-eat';
   const rest=b.h&&a.j==null&&a.i>=0&&!walk&&(['stay','service','request','breakfast-wait','breakfast-deliver'].includes(k)||a.companion&&k==='breakfast-eat')
   // Real render-time blend keeps getting into and out of bed legible, regardless of simulation speed.
   f.rest=Math.max(0,Math.min(1,f.rest+(rest?1:-1)*elapsed/0.75))
   const sleep=f.rest*f.rest*(3-2*f.rest)
   const lobbySit=b.h&&!walk&&a.j==null&&a.k==='line'&&a.lounge?.phase==='sit'
   const seat=breakfastSeat||lobbySit||!walk&&!b.h&&['ticket','cook','ready','pickup','deliver','eat','pay'].includes(k)
   let angle=walk?a.a:breakfastSeat?Math.PI/2:lobbySit?0:k==='line'||k==='order'||k==='check'||k==='out'?Math.PI:a.j!=null?(a.z>-2?2.15:0):b.h&&seat?-1.57:a.a
   if(sleep>.01)angle+=Math.atan2(Math.sin(-angle),Math.cos(-angle))*sleep
   f.turn+=Math.atan2(Math.sin(angle-f.turn),Math.cos(angle-f.turn))*.4
   f.group.rotation.set(-Math.PI/2*sleep,f.turn,0,'YXZ')
   const ground=b.h&&hotelSpots.some(([x,z])=>Math.abs(a.z-z)<1.4&&a.x>x-1.1&&a.x<x+1.53)?.15:.03
   if(sleep>0&&a.i>=0){
    // Pillow is at -Z; feet aim toward +Z. Position above the actual bed surface (.78).
    f.group.position.set(...sleepPosition(a.x,a.z,a.i,ground,sleep,g?.partner?(a.companion?.33:-.33):0))
   }else f.group.position.set(a.x,ground,a.z)
   f.sit+=(Number(seat)-f.sit)*.34
   const cleanup=b.h&&a.j===1&&a.id<0?cleanPhase(b.rooms[-1-a.id]):null
   const task=a.supplier?(a.phase==='leave'?null:a.phase==='unloading'?'unload':'crate'):a.contractor?(b.rooms[a.room]?.renovation?.phase==='work'?'repair':null):a.j==null||!a.id?null:b.h&&a.j===2&&g?.k==='breakfast-deliver'?'breakfast':b.h&&a.j===1&&g?.k==='service'?'amenity:'+(g.requestType??0):cleanup?(walk||cleanup==='linen'||cleanup==='travel'?'linen':cleanup==='inspect'?'inspect':'clean'):!b.h&&a.j===2&&['pickup','deliver'].includes(g?.k)?'tray':walk?null:
    a.id<0||g?.k==='service'?'clean':g?.k==='cook'?'cook':g?.k==='check'||g?.k==='out'?'key':null
   if(task==='repair')f.group.rotation.y=1.7+.17*Math.sin(b.time*3)
   if(task==='clean')f.group.rotation.y=1.7+.18*Math.sin(b.time*4)
   if(!walk&&task==='linen')f.group.rotation.y=1.4+.22*Math.sin(b.time*3)
   if(!walk&&task==='inspect')f.group.rotation.y=1.7+.11*Math.sin(b.time*2)
   if(task==='cook')f.group.rotation.y=a.j===0?(a.n?-.35:.55):.07
   f.pose(b.time*1.15+(a.j??a.id)*.8,walk,f.sit,lobbySit?(hotelLobbyCatalog[hotelLobby(b)[a.lounge.slot]?.t]?.[6]??.45):b.h?.66:.54,a.j!=null&&a.id!==0&&!walk?1:0,
    sleep>0?{sleep,pair:!!g?.partner}:breakfastSeat?mealAction(2,13-(4-g.t),false):k==='eat'?mealAction(a.companion?g?.secondProduct:g?.product,g?.t,!!a.companion):task?{task,first:g?.k==='pickup'?g.pickup?.picked[0]:g?.product,second:g?.k==='pickup'?g.pickup?.picked[1]:g?.partner?g.secondProduct:null,extra:g?.k==='pickup'?g.pickup?.picked[2]:g?.extra?.dish}:null)
  }
 }
 let last=0,count=0,since=0,fps=0
 function draw(now){
  if(dead||feedbackHold||document.hidden||now-last<(globalThis.OfficeShaderArt.frameInterval?.(renderer.software?55:31)??(renderer.software?55:31))-.5)return
  if(!canvas.clientWidth||!canvas.clientHeight)return
  resize()
  if(!wide||!high||!dirty&&(!b||paused||!b.rooms.some(Boolean)&&!b.guests.length))return
  let elapsed=Math.min(.12,Math.max(.016,(now-last)/1000));last=now;dirty=false
  if(!b){
   const y=cityAll?2:target===28?2.45:target?4.2:1.18
   ox+=(target-ox)*.18;oy+=(y-oy)*.18;dirty=Math.abs(ox-target)+Math.abs(oy-y)>.012
  }else sync(elapsed)
  cameraSetup();if(bodies){scene.updateMatrixWorld();bodies.flush(camera)}art.before(now,!!b);renderer.render(scene,camera)
  count++
  if(now-since>=1000){fps=Math.round(count*1000/(now-since));count=0;since=now}
  return true
 }
 const screen=(x,y,z)=>{let p=pointer.set(x,y,z).project(camera);return [(p.x+1)*wide/2,(1-p.y)*high/2]}
 // Project the real animated model, not an unrelated map pin. Sleeping
 // characters' badges stay above the pillow rather than floating at standing height.
 const actorScreen=g=>{
  const f=actors.get(g);if(!f)return null
  const p=f.group.position,dy=1.77-1.10*f.rest-.28*f.sit
  return screen(p.x,p.y+dy,p.z-.08)
 }
 const control=gestures(canvas.parentElement,(x,y)=>{
  if(!wide||!high)return
  cameraSetup()
  if(b){
   for(const p of canvas.parentElement.querySelectorAll('#pins button')){
    if(Math.abs(p.offsetLeft-x)<=p.offsetWidth/2&&Math.abs(p.offsetTop-y)<=p.offsetHeight/2){pick('pin',Number(p.id.slice(3)));return}
   }
  }
  ray.setFromCamera(new T.Vector2(x/wide*2-1,1-y/high*2),camera)
  if(!b){
   const m=town.children.filter(n=>n.userData.cityPropertyId).find(m=>ray.intersectObject(m,true).length)
   if(m)pick('city',m.userData.cityPropertyId)
   return
  }
  const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
  if(hit)for(let i=0;i<6;i++){
   const [cx,cz]=spot(i)
   if(Math.abs(hit.x-cx)<1.6&&Math.abs(hit.z-cz)<1.53&&pick('floor',i))return
  }
  for(let [a,f] of actors)if(ray.intersectObject(f.group,true).length){a.supplier?pick('prices',0):a.contractor?pick('slot',a.room):pick(a.j==null?'guest':'crew',a.id);return}
  for(let [i,p] of props)if(ray.intersectObject(p.node,true).length){pick('slot',i);return}
  for(let [i,p] of machines)if(ray.intersectObject(p.node,true).length){pick('equipment',i);return}
  for(let [i,p] of lobbyProps)if(ray.intersectObject(p.node,true).length){pick('lobby',i);return}
  for(let [i,p] of decorProps)if(ray.intersectObject(p.node,true).length){pick('decor',i);return}
 },()=>{dirty=true})
 function dispose(){if(dead)return;dead=true;globalThis.OfficeShaderArt.clearRoomShadow();if(feedbackFrame)cancelAnimationFrame(feedbackFrame);feedbackFrame=0;art.dispose();try{control.dispose();bodies?.dispose();free(scene)}finally{actors.clear();props.clear();machines.clear();lobbyProps.clear();decorProps.clear();pendingModels.clear();b=hall=ghost=plateGroup=pendingRoot=null;releaseRenderer(renderer)}}
 return {draw,focus,open,screen,actorScreen,reset,plan,pendingVisuals,dispose,pause:v=>{paused=v;dirty=true},fps:()=>performance.now()-last>1000?0:fps,software:renderer.software,refresh:()=>dirty=true}
}
// Render the same full model into each card with a single reusable context.
let preview,previewTimer=0;const cardCache=new Map()
function releaseRenderer(r){if(!r)return;try{r.dispose?.()}finally{r.forceContextLoss?.()}}
function suspendPreview(){clearTimeout(previewTimer);previewTimer=0;if(preview){releaseRenderer(preview);preview=null}}
export function disposePreview(){cardCache.clear();suspendPreview()}
export function card(canvas,h,t,appliance=false){
 const key=JSON.stringify([h,t,appliance]);canvas.width=234;canvas.height=190;
 const prior=cardCache.get(key);if(prior){canvas.getContext('2d').drawImage(prior,0,0);return}
 preview??=makeRenderer()
 // Static card bitmaps remain cached after releasing the second GPU context.
 // A later catalog miss lazily creates it again, without affecting the scene.
 clearTimeout(previewTimer);previewTimer=setTimeout(suspendPreview,3500)
 preview.setSize(234,190,false);preview.outputColorSpace=T.SRGBColorSpace
 let scene=new T.Scene(),node=appliance==='decor'?wallDecor(t,h):appliance==='lobby'?hotelLobbySeat(t):appliance==='hotel'?hotelFitting(t):appliance?cafeAppliance(t):furniture(h,t),r=appliance==='decor'?.86:appliance==='lobby'?1.5:appliance==='hotel'?.96:appliance?2.16:h?2.72:1.72
 let cam=new T.OrthographicCamera(-r,r,r*.81,-r*.81,.1,40)
 if(appliance==='decor'){cam.position.set(1.7,1.05,6);cam.lookAt(0,0,0)}else{cam.position.set(appliance==='hotel'?-4:4,5,7);cam.lookAt(0,appliance==='lobby'?.5:appliance==='hotel'?.5:appliance?.93:.64,0)}if(appliance==='hotel'&&node.userData.display)node.userData.display[0].visible=true;scene.add(node)
 preview.render(scene,cam);const copy=document.createElement('canvas');copy.width=234;copy.height=190;copy.getContext('2d').drawImage(preview.domElement,0,0);canvas.getContext('2d').drawImage(copy,0,0);free(scene)
 if(cardCache.size>=24)cardCache.delete(cardCache.keys().next().value);cardCache.set(key,copy)
}
