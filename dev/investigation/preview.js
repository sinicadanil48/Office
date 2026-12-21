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
const P=BranchPlan,C=OfficeInvestigation,room=BranchRoom.create(T,OfficeLight);
OfficeLight.backdrop(document.querySelector("#sky"),0,false);
let storage,session;
try{storage=localStorage;}catch{}
try{session=P.open(storage,C);}catch{
 sheet.textContent="Сохранение макета недоступно. Исходные данные сохранены. Откройте копию в отдельном профиле браузера.";
 sheet.showModal();
 throw Error("Preview unavailable");
}
const data=session.data,ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.166);
const money=n=>n.toLocaleString("ru-RU");
let inside=false,orbit,focus="investigation",draft=null,mode="",frame=0,last=0,elapsed=0,
 toastTimer,caseTimer,pageActive=true,dirty=true;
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
 room.fit(innerWidth,innerHeight,header.getBoundingClientRect().bottom+6,innerHeight-footer.getBoundingClientRect().bottom+124);
 invalidate();
}
function visibility(){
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
 const title=inside?"ФСБ · 1 этаж":focus==="home"?"Пентхаус":focus==="entry"?"Главный вход":"Управление ФСБ";
 header.innerHTML='<div class="badge">✦</div><div><small>'+(storage?"Локальный макет":"Без сохранения")+'</small><h1>'+title+'</h1></div>'+
  (inside?button("‹ Город","city"):focus==="home"?button("К ФСБ","bureau"):button("Пентхаус","home"));
 if(!inside){
  footer.innerHTML='<p>'+(focus==="home"?"Главная башня · 5 этажей":"Нажмите на двери, чтобы войти в офис")+'</p><div class="actions">'+
   (focus==="home"?button("К управлению ФСБ","bureau","primary"):
   button(focus==="entry"?"Вся башня":"Ко входу",focus==="entry"?"bureau":"entry")+button("1 этаж  →","floor","primary"))+'</div>';
 }else if(draft){
  const valid=P.change(data.floor,draft);
  footer.innerHTML='<p><strong>'+P.catalog[draft.type].title+'</strong> · '+(valid?"Выберите клетку":"Нет места или прохода")+'</p><div class="actions">'+
   button("Отмена","cancel")+button("↻ Поворот","rotate")+button(draft.id?"Перенести":"Поставить","confirm","primary",!valid)+'</div>';
  room.mark(draft,!!valid);
 }else{
  footer.innerHTML=mode?'<p>Нажмите на объект, чтобы '+(mode==="sell"?"продать":"перенести")+' его</p><div class="actions">'+button("Отмена","cancel")+'</div>':
   '<div class="stats"><div><span>Бюджет филиала</span>'+money(data.floor.budget)+' ₽</div><div><span>За дела</span>'+money(data.cases.balance)+' ◆</div>'+
   button("Дела","cases")+'</div><div class="actions">'+button("Перенести","move")+button("Строить","shop","primary")+button("Продать","sell")+'</div>';
 }
 resize();
}
function selectCity(view){
 focus=view;
 orbit.select(view==="home"?view:"property:"+view);
 hud();
}
function changeScene(enter){
 stop();notice.hidden=true;
 inside=enter;mode="";draft=null;
 threeRenderer.toneMappingExposure=inside?1.12:1.03;
 if(inside){
  orbit.dispose();orbit=null;
  room.mark(null);room.rebuild(data.floor.layout);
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
  room.rebuild(next.layout,event.action==="buy"?next.serial:null);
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
 clearTimeout(caseTimer);sheet.close();invalidate();
}
sheet.addEventListener("close",()=>{clearTimeout(caseTimer);invalidate();});
sheet.addEventListener("pointerdown",e=>{if(e.target===sheet&&e.clientY<sheet.getBoundingClientRect().top)closeSheet();});
function shop(){
 const {layout,budget}=data.floor;
 panel("shop","Строить",'<p>Бюджет филиала · '+money(budget)+' ₽<br>Сотрудник приходит вместе со столом.</p><div class="shop">'+
  Object.entries(P.catalog).map(([type,item])=>{
   const price=P.cost(layout,type),b=P.bounds({type});
   return button(item.title+'<span>'+money(price)+' ₽ · '+b.w*2+'×'+b.h*2+'</span>',"buy:"+type,"",price>budget);
  }).join("")+'</div>');
}
function casesPanel(){
 const ledger=data.cases,c=C.currentCase(ledger),file=c.definition||C.CASES[ledger.completed.length];
 let body='<p>Репутация '+ledger.reputation+' · Награды '+money(ledger.balance)+' ◆</p>';
 if(!file)body+="Все дела закрыты";
 else{
  body+='<h2>'+file.title+'</h2><p>'+(c.definition?c.stageTitle:file.description)+'</p>';
  if(c.phase==="none")body+=button("Начать дело","start:"+file.id,"primary");
  if(c.phase==="running")body+='<p>'+c.activeTask.title+' · '+Math.ceil(c.remainingMs/1000)+' с</p>';
  if(c.phase==="choose")for(const option of c.options)body+=button(option.title+" · "+option.durationMs/1000+" с","assign:"+option.id);
  if(c.phase==="ready")body+=button("Получить "+c.payout.reward+" ◆","collect","primary");
 }
 if(!ledger.upgrades.length&&!ledger.active)body+=button("Терминал · 900 ◆","upgrade","",ledger.balance<900);
 panel("cases","Дела",body);
 if(c.phase==="running")caseTimer=setTimeout(casesPanel,Math.min(1000,c.remainingMs));
}
document.addEventListener("click",event=>{
 const action=event.target.closest("button")?.dataset.action;
 if(!action)return;
 const [name,arg]=action.split(":");
 switch(name){
  case "floor":return changeScene(true);
  case "city":return changeScene(false);
  case "entry":case "home":case "bureau":return selectCity(name==="bureau"?"investigation":name);
  case "close":return closeSheet();
  case "shop":return shop();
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
   const result=({start:()=>C.startCase(data.cases,arg),assign:()=>C.assignTask(data.cases,arg),
    collect:()=>C.collectCase(data.cases),upgrade:()=>C.purchaseUpgrade(data.cases,"terminal")})[name]?.();
   if(result?.ok&&save(data.floor,result.state))casesPanel();
  }
 }
});
changeScene(false);
