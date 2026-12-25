/* Native task surfaces: presentation only, all currency effects delegated to
 * existing validated Office actions. No account/storage mutation in this module. */
(function(root){
 'use strict';
 const icons={operation:'<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 11 2 2 4-4M8 16h8"/></svg>',event:'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2.8 21 8v8l-9 5.2L3 16V8zM12 7v5l3 2"/><circle cx="12" cy="12" r="1"/></svg>'};
 const n=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el;};
 const add=(parent,tag,text='',cls='')=>{const el=n(tag,text,cls);parent.append(el);return el;};
 const button=(parent,label,fn,cls='',id='')=>{const el=add(parent,'button',label,cls);el.type='button';if(id)el.id=id;el.onclick=fn;return el;};
 const set=(el,text)=>{if(el&&el.textContent!==text)el.textContent=text};
 const signed=v=>(v>=0?'+':'')+v;
 // UI-only projection of the server's .75 productive seconds per active second.
 // Never change authoritative goals, claim eligibility, economy, or network cadence.
 function createOperationClock(now=()=>performance.now()){
  let key=null,anchor=null;
  function observe(authority){
   const session=authority?.session;
   const next=session?.id&&Number.isFinite(session.lastAt)?[session.id,session.path,session.floor,session.lastAt,authority.revision].join('|'):null;
   if(next!==key){key=next;anchor=next===null?null:now()}
  }
  function suspend(){anchor=null}
  function project(authority,d,visible=true){
   observe(authority);
   if(!visible)suspend();
   const session=authority?.session,ac=authority?.branches?.accounts?.[d.path];
   const active=visible&&anchor!==null&&session?.path===d.path&&session.floor===d.floor&&d.mission?.floor===d.floor;
   const elapsed=active?Math.min(15,Math.max(0,(now()-anchor)/1000)):0;
   const stationTypes=new Set((ac?.rooms?.floorLayouts?.[d.floor]||[]).map(o=>o.type));
   const goals=(d.goals||[]).map(g=>{
    const goal=d.mission?.goals?.find(o=>o.type===g.type);
    const raw=goal?Math.max(0,goal.target-(ac?.stationWork?.[d.floor+':'+g.type]||0)):g.left;
    // Keep at least one second until actual server completion; no speculative reward.
    const visual=g.left===0?0:Math.min(g.left,Math.max(1,Math.ceil(raw-(stationTypes.has(g.type)?elapsed*.75:0))));
    return {...g,displayLeft:active?visual:g.left};
   });
   return {...d,goals,displayLeft:goals.reduce((sum,g)=>sum+g.displayLeft,0)};
  }
  return {observe,suspend,project};
 }
 function updateHud(d){
  const t=(ru,uk)=>d.uk?uk:root.PrivateEnglish?.locale()?root.PrivateEnglish.text(ru):ru,rail=document.getElementById('privateOfficeActions'),rep=document.getElementById('privateRepCard');if(!rail||!rep)return;
  rail.dataset.path=rep.dataset.path=d.path;
  const op=rail.querySelector('#privateOperationOpen'),ev=rail.querySelector('#privateEventOpen');
  const opState=d.mission?(d.left===0?'ready':'running'):(d.canStart?'new':'locked'), evState=d.eventDone?'done':'new';op.dataset.status=opState;ev.dataset.status=evState;
  const opText=d.mission?(d.left===0?t('Готово','Готово'):d.left+' '+t('с','с')):(d.canStart?'+'+(d.missionReward||6)+' '+d.sign:d.missionComplete?t('Готово','Готово'):d.types+'/3 · +'+(d.missionReward||6));
  const evText=d.eventDone?t('Решено ✓','Вирішено ✓'):t('Новое','Нова');
  set(op.querySelector('[data-task-label]'),t('Операции','Операції'));set(op.querySelector('small'),opText);op.setAttribute('aria-label',t('Операции','Операції')+' · '+opText);
  set(ev.querySelector('[data-task-label]'),t('Событие','Подія'));set(ev.querySelector('small'),evText);ev.setAttribute('aria-label',t('Событие этажа','Подія поверху')+' · '+evText);
  set(rep.querySelector('.pr-label'),d.rep);set(rep.querySelector('.pr-value'),d.trust+' '+d.sign);const capped=d.daily&&d.daily.left<=0;set(rep.querySelector('.pr-progress'),capped?t('Лимит на сегодня','Ліміт на сьогодні'):Math.floor(d.carry)+' / '+d.unit+' → +1');const pct=capped?100:Math.floor(Math.min(1,d.carry/d.unit)*100);rep.querySelector('.pr-track i').style.width=pct+'%';rep.querySelector('.pr-track').setAttribute('aria-valuenow',String(pct));rep.querySelector('.pr-track').setAttribute('aria-label',t('До следующего очка','До наступного очка'));rep.setAttribute('aria-label',d.rep+' '+d.trust+' '+d.sign+' · '+(capped?t('дневной лимит рабочих очков достигнут','денний ліміт робочих очок досягнуто'):t('до следующего очка','до наступного очка')+' '+Math.ceil(d.unit-d.carry)+' '+t('продуктивных секунд','продуктивних секунд')));
 }
 function render(pane,d,kind,handler){
  const t=(ru,uk)=>d.uk?uk:root.PrivateEnglish?.locale()?root.PrivateEnglish.text(ru):ru,op=kind==='operation';pane.replaceChildren();pane.dataset.path=d.path;pane.dataset.kind=kind;pane.dataset.floor=d.floor;pane.setAttribute('aria-label',op?t('Операции','Операції'):t('Событие этажа','Подія поверху'));
  const head=add(pane,'header','','pt-head');const icon=add(head,'span','','pt-icon');icon.innerHTML=icons[kind];const copy=add(head,'div');add(copy,'small',d.faction+' · '+t('Этаж 0','Поверх 0')+d.floor);add(copy,'h2',op?t('Операции башни','Операції вежі'):t('Событие этажа','Подія поверху'));const cross=button(head,'×',()=>handler('close'),'pt-close');cross.setAttribute('aria-label',t('Закрыть','Закрити'));
  const scroll=add(pane,'div','','pt-scroll');const hero=add(scroll,'div','','pt-hero');
  if(op){
   add(hero,'small',d.mission?t('Активная операция · этаж 0','Активна операція · поверх 0')+d.mission.floor:t('Следующее задание · этаж 0','Наступне завдання · поверх 0')+d.floor);add(hero,'h3',d.project.name);add(hero,'p',d.project.description);
   const reward=add(hero,'div','','pt-reward');add(reward,'span',t('Награда за завершение','Нагорода за завершення'));add(reward,'strong','+'+(d.missionReward||6)+' '+d.sign);
   if(d.mission){
    const goals=d.goals||[];if(goals.length)for(const goal of goals){const card=add(scroll,'div','','pt-card');card.dataset.goal=goal.type;const row=add(card,'div','','pt-row');add(row,'h4',goal.name);add(row,'strong','','pt-goal-left');const track=add(card,'div','','pt-track');track.setAttribute('role','progressbar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');add(track,'i');add(card,'small','','pt-goal-progress');}
    else{const card=add(scroll,'div','','pt-card');add(card,'h4',t('Продуктивная работа','Продуктивна робота'));add(card,'small',t('Цель старой операции сохраняется без изменения.','Мета старої операції зберігається без змін.'));}
    const status=add(scroll,'p','','pt-status');status.id='ptOperationStatus';const acts=add(scroll,'div','','pt-actions');button(acts,t('Забрать +','Забрати +')+(d.missionReward||6)+' '+d.sign,()=>handler('claim'),'pt-main','ptClaim');
    if(d.mission.floor!==d.floor)button(acts,t('Перейти на этаж ','Перейти на поверх ')+d.mission.floor,()=>handler('visit'),'','ptVisit');
    button(acts,t('Отменить операцию','Скасувати операцію'),()=>handler('cancel'),'pt-danger','ptCancel');
   }else{
    const card=add(scroll,'div','','pt-card');add(card,'h4',t('Три рабочих места разных типов','Три робочі місця різних типів'));add(card,'p',t('Каждый из трёх типов должен набрать по 120 продуктивных секунд. Однотипные копии не ускоряют цель.','Кожен із трьох типів має набрати по 120 продуктивних секунд. Однотипні копії не прискорюють мету.'));const progress=add(card,'small','','pt-status');progress.id='ptStartStatus';const acts=add(scroll,'div','','pt-actions');button(acts,t('Начать операцию','Почати операцію'),()=>handler('start'),'pt-main','ptStart');if(!d.canStart&&!d.missionComplete)button(acts,t('Открыть рабочие места','Відкрити робочі місця'),()=>handler('build'),'','ptBuild');
   }
   add(scroll,'p',t('Очки начисляются только после выполнения и ручного получения награды. Работа вне текущего этажа не продвигает цели.','Очки нараховуються лише після виконання й ручного отримання нагороди. Робота поза поточним поверхом не просуває цілі.'),'pt-note');
  }else{
   add(hero,'small',d.eventDone?t('Решение принято ✓','Рішення ухвалено ✓'):t('Новое событие · выберите ответ','Нова подія · виберіть відповідь'));add(hero,'h3',d.event.title);add(hero,'p',d.event.copy);
   const reward=add(hero,'div','','pt-reward');add(reward,'span',d.rep+' · '+t('доступно','доступно'));add(reward,'strong','','pt-event-balance');
   const choices=d.eventDone?d.event.choices.filter(x=>x.id===d.eventDone):d.event.choices;
   if(d.eventDone&&!choices.length){const card=add(scroll,'div','','pt-card pt-ready');add(card,'h4',t('Событие уже завершено','Подію вже завершено'));add(card,'p',t('Предыдущее решение сохранено. Повторно получить награду нельзя.','Попереднє рішення збережено. Повторно отримати нагороду неможливо.'));}
   for(const c of choices){const card=add(scroll,'div','',d.eventDone?'pt-card pt-ready':'pt-card');card.dataset.choice=c.id;add(card,'h4',c.title);if(c.copy)add(card,'p',c.copy);const prices=add(card,'div','','pt-event-prices');add(prices,'span',d.format(c.cost));add(prices,'span',signed(c.trust)+' '+d.sign,c.trust>=0?'gain':'loss');
    if(d.eventDone){add(card,'small',t('Выбрано · применено один раз','Вибрано · застосовано один раз'),'pt-status');}else{const b=button(card,t('Выбрать решение','Вибрати рішення'),()=>handler('choice',c.id),'pt-pick');b.dataset.pick=c.id;add(card,'small','','pt-choice-status');}
   }
   add(scroll,'p',t('Один вариант на каждый этаж. После выбора эффект применяется один раз. Следующее событие доступно при переходе на другой этаж.','Один варіант на кожен поверх. Після вибору ефект застосовується один раз. Наступна подія доступна під час переходу на інший поверх.'),'pt-note');
  }
  update(pane,d);
 }
 function update(pane,d){
  const t=(ru,uk)=>d.uk?uk:root.PrivateEnglish?.locale()?root.PrivateEnglish.text(ru):ru,op=pane.dataset.kind==='operation';
  if(op){
   const start=pane.querySelector('#ptStart');if(start){start.disabled=!d.canStart;set(pane.querySelector('#ptStartStatus'),d.missionComplete?t('Все уникальные операции этажа завершены.','Усі унікальні операції поверху завершено.'):d.types+' / 3 '+t('разных типа на этом этаже','різних типи на цьому поверсі'));}
   const claim=pane.querySelector('#ptClaim');if(claim&&d.mission){claim.disabled=d.left!==0||d.mission.floor!==d.floor;set(pane.querySelector('#ptOperationStatus'),d.left?t('Осталось ','Залишилось ')+(d.displayLeft??d.left)+' '+t('продуктивных с','продуктивних с'):t('Готово · награда доступна','Готово · нагорода доступна'));for(const g of d.goals||[]){const c=pane.querySelector('[data-goal="'+g.type+'"]');if(c){const left=g.displayLeft??g.left;set(c.querySelector('.pt-goal-left'),left?left+' '+t('с','с'):'✓');set(c.querySelector('.pt-goal-progress'),(120-left)+' / 120 '+t('с работы','с роботи'));const pct=Math.round((120-left)*100/120);c.querySelector('.pt-track i').style.width=pct+'%';c.querySelector('.pt-track').setAttribute('aria-valuenow',String(pct));}}}
  }else{set(pane.querySelector('.pt-event-balance'),d.trust+' '+d.sign);for(const c of d.event.choices){const b=pane.querySelector('[data-pick="'+c.id+'"]');if(!b)continue;const status=b.parentElement.querySelector('.pt-choice-status'),missingCash=Math.max(0,c.cost-d.cash),missingRep=Math.max(0,-c.trust-d.trust);b.disabled=!!(missingCash||missingRep||d.eventDone);set(status,[missingCash?t('Не хватает ','Бракує ')+d.format(missingCash):'',missingRep?t('Не хватает ','Бракує ')+missingRep+' '+d.sign:''].filter(Boolean).join(' · '));}}
 }
 root.PrivateTaskUI={icons,updateHud,render,update,createOperationClock};
})(globalThis);
