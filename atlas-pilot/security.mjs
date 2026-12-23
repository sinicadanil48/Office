import {bounds,floor,openEntrances} from "./rules.mjs?v=ultra8-v9-mobile-safe1";
import {guardPrice} from "./economy.mjs";
import {depth} from "./palace.mjs?v=ultra8-v9-mobile-safe1";

// A small queue-side scene, not a gambling round and not a balance action.
export const GUARD_PRICE=guardPrice,GUARD_WAGE=28;
const index=([x,y])=>x+y*floor.w;
export function securitySpots(layout,blocked=null){
 const taken=([x,y])=>blocked?.has(index([x,y]))||layout.some(o=>{const b=bounds(o);return x>=o.x&&x<o.x+b.w&&y>=o.y&&y<o.y+b.h;});
 const entrances=openEntrances(layout);
 if(entrances.length<2)return null;
 for(const lane of entrances){
  const [x]=lane,wait=[x,1],post=[x+(x<6?-1:1),1];
  if(!taken(lane)&&!taken(wait)&&!taken(post))return {lane,wait,post};
 }
 return null;
}
export function attachSecurity(T,parent,layout,reserved,flow,effects,figure,people){
 const spots=securitySpots(layout,reserved),guardOn=Boolean(effects.guard),dynamic=Boolean(effects.allowQueue);
 if(!spots||!guardOn&&!flow?.incident&&!dynamic)return;
 const {lane,wait,post}=spots;
 const pos=([x,y])=>[x+.5-floor.w/2,(y+.5-floor.h/2)*depth];
 const [guide,gz]=pos(post),[x,wz]=pos(wait),zOut=-floor.h*depth/2-.38;
 const [wx,w0]=pos(lane),stand=.012;
 const add=(role,id)=>{const a=figure(T,role,id);parent.add(a.group);return a;};
 const guard=guardOn?add("guard",4):null,guest=(flow?.incident||dynamic)?{actor:null}:null;
 let escort=null,returnFrom=null;const calmTime=()=>effects.training?.()?.guard ? .55 : .80;
 const api={meet(actor){
  if(!guard||escort||returnFrom||guest&&guest.stage!=="done")return false;
  escort={actor,time:0};return true;
 }};
 if(guard){
  guard.group.position.set(guide,stand,gz);
  guard.group.rotation.y=guide<x?Math.PI/2:-Math.PI/2;
  people.push((t,dt)=>{
   const {group,pose}=guard,stage=guest?.stage;
   if(escort||returnFrom){
    const from=group.position,side=guide<x?1:-1;
    let px,pz,work=0,finish=false;
    if(escort){
     escort.time+=dt;
     px=escort.actor.position.x-side*.48;pz=Math.max(w0+.10,escort.actor.position.z+.43);
     if(escort.time<calmTime()){work=.78;pz=Math.max(w0+.27,pz);}
     finish=!escort.actor.visible;
    }else{
     returnFrom.age+=dt;px=guide;pz=gz;
    }
    const dx=px-from.x,dz=pz-from.z,len=Math.hypot(dx,dz),step=Math.min(1,dt*1.65/Math.max(.001,len));
    if(len>.025){from.x+=dx*step;from.z+=dz*step;group.rotation.y=Math.atan2(dx,dz);}
    else if(escort)group.rotation.y=Math.PI;
    pose(t,len>.09,0,0,work);
    group.userData.stage=escort?(escort.time<calmTime()?"de-escalating-loss":"escorting-loss"):"returning-loss";
    if(finish){returnFrom={age:0};escort=null;}
    else if(returnFrom&&(len<.035||returnFrom.age>4)){returnFrom=null;group.userData.stage="on-duty";}
    return;
   }
   let pace=false,work=0,px=guide,pz=gz;
   if(stage==="calm"){work=.8;px=guide+(x-guide)*.32;}
   if(stage==="escort"){
    const distance=Math.max(0,guest.actor.group.position.z+.56-w0);
    pz=Math.max(w0+.12,Math.min(gz,w0+distance));
    px=guide+(x-guide)*.36;pace=pz> w0+.13;group.rotation.y=Math.PI;
   }else if(stage==="return"){
    const f=Math.min(1,guest.age/1.1);pz=(w0+.12)+(gz-w0-.12)*f;px=guide+(x-guide)*.36*(1-f);
    group.rotation.y=0;pace=f<1;
   }else group.rotation.y=guide<x?Math.PI/2:-Math.PI/2;
   group.position.set(px,stand,pz);pose(t,pace,0,0,work);
   group.userData.stage=stage==="escort"?"escorting":stage==="calm"?"de-escalating":"on-duty";
  });
 }
 if(!guest)return api;
 guest.actor=add("queue-guest",2);
 const {group,pose}=guest.actor;
 Object.assign(guest,{stage:dynamic?"done":"waiting",age:0});
 group.visible=false;
 const lock=[index(lane),index(wait),index(post)];
 let secured=!dynamic&&!lock.some(i=>reserved.has(i)),seenOrdinal=null;
 if(secured)lock.forEach(i=>reserved.add(i));
 function advance(stage){guest.stage=stage;guest.age=0;group.userData.stage=stage;}
 function release(){
  if(secured){lock.forEach(i=>reserved.delete(i));secured=false;}
 }
 people.push((t,dt)=>{
  guest.age+=dt;
  const {age,stage}=guest;
  if(stage==="done"){
   const live=dynamic&&effects.current?.();
   if(live?.incident&&live.phase!=="ready"&&live.ordinal!==seenOrdinal){
    seenOrdinal=live.ordinal;advance("waiting");
   }
   return;
  }
  if(!effects.current?.()&&effects.current&&stage==="waiting"){release();advance("done");return;}
  if(stage==="waiting"){
   if(age<6)return;
   if(!secured){if(lock.some(i=>reserved.has(i)))return;lock.forEach(i=>reserved.add(i));secured=true;}
   group.visible=true;group.position.set(wx,stand,zOut);group.rotation.y=0;
   advance("arriving");return;
  }
  if(stage==="arriving"){
   effects.doors?.();
   if(age>.28)group.position.z=Math.min(wz,group.position.z+dt*1.35);
   pose(t,age>.28);
   if(group.position.z===wz){group.rotation.y=guide<x?-Math.PI/2:Math.PI/2;advance("argument");}
   return;
  }
  if(stage==="argument"||stage==="calm"){
   pose(t,false,0,0,stage==="argument"?.90:.16);
   group.rotation.y=(guide<x?-Math.PI/2:Math.PI/2)+Math.sin(t*5)*(stage==="argument"?.16:.025);
   if(age>(stage==="argument"?(guard?(effects.training?.().guard?1.55:2.1):4.7):(effects.training?.().guard?1.1:1.55)))advance(stage==="argument"&&guard?"calm":"escort");
   return;
  }
  if(stage==="escort"){
   group.rotation.y=Math.PI;
   if(group.position.z<=w0+.52)effects.doors?.();
   group.position.z=Math.max(zOut,group.position.z-dt*1.27);
   pose(t,true);
   if(group.position.z===zOut){group.visible=false;advance(guard?"return":"done");if(!guard)release();}
   return;
  }
  if(age>1.1){release();advance("done");}
 });
 return api;
}
