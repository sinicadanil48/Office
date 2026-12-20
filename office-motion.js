// The old pose library supplies acting, this pass solves support, reach and timing.
// All scratch storage belongs to a single rig and is reused between ticks.
window.OfficeMotion=(()=>{
 const {leg,upper,forearm,pelvis:baseHeight,hipOffset,shoulder}=OfficeContacts.RIG;
 const gestures={
  desk:[9,.012,.02],ceo:[5,.02,.08],manager:[4,.04,.14],security:[2,.024,.33],
  sysadmin:[7,.028,.12],agency_studio:[3,.036,.26],agency_project:[5,.03,.19],
  agency_contract_hub:[6,.012,.04],itservice:[4,.24,.14],itdev:[9,.12,.08],
  itinfra:[3,.3,.2],itsec:[2,.35,.3],server:[6,.21,.23],
  media_ads:[3,.32,.3],media_studio:[5,.26,.18],trade_terminal:[10,.13,.21],
  invest_terminal:[2,.17,.13],reception:[6,.02,.11]
 };
 const seated=new Set(['sit','sleep','idle_broken','manager_work','work_sit','meeting_present','meeting_listen','meeting_tablet','meeting_review','meeting_note']);
 const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const clamp=x=>Math.min(1,Math.max(0,x));
 function reach(arm,z,down,pitch){
  const elbow=Math.acos(Math.max(-1,Math.min(1,(z*z+down*down-upper*upper-forearm*forearm)/(2*upper*forearm))));
  arm.shoulder.rotation.x=-Math.atan2(z,down)+Math.atan2(forearm*Math.sin(elbow),upper+forearm*Math.cos(elbow))-pitch;
  arm.elbow.rotation.x=-elbow;
  arm.hand.rotation.x=-Math.PI/2-arm.shoulder.rotation.x+elbow-pitch;
 }
 function install(root,cup,food,pen,reduced){
  const data=root.userData,base=data.update,{pelvis,torso,neck,head,left,right,legs}=data.rig;
  const joints=[torso,neck,head,left.shoulder,left.elbow,left.hand,right.shoulder,right.elbow,right.hand];
  const prev=new Float64Array(joints.length*3),world=new THREE.Vector3();
  let stamp=-1,time=0,x=0,z=0,phase=0,speed=0,sit=0,react=0,mood=1;
  data.react=positive=>{react=.74;mood=positive?1:-1};
  data.update=now=>{
   const first=stamp<0,dt=first?0:Math.min(.05,Math.max(0,now-stamp));stamp=now;
   const still=media?.matches||reduced();
   const state=data.state,chair=seated.has(state),walk=state==='walk';
   if(!still)time+=dt;
   root.getWorldPosition(world);
   const distance=first?0:Math.hypot(world.x-x,world.z-z);
   x=world.x;z=world.z;
   const travel=walk?Math.min(dt*1.65,distance):0;
   phase=(phase+travel/.32)%1;
   speed+=((travel>.0001?1:0)-speed)*(1-Math.exp(-22*dt));
   sit=first||still?Number(chair):clamp(sit+(chair?1:-1)*dt*4.5);
   const bend=sit*sit*(3-2*sit),mix=still||first?1:1-Math.exp(-24*dt);
   data.rising=!chair&&sit>0;
   if(data.chair)data.chair.position.x=.292*(1-bend);
   for(let i=0;i<joints.length;i++)joints[i].rotation.set(0,0,0);
   if(pen)pen.visible=false;
   if(data.meetingHands){left.hand.position.set(0,-forearm,0);right.hand.position.set(0,-forearm,0)}
   if(state==='idle'||state==='wait'){
    torso.rotation.x=.014*Math.sin(time*2);
    head.rotation.y=.23*Math.sin(time*.96+data.phase);
    left.elbow.rotation.x=-.19;right.elbow.rotation.x=state==='wait'?-.91:-.19;
   }else if(state==='repair'){
    torso.rotation.x=.32+.04*Math.sin(time*4);
    head.rotation.x=.22;left.shoulder.rotation.x=-.65;left.elbow.rotation.x=-.56;
    right.shoulder.rotation.x=-1.05+.1*Math.sin(time*9);right.elbow.rotation.x=-.94;
    right.hand.rotation.y=.65*Math.sin(time*13);
   }else base(time);
   const station=state==='work'?data.visit||data.station:data.station;
   const gesture=gestures[station],v=time*(gesture?.[0]||5)+data.phase;
   if(walk){
    const swing=still?0:.46*speed*Math.cos(phase*Math.PI*2);
    left.shoulder.rotation.x=swing;right.shoulder.rotation.x=cup.visible?-.45:-swing;
    head.rotation.set(.035,0,0);torso.rotation.x=.055*speed;
   }else if(state==='work'||state.startsWith('work_')&&!chair){
    const lift=gesture?.[1]||.15;
    right.shoulder.rotation.x-=.37+lift*Math.sin(v);
    right.elbow.rotation.x-=.33;right.hand.rotation.z=.27*Math.sin(v);
    head.rotation.y+=(gesture?.[2]||.1)*Math.sin(v*.42);
   }else if((state==='sit'||state==='manager_work'||state==='work_sit'||state==='reception_work'||state==='meeting_tablet'||state==='meeting_note')&&data.contact){
    const a=data.contact,pitch=torso.rotation.x;
    const dz=Math.abs(a.hand.z-a.z)-shoulder*Math.sin(pitch);
    const down=a.y+(chair?baseHeight:OfficeContacts.HIP)+baseHeight+shoulder*Math.cos(pitch)-a.hand.y;
    reach(left,dz,down-.009*Math.max(0,Math.sin(v)),pitch);
    reach(right,dz,down-.012*Math.max(0,Math.cos(v)),pitch);
    if(station==='ceo'||station==='agency_contract_hub')right.shoulder.rotation.y+=.21*Math.sin(v);
    head.rotation.y+=(gesture?.[2]||.04)*Math.sin(v*.32);
    head.rotation.x+=.22*Math.atan2(a.y+(chair?.33:.56)-a.lookAtTarget.y,Math.abs(a.lookAtTarget.z-a.z));
   }else if(state==='eat'||state==='drink'){
    const lift=Math.max(0,Math.min(1,(-right.elbow.rotation.x-1)*1.6));
    right.shoulder.rotation.x=-.68-lift*.58;right.elbow.rotation.x=-1.36-lift*.86;
    right.hand.rotation.x=2.04+lift*1.44;
    if(state==='drink')cup.rotation.x=-lift*.65;
    food.rotation.x=-lift*.42;
   }
   if(data.loungeReach){
    right.shoulder.rotation.set(-1.19,0,0);
    right.elbow.rotation.x=-.36;torso.rotation.x=.18;
   }else if(data.gamepad){
    if(pen)pen.visible=false;
    const tilt=still||!chair?0:.045*Math.sin(time*5);
    torso.rotation.x=.055;
    head.rotation.set(.015,tilt,0);
    data.gamepad.rotation.z=tilt;
    for(const arm of [left,right]){
     const side=arm===left?-1:1;
     arm.shoulder.rotation.set(0,-side*.27,0);
     reach(arm,.143,.093-side*tilt*.072,0);
    }
   }
   react=Math.max(0,react-dt);
   if(react&&!still){
    const pulse=Math.sin(Math.PI*react/.74);
    neck.rotation.x=-mood*.18*pulse;head.rotation.z=.095*pulse;
    if(mood>0&&!walk&&state!=='repair')left.shoulder.rotation.z=-.66*pulse;
   }
   for(let i=0;i<joints.length;i++){
    const r=joints[i].rotation,j=i*3;
    r.set(prev[j]+(r.x-prev[j])*mix,prev[j+1]+(r.y-prev[j+1])*mix,prev[j+2]+(r.z-prev[j+2])*mix);
    prev[j]=r.x;prev[j+1]=r.y;prev[j+2]=r.z;
   }
   // Opposed feet. During support the shoe travels backwards by the distance
   // advanced by the actor. During swing it lifts and returns to the front.
   const stride=still?0:speed*(1-bend),drop=.015*stride;
   pelvis.position.y=OfficeContacts.HIP-(OfficeContacts.HIP-OfficeContacts.SOLE)*bend-(chair?OfficeContacts.SEAT:0)-drop;
   for(let i=0;i<2;i++){
    const l=legs[i],u=(phase+i*.5)%1,advance=(u<.5?.08-u*.32:(u-.5)*.32-.08)*stride;
    const raise=u>.5?.034*Math.sin((u-.5)*Math.PI*2)*stride:0;
    const length=2*leg-drop-raise;
    const flex=Math.acos(clamp(Math.hypot(length,advance)/(2*leg)));
    l.hip.position.y=-hipOffset*(1-bend);
    l.hip.rotation.x=-(Math.atan2(advance,length)+flex)*(1-bend)-Math.acos(1-bend);
    l.knee.rotation.x=2*flex*(1-bend)+Math.acos(1-bend);
    l.foot.rotation.x=-l.hip.rotation.x-l.knee.rotation.x;
   }
  };
 }
 return {install};
})();
