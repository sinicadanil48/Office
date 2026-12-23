const assert = require("node:assert/strict");
const test = require("node:test");
const THREE = require("three");
require("../city-camera");

const sites = [
  { id: "cafe", framing: { x: -8.55, z: -9.43, width: 4.4, depth: 3.1, height: 1.8 } },
  { id: "casino", framing: { x: 2.35, z: -9.48, width: 4, depth: 3.4, height: 2.2 } }
];
function setup(reduced = false, floors = 5, landmarks = sites) {
  const events = [], camera = new THREE.PerspectiveCamera();
  const canvas = new EventTarget();
  canvas.clientWidth = 320;
  canvas.setPointerCapture = () => {};
  const orbit = globalThis.OfficeCityCamera.create(canvas, camera, { roadZ: 8 }, floors, {
    propertySites: landmarks, pick: () => {}, onPreset: name => events.push(name), reduced: () => reduced
  });
  const update = at => orbit.update(320, 568, at);
  const target = site => new THREE.Vector3(site.framing.x, site.framing.height * .42, site.framing.z);
  const centered = site => 
    Math.hypot(...target(site).project(camera).toArray().slice(0, 2)) < 1e-8;
  return { orbit, camera, canvas, events, update, centered };
}

test("the park and property presets fly on the same live camera, including interrupts", () => {
  const { orbit, camera, events, update, centered } = setup();
  update(100);
  assert.equal(orbit.select("property:casino", 100), true);
  const start = camera.position.clone();
  update(100);
  assert.ok(camera.position.distanceTo(start) < 1e-8);
  update(530);
  assert.ok(camera.position.distanceTo(start) > 1);
  assert.equal(centered(sites[1]), false);
  const middle = camera.position.clone();
  assert.equal(orbit.select("property:cafe", 530), true);
  update(530);
  assert.ok(camera.position.distanceTo(middle) < 1e-8);
  update(1460);
  assert.ok(centered(sites[0]));
  assert.equal(orbit.select("park", 1460), true);
  update(2390);
  assert.ok(Math.hypot(...new THREE.Vector3(0, .75, 23.5).project(camera).toArray().slice(0, 2)) < 1e-8);
  assert.equal(orbit.select("property:missing", 2400), false);
  assert.deepEqual(events, ["property:casino", "property:cafe", "park"]);
  orbit.dispose();
});

test("reduced motion arrives immediately and framing does not depend on tower height", () => {
  const garage = setup(true, 0), tower = setup(true, 5);
  for (const fixture of [garage,tower]) {
    fixture.orbit.select("property:cafe", 100);
    fixture.update(100);
    assert.ok(fixture.centered(sites[0]));
  }
  assert.ok(garage.camera.position.distanceTo(tower.camera.position) < 1e-8);
  assert.equal(garage.camera.fov,tower.camera.fov);
});

test("fly to a distant lot along its frontage and pan without snapping back to the central block", () => {
  const easternLot = { id: "hotel", framing: { x: 23, z: 15, width: 4.1, depth: 3.8, height: 5, yaw: -1.21 } };
  const path = setup(false, 5, [easternLot]);
  path.update(100);
  assert.equal(path.orbit.select("property:hotel", 100), true);
  path.update(1030);
  assert.equal(path.centered(easternLot), false, "cross-district travel gets slightly longer than a local pan");
  path.update(1450);
  assert.ok(path.centered(easternLot));
  assert.ok(path.camera.position.x < easternLot.framing.x, "camera looks from the frontage side of the lot");
  path.orbit.dispose();

  const pan = setup(true, 5, [easternLot]);
  pan.orbit.select("property:hotel", 100);
  pan.update(100);
  const old = pan.camera.position.clone();
  function pointer(type, clientX) {
    pan.canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }),
      { button: 2, buttons: 2, pointerId: 1, clientX, clientY: 200 }));
  }
  pointer("pointerdown", 120);
  pointer("pointermove", 145);
  pan.update(200);
  assert.ok(pan.camera.position.distanceTo(old) > .05 && pan.camera.position.distanceTo(old) < 1.5);
  pan.orbit.dispose();
});

