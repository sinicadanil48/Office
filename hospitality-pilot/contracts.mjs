// Earned from actual paid bills/services and fixed simulation time. No automatic
// payout, no offline farming, no external wallet or additional currency.
const C=Object.freeze({
 cafe:[
  {id:'coffee',label:['Кофе к совещанию','Кава до наради'],level:2,seconds:9*60,reward:18000,goals:[['coffee',12,['Кофейных напитков оплачено','Оплачено кавових напоїв']],['good',6,['Довольных гостей','Задоволених гостей']]]},
  {id:'lunch',label:['Деловой обед','Діловий обід'],level:3,seconds:13*60,reward:33000,goals:[['meals',10,['Горячих блюд оплачено','Оплачено гарячих страв']],['people',14,['Гостей обслужено','Гостей обслуговано']]]}
 ],
 hotel:[
  {id:'business',label:['Деловой заезд','Діловий заїзд'],level:2,seconds:14*60,reward:36000,goals:[['paid',6,['Оплаченных заездов','Оплачених заїздів']],['bookings',1,['Оплаченных броней','Оплачених бронювань']]]},
  {id:'service',label:['Безупречный сервис','Бездоганний сервіс'],level:3,seconds:16*60,reward:54000,goals:[['requests',6,['Выполненных просьб','Виконаних прохань']],['clean',5,['Убрано номеров','Прибрано номерів']],['good',5,['Довольных гостей','Задоволених гостей']]]}
 ]
});
export const contractCatalog=b=>b.h?C.hotel:C.cafe;
const n=x=>Math.max(0,Number(x)||0)
function metrics(b){const items=b.menuStats?.items??[],signal=b.contractSignals??{};return {
 coffee:n(items[0]?.quantity)+n(items[1]?.quantity),meals:n(items[2]?.quantity)+n(items[3]?.quantity),
 good:n(signal.good),bookings:n(signal.bookings),people:n(b.peopleServed??b.served),paid:n(b.served),requests:n(b.roomServiceServed),clean:n(b.housekeeping?.completed)
}}
function store(b){return b.contracts??={version:1,active:null,available:{},last:null,completed:0,bonuses:0}}
const cooldown=30*60;const legacyRewards={coffee:6000,lunch:11000,business:12000,service:18000};
const rewardFor=(a,type)=>Number.isSafeInteger(a?.reward)&&a.reward>0?a.reward:legacyRewards[type.id]??type.reward;
export function recordContractVisit(b,g){
 const s=b.contractSignals??={good:0,bookings:0};if(g.mood>=80)s.good++;if(b.h&&g.booking)s.bookings++;
}
function goals(b,current,type){const present=metrics(b);return type.goals.map(([key,target,label])=>({key,target,label,value:Math.max(0,Math.floor(present[key]-n(current.base[key])))}))}
export function updateContracts(b){
 const s=b.contracts,a=s?.active;if(!a||a.status==='ready')return
 const type=contractCatalog(b).find(c=>c.id===a.id);if(!type){s.active=null;return}
 // A milestone achieved after the fixed deadline never qualifies.
 if(b.time>a.deadline){s.last={id:a.id,status:'expired',at:b.time};s.available[a.id]=b.time+cooldown;s.active=null;return}
 if(goals(b,a,type).every(g=>g.value>=g.target)){a.status='ready';a.completedAt=b.time}
}
export function contractView(b){
 const s=b.contracts??{active:null,available:{},last:null,completed:0,bonuses:0},active=s.active,type=contractCatalog(b).find(c=>c.id===active?.id);
 return {active:active&&type?{...active,type:{...type,reward:rewardFor(active,type)},goals:goals(b,active,type),remaining:Math.max(0,active.deadline-b.time)}:null,completed:s.completed,bonuses:s.bonuses,last:s.last,
 options:contractCatalog(b).map(c=>({...c,wait:Math.max(0,n(s.available[c.id])-b.time),allowed:!active&&b.level>=c.level&&b.rooms.some(Boolean)&&b.open&&n(s.available[c.id])<=b.time}))}
}
export function takeContract(b,id){
 updateContracts(b);const s=store(b),type=contractCatalog(b).find(c=>c.id===id);
 if(!type||s.active||b.level<type.level||!b.rooms.some(Boolean)||!b.open||n(s.available[id])>b.time)return false;
 s.active={id,reward:type.reward,base:metrics(b),startedAt:b.time,deadline:b.time+type.seconds,status:'active'};return true
}
export function cancelContract(b){const s=b.contracts,a=s?.active;if(!a||a.status==='ready')return false;s.available[a.id]=b.time+cooldown;s.last={id:a.id,status:'cancelled',at:b.time};s.active=null;return true}
export function claimContract(s,b){
 updateContracts(b);const c=b.contracts,a=c?.active,type=contractCatalog(b).find(x=>x.id===a?.id);if(!type||a.status!=='ready')return false
 const reward=rewardFor(a,type);b.rev+=reward;if(!s.test)s.wallet+=reward;c.bonuses+=reward;c.completed++;c.available[a.id]=b.time+cooldown;c.last={id:a.id,status:'paid',at:b.time,reward};c.active=null;return true
}
