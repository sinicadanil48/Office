import {developmentProgress,developmentStages,objectPrices,qualityCoverage,MAX_SHIFT_NET,shiftDurations} from "./economy.mjs";
import {shiftView,standardProgress,atlasStandards,activeStaff,shiftModes} from "./shifts.mjs?v=ultra8-v9-mobile-safe1";
import {stationIncome} from "./passive-income.mjs?v=ultra8-v9-mobile-safe1";

// A guide is read-only. Derive milestones from the same authoritative
// development, operating-capacity and certification selectors as the hall.
export function atlasGuideModel(state){
 const c=state.casino,development=developmentProgress(c),shifts=shiftView(c),standard=standardProgress(c),{k,usable}=shifts;
 let next;
 const step=(title,text,dest)=>({title,text,dest});
 if(state.maintenanceEnabled&&c.repairJob)next=step("Дождись обслуживания","Техник завершит работу, после чего можно продолжать смены.","bar");
 else if(state.admissionsEnabled&&c.admissionsClosed)next=step("Открой вход гостям","Без открытого входа нельзя начать новую смену.","bar");
 else if(c.operatingShift)next=step("Заверши текущую смену","Выбери решение команды. После окончания забери выручку.","shift");
 else if(!usable.slot&&!usable.tables&&!usable.bar){
  next=k.slot||k.tables||k.bar?step("Освободи проходы","Объекты есть, но гости не могут ими пользоваться. Проверь расстановку.","placed"):step("Купи первый автомат","Начинай с каталога и свободной клетки в зале.","build");
 }else if(!development.completed)next=step("Проведи первую смену","Открой смены, выбери решение команды и забери выручку после таймера.","shift");
 else if(!usable.desks||usable.seats<2)next=step("Встреча и ожидание","Добавь доступную стойку встречи и диван. Это улучшит охват гостей.","build");
 else if(development.rank>=1&&!usable.bar)next=step("Открой работающий бар","Поставь барную стойку, оставив доступ к её лицевой стороне.","build");
 else if(development.rank>=1&&activeStaff(usable)<1)next=step("Найми первого официанта","Команда помогает бару и открывает новый формат смен.","team");
 else if(development.rank>=2&&!usable.tables)next=step("Подключи первый игровой стол","Доступный стол добавит новые возможности и формат смен.","build");
 else if(development.rank>=2&&(!usable.guardOnDuty||activeStaff(usable)<2))next=step("Усиль команду","Для флагмана нужны охрана у входа и минимум два работающих официанта.","team");
 else if(standard.rank<3)next=step("Повышай стандарт сервиса","Выполняй качественные смены разных форматов и приёмы гостей. Проверь условия ниже.","shift");
 else if(development.rank<developmentStages.length-1)next=step("Заверши коллекцию Атласа","Продолжай смены, чтобы снять оставшиеся ограничения каталога.","shift");
 else next=step("Атлас стал флагманом","Каталог открыт, стандарт получен. Совершенствуй зал и продолжай получать выручку.","shift");
 const stages=developmentStages.map((stage,rank)=>({...stage,rank,done:rank<development.rank,current:rank===development.rank}));
 return {development,shifts,standard,stages,next,rate:state.passiveEnabled?stationIncome(c).rate:null};
}

const stageNotes=[
 "Выбери автомат в каталоге, найди свободную клетку и подтверди покупку. Диван добавит места ожидания, стойка встречи — пропускную способность. Оставь вход и подходы свободными.",
 "Открывается первая барная стойка и первый официант. Поставь стойку, найми сотрудника в разделе команды и начни барный вечер.",
 "Открывается первый стол блэкджека, второй официант и охрана. Ставь стол так, чтобы дилер и гости могли подойти к нему; оставь пост возле входа.",
 "Открываются рулетка, вторая барная стойка и третий официант. Попробуй разные форматы смен и следи за очередью.",
 "Открывается первый покерный стол. Держи свободными игровые места, проходы и позиции дилеров, чтобы весь зал работал.",
 "Открываются максимальные лимиты предметов и второй покерный стол. Коллекция мебели открыта, но звание флагмана подтверждается отдельно качественным сервисом."
];
const targetText={
 build:"Открыть каталог",placed:"Посмотреть расстановку",team:"К команде",bar:"К бару",shift:"К сменам",stations:"К игровым местам"
};
const labels={bar:"Работающий бар",desk:"Стойка встречи",seats:"Два места ожидания",table:"Доступный игровой стол",staff:"Два или больше официантов, все на местах",guard:"Охрана на посту"};
const el=(parent,tag,text="",className="")=>{const out=parent.ownerDocument.createElement(tag);out.className=className;out.textContent=text;parent.append(out);return out;};
function action(parent,dest,go,primary=false){
 const b=el(parent,"button",targetText[dest],"guide-action"+(primary?" primary":""));b.type="button";b.dataset.guideGo=dest;b.addEventListener("click",()=>go(dest));return b;
}
function badge(parent,text,status){
 const label=el(parent,"span",text,"guide-status");label.dataset.state=status;return label;
}
function metric(parent,label,current,target){
 const tile=el(parent,"div","","guide-metric"),line=el(tile,"div","","guide-metric-line");
 el(line,"span",label);el(line,"strong",current+" / "+target);
 const progress=el(tile,"progress");progress.max=target;progress.value=Math.min(target,current);progress.setAttribute("aria-label",label);return tile;
}
function metricGroup(parent,values){const grid=el(parent,"div","","guide-metrics");for(const v of values)metric(grid,...v);return grid;}
function section(root,title,n){
 const part=el(root,"section","","guide-section"),head=el(part,"div","","guide-section-head");
 el(head,"span",String(n).padStart(2,"0"),"guide-section-number");el(head,"h3",title);return part;
}
function item(parent,n,title,text){
 const row=el(parent,"div","","guide-instruction");
 el(row,"span",String(n),"guide-count");
 const copy=el(row,"div","","guide-instruction-copy");el(copy,"strong",title);el(copy,"p",text);return row;
}

