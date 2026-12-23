/* Office Shader Lab: analytic materials and opt-in cinematic multi-pass rendering. */
(function(root,factory){
 const common=typeof module==="object"&&module.exports;
 // The main document loads this file as a classic script; Atlas passive-income
 // later imports it as a module in the same realm. Keep the existing renderer's
 // uniforms, mirror state and wrapper attached to the same API. A child iframe
 // has its own global and initializes independently.
 if(!common&&root?.OfficeShaderArt?.guard&&root.OfficeShaderArt.stats)return;
 const api=factory(root);if(common)module.exports=api;if(root)root.OfficeShaderArt=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(root){
 "use strict";
 const levels={original:0,economy:.58,balanced:1,high:1.55,ultra:2.55};
 const profiles={glass:1.0,facade:.85,floor:.78,metal:.64,stone:.38,road:.40,prop:.52,furniture:.64,display:.80,baked:.5,floorBaked:.78,propertyFloor:.50,bakedNpcUltra:.50};
 const props=Object.keys(profiles),tracked=new Map(),renderers=new WeakSet();
 const key="office_shader_quality_v1";
 const supportedMode=m=>Object.hasOwn(levels,m);
 function automatic(device={}){
  if(device.reduced||Number(device.cores||8)<=4||Number(device.memory||8)<=4)return "economy";
  return "balanced";
 }
 const mobileDevice=/iPhone|iPad|iPod|Android/i.test(root.navigator?.userAgent||"")||(/Macintosh/i.test(root.navigator?.userAgent||"")&&Number(root.navigator?.maxTouchPoints||0)>1);
 const device=()=>({reduced:root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,cores:root.navigator?.hardwareConcurrency,memory:root.navigator?.deviceMemory,mobile:mobileDevice});
 // Only production entry points opt into forced V8. Standalone labs and
 // existing V7 fixtures retain their preference logic.
 // V9 is opt-in at document creation. The V8 program path is retained.
 const v9=root.document?.documentElement?.dataset?.shaderTest==="9"||root.document?.documentElement?.dataset?.officeShaderVersion==="9";
 const now=()=>root.performance?.now?.()||Date.now();
 let activeUntil=now()+4000,pressure=0,slow=0,stable=0,mirrorUpdates=0,shadowUpdates=0,mirrorEpoch=0;
 const busy=()=>now()<activeUntil;
 if(v9)for(const name of ["pointerdown","pointermove","keydown","wheel","resize","pageshow"])
  root.addEventListener?.(name,ev=>{if(name!=="pointermove"||ev.buttons)activeUntil=now()+4200;},{passive:true});
 function budget(s,t){
  // Use observed delivery, not blocking GPU readbacks. Ignore background tabs,
  // long pauses and shader warm-up. Animation remains independent of quality.
  const dt=t-s.previousFrame;s.previousFrame=t;
  if(!v9||!mobileDevice||root.document?.hidden||!Number.isFinite(dt)||dt<=0||dt>250){slow=stable=0;return;}
  if(dt>(pressure===2?55:pressure===1?50:45)){slow++;stable=0;}else if(dt<39){stable++;slow=Math.max(0,slow-1);}
  const next=slow>=14?Math.min(2,pressure+1):stable>=180?Math.max(0,pressure-1):pressure;
  if(next!==pressure){
   pressure=next;slow=stable=0;
   root.dispatchEvent?.(new Event("office:v9-budget"));
  }
 }
 function v9Stats(){return {v9,pressure,busy:busy(),shadowUpdates,mirrorUpdates,sunOcclusion:shaftUniforms.uShaftShadowReady.value===1};}
 function shadowChanged(){mirrorEpoch++;shadowUpdates++;}
 const publicV8=root.document?.documentElement?.dataset?.officeGraphics==="ultra8";
 // Full V9 is public after the world-transform fix was confirmed on iPhone.
 // The verified owner retains the quality switch and adaptive budgets.
 let mode=publicV8?"ultra":automatic(device()),failed=false,evening=false,cinemaFailed=false;
 const normalMode=()=>automatic(device());
 if(publicV8){
  // The host chooses only after verified owner authentication, or safe GPU
  // fallback. Child properties inherit the current host quality, never an old
  // guest's saved preference. Inaccessible parent means the public default.
  try{
   const host=root.parent!==root&&root.parent?.OfficeShaderArt;
   if(host?.isPublicV8?.())mode=host.isUltra()?"ultra":normalMode();
  }catch{}
 }else try{const saved=root.localStorage?.getItem(key);if(saved==="ultra")mode=saved;else if(saved==="balanced"||saved==="economy")mode=normalMode();}catch{}
 // Uniform objects are intentionally shared by compiled shaders. Quality and time-of-day
 // updates do not allocate a texture, rebuild a material, compile a new variant or start a frame.
 const uQuality={value:levels[mode]},uEvening={value:0},uTheme={value:0};
 const uRoom={value:new Float32Array([6.1,5.3,0,0])},uContacts={value:new Float32Array(48)};
 // Ultra V6: planar reflection of the active upper office floor, and
 // physically projected window lighting. The active mesh is explicitly
 // registered by Office; no guessing a floor from screen-space color.
 const uMirror={value:null},uMirrorReady={value:0},uMirrorMatrix={value:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])};
 const uSunMap={value:null},uSunReady={value:0},uSunBounds={value:new Float32Array([0,0,1,1])};
 const shaftUniforms={uShaftShadowMap:{value:null},uShaftShadowProjection:{value:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])},uShaftShadowReady:{value:0},uShaftShadowBias:{value:0},uShaftShadowTexel:{value:new Float32Array([1/896,1/896])}};
 // Three's PCF/PCFSoft shadow targets contain packed RGBA depth. Reuse
 // the directional light already drawn for furniture/actors; one depth tap
 // per shadow test, no shadow render, CPU readback or raycast.
 const shaftOcclusionGLSL=`
 uniform sampler2D uShaftShadowMap;
 uniform mat4 uShaftShadowProjection;
 uniform float uShaftShadowReady,uShaftShadowBias;
 uniform vec2 uShaftShadowTexel;
 float officeSunDepth(vec2 uv){
  return dot(texture2D(uShaftShadowMap,uv),vec4(1./16777216.,1./65536.,1./256.,1.)*(255./256.));
 }
 float officeSunVisibility(vec3 world){
  if(uShaftShadowReady<.5)return 1.;
  vec4 q=uShaftShadowProjection*vec4(world,1.);
  vec3 p=q.xyz/q.w;
  if(any(lessThanEqual(p,vec3(0.)))||any(greaterThanEqual(p,vec3(1.))))return 1.;
  float depth=p.z+uShaftShadowBias;
  // Never brighten a point inside a real shadow. Feather its lit-side
  // boundary only; the fixed depth map and ray geometry remain authoritative.
  if(depth>officeSunDepth(p.xy))return 0.;
  vec2 k=uShaftShadowTexel*2.35;
  float coverage=.25*(step(depth,officeSunDepth(p.xy+vec2(k.x,0.)))+
   step(depth,officeSunDepth(p.xy-vec2(k.x,0.)))+
   step(depth,officeSunDepth(p.xy+vec2(0.,k.y)))+
   step(depth,officeSunDepth(p.xy-vec2(0.,k.y))));
  return smoothstep(0.,1.,coverage);
 }
 `;
 const shaftVertex=`varying vec2 vBeam;varying vec3 vShaftWorld;void main(){vBeam=uv;vShaftWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 function clearShaftShadow(){shaftUniforms.uShaftShadowReady.value=0;shaftUniforms.uShaftShadowMap.value=null;}
 function updateShaftShadow(rec,renderer){
  const sun=rec.sun,shadow=sun?.shadow;
  if(!v9||rec!==officeFloor||!officeFloorActive||evening||!isUltra()||!sun?.castShadow||!renderer.shadowMap?.enabled||renderer.shadowMap.type===rec.T.VSMShadowMap||!shadow?.map?.texture||!shadow.matrix){clearShaftShadow();return;}
  shaftUniforms.uShaftShadowMap.value=shadow.map.texture;
  shaftUniforms.uShaftShadowProjection.value=shadow.matrix;
  shaftUniforms.uShaftShadowBias.value=Math.min(-.00035,shadow.bias||0);
  shaftUniforms.uShaftShadowTexel.value.set([1/Math.max(1,shadow.map.width),1/Math.max(1,shadow.map.height)]);
  shaftUniforms.uShaftShadowReady.value=1;
 }
 function bindShaftFloor(rec){
  if(!v9)return;
  shaftUniforms.uShaftShadowProjection.value=new rec.T.Matrix4();
  const prior=rec.floor.onBeforeRender;
  const hook=function(renderer,...args){prior?.call(this,renderer,...args);updateShaftShadow(rec,renderer);};
  rec.floor.onBeforeRender=hook;
  rec.restoreFloor=()=>{if(rec.floor.onBeforeRender===hook)rec.floor.onBeforeRender=prior;};
 }
 let officeFloor=null,officeFloorActive=false;
 // The actual city sun owns this reference; no additional light or shadow render.
 let citySun=null;const uCityArt={value:0};
 function setCitySun(light){citySun=light||null;uCityArt.value=citySun?1:0;}
 function resetMirror(){uMirrorReady.value=0;uMirror.value=null;}
 function releaseWindowMask(){uSunReady.value=0;uSunMap.value?.dispose?.();uSunMap.value=null;}
 function registerOfficeFloor(T,floor,group,windows,size,origin,exclusions=[],sun=null){
  clearOfficeFloor();
  if(!T||!floor||!group||!Number.isFinite(size)||size<=0)return false;
  const valid=(windows||[]).filter(w=>["x","z"].includes(w.axis)&&[w.center,w.width,w.bottom,w.height].every(Number.isFinite)&&w.width>.05&&w.height>.05);
  const rec={T,floor,group,windows:valid,size,origin:Number(origin)||0,exclusions,sun,beam:null};
  officeFloor=rec;bindShaftFloor(rec);uMirrorMatrix.value=new T.Matrix4();uSunBounds.value.set([rec.origin,rec.origin,size,size]);
  syncFloorArt();return true;
 }
 // Property halls use their true rectangular room bounds and a separate floor mesh.
 // Preserve the approved square penthouse path byte-for-byte below.
 function registerPropertyFloor(T,floor,group,options={}){
  clearOfficeFloor();
  const {bounds,windows=[],lamps=[],exclusions=[],sun=null}=options;
  if(!T||!floor||!group||!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||bounds[2]<=0||bounds[3]<=0)return false;
  officeFloor={T,floor,group,property:true,bounds,windows,lamps,exclusions,sun,beam:null,floorY:Number(options.floorY)||0};
  bindShaftFloor(officeFloor);uMirrorMatrix.value=new T.Matrix4();uSunBounds.value.set(bounds);
  syncFloorArt();return true;
 }
 // Projected sheets, one draw per room. Keep the bright core inside
 // the penumbra and fade both long edges without a full-screen light pass.
 const shaft9=shaftOcclusionGLSL+`varying vec2 vBeam;varying vec3 vShaftWorld;
 void main(){
  float s=vBeam.x,t=vBeam.y;
  float edge=smoothstep(.0,.43+t*.06,min(s,1.-s));
  float core=1.-smoothstep(.07,.49,abs(s-.47));
  float light=edge*(.42+.58*core)*mix(.08,1.,smoothstep(.0,.22,t))*(1.-smoothstep(.04,.96,t));
  gl_FragColor=vec4(mix(vec3(1.,.90,.69),vec3(1.,.67,.32),lamp9),light*gain9*officeSunVisibility(vShaftWorld));
 }`;
 // Soft window footprint is baked once on a layout change, not blurred
 // every render. Gaussian alpha only: geometry, model textures and UI stay crisp.
 function softenWindowMask(canvas,ctx){
  if(!v9||!ctx.getImageData||!ctx.putImageData)return;
  const w=canvas.width,h=canvas.height,im=ctx.getImageData(0,0,w,h);
  const a=im.data,tmp=new Float32Array(w*h),radius=9,sigma=4.0;
  const kernel=Array.from({length:radius*2+1},(_,i)=>Math.exp(-((i-radius)**2)/(2*sigma*sigma)));
  const sum=kernel.reduce((x,y)=>x+y,0);for(let i=0;i<kernel.length;i++)kernel[i]/=sum;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let v=0;for(let i=-radius;i<=radius;i++)v+=a[(y*w+Math.max(0,Math.min(w-1,x+i)))*4+3]*kernel[i+radius];
   tmp[y*w+x]=v;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let v=0;for(let i=-radius;i<=radius;i++)v+=tmp[Math.max(0,Math.min(h-1,y+i))*w+x]*kernel[i+radius];
   const p=(y*w+x)*4;a[p]=a[p+1]=a[p+2]=255;a[p+3]=Math.round(v);
  }
  ctx.putImageData(im,0,0);
 }
 function preparePropertyFloor(rec){
  const {T,group,bounds,windows,lamps}=rec,[x0,z0,w,d]=bounds;
  const positions=[],uvs=[],D=[1.58,-1,.49];
  function beam(a,b,qa,qb){for(const [v,u,t] of [[a,0,0],[b,1,0],[qb,1,1],[a,0,0],[qb,1,1],[qa,0,1]]){positions.push(...v);uvs.push(u,t);}}
  const ray=a=>[Math.min(x0+w,Math.max(x0,a[0]+a[1]*D[0])),rec.floorY+.012,Math.min(z0+d,Math.max(z0,a[2]+a[1]*D[2]))];
  for(const a of windows){
   // Four modeled west wall bays, split by their center mullion and horizontal rails.
   for(const y of [a.y0+(a.y1-a.y0)*.24,a.y0+(a.y1-a.y0)*.8]){
    const l=[a.x,y,a.z0+.012],r=[a.x,y,a.z1-.012];beam(l,r,ray(l),ray(r));
   }
  }
  // Atlas has no daylight: narrow warm spill from its actual wall sconces.
  for(const a of lamps){const l=[a.x,a.y,a.z-.16],r=[a.x+.16,a.y,a.z+.16],q1=[a.tx-.44,rec.floorY+.012,a.tz-.56],q2=[a.tx+.44,rec.floorY+.012,a.tz+.56];beam(l,r,q1,q2);}
  if(positions.length){const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:{uLamp:{value:lamps.length?1:0},...shaftUniforms},vertexShader:shaftVertex,
    fragmentShader:v9?"uniform float uLamp; const float gain9=.154;\n#define lamp9 uLamp\n"+shaft9:`uniform float uLamp;varying vec2 vBeam;void main(){float edge=smoothstep(0.,.20,vBeam.x)*smoothstep(0.,.20,1.-vBeam.x);float fade=pow(max(0.,1.-vBeam.y),.82);gl_FragColor=vec4(mix(vec3(1.,.90,.69),vec3(1.,.65,.23),uLamp),edge*fade*mix(.145,.065,uLamp));}`});
   const mesh=new T.Mesh(geo,mat);mesh.name=lamps.length?"PropertyUltraSconceShafts":"PropertyUltraWindowShafts";mesh.renderOrder=5;mesh.raycast=()=>{};mesh.visible=false;mesh.onBeforeRender=r=>updateShaftShadow(rec,r);group.add(mesh);rec.beam=mesh;}
  try{const c=root.document?.createElement("canvas");if(!c)return;c.width=c.height=192;const ctx=c.getContext("2d");if(!ctx)return;
   const uv=a=>[(a[0]-x0)*192/w,(a[2]-z0)*192/d];ctx.fillStyle="#fff";
   for(const a of windows){const q=[[a.x,a.y0,a.z0],[a.x,a.y0,a.z1],[a.x,a.y1,a.z1],[a.x,a.y1,a.z0]].map(p=>uv(ray(p)));ctx.beginPath();ctx.moveTo(...q[0]);for(let k=1;k<q.length;k++)ctx.lineTo(...q[k]);ctx.closePath();ctx.fill();}
   for(const a of lamps){const [x,y]=uv([a.tx,0,a.tz]);ctx.save();ctx.translate(x,y);ctx.scale(192*1.35/w,192*1.1/d);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,"rgba(255,255,255,.62)");g.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
   if(windows.length)softenWindowMask(c,ctx);
   const tex=new T.CanvasTexture(c);tex.flipY=false;tex.colorSpace=T.NoColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;uSunMap.value=tex;
  }catch{}
 }
 function prepareOfficeFloor(rec){
  if(!rec||rec.prepared)return;rec.prepared=true;if(rec.property){preparePropertyFloor(rec);return;}const {T,group,windows:valid,size}=rec;
  // Use one batched transparent mesh for window shafts, not one draw per pane.
  // Direction points from both exterior window banks into the real room.
  const positions=[],uvs=[],D=v9?[2.14,-1,1.15]:[1.85,-1,1.32];
  const push=(p,u,v)=>{positions.push(...p);uvs.push(u,v);};
  const ray=(p)=>[Math.min(size,Math.max(0,p[0]+p[1]*D[0])),.003,Math.min(size,Math.max(0,p[2]+p[1]*D[2]))];
  for(const w of valid){
   const half=w.width*.5-.045;if(half<=.015)continue;
   // Two real parallel sheets per window, soft across its width, fading
   // along the ray; depth testing keeps furniture silhouettes in front.
   for(const amount of (v9?[.47,.91]:[.32,.82])){
    const y=w.bottom+w.height*amount, a=w.axis==="z"?[w.center-half,y,.045]:[.045,y,w.center-half],
      b=w.axis==="z"?[w.center+half,y,.045]:[.045,y,w.center+half],qa=ray(a),qb=ray(b);
    push(a,0,0);push(b,1,0);push(qb,1,1);push(a,0,0);push(qb,1,1);push(qa,0,1);
   }
  }
  if(positions.length){
   const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
    uniforms:shaftUniforms,vertexShader:shaftVertex,
    fragmentShader:v9?"const float gain9=.265,lamp9=.0;"+shaft9:`varying vec2 vBeam;void main(){float edge=smoothstep(0.,.16,vBeam.x)*smoothstep(0.,.16,1.-vBeam.x);float fade=pow(max(0.,1.-vBeam.y),.72);gl_FragColor=vec4(1.,.88,.63,edge*fade*.19);}`});
   const beam=new T.Mesh(geo,mat);beam.name="OfficeUltraWindowShafts";beam.renderOrder=5;beam.raycast=()=>{};beam.castShadow=false;beam.receiveShadow=false;beam.visible=false;beam.onBeforeRender=r=>updateShaftShadow(rec,r);group.add(beam);rec.beam=beam;
  }
  // Rasterize the actual window geometry projected toward y=0 once per
  // floor rebuild. Unoccluded mask is modulated by Three shadowed irradiance.
  try{
   const canvas=root.document?.createElement("canvas");if(canvas){canvas.width=canvas.height=192;
    const c=canvas.getContext("2d");if(c){c.clearRect(0,0,192,192);c.fillStyle="#fff";const scale=192/size;
     const at=(w,along,y)=>{const a=w.axis==="z"?[along,y,.045]:[.045,y,along];return [(a[0]+a[1]*D[0])*scale,(a[2]+a[1]*D[2])*scale];};
     for(const w of valid){const l=w.center-w.width/2+.055,r=w.center+w.width/2-.055,bot=w.bottom+.04,top=w.bottom+w.height-.045;if(r<=l||top<=bot)continue;
      // Preserve actual middle rails and inner shadow from existing geometry.
      const cuts=w.width>1.65?[l,w.center-w.width*.25,w.center,w.center+w.width*.25,r]:w.width>1?[l,w.center,r]:[l,r];
      for(let i=0;i<cuts.length-1;i++){const a=cuts[i]+.024,b=cuts[i+1]-.024;if(b<=a)continue;const q=[at(w,a,bot),at(w,b,bot),at(w,b,top),at(w,a,top)];c.beginPath();c.moveTo(...q[0]);for(let k=1;k<q.length;k++)c.lineTo(...q[k]);c.closePath();c.fill();}
     }
     softenWindowMask(canvas,c);
     const tex=new T.CanvasTexture(canvas);tex.flipY=false;tex.colorSpace=T.NoColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;uSunMap.value=tex;
    }
   }
  }catch{}
 }
 function syncFloorArt(){
  const enabled=isUltra()&&officeFloorActive&&!!officeFloor;
  if(enabled)prepareOfficeFloor(officeFloor);
  if(officeFloor?.beam)officeFloor.beam.visible=enabled&&!evening;
  uSunReady.value=enabled&&!evening&&uSunMap.value?1:0;
  if(!enabled||evening)clearShaftShadow();
  if(!enabled){
   resetMirror();
   if(!isUltra()&&officeFloor?.prepared){
    const beam=officeFloor.beam;if(beam){beam.removeFromParent?.();beam.geometry?.dispose();beam.material?.dispose();}
    officeFloor.beam=null;officeFloor.prepared=false;releaseWindowMask();
   }
  }
 }
 function setOfficeFloorActive(active){if(officeFloorActive===!!active)return;officeFloorActive=!!active;syncFloorArt();}
 function clearOfficeFloor(){
  const beam=officeFloor?.beam;if(beam){beam.visible=false;beam.removeFromParent?.();beam.geometry?.dispose();beam.material?.dispose();}
  officeFloor?.restoreFloor?.();clearShaftShadow();officeFloor=null;officeFloorActive=false;releaseWindowMask();resetMirror();
 }
 const uShadowMap={value:null},uHasShadow={value:0};
 let shadowKey="",shadowResources=null,shadowInput=null;
 // Real static projected shadow mask, one reusable 192px alpha texture per
 // active hall renderer. Draw actual mesh triangles onto the floor plane at
 // layout changes only. This is a fixed directional shadow approximation,
 // not SSR and not a per-frame camera render. The low/economy path never
 // samples it, and no dynamic NPC is included.
 function clearRoomShadow(){
  shadowInput=null;shadowKey="";uHasShadow.value=0;uShadowMap.value=null;
  shadowResources?.texture.dispose();shadowResources=null;
 }
 function setRoomShadow(T,objects,bounds,stamp){
  if(!T||!Array.isArray(objects))return false;
  shadowInput={T,objects,bounds,stamp};
  if((mode!=="high"&&mode!=="ultra")||failed){uHasShadow.value=0;return false;}
  if(stamp===shadowKey&&shadowResources){uHasShadow.value=1;return false;}
  const doc=root.document;if(!doc?.createElement)return false;
  const halfX=Math.max(1,Number(bounds?.[0])||6.1),halfZ=Math.max(1,Number(bounds?.[1])||5.3);
  try{
   if(!shadowResources){
    const mask=doc.createElement("canvas"),blur=doc.createElement("canvas");mask.width=mask.height=blur.width=blur.height=192;
    const c=mask.getContext("2d"),b=blur.getContext("2d");if(!c||!b)return false;
    const texture=new T.CanvasTexture(blur);texture.flipY=false;texture.colorSpace=T.NoColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;
    shadowResources={mask,blur,c,b,texture};
   }
   const {mask,blur,c,b,texture}=shadowResources,N=mask.width;
   c.clearRect(0,0,N,N);c.fillStyle="#fff";const v=new T.Vector3(),xy=[0,0,0,0,0,0];
   let remaining=40000;
   for(const rootObject of objects){
    rootObject?.updateWorldMatrix?.(true,true);
    rootObject?.traverse?.(m=>{
     if(remaining<=0||!m.isMesh||!m.visible||m.material?.map||m.material?.transparent)return;
     const a=m.geometry?.attributes?.position,index=m.geometry?.index;if(!a)return;
     const count=index?.count||a.count,step=Math.max(1,Math.ceil(count/3/Math.max(1,remaining)));
     c.beginPath();
     for(let i=0;i+2<count&&remaining>0;i+=3*step){
      for(let j=0;j<3;j++){
       v.fromBufferAttribute(a,index?index.getX(i+j):i+j).applyMatrix4(m.matrixWorld);
       xy[j*2]=(v.x+Math.max(0,v.y)*.65+halfX)/(2*halfX)*N;
       xy[j*2+1]=(v.z+Math.max(0,v.y)*.40+halfZ)/(2*halfZ)*N;
      }
      const cross=(xy[2]-xy[0])*(xy[5]-xy[1])-(xy[3]-xy[1])*(xy[4]-xy[0]);c.moveTo(xy[0],xy[1]);if(cross>=0){c.lineTo(xy[2],xy[3]);c.lineTo(xy[4],xy[5]);}else{c.lineTo(xy[4],xy[5]);c.lineTo(xy[2],xy[3]);}c.closePath();remaining--;
     }
     c.fill();
    });
   }
   b.clearRect(0,0,N,N);
   b.save();b.globalAlpha=.78;if("filter" in b)b.filter="blur(2px)";b.drawImage(mask,0,0);b.restore();
   b.save();b.globalAlpha=.44;if("filter" in b)b.filter="blur(.6px)";b.drawImage(mask,0,0);b.restore();
   texture.needsUpdate=true;uShadowMap.value=texture;uHasShadow.value=1;shadowKey=stamp;return true;
  }catch{uHasShadow.value=0;return false;}
 }
 let roomKey="";
 // Bounded static layout approximation, written only on a structural change.
 // Each point is x/z, radial footprint, and contact opacity. No render targets.
 function setRoom(theme,points=[],bounds=[6.1,5.3]){
  const t=theme==="cafe"?1:theme==="hotel"?2:theme==="atlas"?3:0;
  const valid=points.filter(p=>Array.isArray(p)&&p.length>=3&&p.slice(0,3).every(Number.isFinite)&&p[2]>0).slice(0,12);
  const x=Math.max(1,Math.min(30,Number(bounds[0])||6.1)),z=Math.max(1,Math.min(30,Number(bounds[1])||5.3));
  const next=JSON.stringify([t,x,z,valid]);if(next===roomKey)return false;roomKey=next;
  uTheme.value=t;uRoom.value.set([x,z,0,0]);uContacts.value.fill(0);
  valid.forEach((v,i)=>uContacts.value.set([v[0],v[1],Math.min(4,v[2]),Math.min(1,Math.max(0,Number(v[3])||.8))],i*4));
  return true;
 }
 function setMode(next,persist=true){
  if(!supportedMode(next)||(next==="ultra"&&(failed||cinemaFailed)))return false;
  if(mode==="ultra"&&next!=="ultra")for(const state of [...cinemaStates])releaseCinema(state);
  mode=next;uQuality.value=failed?0:levels[next];syncFloorArt();if((mode==="high"||mode==="ultra")&&shadowInput)setRoomShadow(shadowInput.T,shadowInput.objects,shadowInput.bounds,shadowInput.stamp);else uHasShadow.value=0;
  if(persist&&!publicV8)try{root.localStorage?.setItem(key,next);}catch{}
  return true;
 }
 function setEvening(value){evening=!!value;uEvening.value=evening?1:0;syncFloorArt();}
 function isUltra(){return mode==="ultra"&&!failed&&!cinemaFailed;}
 function mobileUltra(){return isUltra()&&mobileDevice;}
 function pixelRatio(base){if(v9&&isUltra())return Math.min(base,mobileDevice?[1.56,1.42,1.28][pressure]:1.75);if(mode==="original"||failed)return base;const d=device();return mode==="ultra"?Math.min(base,d.mobile?(Number(d.cores||8)<=4||Number(d.memory||8)<=4?1.45:1.65):1.8):Math.min(base,mode==="economy"?1.25:d.mobile?1.65:2);}
 function shadowResolution(){if(v9&&isUltra())return mobileDevice?896:1536;return isUltra()&&!mobileDevice?2048:1024;}
 // Human input is not a motion detector: NPCs keep walking when nobody
 // touches the screen. Never throttle the visible animation clock to save GPU
 // work; adapt render resolution and the auxiliary reflection/shadow passes.
 function frameInterval(base){if(v9&&isUltra())return mobileDevice?Math.max(base,1000/30):base;return mobileUltra()?Math.max(base,1000/30):base;}
 function lighting(scene,old,dusk){
  const q=failed?0:levels[mode],k=Math.min(q,1.1);if(!k)return old;
  if(v9&&isUltra()){
   if(scene==="city")return {...old,sun:old.sun*(dusk?1.21:1.37),sky:old.sky*(dusk?.85:.62),exposure:dusk?1.01:.985,sunColor:dusk?0xb5caff:0xffdfb3,skyColor:dusk?0x7895cb:0xaccff9,ground:0xae927c};
   return {...old,keyI:old.keyI*1.32,ambientI:old.ambientI*.65,fillI:old.fillI*.91,key:dusk?0xffc28d:0xffe7c5,fill:dusk?0x869ee6:0xaed4ff,ambient:dusk?0xefbd9a:0xc5dbff};
  }
  if(mode==="ultra"){
   if(scene==="city")return {...old,sun:old.sun*(dusk?1.32:1.48),sky:old.sky*(dusk?.77:.67),exposure:dusk?1.02:1.01,sunColor:dusk?0xb7d3ff:0xffe2b3,skyColor:dusk?0x718ab8:0xb8d8ff,ground:dusk?0x796c83:0xb4a28d};
   return {...old,keyI:old.keyI*1.12,ambientI:old.ambientI*.78,fillI:old.fillI*.91,key:dusk?0xffd0a4:0xffead1,fill:dusk?0x9eb7ed:0xc5deff};
  }
  const high=Math.min(1.7,Math.max(0,(q-.58)/.97));
  if(scene==="city")return {...old,sun:old.sun*(1+.11*k+.33*high),sky:old.sky*(1-.09*k-.27*high),exposure:old.exposure*(1-.025*k-.04*high),sunColor:dusk?0xffaa72:0xffddb5,skyColor:dusk?0x627bbd:0xb8d8ff,ground:dusk?0x776380:0xd9b7a3};
  return {...old,keyI:old.keyI*(1+.09*k+.28*high),ambientI:old.ambientI*(1-.10*k-.29*high),fillI:old.fillI*(1+.12*k+.12*high),key:dusk?0xffad6b:0xffe1b4,fill:dusk?0x769fff:0xa3ceff};
 }
 const common="uniform float uOfficeArtQuality;\nuniform float uCityArt;\nuniform float uOfficeArtEvening;\nuniform float uOfficeArtTheme;\nuniform vec4 uOfficeArtRoom;\nuniform vec4 uOfficeArtContacts[12];\nuniform sampler2D uOfficeArtShadowMap;\nuniform float uOfficeArtHasShadow;\nuniform sampler2D uOfficeMirror;\nuniform float uOfficeMirrorReady;\nuniform mat4 uOfficeMirrorMatrix;\nuniform sampler2D uOfficeSunMap;\nuniform float uOfficeSunReady;\nuniform vec4 uOfficeSunBounds;\nvarying vec3 vOfficeArtWorld;\n";
 const worldVertex=`
  vec4 officeArtWorld=vec4(transformed,1.0);
  #ifdef USE_INSTANCING
   officeArtWorld=instanceMatrix*officeArtWorld;
  #endif
  vOfficeArtWorld=(modelMatrix*officeArtWorld).xyz;
 `;
 // Use Standard/Physical shader's available view-space normal and vViewPosition.
 // The result modulates existing illumination; alpha, original maps, depth, shadow,
 // skinning, transmission and tone mapping stay unchanged. No sampling or extra lights.
 function fragment(profile){
  const strength=profiles[profile].toFixed(2),onlyUltra=profile==="floorBaked"||profile==="bakedNpcUltra";
  if(profile==="baked"||profile==="floorBaked"||profile==="propertyFloor"||profile==="bakedNpcUltra")return `
  if(uOfficeArtQuality>2.0){
   // Directional area-light approximation on actual geometry. Existing vertex
   // color supplies albedo; no screen-aligned tint or stripes.
   vec3 n=vec3(0.,1.,0.);
   #if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
    vec3 dx=dFdx(vOfficeArtWorld),dy=dFdy(vOfficeArtWorld);
    vec3 raw=cross(dx,dy);n=raw/max(length(raw),.00001);
   #endif
   if(!gl_FrontFacing)n=-n;
   vec3 position=vOfficeArtWorld;
   vec3 v=isOrthographic?normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)):normalize(cameraPosition-position);
   vec3 l=normalize(vec3(-.72,.92,-.38)),h=normalize(l+v);
   float ndl=max(0.,dot(n,l)),ndv=clamp(dot(n,v),0.,1.);
   float fres=pow(1.-ndv,4.);
   float floorMask=smoothstep(.72,.96,n.y)*(1.-smoothstep(.055,.25,abs(position.y)));
   float contact=0.,pool=0.,localLamp=0.;
   if(floorMask>.01){
    for(int j=0;j<12;j++){vec4 c=uOfficeArtContacts[j];if(c.z>.02){
      float d=length((position.xz-c.xy)*vec2(.94,1.08));
      contact=max(contact,c.w*(1.-smoothstep(c.z*.32,c.z*1.16,d)));
      pool=max(pool,1.-smoothstep(c.z*.4,c.z*1.75,d));
    }}
    if(uOfficeArtHasShadow>.5){
     vec2 uv=position.xz/(2.*uOfficeArtRoom.xy)+.5;
     if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))contact=max(contact,texture2D(uOfficeArtShadowMap,uv).a*.90);
    }
   }
   vec3 albedo=max(outgoingLight,vec3(0.));
   float lum=dot(albedo,vec3(.2126,.7152,.0722));
   float gold=smoothstep(.045,.20,albedo.r-albedo.b)*smoothstep(.08,.38,albedo.r);
   float dark=1.-smoothstep(.035,.22,lum);
   float polish=clamp(.17+.37*gold+.25*floorMask-.13*dark,.06,.65);
   vec3 sky=vec3(.52,.70,.94),warm=vec3(1.13,1.03,.86);
   float key=1.22,ambient=.35;
   if(uOfficeArtTheme>2.5){sky=vec3(.37,.40,.73);warm=vec3(1.36,.91,.53);key=.90;ambient=.29;}
   else if(uOfficeArtTheme>1.5){sky=vec3(.50,.62,.91);warm=vec3(1.24,1.03,.76);key=.98;ambient=.29;}
   if(uOfficeArtTheme>1.5){
    // Lamp positions derive from installed rooms or gaming stations.
    // Max of the nearest actual pools keeps the energy bounded with a full hall.
    for(int j=0;j<12;j++){ vec4 c=uOfficeArtContacts[j];if(c.z>.02){
      vec3 lamp=uOfficeArtTheme<2.5?vec3(c.x+1.19,1.48,c.y-.91):vec3(c.x,1.68,c.y);
      vec3 delta=lamp-position;float d=length(delta);
      float facing=max(.14,dot(n,delta/max(d,.01)));
      float atten=(1.-smoothstep(.15,uOfficeArtTheme<2.5?2.45:3.2,d));
      localLamp=max(localLamp,facing*atten*atten);
    }}
   }
   // Occlusion belongs to the actual floor contact and projected model mask.
   float visibility=1.-floorMask*contact*.64;
   vec3 bounced=albedo*(sky*ambient+warm*key*(.12+.88*ndl)*visibility);
   // Window-bank light patches are in world space, softened at the edges;
   // only hit the actual floor receiver and are occluded by furniture.
   if(uOfficeArtTheme<1.5){
    float windowAxis=position.x+.48*position.z;
    float windowBand=smoothstep(.25,.42,abs(sin(windowAxis*1.12)));
    float spread=1.-smoothstep(.3,5.9,position.x+.32*position.z+1.7);
    bounced*=1.-floorMask*spread*(1.-windowBand)*.18*${profile==="propertyFloor"?"(uOfficeSunReady>.5?0.:1.)":"1."};
    bounced+=albedo*vec3(1.06,.87,.61)*floorMask*windowBand*spread*visibility*.83*${profile==="propertyFloor"?"(uOfficeSunReady>.5?0.:1.)":"1."};
   }
   else if(uOfficeArtTheme<2.5)bounced+=vec3(.35,.19,.075)*localLamp*(.35+.65*lum)+albedo*warm*localLamp*.70;
   else bounced+=vec3(.50,.21,.045)*localLamp*(.28+.72*lum)+albedo*warm*localLamp*1.08;
   vec3 reflection=reflect(-v,n);
   float bank=pow(max(0.,dot(reflection,normalize(vec3(-.68,.64,.34)))),10.);
   float highlight=pow(max(0.,dot(n,h)),mix(12.,44.,polish));
   vec3 specColor=mix(vec3(.94,.97,1.),vec3(1.,.55,.18),gold);
   bounced+=specColor*(highlight*.62+bank*.27+fres*.095)*polish*visibility;
   // Soft localized bounce from the genuine furniture/lighting layout.
   bounced+=albedo*warm*floorMask*pool*.19*visibility;
   if(uOfficeArtTheme>2.5){bounced=mix(bounced,bounced*vec3(.69,.75,.93),floorMask);bounced+=warm*floorMask*pool*.039*visibility;}
   float detail=sin(position.x*39.+position.z*19.)*sin(position.z*43.-position.x*11.);
   float aa=0.;
   #if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
    aa=1.-smoothstep(.16,.55,fwidth(position.x)*39.+fwidth(position.z)*43.);
   #endif
   bounced*=1.+detail*.024*floorMask*aa;
   bounced*=1.-floorMask*contact*.40;
   // Keep bright lamp and screen vertex colors rich without blowing out white textiles.
   float lamp=smoothstep(.55,1.12,lum);
   float emissiveWarm=smoothstep(.10,.35,albedo.r-albedo.b)*lamp;
   outgoingLight=mix(bounced,max(bounced,albedo*1.15),lamp*.70)+albedo*emissiveWarm*(uOfficeArtTheme>2.5?.7:.17);
   ${profile==="floorBaked"||profile==="propertyFloor"?`
   vec2 fuv=(position.xz-uOfficeSunBounds.xy)/uOfficeSunBounds.zw;
   if(floorMask>.05 && all(greaterThanEqual(fuv,vec2(0.))) && all(lessThanEqual(fuv,vec2(1.)))){
    if(uOfficeSunReady>.5){float mask=texture2D(uOfficeSunMap,fuv).a;
     vec3 tone=uOfficeArtTheme>2.5?vec3(.69,.34,.11):vec3(.98,.77,.44);
     outgoingLight+=albedo*tone*mask*visibility*(uOfficeArtTheme>2.5?.54:1.04);}
    if(uOfficeMirrorReady>.5){vec4 rpos=uOfficeMirrorMatrix*vec4(position,1.);vec2 uv=rpos.xy/max(.00001,rpos.w)*.5+.5;
     if(all(greaterThanEqual(uv,vec2(.01)))&&all(lessThanEqual(uv,vec2(.99)))){vec4 rcol=texture2D(uOfficeMirror,uv);float edge=smoothstep(.0,.11,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      // Atlas' central runner is cloth; reflect only the polished marble edge.
      float stone=uOfficeArtTheme>2.5?smoothstep(1.50,1.72,abs(position.x)):1.;
      float gloss=(uOfficeArtTheme>2.5?.12:uOfficeArtTheme>1.5?.20:.13)+.10*fres;
      outgoingLight=mix(outgoingLight,rcol.rgb*.78+outgoingLight*.22,gloss*rcol.a*edge*stone*floorMask);}
    }
   }`:""}
  }else if(uOfficeArtQuality>0.0 && ${onlyUltra?"false":"true"}){
   float q=min(uOfficeArtQuality,2.55);
   float cinematic=smoothstep(1.55,2.55,q);
   float lift=smoothstep(0.0,3.8,vOfficeArtWorld.y);
   vec3 tint=mix(vec3(.91,.97,1.08),vec3(1.09,1.00,.91),lift);
   outgoingLight*=mix(vec3(1.0),tint,.50*min(q,1.55));
   outgoingLight+=outgoingLight*.055*min(q,1.55)*lift;
   // High uses a real geometric normal reconstructed from world derivatives.
   // ES2 without OES derivatives falls back to the same analytic room pool.
   float rich=smoothstep(.57,1.55,q);
   if(rich>.001){
    vec3 n=vec3(0.,1.,0.);
    #if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
     vec3 dx=dFdx(vOfficeArtWorld),dy=dFdy(vOfficeArtWorld);
     vec3 raw=cross(dx,dy);n=raw/max(length(raw),.00001);
     if(!gl_FrontFacing)n=-n;
    #endif
    vec3 lightDir=normalize(vec3(-.72,.92,-.38));
    vec3 viewDir=isOrthographic?normalize(vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)):normalize(cameraPosition-vOfficeArtWorld);
    float ndl=clamp(dot(n,lightDir),0.,1.),nv=clamp(abs(dot(n,viewDir)),0.,1.);
    float fres=1.-nv;fres=fres*fres*fres;
    float spec=pow(max(0.,dot(n,normalize(lightDir+viewDir))),18.);
    float up=smoothstep(.2,.82,n.y);
    float roomFloor=up*(1.-smoothstep(.06,.55,abs(vOfficeArtWorld.y)));
    vec2 pos=vOfficeArtWorld.xz;
    float edge=min(uOfficeArtRoom.x-abs(pos.x),uOfficeArtRoom.y-abs(pos.y));
    float corner=1.-smoothstep(.04,1.25,max(0.,edge));
    float contact=0.,lightPool=0.,lampGlow=0.;
    if(uOfficeArtTheme>1.5&&uOfficeArtTheme<2.5){
     // Bedside lamps are part of the actual room model at (+1.19,-.91).
     for(int j=0;j<12;j++){vec4 c=uOfficeArtContacts[j];if(c.z>.02){
      vec3 lamp=vec3(c.x+1.19,1.48,c.y-.91),d=lamp-vOfficeArtWorld;
      float dist=length(d);float facing=max(.22,dot(n,d/max(dist,.01)));
      lampGlow=max(lampGlow,(1.-smoothstep(.20,2.1,dist))*facing);
     }}
    }
    if(roomFloor>.025 && uOfficeArtTheme>.5){
     for(int j=0;j<12;j++){
      vec4 c=uOfficeArtContacts[j];
      if(c.z>.02){
       // Close soft contact and a directional penumbra cast away from the warm key.
       vec2 delta=pos-c.xy;
       float core=1.-smoothstep(c.z*.34,c.z*1.13,length(delta));
       vec2 shifted=delta-vec2(.83,.47)*c.z;
       float shadow=1.-smoothstep(c.z*.49,c.z*1.66,length(shifted*vec2(.68,1.22)));
       contact=max(contact,c.w*max(.83*core,.68*shadow));
       lightPool=max(lightPool,1.-smoothstep(c.z*.50,c.z*2.00,length(delta)));
      }
     }
    }
    float pool=.5+.5*cos(pos.x*.51+pos.y*.25);
    pool=smoothstep(.08,.98,pool);
    vec3 warm=vec3(1.26,.94,.64),cool=vec3(.54,.70,1.06);
    if(uOfficeArtTheme>1.5){warm=vec3(1.17,.92,.72);cool=vec3(.48,.66,.94);}
    if(uOfficeArtTheme>2.5){warm=vec3(1.40,.88,.47);cool=vec3(.56,.52,.89);}
    vec3 directional=mix(cool,warm,ndl);
    float falloff=.64+.36*pool;
    float castShadow=0.;
    if(uOfficeArtHasShadow>.5 && roomFloor>.025){
     vec2 suv=(pos+uOfficeArtRoom.xy)/(2.*uOfficeArtRoom.xy);
     if(all(greaterThanEqual(suv,vec2(0.)))&&all(lessThanEqual(suv,vec2(1.))))castShadow=texture2D(uOfficeArtShadowMap,suv).a;
    }
    float ao=1.-clamp(max(contact*.74,castShadow*.72)+corner*(.26+.23*roomFloor),0.,.86);
    vec3 base=outgoingLight*directional*falloff*mix(ao,ao*ao,cinematic*.75);
    // Large window-bank pools rather than uniform brightness: the cafe has
    // warm midday window shafts; the hotel warm pools; Atlas dark gold pools.
    float beamAxis=pos.x+.56*pos.y;
    float windowBand=smoothstep(.22,.38,.5+.5*cos(beamAxis*1.42));
    float reach=1.-smoothstep(1.0,5.6,pos.x+.52*pos.y+1.6);
    float dayShaft=windowBand*reach*(1.-max(contact,castShadow))*roomFloor;
    if(uOfficeArtTheme<1.5)base+=vec3(.34,.20,.085)*(1.+cinematic*1.3)*dayShaft*(.55+.45*pool);
    else if(uOfficeArtTheme<2.5){base+=vec3(.18,.115,.055)*roomFloor*lightPool*(1.-max(contact,castShadow));base+=vec3(.32,.18,.065)*(1.+cinematic*2.1)*lampGlow*(.32+.68*min(1.,dot(outgoingLight,vec3(.2126,.7152,.0722))));}
    else base+=vec3(.085,.044,.032)*(1.+cinematic*4.5)*roomFloor*lightPool*(1.-max(contact,castShadow));
    // Palette-aware sheen: lit/brass/stone surfaces catch a highlight,
    // darker fabrics remain mostly diffuse. Analytic light-bank stripes on floors.
    float lum=dot(outgoingLight,vec3(.2126,.7152,.0722));
    float glossy=smoothstep(.12,.75,lum);
    float stripe=smoothstep(.67,.93,.5+.5*cos(pos.x*.76+pos.y*.21));
    vec3 refl=mix(cool,warm,.6+.4*pool);
    base+=refl*(.045+.21*glossy)*(1.+cinematic*(uOfficeArtTheme>2.5?3.5:1.55))*spec;
    if(cinematic>.0){float gold=smoothstep(.38,.78,outgoingLight.r)*smoothstep(.07,.20,outgoingLight.r-outgoingLight.b);base+=vec3(.55,.28,.045)*gold*cinematic*(.30+.7*ndl)*(uOfficeArtTheme>2.5?1.:.44);}
    base+=refl*(.035+.095*glossy)*fres;
    base+=warm*roomFloor*(.025+.06*stripe)*pool*(1.-contact)*(.4+.6*glossy);
    float grain=sin(pos.x*39.+sin(pos.y*14.));
    base*=1.+grain*.022*roomFloor;
    outgoingLight=mix(outgoingLight,base,rich);
   }
  }`;
  return `
  if(uOfficeArtQuality>2.0){
   vec3 v=normalize(vViewPosition),n=normalize(normal);
   float ndv=clamp(dot(v,n),0.,1.),f=pow(1.-ndv,5.);
   vec3 reflected=inverseTransformDirection(reflect(-v,n),viewMatrix);
   float horizon=exp(-abs(reflected.y+.035)*5.5);
   float up=smoothstep(-.19,.84,reflected.y);
   vec3 zenith=mix(vec3(.18,.37,.69),vec3(.035,.09,.22),uOfficeArtEvening);
   vec3 skyline=mix(vec3(.85,.91,1.),vec3(.34,.45,.65),uOfficeArtEvening);
   vec3 ground=mix(vec3(.17,.18,.20),vec3(.035,.045,.075),uOfficeArtEvening);
   vec3 env=mix(ground,mix(skyline,zenith,up),smoothstep(-.28,.13,reflected.y));
   float bank=pow(max(dot(reflected,normalize(vec3(-.70,.57,.34))),0.),14.);
   vec3 sun=mix(vec3(1.,.92,.74),vec3(.48,.65,1.),uOfficeArtEvening);
   float rough=clamp(roughnessFactor,.04,1.);
   float glaze=(1.-rough)*(1.-rough);
   ${profile==="glass"||profile==="facade"?
   `outgoingLight=outgoingLight*.78+env*(.16+.62*f)*(.45+.55*glaze)+sun*(bank*.45+horizon*.055);
    if(uCityArt>.5){
     // Reflection of a directional skyline and sun, resolving to broad low-frequency
     // bands rather than aliasing at long distance. Not painted screen-fixed stripes.
     float az=atan(reflected.z,reflected.x);
     float skylineHeight=.07+.14*(.5+.5*sin(az*13.))* (.65+.35*sin(az*5.));
     float building=(1.-smoothstep(skylineHeight-.05,skylineHeight+.03,reflected.y))*smoothstep(-.40,-.12,reflected.y);
     float pane=pow(max(0.,dot(reflected,normalize(vec3(-21.,17.,12.)))),34.);
     vec3 reflectCity=mix(vec3(.045,.09,.13),vec3(.26,.46,.70),smoothstep(-.18,.24,reflected.y));
     reflectCity=mix(reflectCity,vec3(.08,.15,.22),building*.65);
     outgoingLight=mix(outgoingLight*.72,reflectCity+sun*pane*2.15,(.27+.34*f)*glaze);
     float citySunFacing=max(0.,dot(inverseTransformDirection(n,viewMatrix),normalize(vec3(-21.,17.,12.))));
     outgoingLight+=sun*(pane*.60+citySunFacing*(.09+.13*f)*glaze)*(1.-uOfficeArtEvening);
    }`:
   profile==="floor"||profile==="road"?
   `float plane=max(0.,inverseTransformDirection(n,viewMatrix).y);
   outgoingLight+=env*plane*(.012+.18*f)*(.2+.8*glaze)+sun*plane*bank*.09*glaze;
   ${profile==="floor"?`
   if(uOfficeMirrorReady>.5 && plane>.65 && abs(vOfficeArtWorld.y)<.035 && all(greaterThanEqual(vOfficeArtWorld.xz,uOfficeSunBounds.xy-vec2(.24)))&&all(lessThanEqual(vOfficeArtWorld.xz,uOfficeSunBounds.xy+uOfficeSunBounds.zw+vec2(.24)))){
    vec4 reflectedPos=uOfficeMirrorMatrix*vec4(vOfficeArtWorld,1.);
    vec2 uv=reflectedPos.xy/max(.00001,reflectedPos.w)*.5+.5;
    if(all(greaterThanEqual(uv,vec2(.01)))&&all(lessThanEqual(uv,vec2(.99)))){
     vec4 mirror=texture2D(uOfficeMirror,uv);
     float viewFade=smoothstep(.0,.11,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
     float sheen=(.18+.21*pow(1.-ndv,2.))*mirror.a*viewFade;
     // Keep the material's genuine texture under the reflection, from people
     // to furniture and glazing; no reflection outside the registered floor.
     outgoingLight=mix(outgoingLight,mirror.rgb*.80+outgoingLight*.20,sheen);
    }
   }
   if(uOfficeSunReady>.5 && plane>.65){
    vec2 uv=(vOfficeArtWorld.xz-uOfficeSunBounds.xy)/uOfficeSunBounds.zw;
    if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.)))){
     float mask=texture2D(uOfficeSunMap,uv).a;
     outgoingLight+=outgoingLight*vec3(.78,.60,.34)*mask*.62;
    }
   }`:""}`:
   profile==="display"?
   "float lum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));outgoingLight+=diffuseColor.rgb*smoothstep(.12,.75,lum)*.19;":
   profile==="metal"||profile==="prop"?
   "outgoingLight+=env*(.025+.26*f)*glaze+sun*bank*.25*glaze;":
   "outgoingLight+=env*(.008+.06*f)*glaze+sun*bank*.07*glaze;"}
   ${profile==="metal"||profile==="stone"||profile==="floor"||profile==="prop"?`
   if(uCityArt>.5){
     vec3 wn=inverseTransformDirection(n,viewMatrix);
     float roofer=smoothstep(.72,.97,wn.y)*smoothstep(3.,4.,vOfficeArtWorld.y);
     vec2 tile=abs(fract(vOfficeArtWorld.xz*.78)-.5);
     float edge=max(tile.x,tile.y);
     float pixelWidth=max(.006,length(fwidth(vOfficeArtWorld.xz))*.45);
     float seam=smoothstep(.465-pixelWidth,.465+pixelWidth,edge)*(1.-smoothstep(.06,.22,pixelWidth));
     outgoingLight*=1.-roofer*seam*.10;
     outgoingLight+=roofer*sun*(.04+bank*.11)*glaze;
   }`:""}
  }else if(uOfficeArtQuality>0.0){
   float q=min(uOfficeArtQuality,2.55)*${strength};
   float rich=smoothstep(.58,1.55,uOfficeArtQuality);
   vec3 av=normalize(vViewPosition);
   vec3 an=normalize(normal);
   float f=1.0-clamp(dot(av,an),0.0,1.0);f=f*f*f;
   vec3 ar=inverseTransformDirection(reflect(-av,an),viewMatrix);
   float sky=smoothstep(-.30,.72,ar.y);
   vec3 cool=mix(vec3(.075,.19,.29),vec3(.11,.14,.30),uOfficeArtEvening);
   vec3 warm=mix(vec3(.68,.84,1.00),vec3(1.0,.46,.20),uOfficeArtEvening);
   vec3 reflection=mix(cool,warm,sky);
   // Broad analytic strip reflection mimics a light bank/skyline without SSR.
   float strip=smoothstep(.72,.99,dot(ar,normalize(vec3(-.72,.44,.49))));
   float horizon=1.0-smoothstep(.04,.33,abs(ar.y-.06));
   ${profile==="glass"||profile==="facade"?
   "outgoingLight*=1.0-rich*.18*(1.0-sky);outgoingLight+=q*(reflection*(.12+.32*f)+warm*.14*strip+cool*.065*horizon);"+
   "if(rich>.0){float band=smoothstep(.35,.72,.5+.5*sin(vOfficeArtWorld.y*2.35+ar.y*5.0+ar.x*1.7));outgoingLight+=q*reflection*(.12+.32*f)*rich*band+warm*.24*strip*rich;}":
   profile==="floor"||profile==="road"?
   "float plane=abs(inverseTransformDirection(an,viewMatrix).y);float sheen=plane*(.06+.24*f+.22*strip);outgoingLight+=q*reflection*sheen;"+
   "if(rich>.0){float grain=sin(vOfficeArtWorld.x*31.0+sin(vOfficeArtWorld.z*9.0));float bank=smoothstep(.65,.94,.5+.5*cos(vOfficeArtWorld.x*.82+vOfficeArtWorld.z*.41));outgoingLight*=1.0+q*grain*.03*rich*(1.0-.85*smoothstep(1.55,2.55,uOfficeArtQuality));outgoingLight+=warm*plane*bank*(.06+.19*f)*rich;}" :
   profile==="furniture"?
   "float cinema=smoothstep(1.55,2.55,uOfficeArtQuality);outgoingLight*=1.0-cinema*.10*(1.0-sky);outgoingLight+=cinema*(reflection*(.045+.25*f)+warm*.19*strip);":
   profile==="display"?
   "float cinema=smoothstep(1.55,2.55,uOfficeArtQuality);vec3 panel=diffuseColor.rgb;float energized=smoothstep(.04,.44,max(panel.g,panel.b))*smoothstep(.015,.22,max(panel.g,panel.b)-panel.r);outgoingLight+=cinema*panel*(.4+1.5*energized);":
   profile==="metal"||profile==="prop"?
   "outgoingLight+=q*(reflection*(.055+.16*f)+warm*.12*strip)+rich*q*(reflection*.23*f+warm*.18*strip);":
   "outgoingLight*=1.0-q*.055*(1.0-sky);outgoingLight+=q*reflection*.035*f;"}
  }`;
 }
 // World-space receiver response. Roughness only affects reflected light,
 // preserving tile joints and native wood detail in the diffuse component.
 const satin=`
 vec4 satinSample(vec2 p){
  vec2 d=vec2(.0018,.004);
  vec4 r=texture2D(uOfficeMirror,p)*.40;
  r+=.19*(texture2D(uOfficeMirror,p+d)+texture2D(uOfficeMirror,p-d));
  r+=.11*(texture2D(uOfficeMirror,p+vec2(-d.x,d.y)*2.)+texture2D(uOfficeMirror,p-vec2(-d.x,d.y)*2.));
  return r;
 }
 float aperture(vec2 uv){
  return texture2D(uOfficeSunMap,uv).a; // already softly filtered when baked
 }
 `;
 function v9Material(profile){
  const base=fragment(profile);
  if(!v9)return base;
  if(["baked","floorBaked","bakedNpcUltra","propertyFloor"].includes(profile)){
   return base.replace("vec3 bounced=albedo*",`
    // West-facing daylight and warm local pools share the same space.
    vec3 wrap = mix(vec3(.88,.68,.55),vec3(.54,.77,1.07),n.y*.5+.5);
    float windowReach=1.-smoothstep(-5.6,3.8,position.x);
    float bounceMask=smoothstep(.0,.72,position.y)*(1.-abs(n.y));
    sky*=mix(vec3(.88,1.,1.12),wrap,.34);
    if(uOfficeArtTheme<2.5){
     ambient*=.89;
     key*=.97;
     warm=mix(vec3(.82,.95,1.16),vec3(1.24,1.03,.78),.25+.75*windowReach);
    }
    vec3 bounced=albedo*`).replace("bounced*=1.-floorMask*contact*.40;",`
    bounced*=1.-floorMask*contact*.49;
    bounced+=albedo*wrap*(.065+.135*windowReach)*bounceMask;
    bounced+=albedo*vec3(1.,.68,.35)*localLamp*.36;
    bounced*=mix(vec3(.72,.83,.98),vec3(1.05,1.02,.98),smoothstep(-5.8,4.,-position.x+position.z*.24));
    bounced+=vec3(.28,.49,.72)*fres*polish*.46;
   `).replace("texture2D(uOfficeMirror,uv)","satinSample(uv)")
    .replace("texture2D(uOfficeSunMap,fuv).a","aperture(fuv)*officeSunVisibility(position+vec3(0.,.025,0.))")
    .replace("?.20:.13","?.16:.11").replace("?.54:1.04","?.64:1.18");
  }
  const glass=profile==="glass"||profile==="facade";
  const floor=profile==="floor";
  const surface=glass?`
    // Parallax of the reflected horizon, varying by pane position and view.
    vec3 p=vOfficeArtWorld;
    float yaw=reflected.x*.77+reflected.z*.61;
    float shelf=reflected.y+.033*p.y+.006*(p.x+p.z);
    float height=.12+.17*sin(yaw*8.2+.15*p.x)+.09*cos(yaw*17.-.21*p.z);
    float skyVis=smoothstep(height-.046,height+.056,shelf);
    vec3 blue=mix(vec3(.025,.086,.155),vec3(.38,.71,1.13),skyVis);
    float ribbon=1.-smoothstep(.012,.126,abs(shelf-height-.16));
    float reflection=.34+.42*pow(1.-ndv,2.);
    float glint=pow(max(0.,dot(reflected,normalize(vec3(-.68,.58,.44)))),76.);
    vec3 coat=blue*(1.-.76*uOfficeArtEvening)+sun*(ribbon*.52+glint*2.65)+env*.23;
    outgoingLight=mix(outgoingLight,coat,reflection);
    outgoingLight+=vec3(.10,.19,.26)*horizon*.38;
   `:floor?`
    if(uOfficeSunReady>.5&&plane>.65){
     vec2 local=(vOfficeArtWorld.xz-uOfficeSunBounds.xy)/uOfficeSunBounds.zw;
     float reach=1.-smoothstep(.0,.51,min(local.x,local.y));
     float patchLight=aperture(clamp(local,vec2(0.),vec2(1.)))*officeSunVisibility(vOfficeArtWorld+vec3(0.,.025,0.));
     float fade=smoothstep(.0,.14,min(local.x,local.y));
     vec3 diffusePool=mix(vec3(.62,.73,.88),vec3(1.19,1.03,.81),patchLight);
     outgoingLight*=diffusePool*(.79+.14*reach+.08*fade);
     outgoingLight+=vec3(.078,.124,.158)*reach*(1.-patchLight)*fade;
     outgoingLight+=vec3(.13,.088,.034)*patchLight*(.3+.7*reach);
    }
   `:profile==="furniture"||profile==="metal"||profile==="prop"?`
    vec3 wn9=inverseTransformDirection(n,viewMatrix);
    float edge9=pow(1.-ndv,3.);
    float ground9=smoothstep(.01,.44,vOfficeArtWorld.y);
    vec3 indirect9=mix(vec3(.91,.72,.59),vec3(.54,.81,1.16),wn9.y*.5+.5);
    outgoingLight*=mix(.69,1.,ground9)*mix(vec3(.86,.94,1.08),vec3(1.08,1.,.91),smoothstep(-.33,.59,wn9.y));
    outgoingLight+=indirect9*(.021+.15*edge9)*(.48+glaze)*ground9;
    outgoingLight+=sun*pow(bank,2.)*(.13+.51*glaze);
   `:"";
  return base.replace("vec4 mirror=texture2D(uOfficeMirror,uv);","vec4 mirror=satinSample(uv);")
   .replace("(.18+.21*pow","(.11+.16*pow").replace("mask*.62","mask*.18").replace("texture2D(uOfficeSunMap,uv).a;","texture2D(uOfficeSunMap,uv).a*officeSunVisibility(vOfficeArtWorld+vec3(0.,.025,0.));")
   .replace("}else if(uOfficeArtQuality>0.0){",surface+"}else if(uOfficeArtQuality>0.0){");
 }
 function decorate(material,profile){
  if(!material||!Object.hasOwn(profiles,profile)||tracked.has(material)||failed)return material;
  if((profile==="baked"||profile==="floorBaked"||profile==="propertyFloor"||profile==="bakedNpcUltra")? !material.isMeshBasicMaterial : !(material.isMeshStandardMaterial||material.isMeshPhysicalMaterial))return material;
  const before=material.onBeforeCompile,priorKey=material.customProgramCacheKey,priorExtensions=material.extensions,cache=priorKey?.call(material)||"";
  if(profile==="baked"||profile==="floorBaked"||profile==="propertyFloor"||profile==="bakedNpcUltra")material.extensions={...priorExtensions,derivatives:true};
  function hook(shader,renderer){
   before?.call(this,shader,renderer);
   // Fail closed on incompatible Three shader layouts rather than producing a black mesh.
   if(!shader.vertexShader.includes("#include <project_vertex>")||!shader.fragmentShader.includes("#include <output_fragment>"))return;
   shader.uniforms.uOfficeArtQuality=uQuality;shader.uniforms.uCityArt=uCityArt;shader.uniforms.uOfficeArtEvening=uEvening;shader.uniforms.uOfficeArtTheme=uTheme;shader.uniforms.uOfficeArtRoom=uRoom;shader.uniforms.uOfficeArtContacts=uContacts;shader.uniforms.uOfficeArtShadowMap=uShadowMap;shader.uniforms.uOfficeArtHasShadow=uHasShadow;shader.uniforms.uOfficeMirror=uMirror;shader.uniforms.uOfficeMirrorReady=uMirrorReady;shader.uniforms.uOfficeMirrorMatrix=uMirrorMatrix;shader.uniforms.uOfficeSunMap=uSunMap;shader.uniforms.uOfficeSunReady=uSunReady;shader.uniforms.uOfficeSunBounds=uSunBounds;
   shader.vertexShader="varying vec3 vOfficeArtWorld;\n"+shader.vertexShader.replace("#include <project_vertex>",worldVertex+"\n#include <project_vertex>");
   const solarFloor=v9&&["floor","floorBaked","propertyFloor"].includes(profile);
   if(solarFloor)Object.assign(shader.uniforms,shaftUniforms);
   shader.fragmentShader=common+(solarFloor?satin+shaftOcclusionGLSL:"")+shader.fragmentShader.replace("#include <output_fragment>",v9Material(profile)+"\n#include <output_fragment>");
  }
  function dispose(){material.removeEventListener?.("dispose",dispose);tracked.delete(material);}
  tracked.set(material,{before,priorKey,priorExtensions,dispose,profile});
  material.onBeforeCompile=hook;
  material.customProgramCacheKey=()=>cache+(v9&&["floor","floorBaked","propertyFloor"].includes(profile)?"|office-art-v9-softsun|":"|office-art-v7|")+profile;
  material.addEventListener?.("dispose",dispose);
  return material;
 }
 function undecorate(material){
  const s=tracked.get(material);if(!s)return material;
  material.onBeforeCompile=s.before;material.customProgramCacheKey=s.priorKey;material.extensions=s.priorExtensions;
  material.removeEventListener?.("dispose",s.dispose);tracked.delete(material);return material;
 }
 function classify(material){
  if(!material||tracked.has(material)||material.map?.isVideoTexture||material.emissiveIntensity>1.15)return material;
  if(material.transparent&&material.opacity>=.15&&material.opacity<=.8&&material.roughness<.40&&material.metalness>=.08)return decorate(material,"glass");
  if(material.metalness>=.32&&material.roughness<=.65&&!material.transparent)return decorate(material,"metal");
  if(material.vertexColors&&material.isMeshStandardMaterial&&!material.transparent)return decorate(material,"furniture");
  return material;
 }
 function fail(onFallback){
  if(failed)return;failed=true;uQuality.value=0;uHasShadow.value=0;
  // Shader errors occur during renderer.render; revert at the next microtask,
  // never mutate a program cache during the WebGLProgram constructor.
  const revert=()=>{
   clearRoomShadow();clearOfficeFloor();for(const state of [...cinemaStates])releaseCinema(state);
   for(const [m,s] of tracked){m.onBeforeCompile=s.before;m.customProgramCacheKey=s.priorKey;m.extensions=s.priorExtensions;m.removeEventListener?.("dispose",s.dispose);m.needsUpdate=true;}
   tracked.clear();onFallback?.();
  };
  if(typeof queueMicrotask==="function")queueMicrotask(revert);else Promise.resolve().then(revert);
 }
  // Ultra: render the real scene into a linear HDR color/depth target; three
 // half-resolution bloom passes and a full-resolution depth-aware composite.
 // All other tiers bypass the wrapper entirely. No scene/game data is changed.
 const cinemaStates=new Set(),cinemaByRenderer=new WeakMap();
 const cinemaVertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
 const cinemaExtract=`
 uniform sampler2D image;uniform vec2 pixel;uniform float theme;uniform float uOfficeCinemaSignature;varying vec2 vUv;
 uniform float cityDay;uniform sampler2D cityShadow,cityDepth;uniform mat4 cityInvProjection,cityWorldFromView,cityShadowMatrix;
 uniform vec3 cityLightDir;
 float cityVolumetric(){
  if(cityDay<.5)return 0.;
  float d=texture2D(cityDepth,vUv).r;
  vec4 view=cityInvProjection*vec4(vUv*2.-1.,min(d,.9998)*2.-1.,1.);
  vec3 ray=view.xyz/view.w;
  float rayLength=min(length(ray),52.);
  vec3 viewDir=normalize(ray);
  vec3 worldDir=normalize((cityWorldFromView*vec4(viewDir,0.)).xyz);
  vec3 eye=cityWorldFromView[3].xyz;
  float phase=.66+.34*pow(max(0.,dot(worldDir,cityLightDir)),3.);
  float lit=0.,weight=0.;
  // Eight taps on the existing packed directional shadow texture at 1/16
  // screen pixels. Filled geometry blocks rays; no extra scene draws.
  for(int j=0;j<${v9?5:8};j++){
   float t=(float(j)+.5)/${v9?5:8}.*rayLength;
   vec3 world=eye+worldDir*t;
   vec4 q=cityShadowMatrix*vec4(world,1.);
   vec3 uv=q.xyz/q.w;
   if(any(lessThan(uv,vec3(.002)))||any(greaterThan(uv,vec3(.998))))continue;
   float shadowDepth=dot(texture2D(cityShadow,uv.xy),vec4(0.000000059372,0.000015199,0.00389099,.99609375));
   float density=exp(-max(world.y,0.)*.065)*smoothstep(.0,4.,t);
   lit+=density*smoothstep(-.001,.002,shadowDepth-uv.z);
   weight+=density;
  }
  float visibility=lit/max(weight,.001);
  float shaft=smoothstep(.15,.55,visibility)*(1.-smoothstep(.80,1.,visibility));
  return (lit/${v9?5:8}.)*phase*smoothstep(2.,24.,rayLength)*(.035+.96*shaft);
 }
 void main(){vec4 c=(texture2D(image,vUv+pixel*vec2(-.5,-.5))+texture2D(image,vUv+pixel*vec2(.5,-.5))+texture2D(image,vUv+pixel*vec2(-.5,.5))+texture2D(image,vUv+pixel*vec2(.5,.5)))*.25;
 float y=max(max(c.r,c.g),c.b);float threshold=theme>2.5?.68:1.0;
 float bright=smoothstep(threshold,threshold+.85,y);
 gl_FragColor=vec4(c.rgb*bright*c.a,cityVolumetric());}
 `;
 const cinemaBlur=`
 uniform sampler2D image;uniform vec2 direction;uniform float uOfficeCinemaSignature;varying vec2 vUv;
 void main(){vec4 x=texture2D(image,vUv)*.25;
 x+=(texture2D(image,vUv+direction*vec2(1.35,0.))+texture2D(image,vUv+direction*vec2(-1.35,0.))+texture2D(image,vUv+direction*vec2(0.,1.35))+texture2D(image,vUv+direction*vec2(0.,-1.35)))*.14;
 x+=(texture2D(image,vUv+direction*vec2(2.4,2.4))+texture2D(image,vUv+direction*vec2(-2.4,2.4))+texture2D(image,vUv+direction*vec2(2.4,-2.4))+texture2D(image,vUv+direction*vec2(-2.4,-2.4)))*.0475;
 gl_FragColor=x;}
 `;
 const cinemaComposite=`
 uniform sampler2D image;uniform sampler2D depthImage;uniform sampler2D bloomImage;
 uniform mat4 inverseProjection;uniform mat4 projection;uniform mat4 worldFromView;
 uniform vec2 pixel;uniform float exposure;uniform float theme;uniform float dusk;uniform float cityDay;uniform float cityArt;uniform float ortho;uniform float premultiply;uniform float mobile;uniform float msaa;uniform float propertyMirror;uniform float uOfficeCinemaSignature;
 varying vec2 vUv;
 vec3 viewPos(vec2 uv,float d){vec4 p=inverseProjection*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
 float luminance(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 // Use perceptual HDR-compressed luminance to detect silhouettes and
 // one-pixel stair steps. Antialias only edges, not the entire frame.
 float edgeLuma(vec4 c){return sqrt(max(0.,luminance(c.rgb)/(1.+luminance(c.rgb))))+.18*c.a;}
 vec4 clearPixel(vec2 uv,vec4 centre){
  vec4 nw=texture2D(image,uv+pixel*vec2(-1.,1.)),ne=texture2D(image,uv+pixel*vec2(1.,1.));
  vec4 sw=texture2D(image,uv+pixel*vec2(-1.,-1.)),se=texture2D(image,uv+pixel*vec2(1.,-1.));
  float a=edgeLuma(nw),b=edgeLuma(ne),c=edgeLuma(sw),d=edgeLuma(se),m=edgeLuma(centre);
  float lower=min(m,min(min(a,b),min(c,d))),upper=max(m,max(max(a,b),max(c,d))),range=upper-lower;
  if(range<max(mix(.037,.024,cityArt),upper*mix(.13,.105,cityArt))){
   // Controlled contrast restoration on low-contrast textures only.
   // No edge halos, no sharpening transparent silhouettes.
   if(centre.a>.995&&range>.008){
    vec3 avg=(nw.rgb+ne.rgb+sw.rgb+se.rgb)*.25;
    vec3 lo=min(centre.rgb,min(min(nw.rgb,ne.rgb),min(sw.rgb,se.rgb)));
    vec3 hi=max(centre.rgb,max(max(nw.rgb,ne.rgb),max(sw.rgb,se.rgb)));
    centre.rgb=clamp(centre.rgb+(centre.rgb-avg)*mix(.17,.29,cityArt),lo*.98,hi*1.02+vec3(.001));
   }
   return centre;
  }
  vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));
  float reduce=max((a+b+c+d)*.03125,.0078);
  dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),vec2(-4.),vec2(4.))*pixel;
  vec4 inner=(texture2D(image,uv-dir/6.)+texture2D(image,uv+dir/6.))*.5;
  vec4 outer=inner*.5+(texture2D(image,uv-dir*.5)+texture2D(image,uv+dir*.5))*.25;
  float test=edgeLuma(outer);
  vec4 filtered=test<lower||test>upper?inner:outer;
  float weight=mix(.78,.32,step(1.5,msaa))*smoothstep(mix(.035,.025,cityArt),mix(.15,.115,cityArt),range);
  return mix(centre,filtered,weight);
 }
 vec3 film(vec3 x){
  // Luminance-preserving filmic shoulder: avoid neon clipping and orange whites.
  float peak=max(max(x.r,x.g),max(x.b,.0001));
  float p=clamp(peak*(2.24*peak+.08)/(peak*(2.13*peak+.75)+.13),0.,1.);
  vec3 c=x*(p/peak);
  float grey=luminance(c);
  return clamp(mix(c,vec3(grey),smoothstep(1.0,4.0,peak)*.20),0.,1.);
 }
 vec3 srgb(vec3 x){return mix(12.92*x,1.055*pow(max(x,0.),vec3(.4166667))-.055,step(vec3(.0031308),x));}
 void main(){
  vec4 source=clearPixel(vUv,texture2D(image,vUv));float d=texture2D(depthImage,vUv).r;vec3 c=max(source.rgb,0.);
  if(d<.99999){
   vec3 p=viewPos(vUv,d);
   vec2 offset=vec2(pixel.x,0.),offsetY=vec2(0.,pixel.y);
   vec3 rx=viewPos(clamp(vUv+offset,0.,1.),texture2D(depthImage,vUv+offset).r)-p;
   vec3 lx=p-viewPos(clamp(vUv-offset,0.,1.),texture2D(depthImage,vUv-offset).r);
   vec3 uy=viewPos(clamp(vUv+offsetY,0.,1.),texture2D(depthImage,vUv+offsetY).r)-p;
   vec3 ly=p-viewPos(clamp(vUv-offsetY,0.,1.),texture2D(depthImage,vUv-offsetY).r);
   vec3 dx=length(rx)<length(lx)?rx:lx,dy=length(uy)<length(ly)?uy:ly;
   vec3 nn=cross(dx,dy);vec3 n=nn/max(length(nn),.0000001);
   if(dot(n,-p)<0.)n=-n;
   float valid=step(length(dx),.8)*step(length(dy),.8);
   float occ=0.,weight=0.;
   for(int j=0;j<8;j++){
    if(mobile>.5&&j>=5)break;
    float a=float(j)*2.399963;float radius=3.+2.8*float(j);
    vec2 uv=clamp(vUv+vec2(cos(a),sin(a))*pixel*radius,vec2(.002),vec2(.998));
    float nd=texture2D(depthImage,uv).r;vec3 dp=viewPos(uv,nd)-p;float len=length(dp);
    float w=(1.-smoothstep(.12,mix(1.6,3.8,cityArt),len))*step(nd,.99999);
    float horizon=max(0.,dot(n,dp/max(.0001,len))-.075);
    occ+=w*horizon;weight+=w;
   }
   float ao=clamp(occ/max(1.8,weight)*1.80,0.,.70)*valid;
   c*=1.-ao*(mix(.66,.32,propertyMirror)+.17*cityArt);
   vec3 wn=(worldFromView*vec4(n,0.)).xyz;
   vec3 wp=(worldFromView*vec4(p,1.)).xyz;
   float saturation=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);
   // Restrict reflections to near-horizontal low surfaces. No mirrors on roofs,
   // beds, desks or walls; the actual floor is the only diffuse planar receiver.
   float floorMask=smoothstep(.76,.97,wn.y)*valid*(1.-smoothstep(.08,.31,abs(wp.y)))*(1.-smoothstep(.18,.52,saturation));
   if(propertyMirror<.5&&floorMask>.04&&(theme>.5||(dusk>.5&&ortho<.5))){
    vec3 ray=reflect(ortho>.5?vec3(0.,0.,-1.):normalize(p),n);
    vec3 origin=p+n*.06;vec3 refl=vec3(0.);float hit=0.;
    for(int j=0;j<12;j++){
     if(mobile>.5&&j>=7)break;
     float t=.15+float(j)*.19+float(j*j)*.017;
     vec3 q=origin+ray*t;vec4 clip=projection*vec4(q,1.);
     vec2 uv=clip.xy/max(.00001,clip.w)*.5+.5;
     if(clip.w<=0.||any(lessThan(uv,vec2(.018)))||any(greaterThan(uv,vec2(.982))))break;
     float sd=texture2D(depthImage,uv).r;float dz=viewPos(uv,sd).z-q.z;
     if(sd<.99999&&dz>.015&&dz<.20+.024*t&&distance(uv,vUv)>length(pixel)*4.){
      refl=texture2D(image,uv).rgb;hit=(1.-smoothstep(1.7,4.7,t))*(1.-smoothstep(.38,.49,max(abs(uv.x-.5),abs(uv.y-.5))));break;
     }
    }
    float fres=pow(1.-clamp(abs(dot(n,ortho>.5?vec3(0.,0.,1.):normalize(-p))),0.,1.),2.);
    c=mix(c,refl*.82,floorMask*hit*(.075+.28*fres));
   }
   if(theme<.5&&ortho<.5){
    float haze=1.-exp(-length(p)*mix(.003,.0015,cityArt));
    c=mix(c,mix(vec3(.34,.51,.73),vec3(.075,.13,.24),dusk),haze*.46);
   }
  }
  if(d>=.99999&&theme>.5){float radial=1.-smoothstep(.0,.8,length((vUv-.5)*vec2(1.,.86)));c*=.42+.36*radial;}
  float lum=luminance(c);
  vec3 shade=mix(vec3(.83,.94,1.11),vec3(.78,.89,1.12),dusk);
  vec3 lit=theme>2.5?vec3(1.12,1.00,.87):vec3(1.025,1.0,.97);
  c*=mix(shade,lit,smoothstep(.01,.50,lum));
  vec4 bloom=texture2D(bloomImage,vUv);
  vec3 glow=bloom.rgb;
  if(cityDay>.5){
   // Shadowed rays in the actual 3D city, sunset warmth without tinting UI.
   c+=vec3(1.,.75,.45)*bloom.a*.45;
   float localLuma=luminance(c);
   c*=mix(.72,1.04,smoothstep(.12,.72,localLuma));
  }
  c+=glow*(theme>2.5?.49:theme>1.5?.30:.20);
  float vign=length((vUv-.5)*vec2(.94,1.));
  c*=1.-smoothstep(.45,.79,vign)*.12;
  c=film(c*exposure*(theme>2.5?1.12:theme>.5?1.12:1.05));
  float l=luminance(c);c=mix(vec3(l),c,1.045);
  float alpha=max(source.a,clamp(luminance(glow)*.20,0.,.32));
  gl_FragColor=vec4(srgb(clamp(c,0.,1.))*mix(1.,alpha,premultiply),alpha+uOfficeCinemaSignature*0.);
 }
 `;
 // V9 keeps the existing edge-aware silhouette filter. Only four paired
 // neighbourhoods contribute to occlusion; no screen-space ray marching.
 const resolveV9=cinemaComposite.slice(0,cinemaComposite.indexOf(" vec3 film("))+`
 vec3 encode9(vec3 x){
  return mix(12.92*x,1.055*pow(max(x,vec3(.0)),vec3(.4166667))-.055,step(vec3(.0031308),x));
 }
 vec3 grade9(vec3 c){
  // A soft shoulder driven mostly by luminance, with a smaller peak weight.
  float y=max(.0001,luminance(c));
  float peak=max(c.r,max(c.g,c.b));
  float e=mix(y,peak,.33);
  float shoulder=e*(2.14*e+.062)/(e*(2.09*e+.78)+.147);
  c*=shoulder/max(e,.0001);
  float l=luminance(c);
  float sat=1.09-.095*smoothstep(.18,.71,peak-y)-.17*smoothstep(1.2,4.,peak);
  return mix(vec3(l),c,sat);
 }
 void main(){
  vec4 src=clearPixel(vUv,texture2D(image,vUv));
  vec3 c=max(src.rgb,vec3(0.));
  float d=texture2D(depthImage,vUv).r;
  vec4 halo=texture2D(bloomImage,vUv);
  if(d<.99999){
   vec3 p=viewPos(vUv,d);
   // Take derivatives from the nearer depth neighbour to avoid halos
   // at the edge of an isolated desk or a distant building.
   vec2 ax=vec2(pixel.x,0.),ay=vec2(0.,pixel.y);
   vec3 a=viewPos(vUv+ax,texture2D(depthImage,vUv+ax).r)-p;
   vec3 b=p-viewPos(vUv-ax,texture2D(depthImage,vUv-ax).r);
   vec3 u=viewPos(vUv+ay,texture2D(depthImage,vUv+ay).r)-p;
   vec3 v=p-viewPos(vUv-ay,texture2D(depthImage,vUv-ay).r);
   vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(u.z)<abs(v.z)?u:v;
   vec3 cr=cross(dx,dy);
   vec3 n=cr/max(length(cr),.00000001);
   if(n.z<0.)n=-n;
   float pitch=max(.001,max(length(dx),length(dy)));
   float scale=mix(theme>.5?.46:.21,1.65,cityArt);
   float radius=clamp(.53*scale/pitch,2.,12.);
   float occ=0.;
   for(int j=0;j<5;j++){
    vec2 offset=j==0?vec2(.32,.17):j==1?vec2(-.25,.45):j==2?vec2(-.62,-.38):j==3?vec2(.51,-.78):vec2(.61,.79);
    vec2 q=vUv+pixel*offset*radius;
    float nd=texture2D(depthImage,q).r;
    vec3 delta=viewPos(q,nd)-p;
    float len=length(delta);
    float horizon=max(dot(delta,n)/max(len,.0001)-.105,0.);
    occ+=horizon*(1.-smoothstep(.04*scale,1.3*scale,len))*step(nd,.99999);
   }
   float shadow=min(.46,occ*.305)*(1.-smoothstep(.46,.87,pitch/scale));
   c*=1.-vec3(1.04,.95,.74)*shadow;
   vec3 wp=(worldFromView*vec4(p,1.)).xyz;
   vec3 wn=(worldFromView*vec4(n,0.)).xyz;
   if(cityArt>.5){
    float dist=length(p);
    float aerial=smoothstep(20.,124.,dist);
    float altitude=smoothstep(.15,12.,wp.y);
    float skyLight=.5+.5*wn.y;
    float key=max(0.,dot(wn,normalize(vec3(-21.,17.,18.))));
    vec3 air=mix(vec3(.245,.493,.794),vec3(.056,.101,.218),dusk);
    vec3 cool=vec3(.69,.855,1.12);
    vec3 warm=mix(vec3(1.18,1.018,.82),vec3(.90,.935,1.15),dusk);
    c*=mix(cool,warm,clamp(key*.78+.28*skyLight,0.,1.));
    c*=.79+.21*altitude+.11*skyLight;
    c+=air*(.012+.038*altitude)*(1.-key);
    c=mix(c,air,aerial*.29);
    c+=vec3(1.,.72,.405)*halo.a*.51*cityDay;
   }else{
    float contact=1.-smoothstep(.0,.38,abs(wp.y));
    float wall=1.-abs(wn.y);
    c*=1.-contact*wall*.23;
    c+=vec3(.037,.055,.081)*wall*(1.-contact)*(.38+.62*max(wn.z,0.));
   }
  }
  float lum=luminance(c);
  c*=mix(vec3(.78,.926,1.135),vec3(1.056,1.016,.967),smoothstep(.045,.657,lum));
  c+=halo.rgb*(theme>2.5?.275:theme>1.5?.178:.107);
  c*=1.-smoothstep(.37,.83,length((vUv-.5)*vec2(.86,1.)))*.095;
  c=grade9(c*exposure*(cityArt>.5?1.15:theme>.5?1.08:1.04));
  float alpha=max(src.a,clamp(luminance(halo.rgb)*.11,0.,.23));
  gl_FragColor=vec4(encode9(clamp(c,0.,1.))*mix(1.,alpha,premultiply),alpha+uOfficeCinemaSignature*0.);
 }
 `;
 function reflectOffice(s,scene,camera,now,w,h){
  if(!officeFloorActive||!officeFloor||!officeFloor.floor.visible||!officeFloor.group.parent||!camera.isOrthographicCamera||failed){resetMirror();return;}
  const rec=officeFloor,T=s.T,r=s.renderer;
  if(!rec.floor.parent||!rec.group.visible){resetMirror();return;}
  const floorWorld=rec.floor.getWorldPosition(s.mirrorFloorPos||(s.mirrorFloorPos=new T.Vector3()));
  // Active floor slab top is y=0 (its center is -.14).
  const floorY=rec.property?rec.floorY:floorWorld.y+.14;
  const ratio=v9?(mobileDevice?(rec.property?.22:.275):.36):rec.property?(device().mobile?.23:.38):(device().mobile?.30:.46),mw=Math.max(1,Math.min(720,Math.round(w*ratio))),mh=Math.max(1,Math.min(720,Math.round(h*ratio)));
  if(!s.mirrorTarget){
   s.mirrorTarget=new T.WebGLRenderTarget(mw,mh,{type:s.target.texture.type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false});
   s.mirrorW=mw;s.mirrorH=mh;s.mirrorLast=-Infinity;
  }else if(s.mirrorW!==mw||s.mirrorH!==mh){s.mirrorTarget.setSize(mw,mh);s.mirrorW=mw;s.mirrorH=mh;s.mirrorLast=-Infinity;resetMirror();}
  if(v9&&s.mirrorRecord===rec&&uMirrorReady.value>.5){
   const moved=!s.lastCamera?.equals(camera.matrixWorld)||!s.lastLens?.equals(camera.projectionMatrix);
   const age=now-s.mirrorLast;
   if(!moved&&s.mirrorEpoch===mirrorEpoch&&s.wasEvening===evening)return;
   if(s.wasEvening===evening&&age<(moved?90:busy()?210:440))return;
  }
  if(!v9&&s.mirrorRecord===rec&&now-s.mirrorLast<(rec.property?(device().mobile?125:70):(device().mobile?83:42))&&uMirrorReady.value>.5)return;
  s.mirrorRecord=rec;
  const cam=s.mirrorCam||(s.mirrorCam=camera.clone());
  cam.copy(camera,false);camera.updateMatrixWorld(true);
  const pos=camera.getWorldPosition(s.mirrorPos||(s.mirrorPos=new T.Vector3()));
  const dir=camera.getWorldDirection(s.mirrorDir||(s.mirrorDir=new T.Vector3()));
  const up=(s.mirrorUp||(s.mirrorUp=new T.Vector3())).set(0,1,0).transformDirection(camera.matrixWorld);
  pos.y=2*floorY-pos.y;dir.y=-dir.y;up.y=-up.y;
  cam.position.copy(pos);cam.up.copy(up);cam.lookAt(pos.clone().add(dir));cam.updateMatrixWorld(true);
  // Clip below the floor; upper environment and preview geometry are hidden
  // explicitly. Preserve all object states even if a driver rejects the RT.
  const hide=[rec.floor,rec.beam,...rec.exclusions.map(f=>typeof f==="function"?f():f)].filter(o=>o&&o!==rec.group);
  const hidden=hide.map(o=>[o,o.visible]);const clips=r.clippingPlanes,shadow=r.shadowMap,auto=shadow?.autoUpdate,dirty=shadow?.needsUpdate;
  const clearColor=r.getClearColor?.(s.mirrorClearColor||(s.mirrorClearColor=new T.Color())),clearAlpha=r.getClearAlpha?.(),autoClear=r.autoClear;
  try{
   for(const o of hide)o.visible=false;
   resetMirror();uSunReady.value=0;
   r.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-floorY-.006)];
   if(shadow){shadow.autoUpdate=false;shadow.needsUpdate=false;}
   r.setRenderTarget(s.mirrorTarget);const gl=r.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Mirror framebuffer unavailable");r.setClearColor?.(0,0);r.autoClear=false;r.clear(true,true,true);s.raw(scene,cam);
   // Texture-space projection is stored with its frame, even when reused
   // between refreshes; camera motion cannot make a screen-fixed ghost.
   uMirrorMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
   uMirror.value=s.mirrorTarget.texture;uMirrorReady.value=1;s.mirrorLast=now;
   if(v9){
    (s.lastCamera??=new T.Matrix4()).copy(camera.matrixWorld);
    (s.lastLens??=new T.Matrix4()).copy(camera.projectionMatrix);
    s.mirrorEpoch=mirrorEpoch;s.wasEvening=evening;mirrorUpdates++;
   }
  }finally{
   for(const [o,visible] of hidden)o.visible=visible;
   r.clippingPlanes=clips;if(shadow){shadow.autoUpdate=auto;shadow.needsUpdate=dirty;}
   if(clearColor)r.setClearColor?.(clearColor,clearAlpha);r.autoClear=autoClear;
   r.setRenderTarget(null);uSunReady.value=officeFloorActive&&!evening&&uSunMap.value?1:0;
  }
 }
 function releaseCinema(s){
  if(!s.target)return;
  s.target?.dispose();s.mirrorTarget?.dispose();s.mirrorTarget=null;s.mirrorRecord=null;s.mirrorLast=-Infinity;resetMirror();s.bloomA?.dispose();s.bloomB?.dispose();s.extract?.dispose();s.blur?.dispose();s.composite?.dispose();s.quad?.geometry?.dispose();
  s.target=s.bloomA=s.bloomB=s.extract=s.blur=s.composite=s.quad=s.scene=s.cam=null;
  cinemaStates.delete(s);
 }
 function supportedSamples(renderer,type,T,w,h,disabled=false){
  if(disabled||!renderer.capabilities?.isWebGL2)return 0;
  // Bound mobile memory: only 2x when the specific HDR color/depth
  // formats advertise matching support. Otherwise edge AA alone.
  if(device().mobile&&w*h>1200000)return 0;
  const gl=renderer.getContext?.();if(!gl?.getInternalformatParameter)return 0;
  try{
   const colors=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,type===T.HalfFloatType?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)||[]);
   const depths=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES)||[]);
   const desired=device().mobile?2:4,max=renderer.capabilities.maxSamples||0;
   return colors.filter(n=>Number.isInteger(n)&&n>=2&&n<=desired&&n<=max&&depths.includes(n)).sort((a,b)=>b-a)[0]||0;
  }catch{return 0;}
 }
 function createCinema(s,w,h){
  const T=s.T,r=s.renderer;
  const type=r.extensions?.has?.("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType;
  const texOpts={type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false};
  s.samples=supportedSamples(r,type,T,w,h,s.noMSAA);s.target=new T.WebGLRenderTarget(w,h,{...texOpts,depthBuffer:true,samples:s.samples});s.sampleCheckPending=s.samples>0;
  s.target.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
  s.bloomA=new T.WebGLRenderTarget(Math.ceil(w/4),Math.ceil(h/4),texOpts);s.bloomB=s.bloomA.clone();
  const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:cinemaVertex,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending});
  s.extract=pass(cinemaExtract,{image:{value:s.target.texture},pixel:{value:new T.Vector2()},theme:{value:0},cityDay:{value:0},cityShadow:{value:null},cityDepth:{value:s.target.depthTexture},cityInvProjection:{value:new T.Matrix4()},cityWorldFromView:{value:new T.Matrix4()},cityShadowMatrix:{value:new T.Matrix4()},cityLightDir:{value:new T.Vector3()}});
  s.blur=pass(cinemaBlur,{image:{value:s.bloomA.texture},direction:{value:new T.Vector2()}});
  s.composite=pass(v9?resolveV9:cinemaComposite,{image:{value:s.target.texture},depthImage:{value:s.target.depthTexture},bloomImage:{value:s.bloomA.texture},pixel:{value:new T.Vector2()},inverseProjection:{value:new T.Matrix4()},projection:{value:new T.Matrix4()},worldFromView:{value:new T.Matrix4()},exposure:{value:1},theme:{value:0},dusk:{value:0},cityArt:{value:0},cityDay:{value:0},ortho:{value:0},premultiply:{value:0},mobile:{value:0},msaa:{value:0},propertyMirror:{value:0},uOfficeCinemaSignature:{value:0}});
  s.scene=new T.Scene();s.cam=new T.Camera();s.quad=new T.Mesh(new T.PlaneGeometry(2,2),s.extract);s.quad.frustumCulled=false;s.scene.add(s.quad);
  s.w=w;s.h=h;cinemaStates.add(s);
 }
 function renderCinema(s,scene,camera){
  const r=s.renderer,T=s.T,raw=s.raw;
  if(!isUltra()||s.failed||r.getRenderTarget()!==null||r.getScissorTest?.()||r.xr?.isPresenting)return raw(scene,camera);
  if(!r.capabilities?.isWebGL2){downgradeCinema(s);return raw(scene,camera);}
  if(v9)budget(s,now());
  const size=r.getDrawingBufferSize(s.size),w=Math.max(1,size.x|0),h=Math.max(1,size.y|0);
  // Bound memory independently of logical game viewport; full scene stays in
  // correct aspect ratio, no high-precision allocation on unsupported GPUs.
  if(w>4096||h>4096||w*h>5000000){downgradeCinema(s);return raw(scene,camera);}
  const reset=r.info?.autoReset,autoClear=r.autoClear;
  try{
   if(!s.target)createCinema(s,w,h);
   else if(w!==s.w||h!==s.h){
    const sampleBudget=supportedSamples(r,s.target.texture.type,T,w,h,s.noMSAA);
    if(sampleBudget!==s.samples){releaseCinema(s);createCinema(s,w,h);}
    else{s.target.setSize(w,h);s.bloomA.setSize(Math.ceil(w/4),Math.ceil(h/4));s.bloomB.setSize(Math.ceil(w/4),Math.ceil(h/4));s.w=w;s.h=h;s.sampleCheckPending=s.samples>0;}
   }
   if(officeFloorActive&&officeFloor&&!s.mirrorFailed){
    try{reflectOffice(s,scene,camera,root.performance?.now?.()||Date.now(),w,h);}
    catch(error){s.mirrorFailed=true;resetMirror();s.mirrorTarget?.dispose();s.mirrorTarget=null;console.warn("Office Ultra mirror unavailable; ordinary shaded floor retained.",error);}
   }else resetMirror();
   const draw=(m,target)=>{s.quad.material=m;r.setRenderTarget(target);r.clear(true,false,false);raw(s.scene,s.cam);};
   const gl=r.getContext();
   function scenePass(){
    r.setRenderTarget(s.target);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Ultra framebuffer unavailable");
    r.clear(true,true,true);raw(scene,camera);if(s.failed)throw Error("Ultra scene shader failed");
    if(s.sampleCheckPending){
     s.sampleCheckPending=false;
     if(gl.getError&&gl.getError()!==gl.NO_ERROR)throw Error("Ultra multisample resolve unavailable");
    }
   }
   try{scenePass();}
   catch(error){
    if(!s.samples||s.failed)throw error;
    r.setRenderTarget(null);releaseCinema(s);s.noMSAA=true;createCinema(s,w,h);scenePass();
   }
   if(r.info)r.info.autoReset=false;r.autoClear=false;
   const city=!!citySun&&citySun.parent===scene&&camera.isPerspectiveCamera&&!officeFloorActive;
   const rays=city&&!evening&&!!citySun.shadow?.map?.texture;
   const ex=s.extract.uniforms;ex.cityDay.value=rays?1:0;ex.cityShadow.value=rays?citySun.shadow.map.texture:null;
   if(rays){ex.cityInvProjection.value.copy(camera.projectionMatrixInverse);ex.cityWorldFromView.value.copy(camera.matrixWorld);ex.cityShadowMatrix.value.copy(citySun.shadow.matrix);ex.cityLightDir.value.copy(citySun.position).sub(citySun.target.position).normalize();}
   ex.pixel.value.set(1/w,1/h);ex.theme.value=uTheme.value;draw(s.extract,s.bloomA);
   s.blur.uniforms.image.value=s.bloomA.texture;s.blur.uniforms.direction.value.set(1/s.bloomA.width,1/s.bloomA.height);draw(s.blur,s.bloomB);
   const u=s.composite.uniforms;u.mobile.value=mobileUltra()?1:0;u.msaa.value=s.samples||0;u.propertyMirror.value=officeFloorActive&&officeFloor?.property&&uMirrorReady.value>.5?1:0;u.bloomImage.value=s.bloomB.texture;u.pixel.value.set(1/w,1/h);u.inverseProjection.value.copy(camera.projectionMatrixInverse);u.projection.value.copy(camera.projectionMatrix);u.worldFromView.value.copy(camera.matrixWorld);u.ortho.value=camera.isOrthographicCamera?1:0;u.exposure.value=r.toneMappingExposure||1;u.theme.value=uTheme.value;u.dusk.value=uEvening.value;u.cityArt.value=city?1:0;u.cityDay.value=rays?1:0;u.premultiply.value=gl.getContextAttributes?.()?.premultipliedAlpha?1:0;
   draw(s.composite,null);if(s.failed)throw Error("Ultra shader unavailable");
  }catch(e){s.failed=true;r.setRenderTarget(null);downgradeCinema(s);r.autoClear=autoClear;if(r.info)r.info.autoReset=reset;return raw(scene,camera);}
  finally{r.setRenderTarget(null);r.autoClear=autoClear;if(r.info)r.info.autoReset=reset;}
 }
 function downgradeCinema(s){
  if(cinemaFailed)return;cinemaFailed=true;s.failed=true;
  setMode(normalMode());
  const notify=()=>s.onFallback?.();
  (typeof queueMicrotask==="function"?queueMicrotask:fn=>Promise.resolve().then(fn))(notify);
 }
 function installCinema(renderer,T,onFallback){
  if(!T||!renderer?.render||!renderer.getDrawingBufferSize||cinemaByRenderer.has(renderer))return;
  const s={renderer,T,raw:renderer.render.bind(renderer),size:new T.Vector2(),failed:false,onFallback};cinemaByRenderer.set(renderer,s);
  const dispose=renderer.dispose?.bind(renderer);
  renderer.render=(scene,camera)=>{if(!s.lost)return renderCinema(s,scene,camera);};
  if(v9&&renderer.domElement?.addEventListener){
   const lost=e=>{e.preventDefault();s.lost=true;resetMirror();};
   const restore=()=>{
    releaseCinema(s);s.lost=false;s.noMSAA=true;s.mirrorFailed=false;
    pressure=2;slow=stable=0;shadowChanged();
    // Three re-creates its shadow map and GPU objects on restoration.
    if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
    if(uSunMap.value)uSunMap.value.needsUpdate=true;
    onFallback?.();
   };
   renderer.domElement.addEventListener("webglcontextlost",lost);
   renderer.domElement.addEventListener("webglcontextrestored",restore);
   s.detach=()=>{renderer.domElement.removeEventListener("webglcontextlost",lost);renderer.domElement.removeEventListener("webglcontextrestored",restore);};
  }
  if(dispose)renderer.dispose=()=>{s.detach?.();releaseCinema(s);return dispose();};
 }

 function guard(renderer,onFallback,T){
  if(!renderer?.debug||renderers.has(renderer))return;
  renderers.add(renderer);installCinema(renderer,T,onFallback);const prior=renderer.debug.onShaderError;
  renderer.debug.onShaderError=function(gl,p,vs,fs){
   // Do not disable art because an unrelated existing material failed.
   try{const source=gl.getShaderSource(fs)||"";if(source.includes("uOfficeArtQuality"))fail(onFallback);else if(source.includes("uOfficeCinemaSignature")){const state=cinemaByRenderer.get(renderer);if(state)state.failed=true;}}catch{}
   if(typeof prior==="function")prior.call(this,gl,p,vs,fs);
   else console.error("Office WebGL shader compilation error; art pass falls back when implicated.");
  };
 }
 function stats(){const counts={};for(const s of tracked.values())counts[s.profile]=(counts[s.profile]||0)+1;return {mode,failed,cinemaFailed,evening,materials:tracked.size,profiles:counts,quality:uQuality.value,extraPasses:mode==="ultra"&&cinemaStates.size?3+(officeFloorActive&&uMirrorReady.value>.5?1:0):0,mirror:officeFloorActive&&uMirrorReady.value>.5,windowShafts:!!officeFloor?.beam?.visible,citySun:!!citySun,cityShafts:isUltra()&&!!citySun?.shadow?.map?.texture&&!evening,msaa:[...cinemaStates].reduce((n,s)=>Math.max(n,s.samples||0),0),edgeAA:mode==="ultra",textureAllocations:(shadowResources?1:0)+(uSunMap.value?1:0)+cinemaStates.size*4+[...cinemaStates].filter(s=>s.mirrorTarget).length};}
 return Object.freeze({v9,v9Stats,shadowChanged,isPublicV8:()=>publicV8,setCitySun,registerPropertyFloor,registerOfficeFloor,clearOfficeFloor,setOfficeFloorActive,setMode,setEvening,setRoom,setRoomShadow,clearRoomShadow,pixelRatio,isUltra,mobileUltra,shadowResolution,frameInterval,supportedSamples,lighting,decorate,undecorate,classify,guard,stats,automatic,normalMode,cinemaShaders:Object.freeze({vertex:cinemaVertex,extract:cinemaExtract,blur:cinemaBlur,composite:cinemaComposite}),profiles:props});
});
