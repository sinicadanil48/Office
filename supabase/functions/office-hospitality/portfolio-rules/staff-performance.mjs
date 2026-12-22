// Sample only actual active simulation, before the next discrete step.
// Walking (including the return to a station) occupies a worker; no
// historical workload or offline time is fabricated for old saves.
const zero=()=>({version:1,observed:0,walking:0,service:0});
const safe=v=>Number.isFinite(v)&&v>=0?v:0;
function read(w){
 const v=w?.performance;
 if(v?.version!==1||!['observed','walking','service'].every(k=>Number.isFinite(v[k])&&v[k]>=0)||v.walking+v.service>v.observed+.001)return zero();
 return v;
}
export function observeStaff(w,dt){
 if(!w||!Number.isFinite(dt)||dt<=0||dt>1)return;
 const v=w.performance=read(w);
 v.observed+=dt;
 if(w.path?.length)v.walking+=dt;else if(w.id)v.service+=dt;
}
export function staffPerformance(b,role){
 const workers=(b.crew??[]).filter(w=>w.j===role),out={count:workers.length,engaged:0,observed:0,walking:0,service:0,idle:0,utilization:null,walkShare:null,serviceShare:null};
 for(const w of workers){
  if(w.id||w.path?.length)out.engaged++;
  const v=read(w);out.observed+=v.observed;out.walking+=v.walking;out.service+=v.service;
 }
 out.idle=Math.max(0,out.observed-out.walking-out.service);
 if(out.observed>0){
  out.utilization=Math.min(100,Math.round(100*(out.walking+out.service)/out.observed));
  out.walkShare=Math.min(out.utilization,Math.round(100*out.walking/out.observed));
  out.serviceShare=out.utilization-out.walkShare;
 }
 return out;
}
