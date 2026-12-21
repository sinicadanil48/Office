"use strict";
const T=THREE,canvas=document.querySelector("#game");
const threeRenderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"low-power"});
threeRenderer.setPixelRatio(Math.min(devicePixelRatio,2));
threeRenderer.toneMapping=T.ACESFilmicToneMapping;
const threeScene=new T.Scene(),cityLight=OfficeCityLight.create(T,threeScene,threeRenderer,true);
const cityCamera=new T.PerspectiveCamera(50,1,.1,190);
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const cityReducedMotion=()=>reduced.matches;
// Synthetic full stack, deliberately no host state, host bridge or save adapter.
const state={towerSkinId:"standard"},buildingFloors=Array.from({length:6},(_,id)=>({id,gridSize:8,built:true})),
 activeFloorId=1,gridSize=8,floorLayouts={},cityEvening=false,officeMobileGPU=true,upperFloorPreviewOn=false,
 towerArchitectureFloorTextureCache=new Map(),CORPORATE_TOWER_STYLE=corporateTowerStyleFor("standard"),
 boardActive=()=>false,officeInvestigationVisible=()=>true;
let towerOverviewShadowReady,towerOverviewGroup,towerOverviewFloorHits,towerOverviewWorkers,towerOverviewPulseMaterials;
const legacy=window.OfficeInvestigationModels;
window.OfficeInvestigationModels={...legacy,createSite:InvestigationTower.createSite};
const city=towerBuildOverview(false,"tower",true);
const site=city.userData.cityInvestigationSite;
threeScene.fog.near=38;threeScene.fog.far=91;
const header=document.querySelector("header"),footer=document.querySelector("footer"),
 sheet=document.querySelector("dialog"),notice=document.querySelector("output");
const P=BranchPlan,room=BranchRoom.create(T,OfficeLight);
OfficeLight.backdrop(document.querySelector("#sky"),0,false);
let storage,session;
try{storage=localStorage;}catch{}
try{session=P.open(storage,OfficeInvestigation);}catch{
 sheet.textContent="Сохранение макета недоступно. Исходные данные сохранены. Откройте копию в отдельном профиле браузера.";
 sheet.showModal();
 throw Error("Preview unavailable");
}
const C=P.caseEngine,data=session.data,ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.166);
const money=n=>n.toLocaleString("ru-RU");
let inside=false,orbit,focus="investigation",draft=null,mode="",frame=0,last=0,elapsed=0,
 toastTimer,caseTimer,pageActive=true,dirty=true;