test("visible City renderer submits only changed frames without slowing camera flight", () => {
  const {readFileSync}=require("node:fs"),vm=require("node:vm");
  const html=readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
  const code=html.slice(html.indexOf("function renderThreeScene(){"),html.indexOf("const threeLogicalSize="));
  const THREE=require("three"),canvas=new EventTarget(),camera=new THREE.PerspectiveCamera();
  let time=100,reduced=false,draws=0,animations=0,stops=0;
  let scene={};
  const group={parent:scene,visible:true,userData:{animate(){animations++;}}};
  const renderer={shadowMap:{needsUpdate:false},setRenderTarget(){},setScissorTest(){},setViewport(){},
    render(){draws++;this.shadowMap.needsUpdate=false;}};
  const orbit=globalThis.OfficeCityCamera.create(canvas,camera,{roadZ:8},1,{
    propertySites:sites,pick(){},onPreset(){},reduced:()=>reduced
  });
  const app={
    threeRenderer:renderer,threeWidth:390,threeHeight:844,towerOverviewActive:true,floorPageActive:false,
    document:{hidden:false,body:{classList:{contains:()=>false}}}, window:{}, investigationPanel:null, performance:{now:()=>time},
    towerOverviewGroup:group,threeScene:scene,towerOverviewShadowReady:true,towerOverviewLastAnimationAt:0,
    cityOrbit:orbit,threeCamera:camera,cityFrameDirty:true,cityFrameGroup:null,cityFrameOrbit:null,cityFrameCameraVersion:-1,
    cityReducedMotion:()=>reduced,updateThreeCamera:()=>orbit.update(390,844,time),
    officeGpuBegin(){},officeGpuEnd(){},stopThreeRenderLoop(){stops++;},
    threeLastRenderAt:0,threeLoopErrorAt:0,console
  };
  vm.createContext(app);
  vm.runInContext(code,app);
  const simulate=(n,step=1000/60+.001)=>{
    const start=draws;
    for(let i=0;i<n;i++){time+=step;app.renderThreeScene();}
    return draws-start;
  };
  // First render, then retain every original animation update and skip only the duplicate frames.
  const stationary=simulate(120);
  assert.ok(stationary<80 && stationary>=animations && stationary-animations<=1);
  orbit.select("park",time);
  assert.equal(simulate(45),45,"the full existing camera cadence remains while the park flight moves");
  assert.equal(stops,0);
  reduced=true;app.cityFrameDirty=true;
  const settled=simulate(120);
  assert.equal(settled,1);
  assert.ok(stops>0,"disabled animation is eligible to stop scheduling entirely");
  app.cityFrameDirty=true;
  assert.equal(simulate(5),1,"explicit lighting/parcel/resize invalidation wakes one frame");
  renderer.shadowMap.needsUpdate=true;
  assert.equal(simulate(5),1,"pending shadow changes cannot be skipped");
  app.window.__officeAtlasSceneOpen=()=>true;app.cityFrameDirty=true;assert.equal(simulate(5),0,"open hall suppresses hidden City draws");
  app.window.__officeAtlasSceneOpen=()=>false;assert.equal(simulate(1),1,"returning to City repaints");
  app.document.hidden=true;app.cityFrameDirty=true;
  assert.equal(simulate(5),0);
  orbit.dispose();
});

