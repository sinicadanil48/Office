"use strict";
const T=THREE,canvas=document.querySelector("#game");
let threeRenderer;
try{threeRenderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"low-power"});}catch{}
const graphical=!!threeRenderer;
if(graphical){
 threeRenderer.setPixelRatio(Math.min(devicePixelRatio,2));
 threeRenderer.toneMapping=T.ACESFilmicToneMapping;
}
const flat=document.querySelector("#flat");
const threeScene=new T.Scene(),cityLight=graphical?OfficeCityLight.create(T,threeScene,threeRenderer,true):null;
const cityCamera=new T.PerspectiveCamera(50,1,.1,190);
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let cityInstant=false;
const cityReducedMotion=()=>reduced.matches||cityInstant;
// Synthetic full stack, deliberately no host state, host bridge or save adapter.
const state={towerSkinId:"standard"},buildingFloors=Array.from({length:6},(_,id)=>({id,gridSize:8,built:true})),
 activeFloorId=1,gridSize=8,floorLayouts={},cityEvening=false,officeMobileGPU=true,upperFloorPreviewOn=false,
 towerArchitectureFloorTextureCache=new Map(),CORPORATE_TOWER_STYLE=corporateTowerStyleFor("standard"),
 boardActive=()=>false,officeInvestigationVisible=()=>true;
let towerOverviewShadowReady,towerOverviewGroup,towerOverviewFloorHits,towerOverviewWorkers,towerOverviewPulseMaterials;
const legacy=window.OfficeInvestigationModels;
window.OfficeInvestigationModels={...legacy,createSite:InvestigationTower.createSite};
const city=graphical?towerBuildOverview(false,"tower",true):null;
const site=city?.userData.cityInvestigationSite;
if(threeScene.fog){threeScene.fog.near=38;threeScene.fog.far=91;}
const header=document.querySelector("header"),footer=document.querySelector("footer"),
 sheet=document.querySelector("dialog"),notice=document.querySelector("output");
const P=BranchPlan,room=BranchRoom.create(T,OfficeLight);
OfficeLight.backdrop(document.querySelector("#sky"),0,false);
let storage,session;
const sessions=new Map();
const linkMode=new URL(location.href).searchParams.get("demo")==="1";
function loadMode(demo){
 // Reopen against storage to detect concurrent tabs; keep in-memory progress when storage is disabled.
 if(!storage&&sessions.has(demo))return sessions.get(demo);
 const next=P.open(storage,OfficeInvestigation,demo,{campaign:true,market:true});
 sessions.set(demo,next);return next;
}
try{storage=localStorage;}catch{}
try{session=loadMode(linkMode);}catch{
 sheet.textContent="Сохранение макета недоступно. Исходные данные сохранены. Откройте копию в отдельном профиле браузера.";
 sheet.showModal();
 throw Error("Preview unavailable");
}
let {caseEngine:C,data}=session;
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.166);
const doorGuide=document.querySelector("#door-guide"),viewTools=document.querySelector("#office-view-tools");
const navigation=BranchNavigation,gesture=navigation.pointerGesture(),cityClock=navigation.flightClock(),doorNDC=new T.Vector3();
let officePose=navigation.base(),mutedTapUntil=0,doorLayoutKey="";
const entranceArrow='<svg viewBox="0 0 42 46" aria-hidden="true"><path d="M15 5h12v19h10L21 42 5 24h10z"/></svg>';

const isDemo=()=>session.demo;
const viewport=BranchPerformance.viewport();
let perfRun=null,perfLast=null,perfTimer,perfNotice="";
const perfStop=document.querySelector("#perf-stop");
const money=n=>n.toLocaleString("ru-RU");
let inside=false,orbit,focus="investigation",draft=null,mode="",frame=0,last=0,elapsed=0,
 toastTimer,pageActive=true,dirty=true;
const floorLevel=()=>data.floor.level;
const floorTitle=n=>["","Полевой отдел","Лаборатория","Центр экспертизы","Центр координации","Дирекция"][n];
const roles={analyst:"Аналитик",search:"Оперативник",lead:"Руководитель",forensics:"Цифровой эксперт",auditor:"Аудитор улик",mapper:"Картограф",materials:"Эксперт по материалам",restore:"Реставратор документов",dispatch:"Координатор",logistician:"Логист операций",strategist:"Стратег",controller:"Куратор программ"};
const finished=id=>data.cases.completed.some(r=>r.id===id);
const floorIncome=f=>session.floorIncome(f);
const payroll=()=>session.totalIncome();
const buildBudget=()=>data.floor.budget;
let payClock=performance.now(),accrualFailed=false,buildCategory="jobs",hubView="story",teamLevel=1;
let buildTrail=null,layoutInspector=null,itemLocator=null;
let coachTrail=null;
const dollars=n=>"$"+money(n);
const cashIcon='<i class="wallet-icon cash" aria-hidden="true">$</i>';
const ciaBadge='<svg viewBox="0 0 42 42" aria-label="Эмблема ЦРУ" role="img"><circle cx="21" cy="21" r="18"/>'+
 '<path d="M21 5l3 11 8-6-5 8 10 3-10 3 5 8-8-5-3 10-3-10-8 5 5-8-10-3 10-3-5-8 8 6z"/><circle cx="21" cy="21" r="2.2"/></svg>';
