(function(root){
 "use strict";
 const limits={min:1,max:2.6,step:1.24};
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const base=()=>({zoom:1,x:0,y:0});
 function view(prior,amount,dx,dy,w,h,ox=0,oy=0){
  const zoom=clamp(prior.zoom*amount,limits.min,limits.max),factor=zoom/prior.zoom;
  const x=prior.x*factor+dx+ox*(1-factor),y=prior.y*factor+dy+oy*(1-factor);
  const reach=.14+(zoom-1)*.43;
  return {zoom,x:clamp(x,-w*reach,w*reach),y:clamp(y,-h*reach,h*reach)};
 }
 // A timebase shared by preset selection and rendering. Nothing moves when frames are paused.
 function flightClock(){
  let at=null,elapsed=0;
  return {now:()=>elapsed,pause(){at=null;},tick(now){
   if(at!==null)elapsed+=clamp(now-at,0,66);
   at=now;return elapsed;
  }};
 }
 const entryPreset=framing=>({id:"entry",framing:{...framing,z:framing.z+3.68,height:5.2,yaw:.13,pitch:.42,span:8.1}});
 function pointerGesture(threshold=7){
  const points=new Map();let moved=false,multiple=false;
  const at=(x,y)=>({x,y});
  function frame(){
   const [a,b]=points.values();
   return b?{center:{x:(a.now.x+b.now.x)/2,y:(a.now.y+b.now.y)/2},
    span:Math.hypot(a.now.x-b.now.x,a.now.y-b.now.y)}:{center:a?.now,span:0};
  }
  return {
   start(id,x,y){
    if(!points.size){moved=false;multiple=false;}
    points.set(id,{start:at(x,y),now:at(x,y)});
    if(points.size>1)multiple=moved=true;
   },
   move(id,x,y){
    const p=points.get(id);if(!p)return null;
    const before=frame();
    p.now=at(x,y);
    if(!moved&&Math.hypot(x-p.start.x,y-p.start.y)<threshold)return null;
    moved=true;
    const after=frame();
    return {dx:after.center.x-before.center.x,dy:after.center.y-before.center.y,
     scale:before.span>1&&after.span>1?after.span/before.span:1,center:before.center,multiple,count:points.size};
   },
   end(id,cancel=false){
    if(!points.delete(id))return null;
    const result={tap:!cancel&&!moved&&!multiple,dragged:moved||multiple,multiple,remaining:points.size};
    if(!points.size){moved=false;multiple=false;}
    return result;
   },
   clear(){points.clear();moved=false;multiple=false;}
  };
 }
 root.BranchNavigation={limits,base,view,pointerGesture,flightClock,entryPreset};
})(globalThis);