test("idle camera updates reuse exact matrices, and reduced-motion input wakes an idle frame", () => {
  const events=[];
  const canvas=new EventTarget();
  Object.assign(canvas,{setPointerCapture(){},clientWidth:390});
  const camera=new THREE.PerspectiveCamera();
  let worldUpdates=0;
  const original=camera.updateMatrixWorld.bind(camera);
  camera.updateMatrixWorld=(...args)=>{worldUpdates++;return original(...args);};
  const orbit=globalThis.OfficeCityCamera.create(canvas,camera,{roadZ:8},1,{
    propertySites:sites, pick:()=>{}, onPreset:()=>{}, reduced:()=>true, onChange:()=>events.push("wake")
  });
  const a=orbit.update(390,844,100), version=orbit.version(), calls=worldUpdates;
  assert.equal(orbit.update(390,844,200),a);
  assert.equal(orbit.version(),version);
  assert.equal(worldUpdates,calls);
  orbit.select("park",200);
  assert.deepEqual(events,["wake"]);
  orbit.update(390,844,216);
  assert.equal(orbit.version(),version+1);
  orbit.update(320,568,233);
  assert.equal(orbit.version(),version+2);
  const event=(type,props)=>Object.assign(new Event(type,{cancelable:true}),props);
  canvas.dispatchEvent(event("wheel",{deltaY:75}));
  canvas.dispatchEvent(event("pointerdown",{button:0,buttons:1,clientX:40,clientY:100,pointerId:1}));
  canvas.dispatchEvent(event("pointermove",{button:0,buttons:1,clientX:70,clientY:120,pointerId:1}));
  assert.deepEqual(events,["wake","wake","wake"]);
  orbit.update(320,568,249);
  assert.equal(orbit.version(),version+3);
  orbit.dispose();
});

test("city traffic culls only complete off-screen actors and preserves transform and instance tint order", () => {
  const priorDocument=globalThis.document;
  const ctx=new Proxy({}, {get(target,key){return target[key]||(()=>new Proxy({},{get:()=>()=>{}}));}});
  globalThis.document={createElement(){return {getContext(){return ctx}};}};
  try{
    require("../city-blocks");require("../city-life");require("../city-light");require("../city-environment");
    const roadZ=8, properties=require("../city-properties");
    const district=globalThis.OfficeCityEnvironment.create(THREE,{mode:"shared",citySiteSize:12.6,siteWidth:24.1,siteDepth:21.4,
      siteCenterZ:2,roadZ,roadWidth:3.7,siteTop:0,activePlotWidth:12.6,activePlotDepth:12.6,activePlotCenterZ:0,mobile:true,properties});
    district.group.updateMatrixWorld(true);
    district.update(2.5);
    const actors=district.group.children.filter(mesh=>/^City(Traffic_\d+_\d+|Transit_\d+|Pedestrians_\d+)$/.test(mesh.name));
    assert.equal(actors.length,32);
    assert.ok(actors.every(mesh=>!mesh.castShadow));
    function slots(mesh){
      const color=mesh.instanceColor?.array, m=mesh.instanceMatrix.array;
      return Array.from({length:mesh.count},(_,i)=>JSON.stringify([
        Array.from(m.subarray(i*16,(i+1)*16)),
        color ? Array.from(color.subarray(i*3,(i+1)*3)) : null
      ]));
    }
    const before=actors.map(slots);
    const camera=new THREE.PerspectiveCamera(52,1,.25,160);
    const orbit=globalThis.OfficeCityCamera.create(new EventTarget(),camera,{roadZ},5,
      {propertySites:district.propertySites,pick(){},onPreset(){},reduced:()=>true});
    for(const preset of ["home","park","property:hotel","property:casino"]){
      orbit.select(preset,100);orbit.update(390,844,100);
      district.prepareRender(camera,orbit.version());
      assert.ok(actors.some((mesh,i)=>mesh.count<before[i].length));
      actors.forEach((mesh,i)=>{
        let cursor=0;
        for(const actor of slots(mesh)){
          while(cursor<before[i].length&&before[i][cursor]!==actor)cursor++;
          assert.ok(cursor<before[i].length,"Packing cannot reorder or alter a retained instance in "+mesh.name);
          cursor++;
        }
      });
    }
    district.prepareRender(null);
    assert.deepEqual(actors.map(slots),before,"All actors are unmodified when the view changes back to unrestricted");
    orbit.dispose();
  }finally{globalThis.document=priorDocument;}
});