const floorLevel=()=>data.floor.level;
const floorTitle=n=>["","Оперативный отдел","Лаборатория","Центр экспертизы"][n];
const roles={analyst:"Аналитик",search:"Розыск",lead:"Руководитель",forensics:"Цифровой эксперт",auditor:"Аудитор улик",mapper:"Картограф",materials:"Эксперт по материалам",restore:"Реставратор документов"};
const finished=id=>data.cases.completed.some(r=>r.id===id);
const payroll=()=>data.floors.reduce((sum,f)=>sum+P.income(f.layout),0);
const buildBudget=()=>data.floor.budget;
let payClock=performance.now(),accrualFailed=false,buildCategory="jobs";
const rubleIcon='<i class="wallet-icon cash" aria-hidden="true">₽</i>';
const pointIcon='<i class="wallet-icon points" aria-hidden="true">◆</i>';
function refreshBudget(){
 document.querySelectorAll("[data-branch-budget]").forEach(el=>{el.textContent=money(buildBudget())+" ₽";});
 if(sheet.open&&sheet.dataset.kind==="shop")for(const el of sheet.querySelectorAll("[data-price]"))el.disabled=Number(el.dataset.price)>buildBudget();
}
function pay(){
 const now=performance.now(),seconds=(now-payClock)/1000;payClock=now;
 if(accrualFailed||!pageActive||document.hidden||seconds<=0||seconds>2||!payroll())return;
 try{session.accrue(seconds);refreshBudget();}
 catch{accrualFailed=true;toast("Сохранение изменилось. Обновите страницу.");}
}
setInterval(pay,500);
function toast(text){
 clearTimeout(toastTimer);notice.textContent=text;notice.hidden=false;
 toastTimer=setTimeout(()=>notice.hidden=true,2300);
}
function save(floor,ledger){
 try{session.save(floor,ledger);return true;}
 catch{closeSheet();toast("Не удалось сохранить. Обновите страницу, чтобы сверить данные.");return false;}
}
function stop(){
 cancelAnimationFrame(frame);frame=0;last=0;
 clearTimeout(caseTimer);
}
function active(){return pageActive&&!document.hidden&&!sheet.open&&!threeRenderer.getContext().isContextLost();}
function draw(now){
 frame=0;
 if(!active())return;
 const animate=!reduced.matches&&(!inside||room.workers.length>0&&!draft);
 if(!dirty&&last&&now-last<1000/30-.5){frame=requestAnimationFrame(draw);return;}
 const dt=last?Math.min((now-last)*.001,.1):0;
 last=now;dirty=false;
 if(inside){
  for(const worker of room.workers)worker.step(animate?dt:0,reduced.matches);
  threeRenderer.render(room.scene,room.camera);
 }else{
  elapsed+=dt;orbit.update(innerWidth,innerHeight,now);
  city.userData.animate(elapsed);
  city.userData.prepareCityRender(cityCamera,orbit.version(),now);
  threeRenderer.render(threeScene,cityCamera);
 }
 if(animate)frame=requestAnimationFrame(draw);
}
function invalidate(){
 dirty=true;
 if(active()&&!frame)frame=requestAnimationFrame(draw);
}
function resize(){
 threeRenderer.setSize(innerWidth,innerHeight,false);
 room.fit(innerWidth,innerHeight,header.getBoundingClientRect().bottom+6,innerHeight-footer.getBoundingClientRect().top+8);
 invalidate();
}
function visibility(){
 payClock=performance.now();
 stop();
 if(pageActive&&!document.hidden){
  if(sheet.open&&sheet.dataset.kind==="cases")casesPanel();
  else invalidate();
 }
}
addEventListener("resize",resize);
document.addEventListener("visibilitychange",visibility);
addEventListener("pagehide",()=>{pageActive=false;visibility();});
addEventListener("pageshow",()=>{pageActive=true;visibility();});
canvas.addEventListener("webglcontextlost",stop);
canvas.addEventListener("webglcontextrestored",resize);
reduced.addEventListener("change",visibility);
function button(label,action,style="",disabled=false){
 return '<button data-action="'+action+'" class="'+style+'" '+(disabled?"disabled":"")+'>'+label+'</button>';
}
function hud(){
 const title=inside?floorLevel()+" этаж · "+floorTitle(floorLevel()):focus==="home"?"Пентхаус":focus==="entry"?"Главный вход":"Управление ФСБ";
 header.innerHTML='<div class="badge">✦</div><div><small>'+(storage?"Локальный макет":"Без сохранения")+'</small><h1>'+title+'</h1></div>'+
  (inside?button("‹ Город","city"):focus==="home"?button("К ФСБ","bureau"):button("Пентхаус","home"));
 if(!inside){
  footer.innerHTML='<p>'+(focus==="home"?"Главная башня · 5 этажей":"Нажмите на двери, чтобы войти в офис")+'</p><div class="actions">'+
   (focus==="home"?button("К управлению ФСБ","bureau","primary"):
   button(focus==="entry"?"Вся башня":"Ко входу",focus==="entry"?"bureau":"entry")+button("1 этаж →","floor:1","primary")+(data.floorUnlocked>=2?button("2 этаж →","floor:2"):"")+(data.floorUnlocked>=3?button("3 этаж →","floor:3"):""))+'</div>';
 }else if(draft){
  const valid=P.change(data.floor,draft);
  footer.innerHTML='<p><strong>'+P.catalog[draft.type].title+'</strong> · '+(valid?"Выберите клетку":"Нет места или прохода")+'</p><div class="actions">'+
   button("Отмена","cancel")+button("↻ Поворот","rotate")+button(draft.id?"Перенести":"Поставить","confirm","primary",!valid)+'</div>';
  room.mark(draft,!!valid);
 }else{
  footer.innerHTML=mode?'<p>Нажмите на объект, чтобы '+(mode==="sell"?"продать":"перенести")+' его</p><div class="actions">'+button("Отмена","cancel")+'</div>':
   '<div class="branch-wallet"><div class="wallet-card">'+rubleIcon+'<div><span>На стройку</span><strong data-branch-budget>'+money(buildBudget())+' ₽</strong><small>+'+money(payroll())+' ₽/с</small></div></div>'+
   '<button class="wallet-card wallet-cases" data-action="cases" aria-label="Дела и очки">'+pointIcon+
   '<div><span>Очки дел</span><strong>'+money(data.cases.balance)+' ◆</strong><small>Открыть дела ›</small></div></button></div>'+
   '<div class="branch-payroll"><span>Доход этажа <b>+'+money(P.income(data.floor.layout))+' ₽/с</b></span>'+button("Что за валюты?","wallet","wallet-help")+'</div>'+
   '<div class="actions branch-floors">'+button("1 · Отдел","floor:1",floorLevel()===1?"current-floor":"",floorLevel()===1)+
   (data.floorUnlocked>=2?button("2 · Лаборатория","floor:2",floorLevel()===2?"current-floor":"",floorLevel()===2):button("2 · Открыть","unlock"))+
   (data.floorUnlocked>=3?button("3 · Экспертиза","floor:3",floorLevel()===3?"current-floor":"",floorLevel()===3):button("3 · Закрыт","expert","locked-floor"))+'</div>'+
   '<div class="actions">'+button("Перенести","move")+button("Строить","shop","primary")+button("Продать","sell")+'</div>';
 }
 resize();
}
function selectCity(view){
 focus=view;
 orbit.select(view==="home"?view:"property:"+view);
 hud();
}
function changeScene(enter,level=1){
 if(enter){try{if(!session.selectFloor(level))return;}catch{return toast("Не удалось открыть этаж.");}}
 closeSheet();stop();notice.hidden=true;
 inside=enter;mode="";draft=null;
 threeRenderer.toneMappingExposure=inside?1.12:1.03;
 if(inside){
  orbit?.dispose();orbit=null;
  room.mark(null);room.rebuild(data.floor.layout,null,floorLevel());
  hud();
 }else{
  const entry={id:"entry",framing:{...site.framing,z:site.framing.z+3.19,height:6.6,yaw:.17,pitch:.46,span:13.7}};
  orbit=OfficeCityCamera.create(canvas,cityCamera,city.userData.site,5,{
   propertySites:[site,entry],pick:pickCity,onPreset:()=>{},onChange:invalidate,
   reduced:()=>true // instantaneous navigation; the city's traffic still animates
  });
  selectCity("investigation");
 }
}
function cast(event,camera){
 ray.setFromCamera({x:event.clientX/innerWidth*2-1,y:1-event.clientY/innerHeight*2},camera);
}
function pickCity(e){
 cast(e,cityCamera);
 const hit=ray.intersectObjects(site.pickMeshes,false)[0];
 if(hit){
  if(site.isFirstFloor(hit))changeScene(true);
  else selectCity("entry");
 }
}
function snap(o,x,z){
 const b=P.bounds(o);
 o.x=Math.max(0,Math.min(5-b.w,Math.round(x+5-b.w)/2));
 o.y=Math.max(0,Math.min(4-b.h,Math.round(z+4-b.h)/2));
}
function edit(o){
 mode="";draft={...o,action:o.id?"move":"buy"};
 if(!o.id){
  const choices=[];
  for(let i=0;i<10;i++)for(let j=0;j<8;j++){
   const candidate={...draft,x:i/2,y:j/2};
   if(P.change(data.floor,candidate))choices.push({candidate,d:(i-4)**2+(j-3)**2});
  }
  Object.assign(draft,choices.sort((a,b)=>a.d-b.d)[0]?.candidate);
 }
 closeSheet();hud();
}
function finish(){
 mode="";draft=null;room.mark(null);closeSheet();hud();
}
function commit(event){
 const next=P.change(data.floor,event);
 if(next&&save(next)){
  room.rebuild(next.layout,event.action==="buy"?next.serial:null,floorLevel());
  finish();
 }else if(!next)toast("Выберите свободное место с проходом");
}
function pickRoom(e){
 if(!inside||sheet.open)return;
 cast(e,room.camera);
 const point=ray.ray.intersectPlane(plane,new T.Vector3());
 if(point)room.items.worldToLocal(point);
 if(draft){
  if(point&&Math.abs(point.x)<=5.15&&Math.abs(point.z)<=4.15){
   const x=draft.x,y=draft.y;
   snap(draft,point.x,point.z);
   if(x!==draft.x||y!==draft.y)hud();
  }
  return;
 }
 room.items.updateMatrixWorld(true);
 const hit=ray.intersectObjects(room.items.children,true).find(h=>h.object.parent.userData.item||h.object.userData.item);
 const o=hit?.object.userData.item||hit?.object.parent.userData.item||data.floor.layout.find(item=>{
  if(!point)return false;
  const b=P.bounds(item),x=(point.x+5)/2,y=(point.z+4)/2;
  return x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h;
 });
 if(!o){if(!mode)shop();else toast("Выберите предмет на этаже");return;}
 if(mode==="move")edit(o);
 else{
  const value=P.cost(data.floor.layout,o.type,true);
  panel("object",P.catalog[o.type].title,'<p>Возврат в бюджет филиала — '+money(value)+' ₽</p><div class="actions">'+
   (mode==="sell"?button("Отмена","cancel"):button("Перенести","edit:"+o.id))+button("Продать","remove:"+o.id,"danger")+'</div>');
 }
}
canvas.addEventListener("pointerup",pickRoom);
canvas.addEventListener("pointermove",e=>{if(inside&&draft&&e.buttons===1)pickRoom(e);});
function panel(kind,title,content){
 stop();sheet.dataset.kind=kind;
 sheet.innerHTML='<div class="row"><h2>'+title+'</h2><button aria-label="Закрыть" data-action="close">×</button></div>'+content;
 if(!sheet.open)sheet.showModal();
}
function closeSheet(){
 clearTimeout(caseTimer);sheet.close();delete sheet.dataset.kind;invalidate();
}
sheet.addEventListener("close",()=>{clearTimeout(caseTimer);if(!sheet.open)delete sheet.dataset.kind;invalidate();});
sheet.addEventListener("pointerdown",e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)closeSheet();});
const buildIcons={
 jobs:'<svg viewBox="0 0 42 32"><rect x="10" y="3" width="23" height="14" rx="3"/><path d="M22 17v4M3 22h36M7 23v6m28-6v6"/></svg>',
 utility:'<svg viewBox="0 0 42 32"><rect x="10" y="3" width="22" height="26" rx="3"/><path d="M13 11h16m-16 7h16m-14-12h2m-2 17h2"/></svg>',
 comfort:'<svg viewBox="0 0 42 32"><path d="M10 19V9c0-2 2-4 4-4h14c2 0 4 2 4 4v10M6 22v-6a3 3 0 0 1 6 0v3h18v-3a3 3 0 0 1 6 0v6H6zm2 0v5m26-5v5"/></svg>'
};
function shop(category=buildCategory){
 const {layout,budget,level}=data.floor;
 const categories={jobs:"Команда",utility:"Техника",comfort:"Уют"};
 const kind=(type,item)=>item.role?"jobs":type==="server"?"utility":"comfort";
 const entries=Object.entries(P.catalog).filter(([,item])=>!item.floor||item.floor===level);
 if(!categories[category])category="jobs";
 buildCategory=category;
 const existing=entries.filter(([type,item])=>kind(type,item)===category);
 const tabs=Object.entries(categories).map(([id,label])=>'<button data-action="category:'+id+'" aria-pressed="'+(id===category)+'">'+label+'</button>').join("");
 const cards=existing.map(([type,item],i)=>{
  const price=P.cost(layout,type),b=P.bounds({type});
  return '<button class="build-card" data-action="buy:'+type+'" data-price="'+price+'" '+(price>budget?"disabled":"")+'>'+
   '<span class="build-thumb tone-'+i+'">'+buildIcons[category]+'<small>'+b.w*2+'×'+b.h*2+'</small></span>'+
   '<strong>'+item.title+'</strong><span class="build-price">'+money(price)+' ₽</span>'+
   (item.income?'<em>+'+money(item.income)+' ₽/с</em>':'')+'</button>';
 }).join("");
 panel("shop",'Строить <small>ЭТАЖ '+level+'</small>','<div class="build-tabs" aria-label="Категории строительства">'+tabs+'</div>'+
 '<div class="build-rail" aria-label="Объекты строительства">'+cards+'</div><div class="build-hint">'+rubleIcon+
 '<strong data-branch-budget>'+money(budget)+' ₽</strong><span>'+(category==="jobs"?"Стол сразу добавляет сотрудника":"Платите из строительного бюджета")+'</span></div>');
}
function walletPanel(){
 panel("wallet","Бюджет и очки",'<p>'+rubleIcon+' <strong>'+money(buildBudget())+' ₽ · бюджет</strong><br>Сотрудники зарабатывают +'+money(payroll())+' ₽/с, пока игра открыта. На эти деньги покупаются столы и предметы. Бюджет общий для всех этажей.</p>'+
 '<p>'+pointIcon+' <strong>'+money(data.cases.balance)+' ◆ · очки дел</strong><br>За закрытые дела. Открывают этажи и терминал с новыми заданиями. В бюджет не переводятся.</p>'+button("К делам","cases","primary"));
}
function unlockPanel(){
 panel("unlock","Этаж 2 · Лаборатория",'<p>Новый этаж, четыре специалиста и отдельные дела. Для доступа накопите <strong>'+P.FLOOR_COST+' ◆</strong>. Сейчас '+money(data.cases.balance)+' ◆. Бюджет строительства общий.</p>'+
 button("Открыть за "+P.FLOOR_COST+" ◆","unlock-confirm","primary",data.cases.balance<P.FLOOR_COST)+button("К делам","cases"));
}
function expertPanel(){
 const done=finished("waypoint");
 panel("unlock","Этаж 3 · Центр экспертизы",
  '<p>Здесь появятся эксперт по материалам и реставратор. В новых делах участвуют сотрудники всех трёх этажей.</p>'+
  '<ul class="unlock-list"><li>'+ (done?"✓":"○")+' Закрыть «Маршрут без отметки» в лаборатории</li><li>'+
  (data.cases.balance>=P.EXPERT_COST?"✓":"○")+' Накопить '+P.EXPERT_COST+' ◆ (сейчас '+money(data.cases.balance)+' ◆)</li></ul>'+
  '<div class="actions">'+button("Открыть за "+P.EXPERT_COST+" ◆","expert-confirm","primary",!done||data.cases.balance<P.EXPERT_COST)+
  button(data.floorUnlocked<2?"К делам":"В лабораторию",data.floorUnlocked<2?"cases":"floor:2")+'</div>');
}
function journal(){
 const items=[...data.cases.completed].reverse().map(r=>{
  const file=C.CASES.find(f=>f.id===r.id);
  return '<li><div><strong>'+file.title+'</strong><small>Этаж '+file.level+' · качество '+r.quality+'/'+file.stages.length*2+'</small></div><b>+'+money(r.reward)+' ◆</b></li>';
 }).join("");
 panel("journal","Журнал дел",'<p>Закрыто дел: '+data.cases.completed.length+' из '+C.CASES.length+
  '. Здесь показаны все начисления, даже если очки уже потрачены.</p>'+
  (items?'<ul class="case-journal">'+items+'</ul>':'<p>Пока нет закрытых дел.</p>')+button("Назад к делам","cases"));
}
function casesPanel(){
 const ledger=data.cases,level=floorLevel(),c=C.currentCase(ledger),file=c.definition||C.available(ledger,level);
 let body='<div class="case-summary"><strong>'+money(ledger.balance)+' ◆</strong>'+button("Журнал","journal","case-journal-button")+'</div>';
 if(c.definition&&c.definition.level!==level){
  body+='<p>Дело «'+file.title+'» в работе на этаже '+file.level+'.</p>'+button("К делу →","case-floor:"+file.level,"primary");
  panel("cases","Дела · этаж "+level,body);
  return;
 }
 if(!file)body+=level===2&&!ledger.upgrades.length&&finished("signal")?"<p>Следующее дело откроется после покупки терминала.</p>":"<p>Все доступные дела этого этажа закрыты.</p>";
 else{
  const total=file.stages.length,step=c.phase==="ready"?total:c.stageIndex+1;
  body+='<h2>'+file.title+'</h2><p>'+(c.definition?'Этап '+step+' из '+total+' · '+c.stageTitle:file.description)+'</p>';
  if(c.phase==="none"){
   const short=level>=2&&!P.income(data.floor.layout);
   if(short)body+='<p>Поставьте хотя бы один рабочий стол на этом этаже.</p>';
   body+=button("Начать дело","start:"+file.id,"primary",short);
  }
  if(c.phase==="running")body+='<p>'+c.activeTask.title+' · '+Math.ceil(c.remainingMs/1000)+' с</p>';
  if(c.phase==="choose"){
   body+='<div class="case-options">';
   for(const option of c.options){
    const short=!session.canAssign(option),n=option.floor||level;
    body+='<button '+(short?"disabled":"")+' data-action="assign:'+option.id+'"><strong>'+option.title+'</strong><small>'+
    (level>=2?roles[option.role]+' · этаж '+n+' · ':'')+option.durationMs/1000+' с · +'+option.quality+' к качеству'+
    (short?' · нужен сотрудник':'')+'</small></button>';
   }
   body+='</div>';
  }
  if(c.phase==="ready")body+=button("Получить "+c.payout.reward+" ◆","collect","primary");
 }
 if(data.floorUnlocked===1&&!ledger.active)body+=button("Этаж 2 · "+P.FLOOR_COST+" ◆","unlock");
 if(data.floorUnlocked>=2&&!ledger.upgrades.length&&!ledger.active)body+=button("Терминал · "+P.TERMINAL_COST+" ◆","upgrade","",ledger.balance<P.TERMINAL_COST);
 if(level===2&&finished("waypoint")&&data.floorUnlocked===2&&!ledger.active)body+=button("Этаж 3 · "+P.EXPERT_COST+" ◆","expert","primary");
 panel("cases","Дела · этаж "+level,body);
 if(c.phase==="running")caseTimer=setTimeout(casesPanel,Math.min(1000,c.remainingMs));
}
document.addEventListener("click",event=>{
 const action=event.target.closest("button")?.dataset.action;
 if(!action)return;
 const [name,arg]=action.split(":");
 switch(name){
  case "floor":return changeScene(true,+arg||1);
  case "case-floor":changeScene(true,+arg);return casesPanel();
  case "unlock":return unlockPanel();
  case "journal":return journal();
  case "expert":return expertPanel();
  case "expert-confirm":{
   try{if(session.unlockExpert())changeScene(true,3);}
   catch{toast("Не удалось сохранить новый этаж.");}
   return;
  }
  case "unlock-confirm":{
   try{if(session.unlockFloor())changeScene(true,2);}
   catch{toast("Не удалось сохранить новый этаж.");}
   return;
  }
  case "city":return changeScene(false);
  case "entry":case "home":case "bureau":return selectCity(name==="bureau"?"investigation":name);
  case "close":return closeSheet();
  case "shop":return shop();
  case "category":return shop(arg);
  case "wallet":return walletPanel();
  case "buy":return edit({type:arg,x:2,y:1.5,rot:0});
  case "cancel":return finish();
  case "move":case "sell":mode=name;return hud();
  case "edit":return edit(data.floor.layout.find(o=>o.id===+arg));
  case "remove":return commit({action:"sell",id:+arg});
  case "confirm":return commit(draft);
  case "rotate":{
   const b=P.bounds(draft);draft.rot=(draft.rot+1)%4;
   snap(draft,b.x*2+b.w-5,b.y*2+b.h-4);return hud();
  }
  case "cases":return casesPanel();
  default:{
   if(!["start","assign","collect","upgrade"].includes(name))return;
   const c=C.currentCase(data.cases),level=floorLevel();
   if(c.definition&&c.definition.level!==level)return;
   if(level>=2&&name==="start"&&!P.income(data.floor.layout)||name==="assign"&&!session.canAssign(c.options?.find(o=>o.id===arg)))return;
   const result=({start:()=>C.startCase(data.cases,arg,Date.now(),floorLevel()),assign:()=>C.assignTask(data.cases,arg),
    collect:()=>C.collectCase(data.cases),upgrade:()=>C.purchaseUpgrade(data.cases,"terminal")})[name]?.();
   if(result?.ok&&save(data.floor,result.state)){hud();casesPanel();}
  }
 }
});
changeScene(false);
