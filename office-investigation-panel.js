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
  let mode="entry",tab="cases",timer=0,sceneView=null,lastPhase="",notice="";
  let retainedCanvas=null,pending=false,screenGeneration=0;
  function showStatus(text){notice=text||"";const node=panel.querySelector("[data-investigation-status]");if(node){node.textContent=notice;node.hidden=!notice;}}
  function stopTimer(){if(timer){root.clearInterval(timer);timer=0;}}
  function releaseScene(){
   if(!sceneView){retainedCanvas=null;return;}
   sceneView.dispose();sceneView=null;retainedCanvas=null;
  }
  function hide(){
   if(panel.hidden)return;
   const wasInside=mode==="office";screenGeneration++;
   releaseScene();stopTimer();panel.hidden=true;delete panel.dataset.mode;
   mode="entry";notice="";
   if(wasInside)onInterior(false);
   onVisibility(false);
  }
  function open(){
   if(!panel.hidden&&mode==="office")return true;
   mode="entry";panel.hidden=false;panel.dataset.mode=mode;tab="cases";notice="";
   render();onVisibility(true);return true;
  }
  function openFloor(){
   if(!panel.hidden&&mode==="office")return true;
   if(!api.normalizeState(read()).unlocked)return open();
   panel.hidden=false;tab="cases";onVisibility(true);inside();return true;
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
    return '<button type="button" data-investigation-action="assign" data-id="'+esc(option.id)+'"><span>'+esc(role.icon||"◈")+' '+esc(label)+'</span><b>'+number(Math.ceil(option.durationMs/1000))+' '+esc("сек.")+' · '+esc("качество")+' +'+number(option.quality)+'</b>'+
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
  function office(state){
   const info=api.currentCase(state,now());
   const phase=info?.phase||"none";
   lastPhase=phase;
   const stats=floorMetrics(state);
   return '<div class="inv-office"><header class="inv-hud"><div class="inv-office-header"><div><div class="inv-kicker">ОТДЕЛ · ЭТАЖ 01</div><h2>ФСБ-офис</h2></div><button type="button" class="inv-back" data-investigation-action="back">К зданию</button></div>'+
    '<div class="inv-balances"><div><span>Монеты филиала</span><strong>◈ <b id="investigationBalance">'+number(stats.balance)+'</b></strong></div><div><span>Доход по делам</span><strong>◈ <b id="investigationEarned">'+number(stats.earnings)+'</b></strong></div><div><span>Репутация</span><strong>'+number(stats.reputation)+'</strong></div></div></header>'+
    '<div class="inv-scene" data-investigation-scene><span class="inv-grid-label">План этажа · 10 × 8</span><p class="inv-scene-fallback">Рабочие места филиала</p><div class="inv-roles">'+Object.values(api.ROLES).map(role=>'<span>'+esc(role.icon)+' '+esc(role.name)+'</span>').join("")+'</div></div>'+
    '<nav class="inv-tabs" aria-label="Филиал"><button data-investigation-action="tab" data-id="cases" aria-pressed="'+(tab==="cases")+'" type="button">Дела</button><button data-investigation-action="tab" data-id="supplies" aria-pressed="'+(tab==="supplies")+'" type="button">Оснащение</button></nav>'+
    '<div class="inv-content">'+(tab==="supplies"?supplies(state):phase==="none"?caseList(state):activeCase(info,state))+'</div><p role="status" data-investigation-status hidden></p></div>';
  }
  function attachScene(){
   const slot=panel.querySelector("[data-investigation-scene]");if(!slot||!models||!THREE)return;
   if(sceneView){slot.prepend(retainedCanvas);sceneView.draw();return;}
   const disposable=new Set();
   let renderer,observer;
   try{
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x101b2c);
    const art=models.createInterior(THREE);scene.add(art);
    art.traverse(n=>{if(n.geometry)disposable.add(n.geometry);for(const mat of (Array.isArray(n.material)?n.material:[n.material]))if(mat)disposable.add(mat);});
    scene.add(new THREE.HemisphereLight(0xcfe8ff,0x35384d,1.9));
    const key=new THREE.DirectionalLight(0xffe3bd,2.1);key.position.set(1,10,5);scene.add(key);
    const camera=new THREE.OrthographicCamera(-7,7,5,-5,.1,80);camera.position.set(2.6,27,8);camera.lookAt(0,.35,0);
    // Compute the model's silhouette once, then leave room for the role labels on every viewport.
    camera.updateMatrixWorld(true);art.updateMatrixWorld(true);
    const point=new THREE.Vector3(),viewProjection=new THREE.Matrix4(),framing=new THREE.Box3();
    art.traverse(n=>{
     const position=n.geometry?.getAttribute("position");if(!position)return;
     viewProjection.multiplyMatrices(camera.matrixWorldInverse,n.matrixWorld);
     for(let i=0;i<position.count;i++)framing.expandByPoint(point.fromBufferAttribute(position,i).applyMatrix4(viewProjection));
    });
    if(framing.isEmpty())return;
    const frameCenter=framing.getCenter(new THREE.Vector3()),frameSize=framing.getSize(new THREE.Vector3());
    renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"low-power"});
    renderer.setPixelRatio(1);
    renderer.domElement.className="inv-scene-canvas";renderer.domElement.setAttribute("aria-hidden","true");slot.prepend(renderer.domElement);
    const draw=()=>{
     const el=renderer.domElement.parentElement;if(!el)return;
     const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);
     const reserve=(el.querySelector(".inv-roles")?.offsetHeight||18)+8;
     const top=(el.querySelector(".inv-grid-label")?.offsetHeight||0)+8;
     const unit=Math.max(frameSize.x/Math.max(1,w-20),frameSize.y/Math.max(1,h-reserve-top-8));
     const mx=frameCenter.x,my=frameCenter.y-(reserve-top)*unit/2;
     camera.left=mx-w*unit/2;camera.right=mx+w*unit/2;
     camera.bottom=my-h*unit/2;camera.top=my+h*unit/2;
     camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.render(scene,camera);
    };
    retainedCanvas=renderer.domElement;draw();
    if(root.ResizeObserver){observer=new root.ResizeObserver(draw);observer.observe(panel);}
    sceneView={draw,dispose(){observer?.disconnect();for(const item of disposable)item.dispose();renderer.dispose();renderer.forceContextLoss?.();}};
   }catch{
    observer?.disconnect();renderer?.dispose();renderer?.forceContextLoss?.();renderer?.domElement?.remove();
    retainedCanvas=null;for(const item of disposable)item.dispose();
   }
  }
  function render(){
   const state=api.normalizeState(read());
   const savedScroll=panel.querySelector(".inv-office")?.scrollTop||0;
   panel.innerHTML=mode==="office"?office(state):entry(state);
   showStatus(notice);
   if(mode==="office"){
    attachScene();
    const list=panel.querySelector(".inv-office");if(list)list.scrollTop=savedScroll;
   }
  }
  function step(){
   if(panel.hidden||mode!=="office")return;
   const info=api.currentCase(api.normalizeState(read()),now());
   const phase=info?.phase||"none";
   if(phase!==lastPhase){render();return;}
   const count=panel.querySelector("[data-investigation-timer]");
   if(count&&phase==="running"){
    const ss=number(Math.ceil((info.remainingMs||0)/1000))+" "+esc("сек.");
    if((root.OfficeI18n?.sourceText(count)??count.textContent)!==ss)count.textContent=ss;
   }
  }
  function inside(){
   if(!api.normalizeState(read()).unlocked)return;
   mode="office";panel.dataset.mode=mode;notice="";onInterior(true);render();
   stopTimer();timer=root.setInterval(step,500);
  }
  panel.addEventListener("click",async event=>{
   const button=event.target.closest("[data-investigation-action]");
   if(!button||button.disabled)return;
   const action=button.dataset.investigationAction,id=button.dataset.id;
   if(action==="close"){hide();return;}
   if(action==="back"){if(backToCity){hide();return;}screenGeneration++;releaseScene();stopTimer();mode="entry";panel.dataset.mode=mode;notice="";render();onInterior(false);return;}
   if(action==="enter"){inside();return;}
   if(pending)return;
   if(action==="tab"){tab=id==="supplies"?"supplies":"cases";notice="";render();return;}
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
