const {test}=require("node:test"),A=require("node:assert/strict"),THREE=require("three"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../office-shader-art.js"),"utf8"),html=fs.readFileSync(require.resolve("../index.html"),"utf8");
function fresh({ua="iPhone",cores=8,clock={now:1000},doc}={}){
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 const ctx={module:{exports:{}},console:{warn(){},error(){}},queueMicrotask,Promise,document:doc,navigator:{userAgent:ua,hardwareConcurrency:cores},performance:{now:()=>clock.now},localStorage:storage};
 vm.runInNewContext(code,ctx);return {a:ctx.module.exports,store};
}
function fake({samples=[4,2],depthSamples=[4,2],badResolve=false,badFBO=false,callback}={}){
 let target=null,w=600,h=800,draws=0,sceneDraws=0,postDraws=0,msaa=-1,clearColor=new THREE.Color(0x456789),clearAlpha=.75;
 const gl={RENDERBUFFER:1,RGBA16F:2,RGBA8:3,DEPTH_COMPONENT24:4,SAMPLES:5,FRAMEBUFFER:6,FRAMEBUFFER_COMPLETE:7,NO_ERROR:0,getInternalformatParameter:(r,f)=>f===4?depthSamples:samples,checkFramebufferStatus:()=>badFBO&&target?.samples>0?0:7,getError:()=>badResolve&&target?.samples>0?1282:0,getContextAttributes:()=>({premultipliedAlpha:true})};
 const originalPlanes=[new THREE.Plane(new THREE.Vector3(1,0,0),100)];
 const r={debug:{onShaderError:null},capabilities:{isWebGL2:true,maxSamples:4},extensions:{has:()=>true},info:{autoReset:true},autoClear:true,toneMappingExposure:1.1,clippingPlanes:originalPlanes,shadowMap:{autoUpdate:false,needsUpdate:true},
 render(scene,camera){draws++;if(scene.name==="fixture")sceneDraws++;else{postDraws++;const u=scene.children[0]?.material?.uniforms;if(u?.msaa)msaa=u.msaa.value;}callback?.({scene,camera,renderer:this,target});},dispose(){},getDrawingBufferSize(v){return v.set(w,h);},getRenderTarget(){return target;},setRenderTarget(t){target=t;},getScissorTest:()=>false,clear(){},
 getClearColor(c){return c.copy(clearColor);},getClearAlpha(){return clearAlpha;},setClearColor(c,a){clearColor.set(c);clearAlpha=a;},getContext:()=>gl};
 return {r,counts:()=>({draws,sceneDraws,postDraws,msaa}),size:(W,H)=>{w=W;h=H},originalPlanes};
}
test("V7 native MSAA budget matches HDR and depth capabilities, bounded mobile DPR, and resizes without stale samples",()=>{
 for(const [ua,expected] of [["iPhone",2],["Desktop",4]]){
  const {a}=fresh({ua}),f=fake();a.setMode("ultra");
  A.equal(a.supportedSamples(f.r,THREE.HalfFloatType,THREE,600,800),expected);
  a.guard(f.r,null,THREE);const s=new THREE.Scene(),c=new THREE.PerspectiveCamera();s.name="fixture";f.r.render(s,c);
  A.equal(f.counts().sceneDraws,1);A.equal(f.counts().postDraws,3);A.equal(f.counts().msaa,expected);A.equal(a.stats().msaa,expected);A.equal(a.stats().edgeAA,true);
  A.equal(f.r.getRenderTarget(),null);A.equal(f.r.autoClear,true);
  if(ua==="iPhone"){f.size(1500,1000);f.r.render(s,c);A.equal(a.stats().msaa,0);A.equal(f.counts().msaa,0);A.equal(a.pixelRatio(2),1.65);}
  a.setMode(a.normalMode());A.equal(a.stats().textureAllocations,0);f.r.dispose();
 }
 const {a}=fresh({cores:4});A.equal(a.normalMode(),"economy");a.setMode("ultra");A.equal(a.pixelRatio(2),1.45);A.equal(a.frameInterval(1000/60),1000/30);
});
test("unsupported MSAA and incomplete or failing MSAA resolve falls back to edge-AA without disabling Ultra or touching preference",()=>{
 for(const options of [{samples:[4],depthSamples:[4]},{samples:[2],depthSamples:[4]},{samples:[],depthSamples:[]},{badFBO:true},{badResolve:true}]){
  const {a,store}=fresh(),f=fake(options);a.guard(f.r,null,THREE);a.setMode("ultra");
  const s=new THREE.Scene(),c=new THREE.PerspectiveCamera();s.name="fixture";f.r.render(s,c);
  A.equal(a.stats().mode,"ultra");A.equal(a.stats().cinemaFailed,false);A.equal(a.stats().msaa,0);A.equal(f.counts().msaa,0);A.equal(store.get("office_shader_quality_v1"),"ultra");
  A.equal(f.r.getRenderTarget(),null);A.equal(f.r.autoClear,true);A.equal(f.r.info.autoReset,true);f.r.dispose();A.equal(a.stats().textureAllocations,0);
 }
 A.match(code,/vec4 clearPixel/);A.match(code,/range<max/);A.match(code,/texture2D\(image,uv-dir\/6\.\)/);
});
test("actual active floor + window openings: no new allocations in ordinary mode, physical mirror and shafts only in Ultra, restoration and cleanup",()=>{
 let polys=0;const clock={now:1000},doc={createElement(){return {width:192,height:192,getContext(){return {clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){polys++}}}}}};
 const {a}=fresh({clock,doc});
 const scene=new THREE.Scene(),group=new THREE.Group(),exclude=new THREE.Group();scene.name="fixture";scene.add(group,exclude);group.position.set(-2,0,-2);
 const floor=new THREE.Mesh(new THREE.BoxGeometry(7.44,.28,7.44),[new THREE.MeshStandardMaterial(),a.decorate(new THREE.MeshStandardMaterial(),"floor")]);floor.position.set(3.5,-.14,3.5);group.add(floor);
 const employee=new THREE.Mesh(new THREE.BoxGeometry(.4,1,.4),new THREE.MeshStandardMaterial());employee.position.set(2,.5,2);employee.castShadow=true;employee.receiveShadow=true;group.add(employee);
 const c=new THREE.OrthographicCamera(-6,6,6,-6,.1,100);c.position.set(13,13,13);c.lookAt(1.5,.2,1.5);c.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const windows=[{axis:"x",center:2,width:1.55,bottom:.08,height:1.04},{axis:"z",center:4,width:2,bottom:.08,height:1.04}];
 A.equal(a.registerOfficeFloor(THREE,floor,group,windows,7,-2,[()=>exclude]),true);a.setOfficeFloorActive(true);
 A.equal(group.getObjectByName("OfficeUltraWindowShafts"),undefined);A.equal(a.stats().textureAllocations,0);A.equal(polys,0);
 a.setMode("ultra");const beam=group.getObjectByName("OfficeUltraWindowShafts");A.ok(beam);A.equal(beam.geometry.attributes.position.count,24);A.ok(polys>=4);A.equal(beam.visible,true);A.equal(beam.castShadow,false);
 const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}};floor.material[1].onBeforeCompile(shader,{});
 A.equal(shader.uniforms.uOfficeSunReady.value,1);A.equal(shader.uniforms.uOfficeMirrorReady.value,0);a.setEvening(true);A.equal(beam.visible,false);A.equal(shader.uniforms.uOfficeSunReady.value,0);a.setEvening(false);A.equal(beam.visible,true);
 let mirror=0,mirrorCamera,fail=false;
 const f=fake({callback({scene:s,camera,renderer:r,target}){
  if(s!==scene)return;
  if(!floor.visible){mirror++;if(fail)throw Error("simulated mirror failure");A.equal(beam.visible,false);A.equal(exclude.visible,false);A.equal(employee.visible,true);A.equal(target.width,180);A.equal(target.height,240);A.equal(r.clippingPlanes[0].normal.y,1);A.equal(r.shadowMap.needsUpdate,false);A.equal(r.getClearAlpha(),0);mirrorCamera=camera.clone();}
  else{A.equal(beam.visible,true);A.equal(exclude.visible,true);A.equal(r.clippingPlanes,f.originalPlanes);A.equal(r.shadowMap.needsUpdate,true);A.equal(r.getClearAlpha(),.75);}
 }});
 a.guard(f.r,null,THREE);f.r.render(scene,c);A.equal(mirror,1);A.equal(a.stats().extraPasses,4);A.equal(a.stats().mirror,true);A.equal(shader.uniforms.uOfficeMirrorReady.value,1);
 A.equal(mirrorCamera.position.y,-c.position.y);A.ok(new THREE.Vector3(1,0,1).applyMatrix4(shader.uniforms.uOfficeMirrorMatrix.value).distanceTo(new THREE.Vector3(1,0,1).project(mirrorCamera))<1e-10);
 clock.now+=33;f.r.render(scene,c);A.equal(mirror,1);clock.now+=60;f.r.render(scene,c);A.equal(mirror,2);
 a.setOfficeFloorActive(false);A.equal(a.stats().mirror,false);A.equal(beam.visible,false);a.setOfficeFloorActive(true);clock.now+=100;fail=true;f.r.render(scene,c);A.equal(a.stats().mode,"ultra");A.equal(a.stats().mirror,false);A.equal(a.stats().extraPasses,3);A.equal(exclude.visible,true);A.equal(floor.visible,true);A.equal(f.r.clippingPlanes,f.originalPlanes);
 a.setMode("balanced");A.equal(a.stats().textureAllocations,0);A.equal(group.getObjectByName("OfficeUltraWindowShafts"),undefined);a.clearOfficeFloor();f.r.dispose();A.equal(a.stats().textureAllocations,0);
});
test("actual main shadow hook preserves every ordinary-mode flag, restores it after Ultra and excludes transparent/picking helpers",()=>{
 const helper=html.slice(html.indexOf("function markOfficePhysicalShadows("),html.indexOf("function setThreeAtmosphere("));let ultra=false;
 const ctx={OfficeShaderArt:{isUltra:()=>ultra}};vm.createContext(ctx);vm.runInContext(helper,ctx);
 const r=new THREE.Group(),opaque=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()),target=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({colorWrite:false})),transparent=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({transparent:true,opacity:.5}));r.add(opaque,target,transparent);opaque.castShadow=false;opaque.receiveShadow=false;
 ctx.markOfficePhysicalShadows(r);A.equal(opaque.castShadow,false);A.equal(opaque.receiveShadow,false);ultra=true;ctx.markOfficePhysicalShadows(r);A.equal(opaque.castShadow,true);A.equal(opaque.receiveShadow,true);A.equal(target.castShadow,false);A.equal(transparent.castShadow,false);
 ultra=false;ctx.markOfficePhysicalShadows(r);A.equal(opaque.castShadow,false);A.equal(opaque.receiveShadow,false);
 A.match(html,/clearOfficeFloor\?\.\(\)/);A.match(html,/registerOfficeFloor\?\.\(THREE,floor,threeFloorGroup,actualWindowOpenings/);
 A.match(html,/setOfficeFloorActive\?\.\(activeFloorId>0\)/);
});
