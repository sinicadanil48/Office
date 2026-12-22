import {observeIncome} from "./income-window.mjs?v=44";
import {observeStaff} from "./staff-performance.mjs?v=43";
import {observeObject,recordObjectBill} from "./object-performance.mjs?v=43";
import {delay,recordDelayVisit,roomDelay} from "./diagnostics.mjs?v=43";
import {recordContractVisit,updateContracts} from "./contracts.mjs?v=43";
// Economy v2: paid events continue across owned businesses while Office is
// active. Prices and operating costs of NEW orders are explicit; older saved
// purchase costs and locked quotes remain untouched.
export const ECONOMY_VERSION=3;
export const expansionTarget=b=>b.level===1?100:500;
export const expansionCost=b=>(b.h?360000:120000)*b.level;
export const expressCost=140;
const legacyProducts=[36,54,79,112],portfolioV2Products=[144,216,316,448];
const serviceScale=(b,g)=>g.economyVersion>=3?(b.h?7:9):g.economyVersion>=2?(b.h?3:4):1;
const productPriceFor=(g,dish)=>g.economyVersion>=3?products[dish][2]:g.economyVersion>=2?portfolioV2Products[dish]:legacyProducts[dish];
const ingredientPriceFor=(g,k)=>g.economyVersion>=3?supply[k]:g.economyVersion>=2?portfolioV2Supply[k]:portfolioV2Supply[k]/4;
const portfolioV2Supply=[32,28,60,104];

export const items={
 cafe:[['Кофейный стол','Кавовий столик',40000,1],['Бистро','Бістро',90000,2],['Диван у окна','Диван біля вікна',160000,3]],
 hotel:[['Стандарт','Стандарт',95000,1],['Комфорт','Комфорт',210000,2],['Люкс','Люкс',350000,3]]
}
export const cafeTableMultiplier=t=>[1,1.42,2.1][t]??1;
export const cafeProfiles=[['Быстрый кофе','Швидка кава',55,1.9],['Горячее блюдо','Гаряча страва',78,1.25],['Встреча за столом','Зустріч за столом',82,1.05]]
export const cafeGuestProfile=g=>Number.isInteger(g.cafeProfile)&&g.cafeProfile>=0&&g.cafeProfile<3?g.cafeProfile:g.partner?2:g.id%5<3?0:1
export function cafeMenuStats(b){return b.menuStats??={items:Array.from({length:4},()=>({quantity:0,revenue:0,ingredients:0})),profiles:Array.from({length:3},()=>({served:0,lost:0}))}}
export const products=[['Эспрессо','Еспресо',720,0,4],['Латте','Лате',1250,1,6],['Панкейки','Панкейки',1800,2,9],['Бранч','Бранч',2600,3,12]]
export const amenities=[['Свежие полотенца', 'Свіжі рушники',36,3.2,8],['Вода в номер', 'Вода в номер',24,2.1,6],['Доп. подушка', 'Додаткова подушка',60,4.1,9]]
export function hotelStock(b){return b.roomStock??=[12,10,8]}
export function housekeepingStats(b){return b.housekeeping??={completed:0,express:0,queueSeconds:0,workSeconds:0}}
export const cleanPhase=r=>r?.dirty?(r.cleanPhase||'waiting'):'ready'
export function hotelRestock(s,b,i){
 if(!b.h||!amenities[i]||hotelStock(b)[i]>16||!spend(s,b,amenities[i][2]*8))return false
 b.roomStock[i]+=8;return true
}
export const rates=[4100,6900,10300], supply=[65,55,120,190], jobs={
 cafe:[['Бариста', 'Бариста',45000],['Повар', 'Кухар',100000],['Официант', 'Офіціант',55000]],
 hotel:[['Администратор', 'Адміністратор',120000],['Горничная', 'Покоївка',145000],['Портье', 'Портьє',160000]]}
