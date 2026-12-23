/* Office Shader Lab: analytic materials and opt-in cinematic multi-pass rendering. */
(function(root,factory){
 const api=factory(root);if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.OfficeShaderArt=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(root){
 "use strict";
 const levels={original:0,economy:.58,balanced:1,high:1.55,ultra:2.55};
 const profiles={glass:1.0,facade:.85,floor:.78,metal:.64,stone:.38,road:.40,prop:.52,furniture:.64,display:.80,baked:.5};
 const props=Object.keys(profiles),tracked=new Map(),renderers=new WeakSet();
 const key="office_shader_quality_v1";
 const supportedMode=m=>Object.hasOwn(levels,m);
 function automatic(device={}){
  if(device.reduced||Number(device.cores||8)<=4||Number(device.memory||8)<=4)return "economy";
  return "balanced";
 }
 const mobileDevice=/iPhone|iPad|iPod|Android/i.test(root.navigator?.userAgent||"")||(/Macintosh/i.test(root.navigator?.userAgent||"")&&Number(root.navigator?.maxTouchPoints||0)>1);
 const device=()=>({reduced:root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,cores:root.navigator?.hardwareConcurrency,memory:root.navigator?.deviceMemory,mobile:mobileDevice});
 let mode=automatic(device()),failed=false,evening=false,cinemaFailed=false;
 const normalMode=()=>automatic(device());
 try{const saved=root.localStorage?.getItem(key);if(saved==="ultra")mode=saved;else if(saved==="balanced"||saved==="economy")mode=normalMode();}catch{}
 // Uniform objects are intentionally shared by compiled shaders. Quality and time-of-day
 // updates do not allocate a texture, rebuild a material, compile a new variant or start a frame.
 const uQuality={value:levels[mode]},uEvening={value:0},uTheme={value:0};
 const uRoom={value:new Float32Array([6.1,5.3,0,0])},uContacts={value:new Float32Array(48)};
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
  mode=next;uQuality.value=failed?0:levels[next];if((mode==="high"||mode==="ultra")&&shadowInput)setRoomShadow(shadowInput.T,shadowInput.objects,shadowInput.bounds,shadowInput.stamp);else uHasShadow.value=0;
  if(persist)try{root.localStorage?.setItem(key,next);}catch{}
  return true;
 }
 function setEvening(value){evening=!!value;uEvening.value=evening?1:0;}
 function mobileUltra(){return mode==="ultra"&&!failed&&!cinemaFailed&&mobileDevice;}
 function frameInterval(base){return mobileUltra()?Math.max(base,1000/30):base;}
 function shadowResolution(){return mode==="ultra"&&!failed&&!cinemaFailed&&!mobileUltra()?2048:1024;}
 function pixelRatio(base){if(mode==="original"||failed)return base;const d=device();return mode==="ultra"?Math.min(base,mobileUltra()?1.15:2):Math.min(base,mode==="economy"?1.25:d.mobile?1.65:2);}
 function lighting(scene,old,dusk){
  const q=failed?0:levels[mode],k=Math.min(q,1.1);if(!k)return old;
  const high=Math.min(1.7,Math.max(0,(q-.58)/.97));
  if(scene==="city")return {...old,sun:old.sun*(1+.11*k+.33*high),sky:old.sky*(1-.09*k-.27*high),exposure:old.exposure*(1-.025*k-.04*high),sunColor:dusk?0xffaa72:0xffddb5,skyColor:dusk?0x627bbd:0xb8d8ff,ground:dusk?0x776380:0xd9b7a3};
  return {...old,keyI:old.keyI*(1+.09*k+.28*high),ambientI:old.ambientI*(1-.10*k-.29*high),fillI:old.fillI*(1+.12*k+.12*high),key:dusk?0xffad6b:0xffe1b4,fill:dusk?0x769fff:0xa3ceff};
 }
 const common="uniform float uOfficeArtQuality;\nuniform float uOfficeArtEvening;\nuniform float uOfficeArtTheme;\nuniform vec4 uOfficeArtRoom;\nuniform vec4 uOfficeArtContacts[12];\nuniform sampler2D uOfficeArtShadowMap;\nuniform float uOfficeArtHasShadow;\nvarying vec3 vOfficeArtWorld;\n";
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
  const strength=profiles[profile].toFixed(2);
  if(profile==="baked")return `
  if(uOfficeArtQuality>0.0){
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
  if(uOfficeArtQuality>0.0){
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
 function decorate(material,profile){
  if(!material||!Object.hasOwn(profiles,profile)||tracked.has(material)||failed)return material;
  if(profile==="baked"? !material.isMeshBasicMaterial : !(material.isMeshStandardMaterial||material.isMeshPhysicalMaterial))return material;
  const before=material.onBeforeCompile,priorKey=material.customProgramCacheKey,priorExtensions=material.extensions,cache=priorKey?.call(material)||"";
  if(profile==="baked")material.extensions={...priorExtensions,derivatives:true};
  function hook(shader,renderer){
   before?.call(this,shader,renderer);
   // Fail closed on incompatible Three shader layouts rather than producing a black mesh.
   if(!shader.vertexShader.includes("#include <project_vertex>")||!shader.fragmentShader.includes("#include <output_fragment>"))return;
   shader.uniforms.uOfficeArtQuality=uQuality;shader.uniforms.uOfficeArtEvening=uEvening;shader.uniforms.uOfficeArtTheme=uTheme;shader.uniforms.uOfficeArtRoom=uRoom;shader.uniforms.uOfficeArtContacts=uContacts;shader.uniforms.uOfficeArtShadowMap=uShadowMap;shader.uniforms.uOfficeArtHasShadow=uHasShadow;
   shader.vertexShader="varying vec3 vOfficeArtWorld;\n"+shader.vertexShader.replace("#include <project_vertex>",worldVertex+"\n#include <project_vertex>");
   shader.fragmentShader=common+shader.fragmentShader.replace("#include <output_fragment>",fragment(profile)+"\n#include <output_fragment>");
  }
  function dispose(){material.removeEventListener?.("dispose",dispose);tracked.delete(material);}
  tracked.set(material,{before,priorKey,priorExtensions,dispose,profile});
  material.onBeforeCompile=hook;
  material.customProgramCacheKey=()=>cache+"|office-art-3|"+profile;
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
   setMode(normalMode());clearRoomShadow();for(const state of [...cinemaStates])releaseCinema(state);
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
 void main(){vec4 c=(texture2D(image,vUv+pixel*vec2(-.5,-.5))+texture2D(image,vUv+pixel*vec2(.5,-.5))+texture2D(image,vUv+pixel*vec2(-.5,.5))+texture2D(image,vUv+pixel*vec2(.5,.5)))*.25;
 float y=max(max(c.r,c.g),c.b);float warm=max(0.,c.r-c.b);float bright=theme>2.5?smoothstep(.57,1.42,y):smoothstep(.88,1.6,y)*(.4+.6*smoothstep(.06,.46,warm));gl_FragColor=vec4(c.rgb*bright*c.a,1.);}
 `;
 const cinemaBlur=`
 uniform sampler2D image;uniform vec2 direction;uniform float uOfficeCinemaSignature;varying vec2 vUv;
 void main(){vec3 x=texture2D(image,vUv).rgb*.227;
 x+=(texture2D(image,vUv+direction*1.3846).rgb+texture2D(image,vUv-direction*1.3846).rgb)*.3162;
 x+=(texture2D(image,vUv+direction*3.2307).rgb+texture2D(image,vUv-direction*3.2307).rgb)*.07027;
 gl_FragColor=vec4(x,1.);}
 `;
 const cinemaComposite=`
 uniform sampler2D image;uniform sampler2D depthImage;uniform sampler2D bloomImage;
 uniform mat4 inverseProjection;uniform mat4 projection;uniform mat4 worldFromView;
 uniform vec2 pixel;uniform float exposure;uniform float theme;uniform float dusk;uniform float ortho;uniform float premultiply;uniform float uOfficeCinemaSignature;uniform float mobileStride;
 varying vec2 vUv;
 vec3 viewPos(vec2 uv,float d){vec4 p=inverseProjection*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
 float luminance(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 vec3 srgb(vec3 x){return mix(12.92*x,1.055*pow(max(x,0.),vec3(.4166667))-.055,step(vec3(.0031308),x));}
 void main(){
  vec4 source=texture2D(image,vUv);
  float d=texture2D(depthImage,vUv).r;
  vec3 c=source.rgb;
  if(d<.99999){
   vec3 p=viewPos(vUv,d),px=viewPos(vUv+vec2(pixel.x,0.),texture2D(depthImage,vUv+vec2(pixel.x,0.)).r),py=viewPos(vUv+vec2(0.,pixel.y),texture2D(depthImage,vUv+vec2(0.,pixel.y)).r);
   vec3 crossNormal=cross(px-p,py-p);vec3 n=crossNormal/max(length(crossNormal),.0000001);if(dot(n,-p)<0.)n=-n;
   float valid=step(length(px-p),1.2)*step(length(py-p),1.2);
   float occ=0.;float weight=0.;float stride=max(1.,mobileStride);
   // Real depth-based ambient occlusion, multiple radii, reject far silhouettes.
   for(int j=0;j<12;j++){
    float k=float(j)*stride;if(k>=12.)break;float a=float(j)*2.399963;float radius=2.+2.65*k;
    vec2 uv=clamp(vUv+vec2(cos(a),sin(a))*pixel*radius,vec2(.002),vec2(.998));
    float nd=texture2D(depthImage,uv).r;
    vec3 dp=viewPos(uv,nd)-p;float len=length(dp);
    float w=(1.-smoothstep(.12,1.85,len))*step(nd,.99999);
    float f=max(0.,dot(n,dp/max(.0001,len))-.09);
    occ+=w*f;weight+=w;
   }
   float ao=clamp(occ/max(2.5/stride,weight)*2.9,0.,.75)*valid;
   c*=1.-ao*.75;
   // Actual screen-space reflection ray march; only predominantly upward
   // surfaces, no fictitious reflection on vertical objects; offscreen miss
   // falls back to original material's analytic sky reflection.
   vec3 wn=(worldFromView*vec4(n,0.)).xyz;
   float floorMask=smoothstep(.68,.94,wn.y)*valid;
   vec3 floorWorld=(worldFromView*vec4(p,1.)).xyz;
   if(theme>2.5&&abs(floorWorld.y)<.10)floorMask*=mix(.12,1.,smoothstep(1.40,1.54,abs(floorWorld.x)));
   // Ultra screen-space directional contact shadows complement the existing
   // Three shadow map. Occluder depth is actual camera depth, no shape proxy.
   if(theme<.5&&floorMask>.08){
    vec3 lw=normalize(ortho>.5?vec3(-9.,18.,11.):vec3(-21.,22.,18.));
    vec3 lv=vec3(dot(lw,worldFromView[0].xyz),dot(lw,worldFromView[1].xyz),dot(lw,worldFromView[2].xyz));
    float shadow=0.;
    for(int j=0;j<20;j++){
     float k=float(j)*stride;if(k>=20.)break;float t=.055+k*.062+k*k*.003;
     vec3 q=p+n*.024+lv*t;vec4 clip=projection*vec4(q,1.);
     vec2 uv=clip.xy/max(.00001,clip.w)*.5+.5;
     if(clip.w<=0.||any(lessThan(uv,vec2(.002)))||any(greaterThan(uv,vec2(.998))))break;
     float sd=texture2D(depthImage,uv).r;float dz=viewPos(uv,sd).z-q.z;
     if(sd<.99999&&dz>.012&&dz<.105+t*.075&&distance(uv,vUv)>length(pixel)*2.){
      shadow=max(shadow,1.-smoothstep(.2,2.4,t));break;
     }
    }
    c*=1.-shadow*floorMask*.48;
   }
   if(theme<.5&&ortho<.5){vec3 worldP=(worldFromView*vec4(p,1.)).xyz;float saturation=max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b);floorMask*=1.-smoothstep(.15,.55,worldP.y);floorMask*=1.-smoothstep(.18,.48,saturation);}
   if(floorMask>.05){
    vec3 ray=reflect(ortho>.5?vec3(0.,0.,-1.):normalize(p),n);
    vec3 origin=p+n*.08;vec3 reflection=vec3(0.);float hit=0.;
    for(int j=0;j<26;j++){
     float k=float(j)*stride;if(k>=26.)break;float t=.15+k*.16+k*k*.009;
     vec3 q=origin+ray*t;vec4 clip=projection*vec4(q,1.);
     vec2 uv=clip.xy/max(.00001,clip.w)*.5+.5;
     if(clip.w<=0.||any(lessThan(uv,vec2(.018)))||any(greaterThan(uv,vec2(.982))))break;
     float sd=texture2D(depthImage,uv).r;float dz=viewPos(uv,sd).z-q.z;
     if(sd<.99999&&dz>.015&&dz<.24+.022*t&&distance(uv,vUv)>length(pixel)*5.){
      vec2 blurStep=pixel*1.35;reflection=texture2D(image,uv).rgb*.5+(texture2D(image,uv+vec2(blurStep.x,0.)).rgb+texture2D(image,uv-vec2(blurStep.x,0.)).rgb+texture2D(image,uv+vec2(0.,blurStep.y)).rgb+texture2D(image,uv-vec2(0.,blurStep.y)).rgb)*.125;hit=(1.-smoothstep(2.5,8.,t))*(1.-smoothstep(.35,.5,max(abs(uv.x-.5),abs(uv.y-.5))));break;
     }
    }
    float fres=pow(1.-clamp(abs(dot(n,ortho>.5?vec3(0.,0.,1.):normalize(-p))),0.,1.),2.);
    c=mix(c,reflection*.78+vec3(.025,.037,.055),floorMask*hit*(.14+.30*fres));
   }
   // Depth-based air perspective in large urban views, no UI washout.
   if(theme<.5&&ortho<.5){float haze=1.-exp(-length(p)*.0035);c=mix(c,mix(vec3(.26,.39,.59),vec3(.13,.16,.29),dusk),haze*.62);}
  }
  vec3 glow=texture2D(bloomImage,vUv).rgb;
  float lum=luminance(c);
  vec3 shadows=mix(vec3(.62,.85,1.18),vec3(.76,.67,1.18),step(2.5,theme));
  vec3 warm=mix(vec3(1.13,1.02,.86),vec3(1.22,1.01,.70),step(1.5,theme));
  c*=mix(shadows,warm,smoothstep(.035,.65,lum));
  c+=glow*(theme>2.5?.92:theme>1.5?.46:.34);
  // Gentle selective warm highlight halation and deep colour separation.
  c+=max(vec3(0.),glow-vec3(.18)) * vec3(.23,.095,.028);
  vec2 vign=(vUv-.5)*vec2(1.05,1.);
  c*=1.-smoothstep(.24,.70,length(vign))*.31;
  c=max(c-vec3(.009),0.);
  c=film(c*exposure*(theme>2.5?1.17:theme>.5?.77:1.03));
  float l=luminance(c);c=mix(vec3(l),c,1.12);
  float alpha=max(source.a,clamp(luminance(glow)*.38,0.,.48));
  gl_FragColor=vec4(srgb(c)*mix(1.,alpha,premultiply),alpha+uOfficeCinemaSignature*0.);
 }
 `;
 function releaseCinema(s){
  if(!s.target)return;
  s.target?.dispose();s.bloomA?.dispose();s.bloomB?.dispose();s.extract?.dispose();s.blur?.dispose();s.composite?.dispose();s.quad?.geometry?.dispose();
  s.target=s.bloomA=s.bloomB=s.extract=s.blur=s.composite=s.quad=s.scene=s.cam=null;
  cinemaStates.delete(s);
 }
 function createCinema(s,w,h){
  const T=s.T,r=s.renderer;
  const type=r.extensions?.has?.("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType;
  const texOpts={type,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,stencilBuffer:false};
  s.target=new T.WebGLRenderTarget(w,h,{...texOpts,depthBuffer:true});
  s.target.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
  s.bloomA=new T.WebGLRenderTarget(Math.ceil(w/2),Math.ceil(h/2),texOpts);s.bloomB=s.bloomA.clone();
  const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:cinemaVertex,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending});
  s.extract=pass(cinemaExtract,{image:{value:s.target.texture},pixel:{value:new T.Vector2()},theme:{value:0}});
  s.blur=pass(cinemaBlur,{image:{value:s.bloomA.texture},direction:{value:new T.Vector2()}});
  s.composite=pass(cinemaComposite,{image:{value:s.target.texture},depthImage:{value:s.target.depthTexture},bloomImage:{value:s.bloomA.texture},pixel:{value:new T.Vector2()},inverseProjection:{value:new T.Matrix4()},projection:{value:new T.Matrix4()},worldFromView:{value:new T.Matrix4()},exposure:{value:1},theme:{value:0},dusk:{value:0},ortho:{value:0},premultiply:{value:0},mobileStride:{value:1},uOfficeCinemaSignature:{value:0}});
  s.scene=new T.Scene();s.cam=new T.Camera();s.quad=new T.Mesh(new T.PlaneGeometry(2,2),s.extract);s.quad.frustumCulled=false;s.scene.add(s.quad);
  s.w=w;s.h=h;cinemaStates.add(s);
 }
 function renderCinema(s,scene,camera){
  const r=s.renderer,T=s.T,raw=s.raw;
  if(mode!=="ultra"||failed||s.failed||r.getRenderTarget()!==null||r.getScissorTest?.()||r.xr?.isPresenting)return raw(scene,camera);
  if(!r.capabilities?.isWebGL2){downgradeCinema(s);return raw(scene,camera);}
  const size=r.getDrawingBufferSize(s.size),w=Math.max(1,size.x|0),h=Math.max(1,size.y|0);
  // Bound memory independently of logical game viewport; full scene stays in
  // correct aspect ratio, no high-precision allocation on unsupported GPUs.
  if(w>4096||h>4096||w*h>8000000){downgradeCinema(s);return raw(scene,camera);}
  const reset=r.info?.autoReset,autoClear=r.autoClear;
  try{
   if(!s.target)createCinema(s,w,h);
   else if(w!==s.w||h!==s.h){s.target.setSize(w,h);s.bloomA.setSize(Math.ceil(w/2),Math.ceil(h/2));s.bloomB.setSize(Math.ceil(w/2),Math.ceil(h/2));s.w=w;s.h=h;}
   const draw=(m,target)=>{s.quad.material=m;r.setRenderTarget(target);r.clear(true,false,false);raw(s.scene,s.cam);};
   r.setRenderTarget(s.target);
   const gl=r.getContext();
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Ultra framebuffer unavailable");
   r.clear(true,true,true);raw(scene,camera);if(s.failed)throw Error("Ultra scene shader failed");
   if(r.info)r.info.autoReset=false;r.autoClear=false;
   s.extract.uniforms.pixel.value.set(1/w,1/h);s.extract.uniforms.theme.value=uTheme.value;draw(s.extract,s.bloomA);
   s.blur.uniforms.image.value=s.bloomA.texture;s.blur.uniforms.direction.value.set(2/s.bloomA.width,0);draw(s.blur,s.bloomB);
   s.blur.uniforms.image.value=s.bloomB.texture;s.blur.uniforms.direction.value.set(0,2/s.bloomA.height);draw(s.blur,s.bloomA);
   const u=s.composite.uniforms;u.pixel.value.set(1/w,1/h);u.inverseProjection.value.copy(camera.projectionMatrixInverse);u.projection.value.copy(camera.projectionMatrix);u.worldFromView.value.copy(camera.matrixWorld);u.ortho.value=camera.isOrthographicCamera?1:0;u.exposure.value=r.toneMappingExposure||1;u.theme.value=uTheme.value;u.dusk.value=uEvening.value;u.premultiply.value=gl.getContextAttributes?.()?.premultipliedAlpha?1:0;u.mobileStride.value=mobileUltra()?2:1;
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
  renderer.render=(scene,camera)=>renderCinema(s,scene,camera);
  if(dispose)renderer.dispose=()=>{releaseCinema(s);return dispose();};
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
 function stats(){const counts={};for(const s of tracked.values())counts[s.profile]=(counts[s.profile]||0)+1;return {mode,failed,cinemaFailed,evening,materials:tracked.size,profiles:counts,quality:uQuality.value,extraPasses:mode==="ultra"&&cinemaStates.size?4:0,textureAllocations:(shadowResources?1:0)+cinemaStates.size*4};}
 return Object.freeze({setMode,setEvening,setRoom,setRoomShadow,clearRoomShadow,pixelRatio,lighting,decorate,undecorate,classify,guard,stats,automatic,normalMode,mobileUltra,frameInterval,shadowResolution,cinemaShaders:Object.freeze({vertex:cinemaVertex,extract:cinemaExtract,blur:cinemaBlur,composite:cinemaComposite}),profiles:props});
});
