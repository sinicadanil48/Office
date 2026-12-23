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
 render(scene,camera){draws++;if(options.failPass&&draws===options.failPass)throw Error('pass failed');},
 dispose(){disposes++;},getDrawingBufferSize(v){return v.set(w,h);},getRenderTarget(){return target;},
 setRenderTarget(t){target=t;},getScissorTest:()=>false,clear(){},
 getContext(){return {FRAMEBUFFER:1,FRAMEBUFFER_COMPLETE:2,checkFramebufferStatus:()=>options.badFramebuffer?0:2,getContextAttributes:()=>({premultipliedAlpha:true})}}};
 return {r,draws:()=>draws,disposes:()=>disposes,size:(x,y)=>{w=x;h=y;}};
}
test("Ultra alone adds four actual render passes, preserves target and renderer state, releases and re-enters",()=>{
 const a=fresh(),f=fakeCinemaRenderer(),s=new THREE.Scene(),c=new THREE.PerspectiveCamera();
 a.guard(f.r,null,THREE);a.setMode("high");f.r.render(s,c);A.equal(f.draws(),1);A.equal(a.stats().extraPasses,0);
 a.setMode("ultra");f.r.render(s,c);A.equal(f.draws(),6);A.equal(a.stats().extraPasses,4);A.equal(a.stats().textureAllocations,4);
 A.equal(f.r.getRenderTarget(),null);A.equal(f.r.info.autoReset,true);A.equal(f.r.autoClear,true);
 f.size(700,500);f.r.render(s,c);A.equal(f.draws(),11);A.equal(a.stats().textureAllocations,4);
 a.setMode("balanced");A.equal(a.stats().textureAllocations,0);f.r.render(s,c);A.equal(f.draws(),12);
 a.setMode("ultra");f.r.render(s,c);A.equal(f.draws(),17);f.r.dispose();A.equal(a.stats().textureAllocations,0);A.equal(f.disposes(),1);
});
test("unsupported WebGL1, framebuffer failure and thrown pass fail closed without losing normal scene rendering",()=>{
 for(const option of [{webgl1:true},{badFramebuffer:true},{failPass:3}]){
  const a=fresh(),f=fakeCinemaRenderer(option),s=new THREE.Scene(),c=new THREE.OrthographicCamera();a.guard(f.r,null,THREE);a.setMode("ultra");f.r.render(s,c);
  A.equal(a.stats().extraPasses,0);A.equal(a.stats().textureAllocations,0);A.equal(f.r.getRenderTarget(),null);A.equal(f.r.autoClear,true);A.equal(f.r.info.autoReset,true);
  let d=f.draws();f.r.render(s,c);A.equal(f.draws(),d+1);
 }
});
test("cinematic shaders implement depth reconstruction, bounded AO and reflection raymarch and actual bloom",()=>{
 const a=fresh();A.match(a.cinemaShaders.composite,/inverseProjection\*vec4/);A.match(a.cinemaShaders.composite,/j<26/);A.match(a.cinemaShaders.composite,/j<12/);A.match(a.cinemaShaders.composite,/texture2D\(depthImage/);A.match(a.cinemaShaders.extract,/bright=smoothstep|float bright=/);A.match(a.cinemaShaders.blur,/direction\*3\.2307/);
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
test("production settings use visible toggle, persistent shader preference, reset and fallback, with no preview routes",()=>{
 const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
 A.match(html,/id="officeGraphicsSettings"/);A.match(html,/id="settingGraphics"[^>]+aria-pressed="false"/);
 A.match(html,/function setGraphicsPreference\(next\).*OfficeShaderArt\.setMode\(next\)/);
 A.match(html,/settingGraphics"\)\?\.addEventListener\("click"/);
 A.match(html,/settingsReset"\)\.addEventListener\("click",[^\n]*OfficeShaderArt\.normalMode/);
 A.doesNotMatch(html,/art-property\.html|art-comparison\.html|demo-authority\/local-preview/);
});
