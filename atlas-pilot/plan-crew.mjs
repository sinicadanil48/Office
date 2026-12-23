import {technicianPose,technicianRoute} from "./repair-job.mjs?v=ultra8-v9-mobile-safe1";
import {staffRoster} from "./staff-view.mjs?v=ultra8-v9-mobile-safe1";
import {emotionKey,emotionStyle,resultEmotionKey} from "./guest-emotions.mjs";
// Same visitors and queue as the 3D hall. A low-frequency floor plan only
// needs their world positions, without a renderer, GPU or second animation loop.
import {populate} from "./company.mjs?v=ultra8-v9-mobile-safe1";
import {describeGuest} from "./guest-view.mjs?v=ultra8-v9-mobile-safe1";
import {depth} from "./palace.mjs?v=ultra8-v9-mobile-safe1";
import {free} from "./atelier.mjs?v=ultra8-v9-mobile-safe1";
export function planCrew(T,plan,onGuest){
 const root=new T.Group(),layer=document.createElement("div");
 layer.className="plan-crew";plan.append(layer);
 const totals={served:0,walked:0,assisted:0};
 let list=[],clock=0,serial=0,key="",flow=null,practiceId=null,job=null,jobLayout=[],jobRoute=null,jobDot=null,liveAdmission=true,liveTraining={};
 const guests=()=>root.children.filter(o=>o.visible&&o.name==="guest"&&o.userData.visitor?.visitId);
 function clear(){free(root);layer.replaceChildren();jobDot=null;}
 function update(layout,team,next,guard,flagship,nextJob=null,admissionsOpen=true,training={}){
  flow=next;liveAdmission=admissionsOpen;liveTraining=training;
  if(job?.started!==nextJob?.started){job=nextJob;jobLayout=layout;jobRoute=job?technicianRoute(layout,layout.find(o=>o.id===job.id)):null;if(jobDot){jobDot.remove();jobDot=null;}}
  const sig=JSON.stringify([layout.map(({id,type,x,y,turn})=>[id,type,x,y,turn]),team,guard]);
  if(sig===key)return;
  key=sig;practiceId=null;
  const residents=guests().map(a=>({...a.userData.visitor,reason:a.userData.reason,x:a.position.x,z:a.position.z,angle:a.rotation.y,mood:{...a.userData.mood}}));
  clear();
  list=populate(T,root,layout,team,flow,{ambient:true,reduced:true,guard,residents,barTotals:totals,
   visitorSeed:4,nextVisitId:()=>++serial,current:()=>flow,admissionsOpen:()=>liveAdmission,training:()=>liveTraining});
  for(const actor of root.children){
   if(actor.isInstancedMesh)continue;
   const visitor=["guest","scheduled-visitor"].includes(actor.name);
   const dot=document.createElement(visitor?"button":"span");
   dot.hidden=true;dot.className=visitor?"patron":"staff";
   if(visitor)dot.onclick=()=>onGuest(actor.userData.visitor?.visitId);
   else dot.setAttribute("aria-hidden","true");
   actor.userData.dot=dot;layer.append(dot);
  }
 }
 function step(editing){
  layer.hidden=editing;
  if(editing)return;
  if(job&&jobRoute){
   if(!jobDot){jobDot=document.createElement("span");jobDot.className="technician-dot";jobDot.textContent="⚒";jobDot.setAttribute("aria-label","Техник");layer.append(jobDot);}
   const p=technicianPose(jobLayout,job,Date.now(),jobRoute);jobDot.hidden=!p||p.y<-.3;
   if(p){jobDot.style.left=(p.x+.5)*100/12+"%";jobDot.style.top=(p.y+.5)*100/9+"%";}
  }
  if(!list.length)return;
  for(let n=0;n<5;n++){
   clock+=.1;list.advanceBar(.1);
   list.forEach((act,i)=>act(clock+i*1.211,.1,clock));
  }
  for(const actor of root.children){
   const {dot,visitor,barTicket}=actor.userData;
   if(!dot)continue;
   dot.hidden=!actor.visible||actor.userData.retired===true||actor.name==="scheduled-visitor";
   if(dot.hidden)continue;
   dot.style.left=(50+actor.position.x*100/12)+"%";
   dot.style.top=(50+actor.position.z*100/(9*depth))+"%";
   if(visitor?.visitId){
    dot.textContent=String(visitor.visitId);
    const key=resultEmotionKey(actor.userData.resultEmotion,actor.userData.stage==="disturbance"),emotion=emotionStyle(key??emotionKey(actor.userData.mood));
    if(key){dot.dataset.emotion=emotion.glyph;dot.style.setProperty("--emotion-color",emotion.color);}else delete dot.dataset.emotion;
    dot.setAttribute("aria-label","Гость №"+visitor.visitId+" · "+(actor.userData.resultEmotion==="win"?"Победа":emotion.label));
    dot.classList.toggle("drink",barTicket?.state==="sip");
   }
  }
 }
 return {update,step,practiceRequest(id){if(!list.practiceRequest?.(id))return false;practiceId=id;return true;},practiceReady:id=>practiceId===id&&!!list.practiceReady?.(id),practiceActive:id=>practiceId===id,practiceAction:()=>{},practiceRelease(){list.practiceRelease?.();practiceId=null;},dispose:clear,guests:()=>guests().map(a=>describeGuest(a.userData)),barStatus:()=>list.barView?.(),staff:()=>staffRoster(root.children),stationStatus:id=>list.stationView?.(id)??null,pokerStatus:id=>list.pokerView?.(id)??null};
}
