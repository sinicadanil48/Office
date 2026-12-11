(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeTowerBattleThree=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const palette={
  player:{main:0x42dfd0,deep:0x10384e,glass:0x176779,bright:0xa5fff3},
  opponent:{main:0xff7897,deep:0x48243e,glass:0x783c56,bright:0xffc1cf}
 };
 function blueprint(power={},side="player"){
  const metrics=power&&power.metrics||{};
  const overall=Math.max(1,Number(power.overall)||80);
  const floors=clamp(Math.round(Number(metrics.floors)||overall/31),6,23);
  const upgrades=clamp(Math.round(Number(metrics.upgradeLevels||0)/5),0,12);
  return Object.freeze({side,floors,upgrades,height:3+floors*.235+upgrades*.045+Math.min(1.4,overall/1500),overall,
   attack:Math.max(1,Number(power.attack)||80),defense:Math.max(1,Number(power.defense)||82)});
 }
 const TIMING=Object.freeze({practiceRoundMs:7200,practiceFinishHoldMs:2200,liveRoundMs:5100,projectileMs:1650,collapseMs:2400,liveFinishChargeMs:650});
 function damageAmount(attack,defense,critical=false,sabotage=false){
  const ratio=Math.max(.35,Number(attack)||1)/Math.max(1,Number(defense)||1);
  return clamp(14+ratio*12+(critical?8:0)+(sabotage?5:0),14,38);
 }
 function collapsePose(progress,direction=1){
  const t=clamp(Number(progress)||0,0,1),eased=1-Math.pow(1-t,3),lean=direction<0?-1:1;
  return Object.freeze({tilt:lean*1.16*eased,shift:-lean*.52*eased,drop:.24*eased});
 }
 function mount(root,initial={}){
  if(!root)return null;
  const canvas=root.querySelector("canvas");
  const view=root.ownerDocument&&root.ownerDocument.defaultView;
  const THREE=view&&view.THREE;
  if(!canvas||!THREE||!THREE.WebGLRenderer)return null;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});}
  catch(error){console.warn("3D battle arena could not initialize",error);return null;}
  renderer.setPixelRatio(Math.min(Number(view.devicePixelRatio)||1,Number(view.innerWidth)<700?1.35:1.7));
  renderer.setClearColor(0x061321,0);
  if("outputColorSpace" in renderer&&THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;
  if(THREE.ACESFilmicToneMapping!==undefined)renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x071626);
  scene.fog=new THREE.Fog(0x071626,22,47);
  const camera=new THREE.PerspectiveCamera(42,1,.1,90);
  camera.position.set(0,9.2,22);camera.lookAt(0,4,0);
  const $=selector=>root.querySelector(selector);
  const calloutLayer=root.ownerDocument.createElement("div");calloutLayer.className="tb-hit-callouts";calloutLayer.setAttribute("aria-hidden","true");root.appendChild(calloutLayer);
  const status=$("[data-arena-status]")||$("#tbLiveArenaStatus");
  const roundLabel=$("[data-arena-round]")||$("#tbLiveArenaRound");
  const ownLabel=$("[data-arena-player]")||$("#tbLiveArenaPlayer");
  const rivalLabel=$("[data-arena-opponent]")||$("#tbLiveArenaOpponent");
  const say=(node,value)=>{if(node)node.textContent=String(value??"");};
  const hpNodes={
   player:{bar:$("[data-hp-player-bar]"),value:$("[data-hp-player-value]"),side:$("[data-hp-player]")},
   opponent:{bar:$("[data-hp-opponent-bar]"),value:$("[data-hp-opponent-value]"),side:$("[data-hp-opponent]")}
  };
  let health={player:100,opponent:100};
  const material=(color,emissive=0,extra={})=>new THREE.MeshStandardMaterial(Object.assign({
   color,emissive,emissiveIntensity:emissive?0.42:0.05,metalness:.62,roughness:.32
  },extra));
  const shared={
   windowGeometry:new THREE.BoxGeometry(.22,.15,.035),
   floorStripGeometry:new THREE.BoxGeometry(1.78,.035,1.43),
   floorGeometry:new THREE.PlaneGeometry(60,60)
  };
  const env={
   floor:material(0x0b1c2a,0x071522,{metalness:.82,roughness:.48}),
   platform:material(0x1b3445,0x0b2a3a),
   skyline:material(0x10283b,0x061625,{metalness:.25,roughness:.78}),
   skylineGlass:material(0x28556a,0x0a3345,{emissiveIntensity:.75}),
   center:material(0x8ffff0,0x1faaa4,{emissiveIntensity:2,metalness:.18,roughness:.2})
  };
  const ambient=new THREE.HemisphereLight(0x9bc7df,0x101827,1.2);scene.add(ambient);
  const keyLight=new THREE.DirectionalLight(0xe4f7ff,2.1);keyLight.position.set(-5,12,10);scene.add(keyLight);
  const warmLight=new THREE.PointLight(0xf1b878,38,30,2);warmLight.position.set(0,8,-2);scene.add(warmLight);
  const blueLight=new THREE.PointLight(0x45e4d2,34,19,2);blueLight.position.set(-5,6,3);scene.add(blueLight);
  const redLight=new THREE.PointLight(0xff7897,34,19,2);redLight.position.set(5,6,3);scene.add(redLight);
  const ground=new THREE.Mesh(shared.floorGeometry,env.floor);ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-2);scene.add(ground);
  const grid=new THREE.GridHelper(46,46,0x245365,0x163446);grid.position.set(0,-.045,-1.5);
  if(Array.isArray(grid.material))grid.material.forEach(m=>{m.transparent=true;m.opacity=.27;});
  else{grid.material.transparent=true;grid.material.opacity=.27;}
  scene.add(grid);
  const skyline=new THREE.Group();scene.add(skyline);
  for(let i=0;i<27;i++){
   const sign=i%2===0?-1:1,depth=-7-(i%5)*1.8,x=sign*(8.4+Math.floor(i/2)*1.02);
   const h=1.8+((i*17)%11)*.38,w=.62+((i*7)%4)*.17;
   const block=new THREE.Mesh(new THREE.BoxGeometry(w,h,.72),env.skyline);block.position.set(x,h/2-.05,depth);skyline.add(block);
   for(let row=0;row<Math.max(2,Math.floor(h/.55));row++)for(let col=0;col<2;col++){
    const win=new THREE.Mesh(new THREE.BoxGeometry(.11,.17,.025),i%3===0?env.skylineGlass:material(0x24475b,0x163a4b,{emissiveIntensity:.6}));
    win.position.set(x+(col-.5)*w*.42,.23+row*.43,depth+.37);skyline.add(win);
   }
  }
  const platformGeometry=new THREE.CylinderGeometry(2.15,2.32,.32,8);
  const ringGeometry=new THREE.TorusGeometry(2.03,.035,8,64);
  let ownPower=initial.ownPower||{attack:80,defense:82,overall:81};
  let rivalPower=initial.rivalPower||{attack:80,defense:82,overall:81};
  let ownName=String(initial.ownName||"ВАША БАШНЯ"),rivalName=String(initial.rivalName||"СОПЕРНИК");
  let playerTower=null,opponentTower=null,centerCore=null,centerRing=null;
  let width=320,height=260,active=false,destroyed=false,raf=0,observer=null;
  let projectiles=[],impacts=[],debris=[],roundQueue=[],liveSequence=null,battle=null,finishSequence=null,finishedResult=null;
  let cameraTargetPosition=camera.position.clone();
  let cameraTargetLook=new THREE.Vector3(0,4,0);
  let cameraShakeUntil=0,cameraShakeStrength=0;
  function towerFor(side,power){
   const spec=blueprint(power,side),colors=palette[side],group=new THREE.Group();
   const bodyMaterial=material(colors.deep,colors.main,{emissiveIntensity:.18,metalness:.72,roughness:.28});
   const edgeMaterial=material(colors.main,colors.main,{emissiveIntensity:.7,metalness:.65,roughness:.27});
   const glassMaterial=material(colors.glass,colors.main,{emissiveIntensity:.72,metalness:.4,roughness:.24});
   const darkWindow=material(side==="player"?0x102c3c:0x351e31,0,{metalness:.3,roughness:.55});
   const base=new THREE.Mesh(platformGeometry,env.platform);base.position.y=.12;group.add(base);
   const glow=new THREE.Mesh(ringGeometry,edgeMaterial);glow.rotation.x=Math.PI/2;glow.position.y=.3;group.add(glow);
   const structure=new THREE.Group();group.add(structure);
   const body=new THREE.Mesh(new THREE.BoxGeometry(1.72,spec.height,1.42),bodyMaterial);
   body.position.y=.34+spec.height/2;structure.add(body);
   for(const x of [-.89,.89]){
    const fin=new THREE.Mesh(new THREE.BoxGeometry(.075,spec.height+.12,.075),edgeMaterial);
    fin.position.set(x,.34+spec.height/2,0);structure.add(fin);
   }
   const rows=spec.floors;
   for(let row=0;row<rows;row++){
    const y=.53+(row+.5)*(spec.height-.35)/rows;
    const strip=new THREE.Mesh(shared.floorStripGeometry,edgeMaterial);strip.position.set(0,y,0);structure.add(strip);
    for(let col=0;col<4;col++){
     const win=new THREE.Mesh(shared.windowGeometry,(row+col)%5===0?darkWindow:glassMaterial);
     win.position.set((col-1.5)*.37,y,.724);structure.add(win);
    }
    const sideWindow=new THREE.Mesh(new THREE.BoxGeometry(.035,.14,.18),glassMaterial);
    sideWindow.position.set(.868,y,.17);structure.add(sideWindow);
    const sideWindow2=sideWindow.clone();sideWindow2.position.x=-.868;structure.add(sideWindow2);
   }
   const crown=new THREE.Mesh(new THREE.CylinderGeometry(.18,.98,.62,4),edgeMaterial);
   crown.rotation.y=Math.PI/4;crown.position.y=.34+spec.height+.27;structure.add(crown);
   const mast=new THREE.Mesh(new THREE.CylinderGeometry(.025,.045,.7,8),edgeMaterial);
   mast.position.y=.34+spec.height+.88;structure.add(mast);
   const beacon=new THREE.Mesh(new THREE.SphereGeometry(.11,12,10),material(colors.bright,colors.main,{emissiveIntensity:2.2,roughness:.18}));
   beacon.position.y=.34+spec.height+1.26;structure.add(beacon);
   const shield=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.055,side:THREE.DoubleSide,depthWrite:false}));
   shield.scale.set(1.55,spec.height*.29,1.35);shield.position.y=.34+spec.height*.55;structure.add(shield);
   const shieldRing=new THREE.Mesh(new THREE.TorusGeometry(1.25,.025,8,48),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.25}));
   shieldRing.position.y=.34+spec.height*.47;shieldRing.rotation.x=Math.PI/2;shieldRing.scale.set(1.2,.82,1);structure.add(shieldRing);
   group.position.x=side==="player"?-5:5;
   group.userData={side,spec,structure,beacon,shield,shieldRing,glow,bodyMaterial,damageUntil:0,shieldUntil:0,chargeUntil:0,impactCount:0,baseX:side==="player"?-5:5,damageMarks:[],collapse:null};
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
  scene.add(centerGroup);
  const starPositions=[];
  for(let i=0;i<210;i++)starPositions.push((Math.random()-.5)*34,2+Math.random()*13,-13-Math.random()*12);
  const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
  const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0x9bcbd8,size:.045,transparent:true,opacity:.65}));scene.add(stars);
  function disposeTower(group){
   if(!group)return;scene.remove(group);
   group.traverse(object=>{
    if(object.geometry&&object.geometry!==shared.windowGeometry&&object.geometry!==shared.floorStripGeometry&&object.geometry!==platformGeometry&&object.geometry!==ringGeometry)object.geometry.dispose();
    if(object.material&&!Object.values(env).includes(object.material)){if(Array.isArray(object.material))object.material.forEach(m=>m.dispose());else object.material.dispose();}
   });
  }
  function placeTowers(){
   disposeTower(playerTower);disposeTower(opponentTower);
   playerTower=towerFor("player",ownPower);opponentTower=towerFor("opponent",rivalPower);
   scene.add(playerTower,opponentTower);
   const y=Math.min(playerTower.userData.spec.height,opponentTower.userData.spec.height)*.48+1.1;
   centerGroup.position.set(0,y,-.45);
  }
  placeTowers();
  function resize(){
   const rect=root.getBoundingClientRect();width=Math.max(260,Math.round(rect.width||320));height=Math.max(210,Math.round(rect.height||260));
   renderer.setSize(width,height,false);camera.aspect=width/height;
   camera.position.z=width<390?24:22;camera.position.y=width<390?9.8:9.2;camera.updateProjectionMatrix();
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
   calloutLayer.appendChild(node);
   node.addEventListener("animationend",()=>node.remove(),{once:true});
  }
  function showAbilityCallout(side,ability){
   if(!calloutLayer||!ability)return;
   const names={overdrive:"ПЕРЕГРУЗКА · +22% АТАКИ",fortify:"АБСОЛЮТНЫЙ ЩИТ · +24% ЗАЩИТЫ",emp:"ЭМИ-ИМПУЛЬС · АТАКА ПОДАВЛЕНА"};
   const node=root.ownerDocument.createElement("div");
   node.className="tb-hit-callout ability "+(side==="player"?"against-player":"against-opponent");
   node.textContent=names[ability]||"СПОСОБНОСТЬ АКТИВИРОВАНА";
   calloutLayer.appendChild(node);node.addEventListener("animationend",()=>node.remove(),{once:true});
  }
  function activateAbilityVisual(side,ability,time){
   if(!ability)return;
   const actor=side==="player"?playerTower:opponentTower,target=side==="player"?opponentTower:playerTower;
   if(!actor)return;
   showAbilityCallout(side,ability);
   const point=new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.72,.78);
   if(ability==="overdrive"){
    actor.userData.chargeUntil=time+1900;createImpactBurst(point,palette[side].bright,true);
   }else if(ability==="fortify"){
    actor.userData.shieldUntil=time+2250;
    createImpactBurst(new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.52,.78),palette[side].bright,true);
   }else if(ability==="emp"&&target){
    target.userData.damageUntil=time+1450;target.userData.shieldUntil=time+800;
    createImpactBurst(new THREE.Vector3(0,3.8,.4),0x8beaff,true);
   }
  }
  function resetHealth(){
   health.player=100;health.opponent=100;finishSequence=null;
   [playerTower,opponentTower].forEach(tower=>{
    if(!tower)return;const data=tower.userData;
    data.damageMarks.forEach(mark=>{mark.parent?.remove(mark);mark.geometry.dispose();mark.material.dispose();});
    data.damageMarks=[];data.collapse=null;data.damageUntil=0;data.shieldUntil=0;data.chargeUntil=0;data.impactCount=0;
    tower.rotation.set(0,0,0);tower.position.set(data.baseX,0,0);tower.scale.set(1,1,1);data.structure.rotation.set(0,0,0);data.structure.position.set(0,0,0);
   });
   paintHealth();
  }
  function setCameraFocus(side,intensity=1){
   const tower=side==="player"?playerTower:opponentTower;
   const x=tower? tower.position.x:0;
   const h=tower?.userData.spec.height||6;
   cameraTargetPosition.set(x*.42,9.0,18.3-(intensity*.8));
   cameraTargetLook.set(x*.23,h*.48,0);
  }
  function addDamageMark(tower){
   if(!tower)return;
   const data=tower.userData;
   if(data.damageMarks.length>=8)return;
   const markMaterial=new THREE.MeshBasicMaterial({color:0x10151b,transparent:true,opacity:.66,depthWrite:false,side:THREE.DoubleSide});
   const mark=new THREE.Mesh(new THREE.PlaneGeometry(.18+Math.random()*.23,.2+Math.random()*.34),markMaterial);
   mark.position.set((Math.random()-.5)*1.22,.55+Math.random()*(data.spec.height-.9),.728);
   mark.rotation.z=(Math.random()-.5)*.42;
   data.structure.add(mark);data.damageMarks.push(mark);
  }
  function createImpactBurst(position,color,heavy=true){
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.045,8,36),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,depthWrite:false}));
   ring.position.copy(position);ring.rotation.x=Math.PI/2;scene.add(ring);
   impacts.push({mesh:ring,start:performance.now(),duration:850,baseScale:1});
   const count=heavy?26:15;
   for(let i=0;i<count;i++){
    const sparkColor=i%4===0?0xffe6bd:color;
    const geometry=i%3===0?new THREE.BoxGeometry(.09,.09,.09):new THREE.SphereGeometry(.055,7,6);
    const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:sparkColor,transparent:true,opacity:.98}));
    mesh.position.copy(position);
    scene.add(mesh);
    const angle=Math.random()*Math.PI*2,speed=.8+Math.random()*(heavy?3.8:2.5);
    debris.push({mesh,start:performance.now(),duration:650+Math.random()*700,
     velocity:new THREE.Vector3(Math.cos(angle)*speed,1.0+Math.random()*(heavy?4.5:2.8),Math.sin(angle)*speed*.55),
     gravity:heavy?5.8:4.2,spin:(Math.random()-.5)*8});
   }
   for(let i=0;i<(heavy?7:4);i++){
    const smokeMaterial=new THREE.MeshBasicMaterial({color:0x647783,transparent:true,opacity:.2,depthWrite:false});
    const smoke=new THREE.Mesh(new THREE.SphereGeometry(.15+Math.random()*.14,8,7),smokeMaterial);
    smoke.position.copy(position);smoke.position.x+=(Math.random()-.5)*.55;scene.add(smoke);
    debris.push({mesh:smoke,start:performance.now(),duration:1100+Math.random()*800,
     velocity:new THREE.Vector3((Math.random()-.5)*.6,.65+Math.random()*.7,(Math.random()-.5)*.3),gravity:-.12,spin:0,smoke:true});
   }
   cameraShakeUntil=performance.now()+540;cameraShakeStrength=heavy?.24:.15;
   const flash=new THREE.PointLight(color,heavy?95:58,heavy?13:9,2);
   flash.position.copy(position);scene.add(flash);
   debris.push({light:flash,start:performance.now(),duration:380});
  }
  function beginCollapse(tower){
   if(!tower||tower.userData.collapse)return;
   const data=tower.userData,now=performance.now(),direction=data.side==="player"?-1:1;
   data.collapse={startedAt:now,direction};
   createImpactBurst(new THREE.Vector3(tower.position.x,.52,.78),palette[data.side].main,true);
   for(let i=0;i<16;i++){
    const width=.12+Math.random()*.2,height=.1+Math.random()*.2,depth=.1+Math.random()*.12;
    const shard=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),new THREE.MeshStandardMaterial({
     color:i%3===0?palette[data.side].bright:palette[data.side].deep,emissive:palette[data.side].main,emissiveIntensity:.22,
     metalness:.45,roughness:.48,transparent:true,opacity:.96
    }));
    shard.position.set(tower.position.x+(Math.random()-.5)*1.1,.55+Math.random()*data.spec.height,.78+(Math.random()-.5)*.35);
    scene.add(shard);
    debris.push({mesh:shard,start:now,duration:1450+Math.random()*900,
     velocity:new THREE.Vector3(direction*(1.2+Math.random()*2.8),.9+Math.random()*2.5,(Math.random()-.5)*1.25),
     gravity:7.2,spin:(Math.random()-.5)*10});
   }
   for(let i=0;i<8;i++){
    const smokeMaterial=new THREE.MeshBasicMaterial({color:0x758895,transparent:true,opacity:.24,depthWrite:false});
    const smoke=new THREE.Mesh(new THREE.SphereGeometry(.22+Math.random()*.2,8,7),smokeMaterial);
    smoke.position.set(tower.position.x+(Math.random()-.5)*1.2,.22+Math.random()*.2,.75+(Math.random()-.5)*.5);scene.add(smoke);
    debris.push({mesh:smoke,start:now,duration:1500+Math.random()*800,
     velocity:new THREE.Vector3((Math.random()-.5)*.7,.45+Math.random()*.55,(Math.random()-.5)*.3),gravity:-.12,spin:0,smoke:true});
   }
  }
  function applyDamage(targetSide,amount,critical=false,sabotage=false){
   const target=targetSide==="player"?playerTower:opponentTower;
   const before=health[targetSide],next=clamp(before-Math.max(0,amount),0,100);
   health[targetSide]=next;paintHealth();
   if(next<before)showCombatCallout(targetSide,before-next,critical,sabotage,false);
   if(target){
    const data=target.userData;data.damageUntil=performance.now()+1050;data.impactCount++;
    addDamageMark(target);
    const impact=new THREE.Vector3(target.position.x,.34+data.spec.height*(.46+Math.random()*.24),.78);
    createImpactBurst(impact,critical?0xffe0a0:palette[targetSide].bright,critical||amount>=25);
    if(next<=0&&before>0)beginCollapse(target);
   }
   say(status,(critical?"КРИТИЧЕСКИЙ УДАР · ":"")+
    (sabotage?"СИСТЕМА ЗАЩИТЫ НАРУШЕНА · ":"")+
    (targetSide==="player"?"ВАША БАШНЯ ПОЛУЧИЛА УРОН":"БАШНЯ СОПЕРНИКА ПОЛУЧИЛА УРОН")+
    " · −"+Math.round(before-next)+"% HP");
  }
  function addProjectile(from,to,color,landed,launchTime,damage=0,critical=false,sabotage=false){
   const mesh=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:3.1,metalness:.1,roughness:.18}));
   const halo=new THREE.Mesh(new THREE.SphereGeometry(.39,12,10),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.22,depthWrite:false}));
   mesh.add(halo);scene.add(mesh);
   const trailPositions=new Float32Array(12),trailGeometry=new THREE.BufferGeometry();
   trailGeometry.setAttribute("position",new THREE.BufferAttribute(trailPositions,3));trailGeometry.setDrawRange(0,4);
   const trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color,transparent:true,opacity:.9}));
   trail.frustumCulled=false;scene.add(trail);
   projectiles.push({mesh,trail,trailPositions,from,to,color,landed,launchTime,duration:TIMING.projectileMs,damage,critical,sabotage});
  }
  function strike(round,meta={},launchTime=performance.now()){
   const isLive=meta.live===true||meta.playerLanded!==undefined||meta.opponentLanded!==undefined;
   if(isLive){
    activateAbilityVisual("player",meta.playerAbility,launchTime);
    activateAbilityVisual("opponent",meta.opponentAbility,launchTime+90);
    const playerLanded=meta.playerLanded===true,opponentLanded=meta.opponentLanded===true;
    const ownDamage=Number(meta.playerDamage)||damageAmount(meta.playerAttack,meta.opponentDefense,meta.playerCritical,meta.playerSabotage);
    const rivalDamage=Number(meta.opponentDamage)||damageAmount(meta.opponentAttack,meta.playerDefense,meta.opponentCritical,meta.opponentSabotage);
    addProjectile(playerTower,opponentTower,palette.player.main,playerLanded,launchTime,ownDamage,!!meta.playerCritical,!!meta.playerSabotage);
    addProjectile(opponentTower,playerTower,palette.opponent.main,opponentLanded,launchTime+90,rivalDamage,!!meta.opponentCritical,!!meta.opponentSabotage);
    if(!playerLanded)opponentTower.userData.shieldUntil=launchTime+2100;
    if(!opponentLanded)playerTower.userData.shieldUntil=launchTime+2100;
   }else{
    activateAbilityVisual("player",round.playerAbility,launchTime);
    activateAbilityVisual("opponent",round.opponentAbility,launchTime+90);
    const attacking=round.attackingSide==="player"?playerTower:opponentTower;
    const defending=round.attackingSide==="player"?opponentTower:playerTower;
    const color=round.attackingSide==="player"?palette.player.main:palette.opponent.main;
    const landed=round.winnerSide===round.attackingSide;
    const damage=damageAmount(round.attackerScore,round.defenderScore,round.critical,round.attackerTactic==="disruption");
    addProjectile(attacking,defending,color,landed,launchTime,damage,!!round.critical,round.attackerTactic==="disruption");
    if(!landed)defending.userData.shieldUntil=launchTime+2100;
   }
   const no=round.round||round.round_number||"";
   say(roundLabel,"РАУНД "+no+" / 3 · "+(meta.label||"АТАКА ЗАРЯЖЕНА"));
   say(status,meta.status||(isLive?"ОБМЕН УДАРАМИ · ПРОВЕРКА ЗАЩИТЫ":"СИСТЕМЫ НАВЕДЕНИЯ · ОГОНЬ"));
  }
  function clearProjectile(item){
   scene.remove(item.mesh,item.trail);
   item.mesh.geometry.dispose();item.mesh.material.dispose();
   item.mesh.children.forEach(child=>{child.geometry?.dispose();child.material?.dispose();});
   item.trail.geometry.dispose();item.trail.material.dispose();
  }
  let lastEffectsTime=0;
  function updateEffects(time){
   const dt=lastEffectsTime?clamp((time-lastEffectsTime)/1000,0,.05):1/60;lastEffectsTime=time;
   const keep=[];
   projectiles.forEach(item=>{
    const t=clamp((time-item.launchTime)/item.duration,0,1);
    const a=new THREE.Vector3(item.from.position.x,.34+item.from.userData.spec.height*.67,.12);
    const b=new THREE.Vector3(item.to.position.x,.34+item.to.userData.spec.height*.64,.12);
    const point=a.clone().lerp(b,t);point.y+=Math.sin(t*Math.PI)*2.5;
    item.mesh.position.copy(point);item.mesh.scale.setScalar(.9+Math.sin(time*.035)*.17);
    const trailA=a.clone().lerp(point,.3),trailB=a.clone().lerp(point,.68),positions=item.trailPositions;
    positions[0]=a.x;positions[1]=a.y;positions[2]=a.z;
    positions[3]=trailA.x;positions[4]=trailA.y;positions[5]=trailA.z;
    positions[6]=trailB.x;positions[7]=trailB.y;positions[8]=trailB.z;
    positions[9]=point.x;positions[10]=point.y;positions[11]=point.z;
    item.trail.geometry.attributes.position.needsUpdate=true;
    if(t>=1){
     if(item.landed)applyDamage(item.to.userData.side,item.damage,item.critical,item.sabotage);
     else{
      item.to.userData.shieldUntil=time+1450;
      showCombatCallout(item.to.userData.side,0,false,false,true);
      createImpactBurst(b,0x9fefff,false);
     }
     clearProjectile(item);
    }else keep.push(item);
   });
   projectiles=keep;
   impacts=impacts.filter(item=>{
    const t=(time-item.start)/item.duration;
    if(t>=1){scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();return false;}
    item.mesh.scale.set(.55+t*4,.55+t*4,.55+t*4);
    item.mesh.material.opacity=(1-t)*.95;return true;
   });
   debris=debris.filter(item=>{
    const t=(time-item.start)/item.duration;
    if(t>=1){
     if(item.light){scene.remove(item.light);}
     else{scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();}
     return false;
    }
    if(item.light){item.light.intensity=(1-t)*80;return true;}
    const seconds=Math.max(0,(time-item.start)/1000);
    item.mesh.position.x+=item.velocity.x*dt;
    item.mesh.position.y+=item.velocity.y*dt;
    item.mesh.position.z+=item.velocity.z*dt;
    item.velocity.y-=item.gravity*dt;
    if(!item.smoke&&item.mesh.position.y<.08){item.mesh.position.y=.08;item.velocity.y=Math.abs(item.velocity.y)*.24;item.velocity.x*=.76;item.velocity.z*=.76;item.spin*=.72;}
    item.mesh.rotation.x+=item.spin*dt;item.mesh.rotation.z+=item.spin*.7*dt;
    if(item.smoke){item.mesh.scale.multiplyScalar(Math.pow(1.012,dt*60));item.mesh.material.opacity=.24*(1-t);}
    else item.mesh.material.opacity=1-t;
    return true;
   });
  }
  function updateCharge(side,time){
   const tower=side==="player"?playerTower:opponentTower;
   if(!tower)return;
   tower.userData.chargeUntil=time+180;
  }
  function animatePractice(time){
   const roundDuration=TIMING.practiceRoundMs,elapsed=Math.max(0,time-battle.started);
   if(elapsed>=roundDuration*3+TIMING.practiceFinishHoldMs){
    if(!battle.finalHit){
     battle.finalHit=true;battle.finalHitAt=time;
     const loser=battle.result.winner==="attacker"?"opponent":"player";
     cameraTargetPosition.set(0,8.3,17.2);cameraTargetLook.set(0,3.8,0);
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
   if(roundElapsed<1850){
    if(index!==battle.lastFocusRound){
     battle.lastFocusRound=index;
     setCameraFocus(round.attackingSide,1);
     if(attacker)attacker.userData.chargeUntil=time+1850;
     if(typeof battle.onRound==="function")battle.onRound(round);
    }
    if(attacker)attacker.userData.chargeUntil=time+150;
    if(target&&roundElapsed>900)target.userData.shieldUntil=Math.max(target.userData.shieldUntil,time+140);
    say(status,roundElapsed<850?"ЭНЕРГИЯ НАКАПЛИВАЕТСЯ · СИСТЕМА НАВЕДЕНИЯ":"ЗАЩИТА ПРОТИВНИКА · ПРИГОТОВИТЬСЯ К УДАРУ");
   }
   if(roundElapsed>=1850&&battle.lastLaunchedRound!==round.round){
    battle.lastLaunchedRound=round.round;
    strike(round,{label:round.critical?"КРИТИЧЕСКАЯ АТАКА":round.attackerTactic==="breach"?"БРОНЕБОЙНЫЙ ПРОРЫВ":"АТАКА · РАУНД "+round.round},time);
   }
   if(roundElapsed>4600){cameraTargetPosition.set(0,9.2,22);cameraTargetLook.set(0,4,0);}
  }
  function animateLiveQueue(time){
   if(!liveSequence&&roundQueue.length){
    const item=roundQueue.shift();
    liveSequence={item,started:time,launched:false,completed:false};
    const round=item.round,meta=item.meta||{};
    cameraTargetPosition.set(0,8.8,19);cameraTargetLook.set(0,4.1,0);
    [playerTower,opponentTower].forEach(tower=>{if(tower)tower.userData.chargeUntil=time+1450;});
    say(roundLabel,"РАУНД "+(round.round||round.round_number||"—")+" / 3 · ПОДГОТОВКА АТАКИ");
    say(status,"ЭНЕРГИЯ НАКАПЛИВАЕТСЯ · ЩИТЫ АКТИВНЫ");
    if(typeof meta.onRound==="function")meta.onRound(round);
   }
   if(!liveSequence)return;
   const item=liveSequence.item,meta=item.meta||{},round=item.round;
   const elapsed=time-liveSequence.started;
   if(elapsed<1200){
    [playerTower,opponentTower].forEach(tower=>{if(tower)tower.userData.chargeUntil=time+130;});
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
    cameraTargetPosition.set(0,9.2,22);cameraTargetLook.set(0,4,0);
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
    sequence.launched=true;cameraTargetPosition.set(0,8.3,18.2);cameraTargetLook.set(0,3.9,0);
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
   if(battle)animatePractice(time);
   else animateLiveQueue(time);
   if(finishSequence)animateFinishSequence(time);
  }
  function render(time){
   const t=time*.001;
   centerCore.rotation.x=t*.55;centerCore.rotation.y=t*.9;centerRing.rotation.z=-t*.3;
   centerGroup.children.slice(2).forEach((item,index)=>{item.rotation.y+=.0015*(index+1);});
   stars.rotation.y=t*.006;
   [playerTower,opponentTower].forEach((tower,index)=>{
    if(!tower)return;
    const data=tower.userData,hit=data.damageUntil>time,shielded=data.shieldUntil>time,charging=data.chargeUntil>time;
    data.beacon.material.emissiveIntensity=charging?3.3:1.55+.8*(.5+.5*Math.sin(t*3+index));
    data.bodyMaterial.emissiveIntensity=hit?1.7:charging?.9:.12;
    data.shield.material.opacity=shielded&&!data.collapse ? .36 : .045;
    data.shieldRing.material.opacity=shielded&&!data.collapse ? .98 : .18;
    if(data.collapse){
     const pose=collapsePose((time-data.collapse.startedAt)/TIMING.collapseMs,data.collapse.direction);
     tower.rotation.set(0,0,0);tower.position.set(data.baseX,0,0);
     data.structure.rotation.set(.025*Math.sin(t*1.4),0,pose.tilt);
     data.structure.position.set(pose.shift,-pose.drop,0);
    }else{
     tower.rotation.set(0,0,0);data.structure.rotation.set(0,Math.sin(t*.38+index)*.022,0);
     data.structure.position.set(0,0,0);
     const shake=hit?Math.sin(time*.08+index)*.055:0;tower.position.set(data.baseX+shake,0,0);
    }
   });
   const shakeTime=Math.max(0,cameraShakeUntil-time);
   const shake=shakeTime>0?cameraShakeStrength*(shakeTime/540):0;
   const jitterX=Math.sin(time*.09)*shake,jitterY=Math.cos(time*.12)*shake*.55;
   camera.position.lerp(cameraTargetPosition,.045);
   camera.position.x+=jitterX;camera.position.y+=jitterY;
   const look=new THREE.Vector3().copy(cameraTargetLook);
   look.x+=jitterX*.18;look.y+=jitterY*.12;
   camera.lookAt(look);
   animateBattle(time);updateEffects(time);renderer.render(scene,camera);
  }
  function frame(time){
   raf=0;if(destroyed||!active)return;
   render(time||performance.now());
   if(active&&!destroyed)raf=view.requestAnimationFrame(frame);
  }
  const powerSignature=value=>JSON.stringify({attack:value?.attack,defense:value?.defense,overall:value?.overall,metrics:value?.metrics||{}});
  let ownSignature=powerSignature(ownPower),rivalSignature=powerSignature(rivalPower);
  function update(next={}){
   if(next.ownPower)ownPower=next.ownPower;if(next.rivalPower)rivalPower=next.rivalPower;
   if(next.ownName)ownName=String(next.ownName);if(next.rivalName)rivalName=String(next.rivalName);
   const a=powerSignature(ownPower),b=powerSignature(rivalPower);
   if(a!==ownSignature||b!==rivalSignature){ownSignature=a;rivalSignature=b;placeTowers();}
   say(ownLabel,ownName.toUpperCase());say(rivalLabel,rivalName.toUpperCase());paintHealth();
  }
  function play(result,meta={}){
   if(!result||!Array.isArray(result.rounds)||result.rounds.length!==3)return false;
   roundQueue=[];liveSequence=null;finishSequence=null;projectiles.forEach(clearProjectile);projectiles=[];debris.forEach(item=>{if(item.light){scene.remove(item.light);}else{scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();}});debris=[];
   impacts.forEach(item=>{scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();});impacts=[];
   resetHealth();battle={result,started:performance.now(),completed:false,lastFocusRound:-1,lastLaunchedRound:0,onRound:meta.onRound||null,onComplete:meta.onComplete||null};
   finishedResult=null;cameraTargetPosition.set(0,9.2,22);cameraTargetLook.set(0,4,0);
   say(status,"АРЕНА АКТИВИРОВАНА · ГОТОВНОСТЬ К БОЮ");say(roundLabel,"БОЕВОЙ ПРОТОКОЛ · 3 РАУНДА");
   if(!active)setActive(true);return true;
  }
  function playRound(round,meta={}){
   if(!round||destroyed||finishSequence)return false;
   if(!liveSequence&&roundQueue.length===0&&battle===null&&projectiles.length===0&&impacts.length===0&&meta.resetHealth)resetHealth();
   roundQueue.push({round,meta});
   if(!active)setActive(true);return true;
  }
  function finish(winnerSide,onComplete){
   if(destroyed||!["player","opponent"].includes(winnerSide))return false;
   battle=null;roundQueue=[];liveSequence=null;
   finishSequence={winnerSide,loserSide:winnerSide==="player"?"opponent":"player",started:performance.now(),launched:false,
    onComplete:typeof onComplete==="function"?onComplete:null};
   cameraTargetPosition.set(0,8.3,18.2);cameraTargetLook.set(0,3.9,0);
   say(status,"ПОСЛЕДНИЙ ПРИКАЗ · ПОДГОТОВКА ФИНАЛЬНОГО ЗАЛПА");
   say(roundLabel,"ФИНАЛЬНЫЙ УДАР · РАЗРУШЕНИЕ БАШНИ");
   if(!active)setActive(true);return true;
  }
  function setActive(value){
   const next=!!value;if(next===active)return;active=next;
   if(!active&&raf){view.cancelAnimationFrame(raf);raf=0;}
   else if(active&&!destroyed&&!raf){resize();raf=view.requestAnimationFrame(frame);}
  }
  function destroy(){
   destroyed=true;active=false;finishSequence=null;battle=null;roundQueue=[];liveSequence=null;if(raf)view.cancelAnimationFrame(raf);if(observer)observer.disconnect();else view.removeEventListener("resize",resize);
   projectiles.forEach(clearProjectile);projectiles=[];
   impacts.forEach(item=>{scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();});impacts=[];
   debris.forEach(item=>{if(item.light){scene.remove(item.light);}else{scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();}});debris=[];
   disposeTower(playerTower);disposeTower(opponentTower);
   platformGeometry.dispose();ringGeometry.dispose();shared.windowGeometry.dispose();shared.floorStripGeometry.dispose();
   renderer.dispose();calloutLayer.remove();
   scene.traverse(object=>{if(object.geometry)object.geometry.dispose();if(object.material){if(Array.isArray(object.material))object.material.forEach(m=>m.dispose());else object.material.dispose();}});
  }
  update(initial);resize();
  if(typeof view.ResizeObserver==="function"){observer=new view.ResizeObserver(resize);observer.observe(root);}
  else view.addEventListener("resize",resize);
  if(initial.active!==false)setActive(true);
  return Object.freeze({update,play,playRound,finish,setActive,destroy,getHealth:()=>Object.freeze({player:health.player,opponent:health.opponent})});
 }
 return Object.freeze({version:4,blueprint,damageAmount,collapsePose,timing:TIMING,mount});
});