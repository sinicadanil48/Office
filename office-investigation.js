(function(root,factory){
 const api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.OfficeInvestigation=api;
})(typeof globalThis==="object"?globalThis:this,function(){
 "use strict";
 const ENTRY_COST=40000000;
 const ROLES=Object.freeze({
  analyst:Object.freeze({name:"IT-аналитик",icon:"💻"}),
  search:Object.freeze({name:"Сотрудник розыска",icon:"🔎"}),
  lead:Object.freeze({name:"Руководитель департамента",icon:"📋"})
 });
 const option=(id,role,title,seconds,quality)=>Object.freeze({id,role,title,seconds,quality});
 const stage=(title,quick,thorough)=>Object.freeze({title,options:Object.freeze([quick,thorough])});
 const file=(id,title,description,reward,stages)=>Object.freeze({id,title,description,reward,stages:Object.freeze(stages)});
 const CASES=Object.freeze([
  file("cargo","Пропавший груз","Склад сообщает о расхождении в учёте. Соберите досье по вымышленному грузу.",1200,[
   stage("Первичная проверка",option("cargo_notes","analyst","Сверить накладные",12,1),option("cargo_timeline","search","Восстановить хронологию",25,2)),
   stage("Итоговое досье",option("cargo_summary","lead","Подготовить краткий отчёт",16,1),option("cargo_review","analyst","Проверить спорную запись",31,2))
  ]),
  file("archive","Перепутанные архивы","В электронном архиве две похожие папки. Выясните, какой отчёт относится к делу.",2100,[
   stage("Разбор материалов",option("archive_labels","search","Сравнить названия папок",16,1),option("archive_dates","analyst","Сопоставить даты в материалах",30,2)),
   stage("Проверка выводов",option("archive_summary","lead","Свести результаты",20,1),option("archive_context","search","Уточнить контекст записи",36,2))
  ]),
  file("exhibit","Экспонат без номера","Выставка не может найти запись об одном экспонате. Соберите согласованное досье.",3400,[
   stage("Разбор заявки",option("exhibit_brief","lead","Отобрать основные зацепки",20,1),option("exhibit_inventory","search","Сверить каталог выставки",34,2)),
   stage("Проверка досье",option("exhibit_record","analyst","Сверить последнюю запись",23,1),option("exhibit_review","lead","Согласовать полное досье",40,2))
  ])
 ]);
 const UPGRADES=Object.freeze([Object.freeze({id:"terminal",name:"Терминал филиала",description:"На 15% сокращает время работы над делами.",cost:900})]);
 const byId=new Map(CASES.map(file=>[file.id,file]));
 const validTime=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER-60000;
 const duration=(option,upgrades)=>Math.round(option.seconds*1000*(upgrades.includes("terminal")?.85:1));
 const outcome=(definition,q)=>({quality:q,reward:Math.round(definition.reward*(1+(q-2)*.25)),reputation:q});
 function normalizeState(input){
  if(input?.unlocked!==true)return {unlocked:false,balance:0,reputation:0,completed:[],active:null,upgrades:[]};
  const source=Array.isArray(input.completed)?input.completed:[];
  const completed=[];
  for(const definition of CASES){
   const receipt=source.find(r=>r?.id===definition.id&&Number.isInteger(r.quality)&&r.quality>=2&&r.quality<=4&&validTime(r.finishedAt)&&r.finishedAt>=(completed.at(-1)?.finishedAt??0));
   if(!receipt)break;
   completed.push({id:receipt.id,finishedAt:receipt.finishedAt,...outcome(definition,receipt.quality)});
  }
  let balance=completed.reduce((sum,r)=>sum+r.reward,0);
  const reputation=completed.reduce((sum,r)=>sum+r.reputation,0),upgrades=[];
  for(const item of UPGRADES)if(balance>=item.cost&&Array.isArray(input.upgrades)&&input.upgrades.includes(item.id)){
   upgrades.push(item.id);balance-=item.cost;
  }
  const task=input.active,definition=CASES[completed.length];
  let active=null;
  if(task&&definition&&task.id===definition.id&&validTime(task.startedAt)&&task.startedAt>=(completed.at(-1)?.finishedAt??0)){
   const steps=[];
   let earliest=task.startedAt;
   for(const stage of definition.stages){
    const step=Array.isArray(task.steps)?task.steps[steps.length]:null;
    const option=stage.options.find(x=>x.id===step?.optionId);
    if(!option||!validTime(step.assignedAt)||step.assignedAt<earliest)break;
    steps.push({optionId:option.id,assignedAt:step.assignedAt});
    earliest=step.assignedAt+duration(option,upgrades);
   }
   active={id:task.id,startedAt:task.startedAt,steps};
  }
  return {unlocked:true,balance,reputation,completed,active,upgrades};
 }
 function eligibility(input,checks={}){
  const state=normalizeState(input);
  const requirements=[
   {id:"penthouse",title:"Построить пентхаус",met:checks.penthouse===true},
   {id:"fullIT",title:"Завершить всю ветку IT",met:checks.fullIT===true},
   {id:"qualifiedStaff",title:"Два IT-сотрудника с квалификацией от 3-го уровня",met:Number.isSafeInteger(checks.qualifiedStaff)&&checks.qualifiedStaff>=2},
   {id:"mainBalance",title:"Оплатить открытие филиала",met:Number.isFinite(checks.mainBalance)&&checks.mainBalance>=ENTRY_COST}
  ];
  return {eligible:!state.unlocked&&requirements.every(r=>r.met),requirements,unlocked:state.unlocked,price:ENTRY_COST};
 }
 const fail=(state,reason)=>({ok:false,reason,state});
 function unlock(input,checks={},now=Date.now()){
  const state=normalizeState(input);
  if(state.unlocked)return fail(state,"already-unlocked");
  if(!validTime(now)||!eligibility(state,checks).eligible)return fail(state,"requirements");
  return {ok:true,state:normalizeState({unlocked:true}),mainBalance:checks.mainBalance-ENTRY_COST};
 }
 function startCase(input,caseId,now=Date.now()){
  const state=normalizeState(input);
  if(!state.unlocked)return fail(state,"locked");
  if(state.active)return fail(state,"busy");
  const next=CASES[state.completed.length];
  if(!next||next.id!==caseId||!validTime(now)||now<(state.completed.at(-1)?.finishedAt??0))return fail(state,"case-unavailable");
  return {ok:true,state:{...state,active:{id:caseId,startedAt:now,steps:[]}}};
 }
 function currentCase(input,now=Date.now()){
  const state=normalizeState(input),active=state.active;
  if(!active)return {definition:null,phase:"none",stage:0,options:[],readyAt:null,remainingMs:0,quality:0,activeTask:null,stageTitle:"",stageCount:0};
  const definition=byId.get(active.id),count=active.steps.length;
  const chosen=active.steps.map((step,i)=>definition.stages[i].options.find(o=>o.id===step.optionId));
  const quality=chosen.reduce((sum,option)=>sum+option.quality,0),task=chosen.at(-1)??null;
  const readyAt=task?active.steps.at(-1).assignedAt+duration(task,state.upgrades):active.startedAt;
  const running=validTime(now)&&now<readyAt;
  const stage=running?Math.max(0,count-1):Math.min(count,definition.stages.length-1);
  const phase=running?"running":count>=definition.stages.length?"ready":"choose";
  return {definition,phase,stage,stageTitle:definition.stages[stage].title,stageCount:definition.stages.length,
   options:phase==="choose"?definition.stages[stage].options.map(o=>({...o,durationMs:duration(o,state.upgrades)})):[],
   readyAt,remainingMs:running?readyAt-now:0,quality,activeTask:running?task:null,
   payout:phase==="ready"?outcome(definition,quality):null};
 }
 function assignTask(input,optionId,now=Date.now()){
  const state=normalizeState(input),current=currentCase(state,now);
  if(!validTime(now)||current.phase!=="choose"||!current.options.some(o=>o.id===optionId))return fail(state,"task-unavailable");
  return {ok:true,state:{...state,active:{...state.active,steps:[...state.active.steps,{optionId,assignedAt:now}]}}};
 }
 function collectCase(input,now=Date.now()){
  const state=normalizeState(input),current=currentCase(state,now);
  if(!validTime(now)||current.phase!=="ready")return fail(state,"not-ready");
  const receipt={id:current.definition.id,finishedAt:now,...current.payout};
  return {ok:true,receipt,state:normalizeState({...state,active:null,completed:[...state.completed,receipt]})};
 }
 function purchaseUpgrade(input,id){
  const state=normalizeState(input),item=UPGRADES.find(x=>x.id===id);
  if(!state.unlocked||!item||state.active||state.upgrades.includes(id)||state.balance<item.cost)return fail(state,"upgrade-unavailable");
  return {ok:true,state:normalizeState({...state,upgrades:[...state.upgrades,id]})};
 }
 return Object.freeze({ENTRY_COST,ROLES,CASES,UPGRADES,normalizeState,eligibility,unlock,startCase,currentCase,assignTask,collectCase,purchaseUpgrade});
});
