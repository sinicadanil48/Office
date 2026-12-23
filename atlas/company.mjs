import {createAtlasPathfinder} from "./pathfinder.mjs?v=ultra8-v9-mobile-safe1";
import {matchPokerCohort} from "./poker-cohort.mjs?v=51";
import {attachEmotion} from "./guest-emotions.mjs";
import {pokerTable} from "./poker.mjs";
import {barFrontTiles,makeBarService,serviceMood} from "./bar-service.mjs?v=barfix1";
import {drinkType,drinkModel,drinkTray,drinkTool,selectDrink,sipTime} from "./bar-menu.mjs?v=ultra8-v9-mobile-safe1";
import {isVisitStation,visitPlan} from "./visitors.mjs";
import {guestOutcome,newGuestMood,settleGuestMood} from "./mood.mjs";
import {attachSecurity,securitySpots} from "./security.mjs?v=ultra8-v9-mobile-safe1";
import {scenicRound,scenicBeat,easeUnit} from "./spectacle.mjs";
import {floor,bounds,openEntrances} from "./rules.mjs?v=ultra8-v9-mobile-safe1";
import {batch,free,brass,bone,light,coal,ink,jade,aqua,wine,rose,fixtureSeats} from "./atelier.mjs?v=ultra8-v9-mobile-safe1";
import {depth} from "./palace.mjs?v=ultra8-v9-mobile-safe1";

const dx=[0,1,0,-1],dz=[1,0,-1,0],key=(x,y)=>x+y*floor.w;
const cell=i=>[i%floor.w,Math.floor(i/floor.w)];
const center=o=>{const b=bounds(o);return [o.x+b.w/2,o.y+b.h/2];};
// A waiter starts at the counter. Guests move between actual work fronts,
// not back to a common doorway on every trip. Use other edges only when the
// rotated service edge is inaccessible under the existing placement rules.
const pathfinder=createAtlasPathfinder;
export function itinerary(layout,stops){
 const leg=pathfinder(layout),start=key(...floor.door);
 if(!stops.length)return [];
 const first=leg(start,stops[0]).at(-1);if(!first)return [];
 let from=key(...first);
 return stops.map((_,i)=>{
  const target=stops[(i+1)%stops.length],path=leg(from,target);
  from=key(...path.at(-1));
  return {path,target};
 });
}
// CIA branch proportions: flat-sided .475 jacket and .377 head; original
// hip / shoulder / head pivots. Atlas palettes and bar tools stay role-specific.
const hipBase=.614,thigh=.263,shin=.279,ankle=.072,bodyScale=1.12,rootY=.012;
const cubic=p=>p*p*(3-2*p);
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const approachAngle=(a,b,dt)=>a+angleDelta(a,b)*Math.min(1,dt*11);
export function createAtlasFigure(T,role,id){
 const group=new T.Group(),tech=role==="technician",guard=role==="guard",waiter=role==="waiter",bar=role==="bar",dealer=role==="roulette-dealer"||role==="blackjack-dealer"||role==="poker-dealer",guest=!waiter&&!bar&&!dealer&&!guard&&!tech;
 const shirt=tech?0x536d8f:guard?0x273b4d:bar?wine:waiter?jade:dealer?(role==="roulette-dealer"?0x764463:0x375975):[0xc4435a,0x4563a9,0xbd8442,0x613994][id%4];
 const skin=[0xcd8554,0xfaaf80,0xae6751,0xf7c69e][id%4],hair=[0x302131,0x281730,0x64342a,0x70472e][id%4];
 function part(parent,name,x,y,z,draw){
  const p=batch(T);draw(p);const m=p.make(name);
  parent.add(m);m.position.set(x,y,z);return m;
 }
 const top=part(group,"Jacket",0,.616,0,({box:B})=>{
  B(0,.26,0,.475,.564,.295,shirt);B(0,.02,0,.465,.098,.309,ink);
  B(0,.458,.155,.198,.172,.043,bone);
  B(0,.32,.18,.067,.329,.035,guest?shirt:bar?rose:brass);
  if(!guest)B(-.155,.258,.156,.092,.106,.027,brass);
  if(tech){B(0,.115,.152,.466,.044,.031,0xffcb43);B(0,.43,.156,.37,.025,.04,0xffcb43);}
  if(guard){B(0,.115,.152,.466,.044,.031,0x8094ac);B(.14,.37,.163,.077,.127,.067,coal);}
 });
 const head=part(group,"Head",0,1.141,0,({box:B})=>{
  B(0,.183,.017,.377,.402,.353,skin);
  B(0,.355,-.013,.413,.18,.405,hair);
  B(0,.219,-.151,.398,.287,.136,hair);
  for(const s of [-1,1])B(s*.096,.171,.2,.056,.052,.029,ink);
  if(guest&&id%2===0)B(0,.318,-.191,.305,.247,.133,hair);
  if(guard){B(0,.427,.007,.449,.087,.403,0x273b4d);B(0,.412,.216,.340,.043,.124,coal);}
  if(tech){B(0,.435,-.013,.448,.095,.412,0xfab83f);B(0,.353,.182,.423,.04,.13,0xed9b23);}
  if(bar){B(0,.433,-.014,.456,.067,.405,coal);B(0,.484,-.026,.344,.076,.311,ink);}
 });
 const limbs=[-1,1].map(s=>{
  const arm=part(group,"Sleeve",s*.295,1.069,0,({box:B,drum:D})=>{
   B(0,-.192,0,.145,.472,.166,shirt);
   B(0,-.417,.024,.149,.07,.175,bone);B(0,-.513,.037,.144,.139,.149,skin);
   if(tech&&s===1){B(0,-.57,.14,.24,.14,.16,0xe7a941);B(0,-.472,.14,.13,.065,.09,coal);}

  });
  const leg=part(group,"Leg",s*.134,hipBase,0,({box:B})=>B(0,-thigh/2,0,.18,thigh+.024,.21,ink));
  const lower=part(leg,"Shin",0,-thigh,0,({box:B})=>{
   B(0,-shin/2,0,.174,shin+.032,.193,ink);
   B(0,-shin-.025,.052,.195,.093,.278,coal);
  });
  return {s,leg,arm,lower};
 });
 const drinkProp=guest||waiter||bar?new T.Group():null;let drinkKey="";
 if(drinkProp){drinkProp.position.set(.007,-.57,.118);drinkProp.visible=false;limbs[bar?0:1].arm.add(drinkProp);}
 function paintDrink(value,kind){
  if(!drinkProp)return;const type=drinkType(value),key=kind+":"+type;
  if(drinkKey!==key){free(drinkProp);drinkKey=key;drinkProp.add(kind==="guest"?drinkModel(T,type):kind==="waiter"?drinkTray(T,type):drinkTool(T,type));}
  drinkProp.visible=true;
 }
 group.name=role;group.scale.setScalar(bodyScale);
 function pose(t,walk,seating=0,support=0,work=0,acting=null){
  if(drinkProp){drinkProp.visible=false;if(guest&&acting?.bar==="sip")paintDrink(acting.drink,"guest");else if(waiter&&acting?.bar==="delivery")paintDrink(acting.drink,"waiter");else if(bar&&acting?.bar==="making")paintDrink(acting.drink,"bar");}
  const sit=cubic(seating),step=Math.sin(8*t),wave=Math.sin(3*t);
  // Keep the soles down as knees bend. The final knee angle uses the
  // actual cushion height, not the table height or an assumed seat.
  const bend=seating>0?Math.acos(Math.max(.04,Math.min(.92,((support+.038-rootY)/bodyScale-ankle-shin)/thigh))):0;
  const h=walk?hipBase:ankle+shin+thigh*Math.cos(bend*sit),lift=h-hipBase;
  top.position.y=.616+lift;head.position.y=1.141+lift;
  top.rotation.x=sit*.075;
  head.rotation.y=.23*Math.sin(t*1.52);head.rotation.x=walk?0:.10+.08*wave+sit*.17;
  for(const {s,leg,arm,lower} of limbs){
   leg.position.y=h;arm.position.y=1.069+lift;
   leg.rotation.x=walk?s*.49*step:-bend*sit;
   lower.rotation.x=walk?Math.max(0,-s*step*.32):bend*sit;
   arm.rotation.x=bar&&work>.15?-1.17+s*.226*Math.sin(5*t):walk?-s*.38*step:-.16-sit*.80+.175*Math.sin(t*2+s);
   arm.rotation.z=bar&&work>.15?-s*(.19+.13*wave):0;
   if(bar&&work)arm.rotation.x-=.40*work*Math.sin(t*7+s);
   if(dealer){arm.rotation.x=-.50-work*(.51+.21*Math.sin(t*5+s));arm.rotation.z=s*(.10+work*.19);}
   else if(work&&!walk&&s===1){arm.rotation.x-=.54*work;arm.rotation.z-=.18*work;}

  }
  // Track the active chair and acknowledge the result with the free hand.
  if(dealer&&acting){
   const focus=Number.isFinite(acting.focus)?acting.focus:0,sweep=Number.isFinite(acting.sweep)?acting.sweep:0;
   head.rotation.y=focus*.52;head.rotation.x+=sweep*.23;
   top.rotation.x+=sweep*.105;
   const arm=limbs[focus<0?0:1].arm;
   arm.rotation.x-=.83*sweep;arm.rotation.z+=.51*focus*sweep;
  }
  if(guest&&acting&&sit>.98){
   if(acting.beat==="observe"){
    head.rotation.y=acting.focus*.57;top.rotation.x+=acting.amount*.08;
   }
   const {beat,amount,elapsed}=acting;
   if(beat==="rest"){
    top.rotation.x-=amount*.13;head.rotation.y+=amount*.38;
    for(const {arm,s} of limbs){arm.rotation.x+=amount*.31;arm.rotation.z+=s*.22*amount;}
   }
   if(["chips","raise","fold"].includes(beat)&&acting.type==="poker"){
    const hand=limbs[1].arm;hand.rotation.x-=amount*(beat==="raise"?1.38:beat==="fold"?.68:1);hand.rotation.z+=amount*(beat==="fold"?.58:-.28);
    top.rotation.x+=.10*amount;
   }
   if(beat==="study"||beat==="deal"&&acting.type==="blackjack"){
    head.rotation.x+=.43*amount;head.rotation.y*=.37;top.rotation.x+=.105*amount;
    for(const {arm,s} of limbs)arm.rotation.x-=.33*amount*(s>0?1:.64);
   }
   if(beat==="win"){
    if(id%2){
     head.rotation.x+=.24*amount*Math.sin(elapsed*7);limbs[1].arm.rotation.x-=amount*1.33;
     limbs[1].arm.rotation.z+=.32*amount;
    }else{
     head.rotation.x-=.15*amount;top.rotation.x-=.11*amount;
     for(const {arm,s} of limbs){arm.rotation.x-=amount*(1.46+.33*Math.sin(elapsed*8+s));arm.rotation.z+=s*.31*amount;}
    }
   }
   if(beat==="loss"){
    if(id%2)head.rotation.y+=amount*.45*Math.sin(6*elapsed);
    head.rotation.x+=.53*amount;head.rotation.y+=.21*Math.sin(elapsed*3)*amount;top.rotation.x+=.22*amount;
    for(const {arm,s} of limbs){arm.rotation.x+=amount*(s<0?.45:-.65);arm.rotation.z+=s*.17*amount;}
   }
  }
  if(waiter&&acting?.bar==="delivery"){
   const tray=limbs[1].arm;tray.rotation.x=-1.12-.26*Math.sin(t*5);tray.rotation.z=-.12;
   head.rotation.x=.24+.08*Math.sin(t*4);
  }
  if(guest&&acting?.bar){
   const hand=limbs[1].arm;
   if(acting.bar==="sip"){
    const blend=Math.sin(Math.PI*Math.min(1,acting.elapsed/sipTime(acting.drink)));
    hand.rotation.x=-1.85-.40*blend;hand.rotation.z=.33*blend;
    head.rotation.x=-.09-.17*blend;
   }else if(acting.bar==="mix"){
    hand.rotation.x=-.49;head.rotation.y=.13*Math.sin(t*2);
   }else if(acting.elapsed<.65){
    hand.rotation.x=-.35-.75*Math.sin(Math.PI*acting.elapsed/.65);
   }
  }
  if(drinkProp?.visible){const hand=limbs[bar?0:1].arm;drinkProp.quaternion.copy(hand.quaternion).invert();if(bar&&acting?.drink==="citrus")drinkProp.rotateX(.25*Math.sin(t*7));}
  group.userData.seating=seating;
 }
 return {group,pose,reach(point,hand=0){
  if(!point)return;
  const arm=limbs[hand].arm,p=group.worldToLocal(point.clone()).sub(arm.position);
  if(p.lengthSq()>.001&&p.length()<.86)arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),p.normalize());
 }};
}

