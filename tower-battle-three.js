(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeTowerBattleThree=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const palette={
  player:{main:0x43d8cd,deep:0x172e37,glass:0x31535b,bright:0xffd18a,secondary:0x89f3e7,style:"standard"},
  opponent:{main:0xff7658,deep:0x3e2b2a,glass:0x70483d,bright:0xffb078,secondary:0xff9a70,style:"standard"}
 };
 function setTheme(side,colors={}){
  if(!palette[side])return false;
  ["main","deep","glass","bright","secondary"].forEach(key=>{
   const value=colors[key];if(value===undefined||value===null)return;
   const parsed=typeof value==="string"?parseInt(value.replace(/^#/,""),16):Number(value);
   if(Number.isFinite(parsed))palette[side][key]=parsed>>>0;
  });
  if(["standard","cyberpunk","golden","biotech","citadel"].includes(colors.style))palette[side].style=colors.style;
  return true;
 }
 function getPalette(){return Object.freeze({player:Object.freeze({...palette.player}),opponent:Object.freeze({...palette.opponent})});}
 function blueprint(power={},side="player"){
  const metrics=power&&power.metrics||{};
  const overall=Math.max(1,Number(power.overall)||80);
  const explicitFloors=power&&power.towerFloorsBuilt!==undefined?power.towerFloorsBuilt:(metrics.floors!==undefined?metrics.floors:1);
  const floors=clamp(Math.round(Number(explicitFloors)||1),1,5);
  const upgrades=clamp(Math.round(Number(metrics.upgradeLevels||0)/5),0,12);
  return Object.freeze({side,floors,upgrades,height:2.3+floors*1.18+upgrades*.035+Math.min(.9,overall/1800),overall,
   attack:Math.max(1,Number(power.attack)||80),defense:Math.max(1,Number(power.defense)||82)});
 }
 const TIMING=Object.freeze({practiceRoundMs:8500,practicePrepMs:3000,practiceFinishHoldMs:2400,liveRoundMs:5600,projectileMs:1450,collapseMs:2600,liveFinishChargeMs:780});
 function damageAmount(attack,defense,critical=false,sabotage=false){
  const ratio=Math.max(.35,Number(attack)||1)/Math.max(1,Number(defense)||1);
  return clamp(14+ratio*12+(critical?8:0)+(sabotage?5:0),14,38);
 }
 function intersectUnitSphereSegment(start,end){
  const px=Number(start?.x)||0,py=Number(start?.y)||0,pz=Number(start?.z)||0;
  const dx=(Number(end?.x)||0)-px,dy=(Number(end?.y)||0)-py,dz=(Number(end?.z)||0)-pz;
  const c=px*px+py*py+pz*pz-1;
  if(c<=0)return 0;
  const a=dx*dx+dy*dy+dz*dz;
  if(a<1e-12)return null;
  const b=2*(px*dx+py*dy+pz*dz),discriminant=b*b-4*a*c;
  if(discriminant<0)return null;
  const root=Math.sqrt(discriminant),near=(-b-root)/(2*a),far=(-b+root)/(2*a);
  if(near>=0&&near<=1)return near;
  if(far>=0&&far<=1)return far;
  return null;
 }
 function collapsePose(progress,direction=1){
  const t=clamp(Number(progress)||0,0,1),eased=1-Math.pow(1-t,3),lean=direction<0?-1:1;
  return Object.freeze({tilt:lean*1.16*eased,shift:-lean*.52*eased,drop:.24*eased});
 }
 function mount(root,initial={}){
  if(!root)return null;
  const canvas=root.querySelector("canvas");
  const view=root.ownerDocument&&root.ownerDocument.defaultView;
  const THREE=view&&view.THREE,previewMode=initial.preview===true;
  if(!canvas||!THREE||!THREE.WebGLRenderer)return null;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});}
  catch(error){console.warn("3D battle arena could not initialize",error);return null;}
  renderer.setPixelRatio(Math.min(Number(view.devicePixelRatio)||1,Number(view.innerWidth)<700?1.12:1.35));
  renderer.setClearColor(0x061321,0);
  if("outputColorSpace" in renderer&&THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;
  if(THREE.ACESFilmicToneMapping!==undefined)renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x171f2a);
  scene.fog=new THREE.FogExp2(0x17232d,.019);
  const camera=new THREE.PerspectiveCamera(40,1,.1,140);
  camera.position.set(0,10.2,23);camera.lookAt(0,4.2,0);
  const $=selector=>root.querySelector(selector);
   const pushDebris=item=>{
    if(debris.length>=190){const old=debris.shift();if(old.light)scene.remove(old.light);else{scene.remove(old.mesh);releaseTree(old.mesh);}}
    debris.push(item);
   };
   const pushImpact=item=>{
    if(impacts.length>=48){const old=impacts.shift();scene.remove(old.mesh);releaseTree(old.mesh);}
    impacts.push(item);
   };
   function trackFloatingLabel(node,side,heightFactor=.64){
    const occupied=new Set(floatingLabels.filter(item=>item.side===side).map(item=>item.stackIndex));
    let stackIndex=0;while(occupied.has(stackIndex))stackIndex++;
    floatingLabels.push({node,side,heightFactor,stackIndex});
    node.addEventListener("animationend",()=>{const index=floatingLabels.findIndex(item=>item.node===node);if(index>=0)floatingLabels.splice(index,1);node.remove();},{once:true});
   }
   function updateFloatingLabels(){
    if(!floatingLabels.length)return;
    camera.updateMatrixWorld();
    for(let index=0;index<floatingLabels.length;index++){
     const item=floatingLabels[index];if(!item.node.isConnected)continue;
     const tower=item.side==="player"?playerTower:opponentTower;if(!tower)continue;
     const point=labelProjectScratch.set(tower.position.x,.34+tower.userData.spec.height*item.heightFactor,.82).project(camera);
     const x=(point.x*.5+.5)*width,y=(-point.y*.5+.5)*height;
     item.node.style.left=clamp(x,34,width-34)+"px";
     item.node.style.top=clamp(y-item.stackIndex*42,30,height-38)+"px";
     item.node.style.transform="translate(-50%,-110%)";
    }
   }
   function triggerArenaFlash(color,alpha=.22){
    if(!flashLayer||!view.requestAnimationFrame)return;
    flashLayer.style.setProperty("--tb-flash-color","#"+Number(color).toString(16).padStart(6,"0"));
    flashLayer.style.setProperty("--tb-flash-alpha",String(clamp(alpha,0,.42)));
    flashLayer.classList.remove("active");
    view.requestAnimationFrame(()=>flashLayer.classList.add("active"));
   }
  const calloutLayer=root.ownerDocument.createElement("div");calloutLayer.className="tb-hit-callouts";calloutLayer.setAttribute("aria-hidden","true");root.appendChild(calloutLayer);
   const flashLayer=root.ownerDocument.createElement("div");flashLayer.className="tb-arena-flash";flashLayer.setAttribute("aria-hidden","true");root.appendChild(flashLayer);
   const floatingLabels=[];
   const labelProjectScratch=new THREE.Vector3();
  const status=$("[data-arena-status]")||$("#tbLiveArenaStatus");
  const roundLabel=$("[data-arena-round]")||$("#tbLiveArenaRound");
  const ownLabel=$("[data-arena-player]")||$("#tbLiveArenaPlayer");
  const rivalLabel=$("[data-arena-opponent]")||$("#tbLiveArenaOpponent");
  const say=(node,value)=>{
   if(!node)return;
   const text=String(value??"");
   if(node.textContent!==text)node.textContent=text;
  };
  const hpNodes={
   player:{bar:$("[data-hp-player-bar]"),value:$("[data-hp-player-value]"),side:$("[data-hp-player]")},
   opponent:{bar:$("[data-hp-opponent-bar]"),value:$("[data-hp-opponent-value]"),side:$("[data-hp-opponent]")}
  };
  let health={player:100,opponent:100};
  const material=(color,emissive=0,extra={})=>new THREE.MeshStandardMaterial(Object.assign({
   color,emissive,emissiveIntensity:emissive?0.42:0.05,metalness:.62,roughness:.32
  },extra));
  const makeCanvasTexture=(draw,width=512,height=512)=>{
   const canvas=root.ownerDocument.createElement("canvas");canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext("2d");draw(ctx,width,height);
   const texture=new THREE.CanvasTexture(canvas);
   texture.colorSpace=THREE.SRGBColorSpace||texture.colorSpace;
   texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4);
   texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;
   return texture;
  };
  const skyEnvironment=makeCanvasTexture((ctx,w,h)=>{
   const sky=ctx.createLinearGradient(0,0,0,h);
   [[0,"#101b2a"],[.2,"#273747"],[.38,"#59636b"],[.48,"#d1a183"],[.54,"#f0c99d"],[.64,"#596978"],[.82,"#263644"],[1,"#111c29"]].forEach(([stop,color])=>sky.addColorStop(stop,color));
   ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
   const sun=ctx.createRadialGradient(w*.74,h*.49,2,w*.74,h*.49,h*.17);
   sun.addColorStop(0,"rgba(255,231,190,.96)");sun.addColorStop(.16,"rgba(255,203,151,.46)");sun.addColorStop(1,"rgba(255,185,133,0)");
   ctx.fillStyle=sun;ctx.fillRect(0,0,w,h);
   ctx.fillStyle="rgba(13,23,32,.72)";
   for(let i=0;i<42;i++){
    const x=i*w/42,base=h*.54-(i%5)*2.5,height=9+((i*17)%19)*1.45,width=w/42+1;
    ctx.fillRect(x,base-height,width,height);
    for(let row=0;row<Math.floor(height/8);row++)if((i+row)%3===0){
     ctx.fillStyle="rgba(239,190,133,.48)";ctx.fillRect(x+2,base-height+row*8+3,2,2);
     ctx.fillStyle="rgba(13,23,32,.72)";
    }
   }
   for(let i=0;i<110;i++){
    const x=Math.random()*w,y=h*(.57+Math.random()*.38);
    ctx.fillStyle=i%4===0?"rgba(255,202,145,.24)":"rgba(116,177,188,.12)";
    ctx.fillRect(x,y,1+Math.random()*4,1);
   }
  },512,256);
  skyEnvironment.mapping=THREE.EquirectangularReflectionMapping;skyEnvironment.wrapS=THREE.RepeatWrapping;skyEnvironment.wrapT=THREE.ClampToEdgeWrapping;
  scene.background=skyEnvironment;scene.environment=skyEnvironment;
  const asphaltTexture=makeCanvasTexture((ctx,w,h)=>{
   ctx.fillStyle="#252e34";ctx.fillRect(0,0,w,h);
   for(let i=0;i<1450;i++){
    const x=Math.random()*w,y=Math.random()*h,r=.4+Math.random()*2.2;
    ctx.fillStyle=i%3===0?"rgba(193,205,202,.055)":"rgba(4,9,13,.12)";
    ctx.beginPath();ctx.ellipse(x,y,r*1.7,r*.65,Math.random()*Math.PI,0,Math.PI*2);ctx.fill();
   }
   for(let i=0;i<34;i++){
    const x=Math.random()*w,y=Math.random()*h;
    ctx.strokeStyle="rgba(170,190,190,.035)";ctx.lineWidth=1+Math.random()*2;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.random()*38,y+Math.random()*12);ctx.stroke();
   }
  });
  const concreteTexture=makeCanvasTexture((ctx,w,h)=>{
   ctx.fillStyle="#747d7d";ctx.fillRect(0,0,w,h);
   for(let i=0;i<1400;i++){
    const x=Math.random()*w,y=Math.random()*h;
    ctx.fillStyle=i%3===0?"rgba(255,255,255,.07)":"rgba(15,24,28,.085)";
    ctx.fillRect(x,y,1+Math.random()*4,1+Math.random()*3);
   }
   ctx.strokeStyle="rgba(22,34,40,.16)";ctx.lineWidth=2;
   for(let y=48;y<h;y+=96){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  });
  const pavingTexture=makeCanvasTexture((ctx,w,h)=>{
   ctx.fillStyle="#596469";ctx.fillRect(0,0,w,h);
   const tile=64;
   for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){
    const shade=78+((x/tile*7+y/tile*11)%4)*5;
    const gradient=ctx.createLinearGradient(x,y,x+tile,y+tile);
    gradient.addColorStop(0,"rgb("+(shade+12)+","+(shade+16)+","+(shade+18)+")");
    gradient.addColorStop(1,"rgb("+shade+","+(shade+4)+","+(shade+6)+")");
    ctx.fillStyle=gradient;ctx.fillRect(x+2,y+2,tile-4,tile-4);
    ctx.strokeStyle="rgba(17,27,32,.42)";ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,tile-2,tile-2);
    ctx.strokeStyle="rgba(225,232,224,.08)";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x+7,y+tile-8);ctx.lineTo(x+tile-9,y+7);ctx.stroke();
   }
   for(let i=0;i<1100;i++){
    ctx.fillStyle=i%2?"rgba(240,245,238,.045)":"rgba(8,17,22,.07)";
    ctx.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);
   }
  });
  const turfTexture=makeCanvasTexture((ctx,w,h)=>{
   ctx.fillStyle="#20392e";ctx.fillRect(0,0,w,h);
   for(let i=0;i<5200;i++){
    const x=Math.random()*w,y=Math.random()*h;
    ctx.strokeStyle=i%4===0?"rgba(132,170,113,.38)":"rgba(75,125,83,.26)";
    ctx.lineWidth=.6+Math.random()*1.1;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(Math.random()-.5)*5,y-2-Math.random()*8);ctx.stroke();
   }
   for(let i=0;i<120;i++){
    ctx.fillStyle="rgba(173,190,126,.13)";
    ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,1+Math.random()*2,0,Math.PI*2);ctx.fill();
   }
  });
  const hexTexture=makeCanvasTexture((ctx,w,h)=>{
   ctx.clearRect(0,0,w,h);ctx.strokeStyle="rgba(142,255,241,.82)";ctx.lineWidth=2.2;
   const size=25,stepX=size*1.72,stepY=size*1.5;
   for(let row=-1;row<h/stepY+2;row++)for(let col=-1;col<w/stepX+2;col++){
    const cx=col*stepX+(row%2)*stepX*.5,cy=row*stepY;
    ctx.beginPath();
    for(let i=0;i<6;i++){const angle=Math.PI/3*i;const x=cx+Math.cos(angle)*size,y=cy+Math.sin(angle)*size;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.closePath();ctx.stroke();
   }
  });
  asphaltTexture.repeat.set(1.15,2.8);concreteTexture.repeat.set(5,4);pavingTexture.repeat.set(5,3.8);turfTexture.repeat.set(2.6,7.5);hexTexture.repeat.set(1,1);
  const shared={
   boxGeometry:new THREE.BoxGeometry(1,1,1),
   windowGeometry:new THREE.BoxGeometry(.5,.3,.035),
   sideWindowGeometry:new THREE.BoxGeometry(.035,.3,.5),
   floorStripGeometry:new THREE.BoxGeometry(1,.075,.075),
   floorPlateGeometry:new THREE.BoxGeometry(1,.055,1),
   skylineWindowGeometry:new THREE.BoxGeometry(.14,.17,.025),
   wheelGeometry:new THREE.CylinderGeometry(.13,.13,.085,10),
   headlightBeamGeometry:new THREE.ConeGeometry(.32,1.65,14,1,true),
   poleGeometry:new THREE.CylinderGeometry(.025,.045,1,7),
   sphereGeometry:new THREE.SphereGeometry(1,9,7),
   laserBeamGeometry:new THREE.CylinderGeometry(.78,1,1,12,1,true),
   laserCoreGeometry:new THREE.CylinderGeometry(.2,.24,1,10,1,true),
   hexTexture,asphaltTexture,concreteTexture,pavingTexture,turfTexture
  };
  const env={
   floor:material(0x909a98,0x071522,{map:pavingTexture,metalness:.08,roughness:.86}),
   asphalt:material(0x8b9698,0x09131a,{map:asphaltTexture,metalness:.23,roughness:.3}),
   platform:material(0x29343a,0x0d1d24,{metalness:.8,roughness:.3}),
   sidewalk:material(0x9ca5a0,0x111719,{map:pavingTexture,metalness:.12,roughness:.84}),
   lawn:material(0x72906d,0x0d1b14,{map:turfTexture,metalness:0,roughness:1}),
   soil:material(0x2d3b31,0x101b14,{roughness:.98,metalness:0}),
   curb:material(0x40474a,0x091116,{metalness:.68,roughness:.42}),
   steel:material(0x222b31,0x172b32,{emissiveIntensity:.28,metalness:.88,roughness:.24}),
   skyline:material(0x18232c,0x07111a,{metalness:.42,roughness:.65}),
   skylineGlass:material(0x6a8c91,0x183a40,{emissiveIntensity:.52,metalness:.2,roughness:.22}),
   warmWindow:new THREE.MeshBasicMaterial({color:0xf6d8a4,transparent:true,opacity:.82}),
   coolWindow:new THREE.MeshBasicMaterial({color:0x72d9d4,transparent:true,opacity:.76}),
   center:material(0x8ffff0,0x1faaa4,{emissiveIntensity:2,metalness:.18,roughness:.2}),
   deck:material(0x17242a,0x06121e,{metalness:.68,roughness:.38}),
   deckEdge:new THREE.LineBasicMaterial({color:0x8d9a98,transparent:true,opacity:.28}),
   lane:new THREE.MeshBasicMaterial({color:0xe6e1d3,transparent:true,opacity:.72}),
   wetReflection:new THREE.MeshBasicMaterial({color:0x91c5c6,transparent:true,opacity:.095,depthWrite:false}),
   streetLamp:new THREE.MeshStandardMaterial({color:0x283238,metalness:.86,roughness:.24}),
   lampGlow:new THREE.MeshBasicMaterial({color:0xffe3b2,transparent:true,opacity:.96}),
   treeTrunk:material(0x413b32,0x17110c,{roughness:.94}),
   foliage:material(0x263f39,0x10251f,{roughness:.9}),
   carGlass:material(0x334750,0x10252b,{metalness:.42,roughness:.2}),
   tire:material(0x101519,0x040608,{metalness:.12,roughness:.85}),
   headlight:new THREE.MeshBasicMaterial({color:0xfff0cf}),
   headlightBeam:new THREE.MeshBasicMaterial({color:0xffdca0,transparent:true,opacity:.075,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),
   taillight:new THREE.MeshBasicMaterial({color:0xff5948})
  };
  const ambient=new THREE.HemisphereLight(0xb9cbd3,0x25231f,1.48);scene.add(ambient);
  const keyLight=new THREE.DirectionalLight(0xe4e9e4,2.15);keyLight.position.set(-11,18,9);scene.add(keyLight);
  const horizonLight=new THREE.DirectionalLight(0xffc58a,1.18);horizonLight.position.set(8,7,-14);scene.add(horizonLight);
  const warmLight=new THREE.PointLight(0xf1bd83,30,30,2);warmLight.position.set(0,8,-4);scene.add(warmLight);
  const blueLight=new THREE.PointLight(0x65c9d5,26,22,2);blueLight.position.set(-6,6,2);scene.add(blueLight);
  const redLight=new THREE.PointLight(0xff8764,26,22,2);redLight.position.set(6,6,2);scene.add(redLight);
  const impactLight=new THREE.PointLight(0xffffff,0,18,2);scene.add(impactLight);
  let impactLightUntil=0,impactLightPeak=0;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(48,42),env.floor);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.2,-2.2);scene.add(ground);
  const arenaFoundation=new THREE.Mesh(new THREE.CylinderGeometry(12.45,13.05,.34,16),env.platform);
  arenaFoundation.position.set(0,-.245,-2.2);arenaFoundation.receiveShadow=true;arenaFoundation.visible=!previewMode;scene.add(arenaFoundation);
  const foundationRim=new THREE.Mesh(new THREE.TorusGeometry(12.28,.075,10,128),new THREE.MeshBasicMaterial({color:0x5cded5,transparent:true,opacity:.72,blending:THREE.AdditiveBlending}));
  foundationRim.rotation.x=Math.PI/2;foundationRim.position.set(0,-.066,-2.2);foundationRim.visible=!previewMode;scene.add(foundationRim);
  const foundationInnerRim=new THREE.Mesh(new THREE.TorusGeometry(11.62,.026,7,128),new THREE.MeshBasicMaterial({color:0x9bb7b5,transparent:true,opacity:.34}));
  foundationInnerRim.rotation.x=Math.PI/2;foundationInnerRim.position.set(0,-.061,-2.2);foundationInnerRim.visible=!previewMode;scene.add(foundationInnerRim);
  for(let index=0;index<16;index++){
   const angle=index*Math.PI/8,guide=new THREE.Mesh(shared.boxGeometry,new THREE.MeshBasicMaterial({color:index%2?0x4abeb8:0xe0b77b,transparent:true,opacity:.58,blending:THREE.AdditiveBlending}));
   guide.scale.set(1.05,.018,.042);guide.position.set(Math.cos(angle)*11.88,-.057,-2.2+Math.sin(angle)*11.88);guide.rotation.y=-angle;guide.visible=!previewMode;scene.add(guide);
  }
  const factionPads=[];
  for(const side of [-1,1]){
   const factionColor=side<0?palette.player.secondary:palette.opponent.secondary;
   const pad=new THREE.Mesh(new THREE.CylinderGeometry(2.03,2.22,.18,8),env.deck);
   pad.position.set(side*4.3,-.045,0);pad.visible=!previewMode;scene.add(pad);
   const padRim=new THREE.Mesh(new THREE.TorusGeometry(2.02,.045,9,72),new THREE.MeshBasicMaterial({color:factionColor,transparent:true,opacity:.82,blending:THREE.AdditiveBlending}));
   padRim.rotation.x=Math.PI/2;padRim.position.set(side*4.3,.052,0);padRim.visible=!previewMode;scene.add(padRim);
   const padInner=new THREE.Mesh(new THREE.TorusGeometry(1.82,.018,6,72),new THREE.MeshBasicMaterial({color:0xd9e8e4,transparent:true,opacity:.4}));
   padInner.rotation.x=Math.PI/2;padInner.position.set(side*4.3,.056,0);padInner.visible=!previewMode;scene.add(padInner);
   for(let index=0;index<4;index++){
    const angle=Math.PI*.25+index*Math.PI*.5,marker=new THREE.Mesh(shared.boxGeometry,new THREE.MeshBasicMaterial({color:factionColor,transparent:true,opacity:.88}));
    marker.scale.set(.34,.022,.055);marker.position.set(side*4.3+Math.cos(angle)*2.12,.06,Math.sin(angle)*2.12);marker.rotation.y=-angle;marker.visible=!previewMode;scene.add(marker);
   }
   factionPads.push({side,padRim,padInner});
  }
  const arenaPylons=[];
  for(const side of [-1,1])for(const z of [-7.8,5.3]){
   const pylon=new THREE.Group(),base=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,.28,8),env.steel);
   base.position.y=.12;pylon.add(base);
   const column=new THREE.Mesh(new THREE.CylinderGeometry(.09,.16,2.25,8),env.steel);column.position.y=1.36;pylon.add(column);
   const lightBar=new THREE.Mesh(new THREE.CylinderGeometry(.135,.135,.82,8),new THREE.MeshBasicMaterial({color:side<0?0x5ce8db:0xff9a72,transparent:true,opacity:.72,blending:THREE.AdditiveBlending}));
   lightBar.position.y=1.82;pylon.add(lightBar);
   const cap=new THREE.Mesh(new THREE.OctahedronGeometry(.2,1),new THREE.MeshBasicMaterial({color:0xe5f5ee,emissive:side<0?0x287a79:0x8e3d2c,emissiveIntensity:1.6}));
   cap.position.y=2.58;pylon.add(cap);
   pylon.position.set(side*9.15,0,z);pylon.visible=!previewMode;scene.add(pylon);
   const glow=new THREE.PointLight(side<0?0x5ce8db:0xff9a72,4.2,8,2);glow.position.set(side*9.15,2.1,z);glow.visible=!previewMode;scene.add(glow);
   arenaPylons.push({lightBar,cap,glow,phase:side+z});
  }
  const arenaScreenTexture=makeCanvasTexture((ctx,w,h)=>{
   const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#102433");bg.addColorStop(.55,"#1b3c46");bg.addColorStop(1,"#111f2d");
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
   ctx.strokeStyle="rgba(116,244,226,.9)";ctx.lineWidth=7;ctx.strokeRect(12,12,w-24,h-24);
   ctx.strokeStyle="rgba(255,207,146,.65)";ctx.lineWidth=2;ctx.strokeRect(26,26,w-52,h-52);
   ctx.textAlign="center";ctx.textBaseline="middle";
   ctx.fillStyle="#f1d29e";ctx.font="bold 48px Arial";ctx.fillText("CORPORATE",w/2,h*.39);
   ctx.fillStyle="#8ff4e7";ctx.font="bold 66px Arial";ctx.fillText("BATTLE",w/2,h*.67);
   ctx.fillStyle="rgba(220,244,241,.72)";ctx.font="18px Arial";ctx.fillText("EXECUTIVE DISTRICT · ARENA",w/2,h*.86);
  },512,256);
  const arenaScreens=[];
  for(const side of [-1,1]){
   const panel=new THREE.Mesh(new THREE.PlaneGeometry(2.25,1.12),new THREE.MeshBasicMaterial({map:arenaScreenTexture,transparent:true,opacity:.94,side:THREE.DoubleSide}));
   panel.position.set(side*8.15,3.55,-1.7);panel.rotation.y=side<0?.16:-.16;panel.visible=!previewMode;scene.add(panel);
   const frame=new THREE.Mesh(shared.boxGeometry,env.steel);frame.scale.set(2.36,1.23,.09);frame.position.set(side*8.15,3.55,-1.78);frame.visible=!previewMode;scene.add(frame);panel.position.z=-1.72;
   arenaScreens.push(panel);
  }
  const road=new THREE.Mesh(new THREE.PlaneGeometry(6.15,25),env.asphalt);road.rotation.x=-Math.PI/2;road.position.set(0,-.075,-1.45);road.visible=!previewMode;scene.add(road);
  const sidewalks=[];
  for(const side of [-1,1]){
   const pavement=new THREE.Mesh(new THREE.PlaneGeometry(1.45,23),env.sidewalk);pavement.rotation.x=-Math.PI/2;pavement.position.set(side*3.78,-.065,-1.45);pavement.visible=!previewMode;scene.add(pavement);sidewalks.push(pavement);
   const curb=new THREE.Mesh(shared.boxGeometry,env.curb);curb.scale.set(.11,.12,23);curb.position.set(side*3.08,-.025,-1.45);curb.visible=!previewMode;scene.add(curb);
   const plaza=new THREE.Mesh(shared.boxGeometry,env.deck);plaza.scale.set(2.7,.24,3.8);plaza.position.set(side*4.55,-.075,-.15);plaza.visible=!previewMode;scene.add(plaza);
   const plazaEdge=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.72,.25,3.82)),env.deckEdge);plazaEdge.position.copy(plaza.position);plazaEdge.visible=!previewMode;scene.add(plazaEdge);
  }
  for(let i=0;i<13;i++){
   const dash=new THREE.Mesh(shared.boxGeometry,env.lane);dash.scale.set(.045,.016,.78);dash.position.set(0,-.055,-10+i*1.72);dash.visible=!previewMode;scene.add(dash);
  }
  for(let i=0;i<7;i++){
   const stripe=new THREE.Mesh(shared.boxGeometry,env.lane);stripe.scale.set(.52,.018,.72);stripe.position.set(-2.45+i*.815,-.053,2.45);stripe.visible=!previewMode;scene.add(stripe);
  }
  for(const side of [-1,1]){
   const edgeLine=new THREE.Mesh(shared.boxGeometry,env.lane);edgeLine.scale.set(.045,.016,22.5);edgeLine.position.set(side*2.85,-.055,-1.45);edgeLine.visible=!previewMode;scene.add(edgeLine);
  }
  for(let i=0;i<12;i++){
   const puddle=new THREE.Mesh(new THREE.PlaneGeometry(.5+Math.random()*1.1,.12+Math.random()*.2),env.wetReflection);
   puddle.rotation.x=-Math.PI/2;puddle.rotation.z=(Math.random()-.5)*.24;puddle.position.set((Math.random()-.5)*4.7,-.052,-9+i*1.58);puddle.visible=!previewMode;scene.add(puddle);
  }
  const skyline=new THREE.Group();scene.add(skyline);
  const skylineWindows=new THREE.InstancedMesh(shared.skylineWindowGeometry,env.warmWindow,2200);
  const skylineDummy=new THREE.Object3D();let skylineWindowCount=0;
  for(let i=0;i<22;i++){
   const side=i%2===0?-1:1,depth=-12.2-(i%4)*2.1;
   const x=(i<11?-1:1)*(7.8+(i%6)*1.38);
   const h=3.1+((i*17)%13)*.48,w=1.05+((i*7)%4)*.35,d=.88;
   const block=new THREE.Mesh(shared.boxGeometry,env.skyline);block.scale.set(w,h,d);block.position.set(x,h/2-.08,depth);skyline.add(block);
   const rows=Math.floor(h/.62),cols=Math.max(2,Math.floor(w/.34));
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    skylineDummy.position.set(x+(col-(cols-1)/2)*(w/(cols+.25)),.42+row*.59,depth+d/2+.014);
    skylineDummy.scale.set(.13,.19,.025);skylineDummy.rotation.set(0,0,0);skylineDummy.updateMatrix();
    skylineWindows.setMatrixAt(skylineWindowCount,skylineDummy.matrix);
    skylineWindows.setColorAt(skylineWindowCount,new THREE.Color((row+col+i)%5===0?0x77c8ca:0xf1c78d));
    skylineWindowCount++;
   }
  }
  // A layered business district replaces the flat row of cube silhouettes behind the arena.
  const skylineLandmarks=[
   {x:-11.1,z:-19.5,w:2.25,d:1.55,h:10.4,type:"artdeco"},
   {x:-8.35,z:-22.8,w:1.72,d:1.35,h:7.6,type:"glass"},
   {x:9.15,z:-20.2,w:2.10,d:1.48,h:9.2,type:"stepped"},
   {x:12.0,z:-24.2,w:1.95,d:1.42,h:8.1,type:"glass"},
   {x:-14.0,z:-27.5,w:2.2,d:1.7,h:7.2,type:"stepped"},
   {x:14.5,z:-29.0,w:2.35,d:1.8,h:8.6,type:"artdeco"}
  ];
  const skylineTrim=material(0x364b57,0x152832,{metalness:.72,roughness:.36});
  const skylineGlass=material(0x547b89,0x173a47,{emissiveIntensity:.56,metalness:.22,roughness:.2});
  const landmarkDummy=new THREE.Object3D();
  for(let buildingIndex=0;buildingIndex<skylineLandmarks.length;buildingIndex++){
   const item=skylineLandmarks[buildingIndex];
   const block=new THREE.Mesh(shared.boxGeometry,env.skyline);
   block.scale.set(item.w,item.h,item.d);block.position.set(item.x,item.h/2-.08,item.z);skyline.add(block);
   const podium=new THREE.Mesh(shared.boxGeometry,skylineTrim);
   podium.scale.set(item.w+.22,.36,item.d+.20);podium.position.set(item.x,.12,item.z);skyline.add(podium);
   const roofCap=new THREE.Mesh(shared.boxGeometry,skylineTrim);
   roofCap.scale.set(item.w+.16,.16,item.d+.14);roofCap.position.set(item.x,item.h-.04,item.z);skyline.add(roofCap);
   const frontZ=item.z+item.d/2+.025,rows=Math.floor(item.h/.54),cols=Math.max(2,Math.floor(item.w/.30));
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    landmarkDummy.position.set(item.x+(col-(cols-1)/2)*(item.w/(cols+.15)),.43+row*.52,frontZ);
    landmarkDummy.scale.set(.12,.22,.025);landmarkDummy.rotation.set(0,0,0);landmarkDummy.updateMatrix();
    skylineWindows.setMatrixAt(skylineWindowCount,landmarkDummy.matrix);
    const color=(row+col+buildingIndex)%6===0?0x77c8ca:(row+buildingIndex)%4===0?0xffd5a0:0xc2d0cf;
    skylineWindows.setColorAt(skylineWindowCount,new THREE.Color(color));
    skylineWindowCount++;
   }
   for(const side of [-1,1]){
    const fin=new THREE.Mesh(shared.boxGeometry,skylineTrim);
    fin.scale.set(.065,item.h*.92,.12);fin.position.set(item.x+side*(item.w*.39),item.h*.47,item.z+item.d/2+.04);skyline.add(fin);
   }
   if(item.type==="artdeco"){
    const crown=new THREE.Mesh(new THREE.CylinderGeometry(.10,.62,1.15,4),skylineTrim);
    crown.rotation.y=Math.PI/4;crown.position.set(item.x,item.h+.60,item.z);skyline.add(crown);
    const needle=new THREE.Mesh(shared.poleGeometry,skylineTrim);
    needle.scale.set(.42,1.65,.42);needle.position.set(item.x,item.h+1.93,item.z);skyline.add(needle);
   }else if(item.type==="stepped"){
    const setback=new THREE.Mesh(shared.boxGeometry,env.skyline);
    setback.scale.set(item.w*.70,.9,item.d*.72);setback.position.set(item.x,item.h+.46,item.z);skyline.add(setback);
    const beacon=new THREE.Mesh(new THREE.OctahedronGeometry(.16,1),env.coolWindow);
    beacon.position.set(item.x,item.h+1.05,item.z);skyline.add(beacon);
   }
  }
  skylineWindows.count=skylineWindowCount;skylineWindows.instanceMatrix.needsUpdate=true;
  if(skylineWindows.instanceColor)skylineWindows.instanceColor.needsUpdate=true;skyline.add(skylineWindows);
  const park=new THREE.Group();park.name="ExecutiveArenaLandscapedDistrict";scene.add(park);
  const canopyTransforms=[],trunkTransforms=[],branchTransforms=[],grassTransforms=[];
  for(const side of [-1,1]){
   const lawn=new THREE.Mesh(new THREE.PlaneGeometry(2.25,22.4),env.lawn);
   lawn.rotation.x=-Math.PI/2;lawn.position.set(side*6.55,-.043,-1.55);park.add(lawn);
   const lawnEdge=new THREE.Mesh(shared.boxGeometry,env.curb);
   lawnEdge.scale.set(.075,.09,22.4);lawnEdge.position.set(side*5.38,-.005,-1.55);park.add(lawnEdge);
   const walkEdge=new THREE.Mesh(shared.boxGeometry,env.deckEdge);
   walkEdge.scale.set(.035,.025,22.2);walkEdge.position.set(side*7.66,-.018,-1.55);park.add(walkEdge);
   for(let i=0;i<4;i++){
    const z=-7.6+i*4.15,x=side*(6.48+(i%2)*.20);
    const bed=new THREE.Mesh(shared.boxGeometry,env.curb);bed.scale.set(1.56,.34,1.52);bed.position.set(x,.08,z);park.add(bed);
    const soil=new THREE.Mesh(shared.boxGeometry,env.soil);soil.scale.set(1.40,.035,1.36);soil.position.set(x,.265,z);park.add(soil);
    const rim=new THREE.Mesh(shared.boxGeometry,env.platform);rim.scale.set(1.48,.055,1.44);rim.position.set(x,.292,z);park.add(rim);
    trunkTransforms.push({x,y:.98,z,sx:.16,sy:1.55,sz:.16});
    for(let branch=0;branch<3;branch++){
     const lean=branch-1;
     branchTransforms.push({x:x+lean*.13,y:1.72+Math.abs(lean)*.06,z:z+(branch%2?.13:-.13),sx:.075,sy:.65,sz:.075,rz:lean*.32});
    }
    const crownLobes=[
     {dx:-.34,dy:2.08,dz:-.15,sx:.73,sy:.73,sz:.70},
     {dx:.30,dy:2.12,dz:.16,sx:.66,sy:.69,sz:.65},
     {dx:0,dy:2.48,dz:-.02,sx:.66,sy:.72,sz:.62},
     {dx:-.08,dy:1.86,dz:.30,sx:.48,sy:.49,sz:.44}
    ];
    for(let index=0;index<crownLobes.length;index++){
     const lobe=crownLobes[index];
     canopyTransforms.push({x:x+lobe.dx,y:lobe.dy,z:z+lobe.dz,sx:lobe.sx,sy:lobe.sy,sz:lobe.sz,ry:i*.22+index*.47,rx:(index-1)*.07});
    }
    for(let tuft=0;tuft<7;tuft++){
     const tx=x-.55+tuft*.18;
     grassTransforms.push({x:tx,y:.48,z:z+.56,sx:.12,sy:.30+(tuft%3)*.06,sz:.12,rz:(tuft-3)*.13});
    }
   }
  }
  const trunkBatch=new THREE.InstancedMesh(shared.poleGeometry,env.treeTrunk,trunkTransforms.length);
  const branchBatch=new THREE.InstancedMesh(shared.poleGeometry,env.treeTrunk,branchTransforms.length);
  const crownGeometry=new THREE.IcosahedronGeometry(.5,1);
  const crownBatch=new THREE.InstancedMesh(crownGeometry,env.foliage,canopyTransforms.length);
  const grassBatch=new THREE.InstancedMesh(new THREE.ConeGeometry(.5,1,5,1),new THREE.MeshStandardMaterial({color:0x668b59,roughness:.94}),grassTransforms.length);
  const matrixDummy=new THREE.Object3D();
  const writeBatch=(mesh,items)=>{for(let index=0;index<items.length;index++){const item=items[index];matrixDummy.position.set(item.x,item.y,item.z);matrixDummy.rotation.set(item.rx||0,item.ry||0,item.rz||0);matrixDummy.scale.set(item.sx,item.sy,item.sz);matrixDummy.updateMatrix();mesh.setMatrixAt(index,matrixDummy.matrix);}mesh.instanceMatrix.needsUpdate=true;};
  writeBatch(trunkBatch,trunkTransforms);writeBatch(branchBatch,branchTransforms);writeBatch(crownBatch,canopyTransforms);writeBatch(grassBatch,grassTransforms);
  park.add(trunkBatch,branchBatch,crownBatch,grassBatch);
  // Long stone planters, grass strips and layered tree crowns replace the old spherical bushes.
  const streetLights=[],previewStreetLights=[];
  for(const side of [-1,1])for(let i=0;i<2;i++){
   const x=side*3.35,z=-5.4+i*10.4;
   const lamp=new THREE.Group();
   const pole=new THREE.Mesh(shared.poleGeometry,env.streetLamp);pole.scale.set(.8,2.2,.8);pole.position.y=1.08;lamp.add(pole);
   const arm=new THREE.Mesh(shared.boxGeometry,env.streetLamp);arm.scale.set(.58,.065,.07);arm.position.set(-side*.25,2.14,0);lamp.add(arm);
   const head=new THREE.Mesh(shared.boxGeometry,env.lampGlow);head.scale.set(.24,.055,.16);head.position.set(-side*.48,2.1,0);lamp.add(head);
   lamp.position.set(x,0,z);scene.add(lamp);
   const glow=new THREE.PointLight(0xffdca5,previewMode?2.8:5.2,7.5,2);glow.position.set(x-side*.46,2.02,z);scene.add(glow);streetLights.push({glow,phase:i+side});
  }
  if(previewMode){
   const showcaseBase=new THREE.Mesh(new THREE.CylinderGeometry(3.12,3.34,.22,8),env.deck);
   showcaseBase.position.set(0,-.105,-1.45);scene.add(showcaseBase);
   const showcaseEdge=new THREE.Mesh(new THREE.TorusGeometry(2.9,.035,9,64),new THREE.MeshBasicMaterial({color:0x62d9dd,transparent:true,opacity:.78,blending:THREE.AdditiveBlending}));
   showcaseEdge.rotation.x=Math.PI/2;showcaseEdge.position.set(0,.012,-1.45);scene.add(showcaseEdge);
   const showcaseInset=new THREE.Mesh(new THREE.CylinderGeometry(2.78,2.9,.025,8),new THREE.MeshBasicMaterial({color:0x29414a,transparent:true,opacity:.82}));
   showcaseInset.position.set(0,.015,-1.45);scene.add(showcaseInset);

   // The lobby is a city showcase, not a cut-out tower on a blank plinth.
   // Keep the main combat lane hidden so no preview traffic crosses the hero building.
   const previewDistrict=new THREE.Group();previewDistrict.name="LobbyCorporateBoulevard";scene.add(previewDistrict);
   const boulevard=new THREE.Mesh(new THREE.PlaneGeometry(29,4.2),env.asphalt);
   boulevard.rotation.x=-Math.PI/2;boulevard.position.set(0,-.078,-7.55);previewDistrict.add(boulevard);
   for(const side of [-1,1]){
    const sidewalk=new THREE.Mesh(new THREE.PlaneGeometry(29,1.05),env.sidewalk);
    sidewalk.rotation.x=-Math.PI/2;sidewalk.position.set(0,-.066,-7.55+side*2.65);previewDistrict.add(sidewalk);
    const curb=new THREE.Mesh(shared.boxGeometry,env.curb);
    curb.scale.set(29,.13,.14);curb.position.set(0,-.018,-7.55+side*2.10);previewDistrict.add(curb);
    const verge=new THREE.Mesh(new THREE.PlaneGeometry(29,.48),env.lawn);
    verge.rotation.x=-Math.PI/2;verge.position.set(0,-.062,-7.55+side*3.35);previewDistrict.add(verge);
   }
   for(let index=0;index<19;index++){
    const dash=new THREE.Mesh(shared.boxGeometry,env.lane);
    dash.scale.set(.76,.014,.045);dash.position.set(-13.1+index*1.46,-.052,-7.55);previewDistrict.add(dash);
   }
   const previewBlocks=[
    {x:-6.35,z:-11.15,w:3.15,d:2.45,h:5.9,kind:"stepped"},
    {x:6.35,z:-11.15,w:3.15,d:2.45,h:6.6,kind:"glass"},
    {x:-10.0,z:-13.65,w:2.5,d:2.25,h:4.5,kind:"artdeco"},
    {x:10.0,z:-13.65,w:2.5,d:2.25,h:5.0,kind:"stepped"}
   ];
   const previewWindowTransforms=[];
   const previewBuildingMaterials=[env.skyline,skylineGlass,skylineTrim];
   previewBlocks.forEach((item,buildingIndex)=>{
    const mass=new THREE.Mesh(shared.boxGeometry,buildingIndex%2?skylineGlass:env.skyline);
    mass.scale.set(item.w,item.h,item.d);mass.position.set(item.x,item.h*.5-.07,item.z);previewDistrict.add(mass);
    const podium=new THREE.Mesh(shared.boxGeometry,skylineTrim);
    podium.scale.set(item.w+.24,.38,item.d+.22);podium.position.set(item.x,.12,item.z);previewDistrict.add(podium);
    const roofLine=new THREE.Mesh(shared.boxGeometry,skylineTrim);
    roofLine.scale.set(item.w+.18,.15,item.d+.16);roofLine.position.set(item.x,item.h-.03,item.z);previewDistrict.add(roofLine);
    const cols=Math.max(3,Math.floor(item.w/.42)),rows=Math.floor(item.h/.62);
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
     previewWindowTransforms.push({
      x:item.x+(col-(cols-1)/2)*(item.w/(cols+.15)),
      y:.48+row*.58,z:item.z+item.d/2+.025,
      sx:.17,sy:.27,sz:.026,
      color:(row+col+buildingIndex)%7===0?0x71d7d2:(row+buildingIndex)%4===0?0xffd5a4:0xc2d1d0
     });
    }
    for(const side of [-1,1]){
     const fin=new THREE.Mesh(shared.boxGeometry,skylineTrim);
     fin.scale.set(.07,item.h*.9,.12);fin.position.set(item.x+side*item.w*.40,item.h*.47,item.z+item.d/2+.045);previewDistrict.add(fin);
    }
    if(item.kind==="artdeco"){
     const crown=new THREE.Mesh(new THREE.CylinderGeometry(.10,.52,.9,4),skylineTrim);
     crown.rotation.y=Math.PI/4;crown.position.set(item.x,item.h+.48,item.z);previewDistrict.add(crown);
     const needle=new THREE.Mesh(shared.poleGeometry,skylineTrim);
     needle.scale.set(.42,1.3,.42);needle.position.set(item.x,item.h+1.55,item.z);previewDistrict.add(needle);
    }else if(item.kind==="stepped"){
     const setback=new THREE.Mesh(shared.boxGeometry,env.skyline);
     setback.scale.set(item.w*.70,.82,item.d*.72);setback.position.set(item.x,item.h+.42,item.z);previewDistrict.add(setback);
    }
   });
   const previewWindows=new THREE.InstancedMesh(shared.skylineWindowGeometry,env.warmWindow,previewWindowTransforms.length);
   const previewWindowDummy=new THREE.Object3D();
   previewWindowTransforms.forEach((item,index)=>{
    previewWindowDummy.position.set(item.x,item.y,item.z);
    previewWindowDummy.scale.set(item.sx,item.sy,item.sz);previewWindowDummy.rotation.set(0,0,0);
    previewWindowDummy.updateMatrix();previewWindows.setMatrixAt(index,previewWindowDummy.matrix);
    previewWindows.setColorAt(index,new THREE.Color(item.color));
   });
   previewWindows.instanceMatrix.needsUpdate=true;
   if(previewWindows.instanceColor)previewWindows.instanceColor.needsUpdate=true;
   previewDistrict.add(previewWindows);

   for(const side of [-1,1]){
    const x=side*3.95,z=-7.2;
    const post=new THREE.Mesh(shared.poleGeometry,env.streetLamp);
    post.scale.set(.95,2.25,.95);post.position.set(x,1.1,z);previewDistrict.add(post);
    const arm=new THREE.Mesh(shared.boxGeometry,env.streetLamp);
    arm.scale.set(.64,.07,.08);arm.position.set(x-side*.26,2.18,z);previewDistrict.add(arm);
    const lamp=new THREE.Mesh(shared.sphereGeometry,env.lampGlow);
    lamp.scale.set(.15,.065,.13);lamp.position.set(x-side*.54,2.14,z);previewDistrict.add(lamp);
    const spill=new THREE.PointLight(0xffdfb5,4.2,8,2);
    spill.position.set(x-side*.54,2.05,z);previewDistrict.add(spill);previewStreetLights.push({spill,phase:side});
   }
   const districtSignCanvas=root.ownerDocument.createElement("canvas");
   districtSignCanvas.width=768;districtSignCanvas.height=192;
   const districtSignContext=districtSignCanvas.getContext("2d");
   if(districtSignContext){
    const gradient=districtSignContext.createLinearGradient(0,0,768,192);
    gradient.addColorStop(0,"#0b1c2b");gradient.addColorStop(.55,"#153e4c");gradient.addColorStop(1,"#0b1b2a");
    districtSignContext.fillStyle=gradient;districtSignContext.fillRect(0,0,768,192);
    districtSignContext.strokeStyle="#b99963";districtSignContext.lineWidth=7;districtSignContext.strokeRect(8,8,752,176);
    districtSignContext.fillStyle="#f1f0e8";districtSignContext.font="900 48px Arial";districtSignContext.textAlign="center";districtSignContext.textBaseline="middle";
    districtSignContext.fillText("CORPORATE QUARTER",384,78);
    districtSignContext.fillStyle="#89d9d3";districtSignContext.font="600 23px Arial";districtSignContext.fillText("EXECUTIVE BUSINESS DISTRICT",384,132);
   }
   const districtSignTexture=new THREE.CanvasTexture(districtSignCanvas);
   districtSignTexture.colorSpace=THREE.SRGBColorSpace;
   const districtSign=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.68),new THREE.MeshBasicMaterial({map:districtSignTexture,side:THREE.DoubleSide,toneMapped:false}));
   districtSign.position.set(-4.4,2.5,-7.05);districtSign.rotation.y=.12;previewDistrict.add(districtSign);

   // Two static display vehicles sit on the transverse street, never on the combat fire lane.
   const previewCar=(x,z,paint,rotation)=>{
    const car=new THREE.Group();
    const bodyMat=material(paint,0x101820,{metalness:.62,roughness:.27,clearcoat:.65});
    const body=new THREE.Mesh(shared.boxGeometry,bodyMat);body.scale.set(.82,.25,1.40);body.position.y=.23;car.add(body);
    const cabin=new THREE.Mesh(shared.boxGeometry,env.carGlass);cabin.scale.set(.62,.27,.68);cabin.position.set(0,.46,-.08);car.add(cabin);
    for(const wx of [-.40,.40])for(const wz of [-.45,.45]){
     const wheel=new THREE.Mesh(shared.wheelGeometry,env.tire);wheel.rotation.z=Math.PI/2;wheel.position.set(wx,.15,wz);car.add(wheel);
    }
    for(const lx of [-.25,.25]){
     const head=new THREE.Mesh(shared.boxGeometry,env.headlight);head.scale.set(.13,.06,.025);head.position.set(lx,.27,.715);car.add(head);
     const tail=new THREE.Mesh(shared.boxGeometry,env.taillight);tail.scale.set(.13,.055,.025);tail.position.set(lx,.27,-.715);car.add(tail);
    }
    car.position.set(x,0,z);car.rotation.y=rotation;previewDistrict.add(car);
   };
   previewCar(-8.25,-7.52,0x435f68,Math.PI/2);
   previewCar(8.35,-7.52,0x806447,-Math.PI/2);
  }
  const traffic=[];
  function makeCar(x,z,speed,paint){
   const car=new THREE.Group();
   const shell=new THREE.Mesh(shared.boxGeometry,material(paint,0x101820,{metalness:.64,roughness:.27,envMapIntensity:.72}));shell.scale.set(.72,.24,1.22);shell.position.y=.23;car.add(shell);
   const cabin=new THREE.Mesh(shared.boxGeometry,env.carGlass);cabin.scale.set(.54,.24,.63);cabin.position.set(0,.44,-.06);car.add(cabin);
   const bumper=new THREE.Mesh(shared.boxGeometry,env.streetLamp);bumper.scale.set(.73,.075,.08);bumper.position.set(0,.16,.61);car.add(bumper);
   for(const wx of [-.35,.35])for(const wz of [-.38,.38]){
    const wheel=new THREE.Mesh(shared.wheelGeometry,env.tire);wheel.rotation.z=Math.PI/2;wheel.scale.set(1,1,1);wheel.position.set(wx,.15,wz);car.add(wheel);
   }
   for(const lx of [-.23,.23]){
    const head=new THREE.Mesh(shared.boxGeometry,env.headlight);head.scale.set(.12,.07,.025);head.position.set(lx,.27,.625);car.add(head);
     const beam=new THREE.Mesh(shared.headlightBeamGeometry,env.headlightBeam);beam.rotation.x=-Math.PI/2;beam.position.set(lx,.16,1.5);car.add(beam);
    const tail=new THREE.Mesh(shared.boxGeometry,env.taillight);tail.scale.set(.12,.07,.025);tail.position.set(lx,.27,-.625);car.add(tail);
   }
   car.position.set(x,0,z);car.rotation.y=speed<0?Math.PI:0;
   if(!previewMode){scene.add(car);traffic.push({group:car,baseZ:z,speed,phase:Math.random()*8});}
  }
  if(!previewMode){
   makeCar(-1.35,-7.2,1.25,0x52636a);makeCar(1.32,-2.6,-1.05,0x7d6753);
   makeCar(-1.36,2.8,1.5,0x344c55);makeCar(1.34,7.1,-1.32,0x7b7f7a);
  }
  const trafficEpoch=performance.now();
  function updateCity(time){
   const elapsed=Math.max(0,(time-trafficEpoch)/1000);
   for(let index=0;index<traffic.length;index++){
    const item=traffic[index],span=22,z=((item.baseZ+elapsed*item.speed+span/2)%span+span)%span-span/2;
    item.group.position.z=z;
   }
   for(let index=0;index<streetLights.length;index++){
    const item=streetLights[index];item.glow.intensity=(previewMode?2.5:4.5)+.55*(.5+.5*Math.sin(time*.002+item.phase));
   }
   if(previewMode)for(let index=0;index<previewStreetLights.length;index++){
    const item=previewStreetLights[index];item.spill.intensity=3.7+.55*Math.sin(time*.0018+item.phase);
   }
  }
  const platformGeometry=new THREE.BoxGeometry(3.65,.27,3.18);
  const ringGeometry=new THREE.EdgesGeometry(new THREE.BoxGeometry(3.69,.29,3.22));
  const sharedGeometrySet=new Set(Object.values(shared).filter(value=>value&&value.isBufferGeometry).concat([platformGeometry,ringGeometry]));
  const sharedMaterialSet=new Set(Object.values(env));
  const sharedTextureSet=new Set([hexTexture,asphaltTexture,concreteTexture,skyEnvironment]);
  const disposedGeometries=new Set(),disposedMaterials=new Set(),disposedTextures=new Set();
  function releaseGeometry(geometry){
   if(!geometry||sharedGeometrySet.has(geometry)||disposedGeometries.has(geometry))return;
   disposedGeometries.add(geometry);geometry.dispose();
  }
  function releaseMaterial(materialValue,forceShared=false){
   if(!materialValue||(!forceShared&&sharedMaterialSet.has(materialValue))||disposedMaterials.has(materialValue))return;
   disposedMaterials.add(materialValue);
   ["map","alphaMap","aoMap","emissiveMap","normalMap","roughnessMap","metalnessMap","roughnessMap"].forEach(key=>{
    const texture=materialValue[key];
    if(texture&&!sharedTextureSet.has(texture)&&!disposedTextures.has(texture)){disposedTextures.add(texture);texture.dispose();}
   });
   materialValue.dispose();
  }
  function releaseTree(target){
   if(!target)return;
   target.traverse(object=>{
    releaseGeometry(object.geometry);
    if(Array.isArray(object.material))object.material.forEach(releaseMaterial);else releaseMaterial(object.material);
   });
  }

  let ownPower=initial.ownPower||{attack:80,defense:82,overall:81};
  let rivalPower=initial.rivalPower||{attack:80,defense:82,overall:81};
  let ownName=String(initial.ownName||"ВАША БАШНЯ"),rivalName=String(initial.rivalName||"СОПЕРНИК");
  let playerTower=null,opponentTower=null,centerCore=null,centerRing=null;
  let width=320,height=260,active=false,destroyed=false,raf=0,observer=null,lastFrameAt=0,lastRafAt=0,frameAccumulator=0;
  let projectiles=[],beams=[],impacts=[],debris=[],roundQueue=[],liveSequence=null,battle=null,continuousBattle=null,finishSequence=null,finishedResult=null;
  let cameraTargetPosition=camera.position.clone();
  let cameraTargetLook=new THREE.Vector3(0,4,0);
  const overviewPosition=camera.position.clone(),overviewLook=new THREE.Vector3(0,4,0);
  let cameraShakeUntil=0,cameraShakeStrength=0;
  function towerFor(side,power){
   const spec=blueprint(power,side),colors=Object.assign({},palette[side],power&&power.towerPalette||{}),architectureSkin=String(power?.towerSkinId||colors.style||"standard"),group=new THREE.Group();
   const width=2.78,depth=2.34,rows=spec.floors,floorHeight=spec.height/rows;
   colors.style=architectureSkin;
   const bodyMaterial=material(colors.deep,colors.deep,{emissiveIntensity:.3,metalness:.82,roughness:.22,envMapIntensity:.78});
   const frameMaterial=material(colors.deep,colors.main,{emissiveIntensity:.32,metalness:.92,roughness:.19,envMapIntensity:1.05});
   const trimMaterial=material(colors.bright,colors.bright,{emissiveIntensity:.22,metalness:.9,roughness:.2,envMapIntensity:.9});
   const accentMaterial=material(colors.secondary,colors.main,{emissiveIntensity:.86,metalness:.64,roughness:.24});
   const goldMaterial=material(colors.bright,colors.bright,{emissiveIntensity:.42,metalness:.82,roughness:.22});
   const glassWindowMaterial=new THREE.MeshPhysicalMaterial({
    color:colors.glass,metalness:.2,roughness:.12,transmission:.075,transparent:true,opacity:.42,
    clearcoat:.9,clearcoatRoughness:.1,envMapIntensity:1.28,side:THREE.DoubleSide
   });
   glassWindowMaterial.emissive=new THREE.Color(colors.deep);glassWindowMaterial.emissiveIntensity=.24;
   const glassColor=new THREE.Color(colors.glass),darkColor=new THREE.Color(colors.deep);
   const warmColor=new THREE.Color(0xe5bd83),coolColor=new THREE.Color(colors.secondary);
   const floorMaterial=material(colors.deep,colors.deep,{metalness:.46,roughness:.38});
   const deskMaterial=material(0x625b50,0x211c16,{metalness:.38,roughness:.48});
   const monitorMaterial=material(0x142c33,colors.main,{emissiveIntensity:1.75,metalness:.2,roughness:.2});
   const interiorLightMaterial=new THREE.MeshBasicMaterial({color:0xffdca2});
   const windows=[];
   const base=new THREE.Mesh(platformGeometry,env.platform);base.position.y=.12;group.add(base);
   const padInset=new THREE.Mesh(shared.boxGeometry,material(0x303a3e,0x101d23,{metalness:.58,roughness:.46}));
   padInset.scale.set(3.28,.025,2.82);padInset.position.y=.27;group.add(padInset);
   const baseGlow=new THREE.LineSegments(ringGeometry,new THREE.LineBasicMaterial({color:colors.secondary,transparent:true,opacity:.7}));
   baseGlow.position.y=.28;group.add(baseGlow);
   const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0x03070a,transparent:true,opacity:.45,depthWrite:false}));
   shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.82,1.42,1);shadow.position.y=.012;group.add(shadow);
   const collapsePivot=new THREE.Group();collapsePivot.position.y=.34;
   const structure=new THREE.Group();structure.position.y=-.34;collapsePivot.add(structure);group.add(collapsePivot);
   const coreGeometry=architectureSkin==="golden"
    ?new THREE.CylinderGeometry(.62,.78,spec.height,8,1,false)
    :architectureSkin==="biotech"
     ?new THREE.CylinderGeometry(.70,.84,spec.height,12,1,false)
     :architectureSkin==="citadel"
      ?new THREE.BoxGeometry(.98,spec.height,.94)
      :shared.boxGeometry;
   const core=new THREE.Mesh(coreGeometry,bodyMaterial);
   const customCoreGeometry=architectureSkin==="golden"||architectureSkin==="biotech"||architectureSkin==="citadel";
   const coreScaleX=architectureSkin==="golden"?1.55:architectureSkin==="biotech"?1.22:architectureSkin==="citadel"?1.42:.86;
   const coreScaleZ=architectureSkin==="golden"?1.38:architectureSkin==="biotech"?1.18:architectureSkin==="citadel"?1.35:.92;
   core.scale.set(coreScaleX,customCoreGeometry?1:spec.height,coreScaleZ);
   core.position.set(0,.34+spec.height/2,-.01);structure.add(core);
   const frameColumns=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,4);
   const frameDummy=new THREE.Object3D();let frameIndex=0;
   for(const x of [-width/2,width/2])for(const z of [-depth/2,depth/2]){
    frameDummy.position.set(x,.34+spec.height/2,z);frameDummy.scale.set(.14,spec.height+.18,.14);frameDummy.rotation.set(0,0,0);frameDummy.updateMatrix();
    frameColumns.setMatrixAt(frameIndex++,frameDummy.matrix);
   }
   frameColumns.instanceMatrix.needsUpdate=true;structure.add(frameColumns);
   const floorBeams=new THREE.InstancedMesh(shared.boxGeometry,trimMaterial,(rows+1)*4);
   const floors=new THREE.InstancedMesh(shared.floorPlateGeometry,floorMaterial,rows);
   const desks=new THREE.InstancedMesh(shared.boxGeometry,deskMaterial,rows*2);
   const monitors=new THREE.InstancedMesh(shared.boxGeometry,monitorMaterial,rows*2);
   const ceilingPanels=new THREE.InstancedMesh(shared.boxGeometry,interiorLightMaterial,rows*3);
   const partitions=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,rows*2);
   const accentStrips=new THREE.InstancedMesh(shared.boxGeometry,accentMaterial,rows*2);
   const dummy=new THREE.Object3D();let beamIndex=0,deskIndex=0,monitorIndex=0,lightIndex=0,partitionIndex=0,accentIndex=0;
   for(let row=0;row<=rows;row++){
    const y=.34+row*floorHeight;
    for(const edge of [-1,1]){
     dummy.position.set(0,y,edge*(depth/2));dummy.scale.set(width,.085,.09);dummy.rotation.set(0,0,0);dummy.updateMatrix();floorBeams.setMatrixAt(beamIndex++,dummy.matrix);
     dummy.position.set(edge*(width/2),y,0);dummy.scale.set(.09,.085,depth);dummy.updateMatrix();floorBeams.setMatrixAt(beamIndex++,dummy.matrix);
    }
    if(row===rows)continue;
    const floorY=.34+row*floorHeight;
    dummy.position.set(0,floorY,0);dummy.scale.set(width-.19,.055,depth-.18);dummy.rotation.set(0,0,0);dummy.updateMatrix();floors.setMatrixAt(row,dummy.matrix);
    for(const side of [-1,1]){
     const x=side*.62;
     dummy.position.set(x,floorY+.17,.18);dummy.scale.set(.48,.045,.36);dummy.updateMatrix();desks.setMatrixAt(deskIndex++,dummy.matrix);
     dummy.position.set(x,floorY+.29,.34);dummy.scale.set(.19,.16,.035);dummy.updateMatrix();monitors.setMatrixAt(monitorIndex++,dummy.matrix);
     dummy.position.set(x+side*.31,floorY+.23,-.27);dummy.scale.set(.06,.3,.38);dummy.updateMatrix();partitions.setMatrixAt(partitionIndex++,dummy.matrix);
    }
    for(const x of [-.78,0,.78]){
     dummy.position.set(x,floorY+floorHeight*.78,-.18);dummy.scale.set(.42,.025,.17);dummy.updateMatrix();ceilingPanels.setMatrixAt(lightIndex++,dummy.matrix);
    }
    for(const z of [-depth/2-.012,depth/2+.012]){
     dummy.position.set(0,floorY+floorHeight*.08,z);dummy.scale.set(width,.028,.026);dummy.updateMatrix();accentStrips.setMatrixAt(accentIndex++,dummy.matrix);
    }
   }
   [floorBeams,floors,desks,monitors,ceilingPanels,partitions,accentStrips].forEach(mesh=>{mesh.instanceMatrix.needsUpdate=true;structure.add(mesh);});
   const frontWindows=new THREE.InstancedMesh(shared.windowGeometry,glassWindowMaterial,rows*8);
   const sideWindows=new THREE.InstancedMesh(shared.sideWindowGeometry,glassWindowMaterial,rows*6);
   frontWindows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sideWindows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   let frontIndex=0,sideIndex=0;
   for(let row=0;row<rows;row++){
    const y=.34+(row+.5)*floorHeight;
    for(const z of [-depth/2-.02,depth/2+.02])for(let col=0;col<4;col++){
     const windowSeed=row*3+col+(z<0?2:0),baseColor=windowSeed%13===0?darkColor:windowSeed%6===0?coolColor:windowSeed%5===0?warmColor:glassColor;
     dummy.position.set((col-1.5)*.64,y,z);dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);dummy.updateMatrix();
     frontWindows.setMatrixAt(frontIndex,dummy.matrix);frontWindows.setColorAt(frontIndex,baseColor);
     windows.push({mesh:frontWindows,index:frontIndex,baseColor:baseColor.clone(),darkColor});frontIndex++;
    }
    for(const x of [-width/2-.02,width/2+.02])for(let col=0;col<3;col++){
     const baseColor=(row+col)%8===0?warmColor:glassColor;
     dummy.position.set(x,y,(col-1)*.7);dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);dummy.updateMatrix();
     sideWindows.setMatrixAt(sideIndex,dummy.matrix);sideWindows.setColorAt(sideIndex,baseColor);
     windows.push({mesh:sideWindows,index:sideIndex,baseColor:baseColor.clone(),darkColor});sideIndex++;
    }
   }
   frontWindows.instanceMatrix.needsUpdate=true;sideWindows.instanceMatrix.needsUpdate=true;
   if(frontWindows.instanceColor)frontWindows.instanceColor.needsUpdate=true;
   if(sideWindows.instanceColor)sideWindows.instanceColor.needsUpdate=true;
   structure.add(frontWindows,sideWindows);
   const mullions=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,(rows+1)*2);
   let mullionIndex=0;
   for(let row=0;row<=rows;row++){
    const y=.34+row*floorHeight;
    for(const z of [-depth/2-.06,depth/2+.06]){
     dummy.position.set(0,y,z);dummy.scale.set(width,.045,.055);dummy.rotation.set(0,0,0);dummy.updateMatrix();mullions.setMatrixAt(mullionIndex++,dummy.matrix);
    }
   }
   mullions.instanceMatrix.needsUpdate=true;structure.add(mullions);
   const sideFins=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,6);
   let finIndex=0;
   for(const x of [-1,0,1])for(const z of [-1,1]){
    dummy.position.set(x*1.36,.34+spec.height/2,z*1.16);dummy.scale.set(.045,spec.height+.12,.045);dummy.updateMatrix();sideFins.setMatrixAt(finIndex++,dummy.matrix);
   }
   sideFins.instanceMatrix.needsUpdate=true;structure.add(sideFins);
   const roof=new THREE.Mesh(shared.boxGeometry,env.platform);
   roof.scale.set(width+.22,.2,depth+.22);roof.position.set(0,.34+spec.height+.08,0);structure.add(roof);
   const roofPad=new THREE.Mesh(new THREE.CylinderGeometry(.9,.98,.12,40),material(0x26373a,colors.main,{emissiveIntensity:.18,metalness:.78,roughness:.28}));
   roofPad.position.set(0,.34+spec.height+.22,0);structure.add(roofPad);
   const helipadRing=new THREE.Mesh(new THREE.TorusGeometry(.78,.026,8,56),new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.95,blending:THREE.AdditiveBlending}));
   helipadRing.rotation.x=Math.PI/2;helipadRing.position.set(0,.34+spec.height+.3,0);structure.add(helipadRing);
   const helipadInner=new THREE.Mesh(new THREE.TorusGeometry(.57,.012,6,48),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.74}));
   helipadInner.rotation.x=Math.PI/2;helipadInner.position.set(0,.34+spec.height+.305,0);structure.add(helipadInner);
   const helipadMark=new THREE.Group();
   const h1=new THREE.Mesh(shared.boxGeometry,new THREE.MeshBasicMaterial({color:colors.bright}));
   const h2=new THREE.Mesh(shared.boxGeometry,helipadMark.children[0]?.material||new THREE.MeshBasicMaterial({color:colors.bright}));
   const h3=new THREE.Mesh(shared.boxGeometry,h1.material);
   h1.scale.set(.095,.018,.48);h1.position.set(-.16,.34+spec.height+.315,0);
   h2.scale.set(.095,.018,.48);h2.position.set(.16,.34+spec.height+.315,0);
   h3.scale.set(.34,.018,.095);h3.position.set(0,.34+spec.height+.315,0);
   helipadMark.add(h1,h2,h3);structure.add(helipadMark);
   const roofLampMaterial=new THREE.MeshBasicMaterial({color:colors.secondary});
   const roofLamps=new THREE.InstancedMesh(shared.sphereGeometry,roofLampMaterial,10);
   for(let i=0;i<10;i++){
    const angle=i*Math.PI*.2;dummy.position.set(Math.cos(angle)*.83,.34+spec.height+.31,Math.sin(angle)*.83);
    dummy.scale.set(.045,.045,.045);dummy.rotation.set(0,0,0);dummy.updateMatrix();roofLamps.setMatrixAt(i,dummy.matrix);
   }
   roofLamps.instanceMatrix.needsUpdate=true;structure.add(roofLamps);
   const weaponRigs=[];
   const turretShell=material(0x303b43,0x13242e,{metalness:.86,roughness:.27,emissiveIntensity:.3});
   const turretBarrel=material(0x667981,0x1d343c,{metalness:.92,roughness:.22,emissiveIntensity:.18});
   const muzzleGlow=new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false});
   for(let gunIndex=0;gunIndex<2;gunIndex++){
    const direction=side==="player"?1:-1,z=gunIndex===0?-.66:.66;
    const rig=new THREE.Group();rig.position.set(0,.34+spec.height+.34,z);
    const mountBase=new THREE.Mesh(new THREE.CylinderGeometry(.19,.23,.13,14),goldMaterial);mountBase.position.y=.035;rig.add(mountBase);
    const housing=new THREE.Mesh(shared.boxGeometry,turretShell);housing.scale.set(.31,.18,.34);housing.position.set(0,.15,0);rig.add(housing);
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.052,.073,.58,12),turretBarrel);
    barrel.rotation.z=direction>0?-Math.PI/2:Math.PI/2;barrel.position.set(direction*.245,.16,0);rig.add(barrel);
    const muzzle=new THREE.Group();muzzle.position.set(direction*.55,.16,0);rig.add(muzzle);
    const muzzleCore=new THREE.Mesh(new THREE.SphereGeometry(.083,12,10),muzzleGlow);muzzle.add(muzzleCore);
    const muzzleRing=new THREE.Mesh(new THREE.TorusGeometry(.09,.018,7,24),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.52,blending:THREE.AdditiveBlending}));
    muzzleRing.rotation.y=Math.PI/2;muzzle.add(muzzleRing);
    structure.add(rig);weaponRigs.push({group:rig,barrel,muzzle,muzzleCore,muzzleRing,fireUntil:0,baseBarrelX:barrel.position.x});
   }
   const droneBodyMaterial=material(0x25323a,colors.main,{emissiveIntensity:.28,metalness:.82,roughness:.28});
   const droneRotorMaterial=material(0x78868b,0x202c32,{emissiveIntensity:.12,metalness:.78,roughness:.34});
   const droneLightMaterial=new THREE.MeshBasicMaterial({color:colors.secondary});
   const droneBodies=new THREE.InstancedMesh(shared.boxGeometry,droneBodyMaterial,3);
   const droneRotors=new THREE.InstancedMesh(shared.boxGeometry,droneRotorMaterial,6);
   const droneLeds=new THREE.InstancedMesh(shared.sphereGeometry,droneLightMaterial,6);
   [droneBodies,droneRotors,droneLeds].forEach(mesh=>{
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.castShadow=false;mesh.receiveShadow=false;structure.add(mesh);
   });
   const dronePhases=[0,Math.PI*2/3,Math.PI*4/3],droneDummy=new THREE.Object3D();
   let lastDroneUpdate=-Infinity;
   function updateDrones(time){
    if(time-lastDroneUpdate<1000/24)return;
    lastDroneUpdate=time;
    for(let index=0;index<dronePhases.length;index++){
     const phase=dronePhases[index],direction=side==="player"?1:-1,angle=time*.00068*direction+phase;
     const radius=1.28,x=Math.cos(angle)*radius,z=Math.sin(angle)*.92*radius;
     const y=.34+spec.height+.76+Math.sin(time*.0021+phase)*.11;
     droneDummy.position.set(x,y,z);droneDummy.rotation.set(.035*Math.sin(time*.003+phase),-angle+Math.PI/2,.045*Math.cos(time*.002+phase));
     droneDummy.scale.set(.24,.075,.17);droneDummy.updateMatrix();droneBodies.setMatrixAt(index,droneDummy.matrix);
     for(let rotor=0;rotor<2;rotor++){
      const sideOffset=rotor===0?-.22:.22,base=index*2+rotor;
      droneDummy.position.set(x+Math.cos(angle)*sideOffset,y+.025,z-Math.sin(angle)*sideOffset);
      droneDummy.rotation.set(0,time*.017*(rotor?1:-1)+phase,0);
      droneDummy.scale.set(.19,.018,.028);droneDummy.updateMatrix();droneRotors.setMatrixAt(base,droneDummy.matrix);
      droneDummy.position.set(x+Math.cos(angle)*sideOffset,y+.045,z-Math.sin(angle)*sideOffset);
      droneDummy.rotation.set(0,0,0);droneDummy.scale.set(.055,.055,.055);droneDummy.updateMatrix();droneLeds.setMatrixAt(base,droneDummy.matrix);
     }
    }
    droneBodies.instanceMatrix.needsUpdate=true;droneRotors.instanceMatrix.needsUpdate=true;droneLeds.instanceMatrix.needsUpdate=true;
   }
   updateDrones(0);

   const mast=new THREE.Mesh(new THREE.CylinderGeometry(.025,.055,.82,9),goldMaterial);
   mast.position.set(.48,.34+spec.height+.72,0);structure.add(mast);
   const spire=new THREE.Mesh(new THREE.ConeGeometry(.055,.52,9),goldMaterial);
   spire.position.set(.48,.34+spec.height+1.39,0);structure.add(spire);
   const beacon=new THREE.Mesh(new THREE.SphereGeometry(.105,14,12),new THREE.MeshStandardMaterial({color:0xffd99b,emissive:colors.secondary,emissiveIntensity:2.4,roughness:.16,metalness:.16}));
   beacon.position.set(.48,.34+spec.height+1.67,0);structure.add(beacon);
   const roofHalo=new THREE.Mesh(new THREE.TorusGeometry(.38,.014,7,48),new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.86,blending:THREE.AdditiveBlending}));
   roofHalo.rotation.x=Math.PI/2;roofHalo.position.set(.48,.34+spec.height+1.43,0);structure.add(roofHalo);
   const emblemTexture=makeCanvasTexture((ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);ctx.strokeStyle="#"+colors.secondary.toString(16).padStart(6,"0");ctx.lineWidth=7;
    ctx.beginPath();for(let i=0;i<6;i++){const angle=Math.PI/3*i-Math.PI/6,x=w/2+Math.cos(angle)*45,y=h/2+Math.sin(angle)*45;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.stroke();
    ctx.shadowColor="#"+colors.main.toString(16).padStart(6,"0");ctx.shadowBlur=18;ctx.fillStyle="#f5e6c6";ctx.font="bold 60px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(side==="player"?"К":"N",w/2,h/2+3);
   },128,128);
   const emblem=new THREE.Mesh(new THREE.PlaneGeometry(.58,.62),new THREE.MeshBasicMaterial({map:emblemTexture,transparent:true,opacity:.84,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
   emblem.position.set(0,.34+spec.height*.58,depth/2+.085);structure.add(emblem);

   const entryBase=new THREE.Mesh(shared.boxGeometry,env.deck);
   entryBase.scale.set(1.56,.16,.68);entryBase.position.set(0,.31,depth/2+.29);structure.add(entryBase);
   const entrySteps=new THREE.Group();
   const stepLower=new THREE.Mesh(shared.boxGeometry,trimMaterial);stepLower.scale.set(1.82,.095,.34);stepLower.position.set(0,.16,depth/2+.56);entrySteps.add(stepLower);
   const stepUpper=new THREE.Mesh(shared.boxGeometry,env.platform);stepUpper.scale.set(1.58,.075,.29);stepUpper.position.set(0,.245,depth/2+.42);entrySteps.add(stepUpper);
   structure.add(entrySteps);
   const entryPosts=new THREE.InstancedMesh(shared.boxGeometry,trimMaterial,2);
   [-.72,.72].forEach((x,index)=>{
    dummy.position.set(x,.96,depth/2+.13);dummy.scale.set(.075,1.27,.09);dummy.rotation.set(0,0,0);dummy.updateMatrix();entryPosts.setMatrixAt(index,dummy.matrix);
   });
   entryPosts.instanceMatrix.needsUpdate=true;structure.add(entryPosts);
   const entryDoors=new THREE.InstancedMesh(shared.boxGeometry,glassWindowMaterial,2);
   [-.23,.23].forEach((x,index)=>{
    dummy.position.set(x,.84,depth/2+.145);dummy.scale.set(.445,.96,.042);dummy.rotation.set(0,0,0);dummy.updateMatrix();entryDoors.setMatrixAt(index,dummy.matrix);
   });
   entryDoors.instanceMatrix.needsUpdate=true;structure.add(entryDoors);
   const doorSeam=new THREE.Mesh(shared.boxGeometry,goldMaterial);
   doorSeam.scale.set(.025,.84,.025);doorSeam.position.set(0,.83,depth/2+.178);structure.add(doorSeam);
   const canopy=new THREE.Mesh(shared.boxGeometry,env.platform);
   canopy.scale.set(1.72,.12,.62);canopy.position.set(0,1.54,depth/2+.35);structure.add(canopy);
   const canopyLight=new THREE.Mesh(shared.boxGeometry,new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.9,blending:THREE.AdditiveBlending}));
   canopyLight.scale.set(1.48,.025,.035);canopyLight.position.set(0,1.475,depth/2+.665);structure.add(canopyLight);
   const entrySign=new THREE.Mesh(shared.boxGeometry,accentMaterial);
   entrySign.scale.set(.82,.14,.045);entrySign.position.set(0,1.72,depth/2+.15);structure.add(entrySign);
   const lobbyPlanters=[];
   for(const x of [-.98,.98]){
    const pot=new THREE.Mesh(shared.boxGeometry,env.curb);pot.scale.set(.23,.27,.23);pot.position.set(x,.47,depth/2+.4);structure.add(pot);
    const leaves=new THREE.Mesh(shared.sphereGeometry,env.foliage);leaves.scale.set(.24,.34,.23);leaves.position.set(x,.76,depth/2+.4);structure.add(leaves);
    lobbyPlanters.push(pot,leaves);
   }
   const shieldMaterial=new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(colors.bright)},uOpacity:{value:0}},
    vertexShader:"varying vec3 vNormal; varying vec3 vView; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
    fragmentShader:"uniform vec3 uColor; uniform float uOpacity; varying vec3 vNormal; varying vec3 vView; void main(){ float fresnel=pow(1.0-max(0.0,dot(normalize(vNormal),normalize(vView))),2.1); float alpha=(0.02+fresnel*0.2)*uOpacity; gl_FragColor=vec4(uColor,alpha); }",
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
   });
   const shield=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),shieldMaterial);
   shield.scale.set(2.48,spec.height*.58+.38,2.34);shield.position.y=.34+spec.height*.5;structure.add(shield);
   const shieldWire=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:0,wireframe:true,depthWrite:false,blending:THREE.AdditiveBlending}));
   shieldWire.scale.copy(shield.scale).multiplyScalar(1.006);shieldWire.position.copy(shield.position);structure.add(shieldWire);
   const shieldHex=new THREE.Mesh(new THREE.SphereGeometry(1,36,28),new THREE.MeshBasicMaterial({map:hexTexture,color:colors.secondary,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
   shieldHex.scale.copy(shield.scale).multiplyScalar(1.012);shieldHex.position.copy(shield.position);structure.add(shieldHex);
   const shieldRing=new THREE.Mesh(new THREE.TorusGeometry(1.25,.025,8,56),new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.12,blending:THREE.AdditiveBlending}));
   shieldRing.position.y=.34+spec.height*.47;shieldRing.rotation.x=Math.PI/2;shieldRing.scale.set(1.7,.95,1);structure.add(shieldRing);

   // High-contrast structural profiles: each skin changes the building silhouette and facade depth.
   const profileFrame=material(colors.deep,colors.deep,{metalness:.9,roughness:.24});
   const profileTrim=material(colors.bright,colors.bright,{metalness:.88,roughness:.22,emissiveIntensity:.3});
   const profileGlow=new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.88,blending:THREE.AdditiveBlending,depthWrite:false});
   const profileGlass=material(colors.glass,colors.main,{transparent:true,opacity:.24,depthWrite:false,metalness:.2,roughness:.12});
   const profileBeamBatches=new Map();
   const profileBeam=(w,h,d,mat,x,y,z,rz=0,rx=0)=>{
    const transform=new THREE.Object3D();
    transform.scale.set(w,h,d);transform.position.set(x,y,z);transform.rotation.set(rx,0,rz);
    let batch=profileBeamBatches.get(mat);if(!batch){batch=[];profileBeamBatches.set(mat,batch);}
    batch.push(transform);return transform;
   };
   const towerTop=.34+spec.height;
   if(architectureSkin==="standard"){
    // Landmark corporate tower: deep corner columns, transfer belts and a glazed mechanical lantern.
    for(const x of [-1,1])for(const z of [-1,1]){
     profileBeam(.18,spec.height+.35,.18,profileFrame,x*1.48,towerTop*.5,z*1.25);
     profileBeam(.045,spec.height+.08,.045,goldMaterial,x*1.60,towerTop*.5,z*1.36);
     const capital=new THREE.Mesh(new THREE.CylinderGeometry(.15,.19,.16,10),profileTrim);
     capital.position.set(x*1.48,.46,z*1.25);structure.add(capital);
    }
    for(const y of [.30,.66,.94]){
     profileBeam(3.35,.13,.22,profileTrim,0,towerTop*y,1.22);
     profileBeam(3.35,.13,.22,profileTrim,0,towerTop*y,-1.22);
     profileBeam(.22,.13,2.52,profileTrim,1.47,towerTop*y,0);
     profileBeam(.22,.13,2.52,profileTrim,-1.47,towerTop*y,0);
    }
    profileBeam(2.42,.24,2.12,profileFrame,0,towerTop+.18,0);
    profileBeam(1.82,.82,1.62,profileGlass,0,towerTop+.68,0);
    for(const x of [-.76,.76]){
     profileBeam(.075,1.15,.075,profileTrim,x,towerTop+.72,0);
     const marker=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),profileGlow);
     marker.position.set(x,towerTop+1.34,0);structure.add(marker);
    }
    profileBeam(2.08,.055,1.82,profileGlow,0,towerTop+1.12,0);
   }else if(architectureSkin==="cyberpunk"){
    // Neo-industrial tower: calm asymmetric fins, precise transfer belts and one offset crown mast.
    const finX=1.50;
    for(const sign of [-1,1]){
     profileBeam(.24,spec.height+1.05,.30,profileFrame,sign*finX,towerTop*.5+.32,0,sign*.055);
     profileBeam(.045,spec.height+.72,.05,profileGlow,sign*(finX+.16),towerTop*.5+.28,.10,sign*.055);
    }
    for(const y of [.36,.71]){
     for(const z of [-1,1])profileBeam(3.26,.12,.20,profileTrim,0,towerTop*y,z*1.22);
     for(const x of [-1,1])profileBeam(.20,.12,2.48,profileTrim,x*1.50,towerTop*y,0);
     profileBeam(2.65,.03,.035,profileGlow,0,towerTop*y+.075,1.37);
    }
    profileBeam(2.62,.18,2.10,profileFrame,0,towerTop+.16,0);
    profileBeam(1.68,.74,1.38,profileGlass,.22,towerTop+.62,0);
    profileBeam(2.10,.045,.04,profileGlow,0,towerTop+1.02,0);
    profileBeam(.12,1.22,.12,profileTrim,.72,towerTop+.80,-.34);
    profileBeam(.04,.82,.04,profileGlow,.80,towerTop+.88,-.30);
   }else if(architectureSkin==="golden"){
    // A real stepped luxury profile: colonnaded corners, three setbacks and a faceted lantern crown.
    for(const x of [-1,1])for(const z of [-1,1]){
     const column=new THREE.Mesh(new THREE.CylinderGeometry(.12,.20,spec.height+.48,10),profileTrim);
     column.position.set(x*1.48,towerTop*.5,z*1.23);structure.add(column);
     for(const y of [.32,towerTop-.10]){
      const capital=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.14,10),goldMaterial);
      capital.position.set(x*1.48,y,z*1.23);structure.add(capital);
     }
    }
    for(const row of [.28,.58,.86]){
     const ledge=3.28+(row>.8?.38:0);
     profileBeam(ledge,.16,.25,profileTrim,0,towerTop*row,1.24);
     profileBeam(ledge,.16,.25,profileTrim,0,towerTop*row,-1.24);
     profileBeam(.25,.16,2.58,profileTrim,1.48,towerTop*row,0);
     profileBeam(.25,.16,2.58,profileTrim,-1.48,towerTop*row,0);
    }
    const crownBase=new THREE.Mesh(new THREE.CylinderGeometry(.72,1.12,.52,10),profileTrim);
    crownBase.position.y=towerTop+.28;structure.add(crownBase);
    const lantern=new THREE.Mesh(new THREE.CylinderGeometry(.55,.78,.85,10),goldMaterial);
    lantern.position.y=towerTop+.90;structure.add(lantern);
    const crown=new THREE.Mesh(new THREE.ConeGeometry(.78,1.02,10),profileTrim);
    crown.position.y=towerTop+1.84;structure.add(crown);
    for(let i=0;i<10;i++){
     const a=i*Math.PI/5,x=Math.cos(a)*.94,z=Math.sin(a)*.82;
     const finial=new THREE.Mesh(new THREE.ConeGeometry(.085,.35,6),profileGlow);
     finial.position.set(x,towerTop+1.18,z);structure.add(finial);
    }
   }else if(architectureSkin==="biotech"){
    // Vertical green terraces wrap all four facades; a transparent conservatory closes the roof.
    const terraceItems=[],planterItems=[],leafItems=[];
    for(let row=0;row<rows;row++){
     const y=.34+(row+.25)*floorHeight;
     for(const side of [-1,1]){
      terraceItems.push({x:0,y,z:side*1.27,sx:3.26,sy:.11,sz:.34});
      terraceItems.push({x:side*1.48,y,z:0,sx:.34,sy:.11,sz:2.68});
      for(let index=0;index<4;index++){
       const x=-1.05+index*.70,z=side*1.36;
       planterItems.push({x,y:y+.13,z,sx:.46,sy:.13,sz:.28});
       leafItems.push({x:x-.12,y:y+.34,z:z+side*.02,sx:.25,sy:.32,sz:.22,ry:row*.3+index*.5});
       leafItems.push({x:x+.14,y:y+.35,z:z+side*.025,sx:.22,sy:.29,sz:.20,ry:row*.4+index*.7});
      }
     }
    }
    const terraceMesh=new THREE.InstancedMesh(shared.boxGeometry,profileFrame,terraceItems.length);
    const planterMesh=new THREE.InstancedMesh(shared.boxGeometry,profileTrim,planterItems.length);
    const leafMaterial=material(0x3c8b5a,0x18452e,{metalness:.03,roughness:.91});
    const leafMesh=new THREE.InstancedMesh(shared.sphereGeometry,leafMaterial,leafItems.length);
    const dummy=new THREE.Object3D();
    const write=(mesh,items)=>{for(let index=0;index<items.length;index++){const item=items[index];dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(item.rx||0,item.ry||0,item.rz||0);dummy.scale.set(item.sx,item.sy,item.sz);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;};
    write(terraceMesh,terraceItems);write(planterMesh,planterItems);write(leafMesh,leafItems);
    structure.add(terraceMesh,planterMesh,leafMesh);
    for(const x of [-1,1]){
     profileBeam(.12,spec.height+.35,.12,profileFrame,x*1.48,towerTop*.5,0);
     profileBeam(.045,spec.height+.18,.05,leafMaterial,x*1.60,towerTop*.5,.12);
    }
    const greenhouseMat=new THREE.MeshPhysicalMaterial({color:0x9bdac5,transparent:true,opacity:.20,roughness:.1,metalness:.08,clearcoat:1,depthWrite:false,side:THREE.DoubleSide});
    const dome=new THREE.Mesh(new THREE.SphereGeometry(.92,24,12,0,Math.PI*2,0,Math.PI/2),greenhouseMat);
    dome.scale.set(1.55,.96,1.18);dome.position.y=towerTop+.34;structure.add(dome);
    const greenhouseRing=new THREE.Mesh(new THREE.TorusGeometry(1.35,.035,8,48),profileGlow);
    greenhouseRing.position.y=towerTop+.34;structure.add(greenhouseRing);
    const roofGarden=new THREE.InstancedMesh(shared.boxGeometry,profileTrim,6);
    for(let i=0;i<6;i++){
     const dummy=new THREE.Object3D();dummy.position.set(-.90+i*.36,towerTop+.24,-.56);dummy.scale.set(.30,.055,.32);dummy.updateMatrix();roofGarden.setMatrixAt(i,dummy.matrix);
    }
    roofGarden.instanceMatrix.needsUpdate=true;structure.add(roofGarden);
   }else if(architectureSkin==="citadel"){
    // Fortified corporate monolith with true tapered bastions, angled braces and a crown parapet.
    for(const x of [-1,1])for(const z of [-1,1]){
     const bastion=new THREE.Mesh(new THREE.CylinderGeometry(.22,.46,spec.height+1.05,5),profileFrame);
     bastion.rotation.y=Math.PI/5;bastion.position.set(x*1.52,towerTop*.5+.42,z*1.28);structure.add(bastion);
     const cap=new THREE.Mesh(new THREE.ConeGeometry(.38,.62,5),profileTrim);
     cap.position.set(x*1.52,towerTop+.82,z*1.28);structure.add(cap);
     profileBeam(.34,spec.height*.92,.28,profileTrim,x*1.38,towerTop*.49,z*1.14,x*.20);
    }
    for(const x of [-1,1]){
     profileBeam(.20,spec.height*.95,.22,profileFrame,x*1.26,towerTop*.49,0,x*.18);
     profileBeam(.05,spec.height*.80,.06,profileGlow,x*1.42,towerTop*.49,.04,x*.18);
    }
    for(let index=0;index<11;index++){
     const x=-1.43+index*.286;
     profileBeam(.20,.38,.18,profileFrame,x,towerTop+.18,1.23);
     profileBeam(.20,.38,.18,profileFrame,x,towerTop+.18,-1.23);
    }
    for(const y of [.28,.52,.76]){
     profileBeam(3.52,.17,.22,profileTrim,0,towerTop*y,1.23);
     profileBeam(3.52,.17,.22,profileTrim,0,towerTop*y,-1.23);
     profileBeam(.22,.17,2.48,profileTrim,1.46,towerTop*y,0);
     profileBeam(.22,.17,2.48,profileTrim,-1.46,towerTop*y,0);
    }
    profileBeam(1.0,.38,1.0,profileTrim,0,towerTop+.18,0);
    const commandTower=new THREE.Mesh(new THREE.CylinderGeometry(.22,.38,.86,6),profileFrame);
    commandTower.position.y=towerTop+.75;structure.add(commandTower);
    const commandCap=new THREE.Mesh(new THREE.ConeGeometry(.28,.48,6),profileGlow);
    commandCap.position.y=towerTop+1.42;structure.add(commandCap);
   }
   for(const [batchMaterial,transforms] of profileBeamBatches){
    const batch=new THREE.InstancedMesh(shared.boxGeometry,batchMaterial,transforms.length);
    for(let index=0;index<transforms.length;index++){transforms[index].updateMatrix();batch.setMatrixAt(index,transforms[index].matrix);}
    batch.instanceMatrix.needsUpdate=true;batch.castShadow=false;batch.receiveShadow=false;structure.add(batch);
   }
   structure.userData.architectureSkinId=architectureSkin;
   structure.userData.hasStructuralProfile=true;
   if(architectureSkin==="biotech"){
    const planterMaterial=material(0x536e61,0x26392d,{metalness:.18,roughness:.88});
    const leafMaterial=material(0x3b9a68,0x174d32,{metalness:.06,roughness:.9});
    const solarMaterial=material(0x24465f,0x15344a,{metalness:.72,roughness:.22});
    const planters=new THREE.InstancedMesh(shared.boxGeometry,planterMaterial,rows*4);
    const leaves=new THREE.InstancedMesh(shared.sphereGeometry,leafMaterial,rows*4);
    const panels=new THREE.InstancedMesh(shared.boxGeometry,solarMaterial,6);
    const detailDummy=new THREE.Object3D();let planterIndex=0;
    for(let row=0;row<rows;row++){
     const y=.34+(row+.18)*floorHeight;
     for(const x of [-width*.38,width*.38])for(const z of [-depth*.43,depth*.43]){
      detailDummy.position.set(x,y,z);detailDummy.scale.set(.34,.11,.24);detailDummy.rotation.set(0,0,0);detailDummy.updateMatrix();planters.setMatrixAt(planterIndex,detailDummy.matrix);
      detailDummy.position.set(x,y+.16,z);detailDummy.scale.set(.25,.32,.2);detailDummy.updateMatrix();leaves.setMatrixAt(planterIndex,detailDummy.matrix);
      planterIndex++;
     }
    }
    let panelIndex=0;
    for(const x of [-.7,0,.7])for(const z of [-.32,.32]){
     detailDummy.position.set(x,.34+spec.height+.17,z);detailDummy.scale.set(.58,.035,.42);detailDummy.rotation.set(-.12,0,0);detailDummy.updateMatrix();panels.setMatrixAt(panelIndex++,detailDummy.matrix);
    }
    [planters,leaves,panels].forEach(mesh=>{mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=false;structure.add(mesh);});
   }else if(architectureSkin==="citadel"){
    const braceMaterial=material(colors.deep,colors.deep,{metalness:.9,roughness:.26});
    const tacticalMaterial=material(colors.secondary,colors.main,{emissiveIntensity:1.25,metalness:.5,roughness:.25});
    for(const sideX of [-1,1]){
     const brace=new THREE.Mesh(new THREE.BoxGeometry(.2,spec.height*.96,.24),braceMaterial);
     brace.position.set(sideX*1.22,.34+spec.height*.49,0);brace.rotation.z=sideX*.18;structure.add(brace);
     const stripe=new THREE.Mesh(shared.boxGeometry,tacticalMaterial);stripe.scale.set(.055,spec.height*.82,.28);
     stripe.position.set(sideX*1.34,.34+spec.height*.48,.02);stripe.rotation.z=sideX*.18;structure.add(stripe);
    }
    for(let row=0;row<rows;row++){
     const stripe=new THREE.Mesh(shared.boxGeometry,tacticalMaterial);stripe.scale.set(width+.08,.028,.045);
     stripe.position.set(0,.34+(row+1)*floorHeight,-depth/2-.04);structure.add(stripe);
    }
   }else if(architectureSkin==="golden"){
    const crownMaterial=material(colors.bright,colors.bright,{emissiveIntensity:.34,metalness:.9,roughness:.18});
    for(let index=0;index<4;index++){
     const x=-.66+index*.44,bar=new THREE.Mesh(shared.boxGeometry,crownMaterial);
     bar.scale.set(.1,.72+((index===1||index===2)?0.35:0),.1);
     bar.position.set(x,.34+spec.height+.38+((index===1||index===2)?0.17:0),0);structure.add(bar);
    }
    const crown=new THREE.Mesh(new THREE.ConeGeometry(.38,.48,5),crownMaterial);
    crown.position.set(0,.34+spec.height+1.02,0);structure.add(crown);
   }else if(architectureSkin==="cyberpunk"){
    const neon=new THREE.MeshBasicMaterial({color:colors.main,transparent:true,opacity:.88,blending:THREE.AdditiveBlending});
    for(let row=0;row<=rows;row++){
     const y=.34+row*floorHeight;
     for(const z of [-depth/2-.025,depth/2+.025]){
      const strip=new THREE.Mesh(shared.boxGeometry,neon);strip.scale.set(width+.12,.028,.045);strip.position.set(0,y,z);structure.add(strip);
     }
    }
    const hologram=new THREE.Mesh(new THREE.OctahedronGeometry(.2,1),new THREE.MeshBasicMaterial({color:colors.secondary,emissive:colors.secondary,emissiveIntensity:1.8}));
    hologram.position.set(.48,.34+spec.height+2.18,0);structure.add(hologram);
   }
   const baseX=side==="player"?-4.3:4.3;group.position.x=baseX;
   group.userData={side,spec,structure,collapsePivot,beacon,roofHalo,helipadRing,helipadInner,shield,shieldWire,shieldHex,shieldRing,weaponRigs,glow:baseGlow,bodyMaterial,windows,updateDrones,
    damageUntil:0,shieldUntil:0,shieldStrength:1,empUntil:0,chargeUntil:0,impactCount:0,baseX,damageMarks:[],collapse:null,damageTier:0};
   return group;
  }
  const centerGroup=new THREE.Group();
  centerRing=new THREE.Mesh(new THREE.TorusGeometry(.86,.035,10,64),new THREE.MeshBasicMaterial({color:0x6cebe1,transparent:true,opacity:.72,emissive:0x1b8c91,emissiveIntensity:1.2}));
  centerRing.rotation.x=Math.PI/2;
  centerCore=new THREE.Mesh(new THREE.OctahedronGeometry(.38,1),env.center);centerGroup.add(centerRing,centerCore);
  for(let i=0;i<3;i++){
   const orbit=new THREE.Mesh(new THREE.TorusGeometry(1.05+i*.13,.012,6,48),new THREE.MeshBasicMaterial({color:i%2?0xff99ad:0x63e9dc,transparent:true,opacity:.4,depthWrite:false}));
   orbit.position.y=.08+i*.1;orbit.rotation.set(.5+i*.38,.2+i*.45,.1);centerGroup.add(orbit);
  }
  centerGroup.visible=false; // A clear fire lane replaces the floating centre ornament.
  const starPositions=[];
  for(let i=0;i<210;i++)starPositions.push((Math.random()-.5)*34,2+Math.random()*13,-13-Math.random()*12);
  const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
  const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0x9bcbd8,size:.045,transparent:true,opacity:.65}));scene.add(stars);
  function disposeTower(group){
   if(!group)return;scene.remove(group);releaseTree(group);
  }
  function freezeStaticArenaTransforms(){
   const dynamicNodes=new Set([stars]);
   for(let index=0;index<traffic.length;index++)dynamicNodes.add(traffic[index].group);
   const addTowerDynamics=tower=>{
    if(!tower)return;
    const data=tower.userData;
    if(data.shieldWire)dynamicNodes.add(data.shieldWire);
    if(data.shieldRing)dynamicNodes.add(data.shieldRing);
    if(data.shieldHex)dynamicNodes.add(data.shieldHex);
    if(data.roofHalo)dynamicNodes.add(data.roofHalo);
    const rigs=data.weaponRigs||[];
    for(let index=0;index<rigs.length;index++){
     if(rigs[index].barrel)dynamicNodes.add(rigs[index].barrel);
     if(rigs[index].muzzleRing)dynamicNodes.add(rigs[index].muzzleRing);
    }
   };
   addTowerDynamics(playerTower);addTowerDynamics(opponentTower);
   scene.traverse(node=>{
    if(typeof node.updateMatrix==="function")node.updateMatrix();
    node.matrixAutoUpdate=dynamicNodes.has(node);
    node.matrixWorldNeedsUpdate=true;
   });
   // The scene origin is immutable. Only the small set above keeps per-frame local matrix updates.
   scene.updateMatrix();scene.matrixAutoUpdate=false;scene.updateMatrixWorld(true);
  }
  function placeTowers(){
   disposeTower(playerTower);disposeTower(opponentTower);
   playerTower=towerFor("player",ownPower);
   if(previewMode){playerTower.position.x=0;playerTower.userData.baseX=0;opponentTower=null;scene.add(playerTower);}
   else{opponentTower=towerFor("opponent",rivalPower);scene.add(playerTower,opponentTower);}
   const y=previewMode?playerTower.userData.spec.height*.48+1.1:Math.min(playerTower.userData.spec.height,opponentTower.userData.spec.height)*.48+1.1;
   centerGroup.position.set(0,y,-.45);
   freezeStaticArenaTransforms();
  }
  placeTowers();
  function resize(){
   const rect=root.getBoundingClientRect();width=Math.max(260,Math.round(rect.width||320));height=Math.max(210,Math.round(rect.height||260));
   renderer.setSize(width,height,false);camera.aspect=width/height;
   const maxHeight=Math.max(playerTower?.userData.spec.height||6,opponentTower?.userData.spec.height||6);
   const targetY=.34+maxHeight*.46,verticalFov=THREE.MathUtils.degToRad(camera.fov),horizontalFov=2*Math.atan(Math.tan(verticalFov/2)*camera.aspect);
   const halfHeight=maxHeight*.57+1.65,halfWidth=previewMode?3.75:5.7,distance=Math.max(halfHeight/Math.tan(verticalFov/2),halfWidth/Math.tan(horizontalFov/2))*1.12;
   camera.position.set(distance*(previewMode?.28:.42),targetY+distance*(previewMode?.34:.54),distance*(previewMode?.88:.85));
   overviewPosition.copy(camera.position);overviewLook.set(0,targetY,0);cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);camera.updateProjectionMatrix();
  }
  function paintHealth(){
   ["player","opponent"].forEach(side=>{
    const nodes=hpNodes[side],value=Math.round(health[side]);
    if(nodes.bar)nodes.bar.style.width=value+"%";
    if(nodes.value)nodes.value.textContent=value+"%";
    if(nodes.side)nodes.side.classList.toggle("critical",value<=28);
   });
  }
  function showCombatCallout(targetSide,amount,critical=false,sabotage=false,blocked=false){
   if(!calloutLayer||destroyed)return;
   const node=root.ownerDocument.createElement("div");
   node.className="tb-hit-callout "+(targetSide==="player"?"against-player":"against-opponent")+(critical?" critical":"")+(blocked?" blocked":"");
   node.textContent=blocked?"БЛОК · 0 УРОНА":(critical?"КРИТ · ":"")+(sabotage?"СИСТЕМЫ НАРУШЕНЫ · ":"")+"−"+Math.max(0,Math.round(amount))+"% HP";
   calloutLayer.appendChild(node);trackFloatingLabel(node,targetSide,.66);
  }
  function showAbilityCallout(side,ability){
   if(!calloutLayer||!ability)return;
   const names={overdrive:"ПЕРЕГРУЗКА · +22% АТАКИ",fortify:"АБСОЛЮТНЫЙ ЩИТ · +24% ЗАЩИТЫ",emp:"ЭМИ-ИМПУЛЬС · АТАКА ПОДАВЛЕНА"};
   const node=root.ownerDocument.createElement("div");
   node.className="tb-hit-callout ability "+(side==="player"?"against-player":"against-opponent");
   node.textContent=names[ability]||"СПОСОБНОСТЬ АКТИВИРОВАНА";
   calloutLayer.appendChild(node);trackFloatingLabel(node,side,.78);
  }
  function activateAbilityVisual(side,ability,time){
   if(!ability)return;
   const actor=side==="player"?playerTower:opponentTower,target=side==="player"?opponentTower:playerTower;
   if(!actor)return;
   showAbilityCallout(side,ability);
   const point=new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.72,1.23);
   const ringAt=(position,color,radius,duration=920)=>{
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.035,7,40),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,blending:THREE.AdditiveBlending}));
    ring.position.copy(position);ring.rotation.x=Math.PI/2;scene.add(ring);pushImpact({mesh:ring,start:time,duration,baseScale:1});
   };
   if(ability==="overdrive"||ability==="volley"){
    actor.userData.chargeUntil=time+VOLLEY_VISUAL_MS;createImpactBurst(point,palette[side].bright,true);
    ringAt(new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.7,1.23),palette[side].bright,.72,1100);
    if(target)for(let i=0;i<6;i++)addProjectile(actor,target,palette[side].bright,true,time+i*92,0,true,false,"assault",true,(i-2.5)*.09);
   }else if(ability==="fortify"||ability==="shield"){
    actor.userData.shieldUntil=time+3000;actor.userData.shieldStrength=1.62;
    createImpactBurst(new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.52,1.23),palette[side].bright,true);
    ringAt(new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.42,1.23),palette[side].bright,1.12,1050);
   }else if(ability==="emp"&&target){
    target.userData.damageUntil=time+1450;target.userData.empUntil=time+2600;target.userData.chargeUntil=0;target.userData.shieldUntil=0;
    createImpactBurst(new THREE.Vector3(target.position.x,.34+target.userData.spec.height*.58,1.23),0x8beaff,true);
    createAttackArc(actor,target,0x8beaff,time+30);createAttackArc(actor,target,0x8beaff,time+90);
   }
  }
  function updateDamageState(tower,hp){
   if(!tower)return;const data=tower.userData,tier=hp<=20?2:hp<50?1:0;
   data.windows.forEach((windowRecord,index)=>{
    const seed=(index*17+(data.side==="player"?3:11))%19,off=tier===2?seed<16:tier===1?seed<9:false;
    windowRecord.mesh.setColorAt(windowRecord.index,off?windowRecord.darkColor:windowRecord.baseColor);
    windowRecord.mesh.instanceColor.needsUpdate=true;
   });
   if(tier>data.damageTier){
    const point=new THREE.Vector3(tower.position.x,.34+data.spec.height*(tier===2?.62:.48),1.23);
    createImpactBurst(point,tier===2?0xffb36e:palette[data.side].bright,tier===2);
    const smoke=[];
    for(let i=0;i<(tier===2?4:2);i++)smoke.push({
     position:point.clone().add(new THREE.Vector3((Math.random()-.5)*.9,0,0)),
     velocity:new THREE.Vector3((Math.random()-.5)*.3,.55+Math.random()*.45,0),
     gravity:-.12,spin:0,scale:.12+Math.random()*.1,color:0x526674
    });
    createParticleBatch(smoke,shared.sphereGeometry,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.26,depthWrite:false}),1700,true);
   }
   data.damageTier=tier;
  }
  function resetHealth(){
   health.player=100;health.opponent=100;finishSequence=null;
   [playerTower,opponentTower].forEach(tower=>{
    if(!tower)return;const data=tower.userData;
    data.damageMarks.forEach(mark=>{mark.parent?.remove(mark);mark.geometry.dispose();mark.material.dispose();});
    data.damageMarks=[];data.collapse=null;data.damageUntil=0;data.shieldUntil=0;data.shieldStrength=1;data.empUntil=0;data.chargeUntil=0;data.impactCount=0;data.damageTier=0;data.windows.forEach(windowRecord=>{windowRecord.mesh.setColorAt(windowRecord.index,windowRecord.baseColor);windowRecord.mesh.instanceColor.needsUpdate=true;});data.shield.material.uniforms.uOpacity.value=0;data.shieldWire.material.opacity=0;
    tower.rotation.set(0,0,0);tower.position.set(data.baseX,0,0);tower.scale.set(1,1,1);tower.updateMatrix();
    data.collapsePivot.rotation.set(0,0,0);data.collapsePivot.position.set(0,.34,0);data.collapsePivot.updateMatrix();
    data.structure.rotation.set(0,0,0);data.structure.position.set(0,-.34,0);data.structure.updateMatrix();
   });
   paintHealth();
  }
  function setCameraFocus(side,intensity=1){
   const tower=side==="player"?playerTower:opponentTower,x=tower?tower.position.x:0,h=tower?.userData.spec.height||6;
   cameraTargetPosition.set(x*.28,Math.max(5.5,h*.69),overviewPosition.z-(intensity*1.25));cameraTargetLook.set(x*.2,h*.49,.1);
  }
  function addDamageMark(tower){
   if(!tower)return;const data=tower.userData;if(data.damageMarks.length>=8)return;
   const x=(Math.random()-.5)*1.18,y=.62+Math.random()*(data.spec.height-1),points=[];
   for(let i=0;i<7;i++)points.push(new THREE.Vector3(x+(Math.random()-.5)*(.08+i*.035),y+i*.055,1.205));
   const mark=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x17202b,transparent:true,opacity:.92,depthWrite:false}));
   data.structure.add(mark);data.damageMarks.push(mark);
  }
  function shieldSurfacePoint(tower,position){
   const shield=tower.userData.shield;tower.updateMatrixWorld(true);
   const local=shield.worldToLocal(position.clone());
   if(local.lengthSq()<1e-8)local.set(0,0,1);
   local.normalize();
   return shield.localToWorld(local);
  }
  function createShieldContact(tower,position,color){
   if(!tower||!position)return null;
   const point=shieldSurfacePoint(tower,position);
   const hex=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.018,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.88,depthWrite:false,blending:THREE.AdditiveBlending}));
   hex.rotation.x=Math.PI/2;hex.position.copy(point);scene.add(hex);pushImpact({mesh:hex,start:performance.now(),duration:520,baseScale:1});
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.018,6,6),new THREE.MeshBasicMaterial({color:0xffe1ad,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
   ring.position.copy(point);scene.add(ring);pushImpact({mesh:ring,start:performance.now(),duration:620,baseScale:1});
   return point;
  }
  function createParticleBatch(particles,geometry,materialValue,duration,smoke=false){
   if(!particles.length)return;
   const mesh=new THREE.InstancedMesh(geometry,materialValue,particles.length);
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
   const dummy=new THREE.Object3D();
   particles.forEach((particle,index)=>{
    dummy.position.copy(particle.position);dummy.rotation.set(0,0,0);
    dummy.scale.setScalar(particle.scale||.09);dummy.updateMatrix();
    mesh.setMatrixAt(index,dummy.matrix);
    if(particle.color!=null)mesh.setColorAt(index,new THREE.Color(particle.color));
   });
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   scene.add(mesh);
   pushDebris({mesh,start:performance.now(),duration,particles,instanced:true,smoke});
  }
  const shieldFrameScratch={
   player:{inverse:new THREE.Matrix4(),start:new THREE.Vector3(),end:new THREE.Vector3(),hit:new THREE.Vector3()},
   opponent:{inverse:new THREE.Matrix4(),start:new THREE.Vector3(),end:new THREE.Vector3(),hit:new THREE.Vector3()}
  };
  function prepareArenaWorldMatrices(){
   // Static scene nodes have frozen local matrices; this updates only animated transforms.
   scene.updateMatrixWorld();
   if(playerTower)shieldFrameScratch.player.inverse.copy(playerTower.userData.shield.matrixWorld).invert();
   if(opponentTower)shieldFrameScratch.opponent.inverse.copy(opponentTower.userData.shield.matrixWorld).invert();
  }
  function shieldIntersection(tower,start,end,time){
   if(!tower||!start||!end)return null;
   const data=tower.userData,shield=data.shield;
   if(!shield||data.shieldUntil<=time||data.empUntil>time||data.collapse)return null;
   const scratch=shieldFrameScratch[data.side];if(!scratch)return null;
   const localStart=scratch.start.copy(start).applyMatrix4(scratch.inverse);
   const localEnd=scratch.end.copy(end).applyMatrix4(scratch.inverse);
   const hitT=intersectUnitSphereSegment(localStart,localEnd);
   if(hitT===null)return null;
   return scratch.hit.copy(start).lerp(end,hitT);
  }
  function createImpactBurst(position,color,heavy=true){
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.045,8,36),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
   ring.position.copy(position);ring.rotation.x=Math.PI/2;scene.add(ring);
   pushImpact({mesh:ring,start:performance.now(),duration:850,baseScale:1});
   const count=heavy?26:15,sparks=[];
   for(let i=0;i<count;i++){
    const sparkColor=i%3===0?0xfff0c3:i%3===1?0xffbc66:color;
    const angle=Math.random()*Math.PI*2,speed=.8+Math.random()*(heavy?3.8:2.5);
    sparks.push({
     position:position.clone(),
     velocity:new THREE.Vector3(Math.cos(angle)*speed,1.0+Math.random()*(heavy?4.5:2.8),Math.sin(angle)*speed*.55),
     gravity:heavy?5.8:4.2,spin:(Math.random()-.5)*8,scale:i%3===0?.09:.055,color:sparkColor
    });
   }
   createParticleBatch(sparks,shared.boxGeometry,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.98,depthWrite:false,blending:THREE.AdditiveBlending}),1350,false);
   const smokeCount=heavy?7:4,smoke=[];
   for(let i=0;i<smokeCount;i++)smoke.push({
    position:position.clone().add(new THREE.Vector3((Math.random()-.5)*.55,0,0)),
    velocity:new THREE.Vector3((Math.random()-.5)*.6,.65+Math.random()*.7,(Math.random()-.5)*.3),
    gravity:-.12,spin:0,scale:.15+Math.random()*.14,color:0x647783
   });
   createParticleBatch(smoke,shared.sphereGeometry,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.2,depthWrite:false}),1900,true);
   cameraShakeUntil=performance.now()+(heavy?640:480);cameraShakeStrength=Math.max(cameraShakeStrength,heavy ? .28 : .17);
   impactLight.color.setHex(color);impactLight.position.copy(position);impactLightPeak=heavy?72:46;impactLightUntil=performance.now()+360;triggerArenaFlash(color,heavy ? .32 : .2);
  }
  function beginCollapse(tower){
   if(!tower||tower.userData.collapse)return;
   const data=tower.userData,now=performance.now(),direction=data.side==="player"?-1:1;
   data.collapse={startedAt:now,direction};
   createImpactBurst(new THREE.Vector3(tower.position.x,.52,1.23),palette[data.side].main,true);
   triggerArenaFlash(palette[data.side].bright,.42);cameraShakeUntil=now+920;cameraShakeStrength=Math.max(cameraShakeStrength,.4);impactLight.color.setHex(palette[data.side].bright);impactLight.position.set(tower.position.x,.9,1.23);impactLightPeak=112;impactLightUntil=now+620;
   const shards=[];
   for(let i=0;i<34;i++){
    const width=.12+Math.random()*.2,height=.1+Math.random()*.2,depth=.1+Math.random()*.12;
    shards.push({
     position:new THREE.Vector3(tower.position.x+(Math.random()-.5)*1.1,.55+Math.random()*data.spec.height,1.25+(Math.random()-.5)*.35),
     velocity:new THREE.Vector3(direction*(1.2+Math.random()*2.8),.9+Math.random()*2.5,(Math.random()-.5)*1.25),
     gravity:7.2,spin:(Math.random()-.5)*10,scale:Math.max(width,height,depth),
     color:i%3===0?palette[data.side].bright:palette[data.side].deep
    });
   }
   createParticleBatch(shards,shared.boxGeometry,new THREE.MeshStandardMaterial({color:0xffffff,emissive:palette[data.side].main,emissiveIntensity:.22,metalness:.45,roughness:.48,transparent:true,opacity:.96}),2350,false);
   const smoke=[];
   for(let i=0;i<8;i++)smoke.push({
    position:new THREE.Vector3(tower.position.x+(Math.random()-.5)*1.2,.22+Math.random()*.2,1.2+(Math.random()-.5)*.5),
    velocity:new THREE.Vector3((Math.random()-.5)*.7,.45+Math.random()*.55,(Math.random()-.5)*.3),
    gravity:-.12,spin:0,scale:.22+Math.random()*.2,color:0x758895
   });
   createParticleBatch(smoke,shared.sphereGeometry,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.24,depthWrite:false}),2300,true);
  }
  function applyDamage(targetSide,amount,critical=false,sabotage=false){
   const target=targetSide==="player"?playerTower:opponentTower;
   const before=health[targetSide],next=clamp(before-Math.max(0,amount),0,100);
   health[targetSide]=next;paintHealth();
   if(next<before)showCombatCallout(targetSide,before-next,critical,sabotage,false);
   if(target)updateDamageState(target,next);
   if(target&&next<before)setCameraFocus(targetSide,.38);
   if(target){
    const data=target.userData;data.damageUntil=performance.now()+1050;data.impactCount++;
    addDamageMark(target);
    const impact=new THREE.Vector3(target.position.x,.34+data.spec.height*(.46+Math.random()*.24),1.23);
    const shieldContact=data.shieldUntil>performance.now()?createShieldContact(target,impact,palette[targetSide].bright):null;
    createImpactBurst(shieldContact||impact,critical?0xffe0a0:palette[targetSide].bright,critical||amount>=25);
    if(next<=0&&before>0)beginCollapse(target);
   }
   say(status,(critical?"КРИТИЧЕСКИЙ УДАР · ":"")+
    (sabotage?"СИСТЕМА ЗАЩИТЫ НАРУШЕНА · ":"")+
    (targetSide==="player"?"ВАША БАШНЯ ПОЛУЧИЛА УРОН":"БАШНЯ СОПЕРНИКА ПОЛУЧИЛА УРОН")+
    " · −"+Math.round(before-next)+"% HP");
  }
  function weaponOrigin(tower,index=0,target=null,worldUpdated=false){
   const point=target||new THREE.Vector3();
   if(!tower)return point.set(0,0,0);
   if(!worldUpdated)tower.updateMatrixWorld(true);
   const rigs=tower.userData.weaponRigs||[],rig=rigs[Math.abs(index)%Math.max(1,rigs.length)];
   if(rig?.muzzle)return point.setFromMatrixPosition(rig.muzzle.matrixWorld);
   return point.set(tower.position.x,.34+tower.userData.spec.height+.5,1.23);
  }
  function rocketTrajectory(item,t,a,b,target=item.scratch.point){
   const point=target.copy(a).lerp(b,t),phase=(item.weaponIndex||0)*2.35+(item.launchTime%1301)*.006+(item.spread||0)*3.1;
   const wave=Math.sin(t*Math.PI),weave=Math.sin(t*Math.PI*2+phase);
   const arc=item.tactic==="precision"?.92:item.tactic==="disruption"?2.05:1.42;
   point.y+=wave*(arc+.52*Math.abs(Math.sin(phase)))+weave*.2;
   point.x+=wave*((item.spread||0)*2.25+Math.sin(phase)*.88)+weave*.22;
   point.z+=wave*(Math.cos(phase)*.82+(item.spread||0)*.7)+weave*.18;
   return point;
  }
  function createRocketModel(color,tactic){
   const root=new THREE.Group(),orbiters=[];
   const bodyMat=new THREE.MeshStandardMaterial({color:0x53656e,metalness:.88,roughness:.24,emissive:color,emissiveIntensity:.12});
   const noseMat=new THREE.MeshStandardMaterial({color:0xd9e7e9,metalness:.72,roughness:.2,emissive:color,emissiveIntensity:.3});
   const finMat=new THREE.MeshStandardMaterial({color:color,metalness:.68,roughness:.26,emissive:color,emissiveIntensity:.4});
   const nozzleMat=new THREE.MeshBasicMaterial({color:0xffe6b5});
   const body=new THREE.Mesh(new THREE.CylinderGeometry(.058,.071,.48,12),bodyMat);root.add(body);
   const nose=new THREE.Mesh(new THREE.ConeGeometry(.061,.19,12),noseMat);nose.position.y=.335;root.add(nose);
   const tail=new THREE.Mesh(new THREE.CylinderGeometry(.082,.066,.12,12),bodyMat);tail.position.y=-.285;root.add(tail);
   const nozzle=new THREE.Mesh(new THREE.TorusGeometry(.068,.017,7,20),new THREE.MeshBasicMaterial({color}));nozzle.position.y=-.35;root.add(nozzle);
   const exhaust=new THREE.Mesh(new THREE.ConeGeometry(.09,.32,12),new THREE.MeshBasicMaterial({color:0x83f3ff,transparent:true,opacity:.72,blending:THREE.AdditiveBlending,depthWrite:false}));
   exhaust.rotation.z=Math.PI;exhaust.position.y=-.52;root.add(exhaust);
   const exhaustCore=new THREE.Mesh(new THREE.ConeGeometry(.047,.23,10),nozzleMat);exhaustCore.rotation.z=Math.PI;exhaustCore.position.y=-.49;root.add(exhaustCore);
   for(let fin=0;fin<4;fin++){
    const angle=fin*Math.PI/2,mesh=new THREE.Mesh(new THREE.BoxGeometry(.17,.13,.025),finMat.clone());
    mesh.position.set(Math.cos(angle)*.095,-.205,Math.sin(angle)*.095);
    mesh.rotation.y=-angle;root.add(mesh);
   }
   const band=new THREE.Mesh(new THREE.TorusGeometry(.066,.012,6,20),new THREE.MeshBasicMaterial({color:0xf5dfaa,transparent:true,opacity:.85}));
   band.position.y=.16;root.add(band);
   if(tactic==="disruption"){
    for(let i=0;i<3;i++){
     const scout=new THREE.Mesh(new THREE.OctahedronGeometry(.045,0),new THREE.MeshBasicMaterial({color:i===1?0xeaffff:color,transparent:true,opacity:.96,blending:THREE.AdditiveBlending}));
     root.add(scout);orbiters.push(scout);
    }
   }
   return {root,orbiters};
  }
  function addProjectile(from,to,color,landed,launchTime,damage=0,critical=false,sabotage=false,tactic="assault",visualOnly=false,spread=0,weaponIndex=0){
   const model=createRocketModel(color,tactic),mesh=model.root;
   scene.add(mesh);
   const trailPuffs=[];
   for(let index=0;index<4;index++){
    const puff=new THREE.Mesh(shared.sphereGeometry,new THREE.MeshBasicMaterial({color:index<2?color:0x9ab8c5,transparent:true,opacity:.36-index*.055,depthWrite:false,blending:THREE.AdditiveBlending}));
    puff.scale.setScalar(.055+index*.014);scene.add(puff);trailPuffs.push(puff);
   }
   const rig=from.userData.weaponRigs?.[Math.abs(weaponIndex)%Math.max(1,from.userData.weaponRigs?.length||1)];
   if(rig)rig.fireUntil=launchTime+330;
   projectiles.push({
    mesh,trailPuffs,orbiters:model.orbiters,from,to,color,landed,launchTime,
    duration:tactic==="precision"?TIMING.projectileMs*.78:tactic==="disruption"?TIMING.projectileMs*.92:TIMING.projectileMs,
    damage,critical,sabotage,tactic,visualOnly,spread,weaponIndex,
    scratch:{origin:new THREE.Vector3(),target:new THREE.Vector3(),previous:new THREE.Vector3(),point:new THREE.Vector3(),direction:new THREE.Vector3()}
   });
  }
  function createAttackArc(from,to,color,time){
   const point=new THREE.Vector3(to.position.x,.34+to.userData.spec.height*.56,1.25);
   for(let index=0;index<3;index++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.34+index*.12,.045,9,40),new THREE.MeshBasicMaterial({color:index===0?0xf4ffff:color,transparent:true,opacity:.92-index*.16,depthWrite:false,blending:THREE.AdditiveBlending}));
    ring.position.copy(point);ring.rotation.y=Math.PI/2;ring.rotation.z=index*.22;scene.add(ring);
    pushImpact({mesh:ring,start:time+index*72,duration:760,baseScale:1});
   }
   triggerArenaFlash(color,.18);
  }
  function laserTrajectory(from,to,t,weaponIndex=0,launchTime=0,origin=null,target=null,output=new THREE.Vector3()){
   const a=origin||weaponOrigin(from,weaponIndex),b=target||to.userData.shield.getWorldPosition(new THREE.Vector3()),phase=weaponIndex*2.6+(launchTime%1103)*.0065;
   const point=output.copy(a).lerp(b,t),wave=Math.sin(t*Math.PI),weave=Math.sin(t*Math.PI*2+phase);
   point.y+=wave*(.34+Math.abs(Math.sin(phase))*.46)+weave*.16;
   point.z+=wave*Math.cos(phase)*.72+weave*.13;
   point.x+=wave*(Math.sin(phase)*.78+(weaponIndex%2?-.22:.22))+weave*.16;
   return point;
  }
  function placeBeamSegment(segment,start,end,width,delta,upAxis){
   delta.copy(end).sub(start);
   const length=delta.length();
   segment.visible=length>.001;segment.position.copy(start).add(end).multiplyScalar(.5);
   segment.scale.set(width,Math.max(.001,length),width);
   segment.quaternion.setFromUnitVectors(upAxis,delta.lengthSq()>1e-10?delta.normalize():upAxis);
  }
  function addLaserBeam(from,to,color,landed,launchTime,damage,critical,sabotage,visualOnly=false,width=.15,duration=1120,weaponIndex=0){
   const mesh=new THREE.Group(),segments=[],segmentCount=8;
   const outerMaterial=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
   const coreMaterial=new THREE.MeshBasicMaterial({color:0xf5ffff,transparent:true,opacity:.99,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
   for(let index=0;index<segmentCount;index++){
    const segment=new THREE.Mesh(shared.laserBeamGeometry,outerMaterial);
    const core=new THREE.Mesh(shared.laserCoreGeometry,coreMaterial);core.scale.set(.28,1,.28);segment.add(core);mesh.add(segment);segments.push(segment);
   }
   scene.add(mesh);
   const pulses=[];
   for(let index=0;index<3;index++){
    const pulse=new THREE.Mesh(new THREE.SphereGeometry(width*(index===0?1.35:1.02),12,10),new THREE.MeshBasicMaterial({color:0xe9ffff,transparent:true,opacity:.94,depthWrite:false,blending:THREE.AdditiveBlending}));
    scene.add(pulse);pulses.push(pulse);
   }
   beams.push({
    mesh,segments,width,coreMaterial,pulses,from,to,color,landed,launchTime,duration,damage,critical,sabotage,visualOnly,weaponIndex,
    scratch:{origin:new THREE.Vector3(),target:new THREE.Vector3(),previous:new THREE.Vector3(),end:new THREE.Vector3(),curve:new THREE.Vector3(),delta:new THREE.Vector3()}
   });
   const source=weaponOrigin(from,weaponIndex);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(width*2.2,.025,7,36),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.98,blending:THREE.AdditiveBlending}));
   ring.position.copy(source);ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(from.userData.side==="player"?1:-1,0,0));scene.add(ring);
   pushImpact({mesh:ring,start:launchTime,duration:480,baseScale:1});
   from.userData.weaponRigs?.[Math.abs(weaponIndex)%Math.max(1,from.userData.weaponRigs.length)]&&(from.userData.weaponRigs[Math.abs(weaponIndex)%from.userData.weaponRigs.length].fireUntil=launchTime+360);
  }
  function dispatchAttack(from,to,color,landed,launchTime,damage,critical,sabotage,tactic){
   const style=tactic||"assault";
   if(style==="breach"){addLaserBeam(from,to,color,landed,launchTime,damage,critical,sabotage,false,.2,1260,0);return;}
   if(style==="precision"){addLaserBeam(from,to,color,landed,launchTime,damage,critical,sabotage,false,.075,920,1);return;}
   const count=style==="assault"?4:style==="disruption"?3:1;
   if(style==="assault")addLaserBeam(from,to,color,false,launchTime,0,false,false,true,.04,670,0);
   for(let i=0;i<count;i++){
    const stagger=style==="disruption"?i*116:i*132;
    const spread=(i-(count-1)/2)*(style==="assault"?.16:.21);
    addProjectile(from,to,color,landed,launchTime+stagger,i===count-1?damage:0,critical,sabotage,style,i!==count-1,spread,i%2);
   }
   if(style==="disruption")createAttackArc(from,to,color,launchTime);
  }
  function strike(round,meta={},launchTime=performance.now()){
   const isLive=meta.live===true||meta.playerLanded!==undefined||meta.opponentLanded!==undefined;
   if(isLive){
    activateAbilityVisual("player",meta.playerAbility,launchTime);
    activateAbilityVisual("opponent",meta.opponentAbility,launchTime+90);
    const playerLanded=meta.playerLanded===true,opponentLanded=meta.opponentLanded===true;
    const ownDamage=Number(meta.playerDamage)||damageAmount(meta.playerAttack,meta.opponentDefense,meta.playerCritical,meta.playerSabotage);
    const rivalDamage=Number(meta.opponentDamage)||damageAmount(meta.opponentAttack,meta.playerDefense,meta.opponentCritical,meta.opponentSabotage);
    dispatchAttack(playerTower,opponentTower,palette.player.main,playerLanded,launchTime,ownDamage,!!meta.playerCritical,!!meta.playerSabotage,meta.playerAttackTactic||"assault");
    dispatchAttack(opponentTower,playerTower,palette.opponent.main,opponentLanded,launchTime+110,rivalDamage,!!meta.opponentCritical,!!meta.opponentSabotage,meta.opponentAttackTactic||"assault");
    opponentTower.userData.shieldUntil=Math.max(opponentTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);playerTower.userData.shieldUntil=Math.max(playerTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);
    playerTower.userData.shieldStrength=Math.max(meta.playerAbility==="fortify"?1.52:1,meta.playerDefenseTactic==="bastion"?1.35:meta.playerDefenseTactic==="adaptive"?1.16:meta.playerDefenseTactic==="counter"?1.06:.92);
    opponentTower.userData.shieldStrength=Math.max(meta.opponentAbility==="fortify"?1.52:1,meta.opponentDefenseTactic==="bastion"?1.35:meta.opponentDefenseTactic==="adaptive"?1.16:meta.opponentDefenseTactic==="counter"?1.06:.92);
    if(meta.playerCounter){
     createAttackArc(playerTower,opponentTower,palette.player.bright,launchTime+230);
     dispatchAttack(playerTower,opponentTower,palette.player.bright,Number(meta.playerCounterDamage)>0,launchTime+300,Number(meta.playerCounterDamage)||0,false,false,"precision");
    }
    if(meta.opponentCounter){
     createAttackArc(opponentTower,playerTower,palette.opponent.bright,launchTime+340);
     dispatchAttack(opponentTower,playerTower,palette.opponent.bright,Number(meta.opponentCounterDamage)>0,launchTime+410,Number(meta.opponentCounterDamage)||0,false,false,"precision");
    }
   }else{
    activateAbilityVisual("player",round.playerAbility,launchTime);
    activateAbilityVisual("opponent",round.opponentAbility,launchTime+90);
    const playerLanded=round.playerLanded===true,opponentLanded=round.opponentLanded===true;
    const playerDamage=Number(round.playerDamage)||damageAmount(round.playerAttack,round.playerEffectiveDefense,!!round.playerCritical,!!round.playerSabotage);
    const opponentDamage=Number(round.opponentDamage)||damageAmount(round.opponentAttack,round.opponentEffectiveDefense,!!round.opponentCritical,!!round.opponentSabotage);
    dispatchAttack(playerTower,opponentTower,palette.player.main,playerLanded,launchTime,playerDamage,!!round.playerCritical,!!round.playerSabotage,round.playerAttackTactic);
    dispatchAttack(opponentTower,playerTower,palette.opponent.main,opponentLanded,launchTime+90,opponentDamage,!!round.opponentCritical,!!round.opponentSabotage,round.opponentAttackTactic);
    playerTower.userData.shieldUntil=Math.max(playerTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);
    opponentTower.userData.shieldUntil=Math.max(opponentTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);
    playerTower.userData.shieldStrength=Math.max(round.playerAbility==="fortify"?1.52:1,round.playerDefenseTactic==="bastion"?1.35:round.playerDefenseTactic==="adaptive"?1.16:round.playerDefenseTactic==="counter"?1.06:.92);
    opponentTower.userData.shieldStrength=Math.max(round.opponentAbility==="fortify"?1.52:1,round.opponentDefenseTactic==="bastion"?1.35:round.opponentDefenseTactic==="adaptive"?1.16:round.opponentDefenseTactic==="counter"?1.06:.92);
    if(round.playerCounter){
     createAttackArc(playerTower,opponentTower,palette.player.bright,launchTime+240);
     dispatchAttack(playerTower,opponentTower,palette.player.bright,Number(round.playerCounterDamage)>0,launchTime+310,Number(round.playerCounterDamage)||0,false,false,"precision");
    }
    if(round.opponentCounter){
     createAttackArc(opponentTower,playerTower,palette.opponent.bright,launchTime+340);
     dispatchAttack(opponentTower,playerTower,palette.opponent.bright,Number(round.opponentCounterDamage)>0,launchTime+410,Number(round.opponentCounterDamage)||0,false,false,"precision");
    }

   }
   const no=round.round||round.round_number||"";
   say(roundLabel,"РАУНД "+no+" / 3 · "+(meta.label||"АТАКА ЗАРЯЖЕНА"));
   say(status,meta.status||(isLive?"ДВОЙНОЙ ЗАЛП · ОДНОВРЕМЕННАЯ ПРОВЕРКА ПОПАДАНИЙ":"ОБОЮДНЫЙ ОГОНЬ · РАУНД "+no));
  }
  function clearProjectile(item){
   scene.remove(item.mesh);releaseTree(item.mesh);
   (item.trailPuffs||[]).forEach(puff=>{scene.remove(puff);releaseTree(puff);});
  }
  function clearBeam(item){
   if(!item)return;scene.remove(item.mesh);releaseTree(item.mesh);
   (item.pulses||[]).forEach(node=>{scene.remove(node);releaseTree(node);});
  }
  let lastEffectsTime=0;
  const rocketUpAxis=new THREE.Vector3(0,1,0),beamUpAxis=new THREE.Vector3(0,1,0);
  const debrisDummy=new THREE.Object3D();
  function updateEffects(time){
   const dt=lastEffectsTime?clamp((time-lastEffectsTime)/1000,0,.05):1/60;lastEffectsTime=time;

   // Compact active effect arrays in place. No per-frame filter()/keep[] allocations.
   let write=0;
   for(let read=0;read<projectiles.length;read++){
    const item=projectiles[read],scratch=item.scratch;
    const t=clamp((time-item.launchTime)/item.duration,0,1);
    const a=weaponOrigin(item.from,item.weaponIndex,scratch.origin,true);
    const b=scratch.target.setFromMatrixPosition(item.to.userData.shield.matrixWorld);
    const previousT=clamp((time-item.launchTime-dt*1000)/item.duration,0,1);
    const previousPoint=rocketTrajectory(item,previousT,a,b,scratch.previous);
    const point=rocketTrajectory(item,t,a,b,scratch.point);
    const shieldHit=shieldIntersection(item.to,previousPoint,point,time);
    const flightDirection=scratch.direction.copy(point).sub(previousPoint).normalize();
    item.mesh.position.copy(point);item.mesh.quaternion.setFromUnitVectors(rocketUpAxis,flightDirection);
    item.mesh.scale.setScalar(.96+Math.sin(time*.045)*.045);
    const orbiters=item.orbiters||[];
    for(let index=0;index<orbiters.length;index++){
     const scout=orbiters[index],angle=time*.012+index*Math.PI*2/3;
     scout.position.set(Math.cos(angle)*.22,Math.sin(angle*1.4)*.12,Math.sin(angle)*.22);
    }
    const trailPuffs=item.trailPuffs||[];
    for(let index=0;index<trailPuffs.length;index++){
     const puff=trailPuffs[index],distance=.18+index*.19;
     puff.position.copy(point).addScaledVector(flightDirection,-distance);
     puff.position.y+=Math.sin(time*.018+index)*.025;
     puff.material.opacity=Math.max(0,(.34-index*.06)*(1-t*.72));
     puff.scale.setScalar((.048+index*.018)*(1+.12*Math.sin(time*.025+index)));
    }
    let alive=true;
    if(shieldHit){
     createShieldContact(item.to,shieldHit,item.color);createImpactBurst(shieldHit,item.color,true);
     if(!item.visualOnly)showCombatCallout(item.to.userData.side,0,false,false,true);
     clearProjectile(item);alive=false;
    }else if(t>=1){
     if(item.landed&&!item.visualOnly)applyDamage(item.to.userData.side,item.damage,item.critical,item.sabotage);
     else if(!item.landed&&!item.visualOnly){
      item.to.userData.shieldUntil=time+1450;showCombatCallout(item.to.userData.side,0,false,false,true);
      const shieldPoint=createShieldContact(item.to,b,item.color);createImpactBurst(shieldPoint||b,0x9fefff,false);
     }else if(item.visualOnly){
      if(item.landed)createImpactBurst(b,item.color,false);
      else{item.to.userData.shieldUntil=time+950;createShieldContact(item.to,b,item.color);createImpactBurst(b,0x9fefff,false);}
     }
     clearProjectile(item);alive=false;
    }
    if(alive)projectiles[write++]=item;
   }
   projectiles.length=write;

   write=0;
   for(let read=0;read<beams.length;read++){
    const item=beams[read],scratch=item.scratch;
    const t=clamp((time-item.launchTime)/item.duration,0,1);
    const a=weaponOrigin(item.from,item.weaponIndex||0,scratch.origin,true);
    const b=scratch.target.setFromMatrixPosition(item.to.userData.shield.matrixWorld);
    const count=item.segments.length;
    const previous=scratch.previous.copy(a);
    let shieldHit=false,shieldHitPoint=null,visibleFraction=t;
    for(let index=0;index<count;index++){
     const pathT=t*(index+1)/count;
     const end=laserTrajectory(item.from,item.to,pathT,item.weaponIndex||0,item.launchTime,a,b,scratch.end);
     const contact=shieldIntersection(item.to,previous,end,time);
     if(contact){end.copy(contact);shieldHit=true;shieldHitPoint=contact;visibleFraction=pathT;}
     placeBeamSegment(item.segments[index],previous,end,item.width,scratch.delta,beamUpAxis);
     previous.copy(end);
     if(shieldHit){
      for(let rest=index+1;rest<count;rest++)item.segments[rest].visible=false;
      break;
     }
    }
    const pulse=.82+.18*Math.sin(time*.035),segments=item.segments;
    for(let index=0;index<segments.length;index++)segments[index].material.opacity=(item.visualOnly?.22:.42)*(1-t*.48)*pulse;
    item.coreMaterial.opacity=.98*(1-t*.48);
    for(let index=0;index<item.pulses.length;index++){
     const node=item.pulses[index],progress=Math.min(visibleFraction,clamp(t*(1.15+index*.1)+index*.14,0,1));
     node.position.copy(laserTrajectory(item.from,item.to,progress,item.weaponIndex||0,item.launchTime,a,b,scratch.curve));
     node.scale.setScalar((.88+Math.sin(time*.04+index)*.24)*(item.visualOnly?.72:1.12));
     node.material.opacity=(1-t*.58)*.92;
    }
    let alive=true;
    if(shieldHit||t>=1){
     clearBeam(item);alive=false;
     if(shieldHit){
      createShieldContact(item.to,shieldHitPoint,item.color);createImpactBurst(shieldHitPoint,item.color,true);
      if(!item.visualOnly)showCombatCallout(item.to.userData.side,0,false,false,true);
     }else if(item.landed&&!item.visualOnly)applyDamage(item.to.userData.side,item.damage,item.critical,item.sabotage);
     else if(!item.landed&&!item.visualOnly){
      item.to.userData.shieldUntil=time+1450;showCombatCallout(item.to.userData.side,0,false,false,true);
      const endpoint=laserTrajectory(item.from,item.to,1,item.weaponIndex||0,item.launchTime,a,b,scratch.curve);
      createImpactBurst(endpoint,0x9fefff,true);
     }else if(item.visualOnly&&item.landed){
      const endpoint=laserTrajectory(item.from,item.to,1,item.weaponIndex||0,item.launchTime,a,b,scratch.curve);
      createImpactBurst(endpoint,item.color,false);
     }
    }
    if(alive)beams[write++]=item;
   }
   beams.length=write;

   write=0;
   for(let read=0;read<impacts.length;read++){
    const item=impacts[read],t=(time-item.start)/item.duration;
    if(t>=1){scene.remove(item.mesh);releaseTree(item.mesh);continue;}
    item.mesh.scale.set(.55+t*4,.55+t*4,.55+t*4);
    item.mesh.material.opacity=(1-t)*.95;
    impacts[write++]=item;
   }
   impacts.length=write;

   impactLight.intensity=impactLightUntil>time?impactLightPeak*clamp((impactLightUntil-time)/360,0,1):0;

   write=0;
   for(let read=0;read<debris.length;read++){
    const item=debris[read],t=(time-item.start)/item.duration;
    if(t>=1){
     if(item.light)scene.remove(item.light);
     else{scene.remove(item.mesh);releaseTree(item.mesh);}
     continue;
    }
    if(item.light){item.light.intensity=(1-t)*80;debris[write++]=item;continue;}
    const seconds=Math.max(0,(time-item.start)/1000);
    if(item.instanced){
     const particles=item.particles;
     for(let index=0;index<particles.length;index++){
      const particle=particles[index];
      particle.position.x+=particle.velocity.x*dt;
      particle.position.y+=particle.velocity.y*dt;
      particle.position.z+=particle.velocity.z*dt;
      particle.velocity.y-=particle.gravity*dt;
      if(!item.smoke&&particle.position.y<.08){
       particle.position.y=.08;particle.velocity.y=Math.abs(particle.velocity.y)*.24;
       particle.velocity.x*=.76;particle.velocity.z*=.76;particle.spin*=.72;
      }
      debrisDummy.position.copy(particle.position);
      debrisDummy.rotation.set(particle.spin*seconds*.5,particle.spin*seconds*.25,particle.spin*seconds);
      const scale=particle.scale*(item.smoke?1+t*1.15:Math.max(.22,1-t*.62));
      debrisDummy.scale.setScalar(scale);debrisDummy.updateMatrix();
      item.mesh.setMatrixAt(index,debrisDummy.matrix);
     }
     item.mesh.instanceMatrix.needsUpdate=true;
     item.mesh.material.opacity=(item.smoke?.24:.98)*(1-t);
     debris[write++]=item;continue;
    }
    item.mesh.position.x+=item.velocity.x*dt;
    item.mesh.position.y+=item.velocity.y*dt;
    item.mesh.position.z+=item.velocity.z*dt;
    item.velocity.y-=item.gravity*dt;
    if(!item.smoke&&item.mesh.position.y<.08){
     item.mesh.position.y=.08;item.velocity.y=Math.abs(item.velocity.y)*.24;
     item.velocity.x*=.76;item.velocity.z*=.76;item.spin*=.72;
    }
    item.mesh.rotation.x+=item.spin*dt;item.mesh.rotation.z+=item.spin*.7*dt;
    if(item.smoke){item.mesh.scale.multiplyScalar(Math.pow(1.012,dt*60));item.mesh.material.opacity=.24*(1-t);}
    else item.mesh.material.opacity=1-t;
    debris[write++]=item;
   }
   debris.length=write;
  }
  function updateCharge(side,time){
   const tower=side==="player"?playerTower:opponentTower;
   if(!tower)return;
   tower.userData.chargeUntil=time+180;
  }
  const VOLLEY_VISUAL_MS=2100;
  let lastDisplayedCombatSecond=-1;
  function setContinuousTimer(time){
   if(!continuousBattle)return;
   const label=root.ownerDocument.getElementById(continuousBattle.mode==="live"?"tbLiveCombatTimer":"tbPracticeCombatTimer");
   if(!label)return;
   const start=Number(continuousBattle.startedAt)||time;
   const elapsed=Math.max(0,Math.floor((Date.now()-start)/1000));
   if(elapsed===lastDisplayedCombatSecond)return;
   lastDisplayedCombatSecond=elapsed;
   label.textContent=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");
  }
  function visualSalvo(from,to,color,landed,critical=false,launchTime=performance.now()){
   if(!from||!to)return;
   addLaserBeam(from,to,color,false,launchTime,0,false,false,true,.035,610,0);
   for(let i=0;i<3;i++)addProjectile(from,to,color,landed,launchTime+i*118,0,critical,false,"assault",true,(i-1)*.075,i%2);
  }
  function syncContinuous(next,initialSync=false){
   const current=continuousBattle;if(!current||!next)return false;
   current.state=next;
   const hp=next.hp||{player:next.player_hp,opponent:next.opponent_hp};
   const playerHp=clamp(Number(hp.player??next.player_hp??100),0,100);
   const opponentHp=clamp(Number(hp.opponent??next.opponent_hp??100),0,100);
   const previous={player:health.player,opponent:health.opponent};
   health.player=playerHp;health.opponent=opponentHp;paintHealth();
   const effects=next.effects||{},epochNow=Date.now(),visualNow=performance.now();
   [["player",playerTower,playerHp],["opponent",opponentTower,opponentHp]].forEach(([side,tower,value])=>{
    if(!tower)return;
    const effect=effects[side]||effects[side==="player"?"player_one":"player_two"]||null;
    if(effect){
     const shieldUntil=Number(effect.shieldUntil??effect.shield_until)||0,empUntil=Number(effect.empUntil??effect.emp_until)||0;
     tower.userData.shieldUntil=shieldUntil>epochNow?visualNow+(shieldUntil-epochNow):0;
     tower.userData.empUntil=empUntil>epochNow?visualNow+(empUntil-epochNow):0;
     tower.userData.shieldStrength=shieldUntil>epochNow?1.62:1;
    }
    if(value<previous[side]){
     updateDamageState(tower,value);tower.userData.damageUntil=performance.now()+1050;addDamageMark(tower);
     const point=new THREE.Vector3(tower.position.x,.34+tower.userData.spec.height*.56,1.23);
     createImpactBurst(point,value<previous[side]-17?0xffdda0:palette[side].bright,value<previous[side]-17);
     showCombatCallout(side,previous[side]-value,false,false,false);
    }
    if(value<=0&&previous[side]>0)beginCollapse(tower);
   });
   const exchange=next.lastExchange||next.last_exchange;
   const exchangeIndex=Number(next.exchangeIndex??next.exchange_index??exchange?.index)||0;
   if(exchange&&exchangeIndex>current.lastExchangeIndex){
    const playerDamage=Number(exchange.playerDamageToOpponent??exchange.player_one_damage_to_two)||0;
    const opponentDamage=Number(exchange.opponentDamageToPlayer??exchange.player_two_damage_to_one)||0;
    const at=performance.now();
    visualSalvo(playerTower,opponentTower,palette.player.main,playerDamage>0,!!(exchange.playerCritical??exchange.player_one_critical),at);
    visualSalvo(opponentTower,playerTower,palette.opponent.main,opponentDamage>0,!!(exchange.opponentCritical??exchange.player_two_critical),at+100);
    current.lastExchangeIndex=exchangeIndex;
    current.onState?.(next);
   }else if(!initialSync)current.onState?.(next);
   const ability=next.lastAbility||next.last_ability;
   const abilitySeq=Number(ability?.seq)||0;
   if(ability&&abilitySeq>current.lastAbilitySeq){
    const owner=ability.side||ability.owner||"player",skill=ability.ability;
    activateAbilityVisual(owner,skill,performance.now());
    current.lastAbilitySeq=abilitySeq;
    current.onState?.(next);
   }
   const started=Number(next.startedAt??next.started_at)||current.startedAt;
   if(started&&started!==current.startedAt)current.startedAt=started;
   setContinuousTimer(performance.now());
   if((next.status||"active")==="completed"&&!current.finishAt){
    current.finishAt=performance.now()+TIMING.collapseMs+420;
    const winner=next.winnerSide||next.winner_side||null;
    current.winnerSide=winner;
    if(winner==="player")say(status,"ПОБЕДА · БАШНЯ СОПЕРНИКА РАЗРУШЕНА");
    else if(winner==="opponent")say(status,"ПОРАЖЕНИЕ · ВАША БАШНЯ РАЗРУШЕНА");
    else say(status,"МАТЧ ЗАВЕРШЁН · РЕЗУЛЬТАТ ЗАФИКСИРОВАН");
   }
   return true;
  }
  function playContinuous(meta={}){
   if(previewMode||destroyed||!meta.state)return false;
   roundQueue=[];liveSequence=null;battle=null;finishSequence=null;
   projectiles.forEach(clearProjectile);projectiles=[];
   beams.forEach(clearBeam);beams=[];
   resetHealth();
   continuousBattle={
    mode:meta.mode||"live",state:meta.state,startedAt:Number(meta.state.startedAt??meta.state.started_at)||Date.now(),
    lastExchangeIndex:0,lastAbilitySeq:0,finishAt:0,winnerSide:null,onState:meta.onState||null,onComplete:meta.onComplete||null,
    practiceEngine:root.ownerDocument.defaultView.OfficeTowerBattleRealtime||null,lastAiActionAt:0,onFrame:meta.onFrame||null,lastUiAt:0
   };
   lastDisplayedCombatSecond=-1;
   finishedResult=null;
   syncContinuous(meta.state,true);
   say(roundLabel,"БОЙ В РЕАЛЬНОМ ВРЕМЕНИ");
   say(status,"ОБМЕН ЗАЛПАМИ · БОЕВЫЕ СИСТЕМЫ АКТИВНЫ");
   if(!active)setActive(true);
   return true;
  }
  function useAbility(side,ability){
   const current=continuousBattle;
   if(!current||current.mode!=="practice"||!current.practiceEngine)return {ok:false,reason:"not-local"};
   const response=current.practiceEngine.useAbility(current.state,side,ability,Date.now());
   if(response.ok)syncContinuous(current.state);
   return response;
  }
  function animateContinuous(time){
   const current=continuousBattle;if(!current)return;
   if(current.mode==="practice"&&current.state.status==="active"&&current.practiceEngine){
    const engine=current.practiceEngine,now=Date.now(),state=current.state;
    const ai=state.cooldowns?.opponent||{};
    if(now- current.lastAiActionAt>550){
     const effect=state.effects?.player||{};
     let skill=null;
     if(state.hp.player<73&&now>=Number(ai.shield||0))skill="shield";
     else if(effect.volleyUntil>now&&now>=Number(ai.emp||0))skill="emp";
     else if(state.exchangeIndex>1&&now>=Number(ai.volley||0)&&Math.random()<.42)skill="volley";
     if(skill){engine.useAbility(state,"opponent",skill,now);current.lastAiActionAt=now;syncContinuous(state);}
    }
    const before=state.exchangeIndex;
    engine.step(state,ownPower,rivalPower,now,Math.random);
    if(state.exchangeIndex!==before||state.status!=="active")syncContinuous(state);
   }
   setContinuousTimer(time);
   if(current.onFrame&&Date.now()-current.lastUiAt>220){current.lastUiAt=Date.now();current.onFrame(current.state);}
   if(current.finishAt&&time>=current.finishAt&&!current.finishNotified){
    current.finishNotified=true;
    const winner=current.winnerSide||current.state.winnerSide||current.state.winner_side||null;
    if(typeof current.onComplete==="function")current.onComplete({winnerSide:winner,state:current.state});
   }
  }
  function animatePractice(time){
   const roundDuration=TIMING.practiceRoundMs,elapsed=Math.max(0,time-battle.started);
   const completedCount=Math.min(3,Math.floor(elapsed/roundDuration));
   while(battle.completedRounds<completedCount){
    const completedRound=battle.result.rounds[battle.completedRounds];
    battle.completedRounds++;
    if(completedRound&&typeof battle.onRoundComplete==="function")battle.onRoundComplete(completedRound);
   }
   if(elapsed>=roundDuration*3+TIMING.practiceFinishHoldMs){
    if(!battle.finalHit){
     battle.finalHit=true;battle.finalHitAt=time;
     const loser=battle.result.winner==="attacker"?"opponent":"player";
     cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,.35,-1.45));cameraTargetLook.copy(overviewLook).add(new THREE.Vector3(0,.25,0));
     if(health[loser]>0)applyDamage(loser,health[loser],false,false);
     say(status,"ФИНАЛЬНЫЙ УДАР · БАШНЯ ПОТЕРЯЛА УСТОЙЧИВОСТЬ");
     return;
    }
    if(!battle.completed&&time-battle.finalHitAt>=Math.max(1850,TIMING.collapseMs+350)){
     battle.completed=true;finishedResult=battle.result;
     const won=battle.result.winner==="attacker";
     say(status,won?"ПОБЕДА · КОРПОРАЦИЯ УДЕРЖАЛА АРЕНУ":"ПОРАЖЕНИЕ · СОПЕРНИК ЗАХВАТИЛ ПРЕИМУЩЕСТВО");
     say(roundLabel,battle.result.attackerWins+" : "+battle.result.defenderWins+" · МАТЧ ЗАВЕРШЁН");
     if(typeof battle.onComplete==="function")battle.onComplete(battle.result);
    }
    return;
   }
   const index=Math.min(2,Math.floor(elapsed/roundDuration));
   const round=battle.result.rounds[index];if(!round)return;
   const roundElapsed=elapsed-index*roundDuration;
   const attacker=round.attackingSide==="player"?playerTower:opponentTower;
   const target=round.attackingSide==="player"?opponentTower:playerTower;
   if(roundElapsed<TIMING.practicePrepMs){
    if(index!==battle.lastFocusRound){
     battle.lastFocusRound=index;
     setCameraFocus(round.attackingSide,1);
     [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+TIMING.practicePrepMs;tower.userData.shieldUntil=Math.max(tower.userData.shieldUntil,time+TIMING.practicePrepMs+150);}});
     if(typeof battle.onRound==="function")battle.onRound(round);
    }
    [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+150;tower.userData.shieldUntil=Math.max(tower.userData.shieldUntil,time+150);}});
    const seconds=Math.max(1,Math.ceil((TIMING.practicePrepMs-roundElapsed)/1000));
    say(roundLabel,"РАУНД "+round.round+" / 3 · ПОДГОТОВКА "+seconds+" СЕК");
    say(status,"ТАКТИЧЕСКАЯ ПАУЗА · "+seconds+" СЕК · ГОТОВЬТЕ СПОСОБНОСТЬ");
   }
   if(roundElapsed>=TIMING.practicePrepMs&&battle.lastLaunchedRound!==round.round){
    battle.lastLaunchedRound=round.round;
    strike(round,{label:round.critical?"КРИТИЧЕСКАЯ АТАКА":round.attackerTactic==="breach"?"БРОНЕБОЙНЫЙ ПРОРЫВ":"АТАКА · РАУНД "+round.round},time);
   }
   if(roundElapsed>4600){cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);}
  }
  function animateLiveQueue(time){
   if(!liveSequence&&roundQueue.length){
    const item=roundQueue.shift();
    liveSequence={item,started:time,launched:false,completed:false};
    const round=item.round,meta=item.meta||{};
    cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,0,-.8));cameraTargetLook.copy(overviewLook);
    [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+1450;tower.userData.shieldUntil=time+150;tower.userData.shieldStrength=1;}});
    say(roundLabel,"РАУНД "+(round.round||round.round_number||"—")+" / 3 · ПОДГОТОВКА АТАКИ");
    say(status,"ЭНЕРГИЯ НАКАПЛИВАЕТСЯ · ЩИТЫ АКТИВНЫ");
    if(typeof meta.onRound==="function")meta.onRound(round);
   }
   if(!liveSequence)return;
   const item=liveSequence.item,meta=item.meta||{},round=item.round;
   const elapsed=time-liveSequence.started;
   if(elapsed<1200){
    [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+130;tower.userData.shieldUntil=time+150;}});
    if(elapsed>700)say(status,"СИСТЕМЫ ОРУЖИЯ ЗАРЯЖЕНЫ · ПУСК");
   }
   if(elapsed>=1250&&!liveSequence.launched){
    liveSequence.launched=true;
    strike(round,Object.assign({},meta,{label:meta.label||"СИНХРОННЫЙ ЗАЛП"}),time);
   }
   if(elapsed>=TIMING.liveRoundMs&&!liveSequence.completed){
    liveSequence.completed=true;
    if(typeof meta.onComplete==="function")meta.onComplete(round);
    liveSequence=null;
    cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);
   }
  }
  function animateFinishSequence(time){
   const sequence=finishSequence;if(!sequence)return;
   const elapsed=time-sequence.started,winner=sequence.winnerSide,loser=sequence.loserSide;
   if(elapsed<TIMING.liveFinishChargeMs){
    const attacker=winner==="player"?playerTower:opponentTower,target=loser==="player"?playerTower:opponentTower;
    if(attacker)attacker.userData.chargeUntil=time+140;
    if(target)target.userData.shieldUntil=time+140;
    say(status,elapsed<360?"ПОБЕДИТЕЛЬ ЗАРЯЖАЕТ ПОСЛЕДНИЙ ЗАЛП":"ЩИТЫ ПРОТИВНИКА ОСЛАБЛЕНЫ · РЕШАЮЩИЙ УДАР");
    return;
   }
   if(!sequence.launched){
    sequence.launched=true;cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,.35,-1.7));cameraTargetLook.copy(overviewLook);
    const from=winner==="player"?playerTower:opponentTower,to=loser==="player"?playerTower:opponentTower;
    if(to&&health[loser]>0)addProjectile(from,to,palette[winner].bright,true,time,health[loser],true,false);
    else if(to&&!to.userData.collapse)beginCollapse(to);
    say(status,"ФИНАЛЬНЫЙ ЗАЛП · РАЗРУШЕНИЕ БАШНИ");
    say(roundLabel,"ФИНАЛ · РЕШАЮЩИЙ УДАР");
   }
   const finishAt=TIMING.liveFinishChargeMs+TIMING.projectileMs+TIMING.collapseMs+420;
   if(elapsed>=finishAt){
    finishSequence=null;say(status,winner==="player"?"ПОБЕДА · БАШНЯ СОПЕРНИКА РАЗРУШЕНА":"ПОРАЖЕНИЕ · ВАША БАШНЯ РАЗРУШЕНА");
    say(roundLabel,"МАТЧ ЗАВЕРШЁН");
    if(typeof sequence.onComplete==="function")sequence.onComplete();
   }
  }
  function animateBattle(time){
   if(continuousBattle)animateContinuous(time);
   else if(battle)animatePractice(time);
   else animateLiveQueue(time);
   if(finishSequence)animateFinishSequence(time);
  }
  const cameraLookScratch=new THREE.Vector3();
  function render(time,frameScale=1){
   const t=time*.001;
   if(centerGroup.visible){
    centerCore.rotation.x=t*.55;centerCore.rotation.y=t*.9;centerRing.rotation.z=-t*.3;
    for(let index=2;index<centerGroup.children.length;index++)centerGroup.children[index].rotation.y+=.0015*(index-1)*frameScale;
   }
   stars.rotation.y=t*.006;updateCity(time);
   for(let index=0;index<2;index++){
    const tower=index===0?playerTower:opponentTower;
    if(!tower)continue;
    const data=tower.userData;data.updateDrones?.(time);
    const hit=data.damageUntil>time,emped=data.empUntil>time,shielded=data.shieldUntil>time&&!emped,charging=data.chargeUntil>time;
    const weaponRigs=data.weaponRigs||[];
    for(let rigIndex=0;rigIndex<weaponRigs.length;rigIndex++){
     const rig=weaponRigs[rigIndex];
     const firing=rig.fireUntil>time,flash=firing?(.65+.35*Math.sin(time*.07)):0;
     rig.barrel.position.x=rig.baseBarrelX-(firing?.045*Math.max(0,Math.sin(time*.09)):0);
     rig.muzzleCore.material.opacity=firing?.9:.16;
     rig.muzzleRing.material.opacity=firing?.48+.44*flash:.28;
     rig.muzzleRing.rotation.x=time*.008;
    }
    data.beacon.material.emissive.setHex(emped?0x8beaff:palette[data.side].main);
    data.beacon.material.emissiveIntensity=emped?2.8:charging?3.3:1.55+.8*(.5+.5*Math.sin(t*3+index));
    data.bodyMaterial.emissiveIntensity=emped?1.35:hit?1.7:charging ? .9 : .12;
    const shieldPulse=.82+.18*Math.sin(t*9+index);
    data.shield.material.uniforms.uOpacity.value=shielded&&!data.collapse?clamp(shieldPulse*data.shieldStrength,0,1.35):0;
    data.shieldWire.material.opacity=shielded&&!data.collapse ? (.055+.06*shieldPulse)*data.shieldStrength : 0;
    data.shieldWire.rotation.y=t*.32*(index? -1:1);
    data.shieldRing.rotation.z=t*.42*(index? -1:1);
    data.shieldRing.material.opacity=shielded&&!data.collapse ? .72+.24*shieldPulse : .08;
    data.shieldHex.material.opacity=shielded&&!data.collapse ? .26+.12*shieldPulse : 0;
    data.shieldHex.rotation.y=t*.19*(index?1:-1);data.shieldHex.rotation.z=Math.sin(t*.3+index)*.035;
    data.roofHalo.material.opacity=.58+.34*(.5+.5*Math.sin(t*2.7+index));
    data.roofHalo.rotation.z=t*.42*(index?-1:1);
    data.helipadRing.material.opacity=.72+.22*(.5+.5*Math.sin(t*2.1+index));
    if(data.collapse){
     const pose=collapsePose((time-data.collapse.startedAt)/TIMING.collapseMs,data.collapse.direction),x=data.baseX;
     if(Math.abs(tower.position.x-x)>.00001||Math.abs(tower.position.y)>.00001||Math.abs(tower.position.z)>.00001){
      tower.position.set(x,0,0);tower.updateMatrix();
     }
     const pivotX=.025*Math.sin(t*1.4),pivotZ=pose.tilt;
     if(Math.abs(data.collapsePivot.rotation.x-pivotX)>.00001||Math.abs(data.collapsePivot.rotation.y)>.00001||Math.abs(data.collapsePivot.rotation.z-pivotZ)>.00001){
      data.collapsePivot.rotation.set(pivotX,0,pivotZ);data.collapsePivot.updateMatrix();
     }
    }else{
     const pivotX=hit?Math.sin(time*.055+index)*.012:0;
     if(Math.abs(data.collapsePivot.rotation.x-pivotX)>.00001||Math.abs(data.collapsePivot.rotation.y)>.00001||Math.abs(data.collapsePivot.rotation.z)>.00001){
      data.collapsePivot.rotation.set(pivotX,0,0);data.collapsePivot.updateMatrix();
     }
     const shake=hit?Math.sin(time*.08+index)*.055:0,x=data.baseX+shake;
     if(Math.abs(tower.position.x-x)>.00001||Math.abs(tower.position.y)>.00001||Math.abs(tower.position.z)>.00001){
      tower.position.set(x,0,0);tower.updateMatrix();
     }
    }
   }
   const shakeTime=Math.max(0,cameraShakeUntil-time);
   const shake=shakeTime>0?cameraShakeStrength*(shakeTime/540):0;
   const jitterX=Math.sin(time*.09)*shake,jitterY=Math.cos(time*.12)*shake*.55;
   camera.position.lerp(cameraTargetPosition,.045);
   camera.position.x+=Math.sin(t*.52)*.035+jitterX;camera.position.y+=Math.cos(t*.43)*.025+jitterY;
   const look=cameraLookScratch.copy(cameraTargetLook);
   look.x+=Math.sin(t*.37)*.035+jitterX*.18;look.y+=Math.cos(t*.41)*.022+jitterY*.12;
   camera.lookAt(look);
   updateFloatingLabels();animateBattle(time);prepareArenaWorldMatrices();updateEffects(time);renderer.render(scene,camera);
  }
  const frameInterval=1000/60;
  function frame(time){
   raf=0;if(destroyed||!active)return;
   const now=Number(time)||performance.now(),rafDelta=lastRafAt?Math.min(100,Math.max(0,now-lastRafAt)):frameInterval;
   lastRafAt=now;frameAccumulator+=rafDelta;
   if(frameAccumulator>=frameInterval){frameAccumulator%=frameInterval;const frameScale=lastFrameAt?Math.min(3,(now-lastFrameAt)/frameInterval):1;lastFrameAt=now;render(now,frameScale);}
   if(active&&!destroyed)raf=view.requestAnimationFrame(frame);
  }
  const powerSignature=value=>JSON.stringify({attack:value?.attack,defense:value?.defense,overall:value?.overall,metrics:value?.metrics||{}});
  let ownSignature=powerSignature(ownPower),rivalSignature=powerSignature(rivalPower);
  function update(next={}){
   if(next.ownPower)ownPower=next.ownPower;if(next.rivalPower)rivalPower=next.rivalPower;
   if(next.ownName)ownName=String(next.ownName);if(next.rivalName)rivalName=String(next.rivalName);
   const a=powerSignature(ownPower),b=powerSignature(rivalPower);
   if(a!==ownSignature||b!==rivalSignature){ownSignature=a;rivalSignature=b;placeTowers();resize();}
   say(ownLabel,ownName.toUpperCase());say(rivalLabel,rivalName.toUpperCase());paintHealth();
  }
  function play(result,meta={}){
   if(!result||!Array.isArray(result.rounds)||result.rounds.length!==3)return false;
   continuousBattle=null;
   roundQueue=[];liveSequence=null;finishSequence=null;projectiles.forEach(clearProjectile);projectiles=[];beams.forEach(item=>{scene.remove(item.mesh);releaseTree(item.mesh);});beams=[];debris.forEach(item=>{if(item.light){scene.remove(item.light);}else{scene.remove(item.mesh);releaseTree(item.mesh);}});debris=[];
   impacts.forEach(item=>{scene.remove(item.mesh);releaseTree(item.mesh);});impacts=[];
   resetHealth();battle={result,started:performance.now(),completed:false,completedRounds:0,lastFocusRound:-1,lastLaunchedRound:0,onRound:meta.onRound||null,onRoundComplete:meta.onRoundComplete||null,onComplete:meta.onComplete||null};
   finishedResult=null;cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);
   say(status,"АРЕНА АКТИВИРОВАНА · ГОТОВНОСТЬ К БОЮ");say(roundLabel,"БОЕВОЙ ПРОТОКОЛ · 3 РАУНДА");
   if(!active)setActive(true);return true;
  }
  function playRound(round,meta={}){
   if(!round||destroyed||finishSequence)return false;
   if(!liveSequence&&roundQueue.length===0&&battle===null&&projectiles.length===0&&impacts.length===0&&meta.resetHealth)resetHealth();
   roundQueue.push({round,meta});
   if(!active)setActive(true);return true;
  }
  function replaceResult(result){
   if(!battle||battle.completed||!result||!Array.isArray(result.rounds)||result.rounds.length!==3)return false;
   const elapsed=performance.now()-battle.started,index=Math.min(2,Math.floor(elapsed/TIMING.practiceRoundMs)),roundElapsed=elapsed-index*TIMING.practiceRoundMs;
   if(index>1||(index===1&&roundElapsed>=TIMING.practicePrepMs))return false;battle.result=result;finishedResult=null;return true;
  }
  function finish(winnerSide,onComplete){
   if(destroyed||!["player","opponent"].includes(winnerSide))return false;
   continuousBattle=null;battle=null;roundQueue=[];liveSequence=null;
   finishSequence={winnerSide,loserSide:winnerSide==="player"?"opponent":"player",started:performance.now(),launched:false,
    onComplete:typeof onComplete==="function"?onComplete:null};
   cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,.35,-1.7));cameraTargetLook.copy(overviewLook);
   say(status,"ПОСЛЕДНИЙ ПРИКАЗ · ПОДГОТОВКА ФИНАЛЬНОГО ЗАЛПА");
   say(roundLabel,"ФИНАЛЬНЫЙ УДАР · РАЗРУШЕНИЕ БАШНИ");
   if(!active)setActive(true);return true;
  }
  function setActive(value){
   const next=!!value;if(next===active)return;active=next;
   if(!active){lastFrameAt=0;lastRafAt=0;frameAccumulator=0;if(raf){view.cancelAnimationFrame(raf);raf=0;}}
   else if(active&&!destroyed&&!raf){lastFrameAt=0;lastRafAt=0;frameAccumulator=0;resize();raf=view.requestAnimationFrame(frame);}
  }
  function destroy(){
   destroyed=true;active=false;lastFrameAt=0;lastRafAt=0;frameAccumulator=0;finishSequence=null;continuousBattle=null;battle=null;roundQueue=[];liveSequence=null;if(raf)view.cancelAnimationFrame(raf);if(observer)observer.disconnect();else view.removeEventListener("resize",resize);
   projectiles.forEach(clearProjectile);projectiles=[];beams.forEach(clearBeam);beams=[];
   impacts.forEach(item=>{scene.remove(item.mesh);releaseTree(item.mesh);});impacts=[];
   debris.forEach(item=>{if(item.light){scene.remove(item.light);}else{scene.remove(item.mesh);releaseTree(item.mesh);}});debris=[];
   disposeTower(playerTower);disposeTower(opponentTower);
   releaseTree(scene);Object.values(env).forEach(materialValue=>releaseMaterial(materialValue,true));
   sharedGeometrySet.forEach(geometry=>{if(geometry&&!disposedGeometries.has(geometry)){disposedGeometries.add(geometry);geometry.dispose();}});
   sharedTextureSet.forEach(texture=>{if(texture&&!disposedTextures.has(texture)){disposedTextures.add(texture);texture.dispose();}});
   renderer.dispose();calloutLayer.remove();flashLayer.remove();floatingLabels.length=0;
  }
  update(initial);resize();
  if(typeof view.ResizeObserver==="function"){observer=new view.ResizeObserver(resize);observer.observe(root);}
  else view.addEventListener("resize",resize);
  if(initial.active!==false)setActive(true);
  return Object.freeze({update,play,playRound,replaceResult,playContinuous,syncContinuous,useAbility,finish,setActive,destroy,getHealth:()=>Object.freeze({player:health.player,opponent:health.opponent})});
 }
 return Object.freeze({version:17,blueprint,damageAmount,collapsePose,intersectUnitSphereSegment,timing:TIMING,setTheme,getPalette,mount});
});