export const hotelLobbyCatalog=[['Скамья ожидания','Лава очікування',140000,1,18,4,.45],['Диван ожидания','Диван очікування',260000,2,32,8,.53]]
export const hotelLobby=b=>b.lobby??=[null,null]
export const lobbySpot=i=>[.65+3.45*i,-4.43]
export const lobbySeat=(slot,seat)=>{const [x,z]=lobbySpot(slot);return [x+(seat===0?-.44:.44),z+.06]}
export const lobbyBusy=(b,i)=>b.guests.some(g=>g.lounge?.slot===i&&!g.done)
export function buyLobby(s,b,t,i){if(!b.h||![0,1].includes(i)||!hotelLobbyCatalog[t]||hotelLobby(b)[i]||b.level<hotelLobbyCatalog[t][3]||!spend(s,b,hotelLobbyCatalog[t][2],true))return false;hotelLobby(b)[i]={t,paid:s.test?0:hotelLobbyCatalog[t][2]};return true}
export function moveLobby(b,i,to){if(!b.h||![0,1].includes(i)||![0,1].includes(to)||!hotelLobby(b)[i]||hotelLobby(b)[to]||lobbyBusy(b,i))return false;hotelLobby(b)[to]=hotelLobby(b)[i];hotelLobby(b)[i]=null;return true}
export function sellLobby(s,b,i){const o=hotelLobby(b)[i];if(!b.h||!o||lobbyBusy(b,i))return false;const refund=Math.floor(o.paid*.55);hotelLobby(b)[i]=null;s.wallet+=refund;b.costs-=refund;return true}
export function lobbyOccupancy(b){return {capacity:hotelLobby(b).filter(Boolean).length*2,occupied:b.guests.filter(g=>g.lounge&&!g.done).length,seated:b.guests.filter(g=>g.lounge?.phase==='sit'&&g.k==='line').length,used:b.lobbyUses||0}}
function freeLobbySeat(b){for(let slot=0;slot<2;slot++)if(hotelLobby(b)[slot])for(let seat=0;seat<2;seat++)if(!b.guests.some(g=>g.lounge?.slot===slot&&g.lounge.seat===seat&&!g.done))return {slot,seat,phase:'walk'};return null}
export const ENTRANCE_Z=5.27,ENTRANCE_X=-5.55,OUTSIDE_Z=6.03
// Keep simultaneous appointments visually separated outside the entrance.
function nextEntryZ(b,extra=[]){const people=[...b.guests,...extra].flatMap(g=>g.partner?[g,g.partner]:[g]);return Math.min(OUTSIDE_Z+3,Math.max(OUTSIDE_Z,...people.filter(g=>g.z>=OUTSIDE_Z-.18&&Math.abs(g.x-ENTRANCE_X)<.22&&g.k!=='exit').map(g=>g.z+.55)))}
export const spot=i=>[-3.2+(i%3)*3.58,i<3?-.52:2.96]
export const home=(h,j,n)=>h?[[ -3.5+n,-4.5],[.3+n,-2.86],[2.9+n,-2.86]][j]:[[-2.49-n*.8,-4.42],[-3.35-n*.64,-4.42],[-3.4+n*.8,-2.95]][j]
function person(p){return {x:p[0],z:p[1],a:0,path:[]}}
function worker(h,j,n){return {...person(home(h,j,n)),j,n,id:0}}
export function unit(t,paid){return {t,paid,busy:0,dirty:false,clean:0}}
export const decorCatalog=[
 ['Зелёное панно','Зелене панно',60000,100000,1,2],
 ['Дизайнерский свет','Дизайнерське світло',140000,220000,2,4],
 ['Медиа-панель','Медіапанель',240000,360000,3,6]
]
export const decor=b=>b.decor??=[null,null]
export const decorSpot=i=>[3.35+i*1.72,2.58,-5.04]
export const decorPrice=(b,t)=>decorCatalog[t]?.[b.h?3:2]??0
export const decorMood=b=>Math.min(8,decor(b).reduce((sum,o)=>sum+(decorCatalog[o?.t]?.[5]||0),0))
export function buyDecor(s,b,t,i){if(![0,1].includes(i)||!decorCatalog[t]||b.level<decorCatalog[t][4]||decor(b)[i]||!spend(s,b,decorPrice(b,t),true))return false;decor(b)[i]={t,paid:s.test?0:decorPrice(b,t)};return true}
export function moveDecor(b,i,to){if(![0,1].includes(i)||![0,1].includes(to)||!decor(b)[i]||decor(b)[to])return false;decor(b)[to]=decor(b)[i];decor(b)[i]=null;return true}
export function sellDecor(s,b,i){const o=decor(b)[i];if(![0,1].includes(i)||!o)return false;const refund=Math.floor(o.paid*.55);b.costs-=refund;s.wallet+=refund;decor(b)[i]=null;return true}
export function create(h){
 let b={h,time:0,next:2,serial:0,rep:68,level:1,rev:0,expenses:0,served:0,lost:0,open:true,
  costs:0,stock:[24,12,8,6],auto:false,enabled:[true,true,false,false],prices:[1,1,1,1],plan:3,credit:2,rooms:Array(6).fill(null),crew:[],guests:[],log:[],tips:0}
 decor(b);if(h){hotelStock(b);hotelDemand(b);housekeepingStats(b);hotelLobby(b);b.roomAuto=true}else{cafeEquipment(b);cafeMenuStats(b)}
 for(let j of (h?[0,1,2]:[0,2]))b.crew.push(worker(h,j,0))
 return b
}
export function fresh(test=false){return {test,wallet:1250000,owned:[],cafe:create(false),hotel:create(true)}}
export function spend(s,b,c,capital=false){
 if(!Number.isFinite(c)||c<0||(!s.test&&s.wallet<c))return false
 if(!s.test)s.wallet-=c
 b[capital?'costs':'expenses']+=c;return true
}
export function expand(s,b){
 const l=b.level
 if(l>=3||!s.test&&(b.served<expansionTarget(b)||b.rep<60+l*6))return false
 if(!spend(s,b,expansionCost(b),true))return false
 b.level++;return true
}
export function hire(s,b,j){
 const n=b.crew.filter(w=>w.j===j).length
 if(n>=2||!jobs[b.h?'hotel':'cafe'][j]||!spend(s,b,jobs[b.h?'hotel':'cafe'][j][2]*(1+n),true))return false
 const w=worker(b.h,j,n);[w.x,w.z]=workHome(b,j,n);b.crew.push(w)
 if(!b.h&&j===1&&!n)b.enabled[2]=true
 return true
}
export const capacity=b=>[0,3,4,6][b.level]
// Two independent kitchen positions, never part of the reception furniture.
export const equipment=[
 ['Кофейная станция','Кавова станція',140000,0,1.25],
 ['Кухонный модуль','Кухонний модуль',340000,1,1.35],
 ['Витрина десертов','Вітрина десертів',200000,-1,1]
]
export const equipmentSpot=i=>[.35+i*3.45,-3.62]
export const cafeEquipment=b=>b.equipment??=[null,null]
export function workHome(b,j,n){
 const slot=!b.h?cafeEquipment(b).findIndex(o=>o&&equipment[o.t]?.[3]===j):-1
 if(slot<0)return home(b.h,j,n)
 const [x,z]=equipmentSpot(slot);return [x-.32+n*.64,z-.82]
}
export function equipmentBusy(b,i){
 const o=cafeEquipment(b)[i],j=o?equipment[o.t]?.[3]:-1
 return j>=0&&(b.crew.some(w=>w.j===j&&!!w.id)||b.guests.some(g=>(g.k==='ready'?pickupPlan(b,g):g.k==='pickup'?g.pickup?.points.slice(g.pickup.index):[])?.some(p=>p.slot===i)))
}
function repositionCrew(b){
 for(const w of b.crew)if(!w.id&&!w.returning){
  const pos=workHome(b,w.j,w.n)
  if(!b.rooms.some(Boolean)){[w.x,w.z]=pos;w.path=[]}
  else if(Math.hypot(w.x-pos[0],w.z-pos[1])>.02)w.path=[pos]
 }
}
export function buyEquipment(s,b,t,i){
 if(b.h||!Number.isInteger(i)||i<0||i>1||!equipment[t]||cafeEquipment(b)[i]||cafeEquipment(b).some(o=>o?.t===t))return false
 const price=equipment[t][2]
 if(!spend(s,b,price,true))return false
 b.equipment[i]={t,paid:s.test?0:price};repositionCrew(b);return true
}
export function moveEquipment(b,i,to){
 if(b.h||![0,1].includes(i)||![0,1].includes(to)||!cafeEquipment(b)[i]||b.equipment[to]||equipmentBusy(b,i))return false
 b.equipment[to]=b.equipment[i];b.equipment[i]=null;repositionCrew(b);return true
}
export function sellEquipment(s,b,i){
 if(b.h||![0,1].includes(i)||!cafeEquipment(b)[i]||equipmentBusy(b,i))return false
 const refund=Math.floor(b.equipment[i].paid*.55)
 b.equipment[i]=null;b.costs-=refund;s.wallet+=refund;repositionCrew(b);return true
}
export const trainingCourses=Object.freeze([{level:1,visits:15,cost:1,speed:1.35},{level:2,visits:100,cost:2.5,speed:1.50},{level:3,visits:350,cost:5,speed:1.65}].map(Object.freeze))
export const trainingLevel=(b,j)=>b.skills?.[j]===true?1:Number.isInteger(b.skills?.[j])?Math.max(0,Math.min(3,b.skills[j])):0
export const trainingMultiplier=(b,j)=>trainingCourses[trainingLevel(b,j)-1]?.speed??1
export function trainingStatus(b,j,test=false){
 const job=jobs[b.h?'hotel':'cafe'][j],level=trainingLevel(b,j),next=trainingCourses[level],staff=b.crew.some(w=>w.j===j);
 return {level,speed:trainingMultiplier(b,j),next,staff,price:next&&job?Math.round(job[2]*next.cost):0,allowed:!!(job&&next&&staff&&b.level>=next.level&&(test||b.served>=next.visits))}
}
export function workRate(b,w,g){
 if(!w)return 1
 const training=trainingMultiplier(b,w.j)
 if(b.h||g.k!=='cook')return training
 const o=cafeEquipment(b).find(o=>o&&equipment[o.t]?.[3]===w.j)
 return training*(o?equipment[o.t][4]:1)
}
export const available=(b,i)=>Number.isInteger(i)&&i>=0&&i<6
export const price=(b,t)=>t===0&&b.credit>0?0:items[b.h?'hotel':'cafe'][t][2]
export const blocked=(b,i)=>!!(b.rooms[i]?.reservation||b.rooms[i]?.cafeReserved||b.rooms[i]?.busy||b.rooms[i]?.dirty||b.rooms[i]?.renovation||b.crew.some(w=>w.returning===i&&w.path.length))
export const roomUpgradeLevel=r=>Math.min(2,Math.max(0,Math.trunc(Number(r?.upgrade)||0)))
export const roomFittingsCatalog=[['Телевизор','Телевізор',70000,0,240,3],['Мини-бар','Мінібар',110000,1,410,2],['Рабочее место','Робоче місце',140000,1,540,2]]
export const roomFittings=r=>Array.isArray(r?.fittings)?r.fittings:[null,null]
export const roomFitBonus=r=>roomFittings(r).reduce((sum,o)=>sum+(roomFittingsCatalog[o?.t]?.[4]||0),0)
export const roomRate=(b,r)=>Math.round(rates[r.t]*b.prices[r.t]*(1+.10*roomUpgradeLevel(r))+roomFitBonus(r))
export function installRoomFitting(s,b,i,t){
 const r=b.rooms[i],item=roomFittingsCatalog[t];if(!b.h||!r||!item||blocked(b,i)||roomFittings(r)[item[3]]||!spend(s,b,item[2],true))return false
 r.fittings??=[null,null];const paid=s.test?0:item[2];r.fittings[item[3]]={t,paid};r.paid=(r.paid||0)+paid;return true
}
export function removeRoomFitting(s,b,i,slot){
 const r=b.rooms[i],fit=roomFittings(r)[slot];if(!b.h||!r||blocked(b,i)||!fit)return false
 const paid=Math.max(0,Number(fit.paid)||0),credit=Math.floor(paid*.55);r.fittings[slot]=null;r.paid=Math.max(0,(r.paid||0)-paid);s.wallet+=credit;b.costs-=credit;return true
}
export function roomFitMood(r,g){
 return roomFittings(r).reduce((total,fit)=>{const a=roomFittingsCatalog[fit?.t];return total+(a?a[5]+(fit.t===2&&!g.booking&&hotelProfile(g)===1?4:0):0)},0)
}
export const hotelProfiles=[['Экономный гость','Бюджетний гість',0,5.2,.15],['Деловой гость','Діловий гість',1,1.1,1.4],['Ценитель комфорта','Поціновувач комфорту',2,.65,2.3]]
export const hotelGuestProfile=(id,rep)=>{const roll=(id*17+Math.floor(id/7)*3)%10,budget=rep<60?6:rep<85?4:3,business=rep<60?9:rep<85?8:7;return roll<budget?0:roll<business?1:2}
export const hotelProfile=g=>g.booking?null:Number.isInteger(g.profile)&&g.profile>=0&&g.profile<3?g.profile:g.id%3
export function hotelDemand(b){return b.demand??={visits:[0,0,0],matched:[0,0,0],missed:[0,0,0]}}
// A pair waiting for a double room must not block a single guest from
// taking a vacant standard room. Bookings and earlier compatible parties
// retain priority; the same reception worker and room locks still apply.
export function hotelCanBypass(b,g){
 if(!b.h||g.partner||g.booking)return false
 const queue=b.guests.filter(x=>x.k==='line'),at=queue.indexOf(g)
 if(at<=0||!queue.slice(0,at).every(x=>x.partner&&!x.booking))return false
 const free=b.rooms.filter((r,i)=>r&&!blocked(b,i))
 return free.some(r=>r.t===0)&&!free.some(r=>r.t>=1)
}
export function hotelRoomChoice(b,g,indices){
 if(g.booking)return indices.includes(g.room)?g.room:null
 const p=hotelProfile(g),profile=hotelProfiles[p];if(!profile)return null
 const [, ,preferred,priceWeight,upgradeWeight]=profile
 let best=-Infinity,selected=null
 for(const i of indices){const r=b.rooms[i];if(!r||blocked(b,i)||g.partner&&r.t<1)continue
  const preference=p===1&&roomFittings(r).some(o=>o?.t===2)?1.8:p===2&&roomFittings(r).some(o=>o?.t===0||o?.t===1)?.8:0
  const score=-12*Math.abs(preferred-r.t)-priceWeight*roomRate(b,r)/rates[r.t]+upgradeWeight*roomUpgradeLevel(r)+preference+.0001*((g.id*5+i)%6)
  if(score>best){best=score;selected=i}
 }
 return selected
}
export const renovationCost=r=>r?Math.round(items.hotel[r.t][2]*(roomUpgradeLevel(r)===0?.45:.70)):0
export function startRenovation(s,b,i){
 const r=b.rooms[i]
 if(!b.h||!r||blocked(b,i)||roomUpgradeLevel(r)>=2||b.rooms.some(o=>o?.renovation))return false
 const price=renovationCost(r);if(!spend(s,b,price,true))return false
 if(!s.test)r.paid=(Number.isFinite(r.paid)?r.paid:0)+price
 const level=roomUpgradeLevel(r)+1
 r.renovation={level,remaining:level===1?16:27,phase:'arrive',
  worker:{...person([ENTRANCE_X,OUTSIDE_Z]),id:-1000-i,contractor:true,room:i,path:visit(ENTRANCE_X,i,true)}}
 return true
}
function contractors(b){return b.rooms.flatMap(r=>r?.renovation?.worker?[r.renovation.worker]:[])}
function repairRooms(b,dt){
 b.rooms.forEach((r,i)=>{
  const job=r?.renovation;if(!job)return
  const w=job.worker,moving=move(w,dt,b)
  if(job.phase==='arrive'&&!moving){job.phase='work';w.a=1.7}
  else if(job.phase==='work'){
   job.remaining=Math.max(0,job.remaining-dt)
   if(job.remaining<=0){
    r.upgrade=job.level;job.phase='leave'
    w.path=[...through(i,false),[ENTRANCE_X,-2.28],[ENTRANCE_X,OUTSIDE_Z]]
   }
  }else if(job.phase==='leave'&&!moving)delete r.renovation
 })
}
const stat=(key,value,target,action=null)=>({key,value,target,done:value>=target,action})
export function masteryCriteria(b,tier){
 const rooms=b.rooms.filter(Boolean),trained=Object.values(b.skills??{}).filter(Boolean).length,
  diversity=new Set(rooms.map(r=>r.t)).size,equipped=b.h?rooms.filter(r=>roomUpgradeLevel(r)>0).length:cafeEquipment(b).filter(Boolean).length
 if(tier===1)return [stat('rooms',rooms.length,1,'shop'),stat('served',b.served,5,'guests')]
 if(tier===2)return [stat('level',b.level,2,'shop'),stat('served',b.served,100,'guests'),stat('rooms',rooms.length,3,'shop'),stat('trained',trained,1,'crew'),
  stat('rep',Math.floor(b.rep),65,'guests'),stat(b.h?'roomsUpgraded':'equipment',equipped,1,b.h?'shop':'shop')]
 return [stat('level',b.level,3,'shop'),stat('served',b.served,b.h?700:1100,'guests'),stat('rooms',rooms.length,6,'shop'),stat('types',diversity,3,'shop'),stat('trained',trained,2,'crew'),
  stat('rep',Math.floor(b.rep),b.h?90:85,'guests'),stat(b.h?'roomsUpgraded':'equipment',equipped,b.h?3:2,'shop'),
  ...(b.h?[stat('requests',b.roomServiceServed??0,30,'prices')]:[stat('people',b.peopleServed??b.served,1450,'guests')])]
}
function savedMastery(b){return Number.isSafeInteger(b.mastery?.tier)?Math.max(0,Math.min(3,b.mastery.tier)):0}
export function recordMastery(b){
 let tier=savedMastery(b),prior=tier
 while(tier<3&&masteryCriteria(b,tier+1).every(g=>g.done))tier++
 if(tier!==prior)b.mastery={tier,at:b.time}
 return tier
}
export function businessMastery(b){
 const tier=savedMastery(b),goals=tier<3?masteryCriteria(b,tier+1):[]
 return {tier,next:Math.min(3,tier+1),goals,done:goals.filter(g=>g.done).length,nextAction:goals.find(g=>!g.done)?.action}
}
export function swapTestHall(s,id){
 if(!s.test||!['hotel','cafe'].includes(id))return false
 const backups=s.backups??={}
 const old=s[id]
 s[id]=backups[id]??create(old.h)
 backups[id]=old
 return true
}
export function place(s,b,i,t,from=-1){
 if(!available(b,i)||b.rooms[i])return false
 if(from>=0){
  let r=b.rooms[from]
  if(!r||blocked(b,from))return false
  b.rooms[i]=r;b.rooms[from]=null
 }else{
  let it=items[b.h?'hotel':'cafe'][t]
  if(!it||it[3]>b.level||b.rooms.filter(Boolean).length>=capacity(b))return false
  const cost=price(b,t)
  if(!spend(s,b,cost,true))return false
  if(!cost)b.credit--
  b.rooms[i]=unit(t,s.test?0:cost)
 }
 return true
}
export function sell(s,b,i){
 let r=b.rooms[i]
 if(!r||blocked(b,i)||b.rooms.filter(Boolean).length<=1)return false
 const credit=Math.floor(r.paid*.55);b.costs-=credit;s.wallet+=credit;b.rooms[i]=null;return true
}
export const restockAmount=(b,i)=>supply[i]?Math.max(0,Math.min(12,Math.floor(60-b.stock[i]-(b.delivery?.count[i]||0)-(b.cafeEvent?.reserved?.[i]||0)))):0
export function restock(s,b,i){
 const n=restockAmount(b,i)
 if(!n||!spend(s,b,n*supply[i]))return false
 b.stock[i]+=n;return true
}
// Only an actual physical handoff credits a new wholesale delivery.
// Legacy in-flight orders retain their original promised arrival time.
export const supplierPoint=Object.freeze([-1.43,-2.83])
export function supplierStatus(b){
 if(!b.delivery)return b.supplier?.phase==='leave'?'leave':'none'
 return b.supplier?.phase==='unloading'?'unloading':b.supplier?.phase==='arrive'?'arrive':b.supplier?.phase==='waiting'?'waiting':'road'
}
function supplyArrive(b){
 if(b.delivery?.physical&&b.time>=b.delivery.at-12&&!b.supplier){
  b.supplier={...person([ENTRANCE_X,OUTSIDE_Z]),supplier:true,id:36,phase:'arrive',path:[[ENTRANCE_X,-2.28],[supplierPoint[0],-2.28],[...supplierPoint]]}
 }
}
function supplyStep(b,dt){
 const a=b.supplier;if(!a)return
 if(a.phase!=='leave'&&!b.delivery?.physical){delete b.supplier;return}
 if(a.phase==='arrive'){
  if(!move(a,dt,b)){a.phase='waiting';a.a=Math.PI}
 }else if(a.phase==='waiting'){
  if(b.time>=b.delivery.at-2.5){a.phase='unloading';a.readyAt=Math.max(b.delivery.at,b.time+2.5)}
 }else if(a.phase==='unloading'&&b.time>=a.readyAt){
  b.delivery.count.forEach((n,i)=>b.stock[i]+=n);delete b.delivery
  a.phase='leave';delete a.readyAt;a.path=[[supplierPoint[0],-2.28],[ENTRANCE_X,-2.28],[ENTRANCE_X,OUTSIDE_Z]]
 }else if(a.phase==='leave'&&!move(a,dt,b))delete b.supplier
}
export const recipe=i=>[[0],[0,1],[1,2],[0,2,3]][i]
export const menuOK=(b,i)=>b.enabled[i]&&(i!==3||b.level>=2)&&(i<2||b.crew.some(w=>w.j===1))
export const validDish=(b,i)=>menuOK(b,i)&&recipe(i).every(k=>b.stock[k]>0)
export const eventPackages=Object.freeze([
 {label:['Кофе к встрече','Кава до зустрічі'],level:2,dishes:[0,1],seconds:25},
 {label:['Бизнес-ланч на двоих','Бізнес-ланч на двох'],level:3,dishes:[2,3],seconds:40}
].map(x=>Object.freeze({...x,dishes:Object.freeze(x.dishes)})))
export function cafeEventQuote(b,i,t){
 const r=b.rooms[i],pkg=eventPackages[t];if(!r||!pkg||b.h)return null;
 const lines=pkg.dishes.map(d=>({dish:d,amount:Math.round(products[d][2]*b.prices[d]*cafeTableMultiplier(r.t)*1.12)})),reserved=[0,0,0,0];
 pkg.dishes.forEach(d=>recipe(d).forEach(k=>reserved[k]++));return {lines,reserved,quote:lines.reduce((sum,l)=>sum+l.amount,0)}
}
export function canCafeEvent(b,i,t){
 const r=b.rooms[i],pkg=eventPackages[t],q=cafeEventQuote(b,i,t);
 return !!(!b.h&&b.open&&!b.cafeEvent&&pkg&&b.level>=pkg.level&&b.rooms.filter(Boolean).length>=2&&r?.t>=1&&!blocked(b,i)&&pkg.dishes.every(d=>menuOK(b,d))&&q.reserved.every((n,k)=>b.stock[k]>=n))
}
export function scheduleCafeEvent(b,i,t){
 if(!canCafeEvent(b,i,t))return false;
 const q=cafeEventQuote(b,i,t),pkg=eventPackages[t];q.reserved.forEach((n,k)=>b.stock[k]-=n);
 b.cafeEvent={slot:i,package:t,at:b.time+pkg.seconds,arrived:false,economyVersion:ECONOMY_VERSION,...q};b.rooms[i].cafeReserved=true;return true
}
function releaseCafeEvent(b,restore){
 const e=b.cafeEvent;if(!e)return;
 if(restore)e.reserved.forEach((n,k)=>b.stock[k]+=n);
 if(b.rooms[e.slot])delete b.rooms[e.slot].cafeReserved;delete b.cafeEvent
}
export function cancelCafeEvent(b){if(b.h||!b.cafeEvent||b.cafeEvent.arrived)return false;releaseCafeEvent(b,true);return true}
function cafeEventArrival(b){
 const e=b.cafeEvent;if(!e||e.arrived||b.time<e.at)return;
 e.arrived=true;const id=++b.serial,z=nextEntryZ(b),partner={...person([ENTRANCE_X,z+.55]),id,companion:true,path:[[ENTRANCE_X,-1.80]]};
 b.guests.unshift({...person([ENTRANCE_X,z]),k:'line',id,i:-1,mood:100,wait:0,t:0,max:0,path:[[ENTRANCE_X,-2.25]],product:e.lines[0].dish,partner,cafeProfile:2,cafeEvent:true,room:e.slot,economyVersion:e.economyVersion??1});
}
function move(p,dt,b){
 const q=p.path[0];if(!q)return false
 if(q.length===3&&b.rooms[q[2]]?.door<.96)return true
 const dx=q[0]-p.x,dz=q[1]-p.z,d=Math.hypot(dx,dz),l=Math.min(d,dt*(b.h?2.9:p.j===2&&p.id?2.75:1.8))
 // The same doorway gates both arriving and leaving NPC, even at accelerated simulation speeds.
 if(d>.0001&&Math.abs(p.x-ENTRANCE_X)<.46&&(b.entryDoor||0)<.96){
  const next=p.z+dz*l/d
  if((p.z<=ENTRANCE_Z&&next>=ENTRANCE_Z)||(p.z>=ENTRANCE_Z&&next<=ENTRANCE_Z))return true
 }
 if(d>.0001){p.x+=dx*l/d;p.z+=dz*l/d;p.a=Math.atan2(dx,dz)}
 if(d<=l+.001)p.path.shift()
 return !!p.path.length
}
const aisle=i=>spot(i)[0]-1.62