test("opaque skyline compaction keeps the selected matrices and colours and does not upload an unchanged view", () => {
  const priorDocument=globalThis.document;
  const ctx=new Proxy({}, {get(target,key){return target[key]||(()=>new Proxy({},{get:()=>()=>{}}));}});
  globalThis.document={createElement(){return {getContext(){return ctx}};}};
  try{
    require("../city-blocks");require("../city-life");require("../city-light");require("../city-environment");
    const roadZ=8, properties=require("../city-properties");
    const district=globalThis.OfficeCityEnvironment.create(THREE,{mode:"shared",citySiteSize:12.6,siteWidth:24.1,siteDepth:21.4,
      siteCenterZ:2,roadZ,roadWidth:3.7,siteTop:0,activePlotWidth:12.6,activePlotDepth:12.6,activePlotCenterZ:0,mobile:true,properties});
    district.group.updateMatrixWorld(true);
    const windows=district.group.getObjectByName("CityBuildingWindows_VisibleCells");
    assert.ok(windows?.isInstancedMesh&&!windows.castShadow&&windows.receiveShadow&&!windows.material.transparent);
    assert.ok(district.group.getObjectByName("CityBuildingRoofs").children.every(mesh=>mesh.castShadow),"Shadow-casting roof cells stay independent");
    function slots(mesh){
      const color=mesh.instanceColor.array,m=mesh.instanceMatrix.array;
      return Array.from({length:mesh.count},(_,i)=>JSON.stringify([
        Array.from(m.subarray(i*16,(i+1)*16)),Array.from(color.subarray(i*3,(i+1)*3))
      ]));
    }
    const before=slots(windows);
    const camera=new THREE.PerspectiveCamera(52,1,.25,160);
    const orbit=globalThis.OfficeCityCamera.create(new EventTarget(),camera,{roadZ},5,
      {propertySites:district.propertySites,pick(){},onPreset(){},reduced:()=>true});
    for(const preset of ["home","park","property:hotel","property:casino"]){
      orbit.select(preset,100);orbit.update(390,844,100);
      district.prepareRender(camera,orbit.version());
      const compact=slots(windows);assert.ok(compact.length<before.length);
      let cursor=0;
      for(const instance of compact){
        while(cursor<before.length&&before[cursor]!==instance)cursor++;
        assert.ok(cursor<before.length,"A packed instance retains its original transform, tint and ordering");
        cursor++;
      }
      const version=windows.instanceMatrix.version;
      district.prepareRender(camera,orbit.version());
      assert.equal(windows.instanceMatrix.version,version);
    }
    district.prepareRender(null);
    assert.deepEqual(slots(windows),before);
    orbit.dispose();
  }finally{globalThis.document=priorDocument;}
});

test("fixed exterior employees batch only compatible rigid pieces and keep the live uniform material", () => {
  require("../city-blocks");
  const rig=new THREE.Group(),jointA=new THREE.Group(),jointB=new THREE.Group();
  rig.add(jointA,jointB);
  jointA.rotation.x=.25;jointB.position.set(.03,.07,-.04);
  const geo=new THREE.BoxGeometry(),uniform=new THREE.MeshStandardMaterial({color:0x25808d});
  const first=new THREE.Mesh(geo,uniform),second=new THREE.Mesh(geo,uniform);
  first.position.x=-.11;second.position.x=.11;first.scale.set(.05,.13,.06);second.scale.copy(first.scale);
  jointA.add(first);jointB.add(second);
  const glass=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({transparent:true,opacity:.3}));jointB.add(glass);
  const before=rig.children.length;
  assert.equal(globalThis.OfficeCityBlocks.batchFixedRig(THREE,rig),1);
  assert.equal(rig.children.length,before+1);
  const batch=rig.getObjectByName("CityFixedEmployeeRig");
  assert.equal(batch.count,2);assert.equal(batch.material,uniform);assert.equal(batch.geometry,geo);
  assert.ok(!first.visible&&!second.visible&&glass.visible,"Transparent material and its ordering remain unchanged");
  uniform.color.setHex(0xf6d58d);assert.equal(batch.material.color.getHex(),0xf6d58d);
  const instance=new THREE.Matrix4();batch.getMatrixAt(1,instance);
  assert.ok(Math.abs(instance.elements[12]-.14)<1e-6);
});

