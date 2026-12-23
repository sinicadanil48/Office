import {themeStatus} from "./themes.mjs?v=49";
import {GUARD_PRICE} from "./security.mjs?v=ultra8-v9-mobile-safe1";
import {objectPrices,waiterPrice,purchaseGate,resaleValue} from "./economy.mjs";
import {manageShift,operatingCapacity} from "./shifts.mjs?v=ultra8-v9-mobile-safe1";
import {courseStatus} from "./training.mjs";
import {condition,isMaintainable,maintenanceCost} from "./maintenance.mjs";
import {createRepairJob} from "./repair-job.mjs?v=ultra8-v9-mobile-safe1";
// Offline playtest uses a synthetic Office save. A host must inject its trusted
// Office wallet and persist each accepted state and receipt atomically.
const MAX=9_000_000_000_000_000,SHIFT=20_000;
const stakeOptions=Object.freeze([100,250,500,1000,2500]);
export const stakes=stakeOptions;
export const isCustomStake=value=>Number.isSafeInteger(value)&&value>=1&&value<=MAX;
export const floor=Object.freeze({w:12,h:9,door:[5,8]});
export const catalog=Object.freeze(Object.fromEntries(Object.entries({
 slot:{title:"Автомат",w:1,h:2,cost:objectPrices.slot,service:70},
 roulette:{title:"Рулетка",w:3,h:2,cost:objectPrices.roulette,service:140},
 blackjack:{title:"Блэкджек",w:3,h:2,cost:objectPrices.blackjack,service:120},
 poker:{title:"Покерный стол",w:4,h:2,cost:objectPrices.poker,service:160},
 bar:{title:"Барная стойка",w:4,h:2,cost:objectPrices.bar,service:140},
 desk:{title:"Стойка встречи",w:2,h:1,cost:objectPrices.desk,service:0},
 seat:{title:"Диван",w:2,h:1,cost:objectPrices.seat,service:0}
}).map(([k,v])=>[k,Object.freeze(v)])));
const defaultItems=[
 {id:1,type:"slot",x:1,y:2,turn:0},{id:2,type:"slot",x:2,y:2,turn:0},{id:3,type:"roulette",x:4,y:2,turn:0},
 {id:4,type:"blackjack",x:8,y:4,turn:0},{id:5,type:"bar",x:7,y:0,turn:0},{id:6,type:"seat",x:1,y:6,turn:0}
];
const wallets={
 layout:{floor:Object.freeze(floor)},
 games:Object.freeze(["slot","roulette","blackjack"])
};
export function createOfficeFixture(now=Date.now()){
 return {office:{balance:170000,casinoOwned:true},casino:{layout:structuredClone(defaultItems),serial:6,team:1,
  since:now,open:null,receipt:null,shift:null}};
}
// The City owns the wallet. A new hall provides no furnishings or staff.
export function emptyHall(now=Date.now()){
 return {layout:[],serial:0,team:0,since:now,open:null,receipt:null,shift:null};
}
const int=Number.isSafeInteger;
export function bounds(item){
 const {w,h}=catalog[item.type];
 return item.turn%2?{w:h,h:w}:{w,h};
}
const key=(x,y)=>x+","+y;
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
// The permanent north doorway is exactly over these two grid tiles.
export const entranceTiles=Object.freeze([[5,0],[6,0]].map(Object.freeze));
export function openEntrances(layout){
 return entranceTiles.filter(([x,y])=>!layout.some(o=>{
  const b=bounds(o);return x>=o.x&&x<o.x+b.w&&y>=o.y&&y<o.y+b.h;
 }));
}
function reachable(layout){
 const taken=new Map();
 for(const item of layout){
  if(!Object.hasOwn(catalog,item.type)||!int(item.x)||!int(item.y)||![0,1,2,3].includes(item.turn))return null;
  const {w,h}=bounds(item);
  if(item.x<0||item.y<0||item.x+w>floor.w||item.y+h>floor.h)return null;
  for(let y=item.y;y<item.y+h;y++)for(let x=item.x;x<item.x+w;x++){
   const k=key(x,y);
   if(taken.has(k)||y>=7&&[5,6].includes(x))return null;
   taken.set(k,item.id);
  }
 }
 const todo=[floor.door],seen=new Set([key(...floor.door)]);
 for(let i=0;i<todo.length;i++){
  const [x,y]=todo[i];
  for(const [dx,dy] of directions){
   const nx=x+dx,ny=y+dy,k=key(nx,ny);
   if(nx>=0&&nx<floor.w&&ny>=0&&ny<floor.h&&!seen.has(k)&&!taken.has(k)){seen.add(k);todo.push([nx,ny]);}
  }
 }
 return {taken,seen};
}
export function fits(layout,item){
 if(openEntrances([item]).length<2)return false;
 const candidate=layout.filter(x=>x.id!==item.id).concat(item),space=reachable(candidate);
 if(!space)return false;
 return candidate.every(o=>{
  const {w,h}=bounds(o);
  for(let x=o.x;x<o.x+w;x++)if(space.seen.has(key(x,o.y-1))||space.seen.has(key(x,o.y+h)))return true;
  for(let y=o.y;y<o.y+h;y++)if(space.seen.has(key(o.x-1,y))||space.seen.has(key(o.x+w,y)))return true;
  return false;
 });
}
export function walkingRoute(layout,object){
 const space=reachable(layout);
 if(!space||!object)return [floor.door];
 const {w,h}=bounds(object),destination=new Set();
 for(let x=object.x;x<object.x+w;x++)for(const y of [object.y-1,object.y+h])destination.add(key(x,y));
 for(let y=object.y;y<object.y+h;y++)for(const x of [object.x-1,object.x+w])destination.add(key(x,y));
 const start=floor.door,todo=[start],previous=new Map([[key(...start),null]]);
 for(let i=0;i<todo.length;i++){
  const [x,y]=todo[i],at=key(x,y);
  if(destination.has(at)){
   const result=[[x,y]];for(let p=previous.get(at);p;p=previous.get(key(...p)))result.push(p);
   return result.reverse();
  }
  for(const [dx,dy] of directions){
   const next=[x+dx,y+dy],k=key(...next);
   if(space.seen.has(k)&&!previous.has(k)){previous.set(k,[x,y]);todo.push(next);}
  }
 }
 return [start];
}
export function service(c){
 const count=k=>c.layout.filter(o=>o.type===k).length;
 const stations=c.layout.filter(o=>wallets.games.includes(o.type)||o.type==="poker");
 const bar=count("bar")>0,mult=bar?(100+c.team*12+(count("seat")?8:0)):100;
 const raw=stations.reduce((sum,o)=>sum+catalog[o.type].service,0)+(bar?catalog.bar.service:0);
 return {visitors:stations.length+Number(bar),bar,covers:bar?c.team:0,perShift:Math.round(raw*mult/100),seconds:SHIFT/1000};
}
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export const rouletteColor=n=>n===0?"green":RED.has(n)?"red":"black";
export const slotNames=Object.freeze(["Вишня","Лимон","Колокол","Звезда","Семёрка","Бриллиант"]);
const rank=n=>n%13+1;
export const cardLabel=n=>["","Т","2","3","4","5","6","7","8","9","10","В","Д","К"][rank(n)]+["♠","♥","♣","♦"][Math.floor(n/13)];
export function hand(cards){
 let value=0,aces=0;
 for(const n of cards){const r=rank(n);if(r===1){value+=11;aces++;}else value+=Math.min(r,10);}
 while(value>21&&aces>0){value-=10;aces--;}
 return value;
}
const draw=(deck,rng)=>{const i=rng(deck.length);return deck.splice(i,1)[0];};
function randomBelow(n){
 const limit=Math.floor(2**32/n)*n,buf=new Uint32Array(1);
 do{crypto.getRandomValues(buf);}while(buf[0]>=limit);
 return buf[0]%n;
}
const fail=reason=>({ok:false,reason});
export function dispatch(source,action,now=Date.now(),random=randomBelow,{customStakes=false, activeShifts=false, allowTestPurchases=false,maintenanceEnabled=false,stagedRepairs=false,admissionsEnabled=false,trainingEnabled=false,themeEnabled=false}={}){
 if(!source?.office?.casinoOwned)return fail("locked");
 if(!int(now)||now<source.casino.since||!int(source.office.balance)||source.office.balance<0||
  !action||typeof action.kind!=="string")return fail("invalid");
 const s=structuredClone(source),c=s.casino,w=s.office;
 if(maintenanceEnabled)c.maintenanceVersion=1;
 const rng=n=>{
  const i=random(n);
  if(!int(i)||i<0||i>=n)throw RangeError("Invalid host draw");
  return i;
 };
 function write(){return {ok:true,state:s};}
 if(action.kind==="test-purchases"){
  if(!allowTestPurchases||typeof action.enabled!=="boolean")return fail("invalid");
  c.testPurchases=action.enabled;return write();
 }
 const freePurchases=allowTestPurchases&&c.testPurchases===true;
 function pay(result,multiple,extra={}){
  const round=c.open,credit=Math.min(MAX-w.balance,Math.floor(round.stake*multiple));
  w.balance+=credit;c.open=null;
  c.receipt={station:round.station,kind:round.kind,stake:round.stake,credit,result,...extra};
  return write();
 }
 const object=c.layout.find(o=>o.id===action.id);
 if(action.kind==="theme"){
  if(!themeEnabled)return fail("invalid");
  const theme=themeStatus(c,action.theme);if(!theme?.allowed)return fail("development-locked");
  c.theme=theme.id;return write();
 }
 if(action.kind==="train"){
  if(!trainingEnabled||!activeShifts||c.operatingShift||c.repairJob||c.open)return fail("unavailable");
  const course=courseStatus(c,operatingCapacity(c),action.course);if(!course?.allowed)return fail("development-locked");
  if(w.balance<course.price)return fail("hire-funds");w.balance-=course.price;c.trainingVersion=1;c.training={...(c.training??{}),[course.key]:true};return write();
 }
 if(action.kind==="admissions"){
  if(!admissionsEnabled||!activeShifts||typeof action.open!=="boolean"||c.operatingShift||c.repairJob||c.open)return fail("unavailable");
  c.admissionsClosed=!action.open;return write();
 }
 if(stagedRepairs&&c.repairJob){
  if(action.kind==="repair-finish"){
   if(now<c.repairJob.ends)return fail("not-ready");
   const job=c.repairJob;c.layout=c.layout.map(o=>o.id===job.id?{...o,condition:100}:o);delete c.repairJob;return write();
  }
  if(["repair","build","move","sell","operate-start","play"].includes(action.kind))return fail("repair-busy");
 }
 if(action.kind==="repair-finish")return fail("unavailable");
 if(action.kind==="repair"){
  // This action is explicitly disabled by default; only the isolated preview host enables it.
  if(!maintenanceEnabled||!activeShifts||!isMaintainable(object)||condition(object)===100||c.operatingShift||c.open)return fail("unavailable");
  const price=maintenanceCost(object);
  if(w.balance<price)return fail("repair-funds");
  if(stagedRepairs){const job=createRepairJob(c.layout,object,now);if(!job)return fail("placement");w.balance-=price;c.repairJob=job;return write();}
  w.balance-=price;c.layout=c.layout.map(o=>o.id===object.id?{...o,condition:100}:o);return write();
 }
 if(["operate-start","operate-choice","operate-finish"].includes(action.kind)){
  if(!activeShifts)return fail("invalid");
  if(admissionsEnabled&&c.admissionsClosed&&action.kind==="operate-start")return fail("admissions-closed");
  if(action.kind==="operate-start"&&!openEntrances(c.layout).length)return fail("entrance");
  const error=manageShift(c,w,action,now,MAX);
  return error?fail(error):write();
 }
 if(action.kind==="shift"){
  if(activeShifts)return fail("invalid");
  const t=service(c);
  if(now-c.since<SHIFT||!t.perShift)return fail("not-ready");
  const amount=Math.min(MAX-w.balance,t.perShift);
  w.balance+=amount;c.since=now;c.shift={amount,now};return write();
 }
 if(action.kind==="guard"){
  if(!activeShifts||c.guard||c.operatingShift||!service(c).visitors)return fail("unavailable");
  if(!freePurchases&&!purchaseGate(c,"guard").allowed)return fail("development-locked");
  if(!freePurchases&&w.balance<GUARD_PRICE)return fail("hire-funds");
  if(!freePurchases)w.balance-=GUARD_PRICE;c.guard=true;return write();
 }
 if(action.kind==="team"){
  const price=waiterPrice(c.team);
  if(!service(c).bar||c.team>=3)return fail("unavailable");
  if(!freePurchases&&!purchaseGate(c,"team").allowed)return fail("development-locked");
  if(!freePurchases&&w.balance<price)return fail("hire-funds");
  if(!freePurchases)w.balance-=price;c.team++;return write();
 }
 if(["build","move","sell"].includes(action.kind)){
  if(action.kind!=="build"&&!object||object&&c.open?.station===object.id&&action.kind==="sell")return fail("unavailable");
  if(action.kind==="sell"){
   const credit=resaleValue(object);
   // Original demo furnishings were granted; only purchased furnishings return a sale price.
   if(object.paid)w.balance+=Math.max(0,Math.min(MAX-w.balance,credit));
   c.layout=c.layout.filter(o=>o.id!==object.id);return write();
  }
  const buying=action.kind==="build",type=buying?action.type:object.type;
  if(!Object.hasOwn(catalog,type)||buying&&c.layout.length>=38)return fail("unavailable");
  if(buying&&!freePurchases&&!purchaseGate(c,type).allowed)return fail("development-locked");
  if(buying&&!freePurchases&&w.balance<catalog[type].cost)return fail("purchase-funds");
  const item={...(object??{}),id:buying?c.serial+1:object.id,type,x:action.x,y:action.y,turn:action.turn};
  if(!fits(c.layout,item))return fail("placement");
  if(buying&&!service(c).perShift&&catalog[type].service)c.since=now;
  if(buying){c.serial=item.id;item.paid=!freePurchases;if(freePurchases)item.testGranted=true;else {item.paidCost=catalog[type].cost;w.balance-=catalog[type].cost;}}
  c.layout=buying?c.layout.concat(item):c.layout.map(o=>o.id===item.id?item:o);return write();
 }
 if(action.kind==="play"){
  if(c.open||!object||!wallets.games.includes(object.type)||!(customStakes?isCustomStake(action.stake):stakeOptions.includes(action.stake))||w.balance<action.stake)return fail("unavailable");
  const kind=object.type;
  if(kind==="roulette"&&!["red","black","even","odd","number"].includes(action.bet))return fail("invalid");
  if(kind==="roulette"&&action.bet==="number"&&(!int(action.number)||action.number<0||action.number>36))return fail("invalid");
  w.balance-=action.stake;c.open={station:object.id,kind,stake:action.stake};c.receipt=null;
  if(kind==="slot"){
   const reels=[rng(6),rng(6),rng(6)];
   const mult=reels.every(r=>r===reels[0])?12:new Set(reels).size===2?1.5:0;
   return pay(mult>1?"win":"loss",mult,{reels});
  }
  if(kind==="roulette"){
   const number=rng(37),color=rouletteColor(number),b=action.bet;
   const hit=b==="number"?number===action.number:b==="even"?number!==0&&number%2===0:b==="odd"?number%2===1:color===b;
   return pay(hit?"win":"loss",hit?(b==="number"?36:2):0,{number,color});
  }
  const deck=Array.from({length:52},(_,i)=>i);
  const player=[draw(deck,rng),draw(deck,rng)],dealer=[draw(deck,rng),draw(deck,rng)];
  c.open={...c.open,deck,player,dealer};
  const p=hand(player),d=hand(dealer);
  if(p===21||d===21)return pay(p===d?"push":p===21?"blackjack":"loss",p===d?1:p===21?2.5:0,{player,dealer});
  return write();
 }
 if(!["hit","stand"].includes(action.kind)||c.open?.kind!=="blackjack"||action.id!==c.open.station)return fail("invalid");
 const {deck,player,dealer}=c.open;
 if(action.kind==="hit")player.push(draw(deck,rng));
 const p=hand(player);
 if(p>21)return pay("bust",0,{player,dealer});
 if(action.kind==="hit"&&p<21)return write();
 while(hand(dealer)<17)dealer.push(draw(deck,rng));
 const d=hand(dealer);
 return pay(d>21||p>d?"win":p===d?"push":"loss",d>21||p>d?2:p===d?1:0,{player,dealer});
}
