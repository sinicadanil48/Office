const OfficeHUD = (() => {
  const paths={
    zoom:"M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6M6 10h8M10 6v8",
    fit:"M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M7 12l5-3 5 3-5 3z",
    tools:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    employee:"M9 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-2q0-4 7-4t7 4v2M16 5q6 3 0 7m2 3q4 1 4 5",
    ipo:"M3 19h18M5 15l6-6 3 3 6-7m-6 0h6v6",
    achievements:"M7 3h10v6a5 5 0 0 1-10 0zM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 2v5m-5 2h10",
    daily:"M3 8h18v5H3zM5 13v8h14v-8M12 8v13m0-13C3 8 4-2 12 8c8-10 9 0 0 0Z",
    tutorial:"M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    offers:"M7 3h10a2 2 0 0 1 2 2v16H5V5q0-2 2-2ZM9 8h6m-6 4h6m-6 4h3",
    previewRotate:"M4 10a8 8 0 1 1 1 7M4 4v6h6",
    previewAccept:"M4 12l5 5L20 6",
    previewCancel:"M5 5l14 14M5 19 19 5",
    openShop:"M4 20v-9l8-6 8 6v9M2 12l10-8 10 8M9 16h6m-3-3v6",
    moveBtn:"M12 3v18M3 12h18M8 7l4-4 4 4m-8 10 4 4 4-4M7 8l-4 4 4 4m10-8 4 4-4 4",
    quickSell:"M3 3h9l9 9-9 9-9-9ZM8 7a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z",
    lift:"M5 10l4-4 4 4M9 6v12m2-4 4 4 4-4M15 18V6",
    devButton:"M3 6h18M3 12h18M3 18h18M8 4v4m8 2v4m-7 2v4"
  };
  function icon(key){
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
  }

  /** @param {{n:number,width:number,height:number,top:number,bottom:number,zoom:number,x:number,z:number}} view */
  function camera({n,width,height,top,bottom,zoom,x,z}){
    // Orthographic (1,1,1) camera. Fit the full slab including wall caps and fascia.
    const available=Math.max(80,height-top-bottom);
    const wide=(n+.5)*Math.SQRT2, high=(n+.5)*Math.sqrt(2/3)+1.4;
    const px=Math.min(Math.max(1,width-12)/wide,available/high)*zoom;
    const focusY=(top-bottom)/2;
    const hLimit=Math.max(0,(wide*px-width)/2)+width*.12;
    const vLimit=Math.max(0,(high*px-available)/2)+available*.12;
    const u=(x-z)*Math.SQRT1_2*px,v=(x+z)*px/Math.sqrt(6);
    // A soft final 15% avoids a jolt at the pan limits.
    const edge=(v,limit)=>Math.sign(v)*(Math.abs(v)<limit*.85?Math.abs(v):
      limit*(.85+.15*Math.tanh((Math.abs(v)/limit-.85)/.15)));
    const horizontal=edge(u,hLimit)*Math.SQRT1_2/px;
    const depth=(edge(v,vLimit)-focusY)*Math.sqrt(1.5)/px;
    return {zoom:px*(n+5)/height, x:horizontal+depth, z:depth-horizontal,
      maxX:hLimit/px,maxY:vLimit/px};
  }
  /** @param {Document|ShadowRoot} events @param {(id:number)=>void} visit */
  function bindControls(events,visit){
    const $=id=>events.getElementById(id);
    const quick=$("officeQuickActions"),lift=$("buildingFloorSwitcher"),toggle=$("officeTools"),chooser=$("officeFloors"),trigger=$("officeLift");
    const controller=new AbortController(),signal=controller.signal;
    function open(which=""){
      quick.classList.toggle("expanded",which==="tools");
      lift.classList.toggle("expanded",which==="lift");
      toggle.setAttribute("aria-expanded",String(which==="tools"));
      trigger.setAttribute("aria-expanded",String(which==="lift"));
    }
    toggle.onclick=()=>open(quick.classList.contains("expanded")?"":"tools");
    trigger.onclick=()=>open(lift.classList.contains("expanded")?"":"lift");
    chooser.onclick=e=>{
      const button=e.target instanceof Element?e.target.closest("[data-visit]"):null;
      if(button instanceof HTMLElement){open();visit(Number(button.dataset.visit))}
    };
    quick.addEventListener("click",()=>open());
    events.addEventListener("pointerdown",e=>{
      const target=e.target;
      if(target instanceof Node&&![toggle,quick,lift].some(node=>node.contains(target)))open();
    },{capture:true,signal});
    events.addEventListener("keydown",e=>{if(e instanceof KeyboardEvent&&e.key==="Escape")open()},{signal});
    return {open,dispose:()=>controller.abort()};
  }
  /** @param {(id:number)=>void} visit @param {()=>void} resize */
  function attach(visit,resize){
    const $=id=>document.getElementById(id);
    const quick=$("officeQuickActions"),lift=$("buildingFloorSwitcher"),toggle=$("officeTools"),chooser=$("officeFloors");
    const trigger=$("officeLift"),header=$("topHud");
    for(const [key,label] of Object.entries({previewRotate:"Повернуть",previewAccept:"Принять",previewCancel:"Отмена",openShop:"Строить",moveBtn:"Переместить",quickSell:"Продать",devButton:"Настройки разработчика"})){
      $(key).innerHTML=icon(key)+(key==="devButton"?"":'<span>'+label+'</span>');
      $(key).setAttribute("aria-label",label);
    }
    const names={employee:"Команда",ipo:"IPO",achievements:"Награды",daily:"Бонус",tutorial:"Обучение",offers:"Контракты"};
    for(const [key,label] of Object.entries(names)){
      const button=quick.querySelector("[data-quick-"+key+"]");
      if(!button)continue;
      const count=button.querySelector("[data-offer-count]");
      button.innerHTML=icon(key)+"<span>"+label+"</span>";
      if(count)button.append(count);
    }
    toggle.innerHTML=icon("tools");
    $("officeZoom").innerHTML=icon("zoom")+icon("fit");
    $("officeRankOpen").innerHTML=icon("achievements")+'<span>Рейтинг</span>';
    trigger.insertAdjacentHTML("afterbegin",icon("lift"));
    const {open}=bindControls(document,visit);
    let pendingMeasure=0,lastRow="",lastToast="";
    const measure=()=>{
      pendingMeasure=0;
      if(!header.offsetHeight)return;
      const row=Math.round(header.getBoundingClientRect().bottom+9)+"px";
      const action=$("buildPreviewBar").offsetHeight?$("buildPreviewBar"):$("floorActions");
      const toast=action.offsetHeight?Math.ceil(window.innerHeight-action.getBoundingClientRect().top+10)+"px":"";
      if(row!==lastRow){lastRow=row;document.body.style.setProperty("--office-row",row);}
      if(toast&&toast!==lastToast){lastToast=toast;document.body.style.setProperty("--office-toast-bottom",toast);}
      resize();
    };
    // Never synchronously mutate layout while ResizeObserver is delivering notifications.
    const scheduleMeasure=()=>{if(!pendingMeasure)pendingMeasure=requestAnimationFrame(measure);};
    const observer=new ResizeObserver(scheduleMeasure);
    for(const view of [header,$("floorActions"),$("buildPreviewBar"),$("officeTools")])observer.observe(view);
    window.addEventListener("resize",scheduleMeasure);
    measure();
    return {open};
  }
  return {camera,attach,bindControls};
})();
