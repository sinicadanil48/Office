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
 function mount(root,initial={}){
  if(!root)return null;
  const canvas=root.querySelector("canvas");
  const view=root.ownerDocument&&root.ownerDocument.defaultView;
  const THREE=view&&view.THREE;
  if(!canvas||!THREE||!THREE.WebGLRenderer)return null;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});}
  catch(error){console.warn("3D battle arena could not initialize",error);return null;}
  renderer.setPixelRatio(Math.min(Number(view.devicePixelRatio)||1,1.7));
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
  const status=$("[data-arena-status]")||$("#tbLiveArenaStatus");
  const roundLabel=$("[data-arena-round]")||$("#tbLiveArenaRound");
  const ownLabel=$("[data-arena-player]")||$("#tbLiveArenaPlayer");
  const rivalLabel=$("[data-arena-opponent]")||$("#tbLiveArenaOpponent");
  const say=(node,value)=>{if(node)node.textContent=String(value??"");};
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
  let projectiles=[],impacts=[],roundQueue=[],battle=null,finishedResult=null;
  function towerFor(side,power){
   const spec=blueprint(power,side),colors=palette[side],group=new THREE.Group();
   const bodyMaterial=material(colors.deep,colors.main,{emissiveIntensity:.18,metalness:.72,roughness:.28});
   const edgeMaterial=material(colors.main,colors.main,{emissiveIntensity:.7,metalness:.65,roughness:.27});
   const glassMaterial=material(colors.glass,colors.main,{emissiveIntensity:.72,metalness:.4,roughness:.24});
   const darkWindow=material(side==="player"?0x102c3c:0x351e31,0,{metalness:.3,roughness:.55});
   const base=new THREE.Mesh(platformGeometry,env.platform);base.position.y=.12;group.add(base);
   const glow=new THREE.Mesh(ringGeometry,edgeMaterial);glow.rotation.x=Math.PI/2;glow.position.y=.3;group.add(glow);
   const body=new THREE.Mesh(new THREE.BoxGeometry(1.72,spec.height,1.42),bodyMaterial);
   body.position.y=.34+spec.height/2;group.add(body);
   for(const x of [-.89,.89]){
    const fin=new THREE.Mesh(new THREE.BoxGeometry(.075,spec.height+.12,.075),edgeMaterial);
    fin.position.set(x,.34+spec.height/2,0);group.add(fin);
   }
   const rows=spec.floors;
   for(let row=0;row<rows;row++){
    const y=.53+(row+.5)*(spec.height-.35)/rows;
    const strip=new THREE.Mesh(shared.floorStripGeometry,edgeMaterial);strip.position.set(0,y,0);group.add(strip);
    for(let col=0;col<4;col++){
     const win=new THREE.Mesh(shared.windowGeometry,(row+col)%5===0?darkWindow:glassMaterial);
     win.position.set((col-1.5)*.37,y,.724);group.add(win);
    }
    const sideWindow=new THREE.Mesh(new THREE.BoxGeometry(.035,.14,.18),glassMaterial);
    sideWindow.position.set(.868,y,.17);group.add(sideWindow);
    const sideWindow2=sideWindow.clone();sideWindow2.position.x=-.868;group.add(sideWindow2);
   }
   const crown=new THREE.Mesh(new THREE.CylinderGeometry(.18,.98,.62,4),edgeMaterial);
   crown.rotation.y=Math.PI/4;crown.position.y=.34+spec.height+.27;group.add(crown);
   const mast=new THREE.Mesh(new THREE.CylinderGeometry(.025,.045,.7,8),edgeMaterial);
   mast.position.y=.34+spec.height+.88;group.add(mast);
   const beacon=new THREE.Mesh(new THREE.SphereGeometry(.11,12,10),material(colors.bright,colors.main,{emissiveIntensity:2.2,roughness:.18}));
   beacon.position.y=.34+spec.height+1.26;group.add(beacon);
   const shield=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.055,side:THREE.DoubleSide,depthWrite:false}));
   shield.scale.set(1.55,spec.height*.29,1.35);shield.position.y=.34+spec.height*.55;group.add(shield);
   const shieldRing=new THREE.Mesh(new THREE.TorusGeometry(1.25,.025,8,48),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.25}));
   shieldRing.position.y=.34+spec.height*.47;shieldRing.rotation.x=Math.PI/2;shieldRing.scale.set(1.2,.82,1);group.add(shieldRing);
   group.position.x=side==="player"?-5:5;
   group.userData={side,spec,beacon,shield,shieldRing,glow,bodyMaterial,damageUntil:0,shieldUntil:0};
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
  function addProjectile(from,to,color,landed,launchTime){
   const mesh=new THREE.Mesh(new THREE.SphereGeometry(.19,14,12),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2.3,metalness:.1,roughness:.2}));
   mesh.add(new THREE.Mesh(new THREE.SphereGeometry(.32,12,10),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.2,depthWrite:false})));
   scene.add(mesh);
   const trail=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color,transparent:true,opacity:.8}));scene.add(trail);
   projectiles.push({mesh,trail,from,to,color,landed,launchTime,duration:820});
  }
  function strike(round,meta={},launchTime=performance.now()){
   const isLive=meta.live===true||meta.playerLanded!==undefined||meta.opponentLanded!==undefined;
   if(isLive){
    const playerLanded=meta.playerLanded!==false,opponentLanded=meta.opponentLanded!==false;
    addProjectile(playerTower,opponentTower,palette.player.main,playerLanded,launchTime);
    addProjectile(opponentTower,playerTower,palette.opponent.main,opponentLanded,launchTime+55);
    if(!playerLanded)opponentTower.userData.shieldUntil=launchTime+1150;
    if(!opponentLanded)playerTower.userData.shieldUntil=launchTime+1150;
   }else{
    const attacking=round.attackingSide==="player"?playerTower:opponentTower;
    const defending=round.attackingSide==="player"?opponentTower:playerTower;
    const color=round.attackingSide==="player"?palette.player.main:palette.opponent.main;
    const landed=round.winnerSide===round.attackingSide;
    addProjectile(attacking,defending,color,landed,launchTime);
    if(!landed)defending.userData.shieldUntil=launchTime+1150;
   }
   const no=round.round||round.round_number||"";
   say(roundLabel,"РАУНД "+no+" / 3 · "+(meta.label||"ОБМЕН УДАРАМИ"));
   say(status,meta.status||(meta.playerWon===undefined?"АТАКИ ЗАПУЩЕНЫ · СИСТЕМЫ ЗАЩИТЫ АКТИВНЫ":meta.playerWon?"АТАКА ПРОБИЛА ЗАЩИТУ":"ЗАЩИТА УДЕРЖАЛА БАШНЮ"));
  }
  function clearProjectile(item){
   scene.remove(item.mesh,item.trail);
   item.mesh.geometry.dispose();item.mesh.material.dispose();
   item.mesh.children.forEach(child=>{child.geometry?.dispose();child.material?.dispose();});
   item.trail.geometry.dispose();item.trail.material.dispose();
  }
  function updateEffects(time){
   const keep=[];
   projectiles.forEach(item=>{
    const t=clamp((time-item.launchTime)/item.duration,0,1);
    const a=new THREE.Vector3(item.from.position.x,.34+item.from.userData.spec.height*.67,.12);
    const b=new THREE.Vector3(item.to.position.x,.34+item.to.userData.spec.height*.64,.12);
    const point=a.clone().lerp(b,t);point.y+=Math.sin(t*Math.PI)*1.65;
    item.mesh.position.copy(point);item.mesh.scale.setScalar(.85+Math.sin(time*.026)*.12);
    item.trail.geometry.dispose();item.trail.geometry=new THREE.BufferGeometry().setFromPoints([a,a.clone().lerp(point,.36),point]);
    if(t>=1){
     const ring=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,7,32),new THREE.MeshBasicMaterial({color:item.landed?item.color:0xa1edff,transparent:true,opacity:.85}));
     ring.position.copy(b);scene.add(ring);impacts.push({mesh:ring,start:time,duration:590});
     if(item.landed)item.to.userData.damageUntil=time+800;else item.to.userData.shieldUntil=time+850;
     clearProjectile(item);
    }else keep.push(item);
   });
   projectiles=keep;
   impacts=impacts.filter(item=>{
    const t=(time-item.start)/item.duration;
    if(t>=1){scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();return false;}
    item.mesh.scale.setScalar(.6+t*3.5);item.mesh.material.opacity=(1-t)*.85;return true;
   });
  }
  function animateBattle(time){
   if(battle){
    const elapsed=time-battle.started,roundDuration=1750;
    if(elapsed>=roundDuration*3){
     if(!battle.completed){
      battle.completed=true;finishedResult=battle.result;
      const won=battle.result.winner==="attacker";
      say(status,won?"ПОБЕДА · БАШНЯ УДЕРЖАЛА ПРЕИМУЩЕСТВО":"ПОРАЖЕНИЕ · СОПЕРНИК ОКАЗАЛСЯ СИЛЬНЕЕ");
      say(roundLabel,battle.result.attackerWins+" : "+battle.result.defenderWins+" · МАТЧ ЗАВЕРШЁН");
      if(typeof battle.onComplete==="function")battle.onComplete(battle.result);
     }
    }else{
     const index=Math.min(2,Math.floor(elapsed/roundDuration)),round=battle.result.rounds[index];
     if(round&&battle.lastRound!==round.round){
      battle.lastRound=round.round;strike(round,{},time);
      if(typeof battle.onRound==="function")battle.onRound(round);
     }
    }
   }else if(roundQueue.length&&!projectiles.length&&!impacts.length){
    const item=roundQueue.shift();strike(item.round,item.meta,time);
    if(typeof item.meta.onRound==="function")item.meta.onRound(item.round);
    if(typeof item.meta.onComplete==="function")setTimeout(()=>{if(!destroyed)item.meta.onComplete(item.round);},1050);
   }
  }
  function render(time){
   const t=time*.001;
   centerCore.rotation.x=t*.55;centerCore.rotation.y=t*.9;centerRing.rotation.z=-t*.3;
   centerGroup.children.slice(2).forEach((item,index)=>{item.rotation.y+=.0015*(index+1);});
   stars.rotation.y=t*.006;
   [playerTower,opponentTower].forEach((tower,index)=>{
    if(!tower)return;
    const data=tower.userData;const hit=data.damageUntil>time,shielded=data.shieldUntil>time;
    tower.rotation.y=Math.sin(t*.38+index)*.022;
    data.beacon.material.emissiveIntensity=1.7+.7*(.5+.5*Math.sin(t*3+index));
    data.bodyMaterial.emissiveIntensity=hit?1.35:.18;
    data.shield.material.opacity=shielded?.29:.055;
    data.shieldRing.material.opacity=shielded?.92:.25;
   });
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
   say(ownLabel,ownName.toUpperCase());say(rivalLabel,rivalName.toUpperCase());
  }
  function play(result,meta={}){
   if(!result||!Array.isArray(result.rounds))return false;
   roundQueue=[];projectiles.forEach(clearProjectile);projectiles=[];
   battle={result,started:performance.now(),completed:false,lastRound:0,onRound:meta.onRound||null,onComplete:meta.onComplete||null};
   finishedResult=null;say(status,"ДВЕ КОРПОРАЦИИ · БОЙ НАЧИНАЕТСЯ");say(roundLabel,"ПОДГОТОВКА К АТАКЕ · 3 РАУНДА");
   if(!active)setActive(true);return true;
  }
  function playRound(round,meta={}){
   if(!round||destroyed)return false;
   roundQueue.push({round,meta});
   if(!active)setActive(true);return true;
  }
  function setActive(value){
   const next=!!value;if(next===active)return;active=next;
   if(!active&&raf){view.cancelAnimationFrame(raf);raf=0;}
   else if(active&&!destroyed&&!raf){resize();raf=view.requestAnimationFrame(frame);}
  }
  function destroy(){
   destroyed=true;active=false;if(raf)view.cancelAnimationFrame(raf);if(observer)observer.disconnect();else view.removeEventListener("resize",resize);
   projectiles.forEach(clearProjectile);projectiles=[];
   impacts.forEach(item=>{scene.remove(item.mesh);item.mesh.geometry.dispose();item.mesh.material.dispose();});impacts=[];
   disposeTower(playerTower);disposeTower(opponentTower);
   platformGeometry.dispose();ringGeometry.dispose();shared.windowGeometry.dispose();shared.floorStripGeometry.dispose();
   renderer.dispose();
   scene.traverse(object=>{if(object.geometry)object.geometry.dispose();if(object.material){if(Array.isArray(object.material))object.material.forEach(m=>m.dispose());else object.material.dispose();}});
  }
  update(initial);resize();
  if(typeof view.ResizeObserver==="function"){observer=new view.ResizeObserver(resize);observer.observe(root);}
  else view.addEventListener("resize",resize);
  if(initial.active!==false)setActive(true);
  return Object.freeze({update,play,playRound,setActive,destroy});
 }
 return Object.freeze({version:1,blueprint,mount});
});