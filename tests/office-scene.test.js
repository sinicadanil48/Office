const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
function load(name, api) {
  return vm.runInNewContext(fs.readFileSync("office-scene-" + name + ".js","utf8") + "\n" + api);
}
const light = load("light","OfficeLight");
for (let floor=0; floor<=5; floor++) {
  assert.ok(light.atmosphere(floor,false).keyI > light.atmosphere(floor,true).keyI);
}
// The garage's complete 10x10 slab must stay in front of the fog,
// including isometric camera distance, floor corners, and pan allowance.
for(const evening of [false,true]){
  const garage=light.atmosphere(0,evening);
  const maxGarageDepth=Math.sqrt(3)*15*1.75+Math.sqrt(2)*5+8;
  assert.ok(garage.near>maxGarageDepth);
  assert.ok(garage.far>garage.near);
  assert.equal(garage.keyI,evening?1.10:1.40);
  for(let floor=1;floor<=5;floor++){
    const upper=light.atmosphere(floor,evening);
    assert.equal(upper.near,40);assert.equal(upper.far,85);
    assert.equal(upper.keyI,(evening?1.12:1.58)+floor*.035);
  }
}
assert.match(fs.readFileSync("index.html","utf8"),/office-scene-light\.js\?v=20261223-garage-light1/);
const shader = { uniforms:{}, vertexShader:"#include <uv_vertex>" };
light.windowUV(7)(shader);
assert.equal(shader.uniforms.officeSpan.value,7);
assert.match(shader.vertexShader,/instanceMatrix/);
const interior = load("interior","OfficeInterior");
const skins = require("../tower-customization.js").SKINS;
const colors = new Set();
for (const {id} of skins) {
  const ordinary=interior.profile(id,1);
  colors.add(ordinary.base);
  for(let f=1;f<=5;f++){
    const p=interior.profile(id,f);
    assert.equal(p.id,id);
    assert.equal(p.premium,f===5);
    assert.equal(p.cacheKey===ordinary.cacheKey,f<5);
  }
}
assert.equal(colors.size,skins.length);
assert.equal(interior.profile("missing",1).id,"standard");
const life=load("life","OfficeLife");
assert.equal(life.approaches({x:1,y:2,w:2,h:1}).length,12);
assert.equal(life.spring(1),1);
assert.ok(life.spring(.6)>1);
assert.equal(life.variant("employee-id"),life.variant("employee-id"));
const planning=load("planning","OfficePlanning");
const economy=require("../office-economy.js");
const desks=[{type:"desk",x:0,y:0},{type:"desk",x:3,y:0}];
const coffee={type:"coffee",x:1,y:0,level:2};
const objects=[...desks,coffee];
const plan=planning.preview(objects,{...coffee,x:2},coffee,economy);
assert.equal(plan.gain,1);
assert.equal(plan.loss,1);
assert.equal(plan.before.score,plan.comfort.score);
assert.equal(coffee.x,1);
const greenery=planning.preview(objects,{type:"plant_palm",x:3,y:1},null,economy);
assert.equal(greenery.comfort.setCount,1);
assert.equal(greenery.comfort.setBonus,.12);
assert.ok(planning.next(greenery.comfort).includes("ресепшен"));
assert.equal(planning.relation(-1),"Конфликт");
assert.equal(planning.relation(28),"Дружба");
const hud=load("hud","OfficeHUD");
for(const [width,height] of [[320,568],[360,740],[390,844],[430,932]]){
  const view={n:7,width,height,top:172,bottom:148,zoom:1,x:0,z:0};
  const fit=hud.camera(view);
  const px=fit.zoom*height/12;
  assert.ok(px*7.5*Math.SQRT2<width);
  assert.ok(px*7.5*Math.sqrt(2/3)<height-view.top-view.bottom);
  assert.ok(Math.abs(hud.camera({...view,x:1e6,z:-1e6}).x)<7);
}
// Home framing accounts for both the wall caps and Telegram controls.
const compact={n:7,width:320,height:568,top:212,bottom:175,zoom:1,x:0,z:0};
const framing=hud.camera(compact);
assert.ok(framing.zoom*compact.height/12*(7.5*Math.sqrt(2/3)+1.4)<=181.001);
assert.equal(framing.x,framing.z);
assert.ok(framing.x<0);
for(const zoom of [.85,1,1.88,3.2]){
  const bounded=hud.camera({...compact,zoom,x:1e6,z:2e6});
  assert.ok(Math.abs((bounded.x-bounded.z)*Math.SQRT1_2)<=bounded.maxX+.001);
  assert.ok(bounded.zoom>0);
}