const route=(x,z,i)=>[[x,-2.28],[aisle(i),-2.28],[aisle(i),z]]
const back=i=>[[aisle(i),spot(i)[1]],[aisle(i),-2.28]]
// An aisle and a cross passage remain clear for every legal combination of rooms.
// A waypoint marked with a room number cannot be traversed until its door has opened.
export const door=i=>{let [x,z]=spot(i);return [x-.65,z+1.39]}
export function through(i,enter=true){
 const [x,z]=spot(i),u=x-.65
 const p=[[aisle(i),-2.28],[aisle(i),z+1.84],[u,z+1.84],[u,z+.93,i]]
 return enter?p:[[u,z+.93],[u,z+1.84,i],p[1],p[0]]
}
function visit(x,i,staff){let [u,z]=spot(i);return [[x,-2.28],...through(i),[u-.65,z+(staff?.56:-.14)]]}
function entrance(b,dt){
 const near=[...b.crew,...b.guests,...b.guests.flatMap(g=>g.partner?[g.partner]:[]),...contractors(b),...(b.supplier?[b.supplier]:[])].some(a=>Math.abs(a.x-ENTRANCE_X)<.55&&Math.abs(a.z-ENTRANCE_Z)<.98)
 b.entryDoor=Math.min(1,Math.max(0,(b.entryDoor||0)+(near?4:-2.7)*dt))
}
function doors(b,dt){
 const all=[...b.crew,...b.guests,...b.guests.flatMap(g=>g.partner?[g.partner]:[]),...contractors(b)]
 b.rooms.forEach((r,i)=>{
  if(!r)return
  const [x,z]=door(i)
  const near=all.some(a=>Math.abs(a.x-x)<.57&&Math.abs(a.z-z)<.78)
  r.door=Math.min(1,Math.max(0,(r.door||0)+(near?3.2:-2.2)*dt))
 })
}
// Keep all legacy ownership, bills and in-progress tasks. Reroute old waypoints
// once so walkers cannot follow a saved v2 path through a new wall.
export function upgrade(s){
 for(const key of ['hotel','cafe']){
  const b=s[key]
  // Legacy profiles initialized even the two properties that weren't purchased yet.
  const unused=!b.plan&&!s.owned.some(o=>o.id===key)&&!b.costs&&!b.time&&!b.serial&&!b.expenses&&!b.rev
  if(unused&&b.rooms.every((r,i)=>i<2?r?.t===0&&r.paid===0:!r))s[key]=create(b.h)
  else migrate(b)
  decor(s[key]);if(key==='hotel'){hotelStock(s[key]);hotelDemand(s[key]);housekeepingStats(s[key]);hotelLobby(s[key])}else{cafeEquipment(s[key]);cafeMenuStats(s[key])}recordMastery(s[key])
 }
 return s
}
export function migrate(b){
 if(b.plan===3)return b
 b.plan=3;b.credit=0
 for(let g of b.guests){
  if(g.i<0)continue
  let [x,z]=spot(g.i)
  if(g.k==='exit'){g.path=[[ENTRANCE_X,OUTSIDE_Z]];g.x=-5.55;continue}
  if(['order','check','out'].includes(g.k))continue
  if(g.k==='walk'||g.k==='leave'){
   g.z=-2.28;g.x=-3.55
   g.path=g.k==='leave'?[[-2.6,-2.28],[-2.6,-3]]:b.h?visit(g.x,g.i,false):[...route(g.x,z,g.i),[x-.81,z]]
  }else{
   g.path=[];g.x=x-(b.h?(['bags','carry'].includes(g.k)?.65:.16):.81);g.z=z+(b.h?.08:0)
  }
 }
 for(let w of b.crew){
  const g=b.guests.find(a=>a.id===w.id),i=w.id<0?-1-w.id:g?.i
  ;[w.x,w.z]=workHome(b,w.j,w.n);w.path=[]
  if(w.id<0||['carry','service','deliver'].includes(g?.k))w.path=b.h?visit(w.x,i,true):route(w.x,spot(i)[1]+.57,i)
 }
 return b
}
function releaseWorker(b,w,g){
 w.id=0;let p=workHome(b,w.j,w.n)
 if(w.z>-2.15){w.returning=g.i;w.path=[...(b.h?through(g.i,false):back(g.i)),[p[0],-2.28],p]}
 else w.path=[p]
}
function release(b,g){for(let w of b.crew.filter(w=>w.id===g.id))releaseWorker(b,w,g)}
function stage(g,k,t=0){g.k=k;g.t=g.max=t}
// Reactions carry only visual information. The actual service events remain
// authoritative; no random mood, spending or reputation adjustments.
const reactionLife={impatient:4,help:3,served:4,amenity:4,missed:5,delighted:5,paid:3,lost:5}
function react(b,g,kind){g.reaction={kind,at:b.time,until:b.time+reactionLife[kind]}}
export function visibleReactions(b,limit=4){
 return b.guests.filter(g=>g.reaction&&Object.hasOwn(reactionLife,g.reaction.kind)&&Number.isFinite(g.reaction.at)&&g.reaction.at<=b.time&&g.reaction.until>b.time&&g.reaction.until-g.reaction.at<=reactionLife[g.reaction.kind]+.001&&!g.done)
 .sort((a,c)=>c.reaction.at-a.reaction.at||a.id-c.id).slice(0,limit)
}

