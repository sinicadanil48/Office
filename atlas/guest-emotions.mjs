// Result bubbles reflect the actual fictional NPC round, not general mood thresholds.
// Each visible guest has one small plane and a texture updated only on state changes.
const icons=Object.freeze({
 happy:{label:"Радостный",color:"#53dfae",glyph:"☺"},
 calm:{label:"Спокойный",color:"#e4c577",glyph:"•"},
 tense:{label:"Напряжённый",color:"#f8a95b",glyph:"~"},
 angry:{label:"Сердитый",color:"#ff7180",glyph:"☹"},
 sad:{label:"Проигрыш",color:"#ff8794",glyph:"☹"},
 incident:{label:"Конфликт",color:"#ff7180",glyph:"!"}
});
export function emotionKey(mood,incident=false){
 if(incident)return "incident";
 if(mood?.tone&&icons[mood.tone]&&mood.tone!=="incident")return mood.tone;
 const v=mood?.value??64;
 return v>=75?"happy":v>=50?"calm":v>=27?"tense":"angry";
}
export const emotionStyle=key=>icons[key]??icons.calm;
export const resultEmotionKey=(result,incident=false)=>result==="win"?"happy":result==="loss"?"sad":incident?"incident":null;
export function drawEmotion(ctx,key){
 const {color}=emotionStyle(key);
 ctx.clearRect(0,0,96,96);
 ctx.lineCap="round";ctx.lineJoin="round";
 // Subtle shadow and a compact dark circular speech bubble.
 ctx.fillStyle="#130c20c0";ctx.beginPath();ctx.arc(48,46,43,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=color;ctx.strokeStyle="#2c1f37";ctx.lineWidth=4;
 ctx.beginPath();ctx.arc(48,43,36,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(41,76);ctx.lineTo(48,87);ctx.lineTo(55,76);ctx.closePath();ctx.fill();
 ctx.strokeStyle="#271b2e";ctx.fillStyle="#271b2e";ctx.lineWidth=6;
 if(key==="incident"){
  ctx.beginPath();ctx.moveTo(48,24);ctx.lineTo(48,49);ctx.stroke();ctx.beginPath();ctx.arc(48,61,3.8,0,Math.PI*2);ctx.fill();return;
 }
 for(const x of [36,60]){
  if(key==="tense"){
   ctx.beginPath();ctx.moveTo(x-3,35);ctx.lineTo(x+3,35);ctx.stroke();
  }else if(key==="angry"){
   ctx.beginPath();ctx.moveTo(x-6,29+(x<48?0:4));ctx.lineTo(x+6,29+(x<48?4:0));ctx.stroke();
   ctx.beginPath();ctx.arc(x,39,3,0,Math.PI*2);ctx.fill();
  }else{
   ctx.beginPath();ctx.arc(x,35,3.4,0,Math.PI*2);ctx.fill();
  }
 }
 ctx.beginPath();
 if(key==="happy"){ctx.moveTo(34,49);ctx.quadraticCurveTo(48,68,62,49);}
 else if(key==="calm"){ctx.moveTo(40,54);ctx.lineTo(56,54);}
 else if(key==="tense"){ctx.moveTo(36,55);ctx.quadraticCurveTo(43,48,48,55);ctx.quadraticCurveTo(54,62,60,55);}
 else{ctx.moveTo(34,60);ctx.quadraticCurveTo(48,42,62,60);}
 ctx.stroke();
}
export function attachEmotion(T,actor){
 if(typeof document==="undefined")return null;
 const bitmap=document.createElement("canvas");bitmap.width=bitmap.height=96;
 const ctx=bitmap.getContext("2d");if(!ctx)return null;
 const texture=new T.CanvasTexture(bitmap);texture.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,alphaTest:.02});
 const badge=new T.Mesh(new T.PlaneGeometry(.68,.68),material);
 badge.name="Guest emotion";badge.userData.isEmotion=true;badge.renderOrder=5;
 // Isometric camera direction stays fixed while the hall pans/zooms.
 const forward=new T.Quaternion().setFromEuler(new T.Euler(-Math.atan(Math.SQRT1_2),Math.PI/4,0,"YXZ"));
 const yaw=new T.Quaternion(),axis=new T.Vector3(0,1,0),head=actor.getObjectByName("Head");
 actor.add(badge);badge.visible=false;let current=null,changed=0;
 return function update(result,incident,t){
  const key=resultEmotionKey(result,incident);
  if(!key){badge.visible=false;current=null;return;}
  if(current!==key){drawEmotion(ctx,key);texture.needsUpdate=true;changed=t;current=key;badge.userData.tone=key;}
  badge.visible=actor.visible;
  badge.position.set(0,(head?.position.y??1.141)+.70,0);
  badge.quaternion.copy(yaw.setFromAxisAngle(axis,-actor.rotation.y)).multiply(forward);
  const fraction=Math.min(1,Math.max(0,(t-changed)/.52));
  badge.scale.setScalar(1+.12*Math.sin(Math.PI*fraction));
 };
}
