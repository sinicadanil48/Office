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
 root.BranchPerformance={measure,viewport,bakeStatic,sceneInsets};
})(globalThis);