export function boost(b,id){
 let g=b.guests.find(a=>a.id===id)
 if(!g||g.k==='exit'||g.helped)return false
 react(b,g,'help');g.helped=true;g.mood=Math.min(100,g.mood+18);g.t*=.5;if(!b.h&&g.k==='cook'&&Array.isArray(g.prep))for(const task of g.prep)task.remaining*=.5;return true
}
function feedback(b,g,m){
 b.rep=Math.max(25,Math.min(100,b.rep+(m-b.rep)*.045))
 const diagnostic=recordDelayVisit(b,g,!g.amount);const reason=!g.amount?(diagnostic.main?'delay:'+diagnostic.main:b.h?'full':products.some((_,i)=>validDish(b,i))?'full':'stock'):m<65?'slow':g.extra?.failed?'breakfastMissing':g.extra&&!g.extra.pending?'extra':g.cafeEvent?'cafeEvent':g.booking?'booking':g.requestFailed?'amenityMissing':g.selfService?'minibar':g.amenityDelivered?'amenity':g.helped?'help':m>=85?'excellent':'normal'
 b.log.unshift({reason,wait:Math.round(g.wait),id:g.id,amount:g.amount||0,m:Math.round(m),i:g.i,product:g.product,party:g.partner?2:1,secondProduct:g.secondProduct,delay:diagnostic.main,delaySeconds:Math.round(diagnostic.seconds)})
 b.log.length=Math.min(6,b.log.length)
}
function settle(s,b,g,lost=false){
 release(b,g)
 if(g.i>=0){
  const r=b.rooms[g.i];r.busy=0
  if(b.h){r.dirty=true;r.dirtySince=b.time;r.clean=0;r.cleanPhase='waiting';delete r.cleanTotal;delete r.cleanStartedAt}
 }
 if(lost){react(b,g,'lost');b.lost++;if(b.h&&!g.booking)hotelDemand(b).missed[hotelProfile(g)]++;if(!b.h){cafeMenuStats(b).profiles[cafeGuestProfile(g)].lost++;if(g.cafeEvent){releaseCafeEvent(b,true);b.cafeEventsMissed=(b.cafeEventsMissed||0)+1}}feedback(b,g,24)}
 else{
  const tip=g.mood>=85?Math.ceil(g.bill*.09):0
  g.amount=g.bill+tip;b.tips+=tip;recordObjectBill(b.rooms[g.i],g,tip,b.time)
  const wages=((b.h?54:9)+b.crew.length*(b.h?5:1)+(b.h?12*b.rooms[g.i].t+(g.partner?8:0):g.product*2+(g.partner?6+(g.secondProduct??0)*2:0)))*serviceScale(b,g)+(g.economyVersion>=3?Math.ceil(g.bill*(b.h?.10:.08)):0)
  if(b.h&&!g.booking){const p=hotelProfile(g),d=hotelDemand(b);d.visits[p]++;if(g.product===hotelProfiles[p][2])d.matched[p]++}if(b.h&&g.partner)b.pairStays=(b.pairStays||0)+1
  if(!b.h){if(g.cafeEvent)b.cafeEventsServed=(b.cafeEventsServed||0)+1;const stats=cafeMenuStats(b);stats.profiles[cafeGuestProfile(g)].served++;for(const line of g.orderLines??[]){const item=stats.items[line.dish];if(item&&Number.isFinite(line.amount)){item.quantity++;item.revenue+=line.amount;item.ingredients+=recipe(line.dish).reduce((sum,k)=>sum+ingredientPriceFor(g,k),0)}}}
  b.rev+=g.amount;b.expenses+=wages;b.peopleServed=(b.peopleServed??b.served)+(g.partner?2:1);b.served++
  if(!s.test)s.wallet+=g.amount-wages
  recordContractVisit(b,g);react(b,g,tip?'delighted':'paid');feedback(b,g,g.mood)
 }
 stage(g,'exit')
 g.path=[...(g.i>=0&&!b.h?back(g.i):g.lounge?[[g.x,-2.28]]:[]),[-5.56,-2.28],[-5.56,OUTSIDE_Z]];if(g.lounge)g.lounge.phase='leave'
 if(g.partner){
  const [x,z]=g.i>=0?spot(g.i):[g.partner.x,g.partner.z]
  g.partner.path=b.h?[[g.partner.x,-2.28],[-5.56,-2.28],[-5.56,OUTSIDE_Z+.45]]:g.i>=0?[[x+.81,z+.93],[x-.81,z+.93],...back(g.i),[-5.56,-2.28],[-5.56,OUTSIDE_Z+.45]]:
   [[-5.56,g.partner.z],[-5.56,-2.28],[-5.56,OUTSIDE_Z+.45]]
 }
}
export function arrival(b){
 if(!b.rooms.some(Boolean)||!b.open||b.h&&b.rooms.filter(Boolean).every(r=>r.reservation)||b.guests.filter(g=>g.k==='line').length>=4)return
 let id=++b.serial
 const pair=b.h?id%5===0&&b.rooms.some(r=>r?.t>=1):id%3===0
 const entryZ=nextEntryZ(b);const partner=pair?{...person([ENTRANCE_X,entryZ+.45]),id,companion:true,path:[[ENTRANCE_X,-1.80]]}:null
 b.guests.push({...person([ENTRANCE_X,entryZ]),k:'line',id,i:-1,mood:98,wait:0,t:0,max:0,
  path:[[-5.55,-2.25]],product:(id*7+Math.floor(id/5))%4,helped:false,economyVersion:ECONOMY_VERSION,...(b.h?{profile:hotelGuestProfile(id,b.rep)}:{cafeProfile:partner?2:id%5<3?0:1}),...(partner?{partner}:{})})
}
export function cafeDishPreference(b,g){
 const profile=cafeGuestProfile(g),odd=g.id%2,order=profile===0?(odd?[0,1,2,3]:[1,0,2,3]):profile===1?(odd?[2,3,1,0]:[3,2,1,0]):(odd?[1,2,0,3]:[2,1,3,0]);
 return order.filter(k=>validDish(b,k)).sort((a,c)=>(order.indexOf(a)+cafeProfiles[profile][3]*(b.prices[a]-1))-(order.indexOf(c)+cafeProfiles[profile][3]*(b.prices[c]-1)))
}
export function pairOrder(b,g){
 const order=cafeDishPreference(b,g)
 if(g.id%2&&b.special!=null&&validDish(b,b.special))order.unshift(b.special)
 for(const first of new Set(order)){
  const remaining=b.stock.slice()
  recipe(first).forEach(k=>remaining[k]--)
  if(!g.partner)return [first]
  const second=[...order.filter(k=>k!==first),first].find(k=>recipe(k).every(i=>remaining[i]>0))
  if(second!==undefined)return [first,second]
 }
 return null
}
const prepRole=dish=>dish<2?0:1
function addPrep(tasks,dish,seconds){
 const role=prepRole(dish);let task=tasks.find(t=>t.role===role)
 if(!task){task={role,remaining:0,total:0};tasks.push(task)}
 task.remaining+=seconds;task.total+=seconds
}
export function prepPlan(g){
 const tasks=[],first=g.product,second=g.secondProduct
 addPrep(tasks,first,products[first][4])
 if(g.partner&&Number.isInteger(second))addPrep(tasks,second,prepRole(first)===prepRole(second)?Math.ceil(products[second][4]*.65):products[second][4])
 if(g.extra&&Number.isInteger(g.extra.dish))addPrep(tasks,g.extra.dish,g.extra.delay||3)
 return tasks
}
const prepRemaining=g=>Math.max(0,...g.prep.map(t=>t.remaining))
function restorePrep(b,g){
 if(Array.isArray(g.prep))return
 // A save from an earlier build may already have the whole order assigned to
 // one worker. Complete precisely its saved remaining time before new jobs.
 if(g.k==='cook'){
  const w=b.crew.find(w=>w.id===g.id&&w.j<2),role=w?.j??prepRole(Math.max(g.product,g.secondProduct??0));
  g.prep=[{role,remaining:Math.max(0,g.t||0),total:Math.max(0,g.max||g.t||0)}];return
 }
 g.prep=prepPlan(g)
}
function queuePrep(b,g,tasks){
 let working=false
 for(const task of tasks){if(task.remaining<=0)continue;const w=b.crew.find(w=>w.id===g.id&&w.j===task.role);if(w||assign(b,g,task.role))working=true}
 return working
}
export function prepStatus(b,g){
 if(!Array.isArray(g.prep))return []
 return g.prep.map(t=>{const worker=b.crew.find(w=>w.id===g.id&&w.j===t.role);return {role:t.role,done:t.remaining<=0,working:!!worker&&!worker.path.length,seconds:Math.ceil(t.remaining/(worker?workRate(b,worker,g):1))}})
}
function advancePrep(b,g,dt){
 restorePrep(b,g);queuePrep(b,g,g.prep)
 const blockedTask=g.prep.find(t=>t.remaining>0&&!b.crew.some(w=>w.id===g.id&&w.j===t.role));if(blockedTask)delay(g,blockedTask.role===0?'barista':'cook',dt);
 for(const task of g.prep){
  const w=b.crew.find(w=>w.id===g.id&&w.j===task.role);if(!w)continue
  if(task.remaining>0&&!w.path.length)task.remaining=Math.max(0,task.remaining-dt*workRate(b,w,g))
  if(task.remaining<=0)releaseWorker(b,w,g)
 }
 g.t=prepRemaining(g)
 if(g.prep.every(t=>t.remaining<=0)){release(b,g);delete g.prep;stage(g,'ready')}
}
// Ready food is collected from its real station. One trip can pick up
// both parts of a mixed order, with no second ingredient or wallet charge.
export function pickupPlan(b,g){
 const order=[g.product,...(g.partner?[g.secondProduct]:[]),...(g.extra&&Number.isInteger(g.extra.dish)?[g.extra.dish]:[])].filter(Number.isInteger)
 const points=[]
 for(const dish of order){
  const role=prepRole(dish);let point=points.find(p=>p.role===role)
  if(!point){
   const slot=cafeEquipment(b).findIndex(o=>o&&equipment[o.t]?.[3]===role),x=slot>=0?equipmentSpot(slot)[0]:role===0?-2.08:-3.96
   point={role,slot,x,z:-2.76,dishes:[]};points.push(point)
  }
  point.dishes.push(dish)
 }
 return points.sort((a,c)=>a.x-c.x)
}
function pickupPath(w,p){return [[w.x,-2.28],[p.x,-2.28],[p.x,p.z]]}
export function readyPlates(b){
 if(b.h)return []
 const result=new Map()
 for(const g of b.guests){
  const points=g.k==='ready'?pickupPlan(b,g):g.k==='pickup'?g.pickup?.points.slice(g.pickup.index):null
  for(const p of points??[])if(!result.has(p.role))result.set(p.role,p)
 }
 return [...result.values()]
}
function assign(b,g,j,path=[]){
 let w=b.crew.find(w=>w.j===j&&!w.id&&!w.path.length)
 if(!w)return false
 w.id=g.id;w.path=path;return true
}
export function step(s,b,dt=.25){
 if(!b.rooms.some(Boolean))return
 const h=b.h;const priorTime=b.time;b.time+=dt;for(const r of b.rooms)if(r)observeObject(r,dt);for(const w of b.crew)observeStaff(w,dt)
 if(b.delivery&&!b.delivery.physical&&b.time>=b.delivery.at){
  b.delivery.count.forEach((n,i)=>b.stock[i]+=n);delete b.delivery
 }
 if(!h)cafeEventArrival(b)
 if(h){
  const due=b.rooms.map((r,i)=>({r,i,book:r?.reservation})).filter(({book})=>book&&!book.arrived&&b.time>=book.at)
   .sort((a,c)=>a.book.at-c.book.at||(a.book.seq??a.i)-(c.book.seq??c.i))
  if(due.length){
   // Older bookings already in the reception line retain priority; multiple
   // same-time arrivals are ordered by reservation sequence, not slot index.
   const earlier=b.guests.filter(g=>g.k==='line'&&g.booking),arrivals=[]
   for(const {r,i,book} of due){book.arrived=true;const id=++b.serial,z=nextEntryZ(b,arrivals),pair=book.party===2&&r.t>=1;
    const partner=pair?{...person([ENTRANCE_X,z+.55]),id,companion:true,path:[[ENTRANCE_X,-1.80]]}:null;
    arrivals.push({...person([ENTRANCE_X,z]),k:'line',id,i:-1,mood:100,wait:0,t:0,max:0,
     path:[[-5.55,-2.25]],product:r.t,booking:book,room:i,economyVersion:book.economyVersion??1,...(partner?{partner}:{})})
   }
   b.guests=[...earlier,...arrivals,...b.guests.filter(g=>!earlier.includes(g))]
  }
 }
 if(!h)supplyArrive(b)
 entrance(b,dt)
 if(!h)supplyStep(b,dt)
 if(h){doors(b,dt);repairRooms(b,dt);const supplies=hotelStock(b);if(b.roomAuto!==false)for(let k=0;k<supplies.length;k++)if(supplies[k]<=2)hotelRestock(s,b,k)}
 if(!h&&b.auto&&b.open&&!b.delivery)for(let i=0;i<4;i++)if(b.stock[i]<3&&products.some((_,p)=>menuOK(b,p)&&recipe(p).includes(i)))restock(s,b,i)
 let avg=b.rooms.filter(Boolean).map(r=>b.prices[r.t])
 if(!h)avg=products.map((_,i)=>menuOK(b,i)?b.prices[i]:0).filter(Boolean)
 if(b.time>=b.next){
  const rate=avg.reduce((a,v)=>a+v,0)/(avg.length||1)||1
  b.next=b.time+(h?43:17)*Math.pow(rate,1.8)*85/(b.rep+15)/(1+.31*(b.level-1))
  arrival(b)
 }
 for(let w of b.crew){if(!move(w,dt,b)&&w.z<-2.4){w.a=0;delete w.returning}}
 if(h){
  const dirty=b.rooms.map((r,i)=>({r,i})).filter(({r})=>r?.dirty);for(const {r} of dirty)r.dirtySince??=b.time;
  dirty.sort((x,y)=>x.r.dirtySince-y.r.dirtySince||x.i-y.i)
  const stock=hotelStock(b),urgent=b.guests.filter(g=>g.k==='request'&&(g.requestWait||0)>=6&&stock[g.requestType??0]>0&&!(g.requestType===1&&roomFittings(b.rooms[g.i]).some(o=>o?.t===1))).length
  for(const {r,i} of dirty){
   let w=b.crew.find(w=>w.id===-1-i)
   if(!w){
    const idle=b.crew.filter(w=>w.j===1&&!w.id&&!w.path.length)
    // Reserve an idle maid for an urgent occupied-room request, unless an
    // older dirty room has already waited too long. No category starves.
    if(!idle.length||urgent>=idle.length&&b.time-r.dirtySince<35){r.cleanPhase='waiting';continue}
    w=idle[0];w.id=-1-i;w.path=visit(w.x,i,true);r.clean=r.cleanTotal=r.express?2:12;r.cleanPhase='travel'
   }else if(w.path.length)r.cleanPhase='travel'
   else{
    r.cleanTotal??=r.express?Math.max(.05,r.clean):12;r.cleanStartedAt??=b.time;
    r.clean=Math.max(0,r.clean-dt*trainingMultiplier(b,1));const frac=r.clean/Math.max(.05,r.cleanTotal)
    r.cleanPhase=frac>.75?'linen':frac>.25?'floor':'inspect'
    if(r.clean<=0){const st=housekeepingStats(b);st.completed++;if(r.express)st.express++;st.queueSeconds+=Math.max(0,r.cleanStartedAt-r.dirtySince);st.workSeconds+=Math.max(0,b.time-r.cleanStartedAt+dt);r.dirty=false;r.express=false;delete r.cleanTotal;delete r.cleanStartedAt;delete r.dirtySince;delete r.cleanPhase;release(b,{id:w.id,i})}
   }
  }
 }
 let n=0
 for(let g of b.guests){
  let moving=move(g,dt,b),partnerMoving=g.partner?move(g.partner,dt,b):false
  if(g.k==='exit'){if(!moving&&!partnerMoving)g.done=true;continue}
  if(!['stay','eat','out','leave'].includes(g.k)){
   g.wait+=dt;g.mood=Math.max(15,g.mood-dt*(g.k==='line'?(h?(g.lounge?.phase==='sit'?.13:.5):1.15):h?.22:g.k==='pickup'?.08:g.partner?.28:.56))
  }
  if(g.mood<=60&&!g.waitReaction&&!['stay','eat','out','leave'].includes(g.k)){g.waitReaction=true;react(b,g,'impatient')}
  if(g.k==='line'){
   let rank=n++,target=-2.25+rank*.93,canAdvance=rank===0||hotelCanBypass(b,g)
   if(!g.booking&&g.wait>(h?90+(g.waitBonus||0):cafeProfiles[cafeGuestProfile(g)][2])){settle(s,b,g,true);continue}
   if(h&&g.lounge){
    const l=g.lounge;
    if(canAdvance&&l.phase!=='leave'){
     l.phase='leave';g.path=[[g.x,-2.28],[-5.55,-2.28],[-5.55,target]];continue
    }
    if(l.phase==='leave'){
     if(!moving&&!g.path.length)delete g.lounge;else continue
    }else{
     if(l.phase==='sit')delay(g,'queue',dt);
     if(!moving&&!g.path.length&&l.phase==='walk'){
      l.phase='sit';const item=hotelLobbyCatalog[hotelLobby(b)[l.slot]?.t];if(item){g.waitBonus=Math.max(g.waitBonus||0,item[4]);g.mood=Math.min(100,g.mood+item[5]);b.lobbyUses=(b.lobbyUses||0)+1;g.a=0}
     }
     continue
    }
   }
   if(h&&!canAdvance&&rank>0&&!moving&&!g.path.length&&g.wait>=4&&!g.booking&&!g.partner&&!g.lounge&&!g.waitBonus){
    const free=freeLobbySeat(b);if(free){g.lounge=free;const [x,z]=lobbySeat(free.slot,free.seat);g.path=[[-5.55,-2.28],[x,-2.28],[x,-3.68],[x,z]];continue}
   }
   if(!moving&&Math.abs(g.z-target)>.02)g.path.push([-5.55,target])
   if(g.partner&&!partnerMoving&&Math.abs(g.partner.z-target-.45)>.03)g.partner.path.push([-5.55,target+.45])
   if(!canAdvance){if(!g.path.length&&!g.partner?.path.length)delay(g,'queue',dt);continue}
   if(g.path.length||g.partner?.path.length)continue
   let choices=b.rooms.map((r,i)=>r&&!blocked(b,i)?i:-1).filter(i=>i>=0)
   if(g.booking||g.cafeEvent)choices=[g.room]
   if(!choices.length){delay(g,h?roomDelay(b,g):'seats',dt);continue}
   const i=h?hotelRoomChoice(b,g,choices):choices[(g.id*5)%choices.length];if(i==null){delay(g,h&&g.partner?'double':'rooms',dt);continue}const r=b.rooms[i]
   if(h){
    if(!g.booking)g.economyVersion=ECONOMY_VERSION;
    if(!assign(b,g,0)){delay(g,'reception',dt);continue}g.decorBonus=decorMood(b);g.mood=Math.min(100,g.mood+g.decorBonus)
    g.bill=g.booking?.quote??Math.round(roomRate(b,r)*(g.partner?1.18:1));g.product=r.t;g.mood=Math.min(100,g.mood+3*roomUpgradeLevel(r)+roomFitMood(r,g)+(!g.booking&&r.t===hotelProfiles[hotelProfile(g)][2]?2:0))
    if(g.booking){delete r.reservation;b.booked=(b.booked||0)+1}
    stage(g,'check',g.partner?5:4)
   }else{
    const event=g.cafeEvent?b.cafeEvent:null;if(!event)g.economyVersion=ECONOMY_VERSION;
    if(g.cafeEvent&&(!event||!r||event.slot!==i||!r.cafeReserved)){settle(s,b,g,true);continue}
    const order=event?event.lines.map(l=>l.dish):pairOrder(b,g)
    if(!order){delay(g,products.some((_,p)=>menuOK(b,p))?'stock':'menu',dt);continue}
    if(!assign(b,g,2)){delay(g,'waiter',dt);continue}
    g.decorBonus=decorMood(b);const [p,second]=order
    g.special=!!(!event&&g.id%2&&b.special===p)
    g.product=p;if(second!==undefined)g.secondProduct=second
    if(event){g.orderLines=event.lines.map(l=>({...l}));g.bill=event.quote;releaseCafeEvent(b,false)}
    else{for(const food of order)recipe(food).forEach(k=>b.stock[k]--);g.orderLines=order.map((food,j)=>({dish:food,amount:Math.round(products[food][2]*b.prices[food]*cafeTableMultiplier(r.t)*(j===0&&g.special?1.12:1))}));g.bill=g.orderLines.reduce((sum,line)=>sum+line.amount,0)}
    stage(g,'order',g.partner?4:3)
   }
   g.i=i;g.occupiedAt=b.time;if(h&&g.partner)g.partner.i=i;r.busy=g.id;g.path=[[-4.15,-2.3],[-3.55,-2.98]]
   if(g.partner)g.partner.path=[[-4.75,-2.30],[-4.05,-2.64]]
   continue
  }
  if(!h&&g.k==='cook'){if(!moving&&!partnerMoving)advancePrep(b,g,dt);continue}
  const w=b.crew.find(w=>w.id===g.id),i=g.i,[x,z]=spot(i)
  if(moving||partnerMoving||w?.path.length)continue
  if(g.t>0&&(g.t=Math.max(0,g.t-dt*workRate(b,w,g)))>0)continue
  switch(g.k){
   case 'check':case 'order':
    release(b,g);stage(g,'walk')
    g.path=h?visit(g.x,i,false):[...route(g.x,z,i),[x-.81,z]]
    if(g.partner)g.partner.path=h?[...visit(g.partner.x,i,false),[x-.65,z+.48]]:[...route(g.partner.x,z+.94,i),[x-.81,z+.94],[x+.81,z+.94],[x+.81,z]]
    break
   case 'walk':
    g.a=h?-Math.PI/2:Math.PI/2;if(g.partner){g.partner.a=-Math.PI/2;g.mood=Math.min(100,g.mood+8)}stage(g,h?'bags':'ticket');break
   case 'ticket':{
    const tasks=prepPlan(g);if(queuePrep(b,g,tasks)){g.prep=tasks;stage(g,'cook',prepRemaining(g))}else delay(g,tasks[0]?.role===1?'cook':'barista',dt)
    break
   }
   case 'cook':release(b,g);stage(g,'ready');break
   case 'ready':case 'bags':{
    const j=2,p=b.crew.find(v=>v.j===j&&!v.id&&!v.path.length)
    if(!p){delay(g,h?'porter':'waiter',dt);break}
    if(h){if(assign(b,g,j,visit(p.x,i,true)))stage(g,'carry',2)}
    else{
     const points=pickupPlan(b,g)
     if(points.length&&assign(b,g,j,pickupPath(p,points[0]))){g.pickup={points,index:0,picked:[]};stage(g,'pickup',.5)}
    }
    break
   }
   case 'pickup':{
    const p=g.pickup;if(!w||!p||!p.points?.[p.index]){
     release(b,g);delete g.pickup;stage(g,'ready');break
    }
    p.picked.push(...p.points[p.index].dishes);p.index++
    if(p.index<p.points.length){w.path=pickupPath(w,p.points[p.index]);stage(g,'pickup',.5)}
    else{w.path=route(w.x,z+.57,i);stage(g,'deliver',2)}
    break
   }
   case 'request':{
    g.requestType??=(g.id+g.product)%amenities.length
    const stock=hotelStock(b),j=g.requestType,p=b.crew.find(v=>v.j===1&&!v.id&&!v.path.length)
    if(j===1&&stock[j]>0&&roomFittings(b.rooms[i]).some(o=>o?.t===1)){
     stock[j]--;g.serviced=true;g.amenityDelivered=true;g.selfService=true;react(b,g,'amenity');b.roomServiceServed=(b.roomServiceServed||0)+1;g.mood=Math.min(100,g.mood+amenities[j][4]);stage(g,'stay',12);break
    }
    if(stock[j]>0&&p&&assign(b,g,1,visit(p.x,i,true))){
     stock[j]--;g.requestWait=0;stage(g,'service',amenities[j][3]);break
    }
    delay(g,stock[j]>0?'maid':'amenityStock',dt);g.requestWait=(g.requestWait||0)+dt
    // A guest is never trapped indefinitely merely because supplies or staff ran out.
    if(g.requestWait>=24){g.serviced=true;g.requestFailed=true;react(b,g,'missed');g.mood=Math.max(15,g.mood-12);b.roomServiceMissed=(b.roomServiceMissed||0)+1;stage(g,'stay',12)}
    break
   }
   case 'deliver':release(b,g);delete g.pickup;g.mood=Math.min(100,g.mood+(g.decorBonus||0));react(b,g,'served');if(cafeEquipment(b).some(o=>o?.t===2))g.mood=Math.min(100,g.mood+5);stage(g,'eat',13);break
   case 'eat':stage(g,'pay',2);break
   case 'pay':settle(s,b,g);break
   case 'carry':release(b,g);g.path=[[x-.16,z+.18]];if(g.partner)g.partner.path=[[x-.16,z+.56]];stage(g,'stay',22+g.product*6+(g.partner?4:0));break
   case 'stay':
    if(!g.serviced){g.requestType=(g.id+g.product)%amenities.length;g.requestWait=0;stage(g,'request');break}
    stage(g,'leave');g.path=[[x-.65,z+.18],...through(i,false),[-2.6,-2.28],[-2.6,-3]];if(g.partner)g.partner.path=[[x-.65,z+.56],...through(i,false),[-3.3,-2.28],[-3.3,-2.8]];break
   case 'breakfast-wait':{
    const meal=g.breakfast,p=b.crew.find(w=>w.j===2&&!w.id&&!w.path.length)
    if(!meal){stage(g,'stay',4);break}
    if(p&&(meal.paid||spend(s,b,g.extra.cost))){meal.paid=true;if(assign(b,g,2,visit(p.x,i,true))){stage(g,'breakfast-deliver',2);break}}
    delay(g,'porter',dt);meal.wait+=dt;
    if(meal.wait>=24){g.extra.pending=false;g.extra.failed=true;g.mood=Math.max(15,g.mood-4);react(b,g,'missed');b.breakfastMissed=(b.breakfastMissed||0)+1;stage(g,'stay',meal.resume);delete g.breakfast}
    break
   }
   case 'breakfast-deliver':{
    if(!w){stage(g,'breakfast-wait');break}
    release(b,g);g.extra.pending=false;g.extra.delivered=true;g.bill+=g.extra.amount;g.mood=Math.min(100,g.mood+5);b.breakfastServed=(b.breakfastServed||0)+1;react(b,g,'served');
    g.a=Math.PI/2;stage(g,'breakfast-eat',g.extra.delay);break
   }
   case 'breakfast-eat':{const resume=g.breakfast?.resume??4;delete g.breakfast;stage(g,'stay',resume);break}
   case 'service':release(b,g);react(b,g,'amenity');g.serviced=true;g.requestType??=(g.id+g.product)%amenities.length;g.amenityDelivered=true
    b.roomServiceServed=(b.roomServiceServed||0)+1;g.mood=Math.min(100,g.mood+amenities[g.requestType][4]);stage(g,'stay',12);break
   case 'leave':if(assign(b,g,0))stage(g,'out',3);else delay(g,'reception',dt);break
   case 'out':settle(s,b,g);break
  }
 }
 b.guests=b.guests.filter(g=>!g.done)
 updateContracts(b);observeIncome(b);if(Math.floor(priorTime)!==Math.floor(b.time))recordMastery(b)
}

