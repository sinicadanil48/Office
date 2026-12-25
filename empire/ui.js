/* Native visual shell. Server quotes/snapshots are the sole source of capital, placements and progression. */
window.OfficeEmpireUI=(()=>{
 const words={
 ru:{cia:'ЦРУ',hacker:'Хакеры',city:'Город',enter:'Войти',unlock:'Открыть',trust:'Доверие',influence:'Влияние',floor:'Этаж',build:'Строить',move:'Переместить',sell:'Продать',upgrade:'Улучшить',operations:'Операции',start:'Начать',claim:'Забрать',cancel:'Отменить',buyFloor:'Купить этаж',tile:'Выберите свободную клетку',error:'Действие не подтверждено',exit:'В город',development:'Развитие',event:'События',guide:'Обучение',base:'Базовый доход',prestige:'Престиж',wallet:'Баланс',income:'Общий доход',points:'очки',required:'Нужно',types:'видов рабочих мест',minutes:'мин активной работы',completed:'Выполнено',operation:'операция',program:'Программа развития',unlockInfo:'Улучшайте рабочие места, выполняйте операции и события, чтобы заработать очки. Новые этажи требуют денег, очков и выполненных задач. Доход всех башен поступает в общий баланс.',work:'Работа',decor:'Интерьер',walls:'Перегородки',all:'Все',rotate:'Поворот',noEvent:'Событие выполнено',unavailable:'Недоступно'},
 uk:{cia:'ЦРУ',hacker:'Хакери',city:'Місто',enter:'Увійти',unlock:'Відкрити',trust:'Довіра',influence:'Вплив',floor:'Поверх',build:'Будувати',move:'Перемістити',sell:'Продати',upgrade:'Покращити',operations:'Операції',start:'Почати',claim:'Забрати',cancel:'Скасувати',buyFloor:'Купити поверх',tile:'Виберіть вільну клітинку',error:'Дію не підтверджено',exit:'У місто',development:'Розвиток',event:'Події',guide:'Навчання',base:'Базовий дохід',prestige:'Престиж',wallet:'Баланс',income:'Загальний дохід',points:'очки',required:'Потрібно',types:'видів робочих місць',minutes:'хв активної роботи',completed:'Виконано',operation:'операція',program:'Програма розвитку',unlockInfo:'Покращуйте робочі місця, виконуйте операції та події, щоб заробити очки. Нові поверхи потребують грошей, очок і виконаних завдань. Дохід усіх веж надходить у спільний баланс.',work:'Робота',decor:'Інтер’єр',walls:'Перегородки',all:'Усі',rotate:'Поворот',noEvent:'Подію виконано',unavailable:'Недоступно'},
 en:{cia:'CIA',hacker:'Hackers',city:'City',enter:'Enter',unlock:'Unlock',trust:'Trust',influence:'Influence',floor:'Floor',build:'Build',move:'Move',sell:'Sell',upgrade:'Upgrade',operations:'Operations',start:'Start',claim:'Claim',cancel:'Cancel',buyFloor:'Buy floor',tile:'Choose a free tile',error:'Action not confirmed',exit:'Back to city',development:'Development',event:'Events',guide:'Guide',base:'Base income',prestige:'Prestige',wallet:'Balance',income:'Total income',points:'points',required:'Requirements',types:'distinct workstations',minutes:'min active work',completed:'Completed',operation:'operation',program:'Development program',unlockInfo:'Upgrade stations, complete operations and events to gain points. New floors require money, points and completed tasks. All towers earn into the same wallet.',work:'Work',decor:'Interior',walls:'Partitions',all:'All',rotate:'Rotate',noEvent:'Event completed',unavailable:'Unavailable'}
 };
 const englishCategories={personnel:'👥 Staff',itbranch:'💻 IT and equipment',security:'🛡 Security',rooms:'🤝 Meetings',partitions:'🚪 Partitions',decor:'🪴 Decor',food:'☕ Food and drinks',agency:'🎬 Agency',media:'📣 Media',trade:'📦 Trade',invest:'📊 Investments'};
 const englishRoles={desk:'Handles tasks',security:'Protects the floor',sysadmin:'Repairs equipment',ceo:'Leads the team',reception:'Welcomes visitors',manager:'Coordinates staff',itservice:'Runs the service station',itdev:'Solves game tasks',itinfra:'Maintains infrastructure',itsec:'Checks the game environment',agency_studio:'Runs the studio',agency_project:'Manages projects',agency_contract_hub:'Maintains the registry',media_ads:'Processes reports',media_studio:'Creates presentations',trade_terminal:'Coordinates resources',invest_terminal:'Prepares forecasts'};
 const programNames={analysis:['Аналитика','Аналітика','Analysis'],coordination:['Координация','Координація','Coordination'],infrastructure:['Инфраструктура','Інфраструктура','Infrastructure'],advanced_team:['Большая команда','Велика команда','Advanced team'],media:['Медиа','Медіа','Media'],resources:['Ресурсы','Ресурси','Resources']};
 const errors={'not-enough-cash':['Недостаточно денег','Недостатньо грошей','Not enough cash'],'not-enough-points':['Недостаточно очков','Недостатньо очок','Not enough points'],'occupied':['Клетка занята','Клітинка зайнята','Tile occupied'],'blocked-access':['Предмет перекрывает проход','Предмет перекриває прохід','Item blocks access'],'invalid-placement':['Нельзя разместить здесь','Не можна розмістити тут','Invalid placement'],'floor-requirements':['Выполните условия этажа','Виконайте умови поверху','Complete the floor requirements'],'operation-incomplete':['Операция ещё не закончена','Операцію ще не завершено','Operation is not complete'],'reload':['Перезапустите игру для синхронизации','Перезапустіть гру для синхронізації','Restart game to sync']};
 function open(bridge,host){
  const locale=host.lang(),li=locale==='uk'?1:locale==='ru'?0:2,l=words[locale]||words.en;
  let path=host.initialPath??0,mode=host.initialMode??'city',closed=false,pending=false,scene=null,observer=null,selected=null,build=null,move=null,rotate=0,signature='',tab='room',category='work';
  const N=OfficeEmpireNativeShell,template=N.capture(),C=N.copy,F=N.find;let controls,auxiliary=null,heartBusy=false,target=null,placeMode=null,moreOpen=false; const d=document.createElement('dialog');d.id='officeEmpireDialog';d.setAttribute('aria-label','Empire');d.innerHTML='<div class="empire-sky"></div><canvas aria-label="3D"></canvas><header class="top"></header><button class="arrow left" aria-label="Previous">‹</button><button class="arrow right" aria-label="Next">›</button><section class="bottom"></section>';document.body.append(d);d.showModal();const {tree,body,app,page}=N.mount(d);const $=s=>d.querySelector(s),top=$('.top'),bottom=$('.bottom'),left=$('.left'),right=$('.right');
  const a=()=>bridge.current,acc=()=>a()?.branches.accounts[path],owned=()=>a()?.branches.unlocked.includes(path),session=()=>a()?.session;
  const amount=n=>Math.round(Number(n)||0).toLocaleString(locale==='uk'?'uk-UA':locale==='ru'?'ru-RU':'en-US'),element=(tag,name,cls)=>{let o=document.createElement(tag);o.textContent=name;if(cls)o.className=cls;return o};
  const pair=v=>typeof v==='string'?v:(locale==='en'?PrivateEnglish.text(v?.ru||''):v?.[locale]||v?.ru||'');
  const title=(type,f)=>PrivateWork.name(type,path,f,locale)||host.translate(type),points=()=>path===0?l.trust:l.influence;
  const names={coffee:['Кофе','Кава','Coffee'],watercooler:['Вода','Вода','Water'],foodmachine:['Еда','Їжа','Food'],plant_monstera:['Монстера','Монстера','Monstera'],bookshelf:['Стеллаж','Стелаж','Bookshelf'],lounge_sofa:['Диван','Диван','Sofa'],lounge_tv:['Телевизор','Телевізор','TV'],server:['Серверный модуль','Серверний модуль','Server module'],meeting:['Зал совещаний','Зала нарад','Meeting room'],wall_partition:['Стена','Стіна','Wall'],wall_partition_small:['Малая стена','Мала стіна','Short wall'],wall_door:['Дверь','Двері','Door'],glass_partition_1:['Стекло','Скло','Glass'],glass_partition_2:['Стекло двойное','Подвійне скло','Double glass'],glass_wall_door:['Стеклянная дверь','Скляні двері','Glass door']};
  const label=(type,f)=>PrivateWork.name(type,path,f,locale)||names[type]?.[li]||type;
  function button(parent,title,fn,disabled=false){const b=element('button',title);b.type='button';b.disabled=pending||disabled;b.onclick=fn;parent.append(b);return b}
  function row(parent){const o=element('div','','row');parent.append(o);return o}
  async function cmd(kind,args={}){if(pending||closed)return false;pending=true;d.classList.add('empire-pending');const result=await bridge.command({kind,...args});pending=false;d.classList.remove('empire-pending');if(!result?.ok){refresh(l.error+': '+(errors[result?.reason]?.[li]||l.unavailable));return false}if(kind!=='leave')refresh();return true}
  function sessionArgs(){return {sessionId:session()?.id}}
  async function enter(){if(await cmd('enter',{path})){mode='room';refresh()}}
  async function exit(){if(pending)return;if(mode==='room'){if(!await cmd('leave',sessionArgs()))return;if(host.initialMode==='room'){close();return true}mode='city';selected=build=move=null;refresh()}else close()}
  const fnow=()=>session()?.floor||1,items=(f=fnow())=>acc()?.rooms?.floorLayouts?.[f]||[],types=(f=fnow())=>new Set(items(f).filter(o=>PrivateWork.types.includes(o.type)).map(o=>o.type)).size, E=PrivateEconomyV24, sign=()=>path===0?'✦':'◆', money=n=>'$'+amount(n);
  const operationClock=PrivateTaskUI.createOperationClock();
  const pauseOperationClock=()=>operationClock.suspend();
  document.addEventListener("visibilitychange",pauseOperationClock);
  function operationData(){return operationClock.project(a(),taskData(),!document.hidden)}
  function taskData(){const f=fnow(),ac=acc(),ch=PrivateChapters[path][f-1],task=ac.assignment,projects=task?PrivateChapters[path][task.floor-1].projects:ch.projects,next=E.nextMission(ac,f,ch.projects.length),project=projects[task?task.index:next]||projects[0],goals=task?.goals.map(g=>({type:g.type,name:label(g.type,task.floor),left:Math.ceil(Math.max(0,g.target-(ac.stationWork[task.floor+':'+g.type]||0)))}))||[];return {path,uk:locale==='uk',floor:f,faction:path===0?l.cia:l.hacker,rep:points(),sign:sign(),unit:E.unitFor(path),carry:ac.repCarry,daily:E.dayStatus(ac,path,a().serverNow),trust:ac.trust,cash:host.balance(),format:money,canStart:!task&&next>=0&&types()>=3,missionComplete:next<0,missionReward:E.missionReward,types:types(),mission:task,left:goals.reduce((n,g)=>n+g.left,0),goals,eventDone:ac.events[f]||null,project:{name:pair(project.name),description:pair(project.description)},event:{title:pair(ch.event.title),copy:pair(ch.event.copy),choices:ch.event.choices.map(g=>({id:g.id,title:pair(g.title),copy:money(g.cost)+' · '+(g.trust>=0?'+':'')+g.trust+' '+sign(),cost:g.cost,trust:g.trust}))}}}
  function guideData(){const ac=acc(),q=a().catalog,plan=q.floor,t=taskData(),rec=[...PrivateWork.types].find(k=>!items().some(o=>o.type===k)&&q.objects[k]?.eligible),bestTypes=Math.max(0,...ac.rooms.buildingFloors.map(i=>types(i.id)));return {...t,repAcc:points(),repGen:points(),s:PrivateGuide.snapshot({account:ac,unit:t.unit,rate:t.daily.left?items().filter(o=>PrivateWork.types.includes(o.type)).length*.75:0,extraReady:plan?.ready,extraText:plan?Math.floor(plan.seconds/60)+'/'+Math.ceil(plan.neededSeconds/60)+' '+l.minutes+' · '+(plan.operation?'✓':'○')+' '+l.operation:'',daily:t.daily,missionReward:t.missionReward,types:t.types,bestTypes,builtFloors:ac.rooms.buildingFloors.length,plan,required:plan?.neededTypes,have:plan?.types,repNeed:plan?.points,cost:plan?.price,cash:t.cash,free:false,missionLeft:t.left}),recommended:rec?{type:rec,name:label(rec,fnow()),cost:q.objects[rec].price,fee:q.objects[rec].points}:null,eventChoices:t.event.choices.map(c=>c.title+': '+c.trust+' '+sign()).join(' · ')}}
  const defs={analysis:[2,null],coordination:[2,null],infrastructure:[3,'analysis'],advanced_team:[3,'coordination'],media:[3,null],resources:[4,null]};
  function devData(){const ac=acc(),q=a().catalog,cfg=E.config(path),t=taskData(),built=ac.rooms.buildingFloors.length;return {path,uk:t.uk,built,roleTotal:PrivateWork.types.length,cash:t.cash,points:t.trust,earned:ac.trustEarned,spent:ac.spent,workEarned:ac.workEarned,carry:t.carry,daily:t.daily,unit:t.unit,missionReward:t.missionReward,estimate:items().filter(o=>PrivateWork.types.includes(o.type)).length*.75,floors:Array.from({length:5},(_,i)=>{const id=i+1,c=PrivateChapters[path][i];return {id,built:id<=built,current:id===fnow(),next:id===built+1,previousBuilt:id>1&&id-1<=built,cost:cfg.floorCash[id],fee:cfg.floorRep[id],required:id===1?{types:0,neededTypes:0,seconds:0,neededSeconds:0,operation:true}:E.floorRequirement(ac,path,id,types(id-1)),ready:q.floor?.id===id&&q.floor.eligible,types:types(id),claims:Object.keys(ac.operationClaims).filter(k=>k.startsWith(id+':')&&ac.operationClaims[k]).length,projectTotal:c.projects.length,seconds:ac.floorActiveSeconds[id]||0,name:pair(c.name),roles:c.roles.slice(0,3).map(pair)}}),programs:Object.entries(q.programs).map(([id,p])=>({id,floor:defs[id][0],title:programNames[id][li],fee:p.points,cost:p.price,prereqLabel:defs[id][1]?programNames[defs[id][1]][li]:'',incomeBonus:0,status:{owned:p.purchased,ready:p.eligible,floor:p.floor,prereq:p.prereq,missing:p.missing,missingNames:p.missing.map(t=>label(t,fnow()))}})),nextTower:path===0?{...a().gate.hacker,required:E.hackerGate}:null}}
  function development(){
   showControls();
   body.classList.remove("office-main-floor-active");
   for(const node of tree.querySelectorAll("[data-native-root]"))if(node.dataset.nativeRoot!=="nav")node.remove();
   const view=C(document.getElementById('page-development'));app.append(view);
   view.dataset.nativeRoot='development';view.classList.add('active');
   const dock=tree.querySelector('[data-native-root=nav]');
   for(const b of dock.querySelectorAll('.nav-btn'))b.classList.toggle('active',b.dataset.page==='development');
   const get=id=>F(view,id),tabs=get('devMapJumps'),proto=tabs.firstElementChild.cloneNode(false);
   const nextStage=get('devMapNextStage');if(nextStage)nextStage.replaceWith(get('devMapProgressTitle'));
   const titles={all:l.all,floors:l.floor,programs:l.program,tasks:l.operations};
   tabs.replaceChildren();
   let filter='all',current=null;
   for(const [id,title] of Object.entries(titles)){
    const b=C(proto);b.dataset.devJump=id;b.textContent=title;tabs.append(b);
    b.onclick=()=>{filter=id;current=null;render();get('growthScroll').scrollTop=0};
   }
   get('devMapExit').onclick=showControls;
   get('devMapNodes').onclick=e=>{
    const row=e.target.closest('[data-dev-node]');if(!row)return;
    current=row.dataset.devNode;render();
    get('devMapNodes').querySelector('[aria-expanded=true]')?.scrollIntoView({block:'start'});
   };
   function render(){
    const data=devData(),icons=host.tools.developmentIcons;
    get('devMapProgressBar').style.width=data.built*20+'%';
    get('devMapProgressCount').textContent=data.built+' / 5';
    get('devMapProgressTitle').textContent=points()+' '+data.points+' '+sign()+' · '+money(data.cash);
    const entries=[];
    for(const f of data.floors){
     const r=f.required;
     entries.push({id:'f'+f.id,group:'floors',title:l.floor+' '+f.id+' · '+f.name,icon:icons[f.id],
      state:f.built?'unlocked':f.ready?'available':'locked',price:f.built?'':' · '+money(f.cost)+' · '+f.fee+' '+sign(),
      subtitle:f.built?f.roles.join(' · '):l.types+' '+r.types+'/'+r.neededTypes+' · '+l.minutes+' '+Math.floor(r.seconds/60)+'/'+Math.ceil(r.neededSeconds/60)+' · '+l.operation+' '+(r.operation?'✓':'○'),
      action:f.built?l.enter:l.buyFloor,disabled:!f.built&&!f.ready,run:async()=>{if(f.built)await visit(f.id);else if(await cmd('buy-floor',sessionArgs()))showControls()}});
    }
    data.programs.forEach((p,i)=>entries.push({id:p.id,group:'programs',icon:icons[10+i],title:p.title,
     state:p.status.owned?'unlocked':p.status.ready?'available':'locked',price:p.status.owned?'':' · '+money(p.cost)+' · '+p.fee+' '+sign(),
     subtitle:[l.floor+' '+p.floor,p.prereqLabel,...p.status.missingNames].filter(Boolean).join(' · '),
     action:l.unlock,disabled:!p.status.ready,run:async()=>{if(await cmd('program',{...sessionArgs(),programId:p.id}))development()}}));
    for(const [id,title,icon] of [['operation',l.operations,icons[2]],['event',l.event,icons[3]],['guide',l.guide,icons[0]]])
     entries.push({id,title,group:'tasks',icon,subtitle:points(),price:'',state:'available',action:l.enter,run:()=>panel(id)});
    const labels={locked:host.translate('Закрыто'),available:host.translate('Доступно'),unlocked:host.translate('Открыто')};
    host.tools.officeGrowthRows(tree,entries,filter,current,labels,detail=>{
     const entry=entries.find(n=>n.id===current);detail.replaceChildren();
     detail.append(element('p',entry.subtitle));button(detail,entry.action,entry.run,entry.disabled);
    });
   }
   render();
  }
  function closeAux(){if(auxiliary){auxiliary.close();auxiliary.remove();auxiliary=null}}
  function shop(){closeAux();tab='build';selected=move=build=null;target=null;placeMode=null;refresh()}
  async function visit(id){closeAux();if(await cmd('switch-floor',{...sessionArgs(),floor:Number(id)})){selected=build=move=target=placeMode=null;tab='room';refresh()}}
  function panel(kind,sub='road'){closeAux();
   if(kind==='development'){development();return}
   const pane=document.createElement('dialog');auxiliary=pane;pane.id=kind==='guide'?'privateGuide':'privateTaskDialog';pane.dataset.surface=kind;document.body.append(pane);pane.addEventListener('cancel',e=>{e.preventDefault();closeAux()});pane.showModal();
   if(kind==='guide')PrivateGuideUI.render(pane,guideData(),sub,route=>{if(route.startsWith('tab:'))return panel('guide',route.slice(4));closeAux();if(route==='build')shop();else if(route==='growth')panel('development');else if(route==='mission')panel('operation');else if(route==='event')panel('event')});
   else PrivateTaskUI.render(pane,kind==='operation'?operationData():taskData(),kind,async(action,value)=>{if(action==='close')closeAux();else if(action==='build')shop();else if(action==='visit')await visit(acc().assignment.floor);else {const k={start:'start-operation',claim:'claim-operation',cancel:'cancel-operation',choice:'event'}[action];if(k&&await cmd(k,{...sessionArgs(),...(action==='choice'?{choiceId:value}:{})}))panel(kind)}});
  }
  function updateWallet(){const h=tree.querySelector('[data-native-root=top]');if(!h)return;F(h,'balance').textContent=money(host.balance());F(h,'income').textContent='+'+money(host.totalRate?.()??a()?.netRate);F(h,'prestige').textContent=String(Math.round(a()?.totalPrestige||0))+' ★';const deal=host.dealInfo?.(),foot=tree.querySelector('[data-native-root=foot]');if(foot&&deal){const val=F(foot,'dealAmount'),energy=F(foot,'dealEnergy');if(val)val.textContent=deal.amount;if(energy)energy.style.setProperty('transform','scaleX('+deal.energy+')','important')}}
  function updateHud(){operationClock.observe(a());if(document.hidden)operationClock.suspend();updateWallet();const h=tree.querySelector('[data-native-root=top]');if(h&&mode==='room'){const ac=acc(),t=taskData();F(h,'officeEmpireCount').textContent=amount(ac.trust)+' '+sign();F(h,'officeEmpireTitle').textContent=points();F(h,'officeEmpireStep').textContent=Math.floor(ac.repCarry)+' / '+t.unit+' → +1';const q=a().catalog?.floor;if(q){const copy=h.querySelector('.goal-copy b');if(copy)copy.textContent=l.buyFloor+' '+q.id;const fill=F(h,'goalFill');if(fill)fill.style.setProperty('width',Math.min(100,(ac.trust/Math.max(1,q.points))*100)+'%','important')}for(const card of tree.querySelectorAll('[data-model-type]')){const ok=a().catalog.objects[card.dataset.modelType]?.eligible;card.disabled=!ok;card.style.setProperty('opacity',ok?'1':'.5','important')}}
   if(auxiliary?.open){const k=auxiliary.dataset.surface;if(k==='guide')PrivateGuideUI.update(auxiliary,guideData());else PrivateTaskUI.update(auxiliary,k==='operation'?operationData():taskData())}}
  function bind(root,id,fn){const b=F(root,id);if(b){b.onclick=e=>{e.preventDefault();e.stopPropagation();if(!pending)fn(e)};b.disabled=false}}
  const categories={personnel:['desk','ceo','reception','manager'],itbranch:['itservice','itdev','itinfra','itsec','server','sysadmin'],security:['security'],rooms:['meeting'],partitions:['wall_door','glass_wall_door','wall_partition','wall_partition_small','glass_partition_1','glass_partition_2'],decor:PrivateWork.amenities.filter(t=>!['coffee','watercooler','foodmachine'].includes(t)),food:['coffee','watercooler','foodmachine'],agency:['agency_studio','agency_project','agency_contract_hub'],media:['media_ads','media_studio'],trade:['trade_terminal'],invest:['invest_terminal']};
  category='personnel';
  function mountNative(node,root,kind){if(!node)return null;node.dataset.nativeRoot=kind;(kind==='nav'?app:['store','lift'].includes(kind)?page:body).append(node);return node}
  // The room keeps its canvas and server session. Borrow the real application
  // nodes with their installed listeners and put them back before leaving.
  const overlays=new Map();
  let activePage=null;
  function mountOverlay(node){
   if(!node||overlays.has(node))return;
   const slot=document.createComment(node.id);
   node.before(slot);overlays.set(node,slot);d.append(node);
  }
  function restore(node){
   const slot=overlays.get(node);if(!slot)return;
   slot.replaceWith(node);overlays.delete(node);
  }
  function dismissPage(){
   if(!activePage)return;
   activePage.classList.remove('active');restore(activePage);activePage=null;
   body.classList.remove('empire-global-page');
  }
  function navigate(dest){
   if(closed)return false;
   if(dest==='business')dest='tasks';
   if(dest==='floor'){showControls();return true}
   if(dest==='development'){development();return true}
   if(dest==='clan'){moreOpen=false;refresh(l.unavailable);return true}
   if(dest==='battle'){
    mountOverlay(document.getElementById('towerBattleMode'));host.battle();return true;
   }
   const node=document.getElementById('page-'+dest);
   if(!node)return false;
   showControls();activePage=node;mountOverlay(node);
   body.classList.add('empire-global-page');node.classList.add('active');
   for(const b of tree.querySelectorAll('.nav-btn'))b.classList.toggle('active',b.dataset.page===dest||b.id==='navMoreButton'&&['tasks','growth','settings'].includes(dest));
   host.renderPage(dest);
   return true;
  }
  function staff(){
   return acc().rooms.buildingFloors.flatMap(({id})=>items(id).filter(o=>PrivateWork.types.includes(o.type)).map(o=>({
    kind:'empire',staffId:String(o.id),role:o.type,name:label(o.type,id),floorId:id,department:points(),
    location:(path===0?l.cia:l.hacker)+' · '+l.floor+' '+id,icon:'👤',status:host.translate("Уровень")+' '+o.level,
    careerLevel:o.level,careerXp:0,salaryRate:0
   })));
  }
  async function focusStaff({focusFloor,focusStaff}){
   if(+focusFloor!==fnow())await visit(+focusFloor);
   const obj=items().find(o=>String(o.id)===focusStaff);
   if(obj){showControls();selected=obj.id;workplace(obj)}
  }
  function back(){
   const quick=$('#officeQuickPanel.show');
   if(quick){quick.classList.remove('show');return}
   if($('#towerBattleMode.show')){host.closeBattle();return}
   if(activePage||moreOpen||tree.getElementById('page-development')||placeMode||selected||tab==='build'){showControls();return}
   if(tree.querySelector('#officeFloors.expanded,#officeQuickActions.expanded,#buildingFloorSwitcher.expanded')){showControls();return}
   void exit();
  }
  function showControls(){moreOpen=false;tab='room';build=move=target=null;placeMode=null;selected=null;refresh()}
  function setMove(){tab='room';build=target=null;placeMode='move';move=selected||null;target=items().find(i=>i.id===move);rotate=items().find(i=>i.id===move)?.rot||0;refresh()}
  function setSell(){tab='room';build=move=target=selected=null;placeMode='sell';refresh()}
  async function confirmSell(id){
   if(pending||closed||placeMode!=='sell'||id!==selected||!items().some(o=>o.id===id))return false;
   if(!await cmd('sell',{...sessionArgs(),id}))return false;
   if(placeMode==='sell'&&selected===id){selected=null;refresh()}
   return true;
  }
  function refresh(error=''){
   if(closed||!a()?.catalog)return;dismissPage();body.classList.add("office-main-floor-active");controls?.dispose();const oldStore=tree.getElementById('shop'),previousScroll=oldStore?.dataset.category===category?oldStore.querySelector('.shop-items-scroll').scrollLeft:0,catScroll=oldStore?.querySelector('.shop-categories')?.scrollLeft||0;observer?.disconnect();tree.querySelectorAll('[data-native-root]').forEach(n=>n.remove());bottom.replaceChildren();left.hidden=right.hidden=true;
   const h=mountNative(C(template.top),top,'top'),foot=mountNative(C(template.foot),bottom,'foot'),dock=mountNative(C(template.bottom),bottom,'nav');
   const f=fnow(),q=a()?.catalog||{},ch=PrivateChapters[path][f-1];
   h.querySelector('.hud-title').textContent=(path===0?l.cia:l.hacker).toUpperCase();
   if(locale==='en')F(h,'income').parentElement.querySelector('small').textContent='INCOME / SEC';
   F(h,'hudFloor').textContent=(path===0?l.cia:l.hacker)+' · '+l.floor+' '+String(f).padStart(2,'0')+' · 7×7';
   F(h,'officeEmpireTitle').textContent=points();F(h,'officeEmpireStep').textContent=Math.floor(acc()?.repCarry||0)+' / '+E.unitFor(path)+' → +1';F(h,'officeEmpireCount').textContent=amount(acc()?.trust)+' '+sign();
   const goal=h.querySelector('.goal-copy');if(goal){const b=goal.querySelector('b'),bar=goal.querySelector('.goal-progress');goal.replaceChildren(b,document.createTextNode(' · '+pair(ch.name)),bar)}
   bind(h,'officeEmpireNext',()=>panel('guide','points'));bind(h,'goalToggle',()=>panel('development'));
   const syn=host.tools.activeFloorSynergySummary(items()),comfort=syn.comfort;const stats=F(h,'hudSynergyLine').querySelectorAll('b');
   [Math.round(comfort.score||0)+'/100',(comfort.setCount||0)+'/3','+'+syn.totalPct+'%'].forEach((value,i)=>{if(stats[i])stats[i].textContent=value});
   foot.style.setProperty('display',placeMode?'none':'flex','important');
   F(foot,'openShop').classList.toggle('active',tab==='build');
   F(h,'hudSynergyLine').onclick=()=>panel('development');
   bind(foot,'openShop',()=>{if(tab==='build')showControls();else shop()});bind(foot,'moveBtn',setMove);bind(foot,'quickSell',setSell);bind(foot,'dealTap',()=>{if(!heartBusy&&tab!=='build'){host.clickDeal?.(F(foot,'dealTap'),body);updateWallet()}});bind(foot,'dealUp',()=>host.dealUpgrade());
   const dockButtons=[...dock.querySelectorAll(':scope>.nav-btn')];dockButtons.forEach((b,i)=>{b.onclick=()=>{if(pending)return;if(i===0)showControls();else if(i===1)exit();else if(i===3)panel('development');else if(i===5){moreOpen=!moreOpen;refresh()}else navigate(i===2?'office':'battle')}});
   if(moreOpen&&template.more){
    const m=mountNative(C(template.more),dock,'more');dock.append(m);m.classList.add('show');
    F(dock,'navMoreButton').setAttribute('aria-expanded','true');
    for(const b of m.querySelectorAll('button'))b.onclick=()=>{moreOpen=false;refresh();if(b.dataset.page)navigate(b.dataset.page);else panel('guide')};
   }
   for(const name of ['updates','board']){
    const b=mountNative(C(template[name]),top,name);
    if(b){b.hidden=false;b.onclick=()=>host.openGlobal(b.id)}
   }
   const rank=mountNative(C(template.rating),top,'rating');if(rank){rank.onclick=()=>navigate('top')}
   const quick=mountNative(C(template.quick),top,'quick'),tools=mountNative(C(template.tools),top,'tools');
   if(quick&&tools){

    for(const [i,b] of [...tools.children].entries())b.onclick=()=>i===4?panel('guide'):host.quick(i);
   }
   const zoom=mountNative(C(template.zoom),top,'zoom');if(zoom)zoom.onclick=()=>scene?.toggleZoom?.();
   const lift=mountNative(C(template.elevator),top,'lift');if(lift){const liftOpen=F(lift,'officeLift');if(liftOpen){
    const floors=F(lift,'officeFloors');floors.replaceChildren();
    for(const {id} of acc().rooms.buildingFloors){const b=button(floors,String(id).padStart(2,'0'),null);b.dataset.visit=id;b.setAttribute('aria-current',String(id===f))}
    const cur=F(lift,'liftCurrent');if(cur)cur.textContent=String(f).padStart(2,'0')}const up=F(lift,'buildingFloorUp'),down=F(lift,'buildingFloorDown'),num=F(lift,'buildingFloorNumber'),fc=F(lift,'buildingFloorCount'),fl=F(lift,'buildingFloorLabel');if(num)num.textContent=String(f).padStart(2,'0');if(fc)fc.textContent=f+' / 05';if(fl)fl.textContent=pair(ch.name);if(up){up.disabled=f>=(acc()?.rooms?.buildingFloors?.length||1);up.onclick=()=>visit(f+1)}if(down){down.disabled=f<=1;down.onclick=()=>visit(f-1)}}
   controls=host.tools.OfficeHUD.bindControls(tree,visit);
   F(h,'officeEmpireNext').onclick=()=>panel('operation');
   F(h,'hudFloor').onclick=()=>panel('development');
   if(tab==='build'){
    const store=mountNative(C(template.store),bottom,'store'),cats=C(template.cats),cards=C(template.cards);N.shown(store);store.dataset.category=category;store.append(cats,cards);cats.scrollLeft=catScroll;
    for(const c of cats.querySelectorAll('button')){const cat=c.dataset.category;if(locale==='en'&&englishCategories[cat])c.textContent=englishCategories[cat];c.disabled=false;c.onclick=()=>{category=cat;refresh()};c.classList.toggle('active',category===cat);c.style.setProperty('opacity','1','important');if(category===cat)c.scrollIntoView({block:'nearest',inline:'nearest'})}
    const list=(categories[category]||[]).filter(t=>q.objects?.[t]&&OfficeContacts.models[t]).sort((a,b)=>q.objects[a].price-q.objects[b].price);
    for(const type of list){const quote=q.objects[type],card=C(template.card);card.classList.remove('category-hidden','shop-item-locked');card.removeAttribute('hidden');card.dataset.modelType=type;card.dataset.type=type;card.dataset.category=category;card.removeAttribute('title');card.setAttribute('aria-label',label(type,f)+' · '+money(quote.price));N.shown(card,'flex');card.style.setProperty('opacity',quote.eligible?'1':'.5','important');card.disabled=!quote.eligible;card.onclick=()=>{if(card.disabled)return;tab='room';build=type;move=selected=null;target=scene.nearest(type);placeMode='build';rotate=0;refresh()};const text=card.querySelector('b'),desc=card.querySelector('small'),price=card.querySelector('strong'),visual=card.querySelector('canvas,.decor-emoji,img');if(text)text.textContent=label(type,f);if(desc){
      const role=PrivateWork.types.includes(type)?(locale==='en'?englishRoles[type]:PrivateWork.description(type,locale)):'';
      const categoryName=cats.querySelector('.shop-category.active')?.textContent.trim();
      desc.textContent=[quote.baseRate?l.base+' +'+money(quote.baseRate)+'/s':'',role||(!quote.baseRate?categoryName:'')].filter(Boolean).join(' · ');
     }if(price)price.textContent=money(quote.price);
     const count=items().filter(o=>o.type===type).length;
     if(count)card.append(element('span','×'+count,'shop-owned-badge'));
     const progress=element('span',points()+' '+quote.points+' '+sign(),'shop-roi-chip');
     card.append(progress);
     const status=element('span','','shop-prestige-chip');
     status.append(element('span',l.prestige),element('span','+'+quote.prestige+' ★','prestige-number'));card.append(status);
     const img=document.createElement('img');img.className='sprite-preview';img.alt='';img.width=img.height=56;if(visual)visual.replaceWith(img);else card.prepend(img);cards.append(card)}
    cats.querySelector('.shop-category.active')?.scrollIntoView({block:'nearest',inline:'nearest'});
    cards.scrollLeft=previousScroll;observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting&&scene){const card=entry.target,img=card.querySelector('img');try{img.src=scene.thumbnail(card.dataset.modelType,path,f)}catch(e){console.warn('Empire preview',e)}observer?.unobserve(card)}},{root:cards,rootMargin:'60px'});for(const card of cards.children)observer.observe(card);
   }
   if(placeMode){const bar=mountNative(C(template.install),bottom,'preview');N.shown(bar,'flex');const info=F(bar,'buildPreviewInfo'),accept=F(bar,'previewAccept'),rot=F(bar,'previewRotate'),cancel=F(bar,'previewCancel')||bar.querySelector('button:last-child');const item=items().find(i=>i.id===(move||selected)),type=build||item?.type,quote=q.objects?.[type];info.textContent=placeMode==='sell'?(item?label(type,f)+' · '+money(Math.floor((item.privatePaidCost||0)*.55))+' · '+['Нажмите ещё раз','Натисніть ще раз','Tap again'][li]:['Выберите объект','Виберіть об’єкт','Select an item'][li]):type?label(type,f)+' · '+(placeMode==='move'?(locale==='en'?'Free':locale==='uk'?'Безкоштовно':'Бесплатно'):money(quote?.price))+' · '+(target?target.x+', '+target.y:l.tile):l.tile;if(rot){if(placeMode==='sell')rot.style.setProperty('display','none','important');rot.onclick=()=>{rotate=(rotate+1)%4;refresh()}}if(cancel)cancel.onclick=showControls;
    if(accept){if(placeMode==='sell')accept.textContent=l.sell;accept.disabled=placeMode==='sell'?!selected:!target||!(build||move);accept.onclick=async()=>{if(accept.disabled)return;if(placeMode==='sell'){await confirmSell(selected);return}const kind=move?'move':'build',args=kind==='move'?{id:move,x:target.x,y:target.y,rot:rotate}:{type:build,x:target.x,y:target.y,rot:rotate};if(await cmd(kind,{...sessionArgs(),...args})){showControls()}}}

   }
   for(const node of tree.querySelectorAll('button span,.hud-synergy-line span,button b,button small')){
    for(const n of node.childNodes)if(n.nodeType===3&&/[А-Яа-я]/.test(n.data))n.data=host.translate(n.data);
   }
   if(error)bottom.append(element('span',error,'error'));const visual=[path,JSON.stringify(acc()?.rooms),f].join('|');if(scene&&visual!==signature){signature=visual;scene.room(path,f,acc())}scene?.grid(!!placeMode&&placeMode!=='sell',placeMode);const valid=scene?.preview(target?.x,target?.y,build||items().find(i=>i.id===move)?.type,rotate,move);if(placeMode&&placeMode!=='sell')F(tree,'previewAccept').disabled=!valid;scene?.highlightSell(placeMode==='sell'?selected:null);scene?.layout();updateHud()
  }
  function workplace(item){
   const {officeOpenStaffSheet,escapeHtml:esc}=host.tools;
   const card=mountNative(document.getElementById('upgradeCard').cloneNode(false),top,'detail');
   const offer=a().catalog.upgrades[item.id],quote=a().catalog.objects[item.type];
   const header='<div class="upgrade-top"><div class="upgrade-title-wrap"><img width="40" height="40" src="'+scene.thumbnail(item.type,path,fnow())+'"><div><b id="officeStaffSheetTitle">'+esc(label(item.type,fnow()))+'</b><small>'+esc(host.translate("Уровень"))+' '+item.level+'</small></div></div><button id="closeUpgrade" type="button">✕</button></div>';
   const info='<div class="upgrade-synergy-box"><span>'+esc(l.base)+' +'+money(quote.baseRate)+'/s</span><span>'+esc(l.prestige)+' +'+quote.prestige+'</span></div>';
   const actions='<div class="upgrade-actions">'+(offer?'<button id="upgradeObject" class="primary">'+esc(l.upgrade)+' · '+money(offer.price)+'</button>':'')+'<button id="sellObject" class="danger">'+esc(l.sell)+' · '+money(Math.floor(item.privatePaidCost*.55))+'</button></div>';
   officeOpenStaffSheet(card,'workplace',header,info+actions,'<button id="moveObject" class="office-sheet-link">'+esc(l.move)+'</button>',id=>F(card,id));
   bind(card,'moveObject',setMove);bind(card,'sellObject',setSell);
   bind(card,'closeUpgrade',showControls);
   if(offer){const up=F(card,'upgradeObject');up.disabled=!offer.eligible;up.onclick=()=>cmd('upgrade',{...sessionArgs(),id:item.id})}
  }
  function pick(p){
   if(mode!=='room'||pending)return;
   if(placeMode==='sell'){
    const id=items().find(o=>o.id===p.id)?.id??null;
    if(id!==null&&selected===id){void confirmSell(id);return}
    selected=id;refresh();
   }
   else if(placeMode==='move'&&!move){
    move=selected=p.id||null;target=items().find(i=>i.id===move);rotate=target?.rot||0;refresh()
   }else if(build||move){
    if(p.x<0||p.y<0||p.x>=7||p.y>=7||target?.x===p.x&&target?.y===p.y)return;
    target=p;refresh()
   }else{
    selected=p.id||null;tab='room';refresh();
    const item=items().find(i=>i.id===selected);if(item)workplace(item)
   }
  }
  function close(){if(closed)return;closed=true;dismissPage();
   for(const node of overlays.keys()){node.classList.remove('show');restore(node)}
   controls?.dispose();closeAux();clearInterval(timer);clearInterval(walletTimer);document.removeEventListener("visibilitychange",pauseOperationClock);observer?.disconnect();scene?.close();d.close();d.remove();host.onClose()};left.onclick=()=>{if(mode==='city'&&!pending){if(path===0)close();else{path=0;refresh()}}};right.onclick=()=>{if(mode==='city'&&!pending&&path===0){path=1;refresh()}};d.addEventListener('cancel',e=>{e.preventDefault();back()});let timer=setInterval(()=>{if(!document.hidden&&!pending&&!heartBusy&&mode==='room'&&session()?.id){heartBusy=true;void bridge.command({kind:'heartbeat',...sessionArgs()}).then(r=>{if(!closed&&r?.ok)updateHud()}).finally(()=>heartBusy=false)}},15000);
  const walletTimer=setInterval(()=>{if(!closed&&!document.hidden){updateWallet();if(auxiliary?.open&&auxiliary.dataset.surface==='operation')PrivateTaskUI.update(auxiliary,operationData())}},1000);
  try{scene=OfficeEmpireScene.make($('canvas'),host.createCharacter,pick,host.dispose,host.tools,tree);refresh();if(mode==='room'&&!items().length){const id=host.accountId?.();let seen=false;try{const key='office-empire-guide-'+id+'-'+path;if(id){seen=localStorage.getItem(key)==='1';if(!seen)localStorage.setItem(key,'1')}}catch{}if(!seen)panel('guide')}}catch(e){close();throw e}return {close,refresh,exit,navigate,mountOverlay,staff,focusStaff,isOpen:()=>!closed};
 }
 function cityRequirements(locale,path,g,cash){const idx=locale==='ru'?0:locale==='uk'?1:2,rows=[],r=(l,v,n)=>rows.push({met:typeof v==='boolean'?v:v>=n,text:l[idx]+' '+(typeof v==='boolean'?(v?'1/1':'0/1'):v+'/'+n)});r(['Баланс','Баланс','Balance'],cash>=g.cost,1);if(path===0){r(['Пентхаус · 5 этаж','Пентхаус · 5 поверх','Penthouse · floor 5'],g.floor5,1);r(['Типы мест на 5 этаже','Типи місць на 5 поверсі','Floor 5 station types'],g.types,g.requiredTypes??PrivateEconomyV24.ciaGate.types);r(['Престиж','Престиж','Prestige'],g.prestige,g.requiredPrestige??PrivateEconomyV24.ciaGate.prestige)}else{r(['ЦРУ куплено','ЦРУ придбано','CIA owned'],!!g.ciaOwned,1);r(['Этажи ЦРУ','Поверхи ЦРУ','CIA floors'],g.builtFloors??(g.floor5?5:0),5);r(['Типы мест · этаж 5','Типи місць · поверх 5','Floor 5 station types'],g.types,10);r(['Доверие всего','Довіра всього','Total Trust'],g.earned,850);r(['Доверие работой','Довіра роботою','Work Trust'],g.workEarned,650);r(['Операции','Операції','Operations'],g.operations,5);r(['Операция · этаж 5','Операція · поверх 5','Floor 5 operation'],!!g.finalOperation,1);r(['Активно · этаж 5 (мин)','Активно · поверх 5 (хв)','Floor 5 active (min)'],g.finalMinutes,45)}return rows}
 return {open,cityRequirements,cityText(locale,path){const l=words[locale]||words.en;return {title:path===0?l.cia:l.hacker,enter:l.enter,unlock:l.unlock,requirements:path===0?({uk:'Пентхаус · 5 поверх · престиж 2500',ru:'Пентхаус · 5 этаж · престиж 2500',en:'Penthouse · floor 5 · prestige 2500'}[locale]):({uk:'Завершіть розвиток ЦРУ',ru:'Завершите развитие ЦРУ',en:'Complete CIA development'}[locale])}}};
})();
