(function(root){
 "use strict";
 function create({THREE,properties,getPortfolio,getBalance,canAccess,canBuy,buy,onClose,cash,reduced}){
  const dialog=document.createElement("dialog");
  dialog.id="cityPropertyPanel";
  dialog.setAttribute("aria-label","Городская недвижимость");
  dialog.innerHTML=`
   <div class="city-property-sheet">
    <header class="city-property-header">
      <div><small>ПОРТФЕЛЬ КОМПАНИИ</small><h2>Недвижимость</h2></div>
      <button type="button" class="city-property-close" aria-label="Закрыть">×</button>
    </header>
    <div class="city-property-stage">
      <div class="city-property-orbits" aria-hidden="true"></div>
      <canvas tabindex="0" aria-label="Трёхмерная модель объекта. Перетаскивай, чтобы повернуть"></canvas>
      <span class="city-property-stage-note">3D‑ПРЕДПРОСМОТР</span>
      <button type="button" class="city-property-prev" aria-label="Предыдущий объект">‹</button>
      <button type="button" class="city-property-next" aria-label="Следующий объект">›</button>
      <p class="city-property-fallback" hidden>3D сейчас недоступно</p>
    </div>
    <div class="city-property-meta"><div class="city-property-pages" aria-label="Выбор объекта"></div><span class="city-property-status"></span></div>
    <section class="city-property-details">
      <div><h3></h3><p class="city-property-description"></p></div>
      <div class="city-property-metrics">
        <div><small>Стоимость</small><strong class="city-property-price"></strong></div>
        <div><small>Пассивный доход</small><strong class="city-property-yield"></strong></div>
      </div>
    </section>
    <footer class="city-property-footer">
      <div class="city-property-portfolio"></div>
      <button type="button" class="city-property-buy"></button>
      <p class="city-property-message" role="status" hidden></p>
    </footer>
   </div>`;
  document.body.appendChild(dialog);
  const el=sel=>dialog.querySelector(sel);
  const canvas=el("canvas"),purchase=el(".city-property-buy"),message=el(".city-property-message"),fallback=el(".city-property-fallback");
  const count=properties.CATALOG.length;
  let index=0,scene=null,renderer=null,camera=null,pivot=null,model=null,frame=0,move=null,fit=1,angle=0;
  let webglFailed=false;
  const say=text=>{if(message.textContent!==text)message.textContent=text;message.hidden=!text;};
  const item=()=>properties.CATALOG[index];
  const pages=el(".city-property-pages");
  const tabs=properties.CATALOG.map((entry,i)=>{
   const tab=document.createElement("button");tab.type="button";tab.setAttribute("aria-label",entry.name);
   tab.addEventListener("click",()=>select(i));pages.appendChild(tab);return tab;
  });
  const put=(selector,value)=>{const node=el(selector);if(node.textContent!==value)node.textContent=value;};
  function moneyRate(n){return "+"+cash(n)+"/сек";}
  function draw(){
   cancelAnimationFrame(frame);frame=0;
   if(!dialog.open||!renderer||!camera)return;
   renderer.render(scene,camera);
  }
  function queueDraw(){if(!frame)frame=requestAnimationFrame(draw);}
  function resize(){
   if(!dialog.open||!renderer)return;
   const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),aspect=w/h;
   renderer.setSize(w,h,false);
   const v=fit/Math.min(1,aspect);
   Object.assign(camera,{left:-v*aspect,right:v*aspect,top:v,bottom:-v});
   camera.updateProjectionMatrix();queueDraw();
  }
  const observer=typeof ResizeObserver==="function"?new ResizeObserver(resize):null;
  function disposeTree(rootNode){
   const geometries=new Set(),materials=new Set(),textures=new Set();
   rootNode?.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const m of (Array.isArray(o.material)?o.material:[o.material]).filter(Boolean)){
     materials.add(m);if(m.map)textures.add(m.map);if(m.emissiveMap)textures.add(m.emissiveMap);
    }
   });
   for(const set of [textures,materials,geometries])for(const entry of set)entry.dispose();
  }
  function init(){
   if(renderer||webglFailed)return !!renderer;
   let fresh;
   try{
    fresh=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
    fresh.setPixelRatio(Math.min(root.devicePixelRatio||1,1.5));
    fresh.setClearColor(0x000000,0);
    fresh.outputColorSpace=THREE.SRGBColorSpace;
    scene=new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff0d7,0x446a88,1.75));
    const key=new THREE.DirectionalLight(0xffe6bc,2.1);key.position.set(6,9,7);scene.add(key);
    const rim=new THREE.DirectionalLight(0x8dd3ff,1.1);rim.position.set(-5,5,-4);scene.add(rim);
    camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
    pivot=new THREE.Group();scene.add(pivot);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(3,3,.18,60),new THREE.MeshStandardMaterial({color:0x172b42,metalness:.18,roughness:.72}));
    base.position.y=-.11;scene.add(base);
    const ring=new THREE.Mesh(new THREE.RingGeometry(2.78,2.81,60),new THREE.MeshBasicMaterial({color:0xcea971}));
    ring.rotation.x=-Math.PI/2;ring.position.y=-.017;scene.add(ring);
    renderer=fresh;fallback.hidden=true;observer?.observe(canvas);return true;
   }catch(_error){fresh?.dispose();disposeTree(scene);scene=camera=pivot=null;webglFailed=true;fallback.hidden=false;return false;}
  }
  function buildPreview(){
   if(!dialog.open||!init())return;
   if(model){pivot.remove(model);disposeTree(model);model=null;}
   try{
    model=properties.createModel(THREE,item().id);
    if(!model)throw Error("Missing property model");
    const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    if(!Number.isFinite(size.y)||size.y<=0)throw Error("Invalid property model");
    const scale=3.45/Math.max(size.x,size.y,size.z);
    const shell=new THREE.Group();
    model.position.set(-center.x,-box.min.y,-center.z);shell.add(model);shell.scale.setScalar(scale);pivot.add(shell);model=shell;
    fit=Math.max(2.62,size.y*scale*.72+.95);
    const y=size.y*scale*.43;
    camera.position.set(6.6,y+4.0,7);camera.lookAt(0,y,0);
    angle=reduced()?-.18:-.26;pivot.rotation.y=angle;
    fallback.hidden=true;resize();
   }catch(error){if(model){pivot.remove(model);disposeTree(model);model=null;}fallback.hidden=false;queueDraw();}
  }
  function refresh(){
   if(!dialog.open)return;
   if(!canAccess()){dialog.close();return;}
   const plan=properties.normalizeState(getPortfolio()),entry=item();
   const owned=plan.owned.some(x=>x.id===entry.id);
   const balance=Math.max(0,Number(getBalance())||0);
   put("h3",entry.name);put(".city-property-description",entry.description);
   put(".city-property-price",cash(entry.price));put(".city-property-yield",moneyRate(entry.incomePerSecond));
   put(".city-property-status",owned?"В портфеле":("Объект "+(index+1)+" из "+count));
   el(".city-property-status").classList.toggle("owned",owned);
   put(".city-property-portfolio",plan.owned.length+" из "+count+" в портфеле · "+moneyRate(properties.incomePerSecond(plan)));
   purchase.disabled=owned||balance<entry.price||!canBuy();
   put(".city-property-buy",owned?"✓ Уже куплено":!canBuy()?"Дождись загрузки сохранения":balance<entry.price?"Не хватает "+cash(Math.ceil(entry.price-balance)):"Купить за "+cash(entry.price));
   tabs.forEach((tab,i)=>{tab.setAttribute("aria-pressed",String(i===index));tab.classList.toggle("owned",plan.owned.some(x=>x.id===properties.CATALOG[i].id));});
  }
  function select(next){
   index=((next%count)+count)%count;say("");refresh();buildPreview();
  }
  el(".city-property-prev").onclick=()=>select(index-1);
  el(".city-property-next").onclick=()=>select(index+1);
  el(".city-property-close").onclick=()=>dialog.close();
  purchase.onclick=()=>{
   if(!canAccess()||purchase.disabled)return;
   const entry=item(),result=buy(entry.id);
   refresh();
   if(result?.ok)say(entry.name+" в портфеле. Доход уже начисляется.");
   else say(result?.reason==="funds"?"На покупку не хватает средств.":"Не удалось купить объект. Попробуй ещё раз.");
  };
  dialog.addEventListener("keydown",event=>{
   if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
   event.preventDefault();select(index+(event.key==="ArrowLeft"?-1:1));
  });
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
  canvas.addEventListener("pointerdown",event=>{
   if(!renderer||!pivot||event.button!==0)return;
   move={x:event.clientX,angle,id:event.pointerId};canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener("pointermove",event=>{
   if(!move||move.id!==event.pointerId)return;angle=move.angle+(event.clientX-move.x)*.012;pivot.rotation.y=angle;queueDraw();
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,()=>{move=null;});
  dialog.addEventListener("close",()=>{
   observer?.disconnect();cancelAnimationFrame(frame);frame=0;move=null;
   // Keep one reusable preview context; release its entire scene while closed.
   disposeTree(scene);scene?.clear();renderer?.dispose();
   // The next open reuses the same canvas/context; renderer resets its state.
   scene=renderer=camera=pivot=model=null;
   onClose?.();
  });
  return {open(id){
   if(dialog.open||!canAccess())return false;
   const selected=properties.CATALOG.findIndex(entry=>entry.id===id);if(selected>=0)index=selected;
   dialog.showModal();say("");refresh();buildPreview();return true;
  },close(){if(dialog.open)dialog.close();},refresh,isOpen:()=>dialog.open};
 }
 root.OfficeCityPropertyPanel={create};
})(globalThis);
