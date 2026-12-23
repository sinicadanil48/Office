import {ECONOMY_VERSION,MAX_SHIFT_NET,BASE_SHIFT_COST,WAITER_SHIFT_COST,GUARD_SHIFT_COST,shiftDurations,recordDevelopment} from "./economy.mjs";
import {managementAccess,staffingAccess} from "./company.mjs?v=ultra8-v9-mobile-safe1";
import {GUARD_WAGE,securitySpots} from "./security.mjs?v=ultra8-v9-mobile-safe1";
import {activeTraining} from "./training.mjs";
import {isMaintainable,maintenancePenalty,wearAfterShift} from "./maintenance.mjs";
const MODES={
 regular:{title:"Обычная смена",visits:7,games:.65,admit:1},
 tables:{title:"Вечер столов",visits:10,games:.82,admit:0},
 bar:{title:"Барный вечер",visits:11,games:.37,admit:0},
 reception:{title:"Приём гостей",visits:12,games:0,admit:1}
};
export const shiftModes=Object.freeze(Object.fromEntries(Object.entries(MODES).map(([k,v])=>[k,v.title])));

const cap=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function capacity(c){
 const count=t=>c.layout.filter(o=>o.type===t).length;
 return {slot:count("slot"),tables:count("roulette")+count("blackjack")+count("poker"),bar:count("bar"),
  seats:count("seat")*2,desks:count("desk"),staff:c.team,guard:Boolean(c.guard)};
}
// Keep the installed/hired totals for the build and staffing UI. A shift
// snapshot uses working access, while already-open shifts retain their k.
const accessCache=new WeakMap(),staffCache=new WeakMap();
function serviceAccess(layout){
 let result=accessCache.get(layout);
 // Build/move/sell create a new layout array. Guest simulation does not.
 if(!result){result=managementAccess(layout);accessCache.set(layout,result);}
 return result;
}
function serviceStaff(c){
 let byStaff=staffCache.get(c.layout);if(!byStaff){byStaff=new Map();staffCache.set(c.layout,byStaff);}
 const key=c.team+":"+Boolean(c.guard);
 if(!byStaff.has(key))byStaff.set(key,staffingAccess(c.layout,c.team,c.guard));
 return byStaff.get(key);
}
// Legacy active shift snapshots had only staff; they settle on the original
// plan. New shifts distinguish hired staff (wages) from working positions.
export const activeStaff=k=>k.staffOnDuty??k.staff;
export function operatingCapacity(c){
 const installed=capacity(c),access=serviceAccess(c.layout),staff=serviceStaff(c),nextStaff=installed.staff<3?serviceStaff({...c,team:installed.staff+1}):staff;
 const k={...installed,...(c.maintenanceVersion===1?maintenancePenalty(c.layout,access.availability):{}),bar:access.bar,slot:access.slot,tables:access.tables,seats:access.seats,desks:access.desks,
  staffOnDuty:staff.active,staffAtCounter:staff.helpers,staffInHall:staff.patrol,nextStaffOnDuty:nextStaff.active,postAvailable:access.guardPost,guardOnDuty:installed.guard&&access.guardPost};
 if(c.trainingVersion===1){const trained=activeTraining(c,k);Object.assign(k,{trainedBar:trained.bar,trainedWelcome:trained.welcome,trainedGuard:trained.guard});}return k;
}
const hasService=k=>!!(k.bar||k.tables||k.slot);
export function shiftAvailability(mode,k,progress=null){
 return hasService(k)&&(mode==="regular"||mode==="tables"&&k.tables>=1||mode==="bar"&&k.bar>=1&&activeStaff(k)>=1||
  mode==="reception"&&!!progress?.unlocked&&k.bar>=1&&activeStaff(k)>=2&&k.desks>=1&&k.seats>=2);
}
function event(mode,q){
 return mode==="reception"?"reception":mode==="bar"?"bar":mode==="tables"?"games":q.wait>0?"queue":"games";
}
export const shiftEvents=Object.freeze({
 queue:{title:"Образовалась очередь",choices:{space:"Развести поток по залу",lounge:"Предложить места ожидания"}},
 bar:{title:"Пик заказов у бара",choices:{counter:"Поддержать стойку",floor:"Отправить официантов в зал"}},
 games:{title:"Гостей больше у автоматов и столов",choices:{welcome:"Помочь у входа",drinks:"Предложить обслуживание"}},
 reception:{title:"У входа собрались гости приёма",choices:{counter:"Усилить подачу напитков",lounge:"Устроить зону ожидания"}}
});
function preview(mode,k,reputation){
 const m=MODES[mode],demand=m.visits+Math.floor(reputation/25);
 const eligible=Math.min(demand,5+k.desks*3+m.admit+Number(!!k.trainedWelcome));
 const gameDemand=Math.round(eligible*m.games),gamePlaces=Math.max(0,k.slot*2+k.tables*4-(k.wornGames??0));
 const played=Math.min(gamePlaces,gameDemand);
 const barPlaces=k.bar===0?0:Math.max(1,3+cap(activeStaff(k),0,3)*2+(k.bar-1)*2+Number(!!k.trainedBar)-(k.wornBars??0));
 const drinks=Math.min(barPlaces,eligible-gameDemand);
 return {demand,eligible,gameDemand,played,drinks,barPlaces,gamePlaces,wait:demand-played-drinks};
}
export function shiftView(c){
 const k=capacity(c),usable=operatingCapacity(c),rep=c.reputation??0,progress=receptionProgress(c);
 return {k,usable,unavailable:serviceAccess(c.layout).unavailable,rep,progress,modes:Object.keys(MODES).map(id=>({id,title:MODES[id].title,allowed:shiftAvailability(id,usable,progress),duration:shiftDurations[id],...preview(id,usable,rep)})),
  current:c.operatingShift??null,last:c.shift?.operations?c.shift:null};
}
function targets({k,q,choice}){
 let played=q.played,drinks=q.drinks,cared=0;
 switch(choice){
  case "space": {
   const n=Math.min(q.wait,q.gamePlaces-played,k.desks?3:1);
   played+=n;break;
  }
  case "lounge":cared=Math.min(q.wait,k.seats);break;
  case "counter":drinks+=Math.min(q.wait,q.barPlaces-drinks+1,k.bar?2:0);break;
  case "floor":cared=Math.min(q.wait,activeStaff(k)*2+Number(!!k.trainedWelcome),k.seats);break;
  case "welcome":played+=Math.min(q.wait,q.gamePlaces-played,k.desks*2);break;
  case "drinks":drinks+=Math.min(q.wait,q.barPlaces-drinks,activeStaff(k)+1);break;
 }
 const missed=q.demand-played-drinks;
 return {played,drinks,cared,missed};
}
// Management projections and journal use the same settlement calculation.
// This concerns hall service (guest admission, food/drink, and waiting), not
// the simulated card/slot results. No outcome of a guest's game pays Office.
function totals(s,reputation){
 const {k,q}=s,{played,drinks,cared,missed}=targets(s),score=played+drinks+cared;
 const modern=s.economyVersion===ECONOMY_VERSION;
 const gross=modern?played*(3800+Math.min(k.tables,4)*300)+Math.min(played,2)*2500+drinks*2600+cared*1000:
 played*(61+Math.min(k.tables,4)*10)+drinks*52+cared*17;
 const expense=Math.min(gross,modern?BASE_SHIFT_COST+k.staff*WAITER_SHIFT_COST+(k.guard?GUARD_SHIFT_COST:0):k.staff*19+(k.guard?GUARD_WAGE:0));
 const next=cap(reputation+cap(score-Math.ceil(q.demand*.62),-3,4)-(s.incident&&!(k.guardOnDuty??k.guard)?1:0),0,100);
 return {played,drinks,cared,missed,handled:score,unattended:Math.max(0,missed-cared),demand:q.demand,gross,expense,net:Math.min(MAX_SHIFT_NET,gross-expense),reputation:next,delta:next-reputation};
}
export function choiceForecast(c){
 const s=c.operatingShift;if(!s||s.choice)return [];
 return Object.keys(shiftEvents[s.event]?.choices??{}).map(choice=>({choice,...totals({...s,choice},c.reputation??0)}));
}
const journalLimit=10;
function validRecord(entry){
 const o=entry?.operations;
 return !!o&&Object.hasOwn(MODES,o.mode)&&Number.isSafeInteger(entry.now)&&entry.now>=0&&Number.isSafeInteger(entry.amount)&&entry.amount>=0&&
 ["demand","played","drinks","cared","missed","gross","expense","reputation","delta"].every(k=>Number.isSafeInteger(o[k]))&&o.demand>=0;
}
export function shiftJournal(c){
 const history=Array.isArray(c.shiftHistory)?c.shiftHistory.slice(0,journalLimit).filter(validRecord):[];
 const previous=c.shift;
 // Old saves only contained the most recent settled shift. Include it once,
 // without inventing reports for earlier shifts it can no longer describe.
 if(validRecord(previous)&&!history.some(r=>r.now===previous.now))history.unshift(previous);
 return history.slice(0,journalLimit);
}
const receptionReputation=25,receptionQuality=3,receptionCoverage=80;
function qualifies(o){
 return !!o&&o.demand>0&&(o.played+o.drinks+o.cared)*100>=o.demand*receptionCoverage;
}
export function receptionProgress(c){
 // Old saves recover only evidence still present in their journal; no
 // invented historical reports or reputation points.
 const witnessed=shiftJournal(c).filter(r=>qualifies(r.operations)).length;
 const count=Number.isSafeInteger(c.receptionQualityShifts)&&c.receptionQualityShifts>=0?Math.max(witnessed,c.receptionQualityShifts):witnessed;
 const reputation=c.reputation??0;
 return {count,reputation,target:receptionReputation,qualityTarget:receptionQuality,coverage:receptionCoverage,
  unlocked:c.receptionUnlocked===true||(reputation>=receptionReputation&&count>=receptionQuality)};
}
// Service certification records observed shift quality only. It never changes
// guest-round outcomes, gross revenue, wages, or the Office wallet.
export const atlasStandards=Object.freeze({
 basic:{title:"Открытие Атласа",reputation:receptionReputation,quality:receptionQuality,coverage:receptionCoverage},
 service:{title:"Стабильный сервис",reputation:45,modes:3,receptions:2,coverage:80},
 flagship:{title:"Флагман Атлас",reputation:60,modes:4,receptions:3,coverage:90}
});
const standardModes=Object.keys(MODES);
function serviceCoverage(o){
 if(!o||!standardModes.includes(o.mode)||!Number.isSafeInteger(o.demand)||o.demand<=0||
  ![o.played,o.drinks,o.cared].every(n=>Number.isSafeInteger(n)&&n>=0))return 0;
 const handled=o.played+o.drinks+o.cared;
 if(handled>o.demand)return 0;
 return handled*100/o.demand;
}
function oldStandard(c){
 const old=c.atlasStandard?.version===1?c.atlasStandard:null;
 const qualityModes=new Set(Array.isArray(old?.qualityModes)?old.qualityModes.filter(m=>standardModes.includes(m)):[]);
 let witnessedQuality=0,witnessedExcellent=0;const seen=new Set();
 for(const {operations:o,now} of shiftJournal(c)){
  if(seen.has(now))continue;seen.add(now);
  const score=serviceCoverage(o);
  if(score>=atlasStandards.service.coverage){qualityModes.add(o.mode);if(o.mode==="reception")witnessedQuality++;}
  if(o.mode==="reception"&&score>=atlasStandards.flagship.coverage)witnessedExcellent++;
 }
 const safeCount=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 const receptionExcellent=Math.max(witnessedExcellent,safeCount(old?.receptionExcellent));
 const receptionQuality=Math.max(receptionExcellent,witnessedQuality,safeCount(old?.receptionQuality));
 const validCertificate=Number.isSafeInteger(old?.certifiedAt)&&old.certifiedAt>=0;
 let recordedRank=old?.rank===1?1:0;
 if((old?.rank===2||old?.rank===3)&&qualityModes.size>=atlasStandards.service.modes&&receptionQuality>=atlasStandards.service.receptions)recordedRank=2;
 if(old?.rank===3&&validCertificate&&qualityModes.size===atlasStandards.flagship.modes&&receptionExcellent>=atlasStandards.flagship.receptions)recordedRank=3;
 const rank=Math.max(recordedRank,receptionProgress(c).unlocked?1:0);
 return {version:1,rank,qualityModes:standardModes.filter(m=>qualityModes.has(m)),receptionQuality,receptionExcellent,
  certifiedAt:rank===3&&Number.isSafeInteger(old?.certifiedAt)&&old.certifiedAt>=0?old.certifiedAt:null};
}
export function flagshipReadiness(k){
 return {
  bar:k.bar>=1,desk:k.desks>=1,seats:k.seats>=2,table:k.tables>=1,
  staff:Number.isSafeInteger(k.staffOnDuty)&&activeStaff(k)>=2&&activeStaff(k)===k.staff,
  guard:k.guardOnDuty===true
 };
}
function standardConditions(c,proof,k=operatingCapacity(c)){
 const reputation=c.reputation??0,service=atlasStandards.service,flagship=atlasStandards.flagship,readiness=flagshipReadiness(k);
 return {
  reputation,readiness,
  serviceMet:reputation>=service.reputation&&proof.qualityModes.length>=service.modes&&proof.receptionQuality>=service.receptions,
  flagshipMet:reputation>=flagship.reputation&&proof.qualityModes.length>=flagship.modes&&proof.receptionExcellent>=flagship.receptions&&Object.values(readiness).every(Boolean)
 };
}
export function standardProgress(c){
 const proof=oldStandard(c),conditions=standardConditions(c,proof);
 return {...proof,...conditions};
}
function completeStandard(c,prior,record,snapshot){
 const o=record.operations,score=serviceCoverage(o),quality=score>=atlasStandards.service.coverage,excellent=o.mode==="reception"&&score>=atlasStandards.flagship.coverage;
 const modes=new Set(prior.qualityModes);if(quality)modes.add(o.mode);
 const plus=(n,yes)=>Math.min(Number.MAX_SAFE_INTEGER,n+Number(yes));
 const proof={...prior,qualityModes:standardModes.filter(m=>modes.has(m)),receptionQuality:plus(prior.receptionQuality,quality&&o.mode==="reception"),
  receptionExcellent:plus(prior.receptionExcellent,excellent),rank:Math.max(prior.rank,receptionProgress(c).unlocked?1:0)};
 const now=standardConditions(c,proof);
 if(proof.rank>=1&&quality&&now.serviceMet)proof.rank=Math.max(proof.rank,2);
 // A flagship is certified only by a real completed excellent reception,
 // with the working layout both at shift start and when it closes.
 // Older active snapshots still settle exactly, but cannot prove a staff
 // allocation field that did not exist when the shift started.
 if(proof.rank>=2&&proof.rank<3&&excellent&&now.flagshipMet&&Object.values(flagshipReadiness(snapshot.k)).every(Boolean)){
  proof.rank=3;proof.certifiedAt=record.now;
 }
 c.atlasStandard=proof;
}
export function shiftJournalTotals(c){
 const entries=shiftJournal(c),sum=entries.reduce((a,r)=>{
  const o=r.operations;
  a.amount+=r.amount;a.demand+=o.demand;a.handled+=o.played+o.drinks+o.cared;a.drinks+=o.drinks;
  return a;
 },{amount:0,demand:0,handled:0,drinks:0});
 return {...sum,entries,count:entries.length,satisfaction:sum.demand?Math.round(sum.handled*100/sum.demand):0};
}
// This is the aggregate shift plan, not a count of the on-screen figurines.
export function liveShift(c,now){
 const s=c.operatingShift;if(!s)return null;
 const phase=!s.choice?"decision":now<s.availableAt?"service":"ready";
 return {mode:s.mode,phase,choice:s.choice,demand:s.q.demand,ordinal:s.ordinal??1,incident:s.incident??false,...targets(s)};
}
export function shiftAdvice(k,mode){
 const out=[];
 if(!k.slot&&!k.tables&&!k.bar)return [{target:"slot",text:"Поставь автомат или игровой стол, чтобы принять первых гостей."}];
 if(mode.wait>0&&mode.demand>(k.desks*3+5+(mode.id==="regular"?1:0)))out.push({target:"desk",text:"Стойка встречи пропускает на 3 гостей больше за смену."});
 if(mode.wait>0&&mode.gameDemand>mode.gamePlaces)out.push({target:"roulette",text:"Не хватает игровых мест: стол даёт 4, автомат — 2."});
 if(mode.wait>0&&!k.seats)out.push({target:"seat",text:"Диван даст 2 места ожидания, если гости не попали к стойке или столу."});
 if(k.bar&&activeStaff(k)===k.staff&&k.staff<3&&(k.nextStaffOnDuty??(k.staff+1))>activeStaff(k)&&mode.eligible-mode.gameDemand>mode.barPlaces)out.push({target:"hire",text:"Дополнительный официант позволит принять ещё до 2 заказов."});
 if(!k.bar)out.push({target:"bar",text:"Бар откроет обслуживание напитками и позволит нанимать официантов."});
 if(k.bar&&!k.staff&&!out.some(x=>x.target==="hire"))out.push({target:"hire",text:"Найми официанта, чтобы открыть формат «Барный вечер»."});
 return out.slice(0,3);
}

