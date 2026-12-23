const {test}=require("node:test"),A=require("node:assert/strict"),THREE=require("three"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync(require.resolve("../office-shader-art.js"),"utf8");
function fresh(document,options={}){const sandbox={module:{exports:{}},console:{error(){}},queueMicrotask,Promise,document,...options};vm.runInNewContext(code,sandbox);return sandbox.module.exports}
function sample(material,kind="standard"){const s=THREE.ShaderLib[kind],shader={vertexShader:s.vertexShader,fragmentShader:s.fragmentShader,uniforms:{}};material.onBeforeCompile(shader,{});return shader}
test("art applies real GLSL to all material profiles and keeps original shader markers and all alpha/depth/shadow semantics",()=>{
 const a=fresh();for(const kind of ["glass","facade","floor","metal","road","stone","prop","baked"]){
  const m=kind==="baked"?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshStandardMaterial({roughness:.5,transparent:true,opacity:.43,depthWrite:false});
  const alpha=m.opacity,depth=m.depthWrite;
  a.decorate(m,kind);const before=m.customProgramCacheKey();const s=sample(m,kind==="baked"?"basic":"standard");
  A.match(s.fragmentShader,/uOfficeArtQuality/);A.match(s.vertexShader,/instanceMatrix\*officeArtWorld/);A.match(s.fragmentShader,/#include <output_fragment>/);
  A.equal(m.opacity,alpha);A.equal(m.depthWrite,depth);a.setMode("original");A.equal(s.uniforms.uOfficeArtQuality.value,0);a.setMode("high");A.equal(s.uniforms.uOfficeArtQuality.value,1.55);A.equal(m.customProgramCacheKey(),before);m.dispose();
 }
 A.equal(a.stats().materials,0);A.equal(a.stats().extraPasses,0);A.equal(a.stats().textureAllocations,0);
});
test("preserves previous glass shader, idempotent install, new cache keys on profile override and material disposal",()=>{
 const a=fresh(),m=new THREE.MeshPhysicalMaterial();m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <output_fragment>","outgoingLight*=.95;\n#include <output_fragment>")};
 a.decorate(m,"metal");const key=m.customProgramCacheKey();a.decorate(m,"metal");A.equal(a.stats().materials,1);a.undecorate(m);a.decorate(m,"facade");A.notEqual(m.customProgramCacheKey(),key);A.match(sample(m,"physical").fragmentShader,/outgoingLight\*=\.95/);
 m.dispose();A.equal(a.stats().materials,0);
});
test("shader fallback restores previous hooks only once when an implicated compile failure is observed",async()=>{
 const a=fresh(),m=new THREE.MeshStandardMaterial(),prior=m.onBeforeCompile,priorKey=m.customProgramCacheKey;
 a.decorate(m,"floor");let fallback=0;const r={debug:{onShaderError:null}};
 a.guard(r,()=>{fallback++});a.guard(r,()=>{fallback+=100});
 r.debug.onShaderError({getShaderSource:()=>"other unrelated"},{},{},{});A.equal(a.stats().failed,false);
 r.debug.onShaderError({getShaderSource:()=>"uniform float uOfficeArtQuality;"},{},{},{});await Promise.resolve();
 A.equal(a.stats().failed,true);A.equal(a.stats().materials,0);A.equal(a.stats().quality,0);A.equal(m.onBeforeCompile,prior);A.equal(m.customProgramCacheKey,priorKey);A.equal(fallback,1);a.setMode("high");A.equal(a.stats().quality,0);
});
test("original mode returns exact baseline lights and DPR; low device selects economy, high mode never adds DPR",()=>{
 const a=fresh();A.equal(a.automatic({cores:4,memory:8}),"economy");A.equal(a.automatic({cores:8,memory:8}),"balanced");
 const p={sun:1.84,sky:.89,exposure:1.03};a.setMode("original");A.equal(a.lighting("city",p,false),p);A.equal(a.pixelRatio(1.75),1.75);
 a.setMode("economy");A.equal(a.pixelRatio(1.75),1.25);A.ok(a.lighting("city",p,false).sun>p.sun);a.setMode("high");A.ok(a.pixelRatio(1.75)<=1.75);
});

test("High static mask reuses one texture, rebuilds only on layout stamp, Economy and resize-like repeats do no work, close releases it",()=>{
 let canvases=0,fills=0,draws=0;
 const doc={createElement(type){A.equal(type,"canvas");canvases++;const ctx={clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills++},drawImage(){draws++},save(){},restore(){},filter:"none"};return {width:0,height:0,getContext(){return ctx}}}};
 const api=fresh(doc),m=new THREE.MeshBasicMaterial({vertexColors:true}),obj=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),m),g=new THREE.Group();g.add(obj);
 api.decorate(m,"baked");let s=sample(m,"basic");api.setMode("economy");A.equal(api.setRoomShadow(THREE,[g],[6,5],"layout1"),false);A.equal(canvases,0);
 api.setMode("high");A.equal(canvases,2);A.equal(api.stats().textureAllocations,1);const tex=s.uniforms.uOfficeArtShadowMap.value;let disposed=0;tex.addEventListener("dispose",()=>disposed++);
 const before=fills;for(let i=0;i<200;i++)A.equal(api.setRoomShadow(THREE,[g],[6,5],"layout1"),false);
 A.equal(fills,before);A.equal(draws,2);A.equal(s.uniforms.uOfficeArtShadowMap.value,tex);
 obj.position.x=2;A.equal(api.setRoomShadow(THREE,[g],[6,5],"layout2"),true);A.ok(fills>before);A.equal(canvases,2);A.equal(draws,4);
 api.setMode("original");A.equal(s.uniforms.uOfficeArtHasShadow.value,0);api.setMode("high");A.equal(draws,4);
 api.clearRoomShadow();A.equal(disposed,1);A.equal(api.stats().textureAllocations,0);api.clearRoomShadow();A.equal(disposed,1);
 api.setRoomShadow(THREE,[g],[6,5],"layout3");A.equal(canvases,4);A.equal(api.stats().textureAllocations,1);api.clearRoomShadow();
});
test("Hall shadow hooks are confined to stable structural layout paths, software renderer bypasses texture",()=>{
 for(const root of ["atlas","atlas-pilot"]){
  const txt=fs.readFileSync(require.resolve("../"+root+"/room.mjs"),"utf8");
  A.match(txt,/if\(key!==layoutKey\)\{[\s\S]*?setRoomShadow\(T,\[\.\.\.items\.children\]/);
  A.match(txt,/dispose\(releaseContext=false\)[\s\S]*?clearRoomShadow\(\)/);
 }
 const hotel=fs.readFileSync(require.resolve("../hospitality-pilot/view.mjs"),"utf8");
 A.match(hotel,/artSignature!==artLayoutSignature/);A.match(hotel,/if\(!renderer.software\)globalThis.OfficeShaderArt.setRoomShadow/);
 A.match(hotel,/function dispose\(\)\{if\(dead\)return;dead=true;globalThis.OfficeShaderArt.clearRoomShadow/);
});

function fakeCinemaRenderer(options={}){
 let target=null,w=600,h=800,draws=0,disposes=0;
 const r={debug:{onShaderError:null},capabilities:{isWebGL2:!options.webgl1},extensions:{has:()=>true},info:{autoReset:true},autoClear:true,toneMappingExposure:1.1,
 render(scene,camera){draws++;const u=scene.children[0]?.material?.uniforms;if(u?.mobile)options.onComposite?.(u.mobile.value);if(options.failPass&&draws===options.failPass)throw Error('pass failed');},
 dispose(){disposes++;},getDrawingBufferSize(v){return v.set(w,h);},getRenderTarget(){return target;},
 setRenderTarget(t){target=t;},getScissorTest:()=>false,clear(){},
 getContext(){return {FRAMEBUFFER:1,FRAMEBUFFER_COMPLETE:2,checkFramebufferStatus:()=>options.badFramebuffer?0:2,getContextAttributes:()=>({premultipliedAlpha:true})}}};
 return {r,draws:()=>draws,disposes:()=>disposes,size:(x,y)=>{w=x;h=y;}};
}
test("Ultra alone adds three post passes outside upper office floors, preserves target and renderer state, releases and re-enters",()=>{
 const a=fresh(),f=fakeCinemaRenderer(),s=new THREE.Scene(),c=new THREE.PerspectiveCamera();
 a.guard(f.r,null,THREE);a.setMode("high");f.r.render(s,c);A.equal(f.draws(),1);A.equal(a.stats().extraPasses,0);
 a.setMode("ultra");f.r.render(s,c);A.equal(f.draws(),5);A.equal(a.stats().extraPasses,3);A.equal(a.stats().textureAllocations,4);
 A.equal(f.r.getRenderTarget(),null);A.equal(f.r.info.autoReset,true);A.equal(f.r.autoClear,true);
 f.size(700,500);f.r.render(s,c);A.equal(f.draws(),9);A.equal(a.stats().textureAllocations,4);
 a.setMode("balanced");A.equal(a.stats().textureAllocations,0);f.r.render(s,c);A.equal(f.draws(),10);
 a.setMode("ultra");f.r.render(s,c);A.equal(f.draws(),14);f.r.dispose();A.equal(a.stats().textureAllocations,0);A.equal(f.disposes(),1);
});
test("unsupported WebGL1, framebuffer failure and thrown pass fail closed without losing normal scene rendering",()=>{
 for(const option of [{webgl1:true},{badFramebuffer:true},{failPass:3}]){
  const a=fresh(),f=fakeCinemaRenderer(option),s=new THREE.Scene(),c=new THREE.OrthographicCamera();a.guard(f.r,null,THREE);a.setMode("ultra");f.r.render(s,c);
  A.equal(a.stats().extraPasses,0);A.equal(a.stats().textureAllocations,0);A.equal(f.r.getRenderTarget(),null);A.equal(f.r.autoClear,true);A.equal(f.r.info.autoReset,true);
  let d=f.draws();f.r.render(s,c);A.equal(f.draws(),d+1);
 }
});
test("cinematic shaders implement depth reconstruction, bounded AO and reflection raymarch and actual bloom",()=>{
 const a=fresh();A.match(a.cinemaShaders.composite,/inverseProjection\*vec4/);A.match(a.cinemaShaders.composite,/j<8/);A.match(a.cinemaShaders.composite,/j<12/);A.match(a.cinemaShaders.composite,/texture2D\(depthImage/);A.match(a.cinemaShaders.extract,/bright=smoothstep|float bright=/);A.match(a.cinemaShaders.blur,/direction\*vec2\(2\.4,2\.4\)/);
});

test("production quality preference is ordinary on clean phones and opt-in Ultra survives reload and hall entry",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},context={localStorage:storage,navigator:{userAgent:"iPhone",hardwareConcurrency:4}};
 const a=fresh(undefined,context);A.equal(a.stats().mode,"economy");A.equal(a.stats().extraPasses,0);
 A.equal(a.setMode("ultra"),true);A.equal(fresh(undefined,context).stats().mode,"ultra");
 const hall=fresh(undefined,context);A.equal(hall.stats().mode,"ultra");hall.setMode(hall.normalMode());A.equal(fresh(undefined,context).stats().mode,"economy");
 const desktop=fresh(undefined,{localStorage:storage,navigator:{hardwareConcurrency:12}});A.equal(desktop.stats().mode,"balanced");
});
test("unsupported Ultra falls back to ordinary immediately and persists normal across locations",()=>{
 for(const option of [{webgl1:true},{badFramebuffer:true},{failPass:3}]){
  const data=new Map(),context={localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},navigator:{userAgent:"iPhone",hardwareConcurrency:4}};
  const a=fresh(undefined,context),r=fakeCinemaRenderer(option).r;a.guard(r,null,THREE);a.setMode("ultra");
  r.render(new THREE.Scene(),new THREE.PerspectiveCamera());A.equal(a.stats().mode,"economy");A.equal(a.stats().cinemaFailed,true);A.equal(a.setMode("ultra"),false);A.equal(fresh(undefined,context).stats().mode,"economy");
 }
});
test("production graphics settings are owner-only, default Ultra, reset and fallback, with no preview routes",()=>{
 const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
 A.match(html,/id="officeGraphicsSettings"/);A.match(html,/id="settingGraphics"[^>]+aria-pressed="false"/);
 A.match(html,/function setGraphicsPreference\(next\)\{\s*if\(!graphicsOwnerAllowed\(\)\|\|!OfficeShaderArt\.setMode\(next,false\)\)/);
 A.match(html,/settingGraphics"\)\?\.addEventListener\("click"/);
 A.match(html,/settingsReset"\)\.addEventListener\("click",[^\n]*graphicsOwnerAllowed\(\)[^\n]*setGraphicsPreference\("ultra"\)/);
 A.doesNotMatch(html,/art-property\.html|art-comparison\.html|demo-authority\/local-preview/);
});

test("mobile Ultra uses a 30fps, up to 1.65 DPR, 1024 shadow budget and bounded ray samples; desktop preserves approved Ultra",()=>{
 for(const ua of ["iPhone","Android","Macintosh"]){
  const a=fresh(undefined,{navigator:{userAgent:ua,maxTouchPoints:5}});a.setMode("ultra");
  A.equal(a.mobileUltra(),true);A.equal(a.pixelRatio(2),1.65);A.equal(a.shadowResolution(),1024);A.equal(a.frameInterval(1000/60),1000/30);
  let stride;const r=fakeCinemaRenderer({onComposite:v=>stride=v}).r;a.guard(r,null,THREE);r.render(new THREE.Scene(),new THREE.PerspectiveCamera());A.equal(stride,1);
  a.setMode("balanced");A.equal(a.mobileUltra(),false);A.equal(a.frameInterval(1000/60),1000/60);A.equal(a.stats().extraPasses,0);
 }
 const a=fresh(undefined,{navigator:{userAgent:"Macintosh",maxTouchPoints:0}});a.setMode("ultra");A.equal(a.pixelRatio(2),1.8);A.equal(a.shadowResolution(),2048);A.equal(a.frameInterval(1000/60),1000/60);
 let stride;const r=fakeCinemaRenderer({onComposite:v=>stride=v}).r;a.guard(r,null,THREE);r.render(new THREE.Scene(),new THREE.PerspectiveCamera());A.equal(stride,0);
});
test("actual Office scheduler caps City draws on mobile Ultra, exits when hall opens, resumes without catch-up",()=>{
 const html=fs.readFileSync(require.resolve("../index.html"),"utf8"),code=html.slice(html.indexOf("function startThreeRenderLoop(){"),html.indexOf("const ACH_REWARDS="));
 for(const hz of [60,90,120]){
  const a=fresh(undefined,{navigator:{userAgent:"iPhone"}});a.setMode("ultra");
  let draws=0,hall=false,hidden=false,now=0,id=0,native=0,maxPending=0;const queue=new Map(),vblank=1000/hz;
  const add=(at,fn)=>{queue.set(++id,{at,fn});maxPending=Math.max(maxPending,queue.size);return id;};
  const app={OfficeShaderArt:a,window:{__officeAtlasSceneOpen:()=>hall},investigationPanel:null,threeRenderer:{},threeRenderLoopEnabled:false,threeContextLost:false,towerOverviewActive:true,floorPageActive:false,cityLowPower:false,
   document:{get hidden(){return hidden},body:{classList:{contains:()=>false}}},threeLastScheduledRenderAt:0,threeLastRafAt:0,threeRenderAccumulator:0,threeRenderRaf:0,threeRenderWakeTimer:0,threeRenderEpoch:0,threeLoopFailureCount:0,officePerf:{enabled:false},renderThreeScene(){draws++},performance:{now:()=>now},requestAnimationFrame(f){return add((Math.floor((now+.000001)/vblank)+1)*vblank,t=>{native++;f(t);})},cancelAnimationFrame(i){queue.delete(i)},setTimeout(fn,ms){return add(now+ms,fn)},clearTimeout(i){queue.delete(i)}};
  vm.createContext(app);vm.runInContext(code,app);
  const advance=to=>{while(queue.size){const [i,e]=[...queue].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(e.at>to+.000001)break;queue.delete(i);now=e.at;e.fn(now);}now=to;};
  app.startThreeRenderLoop();app.startThreeRenderLoop();advance(1000);A.ok(draws>=29&&draws<=31,{hz,draws});A.ok(native<=hz*.8,{hz,native});A.equal(maxPending,1);
  hall=true;app.stopThreeRenderLoop();const n=draws;app.startThreeRenderLoop();advance(2000);A.equal(draws,n);A.equal(queue.size,0);
  hall=false;app.startThreeRenderLoop();advance(2500);A.ok(draws-n>=14&&draws-n<=16,{hz,draws,n});
  hidden=true;advance(2600);A.equal(app.threeRenderLoopEnabled,false);A.equal(queue.size,0);
 }
});
test("both Atlas routes and hospitality apply the shared mobile frame gate",()=>{
 for(const k of ["atlas","atlas-pilot"]){
  const room=fs.readFileSync(require.resolve("../"+k+"/room.mjs"),"utf8");A.match(room,/frameInterval\?\.\(32\)/);A.match(room,/mobileUltra\?\.\(\)\|\|due/);A.match(room,/if\(dirty\|\|animate\|\|arrival>0\)nextMotion/);
 }
 const view=fs.readFileSync(require.resolve("../hospitality-pilot/view.mjs"),"utf8");A.match(view,/frameInterval\?\.\(renderer.software\?55:31\)/);
});
test("thermal hall module cache closure has only one URL for each changed dependency; stale helper is fail-safe",()=>{
 const path=require("node:path"),root=path.join(__dirname,".."),modules=["atlas","atlas-pilot","hospitality-pilot"].flatMap(d=>fs.readdirSync(path.join(root,d)).filter(x=>/\.(mjs|html)$/.test(x)).map(x=>path.join(root,d,x)));
 const refs=[];
 const re=/["'](\.{1,2}\/[^"'\s?]+\.(?:mjs|js|html))(?:\?v=([\w.-]+))?["']/g;
 for(const f of modules){const source=fs.readFileSync(f,"utf8");for(const m of source.matchAll(re))refs.push({from:f,to:path.resolve(path.dirname(f),m[1]),version:m[2]});}
 const thermal=new Map();for(const r of refs)if(["thermal82","barfix1","perf83","ultra7","property8","8","ultra8","ultra8-v9-softsun1"].includes(r.version)){if(thermal.has(r.to))A.equal(r.version,thermal.get(r.to));else thermal.set(r.to,r.version);}A.ok(thermal.size>=40);
 for(const r of refs)if(thermal.has(r.to))A.equal(r.version,thermal.get(r.to),r.from+" -> "+r.to);
 const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
 A.match(html,/office-shader-art\.js\?v=ultra8/);
 A.match(html,/atlas\/index\.html\?v=ultra8/);A.match(html,/atlas-pilot\/index\.html.{0,50}v=ultra8/);A.match(html,/hospitality-pilot\/index\.html.{0,50}v=ultra8/);
 A.match(html,/if\(globalThis\.OfficeShaderArt&&!OfficeShaderArt\.frameInterval\)OfficeShaderArt\.setMode\?\.\("balanced",false\)/);
});

test("V9 window shafts and floor patches reuse live directional packed-depth map, with night/VSM/atlas fallback",()=>{
 const a=fresh({documentElement:{dataset:{officeGraphics:"ultra8",officeShaderVersion:"9"}}});
 const floor=new THREE.Mesh(new THREE.BoxGeometry(8,.2,8),new THREE.MeshStandardMaterial()),group=new THREE.Group(),sun=new THREE.DirectionalLight();
 let originalCalls=0;const prior=()=>originalCalls++;floor.onBeforeRender=prior;
 const renderer={shadowMap:{enabled:true,type:THREE.PCFSoftShadowMap}};
 a.decorate(floor.material,"floor");const shader=sample(floor.material);
 const windows=[{axis:"z",center:2,width:1.6,bottom:.4,height:1.8}];
 sun.castShadow=true;a.registerOfficeFloor(THREE,floor,group,windows,8,0,[],sun);a.setOfficeFloorActive(true);
 const shaft=group.getObjectByName("OfficeUltraWindowShafts");A.ok(shaft.visible);
 const u=shaft.material.uniforms;
 A.equal(shader.uniforms.uShaftShadowMap,u.uShaftShadowMap);
 floor.onBeforeRender(renderer);A.equal(u.uShaftShadowReady.value,0);
 sun.shadow.map=new THREE.WebGLRenderTarget(32,32);floor.onBeforeRender(renderer);
 A.equal(originalCalls,2);A.equal(u.uShaftShadowReady.value,1);A.equal(u.uShaftShadowMap.value,sun.shadow.map.texture);A.equal(u.uShaftShadowProjection.value,sun.shadow.matrix);
 A.match(shaft.material.vertexShader,/modelMatrix\*vec4\(position,1\.\)/);
 A.match(shaft.material.fragmentShader,/light\*gain9\*officeSunVisibility/);
 A.match(shader.fragmentShader,/officeSunVisibility\(vOfficeArtWorld\+vec3/);
 renderer.shadowMap.type=THREE.VSMShadowMap;shaft.onBeforeRender(renderer);A.equal(u.uShaftShadowReady.value,0);
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;shaft.onBeforeRender(renderer);A.equal(u.uShaftShadowReady.value,1);
 a.setEvening(true);A.equal(shaft.visible,false);A.equal(u.uShaftShadowReady.value,0);
 a.clearOfficeFloor();A.equal(floor.onBeforeRender,prior);A.equal(u.uShaftShadowMap.value,null);A.ok(!group.getObjectByName("OfficeUltraWindowShafts"));
 a.setEvening(false);a.registerPropertyFloor(THREE,floor,group,{bounds:[-4,-4,8,8],lamps:[{x:-3,y:2,z:0,tx:-1,tz:0}],sun:null});a.setOfficeFloorActive(true);
 const lamp=group.getObjectByName("PropertyUltraSconceShafts");A.ok(lamp.visible);lamp.onBeforeRender(renderer);A.equal(u.uShaftShadowReady.value,0);
 a.clearOfficeFloor();sun.shadow.map.dispose();
});

test("V9 sun mask feathers once in alpha without allocating a render target or illuminating blocked depth",()=>{
 const patched=code.replace("return Object.freeze({v9,v9Stats","return Object.freeze({softenWindowMask,v9,v9Stats");
 const doc={documentElement:{dataset:{officeGraphics:"ultra8",officeShaderVersion:"9"}}};
 const box={module:{exports:{}},document:doc};vm.runInNewContext(patched,box);
 const a=box.module.exports,w=48,h=48,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w/2;x++)data[(y*w+x)*4+3]=255;
 let writes=0;a.softenWindowMask({width:w,height:h},{getImageData(){return {data}},putImageData(){writes++}});
 const alpha=x=>data[(24*w+x)*4+3];
 A.equal(writes,1);A.equal(alpha(2),255);A.equal(alpha(45),0);A.ok(alpha(22)>alpha(23)&&alpha(23)>alpha(24)&&alpha(24)>alpha(25)&&alpha(25)>0);
 A.match(code,/if\(depth>officeSunDepth\(p.xy\)\)return 0\./);
 A.match(code,/return texture2D\(uOfficeSunMap,uv\)\.a; \/\/ already softly filtered/);
});