test("stationary city compaction preserves shadow casters and restores full coarse batches on the first flight frame", () => {
  const priorDocument=globalThis.document;
  const ctx=new Proxy({}, {get(target,key){return target[key]||(()=>new Proxy({},{get:()=>()=>{}}));}});
  globalThis.document={createElement(){return {getContext(){return ctx}};}};
  try{
    require("../city-blocks");require("../city-life");require("../city-light");require("../city-environment");
    const roadZ=6.4, properties=require("../city-properties");
    const district=globalThis.OfficeCityEnvironment.create(THREE,{mode:"shared",citySiteSize:6.3,siteWidth:17.8,siteDepth:15.1,
      siteCenterZ:2,roadZ,roadWidth:3.7,siteTop:0,activePlotWidth:6.3,activePlotDepth:6.3,activePlotCenterZ:0,mobile:true,properties});
    district.group.updateMatrixWorld(true);
    const windows=district.group.getObjectByName("CityBuildingWindows_VisibleCells");
    const roofs=district.group.getObjectByName("CityBuildingRoofs").children;
    const shadows=roofs.map(mesh=>mesh.count);
    let reduced=true;
    const camera=new THREE.PerspectiveCamera(52,1,.25,160);
    const orbit=globalThis.OfficeCityCamera.create(new EventTarget(),camera,{roadZ},1,
      {propertySites:district.propertySites,pick(){},onPreset(){},reduced:()=>reduced});
    const snapshot=()=>Array.from(windows.instanceMatrix.array.subarray(0,windows.count*16));
    const setHome=(time)=>{
      reduced=true;orbit.select("home",time);orbit.update(390,844,time);
      district.prepareRender(camera,orbit.version(),time);
    };
    const flight=(time)=>{
      reduced=false;orbit.select("park",time);orbit.update(390,844,time+440);
      district.prepareRender(camera,orbit.version(),time+440);
    };
    setHome(0);const homeFull=snapshot();
    flight(100);const flightFull=snapshot();
    setHome(1200);
    for(let i=0;i<100;i++)district.prepareRender(camera,orbit.version(),1800+i);
    assert.ok(snapshot().length<homeFull.length*.87,"Substantial individually invisible windows are removed");
    assert.deepEqual(roofs.map(mesh=>mesh.count),shadows,"A shadow pass always keeps the original caster count");
    const version=windows.instanceMatrix.version;
    for(let i=0;i<5;i++)district.prepareRender(camera,orbit.version(),2000+i);
    assert.equal(windows.instanceMatrix.version,version,"Stationary culling finishes rather than uploading every frame");
    flight(2100);
    assert.deepEqual(snapshot(),flightFull,"The first moving frame restores every coarse instance before changing the view");

    // Cached shadow frames can cull off-screen foliage in the main pass,
    // but changing day/night must restore it at the exact same camera version.
    setHome(3000);
    const foliage=[];
    district.group.traverse(mesh=>{
      if(mesh.isInstancedMesh&&mesh.castShadow&&mesh.name.startsWith("Garden_foliage"))foliage.push(mesh);
    });
    const casterSnapshot=()=>foliage.map(mesh=>[
      mesh.visible,mesh.count,
      Array.from(mesh.instanceMatrix.array.subarray(0,mesh.count*16)),
      Array.from(mesh.instanceColor.array.subarray(0,mesh.count*3))
    ]);
    const fullCasters=casterSnapshot();
    for(let i=0;i<140;i++)district.prepareRender(camera,orbit.version(),3600+i,true);
    assert.ok(foliage.some((mesh,i)=>mesh.count<fullCasters[i][1]),"Cached shadows let the main pass skip invisible foliage");
    district.prepareRender(camera,orbit.version(),4100,false);
    assert.deepEqual(casterSnapshot(),fullCasters,"A pending shadow refresh restores every caster matrix and color before Three renders");
    for(let i=0;i<140;i++)district.prepareRender(camera,orbit.version(),4200+i,true);
    assert.ok(foliage.some((mesh,i)=>mesh.count<fullCasters[i][1]),"An unchanged camera reuses the optimization after refresh");
    flight(4500);
    assert.deepEqual(casterSnapshot(),fullCasters,"The first flight frame restores all casters even when shadows are cached");
    orbit.dispose();
  }finally{globalThis.document=priorDocument;}
});