export function paintAtlasGuide(panel,state,go,money){
 const model=atlasGuideModel(state),{development:p,shifts,standard:proof,stages,next}=model;
 const root=el(panel,"div","","atlas-guide-root");root.dataset.atlasGuide="";
 const hero=el(root,"header","","guide-hero");
 el(hero,"p","ПУТЬ УПРАВЛЯЮЩЕГО","guide-eyebrow");
 el(hero,"h2","Руководство А–Я");
 el(hero,"p","От первого автомата до флагмана. Здесь весь маршрут развития, а не только ближайшая подсказка.","guide-intro");
 const status=el(hero,"div","","guide-current");
 el(status,"span",p.stage.title,"guide-current-name");badge(status,String(p.rank+1)+" / "+stages.length,"current");
 metricGroup(hero,[["Этап развития",p.rank+1,stages.length],["Стандарт качества",proof.rank,3]]);
 const spotlight=el(root,"div","","guide-spotlight");
 el(spotlight,"span","Сейчас лучше всего","guide-eyebrow");el(spotlight,"h3",next.title);el(spotlight,"p",next.text);action(spotlight,next.dest,go,true);

 const route=section(root,"Шесть этапов развития",1);
 el(route,"p","Новые категории и лимиты открываются за завершённые смены. Качественная смена обслуживает не менее указанной доли гостей.");
 const quality=el(route,"div","","guide-inline");el(quality,"span","Минимальный охват");el(quality,"strong",qualityCoverage+"%");
 if(p.next)metricGroup(route,[["Смены до следующего этапа",p.completed,p.next.completed],["Качественные смены",p.quality,p.next.quality]]);
 const list=el(route,"div","","guide-timeline");
 for(const stage of stages){
  const card=el(list,"details","","guide-stage");card.dataset.stage=String(stage.rank+1);card.dataset.state=stage.current?"current":stage.done?"done":"locked";
  card.open=stage.current;
  const summary=el(card,"summary","","guide-stage-summary"),mark=el(summary,"span",stage.done?"✓":String(stage.rank+1),"guide-stage-number");
  mark.setAttribute("aria-hidden","true");const copy=el(summary,"div","","guide-stage-copy");
  el(copy,"strong",stage.title);
  if(stage.completed){const marks=el(copy,"div","","guide-stage-marks");el(marks,"span","Смены:");el(marks,"b",String(stage.completed));el(marks,"span","Качество:");el(marks,"b",String(stage.quality));}
  else el(copy,"small","Доступно сразу");
  badge(summary,stage.current?"Сейчас":stage.done?"Открыто":"Далее",card.dataset.state);
  el(card,"p",stageNotes[stage.rank],"guide-stage-note");
  if(stage.rank===0){const price=el(card,"div","","guide-inline");el(price,"span","Цена первого автомата");el(price,"strong",money(objectPrices.slot));}
  if(stage.current)action(card,stage.rank===0?"build":"shift",go);
 }

 const shiftsPart=section(root,"Смены и выручка",2);
 el(shiftsPart,"p","Это управление обслуживанием гостей. Смены дают игровые деньги в общий баланс Office.");
 item(shiftsPart,1,"Выбери формат","Начни с обычной смены. Новые форматы зависят от работающих столов, бара, команды и стандарта приёма.");
 item(shiftsPart,2,"Помоги команде","Во время смены выбери решение: развести поток, предложить ожидание, напитки или усилить обслуживание. Сравни прогноз охвата и выручки.");
 item(shiftsPart,3,"Забери деньги","После окончания таймера закрой смену вручную. В журнале будут выручка, расходы, репутация и охват.");
 const modes=el(shiftsPart,"div","","guide-mode-list");
 for(const [id,title] of Object.entries(shiftModes)){
  const row=el(modes,"div","","guide-inline");el(row,"span",title);const value=el(row,"div","","guide-mode-right");el(value,"b",String(Math.round(shiftDurations[id]/60000))+" мин");
  badge(value,shifts.modes.find(m=>m.id===id)?.allowed?"Доступен":"Закрыт",shifts.modes.find(m=>m.id===id)?.allowed?"done":"locked");
 }
 const cap=el(shiftsPart,"div","","guide-inline");el(cap,"span","Предел чистой выручки за смену");el(cap,"strong",money(MAX_SHIFT_NET));
 action(shiftsPart,"shift",go);

 const service=section(root,"Бар, команда и доход",3);
 item(service,1,"Подготовь места","Стойка встречи пропускает больше гостей. Диван даёт два места ожидания; свободный подход к каждому объекту нужен для работы.");
 item(service,2,"Организуй обслуживание","Бар принимает заказы. Официанты помогают стойке и залу, а охранник требует свободный пост у входа. Недоступные позиции нельзя считать работающими.");
 item(service,3,"Доход аппаратов","При включённом пассивном доходе оплаченные и доступные автоматы и столы начисляют игровые деньги примерно каждые 15 секунд, пока Office открыт. При закрытом Office пассивный доход аппаратов не начисляется.");
 const rates=el(service,"div","","guide-inline");el(rates,"span","Сейчас от аппаратов");el(rates,"strong",model.rate===null?"Недоступно":money(model.rate)+"/с");
 if(state.maintenanceEnabled||state.trainingEnabled)
  el(service,"p","Если доступны обслуживание и обучение, используй их между сменами. Открывай карточки объектов и команды, чтобы смотреть состояние и доступные улучшения.");
 const actions=el(service,"div","","guide-actions");action(actions,"bar",go);action(actions,"team",go);action(actions,"placed",go);

 const certification=section(root,"Стандарт и звание флагмана",4);
 el(certification,"p","Стандарт — отдельный путь качества. Условия проверяются по завершённым сменам. Полученное звание сохраняется.");
 const levels=el(certification,"div","","guide-cert-list");
 for(const [index,key] of ["basic","service","flagship"].entries()){
  const info=atlasStandards[key],card=el(levels,"div","","guide-cert-card"),top=el(card,"div","","guide-inline");
  el(top,"strong",info.title);badge(top,proof.rank>index?"Подтверждён":proof.rank===index?"Следующий":"Далее",proof.rank>index?"done":proof.rank===index?"current":"locked");
  if(key==="basic"){
   metricGroup(card,[["Репутация",proof.reputation,info.reputation],["Удачные смены",shifts.progress.count,info.quality]]);
   el(card,"p","В каждой удачной смене охват не ниже 80%. Уровень открывает формат приёма гостей.");
  }else if(key==="service"){
   metricGroup(card,[["Репутация",proof.reputation,info.reputation],["Форматы с охватом ≥80%",proof.qualityModes.length,info.modes],["Приёмы с охватом ≥80%",proof.receptionQuality,info.receptions]]);
   el(card,"p","Чтобы подтвердить уровень, после выполнения условий закрой качественную смену с охватом не ниже 80%.");
  }else{
   metricGroup(card,[["Репутация",proof.reputation,info.reputation],["Форматы с охватом ≥80%",proof.qualityModes.length,info.modes],["Приёмы с охватом ≥90%",proof.receptionExcellent,info.receptions]]);
   el(card,"p","Для подтверждения закрой отличный приём гостей. Все рабочие позиции должны быть доступны и в начале, и при закрытии смены.");
   el(card,"strong","Проверь готовность рабочего зала","guide-check-title");
   const checks=el(card,"ul","","guide-checks");
   for(const [key,label] of Object.entries(labels)){const line=el(checks,"li","","guide-check");line.dataset.ready=String(Boolean(proof.readiness[key]));el(line,"b",proof.readiness[key]?"✓":"○");el(line,"span",label);}
  }
 }
 if(proof.rank===3)el(certification,"p","Звание флагмана подтверждено. Оно отмечает мастерство управления, но само по себе не прибавляет денег к выручке.","guide-award");
 action(certification,"shift",go);
 const safe=el(root,"footer","","guide-safe");el(safe,"strong","Только игровая механика");
 el(safe,"p","Гости и свободная игра используют условные фишки. Реальных ставок и денежных выигрышей нет; результаты партий не меняют баланс Office.");
}