// Returning from City must replace the garage sky, preserving the street layout.
const frames=[];
const canvasDocument={
  createElement(tag){
    assert.equal(tag,"canvas");
    const frame={colors:[],rects:[]};
    frames.push(frame);
    const gradient={addColorStop:(_,color)=>frame.colors.push(color)};
    const ctx={
      createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
      fillRect:(...args)=>frame.rects.push(args),
      beginPath(){},arc(){},fill(){},ellipse(){},moveTo(){},lineTo(){},
      save(){},translate(){},scale(){},restore(){}
    };
    return {style:{},getContext:()=>ctx};
  }
};
const sky=vm.runInNewContext(fs.readFileSync("office-scene-light.js","utf8")+"\nOfficeLight",{document:canvasDocument});
const backdropHost={
  children:[],clientWidth:390,clientHeight:844,
  replaceChildren(){this.children=[];},
  append(node){this.children.push(node);},
  toggleAttribute(name,on){assert.equal(name,"data-sky");assert.equal(on,true);}
};
for(const evening of [false,true,false]){
  sky.backdrop(backdropHost,0,evening);
  assert.equal(backdropHost.children.length,1);
}
assert.notDeepEqual(frames[0].colors,frames[1].colors);
assert.deepEqual(frames[0].rects,frames[1].rects);
assert.deepEqual(frames[0],frames[2]);

{
  // Exercise the real inline snapshot code against Three.js nodes.
  const THREE=require("three"),html=fs.readFileSync("index.html","utf8");
  const a=html.indexOf("let officeShadowSnapshot="),b=html.indexOf("function renderThreeScene(){",a);
  const scene=new THREE.Scene(),rig=new THREE.Group(),room=new THREE.Group();
  scene.add(room,rig);
  const caster=(parent)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());
    mesh.castShadow=true;parent.add(mesh);return mesh;
  };
  const stationary=caster(room),animated=caster(rig),shadow={autoUpdate:true,needsUpdate:false};
  for(let i=0;i<60;i++)caster(room);
  const original=scene.traverseVisible.bind(scene);
  let scanned=0;
  scene.traverseVisible=callback=>original(node=>{scanned++;callback(node);});
  const run=vm.runInNewContext(html.slice(a,b)+"\n({update:officeRefreshShadows,reset(){officeShadowSnapshot=null;}})",
    {threeScene:scene,threeRenderer:{shadowMap:shadow}});
  const sample=()=>{
    shadow.needsUpdate=false;scanned=0;run.update();
    return {render:shadow.needsUpdate,scanned};
  };
  assert.ok(sample().render,"first Office frame renders its full shadow map");
  assert.ok(!sample().render,"unchanged static Office floor reuses the map");
  animated.rotation.y=.1;
  assert.ok(sample().scanned>60,"discover a moving caster in a full verified snapshot");
  for(let i=0;i<60;i++){
    animated.rotation.y+=.05;
    const frame=sample();
    assert.equal(frame.scanned,0,"one moving caster proves redraw without a whole-scene fingerprint");
    assert.equal(frame.render,true,"no frames of visible animated shadows are skipped");
    if(i===2)stationary.position.x=2;
    if(i===3)stationary.position.x=0; // May have moved and returned while the full scan was deferred.
  }
  assert.ok(sample().render,"the first settled frame reconciles the complete scene");
  assert.ok(!sample().render,"static reuse resumes after exact reconciliation");
  stationary.material.alphaTest=.2;
  assert.ok(sample().render,"stationary material changes still refresh shadows");
  animated.rotation.y+=.05;sample();
  animated.rotation.y+=.05;assert.equal(sample().scanned,0);
  rig.remove(animated);
  const detached=sample();
  assert.ok(detached.render&&detached.scanned>60,"a detached caster cannot certify the cache");
  assert.ok(!sample().render,"return to a static map after the object is removed");
  run.reset();assert.ok(sample().render,"a rebuilt floor invalidates its shadow snapshot");
}
{
  const THREE=require("three"),html=fs.readFileSync("index.html","utf8");
  assert.match(html,/threeScene\.updateMatrix\(\);threeScene\.matrixAutoUpdate=false/);
  assert.match(html,/threeRoot\.position\.set\(activeFloorWorldOffset\(\),0,activeFloorWorldOffset\(\)\);threeRoot\.updateMatrix\(\);threeRoot\.updateMatrixWorld\(true\)/);
  assert.match(html,/threeFloorGroup\.updateMatrix\(\);threeFloorGroup\.matrixAutoUpdate=false/);
  assert.match(html,/threeFurnitureGroup\.updateMatrix\(\);threeFurnitureGroup\.matrixAutoUpdate=false/);
  const build=frozen=>{
    const scene=new THREE.Scene(),root=new THREE.Group(),floor=new THREE.Group(),furniture=new THREE.Group();
    scene.add(root);root.add(floor,furniture);
    if(frozen)for(const obj of [scene,root,floor,furniture]){obj.updateMatrix();obj.matrixAutoUpdate=false;}
    const tiles=Array.from({length:48},(_,i)=>{
      const tile=new THREE.Object3D();
      tile.position.set(i/8,0,i%8);tile.updateMatrix();tile.matrixAutoUpdate=false;floor.add(tile);return tile;
    });
    const leg=new THREE.Group();let actor=new THREE.Group();furniture.add(actor);actor.add(leg);
    function offset(x){
      root.position.set(x,0,x);
      if(frozen)root.updateMatrix();
      root.updateMatrixWorld(true);
    }
    function visitCity(){
      scene.remove(root);const city=new THREE.Group();scene.add(city);scene.updateMatrixWorld(true);
      scene.remove(city);scene.add(root);scene.updateMatrixWorld();
    }
    function frame(n){
      actor.position.x=.012*n;leg.rotation.x=.02*n;
      scene.updateMatrixWorld();
      return [...tiles,actor,leg].map(o=>o.matrixWorld.elements.slice());
    }
    return {scene,actor,offset,visitCity,frame};
  };
  const before=build(false),after=build(true);
  for(const offset of [0,-2,0,-2,0]){
    before.offset(offset);after.offset(offset); // ordinary floors and guest/garage origins
    before.visitCity();after.visitCity();
    assert.deepEqual(after.frame(12),before.frame(12),"moving children and architecture retain identical world transforms");
    assert.deepEqual(after.frame(13),before.frame(13));
  }
  before.scene.attach(before.actor);after.scene.attach(after.actor);
  assert.deepEqual(after.frame(15),before.frame(15),"detached walking employees still get exact world matrices");
  let multiplications=0;
  const original=THREE.Matrix4.prototype.multiplyMatrices;
  THREE.Matrix4.prototype.multiplyMatrices=function(...args){multiplications++;return original.apply(this,args);};
  try{
    before.frame(16);const a=multiplications;
    multiplications=0;after.frame(16);
    assert.ok(multiplications<a/8,"static architecture stops paying for forced world-matrix multiplication");
  }finally{THREE.Matrix4.prototype.multiplyMatrices=original;}
}