const worldCell=([x,y])=>[x+.5-floor.w/2,(y+.5-floor.h/2)*depth];
function dockPoint(o,x,z){
 const [cx,cy]=center(o),a=o.turn*Math.PI/2;
 const u=x*(o.turn%2?1.164:1),v=z*(o.turn%2?1:1.164);
 return [cx-floor.w/2+u*Math.cos(a)+v*Math.sin(a),(cy-floor.h/2)*depth-u*Math.sin(a)+v*Math.cos(a)];
}
const tileAt=([x,z])=>[Math.floor(x+floor.w/2),Math.floor(z/depth+floor.h/2)];
function cellInside([x,y]){return x>=0&&y>=0&&x<floor.w&&y<floor.h;}
function contains(o,[x,y]){
 const b=bounds(o);return x>=o.x&&x<o.x+b.w&&y>=o.y&&y<o.y+b.h;
}
export function seatRoutes(layout,o){
 const a=o.turn*Math.PI/2,out=[];
 for(const spot of fixtureSeats(o.type)){
  const heading=a+spot.heading,chair=o.type!=="seat";
  const [x,z]=dockPoint(o,spot.x,spot.z+(chair?-.071:.03));
  // A stool is approached from the open side, never through the backrest.
  // A sofa is approached head-on, then the visitor turns and backs in.
  for(const sign of o.type==="poker"?[0]:chair?(spot.side?[spot.side]:[-1,1]):[0]){
   const elbow=o.type==="poker"?dockPoint(o,spot.x+(spot.side===0?.37:0),spot.z+.25):chair?dockPoint(o,spot.x+sign*.58,spot.z):dockPoint(o,spot.x,spot.z+.59);
   const more=o.type==="poker"?dockPoint(o,spot.x+(spot.side===0?.37:0),spot.z+1.3):chair?dockPoint(o,spot.x+sign*1.58,spot.z):dockPoint(o,spot.x,spot.z+1.59);
   const axis=Math.abs(more[0]-elbow[0])>.1?0:1,dir=Math.sign(more[axis]-elbow[axis]),b=bounds(o);
   const edge=axis===0?o.x+(dir>0?b.w:0)-floor.w/2:(o.y+(dir>0?b.h:0)-floor.h/2)*depth;
   const deep=[...elbow];deep[axis]=edge+dir*.28;
   const tile=tileAt(deep);
   if(!cellInside(tile)||layout.some(item=>contains(item,tile)))continue;
   const start=worldCell(tile),clear=(u,v)=>{
    for(let i=0;i<=12;i++){
     const f=i/12,p=[u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f];
     const t=tileAt(p);
     if(!cellInside(t)||layout.some(item=>item!==o&&contains(item,t)))return false;
    }
    return true;
   };
   if(!clear(start,deep)||!clear(deep,elbow)||!clear(elbow,[x,z]))continue;
   out.push({tile,deep,elbow,poi:[x,z],heading,support:.03+spot.y*1.18,seatSide:spot.side,key:o.id+":"+spot.x});
  }
 }
 return out;
}