const pointIcon='<i class="wallet-icon points" aria-hidden="true">◆</i>';
function refreshBudget(){
 document.querySelectorAll("[data-branch-budget]").forEach(el=>{el.textContent=isDemo()?"Бесплатно":dollars(buildBudget());});
 if(sheet.open&&sheet.dataset.kind==="shop"){
  const quote=sheet.querySelector("[data-build-forecast]");
  if(quote){
   const line=budgetLine(Number(quote.dataset.buildForecast));
   if(quote.textContent!==line)quote.textContent=line;
   quote.hidden=!line;
  }
  for(const el of sheet.querySelectorAll("[data-price]"))el.disabled=Number(el.dataset.price)>buildBudget();
 }
 if(sheet.open&&sheet.dataset.kind==="sale"&&!isDemo()){
  const cash=sheet.querySelector("[data-sale-refund]"),quote=cash&&session.saleQuote(floorLevel(),Number(cash.dataset.saleRefund));
  if(quote){const label=dollars(quote.budgetDelta);if(cash.textContent!==label)cash.textContent=label;}
 }
 if(sheet.open&&sheet.dataset.kind==="unlock"){
  const action=sheet.querySelector("[data-check-expansion]"),balance=sheet.querySelector("[data-expansion-budget]");
  if(action){const n=Number(action.dataset.checkExpansion);action.disabled=!(n===2?session.canUnlockLab():n===3?session.canUnlockExpert():session.expansionReadiness(n).allowed);}
  if(balance)balance.textContent=dollars(buildBudget());
 }
 if(sheet.open&&sheet.dataset.kind==="worker")for(const el of sheet.querySelectorAll("[data-promotion-price]"))el.disabled=Number(el.dataset.promotionPrice)>buildBudget();
}
function pay(){
 if(pageActive&&!document.hidden){
  refreshCourse();updateCaseSignal();refreshCaseCountdown();refreshParallelReturn();

 }
 const now=performance.now(),seconds=(now-payClock)/1000;payClock=now;
 if(isDemo()||accrualFailed||!pageActive||document.hidden||seconds<=0||seconds>2)return;
 try{if(session.accrue(seconds))refreshBudget();}
 catch{accrualFailed=true;toast("Сохранение изменилось. Обновите страницу.");}
}
setInterval(pay,500);
function toast(text){
 clearTimeout(toastTimer);notice.textContent=text;notice.hidden=false;
 toastTimer=setTimeout(()=>notice.hidden=true,2300);
}
function save(floor,ledger){
 try{return session.save(floor,ledger);}
 catch{closeSheet();toast("Не удалось сохранить. Обновите страницу, чтобы сверить данные.");return false;}
}
function stop(){
 cancelAnimationFrame(frame);frame=0;last=0;cityClock.pause();
}
function active(){return graphical&&pageActive&&!document.hidden&&!sheet.open&&!threeRenderer.getContext().isContextLost();}
const viewMoves=()=>!reduced.matches&&(!inside||room.workers.length>0&&!draft);
function draw(now){
 frame=0;
 if(!active())return;
 const animate=viewMoves();
 if(!dirty&&last&&now-last<1000/30-.5){frame=requestAnimationFrame(draw);return;}
 const dt=last?Math.min((now-last)*.001,.1):0;
 last=now;dirty=false;
 const watch=perfRun,begin=watch?performance.now():null;
 if(inside){
  for(const worker of room.workers)worker.step(animate?dt:0,reduced.matches);
  threeRenderer.render(room.scene,room.camera);
 }else{
  elapsed+=dt;orbit.update(innerWidth,innerHeight,cityClock.tick(now));
  city.userData.animate(elapsed);
  city.userData.prepareCityRender(cityCamera,orbit.version(),now);
  positionDoorGuide();
  threeRenderer.render(threeScene,cityCamera);
 }
 if(watch)watch.record(now,performance.now()-begin,threeRenderer.info.render);
 if(animate)frame=requestAnimationFrame(draw);
}
function invalidate(){
 dirty=true;
 if(active()&&!frame)frame=requestAnimationFrame(draw);
}
function positionDoorGuide(){
 if(!graphical||inside||focus==="home"||sheet.open||!orbit){doorGuide.hidden=true;return;}
 const key=orbit.version()+":"+innerWidth+":"+innerHeight;
 if(doorLayoutKey===key)return;
 doorLayoutKey=key;
 site.doorPoint(doorNDC).project(cityCamera);
 const x=(doorNDC.x+1)*innerWidth/2,y=(1-doorNDC.y)*innerHeight/2;
 const top=header.getBoundingClientRect().bottom+45,bottom=footer.getBoundingClientRect().top-2;
 const visible=site.isDoorFacing(cityCamera.position)&&doorNDC.z>=-1&&doorNDC.z<=1&&x>=21&&x<=innerWidth-21&&y>=top&&y<=bottom;
 doorGuide.hidden=!visible;
 if(visible){doorGuide.style.left=x+"px";doorGuide.style.top=y+"px";}
}
function updateCameraControls(){
 viewTools.hidden=!inside||sheet.open||(officePose.zoom===1&&Math.abs(officePose.x)<1&&Math.abs(officePose.y)<1);
 if(!viewTools.hidden)viewTools.style.top=Math.round(header.getBoundingClientRect().bottom+5)+"px";
}
function applyOfficePose(){
 updateCameraControls();
 if(graphical){
  const w=innerWidth,h=innerHeight,insets=BranchPerformance.sceneInsets(w,h,header.getBoundingClientRect(),footer.getBoundingClientRect(),sideDock.matches);
  room.fit(w,h,insets.top,insets.bottom,insets.left,insets.right,officePose);
  invalidate();
 }else{
  flat.style.setProperty("--office-zoom",officePose.zoom);
  flat.style.setProperty("--office-x",officePose.x+"px");flat.style.setProperty("--office-y",officePose.y+"px");
 }
}
function offsetCamera(factor,dx,dy,center){
 const scene=graphical?canvas.getBoundingClientRect():flat.getBoundingClientRect();
 const left=scene.left,top=scene.top,w=scene.width,h=scene.height;
 const insets=graphical?BranchPerformance.sceneInsets(w,h,header.getBoundingClientRect(),footer.getBoundingClientRect(),sideDock.matches):null;
 const cx=left+(w+(insets?insets.left-insets.right:0))/2,cy=top+(h+(insets?insets.top-insets.bottom:0))/2;
 officePose=navigation.view(officePose,factor,dx,dy,w,h,center?center.x-cx:0,center?center.y-cy:0);
 applyOfficePose();
}
const sideDock=matchMedia("(orientation: landscape) and (max-height: 480px) and (min-width: 470px)");
function resize(){
 doorLayoutKey="";
 const w=innerWidth,h=innerHeight,insets=BranchPerformance.sceneInsets(w,h,header.getBoundingClientRect(),footer.getBoundingClientRect(),sideDock.matches);
 if(perfRun&&(perfRun.view.css[0]!==w||perfRun.view.css[1]!==h))cancelPerformance("размер окна изменился");
 if(!graphical){
  const style=flat.style;
  for(const [side,n] of Object.entries(insets))style.setProperty("--scene-"+side,n+"px");
  applyOfficePose();return;
 }
 viewport.resize(w,h,(width,height)=>threeRenderer.setSize(width,height,false));
 applyOfficePose();
}
function visibility(){
 payClock=performance.now();
 stop();
 if((!pageActive||document.hidden)&&perfRun)cancelPerformance("вкладка была в фоне");
 if(pageActive&&!document.hidden){
  updateCaseSignal();
  refreshCaseCountdown();
  invalidate();
 }
}
addEventListener("resize",resize);
sideDock.addEventListener("change",resize);
document.addEventListener("visibilitychange",visibility);
addEventListener("pagehide",()=>{pageActive=false;visibility();});
addEventListener("pageshow",()=>{pageActive=true;visibility();});
canvas.addEventListener("webglcontextlost",()=>{cancelPerformance("WebGL прервался");stop();});
canvas.addEventListener("webglcontextrestored",resize);
reduced.addEventListener("change",()=>{cancelPerformance("изменились настройки движения");visibility();});
function button(label,action,style="",disabled=false){
 return '<button data-action="'+action+'" class="'+style+'" '+(disabled?"disabled":"")+'>'+label+'</button>';
}
let flatCaseStamp=null;
function updateCaseSignal(){
 if(!inside||!pageActive||document.hidden)return;
 const info=session.officeCase(),level=floorLevel(),active=info?.phase==="running"?info.worker:null;
 const localActive=active?.floor===level?active.id:null;
 const wallet=footer.querySelector(".wallet-cases");
 if(wallet){
  const {guideTitle,guideDetail,guideTarget,guideLabel}=wallet.dataset;
  const guide=!!guideTarget;
  const [title,detail]=info?info.phase==="running"?
   ["Этап "+info.stage+"/"+info.total+" · "+info.seconds+" с",
    active?.item?P.nameFor(active.item)+" · "+active.floor+" эт.":"Дежурный сотрудник"]:
   [info.phase==="ready"?"Награда готова":"Этап "+info.stage+"/"+info.total,
    info.phase==="ready"?info.file.title:"Назначить сотрудника ›"]:
   guide?[guideTitle,guideDetail]:["Очки дел","Открыть дела ›"];
  const head=wallet.querySelector("[data-case-title]"),sub=wallet.querySelector("[data-case-detail]");
  if(head.textContent!==title)head.textContent=title;
  if(sub.textContent!==detail){sub.textContent=detail;sub.title=detail;}
  const action=info?"case-floor:"+info.file.level:guide?guideTarget:"cases";
  if(wallet.dataset.action!==action)wallet.dataset.action=action;
  wallet.classList.toggle("case-beacon",!!info);
  const label=info?"Открыть дело: "+info.file.title:guide?guideLabel:"Дела и очки";
  if(wallet.getAttribute("aria-label")!==label)wallet.setAttribute("aria-label",label);
  for(const item of footer.querySelectorAll("[data-case-floor]")){
   const lit=Number(item.dataset.caseFloor)===active?.floor;
   item.classList.toggle("floor-active-case",lit);
   if(lit){if(!item.title)item.title="Сейчас здесь идёт этап дела";}
   else if(item.title)item.removeAttribute("title");
  }
 }
 if(graphical){
  const ids=new Set();
  for(const p of info?.participants.values()||[])if(p.floor===level)ids.add(p.id);
  if(room.displayAssignments(ids,localActive))invalidate();
 }else{
  const stamp=level+"~"+(localActive??"")+"~"+[...(info?.participants.keys()||[])].join("|");
  if(flatCaseStamp===stamp)return;
  flatCaseStamp=stamp;
  for(const cell of flat.querySelectorAll("[data-worker-id]")){
   const id=Number(cell.dataset.workerId),live=id===localActive,done=!live&&!!info?.participants.has(level+":"+id);
   cell.classList.toggle("flat-working",live);
   cell.classList.toggle("flat-assigned",done);
   const title=cell.dataset.workerLabel+(live?" · Ведёт этап":done?" · Участвовал в деле":"");
   if(cell.getAttribute("aria-label")!==title)cell.setAttribute("aria-label",title);
  }
 }
}
const dockGlyphs={
  move:'<path d="M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>',
  shop:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8m-4-4v8"/>',
  sell:'<path d="M4 5h8l8 8-7 7-8-8z"/><circle cx="8.5" cy="8.5" r="1"/>',
  layout:'<path d="M4 18h16M6 15l4-4 3 2 5-6m-4 0h4v4"/>',
  team:'<circle cx="9" cy="8" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2m1-14a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v1"/>',
  hub:'<path d="M3 9l9-5 9 5M5 10v8m5-8v8m4-8v8m5-8v8M3 20h18"/>',
  back:'<path d="M9 7l-5 5 5 5M4 12h15"/>',
  lock:'<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  lift:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 7v14M8 7l1-1 1 1m4-1 1 1 1-1"/>'
};
const dockIcon=id=>'<svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+dockGlyphs[id]+'</svg>';
const dockButton=(label,action,icon,cls="")=>button(dockIcon(icon)+'<span>'+label+'</span>',action,"dock-button "+cls);
function officeCommands(){
 return '<nav class="office-commands" aria-label="Управление офисом">'+
  dockButton("Перенести","move","move")+dockButton("Строить","shop","shop","primary")+dockButton("Продать","sell","sell","dock-sell")+'</nav>';
}
function lift(){
 const short=["","Отдел","Лаб.","Эксп.","Коорд.","Дир."];
 return '<nav class="actions branch-floors" aria-label="Лифт внутри филиала"><span class="dock-lift-caption" aria-hidden="true">'+dockIcon("lift")+'</span>'+P.FLOORS.map(n=>{
  const selected=n===floorLevel(),open=n<=data.floorUnlocked;
  const action=open?"floor:"+n:n===2?"unlock":n===3?"expert":"expansion:"+n;
  return '<button data-action="'+action+'" data-case-floor="'+n+'" class="'+(selected?"current-floor":open?"":"locked-floor")+
   '" aria-label="'+n+' этаж · '+floorTitle(n)+(open?"":" · закрыт")+'" '+(selected?'aria-current="true" disabled':'')+
   '><b>'+n+'</b><span>'+(open?short[n]:dockIcon("lock"))+'</span></button>';
 }).join("")+'</nav>';
}
const linkTarget=key=>roles[key]||P.catalog[key]?.title||key;
const linkRange=n=>n.toLocaleString("ru-RU",{maximumFractionDigits:1})+" кл.";
function equipmentRows(info){
 if(!info.anchor)return "";
 return '<ul class="equipment-links">'+info.matches.map(({item,key,gap,linked})=>
  '<li class="'+(linked?"equipment-ready":"equipment-pending")+'"><span>'+(linked?"✓ ":"○ ")+linkTarget(key)+'</span><small>'+linkRange(gap)+(linked?"":" · нужно до "+linkRange(info.limit))+'</small></li>'
 ).concat(info.missing.map(key=>'<li class="equipment-pending"><span>○ '+linkTarget(key)+'</span><small>Нет на этаже</small></li>')).join("")+'</ul>';
}
function equipmentAction(info,level){
 return info.anchor?button("Показать связи","layout-inspect:"+level+"-"+info.id,"wallet-help"):
  button("К предмету в стройке","equip-floor:"+level+"~"+info.id,"wallet-help");
}
function linkMessage(info){
 if(P.isEquipment(info.kind)){
  const far=info.matches.filter(x=>!x.linked);
  return {name:info.label,line:info.active?"Активно · +"+info.bonus+"% к доходу этажа":
   !info.anchor?"Сначала поставь предмет.":info.missing.length?"Нет на этаже: "+info.missing.map(linkTarget).join(", "):
   "Подвинь ближе: "+far.map(x=>linkTarget(x.key)+" · "+linkRange(x.gap)).join(", ")+" (до "+linkRange(info.limit)+")."};
 }
 const network=info.kind==="network",name=network?"Рабочая сеть":"Зона отдыха",bonus=network?4:6;
 const messages={
  "missing-anchor":network?"Поставь сервер.":"Поставь диван.",
  "missing-target":network?"Нет рабочих мест рядом с сервером.":"Нет пальмы на этаже.",
  "different-role":"Нужно второе рабочее место другой специальности.",
  far:"Расстояние: "+Math.max(...info.matches.map(x=>x.gap))+" кл. Подвинь "+(network?"столы к серверу":"пальму к дивану")+" до "+info.limit+" кл.",
  ready:"Активно · +"+bonus+"% к доходу этажа"
 };
 return {name,line:messages[info.status]};
}
function inspectedLayout(){
 return inside&&layoutInspector&&!draft&&!mode?P.inspectLayout(data.floor.layout,layoutInspector):null;
}
function caseWallet(){
 const o=buildTrail?null:session.entryObjective();
 let title="",detail="",label="",target="";
 if(o?.kind==="starter"){
  title="Первый стол";detail=P.catalog[o.type].title+" · "+dollars(o.price);
  label="Выбрать первый стол";target="starter";
 }else if(o?.kind==="case"){
  title="Следующее дело";detail=o.file.title+" ›";label="К делу: "+o.file.title;target="cases";
 }else if(o?.kind==="floor2"){
  title="Открыть 2 этаж";detail="Лаборатория · "+o.cost+" ◆";label="Открыть 2 этаж";target="unlock";
 }
 return '<button class="wallet-card wallet-cases" data-action="cases" aria-label="Дела и очки" '+(o?'data-guide-title="'+title+'" data-guide-detail="'+detail+'" data-guide-label="'+label+'" data-guide-target="'+target+'"':'')+'>'+pointIcon+
  '<div><span data-case-title>Очки дел</span><strong>'+money(data.cases.balance)+' ◆</strong><small data-case-detail>Открыть дела ›</small></div></button>';
}
function placementMessage(issue){
 const name=issue.item?P.catalog[issue.item.type].title:"";
 switch(issue.code){
  case "door":return floorLevel()===1?"Оставь проход к двери":"Оставь проход к лифту";
  case "occupied":return "Место занято другим предметом";
  case "reserved":return "Здесь нужен свободный проход";
  case "entry":return "Не хватает места перед предметом";
  case "route":return "Перекрыт путь: "+name;
  case "edge":return "Поверни или отодвинь предмет от стены";
  case "budget":return "Не хватает бюджета на покупку";
  default:return "Выбери другое место";
 }
}
function locatorTarget(){
 const f=itemLocator;
 if(!inside||!f||f.floor!==floorLevel()||draft||mode)return null;
 return session.locate(f.floor,f.id);
}
function locateItem(level,id){
 const item=session.locate(level,id);
 if(!item)return toast("Предмет больше не стоит на этаже.");
 layoutInspector=null;buildTrail=null;coachTrail=null;
 if(!inside||floorLevel()!==level){
  changeScene(true,level);
  if(!inside||floorLevel()!==level)return;
 }else closeSheet();
 mode="";draft=null;officePose=navigation.base();
 itemLocator={floor:level,id,overlay:{anchor:item,status:"ready",matches:[]}};
 hud();
}
function locateBar(item){
 if(!item)return "";
 const staff=!!P.catalog[item.type].role,name=staff?P.nameFor(item):P.catalog[item.type].title;
 return '<div class="layout-review item-locator" role="status"><div><strong>'+name+'</strong><small>Выделено на этаже</small></div>'+
  button("Карточка",staff?"worker:"+floorLevel()+"-"+item.id:"object:"+item.id,"wallet-help")+
  button("Скрыть","locate-clear","wallet-help")+'</div>';
}
const introKey=P.key+".intro.v1";
let introDismissed=false,introAuto=false;
function rememberIntro(){
 if(!introAuto)return;
 introAuto=false;introDismissed=true;
 try{storage?.setItem(introKey,"1");}catch{}
}
function enterFirstFloor(){
 changeScene(true,1);
 if(!inside||isDemo()||data.floorUnlocked!==1||data.floors[0].serial||data.cases.completed.length||data.cases.active)return;
 try{if(storage?.getItem(introKey)==="1")introDismissed=true;}catch{}
 if(!introDismissed){introAuto=true;introPanel(0);}
}
const introSteps=[
 ["Зачем нужен филиал","Это отдельный бизнес после пентхауса. Деньги из башни сюда не переносятся. Поставь рабочее место: сотрудник начнёт приносить доллары на новые столы, мебель и обучение.",["Стройка","Доллары · $","Доход · $/с"]],
 ["Как работают дела","Открой «Дела», выбери сотрудника для каждого этапа и забери награду. Очки ◆ тратятся на этажи и улучшения, а сотрудники получают опыт. Иногда выгоднее нанять другого специалиста и выбрать более качественный вариант.",["Дела","Очки · ◆","Опыт"]],
 ["Как развить штаб","На каждом этаже подготовь команду, подключи оборудование и пройди проверку. Лаборатория открывается в первый день, экспертиза и координация во второй, дирекция в третий. После «Годового совета» развивай сотрудников до III уровня, закрывай контракты и покупай проекты штаба.",["5 этажей","Уровень III","Проекты штаба"]]
];
function introPanel(step=0){
 if(!Number.isInteger(step)||step<0||step>=introSteps.length)return;
 const [title,copy,marks]=introSteps[step],last=step===introSteps.length-1;
 panel("intro",title,'<div class="intro-segments" aria-label="Шаг '+(step+1)+' из '+introSteps.length+'">'+
  introSteps.map((_,i)=>'<span class="'+(i<=step?"intro-filled":"")+'"></span>').join("")+'</div><p>'+copy+'</p>'+
  '<ul class="intro-chips">'+marks.map(label=>'<li>'+label+'</li>').join("")+'</ul>'+
  '<div class="actions">'+button(step?"Назад":"Пропустить",step?"intro:"+(step-1):"intro-skip")+
  button(last?(introAuto?"К первому столу":"К маршруту"):"Дальше",last?"intro-start":"intro:"+(step+1),"primary")+'</div>');
}
function staffProgressAction(o,level){
 const n=o.floor||level,course=session.courseInfo(),grade=o.minTier===3?" · III":o.minTier===2?" · II+":"";
 const pool=(data.floors[n-1]?.layout||[]).filter(x=>P.catalog[x.type]?.role===o.role)
  .sort((a,b)=>P.tier(b)-P.tier(a)||P.xp(b)-P.xp(a));
 const label=roles[o.role]+" · "+n+" эт."+grade;
 if((o.minTier||1)>1&&pool.length)return {label,target:"coach:"+n+"~"+o.role+"~"+o.minTier};
 const worker=pool.find(x=>!session.enrolled(n,x.id));
 if(worker)return {label,target:"worker:"+n+"-"+worker.id};
 if(course?.floor===n&&P.catalog[course.worker?.type]?.role===o.role)return {label:"Сейчас учится · "+n+" эт.",target:"course:"+n+"-"+course.id};
 const type=Object.keys(P.catalog).find(type=>P.catalog[type].floor===n&&P.catalog[type].role===o.role);
 return {label,target:type?"hire-needed:"+n+"~"+type:"hire-floor:"+n};
}
function topProgress(now=Date.now()){
 const agenda=session.campaignAgenda(now),o=agenda?.action||session.nextObjective(now);
 const {kind,floor,file}=o;
 const n=(label,target)=>({label,target});
 if(isDemo())return n("Открыть маршрут развития","progress-guide");
 if(kind==="starter")return n("Поставь первое рабочее место","hire-needed:1~sysadmin");
 if(kind==="case"||kind==="resume")return n((kind==="resume"?"Продолжи: ":"Дело: ")+file.title,"case-floor:"+floor);
 if(kind==="recruit"&&o.options?.length){
  const best=staffProgressAction(o.options[0],floor);
  return n("Подготовь: "+best.label,best.target);
 }
 if(kind==="gear"){
  const g=o.gear,missing=g.missing[0];
  return !g.anchor?n("Поставь: "+g.label,"equip-floor:"+floor+"~"+g.id):
   missing?n("Подготовь: "+linkTarget(missing),staffProgressAction({role:missing},floor).target):n("Подключи: "+g.label,"layout-inspect:"+floor+"-"+g.id);
 }
 if(kind==="certification"||kind==="errand")return n((kind==="errand"?"Поручение: ":"Проверка: ")+file.title,"progress-task:"+file.id);
 if(kind==="open-floor"||kind==="requirements")return n("Открой "+o.target+" этаж",floorAction(o.target));
 if(kind==="fund")return n("Бюджет на "+o.target+" этаж",floorAction(o.target));
 if(kind==="project"||kind==="project-setup")return n("Проект: "+file.title,"progress-task:"+file.id);
 if(kind==="procurement")return n("Заказ: "+file.title,"progress-task:"+file.id);
 if(kind==="claim-training")return n("Забери опыт сотрудника","course:"+o.course.floor+"-"+o.course.id);
 if(kind==="terminal")return n("Купи терминал","upgrades");
 if(kind==="finale")return n("Операция «Свод»","hub:story");
 if(kind==="priority")return n("Особое дело: "+file.title,"hub:priority");
 if(kind==="weekly"||kind==="practice")return n(file.title,"hub:weekly");
 const projects=Object.keys(P.upgradesCatalog).length-data.cases.upgrades.length;
 if(projects&&session.headquarters().unlocked)return n("Купи постоянные улучшения","upgrades");
 if(session.headquarters().unlocked)return n("Доведи штаб до максимума","headquarters");
 return n("Открой маршрут развития","progress-guide");
}
function topProgressRow(){
 if(!inside||draft||mode)return "";
 const p=topProgress();
 return '<nav class="office-progress-top" aria-label="Развитие филиала">'+
  '<button class="progress-direct" data-action="'+p.target+'"><small>Следующий шаг · этаж '+data.floorUnlocked+' из 5</small><span>'+p.label+'</span><b aria-hidden="true">›</b></button>'+
  button("Весь путь","progress-guide","progress-path")+'</nav>';
}
function progressGuide(){
 const rank=P.distinction(data.cases),hq=session.headquarters(),total=Object.keys(P.upgradesCatalog).length,trained=new Set();
 const rolesTotal=Object.values(P.catalog).filter(v=>v.role).length;
 for(const f of data.floors)for(const o of f.layout)if(P.catalog[o.type]?.role&&P.tier(o)>=3)trained.add(o.type);
 const opened=data.floorUnlocked;
 const steps=[
  ["Запусти первый отдел","Поставь стол, получай $/с, закрой первые дела и накопи ◆.",data.floors[0].layout.some(o=>P.catalog[o.type]?.role)&&data.cases.completed.some(r=>C.STORY.some(f=>f.level===1&&f.id===r.id)),null],
  ["Открой все пять этажей","Для допусков нужны дела, подходящее оборудование и подготовленные сотрудники. У каждого этажа свой бюджет. Вкладывайся в доход и бери заказы отдела: суточных блокировок нет.",opened>=5,opened<5?["К условиям этажа",floorAction(opened+1)]:null],
  ["Закрой «Годовой совет»","Финал дирекции объединяет все пять этажей и открывает цели штаба.",hq.unlocked,opened>=5&&!hq.unlocked?["К делам дирекции","case-floor:5"]:null],
  ["Подготовь всех специалистов","Работа и обучение дают опыт. Для максимальной команды доведи каждую профессию до III уровня: "+trained.size+" из "+rolesTotal+".",trained.size>=rolesTotal,["К команде","team:"+floorLevel()]],
  ["Добери статус и постоянные бонусы","Контракты: "+Math.min(12,rank.n)+" из 12. Улучшения: "+data.cases.upgrades.length+" из "+total+". Новые контракты выходят раз в неделю.",rank.n>=12&&data.cases.upgrades.length>=total,["К контрактам","hub:weekly"]],
  ["Закрой цели штаба","Старшие сотрудники, бонусы планировки, особые дела и экспертная проверка: "+hq.done+" из "+hq.goals.length+".",hq.unlocked&&hq.done>=hq.goals.length,hq.unlocked?["К целям штаба","headquarters"]:null]
 ];
 panel("progress","Весь путь филиала",'<ol class="progress-checklist">'+steps.map(([title,line,done,action])=>
  '<li class="'+(done?"progress-done":"")+'"><strong>'+(done?"✓ ":"")+title+'</strong><p>'+line+'</p>'+
  (!done&&action?button(...action,"wallet-help"):"")+'</li>').join("")+'</ol>'+
  button("Как устроен филиал","intro:0","wallet-help"));
}
function hud(){
 const target=locatorTarget(),placement=draft?P.inspectChange(data.floor,draft):null;
 const title=inside?floorLevel()+" этаж · "+floorTitle(floorLevel()):focus==="home"?"Пентхаус":focus==="entry"?"Главный вход":"Штаб-квартира ЦРУ";
 document.body.classList.toggle("demo-mode",isDemo());
 document.body.classList.toggle("office-scene",inside);
 footer.classList.toggle("office-dock",inside&&!draft&&!mode);
 document.body.dataset.officeFloor=inside?String(floorLevel()):"";
 header.innerHTML='<div class="badge cia-badge">'+ciaBadge+'</div><div>'+button(isDemo()?"ДЕМО · Выйти":"Включить демо","demo-toggle","demo-switch")+'<h1>'+title+'</h1></div>'+
  (inside?button("‹ Город","city"):focus==="home"?button("К ЦРУ","bureau"):button("Пентхаус","home"))+topProgressRow();
 if(!inside){
  footer.innerHTML='<p>'+(focus==="home"?"Главная башня · 5 этажей":"Нажмите на двери, чтобы войти в офис")+'</p><div class="actions">'+
   (focus==="home"?button("К штаб-квартире ЦРУ","bureau","primary"):
   (graphical?button(focus==="entry"?"Вся башня":"Ко входу",focus==="entry"?"bureau":"entry"):""))+'</div>'+
   (focus==="home"?"":'<div class="city-hub">'+button("Открыть штаб филиала","hub","wallet-help")+'</div>');
 }else if(draft){
  const {next:valid,issue}=placement;
  const move=draft.id&&valid?P.layoutImpact(data.floor,valid,data.cases):null;
  const layoutHint=move?' · '+(move.delta?changeText(move.delta):"Доход без изменений"):"";
  footer.innerHTML='<p><strong>'+P.catalog[draft.type].title+'</strong> · '+(valid?(move?"Перенос бесплатный":"Выберите клетку")+layoutHint:placementMessage(issue))+'</p><div class="actions">'+
   button("Отмена","cancel")+button("↻ Поворот","rotate")+button(draft.id?"Перенести":"Поставить","confirm","primary",!valid)+'</div>';
  room.mark(draft,!!valid,issue?.cells);
 }else{
  footer.innerHTML=mode?'<p>Нажмите на объект, чтобы '+(mode==="sell"?"продать":"перенести")+' его</p><div class="actions">'+button("Отмена","cancel")+'</div>':
   '<div class="branch-wallet"><button class="wallet-card finance-entry" data-action="finance" aria-label="Бюджет и доход по этажам">'+cashIcon+'<div><span>На стройку</span><strong data-branch-budget>'+(isDemo()?"Бесплатно":dollars(buildBudget()))+'</strong><small>'+(isDemo()?"Тест без списаний":'+'+dollars(payroll())+'/с')+'</small></div></button>'+
   caseWallet()+'</div>'+
   '<div class="branch-payroll"><span class="dock-income">'+(isDemo()?'Деморежим<b>Отдельно</b>':'Доход этажа <b>+'+dollars(floorIncome(data.floor))+'/с</b>')+'</span>'+
   (buildTrail?dockButton(buildBackLabel(),"build-back","back"):dockButton("Бонусы","layout:"+floorLevel(),"layout"))+
   dockButton("Команда","team:"+floorLevel(),"team")+dockButton("Штаб филиала","hub","hub")+'</div>'+
   (target?locateBar(target):inspectorBar(inspectedLayout()))+lift()+officeCommands();
 }
 if(!graphical)flatHUD(placement);
 else room.showLayoutLinks(target?itemLocator.overlay:inspectedLayout());
 updateCaseSignal();
 resize();
}
function inspectorBar(info){
 if(!info)return "";
 const l=linkMessage(info);
 return '<div class="layout-review'+(info.status==="ready"?"":" layout-review-pending")+'" role="status"><div><strong>'+l.name+'</strong><small>'+l.line+'</small></div>'+
  button("Скрыть","layout-inspect-off","wallet-help")+'</div>';
}
function flatHUD(placement){
 flatCaseStamp=null;
 canvas.hidden=true;flat.hidden=false;
 if(!inside){
  flat.innerHTML='<div class="flat-city"><div class="flat-crest">'+ciaBadge+'</div><strong>'+ (focus==="home"?"Пентхаус":"Штаб-квартира ЦРУ")+
   '</strong><p>3D недоступно. Войти можно через двери на плане.</p>'+
   (focus==="home"?"":'<button class="flat-door" data-action="door-entry" aria-label="Войти через двери">'+entranceArrow+'<span>Вход в филиал</span></button>')+'</div>';
  return;
 }
 const candidate=draft?P.bounds(draft):null,valid=!!placement?.next;
 const blocked=new Set(placement?.issue?.cells.map(p=>p.x+":"+p.z));
 const link=inspectedLayout(),located=locatorTarget();
 const within=(b,x,z)=>x>=b.x*2&&x<(b.x+b.w)*2&&z>=b.y*2&&z<(b.y+b.h)*2;
 const cells=Array.from({length:80},(_,i)=>{
  const x=i%10,z=Math.floor(i/10),item=data.floor.layout.find(o=>within(P.bounds(o),x,z));
  const marked=candidate&&within(candidate,x,z),entry=x<2&&z>=4&&z<=6,
   content=entry?(x===1&&z===5?(floorLevel()===1?"↪":"↕"):""):item?P.catalog[item.type].title.slice(0,2):"";
  const found=item&&item===located;
  const label=item?P.catalog[item.type].title+(found?" · выделено":""):entry?"Проход к выходу":"Клетка "+(x+1)+"×"+(z+1);
  const tagged=item&&link&&(link.anchor?.id===item.id?(link.status==="ready"?"linked":"suggested"):
   link.matches.find(v=>v.item.id===item.id)?.linked===true?"linked":link.matches.some(v=>v.item.id===item.id)?"suggested":"");
  return '<button class="flat-cell '+(marked?(valid?"flat-ok":"flat-blocked"):item?"flat-object":entry?"flat-entry":"")+(tagged?" flat-layout-"+tagged:"")+(blocked.has(x+":"+z)?" flat-obstruction":"")+(found?" flat-located":"")+
   '" data-action="cell:'+i+'" '+(item&&P.catalog[item.type].role&&!marked?'data-worker-id="'+item.id+'" data-worker-label="'+label+'" ':"")+
   'aria-label="'+label+'" '+(entry&&!draft?"disabled":"")+'>'+content+'</button>';
 }).join("");
 flat.innerHTML='<div class="flat-grid flat-floor-'+floorLevel()+'" aria-label="Сетка этажа без 3D">'+cells+'</div>';
}
function pickFlat(i){
 if(graphical||!inside||!Number.isInteger(i)||i<0||i>=80)return;
 const x=i%10,z=Math.floor(i/10);
 if(draft){
  const beforeX=draft.x,beforeY=draft.y;
  snap(draft,x-4.5,z-3.5);if(draft.x!==beforeX||draft.y!==beforeY)hud();return;
 }
 const item=data.floor.layout.find(o=>{const b=P.bounds(o);return x>=b.x*2&&x<(b.x+b.w)*2&&z>=b.y*2&&z<(b.y+b.h)*2;});
 pickItem(item);
}
function switchMode(){
 try{
  const next=loadMode(!isDemo());
  if(graphical)room.rebuild([],null,1);
  session=next;C=next.caseEngine;data=next.data;
  accrualFailed=false;payClock=performance.now();buildCategory="jobs";hubView="story";buildTrail=null;layoutInspector=null;coachTrail=null;
  const url=new URL(location.href);
  if(isDemo())url.searchParams.set("demo","1");else url.searchParams.delete("demo");
  try{history.replaceState(null,"",url);}catch{}
  changeScene(inside,Math.min(floorLevel(),data.floorUnlocked));
  toast(isDemo()?"Демо: пять этажей открыты, покупки бесплатны":"Обычное сохранение восстановлено");
 }catch{toast("Не удалось переключить режим. Сохранение не изменено.");}
}
function selectCity(view,instant=false){
 if(view!==focus)cancelPerformance("сцена изменилась");
 const name=view==="home"?view:"property:"+view;
 let selected;
 try{cityInstant=instant;selected=!orbit||orbit.select(name,cityClock.now());}
 finally{cityInstant=false;}
 if(!selected)return;
 focus=view;doorLayoutKey="";hud();
}
function changeScene(enter,level=1){
 cancelPerformance();
 itemLocator=null;
 if(!enter){buildTrail=null;coachTrail=null;}
 if(!enter||floorLevel()!==level)layoutInspector=null;
 if(enter){try{if(!session.selectFloor(level))return;}catch{return toast("Не удалось открыть этаж.");}}
 const wasInside=inside;
 closeSheet();stop();notice.hidden=true;
 inside=enter;mode="";draft=null;
 if(!wasInside||!enter)officePose=navigation.base();
 gesture.clear();doorGuide.hidden=true;doorLayoutKey="";
 if(!graphical){if(!inside)focus="investigation";hud();return;}
 threeRenderer.toneMappingExposure=inside?1.12:1.03;
 orbit?.dispose();orbit=null;
 room.mark(null);
 if(inside){
  room.rebuild(data.floor.layout,null,floorLevel());
  hud();
 }else{
  const entry=navigation.entryPreset(site.framing);
  orbit=OfficeCityCamera.create(canvas,cityCamera,city.userData.site,5,{
   propertySites:[site,entry],pick:pickCity,onPreset:()=>{},onChange:invalidate,reduced:cityReducedMotion
  });
  selectCity(wasInside?"entry":"investigation",true);
 }
}
function cast(event,camera){
 ray.setFromCamera({x:event.clientX/innerWidth*2-1,y:1-event.clientY/innerHeight*2},camera);
}
function pickCity(e){
 cast(e,cityCamera);
 const hit=ray.intersectObjects(site.pickMeshes,false)[0];
 if(hit){
  if(site.isDoor(hit))enterFirstFloor();
  else selectCity("entry");
 }
}
function snap(o,x,z){
 const b=P.bounds(o);
 o.x=Math.max(0,Math.min(5-b.w,Math.round(x+5-b.w)/2));
 o.y=Math.max(0,Math.min(4-b.h,Math.round(z+4-b.h)/2));
}
function edit(o){
 itemLocator=null;
 mode="";draft={...o,action:o.id?"move":"buy"};
 if(!o.id)Object.assign(draft,P.firstPlacement(data.floor,draft));
 closeSheet();hud();
}
function finish(){
 mode="";draft=null;room.mark(null);closeSheet();hud();
}
function commit(event){
 if(event?.action==="sell"&&session.enrolled(floorLevel(),event.id))return toast("Сначала получи опыт за обучение.");
 if(event?.action==="sell"&&session.deployed(floorLevel(),event.id))return toast("Сотрудник назначен на открытое дело.");
 const {next,issue}=P.inspectChange(data.floor,event);
 if(next&&save(next)){
  if(graphical)room.rebuild(next.layout,event.action==="buy"?next.serial:null,floorLevel());
  finish();
 }else if(!next)toast(placementMessage(issue));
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
 pickItem(o);
}
const changeText=delta=>(delta<0?"−":"+")+dollars(Math.abs(delta))+"/с";
const bonusNames={network:"Рабочая сеть",lounge:"Зона отдыха"};
function objectPanel(o){
 const info=P.isEquipment(o.type)?P.inspectLayout(data.floor.layout,o.type):null;
 panel("object",P.catalog[o.type].title,itemPreview(o.type)+'<p>'+P.purpose(o.type)+'</p>'+
  (info?'<p>'+linkMessage(info).line+'</p>'+equipmentRows(info)+equipmentAction(info,floorLevel()):"")+'<div class="actions">'+
  button("Перенести","edit:"+o.id)+button("К продаже","sell-preview:"+o.id,"wallet-help")+'</div>');
}
function salePanel(id,worker=false){
 const level=floorLevel(),q=session.saleQuote(level,id);
 if(!q)return;
 const title=P.catalog[q.item.type].role?P.nameFor(q.item):P.catalog[q.item.type].title;
 const blocked=q.blocked==="training"?"Сначала получи опыт за обучение.":q.blocked==="case"?"Этот сотрудник занят в открытом деле.":"";
 const total=payroll();
 panel("sale","Продать «"+title+"»?",itemPreview(q.item.type)+'<div class="career-metrics"><span><small>Возврат в бюджет</small><strong data-sale-refund="'+id+'">'+(isDemo()?"Нет в демо":dollars(q.budgetDelta))+'</strong></span>'+
  '<span><small>'+(isDemo()?"Расчётный доход":"Доход после продажи")+'</small><strong>'+dollars(total+q.delta)+'/с</strong></span></div>'+
  '<p>'+(q.delta?'Доход этажа: <strong>'+changeText(q.delta)+'</strong>.':'Доход этажа не изменится.')+'</p>'+
  (q.lost.length?'<p>Пропадёт бонус: '+q.lost.map(k=>bonusNames[k]||P.catalog[k].title).join(", ")+'.</p>':"")+
  (P.catalog[q.item.type].role?'<p>Квалификация и опыт этого сотрудника не сохранятся.</p>':"")+
  (blocked?'<p>'+blocked+'</p>':"")+
  '<div class="actions">'+button("Не продавать",worker?"worker:"+level+"-"+id:mode==="sell"?"cancel":"object:"+id)+
  button("Продать","remove:"+id,"danger",!!blocked)+'</div>');
}
function pickItem(o){
 if(!o){if(!mode)shop();else toast("Выберите предмет на этаже");return;}
 if(mode==="move")edit(o);
 else if(mode==="sell")salePanel(o.id);
 else if(P.catalog[o.type].role)workerPanel(floorLevel(),o.id);
 else objectPanel(o);
}
function bindOfficeView(element,useFlat){
 element.addEventListener("pointerdown",e=>{
  if(!inside||sheet.open||e.button!==0)return;
  if(useFlat)mutedTapUntil=0;
  gesture.start(e.pointerId,e.clientX,e.clientY);
  if(!useFlat)try{element.setPointerCapture(e.pointerId);}catch{}
 });
 element.addEventListener("pointermove",e=>{
  if(!inside||sheet.open)return;
  const g=gesture.move(e.pointerId,e.clientX,e.clientY);
  if(!g)return;
  if(draft&&!g.multiple){if(!useFlat)pickRoom(e);return;}
  if(g.multiple&&g.count===1)return;
  offsetCamera(g.scale,g.dx,g.dy,g.center);
 });
 element.addEventListener("pointerup",e=>{
  if(!inside||sheet.open)return;
  const result=gesture.end(e.pointerId);
  if(!result)return;
  if(useFlat&&result.dragged)mutedTapUntil=performance.now()+360;
  if(!useFlat&&result.tap)pickRoom(e);
 });
 const cancel=e=>{const result=gesture.end(e.pointerId,true);if(useFlat&&result?.dragged)mutedTapUntil=performance.now()+360;};
 element.addEventListener("pointercancel",cancel);
 element.addEventListener("pointerleave",e=>{if(useFlat&&e.pointerType==="mouse")cancel(e);});
 element.addEventListener("wheel",e=>{
  if(!inside||sheet.open)return;
  e.preventDefault();offsetCamera(Math.exp(-Math.max(-110,Math.min(110,e.deltaY))*.003),0,0,{x:e.clientX,y:e.clientY});
 },{passive:false});
}
bindOfficeView(canvas,false);bindOfficeView(flat,true);
flat.addEventListener("click",e=>{if(inside&&performance.now()<mutedTapUntil&&e.detail!==0){e.stopPropagation();e.preventDefault();}},true);
let parallelContext=null;
function parallelReturn(kind){
 const active=data.cases.active;
 if(!active||active!==parallelContext&&
    (active.id!==parallelContext?.id||active.startedAt!==parallelContext?.startedAt))return "";
 if(!["parallel","course","worker","team","shop","layout","finance","upgrades"].includes(kind))return "";
 return '<div class="parallel-return"><span data-parallel-clock></span>'+button("К текущему делу","parallel-return","wallet-help")+'</div>';
}
function refreshParallelReturn(){
 const el=sheet.open&&sheet.querySelector("[data-parallel-clock]");
 if(!el)return;
 const c=C.caseView(data.cases,Date.now());
 const label=c.phase==="running"?"Этап · "+compactTime(Math.ceil(c.remainingMs/1000)):
  c.phase==="ready"?"Награда готова":c.phase==="choose"?"Следующий этап готов":"Дело закрыто";
 if(el.textContent!==label)el.textContent=label;
}
function panel(kind,title,content){
 if(perfRun)cancelPerformance();
 stop();doorGuide.hidden=true;viewTools.hidden=true;doorLayoutKey="";gesture.clear();sheet.dataset.kind=kind;
 sheet.innerHTML='<div class="row"><h2>'+title+'</h2><button aria-label="Закрыть" data-action="close">×</button></div>'+parallelReturn(kind)+content;
 if(!sheet.open)sheet.showModal();
 refreshParallelReturn();
}
function closeSheet(){
 if(sheet.dataset.kind==="intro")rememberIntro();
 sheet.close();delete sheet.dataset.kind;doorLayoutKey="";updateCameraControls();invalidate();
}
sheet.addEventListener("close",()=>{if(sheet.dataset.kind==="intro")rememberIntro();if(!sheet.open)delete sheet.dataset.kind;doorLayoutKey="";updateCameraControls();invalidate();});
sheet.addEventListener("pointerdown",e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)closeSheet();});
const buildIcons={
 jobs:'<svg viewBox="0 0 42 32"><rect x="10" y="3" width="23" height="14" rx="3"/><path d="M22 17v4M3 22h36M7 23v6m28-6v6"/></svg>',
 utility:'<svg viewBox="0 0 42 32"><rect x="10" y="3" width="22" height="26" rx="3"/><path d="M13 11h16m-16 7h16m-14-12h2m-2 17h2"/></svg>',
 comfort:'<svg viewBox="0 0 42 32"><path d="M10 19V9c0-2 2-4 4-4h14c2 0 4 2 4 4v10M6 22v-6a3 3 0 0 1 6 0v3h18v-3a3 3 0 0 1 6 0v6H6zm2 0v5m26-5v5"/></svg>'
};
function compactTime(seconds){
 return seconds<60?seconds+" с":seconds<3600?Math.floor(seconds/60)+" мин"+(seconds%60?" "+seconds%60+" с":""):
  Math.floor(seconds/3600)+" ч"+(Math.floor(seconds%3600/60)?" "+Math.floor(seconds%3600/60)+" мин":"");
}
function budgetLine(price){
 const q=P.cashForecast(price,buildBudget(),payroll());
 if(!q.missing)return "";
 return "Не хватает "+dollars(q.missing)+" · "+(q.seconds===null?"сначала поставь рабочий стол":"≈ "+compactTime(q.seconds)+" при текущем доходе");
}
function buildBackLabel(){
 return buildTrail?.source==="unlock"?"Назад к открытию":buildTrail?.source==="layout"?"Назад к бонусам":buildTrail?.source==="hub"?(buildTrail.tab==="story"?"Назад в штаб":"Назад к контрактам"):"Назад к делу";
}
function hireFromPanel(floor,needed=""){
 const source=sheet.dataset.kind;
 if(source==="cases"||source==="hub"){
  buildTrail={source,tab:hubView,from:floorLevel(),fromInside:inside,floor,needed,scroll:sheet.scrollTop};
 }else buildTrail=null;
 changeScene(true,floor);
 if(inside&&floorLevel()===floor)return shop("jobs");
}
function returnFromBuild(){
 const trail=buildTrail;
 if(!trail)return;
 buildTrail=null;
 changeScene(trail.source==="cases"||trail.fromInside,trail.from);
 if(trail.source==="unlock"){
  const target=trail.floor+1;
  if(target===2)unlockPanel();else if(target===3)expertPanel();else expansionPanel(target);
 }else if(trail.source==="layout")layoutPanel(trail.floor);
 else if(trail.source==="hub")hub(trail.tab);
 else casesPanel();
 sheet.scrollTop=trail.scroll;
}
function modelPreview(type){
 const thumb=branchCatalogThumbnails[type];
 return thumb?'<img alt="" src="'+thumb+'" width="112" height="68" decoding="async">':"";
}
function buildPreview(type,b,category,index=""){
 const image=modelPreview(type);
 return '<span class="build-thumb'+(index===""?"":" tone-"+index)+(image?" build-model-thumb":"")+'">'+
  (image||buildIcons[category])+'<small>'+b.w*2+'×'+b.h*2+'</small></span>';
}
function itemPreview(type){
 const image=modelPreview(type);
 return image?'<div class="item-model-preview">'+image+'</div>':"";
}
function shop(category=buildCategory){
 if(itemLocator||layoutInspector){itemLocator=null;layoutInspector=null;hud();}
 const {layout,budget,level}=data.floor;
 const categories={jobs:"Команда",utility:"Техника",comfort:"Уют"};
 const kind=(type,item)=>item.role?"jobs":item.section||(type==="server"?"utility":"comfort");
 const entries=Object.entries(P.catalog).filter(([type])=>P.availableOn(type,level));
 if(!categories[category])category="jobs";
 buildCategory=category;
 const existing=entries.filter(([type,item])=>kind(type,item)===category)
  .sort(([a],[b])=>session.price(level,a)-session.price(level,b));
 const starter=session.entryObjective();
 const needed=buildTrail?.floor===level?buildTrail.needed:starter?.kind==="starter"?starter.type:"";
 const recommendation=existing.find(([type])=>type===needed);
 const tabs=Object.entries(categories).map(([id,label])=>'<button data-action="category:'+id+'" aria-pressed="'+(id===category)+'">'+label+'</button>').join("");
 const target=recommendation||existing[0];
 const estimate=!isDemo()&&target?session.price(level,target[0]):0;
 const quote=budgetLine(estimate);
 const cards=existing.filter(([type])=>type!==recommendation?.[0]).map(([type,item],i)=>{
  const price=isDemo()?0:session.price(level,type),b=P.bounds({type});
  return '<button class="build-card" data-action="buy:'+type+'" data-price="'+price+'" '+(price>budget?"disabled":"")+'>'+
   buildPreview(type,b,category,i)+
   '<strong>'+item.title+'</strong><span class="build-price">'+(isDemo()?"Бесплатно":dollars(price))+'</span>'+
   (item.income?'<em>+'+dollars(item.income)+'/с'+(!isDemo()?' · ≈ '+compactTime(P.payback(price,item.income)):'')+'</em>':'')+'<small class="object-purpose">'+P.purpose(type)+'</small></button>';
 }).join("");
 const featured=recommendation?(()=>{
  const [type,item]=recommendation,price=isDemo()?0:session.price(level,type),b=P.bounds({type});
  return '<button class="build-featured" data-action="buy:'+type+'" data-price="'+price+'" '+(price>budget?"disabled":"")+'>'+
   buildPreview(type,b,category)+
   '<span><small>'+(P.isEquipment(type)?"Для подключения":buildTrail?.needed===type?"Нужен для дела":"Первый сотрудник")+'</small><strong>'+item.title+'</strong><small>'+P.purpose(type)+'</small></span>'+
   '<span class="build-featured-price"><b>'+(isDemo()?"Бесплатно":dollars(price))+'</b>'+(item.income?'<small>+'+dollars(item.income)+'/с'+(!isDemo()?' · ≈ '+compactTime(P.payback(price,item.income)):'')+'</small>':"")+'</span></button>';
 })():"";
 panel("shop",'Строить <small>ЭТАЖ '+level+'</small>','<div class="build-tabs" aria-label="Категории строительства">'+tabs+'</div>'+
 featured+(cards?'<div class="build-rail" aria-label="Объекты строительства">'+cards+'</div>':"")+'<div class="build-hint">'+cashIcon+
 '<strong data-branch-budget>'+(isDemo()?'Бесплатно':dollars(budget))+'</strong><span>'+(category==="jobs"?"Стол сразу добавляет сотрудника":"Платите из строительного бюджета")+'</span></div>'+(category==="jobs"?"":button("Как работают бонусы","layout:"+level,"wallet-help"))+
 (!isDemo()&&target?'<p class="build-forecast" data-build-forecast="'+estimate+'" '+(!quote?"hidden":"")+'>'+quote+'</p>':"")+
 (!isDemo()&&category==="jobs"?'<p class="build-payback-note">Окупаемость по базовой ставке. Копии дорожают; дела и поручения помогают оплатить развитие.</p>':"")+
 ((buildTrail||session.canFurnishSample())?'<div class="build-sample">'+
  (buildTrail?button(buildBackLabel(),"build-back","wallet-help"):"")+
  (session.canFurnishSample()?button("Обставить по примеру","sample","wallet-help"):"")+'</div>':""));
}
function upgradesPanel(){
 const ledger=data.cases;
 const cards=late=>Object.entries(P.upgradesCatalog).filter(([,u])=>!!u.late===late).map(([id,u])=>{
  const bought=ledger.upgrades.includes(id),locked=!isDemo()&&(u.late?!finished(C.finale.id):id!=="terminal"&&data.floorUnlocked<2);
  const label=bought?"Куплено":locked?(u.late?"После «Свода»":"После открытия 2 этажа"):ledger.active?"После завершения дела":isDemo()?"Получить бесплатно":"Купить за "+u.cost+" ◆";
  return '<li><div><strong>'+u.title+'</strong><small>'+u.description+'</small></div>'+
   button(label,"buy-upgrade:"+id,bought?"":"primary",bought||locked||!!ledger.active||!isDemo()&&ledger.balance<u.cost)+'</li>';
 }).join("");
 panel("upgrades","Улучшения филиала",'<p>'+(isDemo()?"В демо все улучшения бесплатны.":'Доступно '+money(ledger.balance)+' ◆. Улучшения действуют на весь филиал.')+'</p>'+
  '<ul class="case-journal upgrade-list">'+cards(false)+'</ul>'+
  '<h3 class="aftercare-title">Проекты штаба</h3><p>Постоянные бонусы после финала. Очки для проектов дают контракты и ежедневные практикумы.</p>'+
  '<ul class="case-journal upgrade-list">'+cards(true)+'</ul>'+button("К контрактам","hub:weekly")+button("Что за валюты?","wallet","wallet-help")+coachBack());
}
function demoPanel(){
 panel("demo","Деморежим",'<p>Все пять этажей сразу открыты. Строительство и улучшения бесплатны, а этапы дел проходят без ожидания. Рабочие места и проходы работают по обычным правилам.</p>'+
 '<p>У демо отдельное сохранение в этом браузере. Обычный прогресс и основная игра не меняются.</p>'+
 button("Включить демо","demo-confirm","primary")+button("Не сейчас","close"));
}
function layoutPanel(level){
 if(level<1||level>data.floorUnlocked)level=floorLevel();
 const floor=data.floors[level-1],stats=P.layoutBonus(floor.layout);
 const base=P.baseIncome(floor.layout,data.cases),total=floorIncome(floor);
 const tabs=P.FLOORS.map(n=>'<button data-action="layout:'+n+'" aria-pressed="'+(level===n)+'" '+(n>data.floorUnlocked?"disabled":"")+'>'+n+' этаж</button>').join("");
 const combo=(on,percent,title,rule,category)=>{
  const mode=category==="comfort"?"lounge":"network";
  const l=linkMessage(P.inspectLayout(floor.layout,mode));
  return '<article class="campaign-card"><div class="campaign-card-heading"><h3>'+title+
   '</h3><span>'+(on?'Активно · ':'')+'+'+percent+'%</span></div><p>'+rule+'</p>'+
   (!on?'<p>'+l.line+'</p>':"")+
   '<div class="actions">'+button("Показать на этаже","layout-inspect:"+level+"-"+mode)+
   button(category==="comfort"?"К диванам и растениям":"К технике","layout-buy:"+level+"-"+category,"wallet-help")+'</div></article>';
 };
 panel("layout","Бонусы планировки",'<nav class="campaign-tabs floor-tabs" aria-label="Этажи">'+tabs+'</nav>'+
  '<div class="team-intro"><strong>'+(isDemo()?'Тестовый расчёт · ':'')+'+'+stats.bonus+'% к доходу этажа</strong>'+
  '<small>'+dollars(base)+'/с без планировки · '+dollars(total)+'/с с планировкой</small></div>'+
  combo(stats.lounge,6,"Зона отдыха","Поставь диван и пальму так, чтобы между их краями было не больше двух клеток сетки.","comfort")+
  combo(stats.network,4,"Рабочая сеть","У сервера должны быть два рабочих места разных специальностей, каждое не дальше трёх клеток от его края.","utility")+
  P.equipmentFor(level).map(id=>{
   const e=P.inspectLayout(floor.layout,id);
   return '<article class="campaign-card"><div class="campaign-card-heading"><h3>'+e.label+
    '</h3><span>'+(e.active?'Активно':e.anchor?'Не подключено':'Не установлено')+' · +'+e.bonus+'%</span></div><p>'+e.detail+'</p>'+
    equipmentRows(e)+equipmentAction(e,level)+'</article>';
  }).join("")+
  '<p>Каждый набор действует один раз на этаже. Повторные предметы не умножают тот же бонус.</p>');
}
function financePanel(){
 const rows=data.floors.slice(0,data.floorUnlocked).map(f=>({level:f.level,...P.incomeDetails(f.layout,data.cases)}));
 const total=rows.reduce((sum,r)=>sum+r.total,0);
 const parts={training:"Квалификация",supply:"Снабжение",rank:"Статус филиала",mandate:"Мандат штаба",layout:"Планировка"};
 const flow=(name,value)=>'<div><dt>'+name+'</dt><dd>'+dollars(value)+'/с</dd></div>';
 const cards=rows.map(r=>{
  const label=r.level+" этаж · "+floorTitle(r.level),share=total?Math.round(r.total*100/total):0;
  const bonuses=r.bonuses.filter(x=>x.percent||x.amount).map(x=>flow(parts[x.key]+(x.percent?" (+"+x.percent+"%)":""),x.amount)).join("");
  return '<details class="finance-floor" '+(r.level===floorLevel()||rows.length===1?"open":"")+'>'+
   '<summary><span><strong>'+label+'</strong><small>Сотрудников: '+r.staffCount+' · '+share+'% общего дохода</small></span><b>'+dollars(r.total)+'/с</b></summary>'+
   (r.staffCount?'<dl>'+flow("Базовый доход столов",r.base)+bonuses+'</dl>':'<p>Пока нет рабочих мест.</p>')+
   button("На этаж","floor:"+r.level,"wallet-help")+button("Бонусы этажа","layout:"+r.level,"wallet-help")+'</details>';
 }).join("");
 const intro=isDemo()?'<p>Это расчёт для твоей демо-планировки. Доллары не начисляются.</p>':'<p>Бюджет общий: зарабатывают все открытые этажи, пока игра открыта.</p>';
 panel("finance","Финансы филиала",'<div class="finance-summary"><div><small>'+ (isDemo()?"Демо-режим":"Бюджет филиала")+'</small>'+
  '<strong '+(isDemo()?"":"data-branch-budget")+'>'+(isDemo()?"Без списаний":dollars(buildBudget()))+'</strong></div>'+
  '<div><small>'+(isDemo()?"Расчётный доход":"Общий доход")+'</small><strong>'+dollars(total)+'/с</strong></div></div>'+intro+
  cards+'<p>Бонусы считаются последовательно. Суммы показывают фактическую прибавку после округления.</p>'+
  '<div class="actions">'+button("Очки и бюджет","wallet")+button("В штаб","hub")+'</div>');
}
let pendingBackup=null,backupRequest=0;
function backupPanel(error=""){
 const reset=session.resetStatus();
 pendingBackup=null;backupRequest++;
 let previous=false;try{previous=!!session.previousBackup();}catch{}
 panel("backup","Резервная копия",'<p>Сейчас открыт <strong>'+(isDemo()?"деморежим":"обычный режим")+'</strong>. Файл содержит только прогресс этого режима в приватном тесте. Основная игра не меняется.</p>'+
  (error?'<p role="alert" class="backup-warning">'+error+'</p>':"")+
  '<div class="actions">'+button("Скачать копию","backup-download","primary")+button("Выбрать файл","backup-pick")+'</div>'+
  '<input type="file" id="backup-picker" accept=".json,application/json" hidden>'+
  (previous?'<p>Есть снимок, сделанный перед последним восстановлением.</p>'+button("Посмотреть предыдущую версию","backup-previous"):"")+
  (!isDemo()?'<section class="campaign-card branch-reset-card"><h3>Начать заново</h3>'+
   (reset.canSave?'<p>Сбросится только обычный прогресс этого филиала в этом браузере.</p>':'<p>Сброс недоступен без локального сохранения.</p>')+
   button("Сбросить прогресс","branch-reset","danger",!reset.allowed)+
   (reset.hasBackup?button("Восстановить после сброса","branch-reset-backup","wallet-help"):"")+'</section>':"")+
  '<p>Файл читается на устройстве. Игра ничего не отправляет на сервер.</p>'+button("В штаб","hub"));
}
let resetPrompt=null;
function resetPanel(){
 if(isDemo()||sheet.dataset.kind!=="backup"||!session.resetStatus().allowed)return;
 resetPrompt=session;
 panel("branch-reset","Сбросить прогресс филиала?",'<p>Исчезнут купленные предметы, сотрудники, очки дел и открытые этажи, кроме первого. Бюджет вернётся к стартовому. Основная игра и демо не изменятся.</p>'+
  '<p>Перед сбросом сохранится копия. Вернуть её можно через «Резервная копия → Восстановить после сброса».</p>'+
  '<div class="actions reset-actions">'+button("Не сбрасывать","backup")+button("Сбросить и начать заново","branch-reset-confirm","danger")+'</div>');
}
function confirmReset(){
 if(resetPrompt!==session||isDemo()||sheet.dataset.kind!=="branch-reset")return;
 resetPrompt=null;
 try{
  if(!session.resetProgress())return backupPanel("Нечего сбрасывать. Прогресс не изменился.");
  introDismissed=false;
  try{storage.removeItem(introKey);}catch{}
  pendingBackup=null;accrualFailed=false;payClock=performance.now();
  if(graphical)room.rebuild([],null,1);
  changeScene(false);
  panel("reset-done","Филиал сброшен",'<p>Открыт первый этаж. Предыдущий прогресс сохранён в этом браузере.</p>'+
   '<div class="actions">'+button("Начать заново","branch-reset-enter","primary")+button("Резервная копия","backup")+'</div>');
 }catch{backupPanel("Не удалось сохранить копию или выполнить сброс. Обнови страницу перед повтором.");}
}
function showBackup(text){
 try{
  const b=session.previewBackup(text);
  pendingBackup={text,session};
  const date=new Date(b.createdAt).toLocaleString("ru-RU",{dateStyle:"medium",timeStyle:"short"});
  panel("backup-review","Проверка копии",'<p>Снимок от <strong>'+date+'</strong> · '+(isDemo()?"деморежим":"обычный режим")+'</p>'+
   '<dl class="perf-results"><div><dt>Открыто этажей</dt><dd>'+b.floors+'</dd></div><div><dt>Предметов</dt><dd>'+b.objects+'</dd></div>'+
   '<div><dt>Закрыто дел и контрактов</dt><dd>'+b.cases+'</dd></div><div><dt>Бюджет</dt><dd>'+dollars(b.budget)+'</dd></div></dl>'+
   '<p>Восстановление заменит текущий прогресс только этого режима. Текущая версия останется доступна как предыдущая копия.</p>'+
   '<div class="actions">'+button("Заменить прогресс этого режима","backup-confirm","danger")+button("Отмена","backup")+'</div>');
 }catch(e){backupPanel(e.message==="wrong-mode"?"Копия сделана в другом режиме. Переключись в него перед загрузкой.":"Не удалось прочитать совместимую копию филиала. Прогресс не изменился.");}
}
document.addEventListener("change",async e=>{
 if(e.target.id!=="backup-picker"||sheet.dataset.kind!=="backup")return;
 const file=e.target.files?.[0],source=session,request=++backupRequest;
 if(!file)return;
 if(file.size>1048576)return backupPanel("Файл больше 1 МБ. Прогресс не изменился.");
 try{
  const text=await file.text();
  if(request===backupRequest&&source===session&&sheet.dataset.kind==="backup")showBackup(text);
 }catch{if(request===backupRequest&&source===session&&sheet.dataset.kind==="backup")backupPanel("Не удалось открыть файл. Прогресс не изменился.");}
});
function downloadBackup(){
 const blob=new Blob([session.exportFile()],{type:"application/json"}),url=URL.createObjectURL(blob);
 const a=document.createElement("a");
 a.href=url;
 a.download="office-cia-"+(isDemo()?"demo":"normal")+"-"+new Date().toISOString().slice(0,10)+".json";
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function restoreBackup(){
 if(!pendingBackup||pendingBackup.session!==session||sheet.dataset.kind!=="backup-review")return;
 const {text}=pendingBackup;pendingBackup=null;
 try{
  session.importBackup(text);accrualFailed=false;payClock=performance.now();
  if(graphical)room.rebuild([],null,1);
  changeScene(inside,data.selected);backupPanel();toast("Копия восстановлена");
 }catch{backupPanel("Не удалось заменить прогресс. Обнови страницу и попробуй снова.");}
}
function walletPanel(){
 if(isDemo())return panel("wallet","Демо без списаний",'<p>Доллары не нужны для строительства. Очки выдаются за дела, но не списываются за улучшения. Доход в долларах в демо не начисляется.</p>'+button("К улучшениям","upgrades","primary"));
 panel("wallet","Бюджет и очки",'<p>'+cashIcon+' <strong>'+dollars(buildBudget())+' · бюджет</strong><br>Сотрудники зарабатывают +'+dollars(payroll())+'/с, пока игра открыта. На эти деньги покупаются столы и предметы. Бюджет общий для всех этажей.</p>'+
 '<p>'+pointIcon+' <strong>'+money(data.cases.balance)+' ◆ · очки дел</strong><br>За закрытые дела. Открывают этажи и терминал с новыми заданиями. В бюджет не переводятся.</p>'+button("К делам","cases","primary"));
}
function campaignSection(level){
 const gate=session.campaignGate(level);
 if(!gate)return "";
 const {file,eligible,equipped,completed,preparation}=gate;
 if(file.level>data.floorUnlocked)return '<p>Сначала открой этаж '+file.level+'.</p>';
 const gear=P.inspectLayout(data.floors[file.level-1].layout,file.equipment);
 const active=data.cases.active?.id===file.id,preparing=data.cases.active?.id===preparation.id;
 return '<section class="campaign-card"><div class="campaign-card-heading"><h3>'+file.title+'</h3><span>Проверка</span></div>'+
  '<p>'+file.description+'</p>'+
  (completed?'<p>✓ Допуск получен.</p>':eligible?"":'<p>Сначала выполни сюжетное условие выше.</p>')+
  '<p>'+(equipped?"✓ На месте: ":"○ Подключи: ")+P.catalog[file.equipment].title+'. '+P.purpose(file.equipment)+'</p>'+
  equipmentRows(gear)+equipmentAction(gear,file.level)+
  (completed?"":
   (active?button("Продолжить проверку","case-floor:"+file.level,"primary"):
    '<details '+(gate.team.missing?"open":"")+'><summary>Команда для проверки</summary>'+readiness(file)+'</details>'+
    button("Начать проверку","operation:"+file.id,"primary",!gate.canStart)))+'</section>'+
  (!finished(preparation.id)?'<section class="practice-board"><h3>Поручение отдела</h3>'+
   ((session.canStartCampaign(preparation)||preparing)?operationCard(preparation,data.cases.active?.id):
    '<h4>'+preparation.title+'</h4><p>'+preparation.description+'</p><details open><summary>Подготовить сотрудников</summary>'+readiness(preparation)+'</details>')+
   button("К делам отдела","case-floor:"+file.level)+button("К команде","team:"+file.level)+'</section>':"");
}
function floorFunding(level){
 const cost=session.floorFee(level),project=session.fundingProject(level-1),order=session.fundingOrder(level-1);
 if(!cost)return "";
 return '<section class="campaign-card"><h3>Бюджет на оснащение</h3><p><strong data-expansion-budget="'+level+'">'+dollars(data.budget)+'</strong> из '+dollars(cost)+
  '. Бюджет списывается только при открытии. Проекты отдела дают крупные выплаты, а заказы и работа сотрудников помогают добрать остаток.</p>'+
  (project?operationCard(project,data.cases.active?.id):'')+
  (order&&!data.cases.active?'<details><summary>Дополнительный заказ</summary>'+operationCard(order,null)+'</details>':button("К делам отдела","case-floor:"+(level-1)))+'</section>';
}
function fundedUnlock(level,points,ready,action){
 const cost=session.floorFee(level);
 return '<button class="primary" data-action="'+action+'" data-check-expansion="'+level+'" '+(ready?"":"disabled")+
  '>Открыть за '+points+' ◆'+(cost?" и "+dollars(cost):"")+'</button>';
}
function unlockPanel(){
 panel("unlock","Этаж 2 · Лаборатория",'<p>Новый этаж, четыре специалиста и отдельные дела. Закрой первые два дела отдела и получи допуск. Сейчас '+money(data.cases.balance)+' ◆.</p>'+campaignSection(2)+floorFunding(2)+
 fundedUnlock(2,P.FLOOR_COST,session.canUnlockLab(),"unlock-confirm")+button("К делам","cases"));
}
function expertPanel(){
 const done=finished("waypoint");
 panel("unlock","Этаж 3 · Центр экспертизы",
  '<p>Здесь появятся эксперт по материалам и реставратор. В новых делах участвуют сотрудники всех трёх этажей.</p>'+
  '<ul class="unlock-list"><li>'+ (done?"✓":"○")+' Закрыть «Маршрут без отметки» в лаборатории</li><li>'+
  (data.cases.balance>=P.EXPERT_COST?"✓":"○")+' Накопить '+P.EXPERT_COST+' ◆ (сейчас '+money(data.cases.balance)+' ◆)</li></ul>'+campaignSection(3)+floorFunding(3)+
  '<div class="actions">'+fundedUnlock(3,P.EXPERT_COST,session.canUnlockExpert(),"expert-confirm")+
  button(data.floorUnlocked<2?"К делам":"В лабораторию",data.floorUnlocked<2?"cases":"floor:2")+'</div>');
}
function expansionPanel(level){
 if(level!==4&&level!==5)return;
 if(level<=data.floorUnlocked)return changeScene(true,level);
 const gate=session.expansionReadiness(level);
 const check=(done,text)=>'<li>'+(done?"✓":"○")+' '+text+'</li>';
 const condition=level===4?"Завершить операцию «Свод»":"Закрыть дело «Эстафета отделов» на 4 этаже";
 const extra=level===5?
  check(gate.senior,"Повысить координатора и логиста до II уровня")+
  check(gate.equipment,"Поставить стол карты в пределах 3 клеток от координатора и логиста"):"";
 panel("unlock",level+" этаж · "+floorTitle(level),
  '<p>'+(level===4?"Координатор и логист распределяют работу между этажами.":"Дирекция открывается, когда отдел координации готов вести проекты всех пяти этажей.")+'</p>'+
  '<ul class="unlock-list">'+check(gate.done,condition)+check(gate.points,"Накопить "+gate.cost+" ◆ (сейчас "+money(data.cases.balance)+" ◆)")+
  extra+'</ul>'+campaignSection(level)+floorFunding(level)+'<div class="actions">'+
  fundedUnlock(level,gate.cost,gate.allowed,"expansion-confirm:"+level)+
  button(level===4?"К штабу":"К делам координации",level===4?"hub:story":gate.previous?"case-floor:4":"expansion:4")+'</div>'+
  (level===5&&gate.previous?'<div class="actions">'+button("К команде отдела","team:4")+'</div>':""));
}

function team(level=teamLevel){
 if(level<1||level>data.floorUnlocked)level=1;
 teamLevel=level;
 const roster=session.roster(),floor=roster[level-1];
 const total=roster.reduce((a,f)=>a+f.people.length,0);
 const tabs=roster.map(({level:n,unlocked,counts,people})=>{
  const label=n+' этаж · '+(unlocked?'Свободны: '+counts.free+' из '+people.length:'Закрыт');
  return '<button data-action="team:'+n+'" aria-label="'+label+'" aria-pressed="'+(level===n)+'" '+(!unlocked?"disabled":"")+'>'+
   '<b>'+n+' эт.</b><small>'+(!unlocked?"🔒":counts.free+'/'+people.length)+'</small></button>';
 }).join("");
 const labels={free:"Свободен",case:"В текущем деле",training:"На обучении"};
 const earnings=P.staffIncome(data.floors[level-1].layout,data.cases);
 const cards=floor.people.map(({item:o,status})=>{
  const tier=P.tier(o),grade=P.grades[tier];
  return '<li><div class="agent-mark grade-'+tier+'">'+["","I","II","III"][tier]+'</div>'+
   '<div><strong>'+P.nameFor(o)+'</strong><small>'+grade.label+' · '+P.xp(o)+' опыта</small>'+
   '<span class="roster-status roster-'+status+'">'+labels[status]+'</span> <small class="staff-earnings">'+dollars(earnings.get(o.id))+'/с</small></div>'+
   button("Открыть","worker:"+level+"-"+o.id)+'</li>';
 }).join("");
 const {counts}=floor;
 panel("team","Команда филиала",'<div class="team-intro roster-summary"><strong>'+total+' в штате</strong>'+
  '<small>На '+level+' этаже: '+counts.free+' свободны · '+counts.case+' в деле · '+counts.training+' на обучении</small>'+
  (isDemo()?'<small>Доход ниже расчётный, в демо не начисляется.</small>':'')+ '</div>'+
  '<nav class="campaign-tabs floor-tabs roster-floors" aria-label="Свободные сотрудники по этажам">'+tabs+'</nav>'+
  (cards?'<ul class="case-journal team-list">'+cards+'</ul>':'<p>На этаже ещё нет сотрудников.</p>')+
  '<div class="actions">'+button("Нанять","hire-floor:"+level,"primary")+button("Обучение","course")+button("В штаб","hub")+'</div>');
}

function workerPanel(level,id){
 const o=session.findWorker(level,id);
 if(!o)return team(level);
 const n=P.tier(o),grade=P.grades[n],next=P.grades[n+1],exp=P.xp(o),onCourse=session.enrolled(level,id),deployed=session.deployed(level,id),price=P.promotionCost(o,level);
 const actual=P.staffIncome(data.floors[level-1].layout,data.cases).get(id);
 let body='<p><strong>'+grade.label+'</strong> · '+level+' этаж · '+(deployed?"Назначен на дело":onCourse?"На обучении":"Свободен для назначения")+'</p>'+
 '<div class="career-metrics"><span><small>'+(isDemo()?"Расчётный доход":"Доход с бонусами")+'</small><strong>'+dollars(actual)+'/с</strong></span>'+
 '<span><small>Скорость этапов</small><strong>'+(grade.speed===100?'Базовая':'−'+(100-grade.speed)+'% времени')+'</strong></span></div>';
 if(next){
  const gain=P.nextPay(data.floors[level-1].layout,data.cases,id);
  const returns=P.payback(price,gain);
  if(gain>0)body+='<p class="upgrade-forecast">Следующий уровень: <strong>+'+dollars(gain)+'/с</strong> к доходу'+
   (!isDemo()&&returns!==null?' · окупится за ≈ '+compactTime(returns)+' при текущих бонусах.':'.')+'</p>';
  const label=deployed?"После закрытия дела":onCourse?"После обучения":isDemo()?"Повысить бесплатно":"Повысить за "+dollars(price);
  body+='<div class="career-progress"><small>До уровня '+next.label+'</small><progress max="'+next.xp+'" value="'+Math.min(next.xp,exp)+'"></progress>'+
   '<p>'+exp+' / '+next.xp+' опыта · −'+(100-next.speed)+'% к базовому времени этапа</p></div>'+
   '<button class="primary" data-action="promote:'+level+'-'+id+'" '+(!isDemo()&&!deployed&&!onCourse&&exp>=next.xp?' data-promotion-price="'+price+'" ':'')+(deployed||onCourse||!isDemo()&&(exp<next.xp||buildBudget()<price)?" disabled":"")+'>'+label+'</button>';
 }else body+='<p>Высшая квалификация. Накоплено опыта: '+exp+'.</p>';
 if(onCourse)body+=button("Посмотреть обучение","course","wallet-help");
 else if(next&&exp<P.grades[3].xp&&!deployed)body+=button("Обучить сотрудника","course:"+level+"-"+id,"wallet-help");
 if(deployed){
  const task=C.resolveFile(data.cases.active.id);
  const stamp=session.officeCase(),working=stamp?.worker?.floor===level&&stamp.worker.id===id;
  body+='<div class="assignment-note"><strong>'+(working?"Сейчас ведёт этап":"Уже участвовал в текущем деле")+
   '</strong><p>'+task.title+'</p>'+button("Открыть дело","case-floor:"+task.level)+'</div>';
 }
 body+='<div class="actions">'+button("Показать рабочее место","locate:"+level+"~"+id,"primary")+button("К команде","team:"+level)+(inside&&floorLevel()===level?button("Перенести стол","edit:"+id)+button("К продаже","sell-preview:"+id+"~worker","wallet-help"):"")+'</div>';
 panel("worker",P.nameFor(o),itemPreview(o.type)+'<p>'+P.purpose(o.type)+'</p>'+body+coachBack());
}
function refreshCourse(){
 if(!sheet.open||sheet.dataset.kind!=="course")return;
 const stay=session.courseInfo(),label=sheet.querySelector("[data-course-clock]"),claim=sheet.querySelector("[data-course-claim]");
 if(!stay||!label||!claim)return;
 const line=stay.remaining?"Осталось "+Math.ceil(stay.remaining/1000)+" с":"Курс окончен";
 if(label.textContent!==line)label.textContent=line;
 claim.disabled=stay.remaining>0;
}
function coursePanel(level,id){
 const inProgress=session.courseInfo();
 if(inProgress){
  panel("course","Обучение сотрудников",'<p><strong>'+P.nameFor(inProgress.worker)+'</strong> · '+inProgress.floor+' этаж</p>'+
   '<p data-course-clock></p><button class="primary" data-action="course-claim" data-course-claim disabled>Получить опыт</button>'+
   '<div class="actions">'+button("Открыть сотрудника","worker:"+inProgress.floor+"-"+inProgress.id)+button("К команде","team:"+inProgress.floor)+'</div>'+coachBack());refreshCourse();return;
 }
 if(!isDemo()&&!data.cases.upgrades.includes("terminal"))return panel("course","Обучение сотрудников",'<p>Сначала открой лабораторию и купи терминал. После этого любую специальность можно развивать при помощи курсов.</p>'+button("К улучшениям","upgrades","primary"));
 const worker=session.findWorker(level,id);
 if(!worker){
  const available=data.floors.flatMap(f=>f.layout.filter(o=>P.catalog[o.type].role&&P.tier(o)<3&&P.xp(o)<P.grades[3].xp&&!session.deployed(f.level,o.id)).map(o=>[f.level,o]));
  panel("course","Обучение сотрудников",'<p>Выбери одного сотрудника. Курс даёт +'+P.COURSE_XP+' опыта, но не даёт очки дел или репутацию.</p>'+
   (available.length?'<div class="case-options">'+available.map(([n,o])=>button(P.nameFor(o)+' · '+n+' этаж',"course:"+n+"-"+o.id)).join("")+'</div>':'<p>Нет свободных сотрудников, которым ещё нужен опыт.</p>')+
   button("К команде","team:"+teamLevel));return;
 }
 const cost=P.tuition(level);
 const duration=isDemo()?"мгновенно":Math.ceil(P.COURSE_MS/1000)+" с";
 panel("course","Курс для сотрудника",'<p><strong>'+P.nameFor(worker)+'</strong> · '+level+' этаж</p>'+
   '<p>Опыт: +'+Math.min(P.COURSE_XP,Math.max(0,P.grades[3].xp-P.xp(worker)))+' · Длительность: '+duration+'. Можно учить одного сотрудника за раз.</p>'+
   '<p>Во время курса сотрудник приносит доход, но его нельзя назначить на дело до получения опыта. Курс продолжится после закрытия игры.</p>'+
   button(isDemo()?"Начать бесплатно":"Начать за "+dollars(cost),"course-start:"+level+"-"+id,"primary",!isDemo()&&buildBudget()<cost)+button("Назад","worker:"+level+"-"+id)+coachBack());
}
function rewardLabel(range){
 return range.min===range.max?money(range.min)+" ◆":money(range.min)+"–"+money(range.max)+" ◆";
}
function pickAssignee(option,c,now){
 const key=session.assignmentKey(c),{people,recommended,floor}=session.assignmentOptions(option,c.definition.level);
 if(people.length<=1)return assign(option.id,recommended?.id,key);
 const command=id=>"assign-worker:"+option.id+"~"+id+"~"+key;
 const count=people.length,range=session.caseForecast(now)?.options.find(o=>o.id===option.id)?.range;
 panel("assign","Кого назначить?",'<p>'+option.title+' · '+floor+' этаж'+(range?' · '+rewardLabel(range)+' за дело':'')+'</p>'+
  '<p>Исполнитель влияет на время, не на награду за этот вариант.</p>'+
  '<div class="recommend-agent"><small>Быстрее всех'+(isDemo()?' в обычном режиме':'')+'</small>'+
   button("Назначить "+P.nameFor(recommended.item)+" · "+timeText(option,recommended.tier),command(recommended.id),"primary")+'</div>'+
  '<details class="other-agents"><summary>Выбрать другого · '+(count-1)+'</summary><div class="case-options">'+
  people.slice(1).map(({item,tier,id})=>button(P.nameFor(item)+' · '+P.grades[tier].label+' · '+timeText(option,tier),
   command(id))).join("")+'</div></details>'+button("Назад к делу","cases"));
}
function timeText(option,tier=1){
 return isDemo()?"Без ожидания":(C.duration(option,data.cases.upgrades,tier)/1000).toLocaleString("ru-RU",{maximumFractionDigits:2})+" с";
}
function assign(option,worker,key){
 try{
  if(session.assign(option,worker,Date.now(),key)){hud();casesPanel();}
  else{casesPanel();toast("Этот этап или исполнитель уже недоступен.");}
 }
 catch{toast("Не удалось сохранить назначение. Обнови страницу.");}
}
function staffed(option,level=3){return session.candidates(option,level).length>0;}
function missingStages(file){
 return file.stages.filter(stage=>!stage.options.some(o=>staffed(o,file.level)));
}
function returnFromCoach(){
 const trail=coachTrail;if(!trail)return;
 coachTrail=null;
 if(trail.kind==="hub"){
  hub(trail.tab);
  if(trail.file){
   const details=sheet.querySelector('[data-case-file="'+CSS.escape(trail.file)+'"] details');
   if(details)details.open=true;
  }
  sheet.scrollTop=trail.scroll;
 }
 else casesPanel();
}
function coachPanel(){
 const t=coachTrail;if(!t)return casesPanel();
 const entries=session.preparation(t.floor,t.role,t.target);
 const roman=["","I","II","III"];
 const actions={
  ready:()=>button("Вернуться к делу","coach-back","primary"),
  training:()=>button("Посмотреть текущий курс","course","primary"),
  promote:w=>button("К повышению","worker:"+w.level+"-"+w.item.id,"primary"),
  course:w=>button("К обучению","course:"+w.level+"-"+w.item.id,"primary"),
  occupied:()=>button("Посмотреть занятый курс","course"),
  terminal:()=>button("К терминалу","upgrades"),
  deployed:()=>button("Открыть текущее дело","coach-back")
 };
 const cards=entries.map((w,i)=>{
  const progress=w.status==="ready"?"Подходит для этапа":isDemo()?"В демо повышение бесплатно":
   (w.missing?"Не хватает "+w.missing+" опыта. ":"Опыт набран. ")+
   (w.status==="training"?"Курс уже оплачен. ":"")+
   (w.courses?"Нужно ещё курсов: "+w.courses+". ":"")+
   (w.cost?"Осталось потратить "+dollars(w.cost)+". ":"")+
   (w.ms?"До цели ≈ "+compactTime(Math.ceil(w.ms/1000))+" при запуске курсов без пауз.":"");
  const hint=w.status==="deployed"?"Сначала закончи текущее дело.":!w.enoughNext&&["promote","course"].includes(w.status)?"На ближайший шаг пока не хватает бюджета.":"";
  return '<li><div><strong>'+P.nameFor(w.item)+'</strong><span>'+roman[w.current]+' → '+roman[w.target]+(i===0&&entries.length>1?' · Ближайший вариант':'')+'</span></div>'+
   '<p>'+progress+'</p>'+(hint?'<small>'+hint+'</small>':"")+actions[w.status](w)+'</li>';
 }).join("");
 const type=Object.keys(P.catalog).find(type=>P.catalog[type].floor===t.floor&&P.catalog[type].role===t.role);
 panel("coach","Подготовка специалиста",'<p><strong>'+roles[t.role]+' · '+t.floor+' этаж · '+roman[t.target]+'</strong></p>'+
  (cards?'<ul class="coach-list">'+cards+'</ul>':'<p>На этаже нет специалиста этой роли.</p>'+
    (type?button("К нужному столу","hire-needed:"+t.floor+"~"+type,"primary"):""))+
  button(t.kind==="hub"?"Назад к требованиям":"Назад к делу","coach-back","wallet-help"));
}
const coachBack=()=>coachTrail?button("К плану подготовки","coach-plan","wallet-help")+button("Назад к делу","coach-back","wallet-help"):"";
function staffLink(o,level){
 const p=staffProgressAction(o,level);
 return button(p.label,p.target,"hire-link");
}
function readiness(file){
 const r=session.readiness(file);
 return '<p class="team-ready">'+(r.missing?'Подготовлено этапов: ':'Команда готова: ')+r.ready+' из '+r.stages.length+
  '</p><ul class="staff-need case-preflight">'+r.stages.map(({stage,staff,ok,duty})=>
  '<li><span><b>'+(ok?'✓':'○')+'</b> '+stage.title+'</span>'+
   (ok?'<small>'+(duty?'Подменит дежурный сотрудник':staff.map(w=>P.nameFor(w.item)).slice(0,3).join(", "))+'</small>':
   '<div>'+stage.options.map(o=>staffLink(o,file.level)).join("")+'</div>')+'</li>').join("")+'</ul>';
}
function fundingHint(file){
 const amount=isDemo()?0:P.caseBudget(file);
 return amount?'<p class="case-funding">В бюджет отдела: от <strong>'+dollars(amount)+'</strong>. За качественное решение до +'+(file.kind==="project"?50:20)+'%.</p>':"";
}
function projectEquipment(file){
 const setup=session.projectSetup(file),info=setup.link||setup.gear,{name,line}=linkMessage(info);
 const action=setup.gear?equipmentAction(info,file.level):
  info.anchor?button("Показать связи","layout-inspect:"+file.level+"-"+setup.kind,"wallet-help"):
  button("К стройке","layout-buy:"+file.level+"-"+(setup.kind==="network"?"utility":"comfort"),"wallet-help");
 return '<div class="project-equipment"><p><b>'+(setup.active?"✓ ":"○ ")+name+'</b> · '+line+'</p>'+
  (setup.active?"":action)+'</div>';
}
function operationCard(file,active){
 const complete=finished(file.id),project=file.kind==="project";
 const ready=project?session.canStartCampaign(file):!missingStages(file).length;
 return '<article class="campaign-card" data-case-file="'+file.id+'"><div class="campaign-card-heading"><h3>'+file.title+'</h3>'+
  '<span>'+(complete?"Закрыто":file.kind==="final"?"Финал":(file.expert?"Экспертный · ":"")+"от "+money(file.reward)+" ◆")+'</span></div>'+
  '<p>'+file.description+'</p>'+(!complete?fundingHint(file):'')+(project&&!complete?projectEquipment(file):'')+
  (complete?"":active===file.id?button("Продолжить","case-floor:"+file.level,"primary"):
   '<details '+(file.kind==="final"?"open":"")+'><summary>Состав команды</summary>'+readiness(file)+'</details>'+
   button(active?"Сначала закончи текущее дело":file.kind==="final"?"Начать операцию":file.kind==="practice"?"Начать практикум":file.kind==="priority"?"Начать особое дело":file.kind==="preparation"?"Взять поручение":file.kind==="procurement"?"Взять заказ":project?"Начать проект":"Взять контракт","operation:"+file.id,"primary",!!active||!ready))+'</article>';
}
function coordinationCard(file,active){
 const info=session.readiness(file),done=finished(file.id);
 if(done)return '<article class="campaign-card coordination-card"><h3>'+file.title+'</h3><p>Проверка этой недели закрыта. Следующая появится в понедельник в 00:00 UTC.</p></article>';
 const routes=file.stages.map(stage=>{
  const [base,extra]=stage.options,advanced=session.candidates(extra,5).length;
  return '<li><div><b>'+base.floor+' этаж</b><small>'+roles[base.role]+' или '+roles[extra.role]+' II+</small></div>'+
   (advanced?'<span>Углублённый вариант готов</span>':staffLink(extra,5))+'</li>';
 }).join("");
 return '<article class="campaign-card coordination-card" data-case-file="'+file.id+'"><div class="campaign-card-heading"><h3>'+file.title+'</h3><span>165–248 ◆</span></div>'+
  '<p>'+file.description+' Пять этажей, по одному исполнителю на этап. Старшие специалисты открывают более тщательные решения.</p>'+
  (active===file.id?button("Продолжить","case-floor:5","primary"):
   '<details '+(info.missing?"open":"")+'><summary>Команда и маршрут</summary>'+readiness(file)+'<ul class="coordination-route">'+routes+'</ul></details>'+
   button(active?"Сначала закончи текущее дело":"Начать проверку","operation:"+file.id,"primary",!!active||!!info.missing))+'</article>';
}
const floorAction=level=>level===2?"unlock":level===3?"expert":"expansion:"+level;
function agendaRoute(agenda){
 if(!agenda)return "";
 const labels={done:"Открыто",today:"В работе",later:"Дальше"};
 return '<section class="campaign-route" aria-label="Маршрут филиала"><div class="campaign-route-heading"><strong>Развитие филиала</strong><small>Этаж '+data.floorUnlocked+' из 5</small></div>'+
  '<ol>'+agenda.route.map(({level,status})=>'<li class="route-'+status+'"><b>'+level+'</b><span>'+floorTitle(level)+'</span><small>'+labels[status]+'</small></li>').join("")+'</ol>'+
  button("Условия "+agenda.target+" этажа",floorAction(agenda.target),"wallet-help")+'</section>';
}
function objectiveCard(agenda){
 const o=agenda?.action||session.nextObjective(),file=o.file;
 let title="",line="",action="";
 const cta=(label,target)=>button(label,target,"primary");
 switch(o.kind){
  case "open-floor":title="Открой "+o.target+" этаж";line="Все условия выполнены. Можно переходить в новый отдел.";action=cta("Открыть отдел",floorAction(o.target));break;
  case "certification":title=file.title;line="Проверка доступна, оборудование и команда готовы.";action=cta("Начать проверку","operation:"+file.id);break;
  case "errand":title=file.title;line="Поручение можно выполнить сейчас: от "+money(file.reward)+" ◆ и "+dollars(P.caseBudget(file))+" в бюджет.";
   action=cta("Взять поручение","operation:"+file.id);break;
  case "claim-training":title="Обучение завершено";line=P.nameFor(o.course.worker)+" может получить опыт и вернуться к работе.";
   action=cta("Получить опыт","course-claim");break;
  case "gear":{
   const g=o.gear;title="Подготовь оборудование";line=g.label+" · "+g.detail;
   action=!g.anchor?cta("К предмету в стройке","equip-floor:"+o.floor+"~"+g.id):
    g.missing.length?g.missing.map(role=>staffLink({role},o.floor)).join(""):equipmentAction(g,o.floor);
   break;
  }
  case "project":title=file.title;line="Команда и оснащение готовы. Выплата от "+dollars(P.caseBudget(file))+".";action=cta("Начать проект","operation:"+file.id);break;
  case "project-setup":title=file.title;line="Подготовь оснащение для крупной выплаты в бюджет.";action=cta("Посмотреть условия","progress-task:"+file.id);break;
  case "procurement":title=file.title;line="Заказ добавит в бюджет от "+dollars(P.caseBudget(file))+".";action=cta("Взять заказ","operation:"+file.id);break;
  case "fund":title="Накопи бюджет на "+o.target+" этаж";line="Доход всех этажей идёт в общий бюджет. Его можно ускорить наймом, обучением и оснащением.";action=cta("Посмотреть бюджет",floorAction(o.target));break;
  case "requirements":title="Проверь оставшиеся условия";line="Доступ к отделу зависит от закрытых дел, очков и подготовки офиса.";
   action=cta("Что ещё нужно",floorAction(o.target));break;
  case "starter":title="Найми первого сотрудника";line="Стол приносит бюджет каждую секунду. Назначай сотрудника на этапы, чтобы он получал опыт.";action=cta("Выбрать рабочее место","hire-floor:1");break;
  case "resume":title=file.title;line="Дело уже начато. Вернись к текущему этапу.";action=cta("Продолжить","case-floor:"+o.floor);break;
  case "case":title=file.title;line=floorTitle(o.floor)+" · награда от "+money(file.reward)+" ◆";action=cta("К делу","case-floor:"+o.floor);break;
  case "recruit":title="Подготовь команду";line="Для дела «"+file.title+"» нужен один из этих сотрудников. Нажми на специальность, чтобы перейти к найму или повышению.";action=o.options.map(option=>staffLink(option,o.floor)).join("");break;
  case "floor2":case "floor3":case "terminal":{
   title=o.kind==="terminal"?"Купи терминал":"Открой "+o.floor+" этаж";
   const short=Math.max(0,o.cost-data.cases.balance);
   line=isDemo()?"В демо бесплатно.":money(o.cost)+" ◆ из наград за дела. "+(short?"Не хватает "+money(short)+" ◆.":"Очков хватает.");
   action=cta(o.kind==="terminal"?"К улучшениям":"К открытию",o.kind==="terminal"?"upgrades":o.kind==="floor2"?"unlock":"expert");break;
  }
  case "expansion":title="Открой "+o.floor+" этаж";line=floorTitle(o.floor)+" · "+o.cost+" ◆";action=cta("К открытию","expansion:"+o.floor);break;
  case "finale":title=file.title;line="Три отдела готовы. Проведи операцию, чтобы открыть еженедельные контракты.";action=cta("Начать операцию","operation:"+file.id);break;
  case "weekly":title=file.title;line="Команда готова. Награда от "+money(file.reward)+" ◆.";action=cta("Взять контракт","operation:"+file.id);break;
  case "priority":title=file.title;line="Особое дело штаба · разовая награда от "+money(file.reward)+" ◆.";action=cta("Открыть особое дело","operation:"+file.id);break;
  case "practice":title=file.title;line="Ежедневный практикум. Награда от "+money(file.reward)+" ◆ и опыт сотрудников.";action=cta("Начать практикум","operation:"+file.id);break;
  default:title="Доступные задания закрыты";line="Новый практикум появится в 00:00 UTC. Очки можно вложить в постоянные проекты.";action=cta("К проектам","upgrades");
 }
 return '<article class="campaign-objective"><small>'+(o.kind==="resume"?"ДЕЛО В РАБОТЕ":agenda&&o.kind!=="plan-visit"?"МОЖНО СЕЙЧАС":"СЛЕДУЮЩИЙ ШАГ")+'</small><h3>'+title+'</h3><p>'+line+'</p><div>'+action+'</div></article>';
}
function headquartersPanel(){
 const h=session.headquarters();
 const labels={
  senior:["Старшие на всех этажах","Подними хотя бы одного действующего сотрудника на каждом этаже до уровня II или III."],
  layout:["Офис, который приносит больше","Активируй хотя бы один бонус планировки на трёх этажах с рабочими местами."],
  special:["Особые дела штаба","Закрой все три особых дела, которые открываются за репутацию."],
  expert:["Экспертная проверка без потерь","Набери 6 из 6 за одну «Экспертную проверку». Засчитывается твой лучший результат."]
 };
 if(!h.unlocked){
  const nextFloor=data.floorUnlocked+1;
  return panel("headquarters","Цели штаба",'<p>Это личные цели после «Годового совета». Они не меняют начисления и не блокируют другие дела.</p>'+
   '<p>'+(h.opened?'Закрой «Годовой совет» на пятом этаже.':'Сначала открой все пять этажей. Сейчас открыто '+data.floorUnlocked+' из 5.')+'</p>'+
   button(h.opened?"К делам дирекции":"К открытию этажа",h.opened?"case-floor:5":nextFloor===2?"unlock":nextFloor===3?"expert":"expansion:"+nextFloor,"primary")+
   button("В штаб","hub:story"));
 }
 const rows=h.goals.map(g=>{
  const [title,hint]=labels[g.id],done=g.done>=g.target;
  const action=g.id==="senior"?[g.floor?"К команде "+g.floor+" этажа":"К команде","team:"+(g.floor||1)]:
   g.id==="layout"?[g.floor?"Бонусы "+g.floor+" этажа":"К бонусам","layout:"+(g.floor||1)]:
   g.id==="special"?["К особым делам","hub:priority"]:["К контрактам","hub:weekly"];
  return '<li class="hq-goal'+(done?' achieved':'')+'"><div class="hq-goal-head"><strong>'+title+'</strong><b>'+
   (done?"✓ Выполнено":g.done+" / "+g.target)+'</b></div><p>'+hint+'</p>'+
   '<progress aria-label="'+title+'" max="'+g.target+'" value="'+Math.min(g.done,g.target)+'"></progress>'+
   (!done?button(...action,"wallet-help"):"")+'</li>';
 }).join("");
 panel("headquarters","Цели штаба",'<div class="hq-goal-summary"><strong>'+h.done+' из '+h.goals.length+' выполнено</strong>'+
  '<small>Считается текущее состояние офиса и уже закрытые дела. Без обязательного сброса или новых списаний.</small></div>'+
  '<ul class="hq-goals">'+rows+'</ul>'+button("В штаб","hub:story"));
}
function hub(tab=hubView){
 if(!["story","weekly","priority"].includes(tab))tab="story";
 hubView=tab;
 const ledger=data.cases,progress=C.storyDone(ledger),final=finished(C.finale.id),rank=P.distinction(ledger),active=ledger.active,
  activeFile=active?C.resolveFile(active.id):null,weekly=C.weekly(ledger),practice=C.daily(ledger),total=C.STORY.length;
 const nextLabel=rank.next?'Следующий статус после '+rank.next+' контрактов.':"Максимальный статус.";
 let body='<div class="campaign-hero"><span class="campaign-kicker">ДИРЕКЦИЯ ЦРУ · КАМПАНИЯ</span><strong>'+rank.title+'</strong>'+
  '<p>'+(final?'+'+rank.bonus+'% к доходу рабочих мест · Закрыто контрактов: '+rank.n+'. '+nextLabel:
   'Доведи работу трёх отделов до общего отчёта. Награда за финал: постоянные +10% к доходу и доступ к контрактам.')+'</p>'+
  '<progress value="'+(progress+Number(final))+'" max="'+(total+1)+'" aria-label="Прогресс кампании"></progress>'+
  '<div class="campaign-meter"><span>'+(isDemo()&&final&&progress<total?'Демо: финал пройден':'Кампания')+'</span><strong>'+(progress+Number(final))+'/'+(total+1)+'</strong></div></div>'+
  '<nav class="campaign-tabs" aria-label="Штаб"><button data-action="hub:story" aria-pressed="'+(tab==="story")+'">Кампания</button>'+
  '<button data-action="hub:weekly" aria-pressed="'+(tab!=="story")+'">Контракты</button>'+button("Команда","team:"+floorLevel())+button("Улучшения","upgrades")+'</nav>';
 if(tab==="story"){
  const h=session.headquarters();
  const agenda=session.campaignAgenda();
  body+=objectiveCard(agenda)+agendaRoute(agenda);
  body+=button("Весь путь филиала","progress-guide","wallet-help");
  if(h.opened)body+='<div class="hq-goal-entry"><div><strong>Цели штаба</strong><small>'+
   (h.unlocked?h.done+' из '+h.goals.length+' выполнено':'После «Годового совета»')+'</small></div>'+
   button("Открыть цели","headquarters")+'</div>';
 }
 if(activeFile&&tab!=="story")body+='<div class="campaign-active"><div><small>В работе</small><strong>'+activeFile.title+'</strong></div>'+
  button("Продолжить","case-floor:"+activeFile.level)+'</div>';
 if(tab!=="story")body+='<nav class="priority-switch" aria-label="Виды контрактов">'+
  '<button data-action="hub:weekly" aria-pressed="'+(tab==="weekly")+'">Регулярные</button>'+
  '<button data-action="hub:priority" aria-pressed="'+(tab==="priority")+'">Особые дела</button></nav>';
 if(tab==="priority"){
  const next=C.priorityFiles.find(f=>!finished(f.id)),value=data.cases.reputation;
  body+='<div class="team-intro"><strong>Репутация штаба: '+value+'</strong><small>За качество закрытых дел. Открывает особые дела и не расходуется.</small>'+
   (next?'<progress max="'+next.milestone+'" value="'+Math.min(next.milestone,value)+'" aria-label="Репутация до следующего дела"></progress>':'')+'</div>';
  if(!C.weeklyEnabled(ledger))body+='<p>Особые дела откроются после операции «Свод».</p>';
  for(const [i,f] of C.priorityFiles.entries()){
   if(C.priorityUnlocked(ledger,f)||finished(f.id)){body+=operationCard(f,active?.id);continue;}
   const prior=C.priorityFiles[i-1];
   const todo=[...(!C.weeklyEnabled(ledger)?["завершить «Свод»"]:[]),
    ...(value<f.milestone?["набрать "+f.milestone+" репутации (сейчас "+value+")"]:[]),
    ...(prior&&!finished(prior.id)?["закрыть «"+prior.title+"»"]:[])];
   body+='<article class="campaign-card locked"><h3>'+f.title+'</h3><p>Чтобы открыть: '+todo.join(" · ")+'.</p><p>Разовая награда от '+money(f.reward)+' ◆.</p></article>';
  }
 }else if(tab==="weekly"){
  if(!C.weeklyEnabled(ledger))body+='<article class="campaign-card"><h3>Откроются после «Свода»</h3><p>Три контракта каждую неделю. Закрывай их, чтобы повышать статус и доход филиала.</p></article>';
  else body+='<p class="campaign-note">Три обычных контракта в неделю. Новый набор в понедельник в 00:00 UTC. Начатый контракт можно завершить позже.</p>'+
    weekly.map(f=>operationCard(f,active?.id)).join("")+(C.expertEnabled(ledger)?"":'<article class="campaign-card locked"><h3>Экспертная проверка</h3><p>Откроется после трёх обычных контрактов. Подготовь старших специалистов первого и третьего этажей.</p></article>');
  const joint=C.coordination(ledger);
  if(joint)body+='<section class="practice-board coordination-board"><h3>Совместная проверка</h3>'+
   '<p>Раз в неделю после «Годового совета». Новый маршрут в понедельник в 00:00 UTC; начатое дело не пропадает. На ранг не влияет.</p>'+
   coordinationCard(joint,active?.id)+'</section>';
  else if(data.floorUnlocked===5)body+='<article class="campaign-card locked"><h3>Совместная проверка</h3><p>Откроется после «Годового совета».</p>'+button("К делам дирекции","case-floor:5")+'</article>';
  if(practice)body+='<section class="practice-board"><h3>Ежедневный практикум</h3>'+
   '<p>Опыт и очки дел без ожидания понедельника. Новый практикум в 00:00 UTC, на статус филиала не влияет.</p>'+
   operationCard(practice,active?.id)+button("Проекты штаба","upgrades")+'</section>';
 }else{
  body+=[1,2,3].map(n=>{
   const files=C.STORY.filter(f=>f.level===n),done=files.filter(f=>finished(f.id)).length,
    next=C.available(ledger,n),open=n<=data.floorUnlocked;
   const move=open?button(done===files.length?"К этажу":"К делам","case-floor:"+n):button("Как открыть",n===2?"unlock":"expert");
   return '<div class="chapter"><span class="chapter-no">0'+n+'</span><div><strong>'+floorTitle(n)+'</strong><small>'+
    done+'/'+files.length+' дел · '+(!open?'Этаж закрыт':next?next.title:done===files.length?"Глава пройдена":"Нужен терминал")+
    '</small></div>'+move+'</div>';
  }).join("");
  body+=final||C.finaleAvailable(ledger)?operationCard(C.finale,active?.id):
   '<article class="campaign-card locked"><h3>Операция «Свод»</h3><p>Закрой все дела трёх отделов: '+progress+' из '+total+'.</p></article>';
  body+='<h3 class="aftercare-title">Расширение штаба</h3><p class="campaign-note">Два самостоятельных отдела после «Свода». Прогресс основной кампании не меняется.</p>'+
   [4,5].map(level=>{
    const f=C.EXPANSION.filter(x=>x.level===level),n=f.filter(x=>finished(x.id)).length,open=level<=data.floorUnlocked;
    return '<div class="chapter"><span class="chapter-no">0'+level+'</span><div><strong>'+floorTitle(level)+'</strong><small>'+
     (open?n+'/'+f.length+' дел':'Закрыт · '+P.expansionCosts[level]+' ◆')+'</small></div>'+
     button(open?'К делам':'Как открыть',open?"case-floor:"+level:"expansion:"+level)+'</div>';
   }).join("");
 }
 panel("hub","Штаб филиала",body+'<div class="perf-link">'+button("Финансы","finance","wallet-help")+button("Резервная копия","backup","wallet-help")+button("Бонусы планировки","layout:"+floorLevel(),"wallet-help")+button("Диагностика 3D","performance","wallet-help")+'</div>');
}
function diagnosticView(){
 const webgl=graphical&&!threeRenderer.getContext().isContextLost();
 return BranchPerformance.reportContext({scene:inside?floorLevel():focus==="investigation"?"city":focus,
  css:[innerWidth,innerHeight],buffer:webgl?[canvas.width,canvas.height]:null,
  pixelRatio:webgl?threeRenderer.getPixelRatio():null,webgl,moving:viewMoves()});
}
function cancelPerformance(reason="замер прерван"){
 if(!perfRun)return;
 clearTimeout(perfTimer);perfRun.cancel(reason);perfRun=null;perfStop.hidden=true;
 perfNotice="Замер не завершён: "+reason+".";
}
function startPerformance(){
 const view=diagnosticView();
 if(!view.webgl||document.hidden||!pageActive)return;
 closeSheet();
 perfNotice="";perfRun=BranchPerformance.reportRun(performance.now(),view);
 perfStop.style.top=Math.round(header.getBoundingClientRect().bottom+6)+"px";perfStop.hidden=false;
 toast("Замер 3D начался. Останься на этой сцене 8 секунд.");
 invalidate();
 perfTimer=setTimeout(()=>{
  if(!perfRun)return;
  perfLast=perfRun.finish(performance.now());
  perfRun=null;perfStop.hidden=true;performancePanel();
 },BranchPerformance.reportSpan);
}
function performancePanel(reveal=false){
 const f=n=>n===null?"—":n.toLocaleString("ru-RU",{maximumFractionDigits:1});
 const view=diagnosticView();
 let body=view.webgl?'<p>Замер длится 8 секунд на текущей сцене. Если закрыть игру или перейти на другой этаж, незаконченный замер отменится.</p>':
  '<p>Здесь WebGL недоступен. Кадры и нагрузка не измерялись.</p>';
 if(perfNotice)body+='<p role="status">'+perfNotice+(perfLast?' Ниже предыдущий завершённый отчёт.':'')+'</p>';
 if(perfLast){
  const r=perfLast,title=typeof r.view.scene==="number"?r.view.scene+" этаж":r.view.scene==="entry"?"Город · вход":r.view.scene==="home"?"Город · пентхаус":"Город";
  body+='<h3>'+title+'</h3><dl class="perf-results">'+
    [['Экран / буфер',r.view.css.join('×')+' / '+r.view.buffer.join('×')],['Масштаб рендера',f(r.view.pixelRatio)+'×'],
    ['Кадров за '+r.ms/1000+' с',r.frames],['Кадров/с',r.fps],['CPU, мс (сред. / пик)',f(r.cpu)+' / '+f(r.peak)],
    ['Макс. пауза между кадрами, мс',r.maxGap],['Вызовов отрисовки',r.calls],['Треугольников',r.triangles]]
     .map(([label,n])=>'<div><dt>'+label+'</dt><dd>'+(typeof n==='string'?n:f(n))+'</dd></div>').join("")+'</dl>';
  if(r.fps===null)body+='<p>Нет непрерывной серии кадров. FPS для статичной сцены не рассчитывается.</p>';
 }
 body+='<p>CPU здесь показывает подготовку и отправку кадра. Это не время GPU и не температура телефона.</p>'+
  (view.webgl?button("Начать замер","performance-start","primary"):"")+
  (perfLast||!view.webgl?button("Скопировать отчёт","performance-copy")+button("Показать текст","performance-text","wallet-help"):"")+button("К штабу","hub")+
  '<small data-perf-copy-status role="status"></small>'+
  '<textarea data-perf-report aria-label="Текст отчёта 3D" readonly '+(reveal?'':'hidden')+'></textarea>';
 panel("performance","Диагностика 3D",body);
 if(reveal){
  const field=sheet.querySelector("[data-perf-report]");
  field.value=BranchPerformance.reportText(perfLast?.view||view,perfLast);
  field.focus();field.select();
 }
}
async function copyPerformance(){
 const view=diagnosticView();
 if(!perfLast&&view.webgl)return;
 const text=BranchPerformance.reportText(perfLast?.view||view,perfLast);
 try{
  await navigator.clipboard.writeText(text);
  const status=sheet.open&&sheet.dataset.kind==="performance"&&sheet.querySelector("[data-perf-copy-status]");
  if(status)status.textContent="Отчёт скопирован.";
 }
 catch{if(sheet.open&&sheet.dataset.kind==="performance")performancePanel(true);}
}
function journal(page=0){
 const all=[...data.cases.completed].reverse(),n=Math.ceil(all.length/20);
 page=Math.max(0,Math.min(n-1,page|0));
 const items=all.slice(page*20,page*20+20).map(r=>{
  const file=C.resolveFile(r.id);
  return '<li><div><strong>'+file.title+'</strong><small>'+(file.kind==="weekly"?"Контракт":file.kind==="practice"?"Практикум":file.kind==="coordination"?"Совместная проверка":file.kind==="priority"?"Особое дело":'Этаж '+file.level)+
   ' · качество '+r.quality+'/'+file.stages.length*2+'</small></div><b>+'+money(r.reward)+' ◆</b></li>';
 }).join("");
 panel("journal","Журнал дел",'<p>Сюжет: '+(C.storyDone(data.cases)+Number(finished(C.finale.id)))+' из '+C.CASES.length+
  '. Контрактов закрыто: '+P.distinction(data.cases).n+'.</p>'+
  (items?'<ul class="case-journal">'+items+'</ul>':'<p>Пока нет закрытых дел.</p>')+
  (n>1?'<div class="actions">'+button("Новее","journal:"+(page-1),"",page===0)+button("Старее","journal:"+(page+1),"",page+1>=n)+'</div>':"")+
  button("Назад к делам","cases"));
}
// Keep the sheet and its controls mounted while an existing stage counts down.
function refreshCaseCountdown(){
 if(!sheet.open||sheet.dataset.kind!=="cases")return;
 const counter=sheet.querySelector("[data-case-countdown]");
 if(!counter)return;
 const c=C.caseView(data.cases,Date.now());
 if(c.phase!=="running"){
  const action=document.activeElement?.dataset.action;
  casesPanel();
  // If the player was using a control, retain it unless the stage removed it.
  if(action){
   const next=[...sheet.querySelectorAll("button:not(:disabled)")].find(b=>b.dataset.action===action)||
    sheet.querySelector(".case-options button:not(:disabled),button[data-action='collect']");
   next?.focus({preventScroll:true});
  }
  return;
 }
 const text=Math.ceil(c.remainingMs/1000)+" с";
 if(counter.textContent!==text)counter.textContent=text;
}
function parallelDesk(){
 const now=Date.now(),active=data.cases.active;
 if(isDemo()||!active)return casesPanel();
 parallelContext={id:active.id,startedAt:active.startedAt};
 const training=session.parallelTraining(now),setup=session.parallelSetup(now),hire=session.parallelHire(now);
 let body='<p>Дело продолжится, пока ты занимаешься офисом. Ни одно действие не списывает деньги без подтверждения.</p>';
 if(training?.kind==="course-offer"){
  body+='<article class="parallel-option"><h3>Обучить свободного сотрудника</h3><p>'+P.nameFor(training.item)+
   ' · +'+training.gain+' опыта · '+dollars(training.price)+'. Другие сотрудники смогут выполнить оставшиеся этапы с тем же качеством.'+
   (training.overlap>0?" До "+compactTime(Math.floor(training.overlap/1000))+" курса пройдёт одновременно с этапом.":"")+'</p>'+
   button("Начать курс за "+dollars(training.price),"parallel-course:"+training.floor+"-"+training.item.id,"primary")+'</article>';
 }else if(training){
  body+='<article class="parallel-option"><h3>'+ (training.kind==="course-claim"?"Курс завершён":"Сотрудник учится")+'</h3><p>'+
   P.nameFor(training.worker)+' · '+(training.remaining?"ещё "+compactTime(Math.ceil(training.remaining/1000)):"можно забрать опыт")+'</p>'+
   button("Открыть обучение","course:"+training.floor+"-"+training.id,"wallet-help")+'</article>';
 }else if(!data.cases.upgrades.includes("terminal")){
  body+='<p class="parallel-note">Курсы откроются после покупки терминала. Пока можно подготовить рабочее место или проверить бонусы.</p>';
 }
 if(setup){
  const info=setup.gear.link||setup.gear.gear,details=linkMessage(info),forecast=Math.round(P.baseIncome(data.floors[setup.floor-1].layout,data.cases)*setup.rate/100);
  body+='<article class="parallel-option"><h3>Подготовить следующий проект</h3><p>'+setup.file.title+' · '+details.name+'. '+details.line+
   (forecast>0?" Бонус связки: около +"+dollars(forecast)+"/с к доходу.":"")+
   (setup.missing?" "+P.catalog[setup.missing].title+" стоит "+dollars(setup.price)+".":"")+'</p>'+
   button(setup.missing?"Найти в стройке":"Проверить связи","parallel-setup","wallet-help")+'</article>';
 }
 if(hire){
  body+='<article class="parallel-option"><h3>Увеличить доход</h3><p>'+P.catalog[hire.type].title+' · '+hire.floor+' этаж · '+dollars(hire.price)+
   '. Примерно +'+dollars(hire.gain)+'/с при свободной позиции, окупаемость '+compactTime(hire.payback)+'.</p>'+
   button("Посмотреть рабочее место","parallel-hire","wallet-help")+'</article>';
 }else{
  body+='<article class="parallel-option"><h3>Проверить бюджет</h3><p>'+dollars(data.budget)+' в бюджете · '+dollars(payroll())+'/с сейчас.</p>'+
   button("Доход по этажам","finance","wallet-help")+'</article>';
 }
 panel("parallel","Пока команда работает",body);
}
function parallelBuild(quote,type,category){
 const file=C.caseView(data.cases,Date.now()).definition;
 if(!quote||!file)return parallelDesk();
 buildTrail={source:"cases",from:file.level,fromInside:true,floor:quote.floor,needed:type,scroll:0};
 changeScene(true,quote.floor);
 if(inside&&floorLevel()===quote.floor)shop(category);
}
function casesPanel(){
 const ledger=data.cases,level=floorLevel(),now=Date.now(),c=C.caseView(ledger,now),file=c.definition||C.available(ledger,level);
 let body='<div class="case-summary"><strong>'+money(ledger.balance)+' ◆</strong><div>'+
  button("Журнал","journal","case-journal-button")+button("Штаб","hub","case-journal-button")+'</div></div>';
 if(c.definition&&c.definition.level!==level){
  body+='<p>Дело «'+file.title+'» в работе на этаже '+file.level+'.</p>'+button("К делу →","case-floor:"+file.level,"primary");
  panel("cases","Дела · этаж "+level,body);
  return;
 }
 if(!file)body+=level===2&&!ledger.upgrades.includes("terminal")&&finished("signal")?"<p>Следующее дело откроется после покупки терминала.</p>":"<p>Все доступные дела этого этажа закрыты.</p>";
 else{
  const total=file.stages.length,step=c.phase==="ready"?total:c.stageIndex+1;
  body+='<h2>'+file.title+'</h2><p>'+(c.definition?'Этап '+step+' из '+total+' · '+c.stageTitle:file.description)+'</p>';
  if(c.phase==="none"){
   const short=level>=2&&!P.income(data.floor.layout);
   if(short)body+='<p>Поставьте хотя бы один рабочий стол на этом этаже.</p>';
   body+='<details class="case-preflight-sheet" '+(session.readiness(file).missing?"open":"")+'><summary>Готовность команды</summary>'+readiness(file)+'</details>';
   body+=fundingHint(file)+button("Начать дело","start:"+file.id,"primary",short);
  }
  if(c.phase==="running"){
   const w=c.activeWorker&&session.findWorker(c.activeWorker.floor,c.activeWorker.id);
   body+='<p>'+c.activeTask.title+' · <span data-case-countdown>'+Math.ceil(c.remainingMs/1000)+' с</span>'+(w?'<br>'+P.nameFor(w):'')+'</p>'+
    (!isDemo()?'<div class="case-parallel-call">'+button("Пока команда работает","parallel-open","wallet-help")+'</div>':'');
  }
  if(c.phase==="choose"){
   const forecast=session.caseForecast(now);
   if(forecast.options.some(o=>o.available)){
    body+='<p class="case-reward-note">'+(forecast.missing?"Итог пока не рассчитать: для следующих этапов не хватает команды.":
     forecast.conditional?"Прогноз за всё дело при нынешней команде. Итог зависит от следующих решений.":"За всё дело. Выбор ниже определит точную награду.")+'</p>';
   }
   body+='<div class="case-options">';
   for(const [i,option] of c.options.entries()){
    const quote=forecast.options[i],short=!quote.available,{floor:n,people,recommended,training}=session.assignmentOptions(option,level),
     detail=people.length>1?people.length+" на выбор":recommended?P.nameFor(recommended.item):short?roles[option.role]:"Дежурный сотрудник";
    body+='<button '+(short?"disabled":"")+' data-action="assign-pick:'+option.id+'~'+session.assignmentKey(c)+'"><strong>'+option.title+'</strong><small>'+
    detail+' · '+n+' эт.'+(short?(training?' · на обучении':' · нужен специалист'+(option.minTier===3?' III':option.minTier===2?' II+':'')):
    ' · '+(people.length>1&&!isDemo()?'от ':'')+timeText(option,recommended?.tier)+(quote.range?'':' · +'+option.quality+' к качеству'))+'</small>'+
    (quote.range?'<span class="case-reward-tag">'+(file.kind==="project"?dollars(quote.range.minBudget)+(quote.range.minBudget===quote.range.maxBudget?"":"–"+dollars(quote.range.maxBudget)):' '+rewardLabel(quote.range))+' <small>за дело</small></span>':'')+'</button>';
   }
   body+='</div>';
   if(forecast.options.every(option=>!option.available)){
    body+='<p>На этот этап нужен сотрудник. Дело сохранится, пока ты строишь.</p><div class="case-options">'+
      c.options.map(option=>staffLink(option,level)).join("")+'</div>';
   }
  }
  if(c.phase==="ready"){
   const funded=isDemo()?0:Math.min(P.maxBudget-buildBudget(),P.caseBudget(file,c.payout.quality));
   if(funded)body+='<p class="case-funding">Бюджет отдела: <strong>+'+dollars(funded)+'</strong></p>';
   body+=button("Получить "+c.payout.reward+" ◆","collect","primary");
  }
 }
 if(c.definition)body+='<div class="case-secondary">'+button("Оставить дело","abandon","wallet-help")+'</div>';
 if(!ledger.active&&level<5){
  const next=session.campaignGate(level+1,now),f=C.preparations[level-1];
  if(session.canStartCampaign(f,now)&&!finished(f.id))body+=operationCard(f,null);
  const project=session.fundingProject(level),order=session.fundingOrder(level);
  if(project)body+=operationCard(project,null);
  if(order)body+='<details><summary>Дополнительный заказ</summary>'+operationCard(order,null)+'</details>';
  if(next&&level>1)body+=button("Подготовка "+(level+1)+" этажа",level===2?"expert":"expansion:"+(level+1),"wallet-help");
 }
 if(data.floorUnlocked===1&&!ledger.active)body+=button("Этаж 2 · "+P.FLOOR_COST+" ◆","unlock");
 if(data.floorUnlocked>=2&&!ledger.upgrades.includes("terminal")&&!ledger.active&&level===2&&!file)body+=button(isDemo()?"Забрать бесплатный терминал":"Купить терминал","upgrades","primary");
 if(level===2&&finished("waypoint")&&data.floorUnlocked===2&&!ledger.active)body+=button("Этаж 3 · "+P.EXPERT_COST+" ◆","expert","primary");
 if(!ledger.active&&[3,4].includes(data.floorUnlocked)&&finished(P.floorRequirement[data.floorUnlocked+1]))
  body+=button("Этаж "+(data.floorUnlocked+1)+" · "+P.expansionCosts[data.floorUnlocked+1]+" ◆","expansion:"+(data.floorUnlocked+1),"primary");
 panel("cases","Дела · этаж "+level,body);
}
document.addEventListener("click",event=>{
 const action=event.target.closest("button")?.dataset.action;
 if(!action)return;
 const [name,arg]=action.split(":");
 switch(name){
  case "floor":return changeScene(true,+arg||1);
  case "door-entry":if(!inside&&focus!=="home")return enterFirstFloor();return;
  case "progress-guide":return progressGuide();
  case "progress-task":{
   const file=C.resolveFile(arg);
   if(!file||!["certification","preparation","procurement","project"].includes(file.kind))return;
   if(file.kind==="project")return panel("progress-task","Проект отдела",operationCard(file,data.cases.active?.id));
   if(!session.canStartCampaign(file))return hub("story");
   return panel("progress-task",file.title,'<p>'+file.description+'</p>'+fundingHint(file)+readiness(file)+button(file.kind==="certification"?"Начать проверку":"Взять поручение","operation:"+file.id,"primary"));
  }
  case "intro":return introPanel(+arg||0);
  case "intro-skip":rememberIntro();return closeSheet();
  case "intro-start":{
   const start=introAuto;rememberIntro();
   return start?hireFromPanel(1,"sysadmin"):progressGuide();
  }
  case "camera-home":officePose=navigation.base();return applyOfficePose();
  case "cell":return pickFlat(+arg);
  case "parallel-open":return parallelDesk();
  case "parallel-return":{
   const file=C.caseView(data.cases,Date.now()).definition;
   parallelContext=null;buildTrail=null;coachTrail=null;
   if(file){changeScene(true,file.level);return casesPanel();}
   return closeSheet();
  }
  case "parallel-course":{
   const [level,id]=(arg||"").split("-").map(Number);
   try{if(session.beginParallelCourse(level,id)){hud();return coursePanel(level,id);}
    parallelDesk();toast("Сотрудник уже нужен для дела или недоступен.");}
   catch{toast("Не удалось сохранить обучение.");}
   return;
  }
  case "parallel-setup":{
   const next=session.parallelSetup();
   if(!next)return parallelDesk();
   if(next.missing){
    const type=next.missing,entry=P.catalog[type];
    return parallelBuild(next,type,entry.section||(type==="server"?"utility":"comfort"));
   }
   changeScene(true,next.floor);layoutInspector=next.gear.kind;hud();
   return layoutPanel(next.floor);
  }
  case "parallel-hire":{
   const hire=session.parallelHire();
   return hire?parallelBuild(hire,hire.type,"jobs"):parallelDesk();
  }
  case "case-floor":parallelContext=null;buildTrail=null;coachTrail=null;changeScene(true,+arg);return casesPanel();
  case "hire-floor":return hireFromPanel(+arg);
  case "hire-needed":{
   const [floor,type]=(arg||"").split("~");
   if(!P.catalog[type]||P.catalog[type].floor!==+floor||+floor>data.floorUnlocked)return;
   return hireFromPanel(+floor,type);
  }
  case "build-back":return returnFromBuild();
  case "hub":buildTrail=null;coachTrail=null;return hub(arg);
  case "headquarters":return headquartersPanel();
  case "performance":return performancePanel();
  case "performance-start":return startPerformance();
  case "performance-stop":cancelPerformance("остановлено вручную");return performancePanel();
  case "performance-copy":return copyPerformance();
  case "performance-text":return performancePanel(true);
  case "team":return team(+arg||teamLevel);
  case "coach":{
   const [floor,role,target]=(arg||"").split("~");
   if(!roles[role]||![2,3].includes(+target)||+floor<1||+floor>data.floorUnlocked)return;
   coachTrail={floor:+floor,role,target:+target,kind:sheet.dataset.kind==="hub"?"hub":"cases",tab:hubView,scroll:sheet.scrollTop,file:event.target.closest("[data-case-file]")?.dataset.caseFile};
   return coachPanel();
  }
  case "coach-back":return returnFromCoach();
  case "coach-plan":return coachPanel();
  case "course":{
   const [level,id]=(arg||"").split("-").map(Number);return coursePanel(level,id);
  }
  case "course-start":{
   const [level,id]=arg.split("-").map(Number);
   try{if(session.beginCourse(level,id)){hud();coursePanel(level,id);}else toast("Этот курс сейчас недоступен.");}
   catch{toast("Не удалось сохранить обучение.");}
   return;
  }
  case "course-claim":{
   try{const result=session.finishCourse();if(result){hud();if(coachTrail)coachPanel();else workerPanel(result.floor,result.id);toast("Обучение завершено · +"+result.xp+" опыта");}}
   catch{toast("Не удалось сохранить опыт.");}
   return;
  }
  case "worker":{
   const [level,id]=arg.split("-").map(Number);return workerPanel(level,id);
  }
  case "promote":{
   const [level,id]=arg.split("-").map(Number);
   try{
    if(session.promote(level,id)){
     if(inside&&graphical&&floorLevel()===level)room.rebuild(data.floor.layout,null,level);
     hud();if(coachTrail)coachPanel();else workerPanel(level,id);toast("Сотрудник повышен");
    }
   }catch{toast("Не удалось сохранить повышение. Обнови страницу.");}
   return;
  }
  case "assign-pick":{
   const [id,...parts]=arg.split("~"),key=parts.join("~"),now=Date.now(),c=C.caseView(data.cases,now),o=c.options?.find(o=>o.id===id);
   if(c.phase==="choose"&&c.definition.level===floorLevel()&&key===session.assignmentKey(c)&&session.canAssign(o))return pickAssignee(o,c,now);
   return casesPanel();
  }
  case "assign-worker":{
   const [id,worker,...parts]=arg.split("~");return assign(id,+worker,parts.join("~"));
  }
  case "operation":{
   const file=C.resolveFile(arg);
   if(!file?.kind||missingStages(file).length)return hub(file?.kind==="coordination"?"weekly":undefined);
   if(["certification","preparation","procurement","project"].includes(file.kind)&&!session.canStartCampaign(file))return;
   const result=C.startOperation(data.cases,arg);
   if(!result.ok){toast("Это задание уже недоступно.");return hub();}
   if(save(data.floor,result.state)){changeScene(true,file.level);casesPanel();}
   return;
  }
  case "unlock":return unlockPanel();
  case "demo-toggle":return isDemo()?switchMode():demoPanel();
  case "demo-confirm":return switchMode();
  case "upgrades":return upgradesPanel();
  case "buy-upgrade":{
   const result=C.purchaseUpgrade(data.cases,arg);
   if(result.ok&&save(data.floor,result.state)){hud();upgradesPanel();toast("Улучшение активно");}
   return;
  }
  case "abandon":return panel("abandon","Оставить дело?",'<p>Награда не начислится. Это дело можно начать заново; закрытые дела и очки сохранятся.</p>'+button("Оставить","abandon-confirm","danger")+button("Назад","cases"));
  case "abandon-confirm":{
   const result=C.abandonCase(data.cases);
   if(result.ok&&save(data.floor,result.state)){hud();casesPanel();}
   return;
  }
  case "journal":return journal(+arg||0);
  case "expert":return expertPanel();
  case "expansion":return expansionPanel(+arg);
  case "expansion-confirm":{
   const level=+arg;
   try{if(session.unlockExpansion(level))changeScene(true,level);}
   catch{toast("Не удалось сохранить новый этаж.");}
   return;
  }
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
  case "starter":if(session.entryObjective()?.kind==="starter")return shop("jobs");return casesPanel();
  case "shop":return shop();
  case "sample":{
   if(!session.canFurnishSample())return shop();
   const copy=[2,4].includes(floorLevel())?"Два рабочих места, сервер и растение. Сервер рядом с обоими специалистами даёт +4% к доходу этажа.":"Два рабочих места и лаунж. Диван рядом с растением даёт +6% к доходу этажа.";
   return panel("sample","Пример планировки",'<p>'+copy+'</p><p>Мебель появится только на этом пустом этаже в демо. Её можно переставить или продать.</p>'+
    button("Обставить этаж","sample-confirm","primary")+button("Назад","shop"));
  }
  case "sample-confirm":{
   try{
    if(!session.furnishSample())return shop();
    if(graphical)room.rebuild(data.floor.layout,null,floorLevel());
    finish();toast("Этаж обставлен");
   }catch{toast("Не удалось сохранить планировку. Обнови страницу.");}
   return;
  }
  case "category":return shop(arg);
  case "wallet":return walletPanel();
  case "finance":return financePanel();
  case "backup":resetPrompt=null;return backupPanel();
  case "branch-reset":return resetPanel();
  case "branch-reset-confirm":return confirmReset();
  case "branch-reset-backup":if(!isDemo()&&sheet.dataset.kind==="backup")return showBackup(session.resetBackup());return;
  case "branch-reset-enter":if(!isDemo()&&sheet.dataset.kind==="reset-done")return enterFirstFloor();return;
  case "backup-download":return downloadBackup();
  case "backup-pick":return document.querySelector("#backup-picker")?.click();
  case "backup-previous":return showBackup(session.previousBackup());
  case "backup-confirm":return restoreBackup();
  case "layout":return layoutPanel(+arg||floorLevel());
  case "layout-inspect":{
   const [n,kind]=arg.split("-"),level=+n;
   if(!P.FLOORS.includes(level)||level>data.floorUnlocked||
      !["lounge","network"].includes(kind)&&(!P.isEquipment(kind)||!P.availableOn(kind,level)))return;
   changeScene(true,level);
   if(!inside||floorLevel()!==level)return;
   layoutInspector=kind;officePose=navigation.base();return hud();
  }
  case "layout-inspect-off":layoutInspector=null;return hud();
  case "locate":{const [level,id]=arg.split("~").map(Number);return locateItem(level,id);}
  case "locate-clear":itemLocator=null;return hud();
  case "equip-floor":{
   const [n,type]=arg.split("~"),level=+n;
   if(!P.FLOORS.includes(level)||level>data.floorUnlocked||!P.isEquipment(type)||!P.availableOn(type,level))return;
   const source=sheet.dataset.kind;
   buildTrail=["layout","unlock","hub"].includes(source)?{source,tab:hubView,from:floorLevel(),fromInside:inside,floor:level,needed:type,scroll:sheet.scrollTop}:null;
   changeScene(true,level);
   if(inside&&floorLevel()===level)return shop(P.catalog[type].section);
   return;
  }
  case "layout-buy":{
   const [level,category]=arg.split("-");
   if(!["comfort","utility"].includes(category)||+level>data.floorUnlocked)return;
   changeScene(true,+level);return shop(category);
  }
  case "buy":return edit({type:arg,x:2,y:1.5,rot:0});
  case "cancel":return finish();
  case "move":case "sell":itemLocator=null;mode=name;return hud();
  case "edit":return edit(data.floor.layout.find(o=>o.id===+arg));
  case "sell-preview":{
   const [id,back]=arg.split("~");return salePanel(+id,back==="worker");
  }
  case "object":{const o=data.floor.layout.find(o=>o.id===+arg);if(o)return objectPanel(o);return;}
  case "remove":{
   const id=+arg,quote=session.saleQuote(floorLevel(),id);
   if(sheet.dataset.kind!=="sale"||!quote||quote.blocked)return;
   return commit({action:"sell",id});
  }
  case "confirm":return commit(draft);
  case "rotate":{
   const b=P.bounds(draft);draft.rot=(draft.rot+1)%4;
   snap(draft,b.x*2+b.w-5,b.y*2+b.h-4);return hud();
  }
  case "cases":return casesPanel();
  default:{
   if(!["start","collect"].includes(name))return;
   const c=C.currentCase(data.cases),level=floorLevel();
   if(c.definition&&c.definition.level!==level)return;
   if(name==="start"){
    if(level>=2&&!P.income(data.floor.layout))return;
    const result=C.startCase(data.cases,arg,Date.now(),level);
    if(result.ok&&save(data.floor,result.state)){hud();casesPanel();}
    return;
   }
   let result;
   try{result=session.collect();}
   catch{toast("Не удалось сохранить награду. Обнови страницу.");return;}
   if(!result.ok)return;
   hud();
   const earned=result.gains.length?'<ul class="case-journal case-gains">'+result.gains.map(g=>'<li><strong>'+g.title+
    ' · '+g.floor+' эт.</strong><b>+'+g.xp+' опыта</b></li>').join("")+'</ul>':'';
   const headline='<p><strong>Получено '+money(result.receipt.reward)+' ◆</strong> · +'+result.receipt.reputation+' репутации</p>'+
    (result.credit?'<p class="case-funding">Бюджет отдела: <strong>+'+dollars(result.credit)+'</strong></p>':"");
   if(result.receipt.id===C.finale.id){
    panel("finale","Кампания завершена",'<p>«Свод» подписан. Филиал стал самостоятельным: +10% к доходу, еженедельные контракты открыты.</p>'+
      headline+earned+button("К контрактам","hub:weekly","primary")+button("Команда","team:"+level));
   }else if(["certification","preparation"].includes(c.definition.kind)){
    const file=c.definition,target=file.kind==="certification"?file.target:file.level+1;
    panel("finale",file.kind==="certification"?"Проверка пройдена":"Поручение выполнено",headline+earned+
     button("К открытию этажа",target===2?"unlock":target===3?"expert":"expansion:"+target,"primary")+button("К делам","cases"));
   }else if(result.receipt.id.startsWith("priority-")){
    panel("finale","Особое дело закрыто",headline+earned+
     button("К особым делам","hub:priority","primary")+button("Команда","team:"+level));
   }else if(result.receipt.id.startsWith("practice-")){
    panel("finale","Практикум выполнен",headline+earned+
     button("К проектам штаба","upgrades","primary")+button("К контрактам","hub:weekly"));
   }else if(result.receipt.id.startsWith("weekly-")){
    const rank=P.distinction(data.cases);
    panel("finale","Контракт закрыт",headline+'<p>'+rank.title+(rank.bonus?' · +'+rank.bonus+'% к доходу':'')+'</p>'+
      earned+button("К контрактам","hub:weekly","primary")+button("Команда","team:"+level));
   }else{
    const lab=session.entryObjective()?.kind==="floor2";
    panel("finale","Дело закрыто",headline+earned+
     (lab?button("Подготовить открытие 2 этажа","unlock","primary"):"")+
     button("К делам","cases",lab?"":"primary")+button("Команда","team:"+level));
   }
  }
 }
});
changeScene(false);