{
  const THREE=require("three"),api=require("../office-rig-draw"),drawer=api.create(THREE);
  const scene=new THREE.Scene(),desk=new THREE.Group(),actor=new THREE.Group();
  scene.add(desk);desk.add(actor);
  desk.position.set(1,-.2,3);desk.rotation.y=.63;desk.scale.set(1.05,.8,1.3);
  actor.position.set(.35,.03,.45);
  const skin=new THREE.MeshStandardMaterial({color:0xc38f70}),pant=new THREE.MeshStandardMaterial({color:0x303030});
  const piece=new THREE.BoxGeometry(),vip=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:0xffe200}));
  actor.add(vip);
  const sources=[];
  for(const [i,material] of [skin,skin,pant,pant].entries()){
   const joint=new THREE.Group(),part=new THREE.Mesh(piece,material);
   actor.add(joint);joint.add(part);joint.position.set(i/20,i/14,-i/10);
   joint.rotation.set(i*.3,.14*i,-.05*i);
   part.scale.set(.035+i*.01,.12,.064);
   part.castShadow=true;part.receiveShadow=i>=2;
   sources.push(part);
  }
  actor.userData.officeRigDrawParts=sources;
  const batches=[],local=new THREE.Matrix4(),world=new THREE.Matrix4();
  const v=new THREE.Vector3(.17,-.37,.43),normal=new THREE.Vector3(.3,.2,.1);
  function frame(){
   scene.updateMatrixWorld(true);
   const childCount=actor.children.length;
   drawer.draw(scene,[actor],()=>{
    const active=actor.children.filter(x=>x.isInstancedMesh);
    assert.equal(active.length,2,"compatible two-part materials batch to two draws instead of four");
    for(const group of active){
     if(!batches.includes(group))batches.push(group);
     assert.equal(group.count,2);
     assert.equal(group.geometry,piece,"identical indexed primitives are reused");
     assert.ok(group.castShadow,"batched rig parts still cast shadows");
     const originals=sources.filter(p=>p.material===group.material);
     assert.equal(group.receiveShadow,originals[0].receiveShadow);
     for(const [i,part] of originals.entries()){
      assert.equal(part.visible,false,"individual draw is hidden only inside the renderer");
      group.getMatrixAt(i,local);world.multiplyMatrices(group.matrixWorld,local);
      assert.ok(v.clone().applyMatrix4(world).distanceTo(v.clone().applyMatrix4(part.matrixWorld))<1e-6,
       "animated source vertex is unchanged through the instanced transform");
      const prev=normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(part.matrixWorld));
      const next=normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(world));
      assert.ok(prev.distanceTo(next)<1e-6,"the non-uniform rig's visible normals do not change");
     }
    }
    assert.ok(vip.visible&&vip.parent===actor,"the unique VIP torso or accessory is never batched");
   });
   assert.equal(actor.children.length,childCount,"the temporary meshes never affect bounds or normal scene visitors");
   assert.ok(sources.every(part=>part.visible),"the original raycastable rig is restored");
  }
  frame();
  sources[0].parent.rotation.x+=.7;frame();
  actor.rotation.y=.37;scene.updateMatrixWorld(true);
  drawer.draw(scene,[actor],()=>assert.ok(!actor.children.some(n=>n.isInstancedMesh),"a sheared actor falls back to original frustum bounds"));
  actor.rotation.y=0;scene.updateMatrixWorld(true);
  scene.attach(actor);frame();
  assert.throws(()=>drawer.draw(scene,[actor],()=>{throw Error("render failed");}),/render failed/);
  assert.ok(sources.every(part=>part.visible)&&!actor.children.some(n=>n.isInstancedMesh),"failed frames restore original parts");
  actor.removeFromParent();drawer.draw(scene,[actor],()=>assert.ok(!actor.children.some(n=>n.isInstancedMesh),"detached rigs are not batched"));
  scene.add(actor);sources[0].parent.scale.x=-1;scene.updateMatrixWorld(true);
  drawer.draw(scene,[actor],()=>assert.ok(sources[0].visible&&sources[1].visible,"mirrored transform retains the original draws"));
  let releases=0;batches.forEach(mesh=>mesh.addEventListener("dispose",()=>releases++));
  drawer.release(actor);assert.equal(releases,2,"cached GPU instance buffers are released with their rig");
}

