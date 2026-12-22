// Map screen coordinates to the camera plane, independently of its isometric tilt.
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
export function gestures(surface,onTap,onChange){
 const points=new Map()
 let tx=0,ty=0,zoom=1,drag=false,down,pending=null
 const pose=()=>({tx,ty,zoom})
 function reset(){points.clear();tx=ty=0;zoom=1;drag=false;onChange()}
 function coord(e){let r=surface.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function apply(from,to,k){
  const w=surface.clientWidth,h=surface.clientHeight
  if(!w||!h)return
  const base=Math.max(17.6/w,15/h),before=base/zoom
  zoom=clamp(zoom*k,.72,4)
  const after=base/zoom
  tx=clamp(tx+(from[0]-w/2)*before-(to[0]-w/2)*after,-8,8)
  ty=clamp(ty-(from[1]-h/2)*before+(to[1]-h/2)*after,-7,7)
  onChange()
 }
 const pair=()=>{
  const [[x,y],[a,b]]=[...points.values()]
  return {center:[(x+a)/2,(y+b)/2],d:Math.hypot(x-a,y-b)}
 }
 surface.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('#camera'))return
  if(!points.size){drag=false;down=coord(e)}
  else drag=true
  points.set(e.pointerId,coord(e))
  if(e.isTrusted)surface.setPointerCapture(e.pointerId)
 }
 surface.onpointermove=e=>{
  let last=points.get(e.pointerId)
  if(!last)return
  const q=coord(e),prev=points.size===2?pair():null
  points.set(e.pointerId,q)
  if(points.size>2)return
  if(prev){
   const next=pair()
   apply(prev.center,next.center,Math.min(prev.d,next.d)>8?next.d/prev.d:1)
  }else{
   if(!drag){
    if(Math.hypot(q[0]-down[0],q[1]-down[1])<6)return
    drag=true;last=down
   }
   apply(last,q,1)
  }
 }
 surface.onpointerup=e=>{
  if(!points.has(e.pointerId))return
  const q=coord(e)
  points.delete(e.pointerId)
  if(!points.size&&!drag&&Math.hypot(q[0]-down[0],q[1]-down[1])<6){
   // The handled pointerup can insert a detail sheet under the same point.
   // Consume only its compatibility click; a new pointerdown or keyboard tap is real.
   if(e.isTrusted)pending={x:e.clientX,y:e.clientY,until:performance.now()+400}
   onTap(...q)
  }
 }
 surface.onpointercancel=surface.onlostpointercapture=e=>{if(points.delete(e.pointerId))drag=true}
 function clear(){pending=null}
 function consume(e){
  const p=pending;pending=null
  if(!p||!e.isTrusted||(e.detail===0&&e.pointerType!=="touch"&&e.pointerType!=="pen"&&!e.sourceCapabilities?.firesTouchEvents)||performance.now()>p.until||Math.hypot(e.clientX-p.x,e.clientY-p.y)>8)return
  e.preventDefault();e.stopImmediatePropagation()
 }
 document.addEventListener("pointerdown",clear,true)
 document.addEventListener("click",consume,true)
 const visibility=()=>{points.clear();drag=true;pending=null};document.addEventListener("visibilitychange",visibility)
 surface.onwheel=e=>{e.preventDefault();const q=coord(e);apply(q,q,Math.exp(-e.deltaY*.001))}
 function dispose(){for(const id of points.keys()){try{if(surface.hasPointerCapture?.(id))surface.releasePointerCapture(id)}catch{}}points.clear();pending=null;surface.onpointerdown=surface.onpointermove=surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=surface.onwheel=null;document.removeEventListener("pointerdown",clear,true);document.removeEventListener("click",consume,true);document.removeEventListener("visibilitychange",visibility)}
 return {pose,reset,dispose}
}