// The optional second item is charged only when the original bill closes.
// The hotel can exchange room turnover for an extended stay.
export function offer(b,g){
 if(!g||g.extra||g.i<0)return null
 if(!b.h){
  if(!['order','walk','ticket','cook'].includes(g.k))return null
  const dish=g.product===0?1:0
  if(!validDish(b,dish))return null
  return {dish,amount:Math.round(productPriceFor(g,dish)*b.prices[dish]*.72),delay:3}
 }
 if(g.k!=='stay'||g.serviced)return null
 return g.id%2?{amount:Math.round(g.bill*.2),delay:16,cost:0}:{amount:g.economyVersion>=3?680:48*serviceScale(b,g),delay:4,cost:g.economyVersion>=3?180:16*serviceScale(b,g)}
}
export function extra(s,b,id){
 const g=b.guests.find(x=>x.id===id),o=offer(b,g)
 if(!o)return false
 if(b.h){
  if(o.cost>0){
   if(!s.test&&s.wallet<o.cost)return false;
   // Breakfast becomes a real porter task. The guest is not billed until
   // it arrives; ingredient cost is paid once when a porter takes the job.
   g.extra={...o,pending:true};g.breakfast={resume:g.t,wait:0,paid:false};stage(g,'breakfast-wait');return true
  }
  g.t+=o.delay;g.max+=o.delay
 }else{
  for(let k of recipe(o.dish))b.stock[k]--
  if(g.k==='cook'){restorePrep(b,g);addPrep(g.prep,o.dish,o.delay);g.t=prepRemaining(g);g.max=Math.max(g.max||0,g.t)}
  if(Array.isArray(g.orderLines))g.orderLines.push({dish:o.dish,amount:o.amount})
 }
 g.mood=Math.min(100,g.mood+5)
 g.bill+=o.amount;g.extra=o
 return true
}
export function express(s,b,i){
 const r=b.rooms[i]
 if(!b.h||!r?.dirty||r.express||!spend(s,b,expressCost))return false
 r.express=true;if(r.clean>0){const phase=Math.max(.001,r.clean/(r.cleanTotal||12));r.clean=Math.min(r.clean,2);r.cleanTotal=r.clean/phase}return true
}