// V9 may reuse its shadow map, but the actor transforms are not shadow data.
// The main renderer disables automatic scene-world updates while batching rigs.
{
  const THREE=require("three"),html=fs.readFileSync("index.html","utf8");
  const a=html.indexOf("let officeShadowSnapshot="),b=html.indexOf("function renderThreeScene(){",a);
  const scene=new THREE.Scene(),actor=new THREE.Group(),arm=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());
  arm.castShadow=true;scene.add(actor);actor.add(arm);
  const shadow={autoUpdate:true,needsUpdate:false};
  let time=1000,scans=0,original=scene.traverseVisible.bind(scene);
  scene.traverseVisible=callback=>original(node=>{scans++;callback(node)});
  const api={v9:true,isUltra:()=>true,v9Stats:()=>({busy:false})};
  const run=vm.runInNewContext(html.slice(a,b)+"\n({update:officeRefreshShadows})",
    {threeScene:scene,threeRenderer:{shadowMap:shadow},activeFloorId:1,OfficeShaderArt:api,performance:{now:()=>time}});
  run.update();shadow.needsUpdate=false;
  for(let i=1;i<=30;i++){
    time+=1000/30;actor.position.x=i*.03;arm.rotation.z=i*.04;scans=0;
    // The real sysadmin repair path also calls scene.updateMatrixWorld(true).
    // Only the middle interval simulates that incidental extra update.
    if(i>10&&i<=20)scene.updateMatrixWorld(true);
    run.update();
    assert.ok(Math.abs(actor.matrixWorld.elements[12]-actor.position.x)<1e-8,"actor position must update on EVERY render, before/during/after repair");
    assert.ok(Math.abs(arm.matrixWorld.elements[0]-Math.cos(arm.rotation.z))<1e-8,"rig limbs must update on EVERY render");
    if(i===1){assert.equal(shadow.needsUpdate,false,"first shadow interval is still cached");assert.equal(scans,0,"throttled frame must skip costly shadow scan");}
    shadow.needsUpdate=false;
  }
}
