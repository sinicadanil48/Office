(function(root){
 "use strict";
 function measure(start,span=8000){
  let frames=0,last=null,maxGap=0,cpu=0,peak=0,calls=0,triangles=0,delta=0;
  return {record(at,cpuMs,info){
   if(at<start||at>start+span)return;
   if(last!==null){const gap=Math.max(0,at-last);delta+=gap;maxGap=Math.max(maxGap,gap);}
   last=at;frames++;cpu+=cpuMs;peak=Math.max(peak,cpuMs);calls+=info.calls;triangles+=info.triangles;
  },result(){
   return {frames,fps:frames>1&&delta>0?(frames-1)*1000/delta:null,maxGap:frames>1?maxGap:null,
    cpu:frames?cpu/frames:null,peak:frames?peak:null,calls:frames?calls/frames:null,triangles:frames?triangles/frames:null};
  }};
 }
 const reportSpan=8000;
 const coords=value=>Array.isArray(value)?value.slice(0,2).map(n=>Math.max(0,Math.round(Number(n)||0))):null;
 function reportContext({scene,css,buffer,pixelRatio,moving=false,webgl=false}){
  return {
   scene:scene==="city"||scene==="entry"||scene==="home"||[1,2,3,4,5].includes(scene)?scene:"city",
   css:coords(css),buffer:webgl?coords(buffer):null,
   pixelRatio:webgl&&Number.isFinite(pixelRatio)?Math.round(pixelRatio*100)/100:null,
   moving:!!moving,webgl:!!webgl
  };
 }
 function reportRun(start,context){
  const valid=reportContext(context),measureRun=measure(start,reportSpan);
  let stop=null,finished=false;
  return {view:valid,
   record(at,cpu,info){if(!stop&&!finished)measureRun.record(at,cpu,info);},
   cancel(reason){if(!finished&&!stop)stop=reason||"manual";},
   finish(now){
    if(stop||finished||!valid.webgl||now<start+reportSpan)return null;
    finished=true;
    const r=measureRun.result();
    return {view:valid,ms:reportSpan,...r,fps:valid.moving?r.fps:null,maxGap:valid.moving?r.maxGap:null};
   }
  };
 }
 function reportText(context,result=null){
  const view=reportContext(context),scene=typeof view.scene==="number"?view.scene+" этаж":
   {city:"Город · башня",entry:"Город · вход",home:"Город · пентхаус"}[view.scene];
  const number=n=>Number.isFinite(n)?String(Number(n.toFixed(2))):"—";
  const size=pair=>pair?.length===2?pair.join(" × "):"—";
  const meta=["Office · отчёт 3D",scene,"Экран CSS: "+size(view.css)+" px",
   "Буфер WebGL: "+size(view.buffer)+(view.buffer?" px":""),"Масштаб рендера: "+(view.pixelRatio===null?"—":number(view.pixelRatio)+"×")];
  if(!view.webgl)return [...meta,"Статус: WebGL недоступен. Замера нет."].join("\n");
  if(!result)return [...meta,"Статус: замер не выполнен."].join("\n");
  return [...meta,"Замер: "+number(result.ms/1000)+" с","Кадры: "+number(result.frames),
   "Кадры/с: "+(view.moving?number(result.fps):"— (статичная сцена)"),
   "CPU подготовки/отправки, мс (сред. / пик): "+number(result.cpu)+" / "+number(result.peak),
   "Вызовы отрисовки/кадр: "+number(result.calls),"Треугольники/кадр: "+number(result.triangles),
   "Не измеряет GPU и температуру."].join("\n");
 }
 function viewport(){
  let w,h;
  return {resize(nextW,nextH,apply){
   if(nextW===w&&nextH===h)return false;
   apply(nextW,nextH);w=nextW;h=nextH;return true;
  }};
 }
 // Call only after attachment and after the object's last placement transform.
 // The cached matrices remain available to ray picking and normal rendering.
 function bakeStatic(group){
  group.updateWorldMatrix(true,true);
  group.traverse(object=>{object.matrixAutoUpdate=false;object.matrixWorldAutoUpdate=false;});
  return group;
 }
 function sceneInsets(w,h,header,footer,side){
  const top=Math.max(0,Math.ceil(header.bottom)+7);
  const right=side?Math.max(10,Math.ceil(w-footer.left)+9):10;
  const bottom=side?9:Math.max(9,Math.ceil(h-footer.top)+7);
  return {top,right,bottom,left:10};
 }
 root.BranchPerformance={measure,reportContext,reportRun,reportText,reportSpan,viewport,bakeStatic,sceneInsets};
})(globalThis);
