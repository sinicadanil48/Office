(function(root,factory){
 const api=factory(root);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeGrowth=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
 "use strict";
 const EconomyConfig=(typeof root!=="undefined"&&root&&root.OfficeEconomyConfig)||(typeof require==="function"?require("./economy-config.js"):null);
 const number=(v)=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
 const projects=EconomyConfig&&Array.isArray(EconomyConfig.GROWTH_PROGRAMS)?EconomyConfig.GROWTH_PROGRAMS:Object.freeze([
  {id:"workflow",title:"Производственный стандарт",desc:"Оптимизация процессов и рабочих мест.",stage:"stage2",desks:2,floors:0,contracts:0,cost:6500,minutes:10,income:.03,demand:0,contractsBonus:0},
  {id:"clients",title:"Клиентская сеть",desc:"Новые клиенты для свободных рабочих мест.",stage:"stage2",desks:1,floors:0,contracts:1,cost:9500,minutes:15,income:0,demand:2,contractsBonus:0},
  {id:"quality",title:"Стандарт качества",desc:"Более дорогие будущие клиентские контракты.",stage:"stage4",desks:3,floors:0,contracts:2,cost:38000,minutes:30,income:0,demand:0,contractsBonus:.06},
  {id:"automation",title:"Автоматизация корпорации",desc:"Повышение дохода всех действующих этажей.",stage:"stage5",desks:4,floors:1,contracts:2,cost:160000,minutes:60,income:.04,demand:0,contractsBonus:0},
  {id:"regional",title:"Региональная сеть",desc:"Дополнительный спрос для масштабного офиса.",stage:"stage7",desks:5,floors:2,contracts:4,cost:1200000,minutes:120,income:0,demand:5,contractsBonus:.04},
  {id:"global",title:"Международный стандарт",desc:"Финальная программа зрелой корпорации.",stage:"stage10",desks:5,floors:5,contracts:5,cost:12000000,minutes:240,income:.05,demand:3,contractsBonus:.06}
 ].map(Object.freeze));
 const find=id=>projects.find(p=>p.id===id);
 function normalize(raw){
  const done={};
  for(const p of projects){const at=number(raw?.done?.[p.id]);if(at>0)done[p.id]=at;}
  const a=raw?.active,p=find(a?.id),startedAt=number(a?.startedAt);
  const active=p&&!done[p.id]&&startedAt>0?{id:p.id,startedAt,finishAt:startedAt+p.minutes*60000}:null;
  return {version:1,done,active};
 }
 function benefits(raw,at=Date.now()){
  const s=normalize(raw);let income=0,demand=0,contracts=0;
  for(const p of projects){if(s.done[p.id]>0&&s.done[p.id]<=at){income+=p.income;demand+=p.demand;contracts+=p.contractsBonus;}}
  return {incomeMultiplier:1+income,demandUnits:demand,contractMultiplier:1+contracts};
 }
 function requirements(p,m={}){
  return [
   {label:"Этап "+p.stage.replace("stage",""),met:Array.isArray(m.progress)&&m.progress.includes(p.stage)},
   {label:"Рабочие места "+number(m.desks)+"/"+p.desks,met:number(m.desks)>=p.desks},
   {label:"Этажи "+number(m.floors)+"/"+p.floors,met:number(m.floors)>=p.floors},
   {label:"Контракты "+number(m.contracts)+"/"+p.contracts,met:number(m.contracts)>=p.contracts}
  ].filter((r,i)=>i!==2||p.floors>0).filter((r)=>!r.label.endsWith("/0"));
 }
 function inspect(raw,m={},at=Date.now()){
  const s=normalize(raw);
  return projects.map(p=>{
   const checks=requirements(p,m),missing=checks.filter(r=>!r.met),active=s.active?.id===p.id;
   const status=s.done[p.id]?"done":active?(at>=s.active.finishAt?"ready":"active"):missing.length?"locked":s.active?"busy":number(m.balance)<p.cost?"funds":"available";
   return {...p,status,checks,remainingMs:active?Math.max(0,s.active.finishAt-at):0};
  });
 }
 function start(raw,id,m={},at=Date.now()){
  const s=normalize(raw),p=inspect(s,m,at).find(x=>x.id===id);
  if(!p||p.status!=="available"||!Number.isFinite(at)||at<=0)return {ok:false,reason:p?.status||"invalid"};
  return {ok:true,cost:p.cost,state:{...s,active:{id,startedAt:at,finishAt:at+p.minutes*60000}}};
 }
 function claim(raw,id,at=Date.now()){
  const s=normalize(raw);
  if(!Number.isFinite(at)||!s.active||s.active.id!==id||at<s.active.finishAt)return {ok:false,reason:"not_ready"};
  return {ok:true,state:{...s,active:null,done:{...s.done,[id]:at}}};
 }
 return {projects,normalize,benefits,requirements,inspect,start,claim};
});
