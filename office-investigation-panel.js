(function(root,factory){
 const ui=factory(root);
 if(typeof module==="object"&&module.exports)module.exports=ui;
 else root.OfficeInvestigationPanel=ui;
})(globalThis,function(root){
 "use strict";
 const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 const integer=value=>Math.max(0,Number(value)||0).toLocaleString("ru-RU",{maximumFractionDigits:0});
 function floorMetrics(state){
  return {balance:state.balance,earnings:state.completed.reduce((total,file)=>total+file.reward,0),reputation:state.reputation};
 }
 function create({host,api,models,THREE,read,requirements,mutate,cash,now=()=>Date.now(),onInterior=()=>{},onVisibility=()=>{},backToCity=false}){
  const panel=document.createElement("section");
  panel.id="officeInvestigationPanel";panel.hidden=true;panel.setAttribute("aria-label","ФСБ-офис");
  host.appendChild(panel);
  const number=amount=>esc(integer(amount));
  const price=amount=>esc(cash(amount));
  const openButton='id="investigationEnter" data-investigation-action="enter"';
  let mode="entry",tab=null,timer=0,sceneView=null,lastPhase="",notice="";
  let pending=false,screenGeneration=0;
  function showStatus(text){notice=text||"";const node=panel.querySelector("[data-investigation-status]");if(node){node.textContent=notice;node.hidden=!notice;}}
  function stopTimer(){if(timer){root.clearInterval(timer);timer=0;}}
  function releaseScene(){
   sceneView?.dispose();sceneView=null;
  }
  function hide(){
   if(panel.hidden)return;
   const wasInside=mode==="office";screenGeneration++;
   releaseScene();stopTimer();panel.hidden=true;delete panel.dataset.mode;
   mode="entry";tab=null;notice="";panel.replaceChildren();
   if(wasInside)onInterior(false);
   onVisibility(false);
  }
  function open(){
   if(!panel.hidden&&mode==="office")return true;
   mode="entry";panel.hidden=false;panel.dataset.mode=mode;tab=null;notice="";
   render();onVisibility(true);return true;
  }
  function openFloor(){
   if(!panel.hidden&&mode==="office")return true;
   if(!api.normalizeState(read()).unlocked)return open();
   panel.hidden=false;tab=null;onVisibility(true);inside();return true;
  }
  function entry(state){
   const req=requirements();
   const gate=api.eligibility(state,req);
   const canPurchase=!!(gate?.ok??gate?.eligible??gate?.ready);
   const checks=[["Пентхаус",req.penthouse],["Вся ветка IT",req.fullIT],["Два IT-сотрудника · квалификация III",Number(req.qualifiedStaff)>=2]];
   return '<div class="inv-entry"><header><div class="inv-kicker">КОРПОРАТИВНЫЙ ФИЛИАЛ</div><button type="button" class="inv-close" data-investigation-action="close" aria-label="Закрыть">×</button></header>'+
    '<h2>ФСБ-офис</h2><p>Первый этаж · Управление расследований</p>'+
    (state.unlocked?'<p class="inv-entry-note">Филиал открыт. Его монеты не смешиваются с деньгами башни.</p><button type="button" class="inv-primary" '+openButton+'>Войти в филиал</button>':
    '<ul class="inv-checks">'+checks.map(([label,pass])=>'<li class="'+(pass?'ready':'')+'"><i aria-hidden="true">'+(pass?'✓':'○')+'</i><span>'+esc(label)+'</span></li>').join("")+'</ul>'+
    '<button type="button" class="inv-primary" id="investigationPurchase" data-investigation-action="unlock" '+(!canPurchase?'disabled':'')+'><span>Открыть первый этаж</span><strong>'+price(api.ENTRY_COST)+'</strong></button>'+
    (req.mainBalance<api.ENTRY_COST?'<p class="inv-entry-note">Недостаточно средств в основной кассе.</p>':'')+
    '<p class="inv-entry-note">Этаж оплачивается из кассы башни. Баланс филиала начнётся с нуля.</p>')+
    '<p role="status" data-investigation-status hidden></p></div>';
  }
  function caseList(state){
   return '<div class="inv-case-list">'+api.CASES.map((file,index)=>{
    const count=state.completed?.length||0,completed=index<count,locked=index>count;
    return '<article class="inv-record"><header><b>'+esc(file.title)+'</b><span>'+number(file.reward)+' <i aria-hidden="true">◈</i></span></header><p>'+esc(file.description)+'</p><button type="button" data-investigation-action="start" data-id="'+esc(file.id)+'" '+(completed||locked?"disabled":"")+'>'+(completed?"Дело закрыто":locked?"После предыдущего дела":"Принять дело")+'</button></article>';
   }).join("")+'</div>';
  }
  function activeCase(info,state){
   const file=info.definition,stage=Number(info.stage)||0,total=Number(info.stageCount)||file.stages?.length||1;
   const heading='<div class="inv-active-title"><div><small>АКТИВНОЕ ДЕЛО</small><h3>'+esc(file.title)+'</h3></div><b>'+(Math.min(total,stage+1))+' / '+total+'</b></div>';
   const stageText=info.stageTitle||file.stages?.[stage]?.title||"";
   const top=heading+(stageText?'<p>'+esc(stageText)+'</p>':'');
   if(info.phase==="ready")return '<article class="inv-record">'+top+'<p>Досье готово к сдаче.</p><p><span>Качество досье:</span> '+number(info.quality)+'/4 · <span>Награда:</span> '+number(info.payout?.reward)+' ◈</p><button class="inv-primary" type="button" data-investigation-action="collect" id="investigationCollect">Сдать дело</button></article>';
   if(info.phase==="running"){
    const label=info.activeTask?.label||info.activeTask?.title||"";
    return '<article class="inv-record">'+top+(label?'<p>'+esc(label)+'</p>':'')+'<div class="inv-running"><span>В работе</span><b data-investigation-timer>'+number(Math.ceil((info.remainingMs||0)/1000))+' '+esc("сек.")+'</b></div></article>';
   }
   return '<article class="inv-record">'+top+'<div class="inv-task-list">'+(info.options||[]).map(option=>{
    const role=api.ROLES[option.role]||{};
    const label=option.label||option.title||option.name||role.name||option.id;
    const desc=option.description||option.copy||"";
    return '<button type="button" data-investigation-action="assign" data-id="'+esc(option.id)+'"><span>'+esc(label)+'</span><small>'+esc(role.icon||"◈")+' '+esc(role.name)+'</small><b>'+number(Math.ceil(option.durationMs/1000))+' '+esc("сек.")+' · '+esc("качество")+' +'+number(option.quality)+'</b>'+
     (desc?'<small>'+esc(desc)+'</small>':'')+'</button>';
   }).join("")+'</div></article>';
  }
  function supplies(state){
   const upgrades=Array.isArray(api.UPGRADES)?api.UPGRADES:Object.values(api.UPGRADES||{});
   return '<div class="inv-case-list">'+upgrades.map(item=>{
    const owned=Boolean(state.upgrades?.[item.id]||(Array.isArray(state.upgrades)&&state.upgrades.includes(item.id)));
    return '<article class="inv-record"><header><b>'+esc(item.name)+'</b><span>'+number(item.cost)+' <i aria-hidden="true">◈</i></span></header><p>'+esc(item.description)+'</p><button data-investigation-action="upgrade" data-id="'+esc(item.id)+'" type="button" '+(owned||state.balance<item.cost?"disabled":"")+'>'+(owned?"Установлено":"Купить за монеты филиала")+'</button></article>';
   }).join("")+'</div>';
  }
  function office(){
   return `<div class="inv-office">
    <div class="inv-scene" data-investigation-scene>
     <div class="inv-sky" aria-hidden="true"></div>
     <p class="inv-scene-fallback">Рабочие места филиала</p>
    </div>
    <header class="inv-hud">
     <div class="inv-office-header">
      <button type="button" class="inv-back" data-investigation-action="back"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>${backToCity?"Город":"К зданию"}</button>
      <h2>ФСБ-офис</h2><span class="inv-floor">Этаж 1</span>
     </div>
     <div class="inv-balances">
      <div><span>Монеты филиала</span><strong>◈ <b id="investigationBalance"></b></strong></div>
      <div><span>Доход по делам</span><strong>◈ <b id="investigationEarned"></b></strong></div>
      <div><span>Репутация</span><strong><b id="investigationReputation"></b> ★</strong></div>
     </div>
    </header>
    <div class="inv-space" aria-hidden="true"></div>
    <div class="inv-shade" data-investigation-action="dismiss" hidden></div>
    <section id="investigationSheet" aria-labelledby="investigationSheetTitle" hidden>
     <div class="inv-sheet-head"><h3 id="investigationSheetTitle"></h3><button type="button" class="inv-close" data-investigation-action="dismiss" aria-label="Закрыть">×</button></div>
     <p role="status" data-investigation-status hidden></p>
     <div class="inv-content"></div>
    </section>
    <nav class="inv-tabs" aria-label="Филиал">
     <button data-investigation-action="tab" data-id="cases" aria-controls="investigationSheet" aria-expanded="false" type="button">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 19V5h7l2 3h9v11H3Zm0-8h18"/></svg>Дела
     </button>
     <button data-investigation-action="tab" data-id="supplies" aria-controls="investigationSheet" aria-expanded="false" type="button">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m3 7 9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10m-5-17 9 5"/></svg>Оснащение
     </button>
    </nav>
   </div>`;
  }
  function updateOffice(state){
   const stats=floorMetrics(state);
   panel.querySelector("#investigationBalance").textContent=integer(stats.balance);
   panel.querySelector("#investigationEarned").textContent=integer(stats.earnings);
   panel.querySelector("#investigationReputation").textContent=integer(stats.reputation);
   const info=api.currentCase(state,now());
   lastPhase=info.phase;
   const sheet=panel.querySelector("#investigationSheet");
   sheet.hidden=panel.querySelector(".inv-shade").hidden=!tab;
   for(const button of panel.querySelectorAll(".inv-tabs button")){
    button.setAttribute("aria-expanded",String(button.dataset.id===tab));
    if(button.dataset.id==="cases")button.dataset.phase=lastPhase;
   }
   if(!tab){panel.querySelector(".inv-content").replaceChildren();return;}
   panel.querySelector("#investigationSheetTitle").textContent=tab==="supplies"?"Оснащение":"Дела";
   const content=panel.querySelector(".inv-content");
   content.innerHTML=tab==="supplies"?supplies(state):lastPhase==="none"?caseList(state):activeCase(info,state);
   content.scrollTop=0;
  }
  function dismiss(){
   if(!tab)return;
   const trigger=panel.querySelector('.inv-tabs [aria-expanded="true"]');
   tab=null;notice="";render();
   trigger?.focus({preventScroll:true});
  }
  function attachScene(){
   const slot=panel.querySelector("[data-investigation-scene]");
   if(!slot||!models||!THREE)return;
   const space=panel.querySelector(".inv-space"),sky=slot.querySelector(".inv-sky");
   const resources=new Set();
   let renderer,observer;
   function dispose(){
    observer?.disconnect();
    if(draw)root.removeEventListener?.("resize",draw);
    for(const item of resources)item.dispose();
    renderer?.dispose();renderer?.forceContextLoss?.();renderer?.domElement?.remove();
    sky.replaceChildren();
   }
   let draw;
   try{
    const light=typeof OfficeLight!=="undefined"?OfficeLight:null;
    const scene=new THREE.Scene(),art=models.createInterior(THREE,light);
    scene.add(art);
    // Use the same skyline, palette and isometric angle as the main office.
    const palette=light?.atmosphere(0,false);
    light?.backdrop(sky,0,false);
    scene.add(new THREE.AmbientLight(palette?.ambient??0xe7efff,palette?.ambientI??.9));
    scene.add(new THREE.HemisphereLight(0xdde9f5,0x35414b,.58));
    const key=new THREE.DirectionalLight(palette?.key??0xffe1b4,palette?.keyI??1.85);
    key.position.set(-9,18,11);scene.add(key);
    const fill=new THREE.DirectionalLight(palette?.fill??0xb4dcff,palette?.fillI??.74);
    fill.position.set(12,9,-10);scene.add(fill);
    const camera=new THREE.OrthographicCamera(-7,7,5,-5,.1,80);
    camera.position.set(15,15,15);camera.lookAt(0,0,0);
    camera.updateMatrixWorld(true);art.updateMatrixWorld(true);
    const point=new THREE.Vector3(),view=new THREE.Matrix4(),framing=new THREE.Box3();
    art.traverse(n=>{
     if(!n.isMesh)return;
     resources.add(n.geometry);resources.add(n.material);
     if(n.material.map)resources.add(n.material.map);
     if(n.isInstancedMesh){resources.add(n);return;}
     const position=n.geometry.getAttribute("position");
     view.multiplyMatrices(camera.matrixWorldInverse,n.matrixWorld);
     for(let i=0;i<position.count;i++)framing.expandByPoint(point.fromBufferAttribute(position,i).applyMatrix4(view));
    });
    const center=framing.getCenter(new THREE.Vector3()),size=framing.getSize(new THREE.Vector3());
    renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    renderer.setPixelRatio(Math.min(2,root.devicePixelRatio||1));
    renderer.domElement.className="inv-scene-canvas";renderer.domElement.setAttribute("aria-hidden","true");
    slot.append(renderer.domElement);
    draw=()=>{
     const w=slot.clientWidth,h=slot.clientHeight;
     if(!w||!h||!space.clientHeight)return;
     // Fit between the safe inset HUD and dock. Sheets overlay this area without moving the camera.
     const unit=Math.max(size.x/Math.max(1,space.clientWidth-6),size.y/Math.max(1,space.clientHeight-12));
     const my=center.y+(space.offsetTop+space.clientHeight/2-h/2)*unit;
     camera.left=center.x-w*unit/2;camera.right=center.x+w*unit/2;
     camera.bottom=my-h*unit/2;camera.top=my+h*unit/2;
     camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);
    };
    if(root.ResizeObserver){observer=new root.ResizeObserver(draw);observer.observe(space);}
    else root.addEventListener?.("resize",draw);
    draw();sceneView={dispose};
   }catch(error){
    dispose();root.console?.warn("Branch scene unavailable",error);
   }
  }
  function render(){
   const state=api.normalizeState(read());
   if(mode==="office"){
    if(!panel.querySelector(".inv-office")){
     panel.innerHTML=office();attachScene();
    }
    updateOffice(state);
   }else panel.innerHTML=entry(state);
   showStatus(notice);
  }
  function step(){
   if(panel.hidden||mode!=="office")return;
   const info=api.currentCase(api.normalizeState(read()),now());
   const phase=info?.phase||"none";
   if(phase!==lastPhase){render();return;}
   if(tab!=="cases")return;
   const count=panel.querySelector("[data-investigation-timer]");
   if(count&&phase==="running"){
    const ss=number(Math.ceil((info.remainingMs||0)/1000))+" "+esc("сек.");
    if((root.OfficeI18n?.sourceText(count)??count.textContent)!==ss)count.textContent=ss;
   }
  }
  function inside(){
   if(!api.normalizeState(read()).unlocked)return;
   mode="office";tab=null;panel.dataset.mode=mode;notice="";onInterior(true);render();
   stopTimer();timer=root.setInterval(step,500);
  }
  panel.addEventListener("keydown",event=>{
   if(event.key==="Escape"&&tab){event.preventDefault();dismiss();}
  });
  panel.addEventListener("click",async event=>{
   const button=event.target.closest("[data-investigation-action]");
   if(!button||button.disabled)return;
   const action=button.dataset.investigationAction,id=button.dataset.id;
   if(action==="close"){hide();return;}
   if(action==="back"){if(backToCity){hide();return;}screenGeneration++;releaseScene();stopTimer();mode="entry";panel.dataset.mode=mode;notice="";render();onInterior(false);return;}
   if(action==="enter"){inside();return;}
   if(action==="dismiss"){dismiss();return;}
   if(action==="tab"){
    if(tab===id){dismiss();return;}
    tab=id==="supplies"?"supplies":"cases";notice="";render();return;
   }
   if(pending)return;
   const generation=screenGeneration;
   pending=true;panel.setAttribute("aria-busy","true");button.disabled=true;
   let result;
   try{result=await mutate(action,id);}
   catch{result=null;}
   finally{pending=false;panel.removeAttribute("aria-busy");button.disabled=false;}
   if(panel.hidden||generation!==screenGeneration)return;
   if(!result?.ok){
    render();
    showStatus(result?.reason==="stale"?"Для восстановления баланса перезапустите игру.":"Действие пока недоступно.");
    return;
   }
   notice=action==="collect"?"Дело закрыто. Награда зачислена в филиал.":"";
   if(action==="unlock"){inside();return;}
   render();
  });
  return {open,openFloor,close:hide,isOpen:()=>!panel.hidden,isInterior:()=>!panel.hidden&&mode==="office"};
 }
 return {create,floorMetrics};
});