test("City shadow guard restores camera-compacted casters on every shadow refresh", () => {
  require("../city-light");
  const scene=new THREE.Scene();
  let original=0,restores=0;
  const previous=()=>original++;
  scene.onBeforeRender=previous;
  const renderer={shadowMap:{enabled:true,autoUpdate:false,needsUpdate:false,type:THREE.PCFShadowMap},toneMappingExposure:1};
  const light=globalThis.OfficeCityLight.create(THREE,scene,renderer,true);
  const city=new THREE.Group();
  city.userData.restoreCityShadowCasters=()=>restores++;
  light.apply(city,false);
  const sun=scene.children.find(child=>child.isDirectionalLight);
  assert.equal(light.canUseCulledCasters(),false,"No cached sun map on the first frame");
  scene.onBeforeRender(renderer,scene);
  assert.equal(restores,1);
  sun.shadow.map={dispose(){}};
  renderer.shadowMap.needsUpdate=false;
  sun.shadow.needsUpdate=true;
  assert.equal(light.canUseCulledCasters(),true,"Three skips per-light flags while the global pass is held");
  scene.onBeforeRender(renderer,scene);
  assert.equal(restores,1,"Do not restore/upload instance buffers in cached frames");
  light.apply(city,true);
  scene.onBeforeRender(renderer,scene);
  assert.equal(restores,2,"A day/night change restores before even a direct render");
  renderer.shadowMap.needsUpdate=false;renderer.shadowMap.autoUpdate=true;
  scene.onBeforeRender(renderer,scene);
  assert.equal(restores,3,"Automatic shadow renders and context recovery also use full casters");
  assert.equal(original,4,"The guard preserves the previous scene callback");
  light.dispose();
  assert.equal(scene.onBeforeRender,previous,"Leaving City returns the hook to Office");
});

test("outer sidewalks turn at the end junctions without covering asphalt", () => {
  const priorDocument=globalThis.document;
  const ctx=new Proxy({}, {get(target,key){return target[key]||(()=>new Proxy({},{get:()=>()=>{}}));}});
  globalThis.document={createElement(){return {getContext(){return ctx}};}};
  try {
    require("../city-blocks");require("../city-life");require("../city-light");require("../city-environment");
    const roadZ=8, siteWidth=24.1, siteDepth=21.4, siteCenterZ=2;
    const district=globalThis.OfficeCityEnvironment.create(THREE,{siteWidth,siteDepth,siteCenterZ,roadZ,mobile:true});
    function covers(meshName,x,z){
      const mesh=district.group.getObjectByName(meshName), m=new THREE.Matrix4(), p=new THREE.Vector3();
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,m);
        p.set(x,m.elements[13],z).applyMatrix4(m.invert());
        if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=0.50001)return true;
      }
      return false;
    }
    const outerX=siteWidth/2+5.4+21.5, halfRoad=1.85, outside=halfRoad+.65;
    for(const sx of [-1,1]) for(const [z,sz] of [[roadZ+27.5,1],[siteCenterZ-siteDepth/2-8.5-15.5-27.5,-1]]){
      for(const [x,pz] of [[sx*(outerX+outside),z],[sx*(outerX+outside),z+sz*outside],[sx*outerX,z+sz*outside]]){
        assert.ok(covers("BatchedCitySidewalks",x,pz),"continuous perimeter pavement");
        assert.ok(!covers("BatchedCityAsphalt",x,pz),"pavement stays outside asphalt");
      }
      assert.ok(covers("BatchedCityAsphalt",sx*outerX,z));
      assert.ok(!covers("BatchedCitySidewalks",sx*outerX,z));
    }
  }finally{globalThis.document=priorDocument;}
});