export const bookingWindows=Object.freeze([{seconds:20,bonus:15,level:1},{seconds:40,bonus:20,level:2},{seconds:60,bonus:25,level:3}].map(Object.freeze))
export const bookingLimit=b=>{const n=b.rooms.filter(Boolean).length;return n===0?0:Math.min(b.level,Math.max(1,n-1))}
export const bookings=b=>b.rooms.map((r,i)=>r?.reservation?{i,...r.reservation}:null).filter(Boolean).sort((a,c)=>a.at-c.at||(a.seq??a.i)-(c.seq??c.i))
export const bookingQuote=(b,r,seconds=20,party=1)=>{const w=bookingWindows.find(w=>w.seconds===seconds);return w&&r?Math.round(roomRate(b,r)*(party===2?1.18:1)*(1+w.bonus/100)):0}
export function canReserve(b,i,seconds=20,party=1){
 const w=bookingWindows.find(w=>w.seconds===seconds),r=b.rooms[i]
 return !!(b.h&&b.open&&[1,2].includes(party)&&w&&b.level>=w.level&&r&&(party===1||b.level>=2&&r.t>=1)&&!blocked(b,i)&&bookings(b).length<bookingLimit(b))
}
export function reserve(b,i,seconds=20,party=1){
 if(!canReserve(b,i,seconds,party))return false
 const seq=(Number.isSafeInteger(b.bookingSeq)?b.bookingSeq:0)+1;b.bookingSeq=seq
 b.rooms[i].reservation={quote:bookingQuote(b,b.rooms[i],seconds,party),at:b.time+seconds,seconds,seq,party,economyVersion:ECONOMY_VERSION}
 return true
}
export function cancel(b,i){
 const r=b.rooms[i]
 if(!r?.reservation||r.reservation.arrived)return false
 delete r.reservation;return true
}
export function train(s,b,j){
 const status=trainingStatus(b,j,s.test);
 if(!status.allowed||!spend(s,b,status.price,true))return false;
 ;(b.skills??={})[j]=status.level+1;return true
}
export function wholesale(b){
 const count=b.stock.map((n,i)=>Math.max(0,Math.min([24,18,12,6][i],60-n-(b.cafeEvent?.reserved?.[i]||0))))
 return {count,cost:Math.ceil(count.reduce((sum,n,i)=>sum+n*supply[i],0)*.8)}
}
export function order(s,b){
 if(b.h||b.delivery||!b.rooms.some(Boolean))return false
 const pack=wholesale(b)
 if(!pack.cost||!spend(s,b,pack.cost))return false
 b.delivery={...pack,at:b.time+35,physical:true};return true
}