export function shiftCast(layout,flow){
 const bar=layout.find(o=>o.type==="bar");
 const stations=layout.filter(o=>["slot","roulette","blackjack","poker"].includes(o.type));
 const lounge=layout.filter(o=>o.type==="seat"),desk=layout.find(o=>o.type==="desk");
 const waiting={type:"slot",x:5,y:1,turn:2};
 if(flow?.phase==="ready")return [];
 if(!flow)return [];
 const rotate=items=>{
  const n=items.length>3?((flow.ordinal??1)-1)%items.length:0;
  return [...items.slice(n),...items.slice(0,n)];
 };
 const served=[],ordered=flow.mode==="tables"?[...rotate(stations.filter(o=>o.type!=="slot")),...rotate(stations.filter(o=>o.type==="slot"))]:rotate(stations);
 if(flow.played&&ordered.length)served.push(ordered.slice(0,3));
 if(flow.drinks&&bar)served.push([bar]);
 if(flow.played>2&&ordered.length>1&&served.length<3)served.push([ordered[1],...ordered.filter((_,i)=>i!==1).slice(0,2)]);
 if(flow.cared&&lounge.length)served.push([lounge[0]]);
 else if(flow.missed>0)served.push([desk??waiting]);
 return served.slice(0,3);
}
function openBarFront(layout,o){
 return barFrontTiles({...bounds(o),x:o.x,y:o.y},o.turn)
  .filter(p=>cellInside(p)&&!layout.some(i=>contains(i,p)));
}
// Reserve an actual dealer post for each table with the same deterministic
// allocation used by the live cast and construction warnings. Two back-to-back
// tables can share a corridor, but never a dealer tile.
function allocatePoker(layout,lanes,leg,basic){
 const posts=new Map(),dealers=new Map(),claimed=new Set();
 const doors=new Set(lanes.map(l=>key(...l)));
 for(const type of ["roulette","blackjack"]){
  const featured=basic.filter(o=>o.type===type).slice(0,2);
  for(const item of featured.length?featured:layout.filter(o=>o.type===type).slice(0,1)){
   const at=dockPoint(item,0,-1.035),tile=tileAt(at),k=key(...tile);
   if(cellInside(tile)&&!claimed.has(k)&&!doors.has(k)&&!layout.some(o=>o!==item&&contains(o,tile))){claimed.add(k);dealers.set(item.id,at);}
  }
 }
 const pokers=layout.filter(o=>o.type==="poker");
 const freeSeatFronts=new Set(pokers.flatMap(o=>seatRoutes(layout,o).map(d=>key(...d.tile))));
 for(const item of pokers){
  const seats=seatRoutes(layout,item);
  const post=[0,.72,-.72,1.15,-1.15].map(x=>{
   const at=dockPoint(item,x,-1.31),tile=tileAt(at),k=key(...tile);return {at,tile,k};
  }).find(({tile,k})=>{
   if(!cellInside(tile)||claimed.has(k)||doors.has(k)||freeSeatFronts.has(k)||layout.some(o=>o!==item&&contains(o,tile)))return false;
   const blocked=new Set([...claimed,k]);
   return lanes.some(l=>seats.filter(d=>leg(key(...l),item,blocked,key(...d.tile)).length).length>=2);
  });
  if(post){posts.set(item.id,post.at);dealers.set(item.id,post.at);claimed.add(post.k);}
 }
 return {posts,dealers};
}
// Layout-only snapshot shared by the crowd and construction help. Temporary
// guests do not turn a structurally valid approach into a blocked entrance.
export function visitorAccess(layout,lanes=openEntrances(layout),leg=pathfinder(layout)){
 const listed=layout.filter(isVisitStation);
 const basic=listed.filter(o=>o.type!=="poker"&&lanes.some(l=>o.type==="bar"?
  openBarFront(layout,o).some(p=>leg(key(...l),o,null,key(...p)).length):leg(key(...l),o).length));
 const {posts:pokerPosts,dealers:dealerPosts}=allocatePoker(layout,lanes,leg,basic);
 const dealerTiles=new Set([...dealerPosts.values()].map(at=>key(...tileAt(at))));
 const reachable=listed.filter(o=>o.type==="poker"?pokerPosts.has(o.id):basic.includes(o)&&
  (o.type!=="bar"||openBarFront(layout,o).some(p=>!dealerTiles.has(key(...p))&&lanes.some(l=>leg(key(...l),o,dealerTiles,key(...p)).length))));
 const bars=reachable.filter(o=>o.type==="bar").slice(0,2);
 return {listed,reachable,bars,pokerPosts,dealerPosts,stations:reachable.filter(o=>o.type!=="bar"||bars.includes(o))};
}
// Management capacity means a structurally usable object, not merely an
// installed prop. Temporary moving guests do not change a shift's forecast.
export function managementAccess(layout){
 const lanes=openEntrances(layout),leg=pathfinder(layout),info=visitorAccess(layout,lanes,leg);
 const posts=new Set([...info.dealerPosts.values()].map(at=>key(...tileAt(at))));
 const fromEntrance=(item,tile)=>lanes.some(l=>leg(key(...l),item,posts,tile?key(...tile):null).length);
 const seatsFor=item=>new Set(seatRoutes(layout,item).filter(s=>!posts.has(key(...s.tile))&&fromEntrance(item,s.tile)).map(s=>s.key)).size;
 const usableBar=info.bars.filter(item=>openBarFront(layout,item).some(tile=>!posts.has(key(...tile))&&fromEntrance(item,tile)));
 const slots=info.reachable.filter(item=>item.type==="slot"&&seatsFor(item)>0);
 const tables=info.reachable.filter(item=>["roulette","blackjack","poker"].includes(item.type)&&info.dealerPosts.has(item.id)&&seatsFor(item)>=(item.type==="poker"?2:1));
 const lounges=layout.filter(o=>o.type==="seat").map(o=>({o,n:seatsFor(o)}));
 const seats=lounges.reduce((n,x)=>n+x.n,0);
 const activeDesks=layout.filter(o=>o.type==="desk"&&fromEntrance(o)),desks=activeDesks.length;
 const guardPost=!!securitySpots(layout,posts),unavailable=[],availability={};
 for(const item of layout){
  let reason="",limit=false,places=1;
  if(item.type==="bar"&&!usableBar.includes(item)){
   limit=info.reachable.includes(item)&&!info.bars.includes(item);
   reason=limit?"В 3D-зале одновременно работают до двух стоек.":"Нет свободного прохода к лицевой стороне.";
  }else if(item.type==="slot"&&!slots.includes(item))reason="Оставь свободный подход к сиденью.";
  else if(["roulette","blackjack","poker"].includes(item.type)&&!tables.includes(item)){
   limit=item.type!=="poker"&&info.reachable.filter(o=>o.type===item.type).indexOf(item)>=2;
   reason=limit?"В 3D-зале одновременно работают до двух столов этого вида.":!info.dealerPosts.has(item.id)?
    "Нет действующего дилера: освободи пост или проход.":"Не хватает свободных мест для гостей.";
  }
  else if(item.type==="desk"&&!activeDesks.includes(item))reason="Нет прохода к стойке встречи.";
  else if(item.type==="seat"){
   const n=lounges.find(x=>x.o===item)?.n??0;
   places=n;if(n<2)reason="Доступно "+n+" из 2 мест. Освободи подход к дивану.";
  }
  if(reason){if(item.type!=="seat")places=0;unavailable.push({id:item.id,type:item.type,reason,limit});}
  availability[item.id]=places;
 }
 return {bar:usableBar.length,slot:slots.length,tables:tables.length,seats,desks,guardPost,unavailable,availability};
}
// Compute staff positions without creating actors or mutating a save.  The
// visual cast and the next-shift forecast use exactly the same geometry.
function staffPlacement(layout,team,guard,ambient,lanes,leg,docks,vacation,barStocks,lounges,fixed){
 // Permanent distances provide an optimistic next tile when a waiter or
 // visitor blocks a distant portion of an otherwise walkable exit route.
 const egressDistance=new Map();
 if(ambient){
  const front=lanes.filter(p=>!fixed.has(key(...p)));
  for(const p of front)egressDistance.set(key(...p),0);
  for(let i=0;i<front.length;i++){
   const [x,y]=front[i],distance=egressDistance.get(key(x,y))+1;
   for(let j=0;j<4;j++){
    const p=[x+dx[j],y+dz[j]],k=key(...p);
    if(!cellInside(p)||egressDistance.has(k)||fixed.has(k)||layout.some(o=>contains(o,p)))continue;
    egressDistance.set(k,distance);front.push(p);
   }
  }
 }
 // Reserve one helper position per reachable bar at layout time. A geometric
 // gap may actually be a dead end behind a table or the only way to the door.
 const fronts=new Map(barStocks.map(o=>[o,openBarFront(layout,o).filter(p=>egressDistance.has(key(...p)))]));
 const allFront=new Set([...fronts.values()].flat().map(p=>key(...p)));
 const keepClear=new Set(fixed);
 const pathTo=(o,tile,blocked)=>lanes.filter(l=>!blocked.has(key(...l)))
  .map(l=>leg(key(...l),o,blocked,key(...tile))).filter(p=>p.length).sort((a,b)=>a.length-b.length)[0];
 // Staff idle posts are permanent obstacles from the guests' point of view.
 // Keep at least one route to every formerly reachable fixture seat.
 const guestSeatRoutes=new Map();
 if(ambient)for(const o of [...vacation.filter(o=>o.type!=="bar"),...lounges])for(const d of docks.get(o)??[]){
  if(fixed.has(key(...d.tile))||!pathTo(o,d.tile,fixed))continue;
  const routes=guestSeatRoutes.get(d.key)??[];routes.push({o,tile:d.tile});guestSeatRoutes.set(d.key,routes);
 }
 const guestSeatTiles=new Set([...guestSeatRoutes.values()].flat().map(x=>key(...x.tile)));
 const guardSpots=guard?securitySpots(layout,fixed):null;
 if(guardSpots){guestSeatTiles.add(key(...guardSpots.post));guestSeatTiles.add(key(...guardSpots.wait));}
 const keepsGuestAccess=blocked=>[...guestSeatRoutes.values()].every(routes=>routes.some(({o,tile})=>!blocked.has(key(...tile))&&pathTo(o,tile,blocked)));
 const servedBy=new Map();
 if(ambient&&team){
  for(const [o,front] of fronts){
   if(servedBy.size===team)break;
   const candidates=new Map();
   for(const [x,y] of front)for(let j=0;j<4;j++){
    const p=[x+dx[j],y+dz[j]],k=key(...p);
    if(!cellInside(p)||keepClear.has(k)||!egressDistance.has(k)||egressDistance.get(k)===0||allFront.has(k)||guestSeatTiles.has(k))continue;
    candidates.set(k,p);
   }
   // A side position reaches the queue without occupying any customer space.
   // In a narrow room, prefer an end of the counter over the sole approach.
   const sorted=[...candidates.values()].sort((a,b)=>egressDistance.get(key(...b))-egressDistance.get(key(...a)));
   if(front.length>1)sorted.push(...front.slice().reverse());
   for(const pad of sorted){
    const pk=key(...pad);if(keepClear.has(pk)||!egressDistance.get(pk)||guestSeatTiles.has(pk))continue;
    const blocked=new Set(keepClear);blocked.add(pk);
    if([...fronts].every(([bar,tiles])=>tiles.some(p=>!blocked.has(key(...p))&&pathTo(bar,p,blocked)))&&keepsGuestAccess(blocked)){
     servedBy.set(o,pad);keepClear.add(pk);break;
    }
   }
  }
 }
 // Additional servers circulate away from the approach instead of queuing
 // alongside patrons. No pathfinding work is done for a standby position per frame.
 const staffLane=new Set([...allFront,...guestSeatTiles]);
 if(ambient&&team>servedBy.size)for(const [o,tiles] of fronts)for(const dest of tiles){
  const path=pathTo(o,dest,keepClear);
  if(path)for(const p of path)staffLane.add(key(...p));
 }
 for(const lane of lanes)staffLane.add(key(...lane));
 for(const pad of servedBy.values())staffLane.add(key(...pad));
 const patrol=[],patrolBlocked=new Set(keepClear);
 if(ambient&&team>servedBy.size)for(const [k,d] of [...egressDistance].reverse()){
  if(patrol.length>=team+4)break;
  if(!d||staffLane.has(k))continue;
  const [x,y]=cell(k);
  for(let i=0;i<2;i++){
   const p=[x+dx[i],y+dz[i]],next=key(...p);
   if(!cellInside(p)||!egressDistance.get(next)||staffLane.has(next))continue;
   const blocked=new Set(patrolBlocked);blocked.add(k);blocked.add(next);
   if(!keepsGuestAccess(blocked))continue;
   patrol.push([cell(k),p]);staffLane.add(k);staffLane.add(next);patrolBlocked.add(k);patrolBlocked.add(next);break;
  }
 }
 return {egressDistance,allFront,guestSeatRoutes,servedBy,patrol};
}
export function staffingAccess(layout,team,guard=false){
 if(!team||!layout.some(o=>o.type==="bar"))return {active:0,helpers:0,patrol:0};
 const lanes=openEntrances(layout),leg=pathfinder(layout);
 const docks=new Map(layout.map(o=>[o,seatRoutes(layout,o)]));
 const {bars,stations,dealerPosts}=visitorAccess(layout,lanes,leg);
 const lounges=layout.filter(o=>o.type==="seat"&&docks.get(o).some(d=>lanes.some(l=>leg(key(...l),o,null,key(...d.tile)).length)));
 const fixed=new Set([...dealerPosts.values()].map(at=>key(...tileAt(at))));
 const {servedBy,patrol}=staffPlacement(layout,team,guard,true,lanes,leg,docks,stations,bars,lounges,fixed);
 const helpers=servedBy.size,patrols=Math.min(Math.max(0,team-helpers),patrol.length);
 return {active:helpers+patrols,helpers,patrol:patrols};
}
export function populate(T,parent,layout,team,flow=null,effects={}){
 const targets=layout.filter(o=>o.type!=="bar"),bar=layout.find(o=>o.type==="bar"),people=[],greetings=new Map();
 const lanes=openEntrances(layout),ambient=!!effects.ambient;

 // Orders require an actual reachable front edge, never the kitchen side.
 const leg=pathfinder(layout),reserved=new Set(),occupiedSeats=new Set(),rounds=new Map(),pokerTables=new Map(),pokerGroups=new Map(),pokerTravelers=new Map();
 const docks=new Map(layout.map(o=>[o,seatRoutes(layout,o)]));
 const stations=new Set(shiftCast(layout,flow).flat());
 const freeFront=o=>openBarFront(layout,o);
 function toFront(from,o){
  const paths=freeFront(o).filter(p=>key(...p)===from||!reserved.has(key(...p)))
   .map(p=>leg(from,o,reserved,key(...p))).filter(r=>r.length);
  return paths.sort((a,b)=>a.length-b.length)[0]??[];
 }
 const {bars:barStocks,stations:vacation,pokerPosts,dealerPosts}=visitorAccess(layout,lanes,leg);
 const salt=effects.visitorSeed??0;
 const lounges=ambient?layout.filter(o=>o.type==="seat"&&docks.get(o).some(d=>lanes.some(l=>leg(key(...l),o,null,key(...d.tile)).length))):[];
 function visit(slot,generation){
  const live=effects.current?.(),reception=live?.mode==="reception"&&live.phase!=="ready";
  const receptionBars=vacation.filter(o=>o.type==="bar");
  const plan=visitPlan(reception?(receptionBars.length?receptionBars:lounges.length?lounges:vacation):vacation,slot,generation,salt,reception?"social":null);
  // Coordinate arriving parties without moving anyone already admitted.
  if(!reception&&pokerPosts.size&&slot<3&&(generation===0||generation%3===2)){
   const index=plan.stations.findIndex(o=>pokerPosts.has(o.id)&&o.id!==practiceId);
   if(index>=0){
    plan.stations.unshift(...plan.stations.splice(index,1));
    if(!generation)plan.delay=1.2+slot*1.12;
   }
  }
  // New visitors during a non-gaming reception choose the bar and lounge.
  // Already-admitted guests finish their original visit without teleporting.
  if(reception&&lounges.length&&receptionBars.length){
   plan.stations.push(lounges[(slot+generation)%lounges.length]);plan.stops=Math.max(2,plan.stops);
  }else if(!reception&&lounges.length&&(plan.stations.length>1||live?.choice==="lounge"&&plan.stations.length)&&(plan.profile==="social"||(generation+slot)%3===0)){
   plan.stations.splice(1,0,lounges[(slot+generation)%lounges.length]);
   plan.stops=Math.max(2,plan.stops);
  }
  if(effects.training?.().welcome)plan.patience+=.8;
  return plan;
 }
 const barOps=makeBarService(barStocks.map(o=>o.id),effects.barTotals,()=>!!effects.training?.().bar);
 let groupSerial=0,groupScan=0,practiceId=null;
 function pokerView(id){
  const v=pokerTables.get(id)?.view();if(!v)return null;
  const g=pokerGroups.get(id);
  return {...v,groupSize:g?.members.length??0,groupPhase:g?.phase??null};
 }
 function cohortEntries(g){return g.members.map(m=>({slot:m.slot.seatSide,guest:m.guest.id}));}
 function groupPhase(g,phase){g.phase=phase;effects.resultChange?.();}
 function matchGroup(item,guests,n){
  return matchPokerCohort(item,guests,n,docks.get(item)??[],reserved,occupiedSeats,key);
 }
 function advancePokerGroups(dt){
  for(const [id,g] of pokerGroups){
   const table=pokerTables.get(id),v=table.view();g.age+=dt;
   if(g.phase==="gather"){
    if(practiceId===id||g.age>26||g.members.some(m=>!m.guest.valid()))groupPhase(g,"cancelled");
    else if(g.ready.size===g.members.length)groupPhase(g,"lower");
   }else if(g.phase==="lower"&&g.lowered.size===g.members.length){
    if(table.joinGroup(cohortEntries(g))){g.start=v.number;groupPhase(g,"playing");}
    else groupPhase(g,"cancelled");
   }else if(g.phase==="playing"&&v.phase==="waiting"&&v.number>g.start&&
       (practiceId===id||v.number-g.start>=g.hands||g.members.some(m=>m.guest.finished()))){
    table.leaveGroup(cohortEntries(g));groupPhase(g,"leaving");
   }
   if((g.phase==="cancelled"||g.phase==="leaving")&&g.members.every(m=>!m.guest.assigned(g)))pokerGroups.delete(id);
  }
  groupScan-=dt;if(groupScan>0)return;groupScan=.35;
  const live=effects.current?.();if(!ambient||live?.mode==="reception"&&live.phase!=="ready")return;
  for(const item of vacation.filter(o=>o.type==="poker"&&pokerTables.has(o.id))){
   if(practiceId===item.id||pokerGroups.has(item.id)||pokerTables.get(item.id).view().seats.length)continue;
   const guests=[...pokerTravelers.values()].filter(g=>g.eligible(item));
   if(guests.length<2||!guests.some(g=>g.wants(item)))continue;
   const trio=(groupSerial+item.id+salt)%3!==1;
   const preferThree=guests.length>=3&&trio;
   const members=(preferThree?matchGroup(item,guests,3):null)??matchGroup(item,guests,2);
   if(!members)continue;
   const g={target:item,members,phase:"gather",ready:new Set(),lowered:new Set(),age:0,hands:1+(++groupSerial%2)};
   pokerGroups.set(item.id,g);
   for(const m of members)m.guest.assign(g,m.slot);
   effects.resultChange?.();
  }
 }
 people.advanceBar=dt=>{barOps.tick(dt);advancePokerGroups(dt);};people.barView=barOps.snapshot;people.pokerView=pokerView;
 for(const station of ambient?barStocks:bar?[bar]:[]){
  const {group,pose}=createAtlasFigure(T,"bar",station.id+3),[x,y]=center(station),a=station.turn*Math.PI/2;
  group.userData.station=station.id;parent.add(group);
  people.push((t,dt,real=t)=>{
   const working=barOps.serving(station.id),strength=working ? .24 : .065,run=strength*Math.sin(.88*t),off=-.194;
   group.position.set(x-6+run*Math.cos(a)+off*Math.sin(a),rootY,(y-4.5)*depth-run*Math.sin(a)+off*Math.cos(a));
   group.rotation.y=a+.12*Math.sin(1.6*t);pose(t,false,0,0,working?1:(greetings.get(station.id)??0)>real?.72:.08,working?{bar:"making",drink:working.drink}:null);
   group.userData.barState=working?"mix":"idle";group.userData.barDrink=working?.drink;
  });
 }
 const waiting={type:"slot",x:5,y:1,turn:2};
 for(const type of ["roulette","blackjack","poker"]){
  const featured=ambient?vacation.filter(o=>o.type===type).slice(0,type==="poker"?38:2):layout.filter(o=>o.type===type&&stations.has(o));
  for(const desk of type==="poker"?featured:featured.length?featured:layout.filter(o=>o.type===type).slice(0,1)){
  const at=type==="poker"?pokerPosts.get(desk.id):ambient?dealerPosts.get(desk.id):dockPoint(desk,0,-1.035);
  if(!at)continue;const tile=tileAt(at);
  if(!cellInside(tile)||reserved.has(key(...tile))||layout.some(o=>o!==desk&&contains(o,tile)))continue;
  const {group,pose,reach}=createAtlasFigure(T,type+"-dealer",type==="roulette"?1:type==="poker"?3:2);
  group.position.set(at[0],rootY,at[1]);group.rotation.y=desk.turn*Math.PI/2;
  group.userData.station=desk.id;parent.add(group);
  reserved.add(key(...tile));
  const poker=type==="poker"?pokerTable(desk.id):null;
  if(poker)pokerTables.set(desk.id,poker);
  people.push((t,dt,real=t)=>{
   const practice=effects.practiceTask?.(desk.id);
   if(practice){pose(t,false,0,0,practice.working?1:.14);if(practice.working)reach(practice.prop,1);group.userData.round=practice.phase;return;}
   if(poker){poker.tick(dt);const v=poker.view(),prop=effects.poker?.(desk.id,v);const work=["deal","reveal"].includes(v.phase);
    const focus=v.phase==="deal"?(v.active?.[Math.min(v.active.length-1,Math.floor(v.elapsed*v.active.length/3))]?.slot??0):
     v.phase==="raise"?v.raise:v.phase==="fold"?v.fold:v.phase==="result"?v.winner:0;
    const sweep=v.phase==="result"||v.phase==="showdown"?Math.sin(Math.PI*Math.min(1,v.elapsed/1.7)):0;
    pose(t,false,0,0,work?1:.14,effects.reduced?null:{focus,sweep});if(work)reach(prop,1);group.userData.round=v.phase;group.userData.poker=v;return;}
   const task=rounds.get(desk.id);
   const dealing=task&&(task.beat==="deal"||task.beat==="play");
   pose(t,false,0,0,dealing?1:(greetings.get(desk.id)??0)>real?.72:.17,task?.sweep&&!effects.reduced?task:null);
   if(task){
    group.userData.round=task.beat;
    if(dealing)reach(task.prop,type==="roulette"?0:1);
   }else delete group.userData.round;
  });
 }
 }
 const {egressDistance,allFront,guestSeatRoutes,servedBy,patrol}=staffPlacement(layout,team,effects.guard,ambient,lanes,leg,docks,vacation,barStocks,lounges,new Set(reserved));
 const yieldAt=new Map();
 const seatsByStation=new Map();
 for(const seatKey of guestSeatRoutes.keys()){
  const id=Number(seatKey.split(":")[0]),keys=seatsByStation.get(id)??[];keys.push(seatKey);seatsByStation.set(id,keys);
 }
 const objectsById=new Map(layout.map(o=>[o.id,o]));
 // The inspection sheet samples existing actors and reservations on demand.
 // Nothing is polled here per rendered frame and no pathfinding is repeated.
 people.stationView=id=>{
  const item=objectsById.get(id);if(!item)return null;
  const keys=seatsByStation.get(id)??[];
  const worker=parent.children.find(n=>n.visible&&n.userData.station===id&&(n.name==="bar"||n.name.endsWith("-dealer")));
  const occupied=keys.reduce((total,k)=>total+Number(occupiedSeats.has(k)),0);
  return {id,type:item.type,seats:keys.length,occupied,worker:worker?.name??null,workerState:worker?.userData.round??worker?.userData.barState??null,queue:barOps.station(id),poker:pokerView(id)};
 };
 // Reservation blocks only future NPC docking. Existing groups/rounds
 // complete naturally; no guest is displaced or made to leave mid-round.
 people.practiceRequest=id=>{
  const v=people.stationView(id);
  if(!v||!["slot","roulette","blackjack","poker"].includes(v.type)||!v.seats||v.type!=="slot"&&!v.worker)return false;
  practiceId=id;return true;
 };
 people.practiceReady=id=>practiceId===id&&!people.stationView(id)?.occupied&&!rounds.has(id)&&!pokerGroups.has(id)&&!(pokerTables.get(id)?.view().seats.length);
 people.practiceRelease=()=>{practiceId=null;};
 const security=attachSecurity(T,parent,layout,reserved,ambient?null:flow,{...effects,allowQueue:ambient&&vacation.length>0},createAtlasFigure,people);
 const residentProbes=resident=>{
  const origin=tileAt([resident.x,resident.z]);
  return [origin,...[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>[origin[0]+x,origin[1]+y])];
 };
 const legalResidentCell=p=>cellInside(p)&&!layout.some(o=>contains(o,p));
 function traveler(role,id,stops,resident=null,post=null){
  const guest=role==="guest";
  if(guest&&!lanes.length)return;
  const first=post??leg(key(...(lanes[0]??floor.door)),stops[0]);
  if(!first.length&&!resident)return;
  let cellAt=post?post[0]:guest?null:first.slice().reverse().find(p=>!reserved.has(key(...p))&&(!ambient||!allFront.has(key(...p))));
  if(!guest&&!cellAt)for(const o of layout){
   cellAt=leg(key(...(lanes[0]??floor.door)),o).find(p=>!reserved.has(key(...p))&&(!ambient||!allFront.has(key(...p))));
   if(cellAt)break;
  }
  if(!guest&&!cellAt)return;
  if(resident){
   cellAt=residentProbes(resident).find(p=>legalResidentCell(p)&&!reserved.has(key(...p)));
  }
  if(cellAt)reserved.add(key(...cellAt));
  const {group,pose,reach}=createAtlasFigure(T,role,id);parent.add(group);
  if(role==="waiter"){group.userData.staffIndex=id-(pokerTables.size?8:4)+1;if(post?.length===1)group.userData.station=stops[0].id;}
  const tracksMood=guest&&(ambient||Number.isInteger(flow?.ordinal));
  let generation=resident?.generation??0,displayShift=ambient?1+generation:flow?.ordinal??1;
  let mood=tracksMood?(resident?.mood?{...resident.mood}:newGuestMood(id)):null,disturbance=mood?.disturbance?{actor:group,escort:false}:null,upsetTimer=0;
  const emotion=tracksMood?attachEmotion(T,group):null;
  if(tracksMood)group.userData.mood={tone:"calm",...mood};

  let plan=guest&&ambient?visit(id,generation):null,age=resident?.age??0;
  let section=stops.length-1,next=null,f=0,pause=.25+id*.20,retries=0,visits=resident?.visits??0,leaving=null;
  let preferredBar=null,barTicket=null,lastBar=null,visitId=cellAt?resident?.visitId:null,reason=resident?.reason;
  const helperId="waiter:"+id;
  let trafficDelay=0,lastYield=-Infinity;
  let resultUntil=0,pokerAssignment=null;
  let docking=null,arrival=guest&&!cellAt?{wait:plan?.delay??(.18+id*.88),open:0}:null,lastHello=-100,real=0;
  if(cellAt){const [x,z]=worldCell(cellAt);group.position.set(x,rootY,z);if(resident)group.rotation.y=resident.angle;}
  else{group.visible=false;group.position.set(0,rootY,-floor.h*depth/2-.35);}
  if(ambient&&guest&&arrival)group.name="scheduled-visitor";
  if(ambient&&visitId)group.userData.visitor={generation,age,visits,slot:id,visitId,profile:plan?.profile};
  if(ambient&&reason)group.userData.reason=reason;
  function finishedShift(){if(ambient)return !vacation.length||age>=plan.max||visits>=plan.stops&&age>=plan.min;
   if(!effects.current)return false;const flow=effects.current();return !flow||flow.phase==="ready";}
  function releaseGroup(){pokerAssignment=null;}
  if(guest&&ambient)pokerTravelers.set(id,{
   id,eligible:item=>group.visible&&!arrival&&!!cellAt&&!docking&&!barTicket&&!leaving&&!disturbance&&!pokerAssignment&&!finishedShift()&&stops.includes(item),
   wants:item=>stops[(section+1)%stops.length]===item,
   valid:()=>group.visible&&!group.userData.retired&&!!cellAt,
   finished:finishedShift,
   assigned:g=>pokerAssignment?.group===g,
   route:(item,slot,blocked)=>leg(key(...(next??cellAt)),item,blocked,key(...slot.tile)),
   assign:(g,slot)=>{pokerAssignment={group:g,slot};pause=0;retries=0;}
  });
  function showResult(outcome){
   if(outcome!=="win"&&outcome!=="loss")return;
   group.userData.resultEmotion=outcome;resultUntil=real+2.6;effects.resultChange?.();
  }
  function greet(t,target){
   if(!target||real-lastHello<3)return;
   lastHello=real;greetings.set(target.id,real+1.50);
  }
  function entryFrame(t,dt){
   // A visible guest crossing the doorway finishes admission. Hidden arrivals
   // relinquish any reserved tile; reopening resumes their original delay.
   if(ambient&&effects.admissionsOpen?.()===false&&!group.visible){if(cellAt){reserved.delete(key(...cellAt));cellAt=null;arrival.open=0;}return;}
   if(effects.reduced&&!ambient)arrival.wait=0;
   arrival.wait-=dt;
   if(arrival.wait>0)return;
   if(!vacation.length&&ambient){group.userData.retired=true;return;}
   if(!cellAt){
    const lane=lanes[(id%2)]??lanes[0],alt=lanes.find(p=>!reserved.has(key(...p)));
    const tile=!reserved.has(key(...lane))?lane:alt;
    if(!tile)return;
    cellAt=tile;reserved.add(key(...tile));group.position.x=worldCell(tile)[0];
   }
   if(effects.reduced){group.visible=true;if(ambient)group.name="guest";group.position.z=worldCell(cellAt)[1];arrival=null;paint(t,false);return;}
   effects.doors?.();
   arrival.open+=dt;
   if(arrival.open<.29)return;
   group.visible=true;group.rotation.y=0;if(ambient)group.name="guest";
   const dest=worldCell(cellAt)[1];
   group.position.z=Math.min(dest,group.position.z+dt*1.83);
   paint(t,true,0,0,"entering");
   if(group.position.z===dest)arrival=null;
  }
  function paint(t,walk=false,sit=0,support=0,stage="floor",acting=null){
   group.position.y=rootY+(walk?Math.abs(Math.sin(t*8))*.029:0);
   pose(t,walk,sit,support,upsetTimer>0?.96:real-lastHello<1.10?1:0,acting);group.userData.stage=stage;
   if(ambient&&guest){
    visitId??=effects.nextVisitId?.();
    group.userData.visitor={generation,age,visits,slot:id,visitId,profile:plan?.profile};
    group.userData.journey=leaving?(disturbance?.escort?"escort":"leaving"):null;
    group.userData.reason=reason;
   }
   emotion?.(group.userData.resultEmotion,upsetTimer>0,t);
  }
  function showBar(t,dt){
   const ticket=barTicket,segment=ticket.state;
   group.rotation.y=approachAngle(group.rotation.y,lastBar.turn*Math.PI/2+Math.PI,dt);
   if(segment==="done"||segment==="left"){
    if(segment==="left"&&mood&&!ticket.tensed){reason="wait";mood=serviceMood(mood,"wait");group.userData.mood={...mood};}
    barOps.release(ticket);barTicket=null;lastBar=null;pause=.55;visits++;delete group.userData.barTicket;return;
   }
   if(mood&&!ticket.tensed&&ticket.age>=(plan?.patience??3.9)&&(segment==="wait"||segment==="mix")){
    ticket.tensed=true;reason="wait";mood=serviceMood(mood,"wait");group.userData.mood={...mood};
   }
   if(mood&&segment==="sip"&&!ticket.toasted){
    ticket.toasted=true;reason="served";mood=serviceMood(mood,"served",effects.training?.().welcome?2:0);group.userData.mood={...mood};
   }
   group.userData.barTicket={state:segment,server:ticket.server,station:ticket.bar,drink:ticket.drink};
   paint(t,false,0,0,segment==="sip"?"drink":segment==="mix"?"served-at-bar":"bar-wait",
    {bar:segment,drink:ticket.drink,elapsed:segment==="sip"?ticket.spent:ticket.age});
  }
  function nextRound(){
   return scenicRound(docking.target.type,id,docking.target.id,visits,docking.slot.seatSide,
    mood?guestOutcome(displayShift,id,mood.rounds):undefined);
  }
  function dockFrame(t,dt){
   const {slot}=docking;
   function near(p){
    const dx=p[0]-group.position.x,dz=p[1]-group.position.z,dist=Math.hypot(dx,dz),step=dt*1.1;
    if(dist>.022)group.rotation.y=approachAngle(group.rotation.y,Math.atan2(dx,dz),dt);
    const u=dist>0?Math.min(1,step/dist):1;
    group.position.x+=dx*u;group.position.z+=dz*u;return u===1;
   }
   function align(){
    group.rotation.y=approachAngle(group.rotation.y,slot.heading,dt);
    return Math.abs(angleDelta(group.rotation.y,slot.heading))<.055;
   }
   let acting=null;
   const cohort=docking.cohort;
   if(cohort?.phase==="cancelled"&&!["rise","depart"].includes(docking.stage)){
    docking.stage=docking.f>0?"rise":"depart";docking.part=0;delete group.userData.scenic;
   }
   switch(docking.stage){
    case "approach":{
     const p=[slot.deep,slot.elbow][docking.part];
     if(near(p)&&++docking.part===2)docking.stage="turn";
     paint(t,true,0,0,"approach");return;
    }
    case "turn":{
     if(align()){
      if(cohort){docking.stage="group-wait";cohort.ready.add(id);}
      else{docking.stage="lower";docking.f=0;}
     }
     paint(t,false,0,0,"turn");return;
    }
    case "group-wait":{
     group.userData.scenic={beat:"meeting",type:"poker",target:docking.target.id};
     if(cohort.phase==="lower"){docking.stage="lower";docking.f=0;}
     paint(t,false,0,0,"group-wait");return;
    }
    case "lower":
     docking.f=Math.min(1,docking.f+dt/.74);
     if(docking.f===1){
      docking.stage="seated";docking.hold=4.8+id*.19;docking.elapsed=0;greet(t,docking.target);
      const target=docking.target,round=["seat","poker"].includes(target.type)?null:nextRound();
      if(target.type==="poker"){
       docking.poker=pokerTables.get(target.id);docking.wait=0;
       if(cohort)cohort.lowered.add(id);else docking.stage="rise";
      }
      if(target.type==="seat")group.userData.lounge=true;
      if(round&&!rounds.has(target.id)){docking.round=round;rounds.set(target.id,{beat:"ready"});}
     }
     break;
    case "seated":{
     const target=docking.target,round=docking.round;
     if(target.type==="poker"){
      const v=docking.poker?.participant(slot.seatSide,id),was=docking.pokerHand;
      docking.wait+=dt;
      if(v?.joined){docking.pokerHand=v.number;docking.wait=0;
       const beat=v.action,elapsed=v.elapsed;
       const watch=beat==="wait"&&(v.phase==="fold"||v.phase==="raise");
       const span=v.phase==="result"?1.85:watch?1.45:.85;
       acting={beat:watch?"observe":beat,type:"poker",elapsed,focus:Math.sign((v.phase==="raise"?v.raise:v.fold)-slot.seatSide),amount:Math.sin(Math.PI*Math.min(1,elapsed/span))};
       group.userData.scenic={beat:slot.seatSide===v.fold&&["reveal","showdown","result"].includes(v.phase)?"folded":(v.phase==="raise"||v.phase==="fold")&&v.action==="wait"?"observe":v.phase,type:"poker",target:target.id};
       if(v.phase==="result"&&docking.scoredHand!==v.number){docking.scoredHand=v.number;
        if(mood){reason=v.outcome;mood=settleGuestMood(mood,v.outcome);group.userData.mood={...mood};showResult(v.outcome);}}
      }else{
       group.userData.scenic={beat:"waiting",type:"poker",target:target.id};
       if(was&&docking.finishedHand!==was){docking.finishedHand=was;visits++;docking.pokerHand=null;}
       if(!cohort||cohort.phase==="leaving"||cohort.phase==="cancelled"){docking.stage="rise";delete group.userData.scenic;}
      }
      break;
     }
     if(!round){
       if(target.type==="seat")acting={beat:"rest",amount:Math.sin(Math.PI*Math.max(0,docking.hold)/(4.8+id*.19))};
       docking.hold-=dt;if(docking.hold<=0){docking.stage="rise";visits++;}break;}
     const time=docking.elapsed+=dt,beat=scenicBeat(round,time);
     if(mood&&!docking.scored&&time>=round.timing.react){
      docking.scored=true;reason=round.outcome;mood=settleGuestMood(mood,round.outcome);group.userData.mood={...mood};showResult(round.outcome);
      if(mood.disturbance&&!disturbance){
       disturbance={actor:group,escort:false};effects.incident?.("loss-streak");
      }
     }
     const since=(beat==="win"||beat==="loss")?time-round.timing.react:time-round.timing.run;
     const duration=round.timing.farewell-round.timing.react;
     const amount=easeUnit(since/.28)*((beat==="win"||beat==="loss")?easeUnit((duration-since)/.39):1);
     acting={beat,type:round.type,elapsed:time,amount};
     group.userData.scenic={beat,type:round.type,elapsed:time,outcome:round.outcome,target:target.id};
     const prop=effects.table?.(round,time);
     rounds.set(target.id,{beat,prop,focus:round.seatSide,sweep:beat==="win"?amount:beat==="loss"?.38*amount:0});
     if(time>=round.timing.end){
      rounds.delete(target.id);effects.table?.(round,null);visits++;
      if(practiceId!==target.id&&mood&&!disturbance&&(docking.series??0)<(ambient&&stops.length>1?0:2)&&(!ambient||!finishedShift())&&(ambient||!effects.current||effects.current())){
       docking.series=(docking.series??0)+1;docking.elapsed=0;docking.scored=false;docking.played=false;
       docking.round=nextRound();rounds.set(target.id,{beat:"ready"});
      }else docking.stage="rise";
      delete group.userData.scenic;
     }
     break;
    }
    case "rise":
     docking.f=Math.max(0,docking.f-dt/.66);
     if(docking.f===0){docking.stage="depart";docking.part=0;}
     break;
    case "depart":{
     if(near([slot.deep,worldCell(cellAt)][docking.part])&&++docking.part===2){
      occupiedSeats.delete(slot.key);delete group.userData.lounge;if(cohort)releaseGroup();docking=null;pause=.45;
      if(disturbance)upsetTimer=2.1;
     }
     paint(t,true,0,0,"depart");return;
    }
   }
   const eased=cubic(docking.f);
   group.position.x=slot.elbow[0]+(slot.poi[0]-slot.elbow[0])*eased;
   group.position.z=slot.elbow[1]+(slot.poi[1]-slot.elbow[1])*eased;
   paint(t,false,docking.f,slot.support,docking.stage,acting);
   if(docking.stage==="seated"&&acting?.type==="slot"&&docking.elapsed>=docking.round.timing.run){
    reach(effects.reel?.(docking.target.id,!docking.played,docking.round.digits));docking.played=true;
   }
  }
  people.push((t,dt,world=t)=>{
   real=world;
   if(group.userData.resultEmotion&&real>=resultUntil){
    delete group.userData.resultEmotion;effects.resultChange?.();emotion?.(null,upsetTimer>0,t);
   }
   if(group.userData.retired){
    if(!ambient||!guest||!vacation.length){if(ambient&&guest)group.name="retired-visitor";return;}
    generation++;displayShift=generation+1;plan=visit(id,generation);
    // A longer walk out offsets part of the next slot's idle interval.
    // The following visitor still has a minimum delay and uses the door.
    const arrivalWait=Math.max(1.7,plan.delay-Math.min(trafficDelay,3));trafficDelay=0;
    stops=plan.stations;section=stops.length-1;cellAt=null;next=null;f=0;visits=0;age=0;upsetTimer=0;leaving=null;docking=null;
    mood=newGuestMood(id+generation*5);disturbance=null;lastHello=-100;visitId=null;reason=null;releaseGroup();delete group.userData.resultEmotion;resultUntil=0;
    group.userData.mood={tone:"calm",...mood};group.userData.retired=false;group.name="scheduled-visitor";
    group.position.set(0,rootY,-floor.h*depth/2-.35);arrival={wait:arrivalWait,open:0};
   }
   if(guest&&ambient&&!arrival){age+=dt;if(leaving)trafficDelay+=dt;}
   if(arrival){
    if(!ambient&&finishedShift()&&!group.visible){
     if(cellAt)reserved.delete(key(...cellAt));group.userData.retired=true;return;
    }
    entryFrame(t,dt);return;
   }
   if(docking){dockFrame(t,dt);return;}
   if(pokerAssignment?.group.phase==="cancelled")releaseGroup();
   if(ambient&&barTicket){showBar(t,dt);return;}
   if(ambient&&role==="waiter"){
    const assignment=barOps.assignment(helperId);
    if(assignment){
     const guest=parent.children.find(n=>n.name==="guest"&&n.visible&&n.userData.visitor?.slot===assignment.id);
     if(guest)group.rotation.y=approachAngle(group.rotation.y,Math.atan2(guest.position.x-group.position.x,guest.position.z-group.position.z),dt);
     group.userData.barState="serving";group.userData.barDrink=assignment.drink;paint(t,false,0,0,"bar-service",{bar:"delivery",drink:assignment.drink});return;
    }
    const stand=post?.length===1?stops[0]:null;
    const ready=!!stand&&barOps.demand(stand.id);
    barOps.helper(helperId,stand?.id,ready);
    group.userData.barState=stand?"at-counter":"floor";delete group.userData.barDrink;
    if(ready){paint(t,false,0,0,"bar-accepting");return;}
   }
   if(upsetTimer>0){
    upsetTimer=Math.max(0,upsetTimer-dt);paint(t,false,0,0,"disturbance");return;
   }
   if(guest&&!next&&!pokerAssignment&&(disturbance||finishedShift()&&(ambient||visits>0||!stops.some(o=>["slot","roulette","blackjack","poker","seat"].includes(o.type))))){
    if(!leaving){leaving={};releaseGroup();}
    const near=lanes.filter(p=>!reserved.has(key(...p))||key(...p)===key(...cellAt))
     .map(tile=>leg(key(...cellAt),stops[0],reserved,key(...tile))).filter(p=>p.length).sort((a,b)=>a.length-b.length)[0];
    yieldAt.delete(group);
    if(near?.length>1){next=near[1];reserved.add(key(...next));if(ambient)leaving.wait=0;}
    else if(near?.length===1){
     if(disturbance&&!leaving.called){
      leaving.called=true;disturbance.escort=security?.meet(group)??false;
      if(disturbance.escort)effects.incident?.("escort");
     }
     leaving.open=(leaving.open??0)+dt;effects.doors?.();
     if(leaving.open>(disturbance?.escort ? (effects.training?.()?.guard ? .6 : .85) : .3)){
      group.rotation.y=Math.PI;group.position.z-=dt*1.73;paint(t,true,0,0,"leaving");
      if(group.position.z<-floor.h*depth/2-.353){group.visible=false;group.userData.retired=true;reserved.delete(key(...cellAt));}
     }
     return;
    }else{
     if(ambient){
      const [x,y]=cellAt,best=egressDistance.get(key(x,y)),opts=[];
      for(let j=0;j<4;j++){
       const p=[x+dx[j],y+dz[j]],k=key(...p);
       if(cellInside(p)&&!reserved.has(k)&&egressDistance.get(k)<best)opts.push(p);
      }
      opts.sort((a,b)=>egressDistance.get(key(...a))-egressDistance.get(key(...b)));
      if(opts.length){next=opts[0];reserved.add(key(...next));leaving.wait=0;}
     }
     if(!next){
      if(ambient&&(leaving.wait??0)>.8){
       const [x,y]=cellAt,distance=egressDistance.get(key(x,y)),wanted=new Set();
       for(let j=0;j<4;j++){
        const p=[x+dx[j],y+dz[j]],k=key(...p);
        if(cellInside(p)&&egressDistance.get(k)<distance&&reserved.has(k))wanted.add(k);
       }
       if(wanted.size)yieldAt.set(group,{wanted,from:key(x,y)});
      }
      leaving.wait=(leaving.wait??0)+dt;
      if(leaving.wait>(ambient?10:6)){yieldAt.delete(group);group.visible=false;group.userData.retired=true;reserved.delete(key(...cellAt));}
      return;
     }
    }
   }
   // Only an idle actor yields a requested next tile. Finish an active
   // round or drink normally, and reserve the sidestep like any other move.
   if(ambient&&!post&&!next&&!leaving&&real-lastYield>6&&yieldAt.size){
    const from=key(...cellAt),requests=[...yieldAt.values()];
    if(requests.some(r=>r.wanted.has(from))){
     const [x,y]=cellAt,choices=[];
     for(let j=0;j<4;j++){
      const p=[x+dx[j],y+dz[j]],k=key(...p);
      if(!cellInside(p)||reserved.has(k)||!egressDistance.has(k)||egressDistance.get(k)===0||
         requests.some(r=>r.from===k||r.wanted.has(k)))continue;
      choices.push(p);
     }
     choices.sort((a,b)=>egressDistance.get(key(...b))-egressDistance.get(key(...a)));
     if(choices.length){
      next=choices[0];reserved.add(key(...next));lastYield=real;pause=.65;
     }
    }
   }
   if(!next&&pause>0)pause=Math.max(0,pause-dt);
   else if(!next){
    if(guest&&!ambient&&effects.current){
     const routed=shiftCast(layout,effects.current())[id];
     if(routed&&routed[0]!==stops[0]){stops=routed;section=stops.length-1;}
    }
    function findDock(item){
     if(guest&&practiceId===item.id)return {dock:null,path:null};
     let dock=null,path=null;
     for(const slot of docks.get(item)||[]){
      if(occupiedSeats.has(slot.key))continue;
      const r=leg(key(...cellAt),item,reserved,key(...slot.tile));
      if(r.length&&(!path||r.length<path.length)){path=r;dock=slot;}
     }
     return {dock,path};
    }
    let to=(section+1)%stops.length,target=stops[to];
    if(target?.type!=="bar")preferredBar=null;
    else if(preferredBar&&stops.includes(preferredBar)){target=preferredBar;to=stops.indexOf(target);}
    let matched=null;
    if(guest&&!pokerAssignment&&target?.id===practiceId){section=to;pause=.45;paint(t,false);return;}
    if(pokerAssignment){
     const assignment=pokerAssignment,g=assignment.group;
     target=g.target;to=stops.indexOf(target);
     const blocked=new Set(reserved);
     for(const m of g.members)if(m.guest.id!==id)blocked.add(key(...m.slot.tile));
     const route=leg(key(...cellAt),target,blocked,key(...assignment.slot.tile));
     matched={dock:assignment.slot,path:route};
    }
    const atBar=ambient&&target.type==="bar";
    // If the near counter is full or blocked, try the other one before
    // counting a lost order. Reuse this route while taking the first step.
    let barPath=null;
    if(atBar&&guest){
     const from=key(...cellAt);
     barPath=barOps.hasSpace(target.id)?toFront(from,target):[];
     // At departure compare expected wait with extra walking. Never
     // switch queues mid-route just because a drink has been served.
     const waitAt=o=>typeof barOps.delay==="function"?barOps.delay(o.id):barOps.hasSpace(o.id)?0:Infinity;
     const cost=(p,o)=>p.length?p.length+waitAt(o)*2:Infinity;
     if(!barPath.length||!preferredBar&&barStocks.length>1&&waitAt(target)>0&&stops[section]?.type!=="bar"&&barPath.length>2)for(const other of barStocks){
      if(other===target||!barOps.hasSpace(other.id))continue;
      const alt=toFront(from,other);
      if(!alt.length||cost(alt,other)>=cost(barPath,target))continue;
      target=other;barPath=alt;to=stops.indexOf(other);break;
     }
     preferredBar=barPath.length>1?target:null;
    }
    if(atBar&&guest&&!barOps.hasSpace(target.id)){
     barOps.divert();
     if(mood){reason="wait";mood=serviceMood(mood,"wait");group.userData.mood={...mood};}
     section=to;pause=stops.length>1?.75:2.65;visits++;
     paint(t,false,0,0,"bar-busy");return;
    }
    let choice=null,route=barPath;
    if(guest&&!atBar&&target.type!=="poker"||guest&&matched)({dock:choice,path:route}=matched??findDock(target));
    if(guest&&ambient&&(target.type==="seat"||target.type==="poker"&&!pokerTables.has(target.id))&&!choice){
     section=to;pause=.4;paint(t,false);return;
    }
    if(guest&&ambient&&!atBar&&target.type!=="poker"&&(docks.get(target)?.length??0)>0&&!choice){
     // Prefer another reachable game with a free seat to stopping at a busy one.
     // Do not break an existing round or reserve a distant seat.
     for(let step=1;step<stops.length;step++){
      const n=(to+step)%stops.length,item=stops[n];
      if(item.type==="bar"||item.type==="seat"||item.type==="poker")continue;
      const alt=findDock(item);
      if(alt.dock){target=item;to=n;choice=alt.dock;route=alt.path;break;}
     }
    }
    if(post&&post.length===1)route=[cellAt];
    if(post&&post.length>1){
     const dest=post[cellAt===post[0]?1:0];
     if(!reserved.has(key(...dest)))route=[cellAt,dest];
     else route=[];
    }
    route??=post?[]:leg(key(...cellAt),target,reserved);
    if(route.length>1){
     next=route[1];reserved.add(key(...next));retries=0;
    }else if(route.length===1){
     section=to;retries=0;
     if(choice&&target.type==="poker"&&!pokerTables.has(target.id)){pause=.45;return;}
     if(choice){occupiedSeats.add(choice.key);docking={slot:choice,stage:"approach",part:0,f:0,target,cohort:pokerAssignment?.group??null};}
     else{
      if(guest){
       greet(t,target);
       if(atBar){lastBar=target;barTicket=barOps.enqueue(target.id,id,selectDrink(plan?.profile,id,generation,visits));if(!barTicket)visits++;}
       else if(ambient&&target.type!=="poker")visits++;
      }
      pause=role==="waiter"?1.5:ambient?(plan?.linger??3):2.55;
     }
    }else{
     if(!pokerAssignment&&++retries>=4){section=to;retries=0;}
     pause=.37+id*.05;
    }
   }
   const [x,z]=worldCell(cellAt),[u,v]=worldCell(next||cellAt);
   if(next)f=Math.min(1,f+dt*(role==="waiter"?1.69:ambient&&leaving?1.69:1.26)/Math.hypot(u-x,v-z));
   group.position.x=x+(u-x)*f;group.position.z=z+(v-z)*f;
   if(next)group.rotation.y=approachAngle(group.rotation.y,Math.atan2(u-x,v-z),dt);
   else{
    const [cx,cy]=center(stops[section]);
    group.rotation.y=approachAngle(group.rotation.y,Math.atan2(cx-floor.w/2-x,(cy-floor.h/2)*depth-z),dt);
   }
   paint(t,!!next,0,0,next?"walk":"floor");
   if(f===1){reserved.delete(key(...cellAt));cellAt=next;next=null;f=0;if(post)pause=1.8+.6*Math.sin(t+id);}
  });
 }
 if(ambient&&lanes.length){
  const carry=effects.residents??[],staffStarts=new Set();
  // Rebuilding a room can restore guests onto the very posts just allocated
  // to employees. Reserve those cells only while residents are restored;
  // the existing adjacent-cell recovery then chooses a legal alternative.
  if(carry.length&&bar&&team){
   const planned=[...servedBy.values(),...patrol.slice(0,Math.max(0,team-servedBy.size)).flat()];
   for(const p of planned){const k=key(...p);if(!reserved.has(k)){reserved.add(k);staffStarts.add(k);}}
  }
  for(let i=0;i<Math.min(pokerTables.size?5:3,Math.max(0,...carry.map(guest=>guest.slot+1),vacation.length?Math.max(pokerTables.size?4:1,vacation.length+1):0));i++){
   const resident=carry.find(guest=>guest.slot===i)??null;
   if(resident&&staffStarts.size){
    const probes=residentProbes(resident).filter(legalResidentCell);
    // Never hide or send an admitted visitor outside solely to make room
    // for a newly allocated staff post. In an exceptionally full local
    // pocket let that visitor keep the only legal adjacent cell.
    if(!probes.some(p=>!reserved.has(key(...p)))){
     const spare=probes.find(p=>staffStarts.has(key(...p)));
     if(spare){const k=key(...spare);staffStarts.delete(k);reserved.delete(k);}
    }
   }
   const trip=visit(i,resident?.generation??0);
   traveler("guest",i,trip.stations.length?trip.stations:[waiting],resident);
  }
  for(const k of staffStarts)reserved.delete(k);
 }else if(flow&&flow.phase!=="ready")shiftCast(layout,flow).forEach((stops,i)=>traveler("guest",i,stops));
 if(bar&&(ambient||flow?.phase!=="ready"))for(let i=0;i<team;i++){
  if(ambient){
   const helper=[...servedBy][i];
   if(helper&&!reserved.has(key(...helper[1]))){traveler("waiter",i+(pokerTables.size?8:4),[helper[0]],null,[helper[1]]);continue;}
   const walk=patrol.find(pair=>pair.every(p=>!reserved.has(key(...p))));
   if(walk)traveler("waiter",i+(pokerTables.size?8:4),[bar],null,walk);
   continue;
  }
  const preferred=flow?.choice==="floor"||flow?.choice==="lounge"?targets.filter(o=>o.type==="seat"):
   flow?.choice==="counter"?[]:targets.slice().reverse();
  const order=[bar,...preferred];
  const start=i%order.length;
  traveler("waiter",i+(pokerTables.size?8:4),[...order.slice(start),...order.slice(0,start)]);
 }
 // One instanced contact layer for the whole crew, including new hires.
 if(typeof document!=="undefined"&&people.length){
  const tex=document.createElement("canvas");tex.width=tex.height=48;
  const ctx=tex.getContext("2d"),gradient=ctx.createRadialGradient(24,24,1,24,24,24);
  gradient.addColorStop(0,"#09051bcc");gradient.addColorStop(1,"#09051b00");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,48,48);
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1.111,.85).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false}),people.length);
  shade.frustumCulled=false;parent.add(shade);
  const m=new T.Matrix4();
  people.push(()=>{
   for(let i=0;i<shade.count;i++){
    const actor=parent.children[i],{x,z}=actor.position;
    shade.setMatrixAt(i,m.makeTranslation(x,actor.visible?.017:-100,z));
   }
   shade.instanceMatrix.needsUpdate=true;
  });
 }
 return people;
}
