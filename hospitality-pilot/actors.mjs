import {batch,free,brass,bone,light,coal,ink,jade,aqua,wine,rose,wood} from "./atelier.mjs?v=ultra8-v9-mobile-safe1"
import {dish,utensil as forkModel,tray as mealTray} from "./food.mjs?v=ultra8-v9-mobile-safe1"
// CIA branch proportions: flat-sided .475 jacket and .377 head; original
// hip / shoulder / head pivots. Atlas palettes and bar tools stay role-specific.
const hipBase=.614,thigh=.263,shin=.279,ankle=.072,bodyScale=1.12,rootY=.012;
const cubic=p=>p*p*(3-2*p);
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const approachAngle=(a,b,dt)=>a+angleDelta(a,b)*Math.min(1,dt*11);
export function createAtlasFigure(T,role,id){
 const group=new T.Group(),repair=role==="repair",courier=role==="courier",guard=role==="guard",waiter=role==="waiter",bar=role==="bar",dealer=role==="roulette-dealer"||role==="blackjack-dealer"||role==="poker-dealer",guest=role!=="maid"&&!courier&&!repair&&!waiter&&!bar&&!dealer&&!guard;
 const shirt=courier?0x3c7b9b:repair?0x426e81:guard?0x273b4d:bar?wine:waiter?jade:dealer?(role==="roulette-dealer"?0x764463:0x375975):[0xc4435a,0x4563a9,0xbd8442,0x613994][id%4];
 const skin=[0xcd8554,0xfaaf80,0xae6751,0xf7c69e][id%4],hair=[0x302131,0x281730,0x64342a,0x70472e][id%4];
 function part(parent,name,x,y,z,draw){
  const p=batch(T);draw(p);const m=p.make(name);
  parent.add(m);m.position.set(x,y,z);return m;
 }
 const top=part(group,"Jacket",0,.616,0,({box:B})=>{
  B(0,.26,0,.475,.564,.295,shirt);B(0,.02,0,.465,.098,.309,ink);
  B(0,.458,.155,.198,.172,.043,bone);
  B(0,.32,.18,.067,.329,.035,guest?shirt:bar?rose:brass);
  if(!guest)B(-.155,.258,.156,.092,.106,.027,brass);
  if(courier){B(0,.14,.153,.46,.05,.024,0xf1c15e)}
  if(repair){B(0,.14,.153,.46,.05,.024,brass)}
  if(guard){B(0,.115,.152,.466,.044,.031,0x8094ac);B(.14,.37,.163,.077,.127,.067,coal);}
 });
 const head=part(group,"Head",0,1.141,0,({box:B})=>{
  B(0,.183,.017,.377,.402,.353,skin);
  B(0,.355,-.013,.413,.18,.405,hair);
  B(0,.219,-.151,.398,.287,.136,hair);
  for(const s of [-1,1])B(s*.096,.171,.2,.056,.052,.029,ink);
  if(guest&&id%2===0)B(0,.318,-.191,.305,.247,.133,hair);
  if(guard){B(0,.427,.007,.449,.087,.403,0x273b4d);B(0,.412,.216,.340,.043,.124,coal);}
  if(courier){B(0,.418,.007,.449,.087,.403,0x23506a);B(0,.412,.216,.340,.043,.124,0xefa94d)}
  if(repair){B(0,.418,0,.448,.10,.41,brass)}
  if(bar){B(0,.433,-.014,.456,.067,.405,coal);B(0,.484,-.026,.344,.076,.311,ink);}
 });
 const limbs=[-1,1].map(s=>{
  const arm=part(group,"Sleeve",s*.295,1.069,0,({box:B,drum:D})=>{
   B(0,-.192,0,.145,.472,.166,shirt);
   B(0,-.417,.024,.149,.07,.175,bone);B(0,-.513,.037,.144,.139,.149,skin);
  });
  const leg=part(group,"Leg",s*.134,hipBase,0,({box:B})=>B(0,-thigh/2,0,.18,thigh+.024,.21,ink));
  const lower=part(leg,"Shin",0,-thigh,0,({box:B})=>{
   B(0,-shin/2,0,.174,shin+.032,.193,ink);
   B(0,-shin-.025,.052,.195,.093,.278,coal);
  });
  return {s,leg,arm,lower};
 });
 const utensil=guest?null:part(limbs[1].arm,'Service tool',0,-.55,.08,({box:B,drum:D})=>{
  if(courier){
   B(-.235,.035,.15,.46,.34,.34,0xbc8b50);B(-.235,.208,.15,.47,.035,.35,0xd4a96b)
   B(-.235,.04,.327,.055,.34,.015,0xe6cc9d);B(-.235,.224,.15,.055,.018,.35,0xe6cc9d)
   B(-.117,.04,.329,.1,.078,.017,0xeee7d9)
  }else if(waiter){
   D(0,0,0,.24,.036,brass);D(0,.09,0,.092,.15,bone,.11);D(0,.17,0,.086,.01,ink)
  }else if(bar){
   D(0,0,0,.084,.29,0xcedeeb,.07);D(0,.18,0,.06,.065,coal)
  }else if(role==='roulette-dealer'){
   B(0,0,.12,.045,.045,.38,ink);D(0,0,.34,.2,.07,coal);D(0,.05,.34,.16,.04,brass)
  }else if(repair){
   B(0,-.12,.10,.065,.48,.06,brass);B(0,-.34,.10,.29,.12,.13,coal)
  }else if(role==='maid'){
   B(0,-.09,.08,.04,1.1,.04,brass);B(0,-.64,.08,.39,.1,.21,aqua)
  }else B(0,0,0,.21,.025,.13,brass)
 })
 const amenities=role==='maid'?[0,1,2].map(n=>part(limbs[1].arm,'Room delivery '+n,0,-.55,.18,({box:B,drum:D})=>{
  B(0,0,.05,.25,.04,.26,brass);
  if(n===0){B(0,.075,.05,.22,.11,.21,bone);B(0,.14,.05,.20,.045,.19,aqua)}
  if(n===1){D(0,.13,.05,.055,.23,aqua,.055,9);D(0,.27,.05,.045,.035,ink,.04,9)}
  if(n===2)B(0,.095,.05,.27,.16,.28,bone)
 })):null;
 const cleaningTools=role==='maid'?[
  part(limbs[1].arm,'Fresh linen basket',0,-.55,.18,({box:B})=>{B(0,.01,0,.32,.11,.26,wood);B(0,.075,0,.27,.11,.23,bone);B(0,.14,0,.24,.055,.20,0xa7dce0);B(0,.17,0,.21,.03,.18,bone);B(-.15,.05,0,.024,.20,.25,brass);B(.15,.05,0,.024,.20,.25,brass)}),
  part(limbs[1].arm,'Inspection clipboard',0,-.55,.16,({box:B})=>{B(0,.10,0,.23,.31,.035,0x263e50);B(0,.10,.024,.19,.26,.014,bone);B(0,.245,.031,.13,.034,.02,brass);for(let n=0;n<3;n++)B(0,.16-n*.065,.036,.13,.013,.008,0x4a726a)})
 ]:null;
 const cup=guest?(()=>{
  const p=batch(T);p.drum(0,.01,0,.066,.059,0xa4e4d9,.077,7);
  p.drum(0,.062,0,.072,.062,0xc0ad67,.075,7);
  const c=p.make("Bar glass");c.position.set(.007,-.57,.118);c.visible=false;
  limbs[1].arm.add(c);return c;
 })():null;
 const mealProp=guest||waiter||guard?new T.Group():null;let mealKey=''
 if(mealProp){mealProp.position.set(.007,-.57,.118);mealProp.visible=false;limbs[1].arm.add(mealProp)}
 function updateMeal(key,create){if(!mealProp)return;if(mealKey!==key){free(mealProp);mealKey=key;if(key)mealProp.add(create())}mealProp.visible=!!key}
 group.name=role;group.scale.setScalar(bodyScale);
 function pose(t,walk,seating=0,support=0,work=0,acting=null){
  for(const {s,arm} of limbs)arm.position.x=s*.295;
  if(cup)cup.visible=acting?.bar==="sip";
  if(guest){
   if(acting?.meal&&acting.hand){const t=acting.type;updateMeal('guest:'+t,()=>t<2?dish(T,t,{saucer:false}):forkModel(T))}
   else if(mealProp)mealProp.visible=false
  }
  if(guard){if(acting?.task==='breakfast')updateMeal('breakfast',()=>mealTray(T,2,0));else if(mealProp)mealProp.visible=false}
  if(waiter){if(acting?.task==='tray')updateMeal('tray:'+acting.first+':'+acting.second+':'+acting.extra,()=>mealTray(T,acting.first,acting.second,acting.extra));else if(mealProp)mealProp.visible=false}
  const sit=cubic(seating),step=Math.sin(8*t),wave=Math.sin(3*t);
  // Keep the soles down as knees bend. The final knee angle uses the
  // actual cushion height, not the table height or an assumed seat.
  const bend=seating>0?Math.acos(Math.max(.04,Math.min(.92,((support+.038-rootY)/bodyScale-ankle-shin)/thigh))):0;
  const h=walk?hipBase:ankle+shin+thigh*Math.cos(bend*sit),lift=h-hipBase;
  top.position.y=.616+lift;head.position.y=1.141+lift;
  top.rotation.x=sit*.075;
  head.rotation.y=.23*Math.sin(t*1.52);head.rotation.x=walk?0:.10+.08*wave+sit*.17;
  for(const {s,leg,arm,lower} of limbs){
   leg.position.y=h;arm.position.y=1.069+lift;
   leg.rotation.x=walk?s*.49*step:-bend*sit;
   lower.rotation.x=walk?Math.max(0,-s*step*.32):bend*sit;
   arm.rotation.x=bar?-1.17+s*.226*Math.sin(5*t):waiter&&s>0?-.92:walk?-s*.38*step:-.16-sit*.80+.175*Math.sin(t*2+s);
   arm.rotation.z=bar?-s*(.19+.13*wave):0;
   if(bar&&work)arm.rotation.x-=.40*work*Math.sin(t*7+s);
   if(dealer){arm.rotation.x=-.50-work*(.51+.21*Math.sin(t*5+s));arm.rotation.z=s*(.10+work*.19);}
   else if(work&&!walk&&s===1){arm.rotation.x-=.54*work;arm.rotation.z-=.18*work;}

  }
  if(guest&&acting&&sit>.98){
   const {beat,amount,elapsed}=acting;
   if(beat==="rest"){
    top.rotation.x-=amount*.13;head.rotation.y+=amount*.38;
    for(const {arm,s} of limbs){arm.rotation.x+=amount*.31;arm.rotation.z+=s*.22*amount;}
   }
   if(["chips","raise","fold"].includes(beat)&&acting.type==="poker"){
    const hand=limbs[1].arm;hand.rotation.x-=amount*(beat==="raise"?1.38:beat==="fold"?.68:1);hand.rotation.z+=amount*(beat==="fold"?.58:-.28);
    top.rotation.x+=.10*amount;
   }
   if(beat==="study"||beat==="deal"&&acting.type==="blackjack"){
    head.rotation.x+=.43*amount;head.rotation.y*=.37;top.rotation.x+=.105*amount;
    for(const {arm,s} of limbs)arm.rotation.x-=.33*amount*(s>0?1:.64);
   }
   if(beat==="win"){
    head.rotation.x-=.15*amount;top.rotation.x-=.11*amount;
    for(const {arm,s} of limbs){arm.rotation.x-=amount*(1.46+.33*Math.sin(elapsed*8+s));arm.rotation.z+=s*.31*amount;}
   }
   if(beat==="loss"){
    head.rotation.x+=.53*amount;head.rotation.y+=.21*Math.sin(elapsed*3)*amount;top.rotation.x+=.22*amount;
    for(const {arm,s} of limbs){arm.rotation.x+=amount*(s<0?.45:-.65);arm.rotation.z+=s*.17*amount;}
   }
  }
  if(waiter&&acting?.bar==="delivery"){
   const tray=limbs[1].arm;tray.rotation.x=-1.12-.26*Math.sin(t*5);tray.rotation.z=-.12;
   head.rotation.x=.24+.08*Math.sin(t*4);
  }
  if(guest&&acting?.meal&&acting.hand){
   const hand=limbs[1].arm,bl=acting.amount
   hand.rotation.x=-.76-(acting.drink?1.56:1.18)*bl;hand.rotation.z=.20+.18*bl
   head.rotation.x=(acting.drink?-.19:.31)*bl;top.rotation.x=.06*bl
   if(mealProp){mealProp.quaternion.copy(hand.quaternion).invert();if(!acting.drink)mealProp.rotateX(-.6*bl)}
  }
  if(guest&&acting?.bar){
   const hand=limbs[1].arm;
   if(acting.bar==="sip"){
    const blend=Math.sin(Math.PI*Math.min(1,acting.elapsed/2.15));
    hand.rotation.x=-1.85-.40*blend;hand.rotation.z=.33*blend;
    head.rotation.x=-.09-.17*blend;
   }else if(acting.bar==="mix"){
    hand.rotation.x=-.49;head.rotation.y=.13*Math.sin(t*2);
   }else if(acting.elapsed<.65){
    hand.rotation.x=-.35-.75*Math.sin(Math.PI*acting.elapsed/.65);
   }
  }
  if(utensil){
   const task=acting?.task
   const delivery=task?.startsWith('amenity:')?Number(task.split(':')[1]):-1
   const cleaning=task==='linen'?0:task==='inspect'?1:-1
   utensil.visible=!!task&&delivery<0&&cleaning<0&&!((task==='tray'||task==='breakfast')&&mealProp?.visible)
   if(cleaningTools)cleaningTools.forEach((v,i)=>v.visible=i===cleaning)
   if(amenities)for(let i=0;i<amenities.length;i++)amenities[i].visible=i===delivery
   const hand=limbs[1].arm
   if(!task&&walk){hand.rotation.x=-.38*step;limbs[0].arm.rotation.x=.38*step}
   if(task){
    const sweep=Math.sin(t*5)
    if(courier){
     const unload=task==='unload';hand.rotation.x=unload?-.95+.27*sweep:-1.22;hand.rotation.z=-.13;limbs[0].arm.rotation.x=hand.rotation.x;limbs[0].arm.rotation.z=.13;top.rotation.x=unload?.16+.08*sweep:0;head.rotation.x=unload?.32:.08;
    }else if(delivery>=0){
     hand.rotation.x=-1.24+(walk?0:.22*sweep);hand.rotation.z=-.12;
     head.rotation.x=(walk?.03:.24);top.rotation.x=walk?0:.08
     if(amenities?.[delivery])amenities[delivery].quaternion.copy(hand.quaternion).invert()
    }else if(cleaning>=0){
     hand.rotation.x=cleaning===0?-1.08+(walk?0:.34*sweep):-1.42+.14*Math.sin(t*7);hand.rotation.z=cleaning===0?-.13:.14;
     top.rotation.x=walk?0:cleaning===0?.12:.07;head.rotation.x=walk?.02:cleaning===0?.28:.34;
     if(cleaning===0&&!walk)limbs[0].arm.rotation.x=-1.05-.23*sweep;
     cleaningTools?.[cleaning]?.quaternion.copy(hand.quaternion).invert()
    }else if(task==='breakfast'){
     hand.rotation.x=-1.24+(walk?0:.18*sweep);hand.rotation.z=-.12;limbs[0].arm.rotation.x=-.96;head.rotation.x=.15;top.rotation.x=walk?0:.06;
    }else if(task==='repair'){
     hand.rotation.x=-1.38+.56*Math.sin(t*7);hand.rotation.z=.16
     head.rotation.x=.25;top.rotation.x=.13+.05*Math.sin(t*7)
    }else if(task==='clean'){
     hand.rotation.x=-.58+.29*sweep;hand.rotation.z=.22*Math.cos(t*5)
     top.rotation.x=.21+.08*sweep;head.rotation.x=.38
    }else if(task==='cook'){
     hand.rotation.x=-1.66+.3*sweep;hand.rotation.z=.17*Math.sin(t*4)
     head.rotation.x=.27;top.rotation.x=.09
    }else if(task==='key'){
     hand.rotation.x=-1.4+.5*Math.cos(t*3);head.rotation.x=.24+.12*sweep
    }else hand.rotation.x=-1.32+.05*sweep
    utensil.quaternion.copy(hand.quaternion).invert()
    if((task==='tray'||task==='breakfast')&&mealProp?.visible)mealProp.quaternion.copy(hand.quaternion).invert()
    if(task==='cook'&&!bar)utensil.rotation.x=.22*sweep
   }
  }
  // At full rest the feet, knees, arms and head are neutral, not a rotated sitting pose.
  const rest=guest?Math.max(0,Math.min(1,acting?.sleep||0)):0;
  if(rest){
   const mix=(v,to)=>v+(to-v)*rest;
   top.position.y=mix(top.position.y,.616);
   head.position.y=mix(head.position.y,1.141);
   top.rotation.x=mix(top.rotation.x,0);
   head.rotation.x=mix(head.rotation.x,0);head.rotation.y=mix(head.rotation.y,0);
   for(const {s,leg,arm,lower} of limbs){
    leg.position.y=mix(leg.position.y,hipBase);
    arm.position.y=mix(arm.position.y,1.069);
    leg.rotation.x=mix(leg.rotation.x,0);lower.rotation.x=mix(lower.rotation.x,0);
    arm.rotation.x=mix(arm.rotation.x,-.045+.018*Math.sin(t*1.9+s));
    arm.rotation.z=mix(arm.rotation.z,acting?.pair?-s*.30:s*.055);
    if(acting?.pair)arm.position.x=mix(arm.position.x,s*.25);
   }
  }
  group.userData.sleep=rest;
  group.userData.seating=seating;
 }
 return {group,pose,reach(point,hand=0){
  if(!point)return;
  const arm=limbs[hand].arm,p=group.worldToLocal(point.clone()).sub(arm.position);
  if(p.lengthSq()>.001&&p.length()<.86)arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),p.normalize());
 }};
}
