import {bounds,floor,openEntrances} from './rules.mjs?v=ultra8-v9-mobile-safe1';
import {condition,isMaintainable,maintenanceCost} from './maintenance.mjs';
const key=([x,y])=>`${x},${y}`,STEP=550,WORK=8000;
const steps=[[1,0],[-1,0],[0,1],[0,-1]];
// The outside entrance, rather than a teleport at the target, is the route origin.
export function technicianRoute(layout,item){
 if(!isMaintainable(item))return null;
 const occupied=new Set();for(const o of layout){const b=bounds(o);for(let x=o.x;x<o.x+b.w;x++)for(let y=o.y;y<o.y+b.h;y++)occupied.add(key([x,y]));}
 const b=bounds(item),goals=new Set();
 for(let x=item.x;x<item.x+b.w;x++){goals.add(key([x,item.y-1]));goals.add(key([x,item.y+b.h]));}
 for(let y=item.y;y<item.y+b.h;y++){goals.add(key([item.x-1,y]));goals.add(key([item.x+b.w,y]));}
 const starts=openEntrances(layout),queue=starts.map(p=>[p]),seen=new Set(starts.map(key));
 for(let i=0;i<queue.length;i++){
  const path=queue[i],at=path.at(-1),[x,y]=at;
  if(goals.has(key(at)))return [[path[0][0],-1],...path];
  for(const [dx,dy] of steps){const p=[x+dx,y+dy],k=key(p);if(p[0]<0||p[0]>=floor.w||p[1]<0||p[1]>=floor.h||seen.has(k)||occupied.has(k))continue;seen.add(k);queue.push([...path,p]);}
 }
 return null;
}
export function createRepairJob(layout,item,now){
 const route=technicianRoute(layout,item);if(!route)return null;
 const travel=(route.length-1)*STEP;
 return {id:item.id,started:now,travel,work:WORK,ends:now+2*travel+WORK,price:maintenanceCost(item),from:condition(item)};
}
export function repairPhase(job,now){
 if(!job)return null;const t=Math.max(0,now-job.started),duration=job.ends-job.started;
 return {phase:t<job.travel?'arrival':t<job.travel+job.work?'service':t<duration?'depart':'done',elapsed:t,remaining:Math.max(0,job.ends-now),percent:Math.min(100,Math.floor(t/duration*100))};
}
export function technicianPose(layout,job,now,cachedRoute){
 const item=layout.find(o=>o.id===job?.id),route=cachedRoute??technicianRoute(layout,item),p=repairPhase(job,now);if(!p||!route||p.phase==='done')return null;
 const n=route.length-1,progress=p.phase==='arrival'?p.elapsed/job.travel:p.phase==='depart'?1-(p.elapsed-job.travel-job.work)/job.travel:1;
 const f=Math.max(0,Math.min(n,progress*n)),i=Math.min(n-1,Math.floor(f)),a=route[i],b=route[i+1],u=f-i;
 const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;
 const dir=p.phase==='depart'?-1:1,bb=bounds(item),work=p.phase==='service';
 return {x,y,heading:work?Math.atan2(item.x+bb.w/2-(x+.5),item.y+bb.h/2-(y+.5)):Math.atan2((b[0]-a[0])*dir,(b[1]-a[1])*dir),walking:!work,work,door:y<.6};
}