// Pure deterministic management rules. The isolated playtest must opt in.
export function manageShift(c,w,a,now,maxBalance){
 const s=c.operatingShift;
 if(a.kind==="operate-start"){
  const k=operatingCapacity(c);
  if(s||!Object.hasOwn(MODES,a.mode)||!shiftAvailability(a.mode,k,receptionProgress(c))||!hasService(k))return "unavailable";
  const q=preview(a.mode,k,c.reputation??0);
  const queued=(c.crowdedShifts??0)+(q.wait>=2?1:0);
  c.crowdedShifts=queued;
  const ordinal=c.operatedShifts=(c.operatedShifts??0)+1;
  const incident=q.wait>=2&&queued%3===0&&k.postAvailable;
  c.operatingShift={mode:a.mode,k,q,event:event(a.mode,q),economyVersion:ECONOMY_VERSION,availableAt:now+shiftDurations[a.mode],choice:null,incident,ordinal};
  if(c.maintenanceVersion===1)c.operatingShift.maintenanceIds=c.layout.filter(o=>isMaintainable(o)&&serviceAccess(c.layout).availability[o.id]>0).map(o=>o.id);
  return null;
 }
 if(!s)return "not-ready";
 if(a.kind==="operate-choice"){
  if(s.choice||!Object.hasOwn(shiftEvents[s.event].choices,a.choice))return "invalid";
  s.choice=a.choice;s.availableAt=Math.max(s.availableAt,now+(s.economyVersion===ECONOMY_VERSION?15000:7000));return null;
 }
 if(a.kind!=="operate-finish")return "invalid";
 if(!s.choice||now<s.availableAt)return "not-ready";
 const {k,q}=s;
 const {played,drinks,cared,missed,gross,expense,net,reputation,delta}=totals(s,c.reputation??0);
 const amount=Math.max(0,Math.min(maxBalance-w.balance,net));
 const history=shiftJournal(c),progress=receptionProgress(c),standard=oldStandard(c);
 w.balance+=amount;c.since=now;c.reputation=reputation;c.operatingShift=null;
 c.shift={amount,now,ordinal:s.ordinal??1,operations:{mode:s.mode,demand:q.demand,played,drinks,cared,missed,gross,expense,reputation,delta,incident:s.incident?((k.guardOnDuty??k.guard)?"escorted":"unguarded"):null}};
 c.shiftHistory=[c.shift,...history].slice(0,journalLimit);
 c.receptionQualityShifts=Math.min(Number.MAX_SAFE_INTEGER,progress.count+Number(qualifies(c.shift.operations)));
 c.receptionUnlocked=progress.unlocked||(c.reputation>=receptionReputation&&c.receptionQualityShifts>=receptionQuality);
 completeStandard(c,standard,c.shift,s);
 if(s.economyVersion===ECONOMY_VERSION)recordDevelopment(c,c.shift.operations);
 if(c.maintenanceVersion===1)c.layout=wearAfterShift(c.layout,s.maintenanceIds,played,drinks);
 return null;
}
