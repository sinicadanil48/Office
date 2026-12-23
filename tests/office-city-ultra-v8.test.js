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
test("city rays reuse shadow, depth and blur passes, turn off indoors/evening and never allocate a new target",()=>{
 const {a}=fresh(),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),sun=new THREE.DirectionalLight();
 scene.name="fixture";scene.add(sun,sun.target);sun.position.set(-21,17,18);sun.target.position.set(0,0,6);sun.shadow.map=new THREE.WebGLRenderTarget(1024,1024);camera.position.set(15,18,22);camera.lookAt(0,2,0);camera.updateMatrixWorld(true);
 let ex,comp;
 const f=fake({callback({scene:s}){if(s===scene)return;const u=s.children[0]?.material?.uniforms;if(u?.cityShadow)ex=u;if(u?.cityArt)comp=u;}});
 a.guard(f.r,null,THREE);a.setCitySun(sun);a.setMode("ultra");
 f.r.render(scene,camera);A.equal(ex.cityDay.value,1);A.equal(ex.cityShadow.value,sun.shadow.map.texture);
 A.equal(comp.cityArt.value,1);A.equal(comp.cityDay.value,1);A.equal(a.stats().extraPasses,3);A.equal(f.counts().postDraws,3);
 A.ok(ex.cityLightDir.value.distanceTo(sun.position.clone().sub(sun.target.position).normalize())<1e-10);
 a.setEvening(true);f.r.render(scene,camera);A.equal(ex.cityDay.value,0);A.equal(ex.cityShadow.value,null);A.equal(comp.cityDay.value,0);A.equal(comp.cityArt.value,1);
 a.setEvening(false);a.setCitySun(null);f.r.render(scene,camera);A.equal(ex.cityDay.value,0);A.equal(comp.cityArt.value,0);A.equal(a.stats().cityShafts,false);
 a.setMode("balanced");A.equal(a.stats().textureAllocations,0);const n=f.counts().postDraws;f.r.render(scene,camera);A.equal(f.counts().postDraws,n);sun.shadow.dispose();f.r.dispose();
 A.match(code,/for\(int j=0;j<8;j\+\+\)/);A.match(code,/cityShadowMatrix/);A.match(html,/cityLowPower\?\(OfficeShaderArt.isUltra/);
});
