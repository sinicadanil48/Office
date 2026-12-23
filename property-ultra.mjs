// Real property geometry, and bounded Ultra-only render work. No economy or authority dependencies.
export function westWindows(){
 const openings=[];
 for(const z of [-3.72,-1.19,1.34,3.87])
  for(const [z0,z1] of [[z-.93,z-.045],[z+.045,z+.93]])
   for(const [y0,y1] of [[1.365,2.38],[2.46,2.995]])openings.push({x:-5.705,y0,y1,z0,z1});
 return openings;
}
export function atlasLamps(halfW,halfD){
 // The seven existing wall emitters in palace.gallery: five west and two rear.
 const points=Array.from({length:5},(_,i)=>({x:-halfW+.38,y:2.02,z:(i-2)*2.735,tx:-halfW+2.25,tz:(i-2)*2.735+.23}));
 for(const x of [-4.7,4.7])points.push({x,y:2.12,z:-halfD+.66,tx:x,tz:-halfD+2.35});
 return points;
}
export function markPropertyCasters(root){
 root?.traverse?.(m=>{
  const a=m.material;if(!m.isMesh||!a||Array.isArray(a)||a.transparent||!a.depthWrite||a.colorWrite===false||a.map||a.alphaMap||m.name.includes('shadow'))return;
  m.castShadow=true;
 });
}
export function propertyUltra(T,scene,renderer,kind){
 let active=false,record=null,light=null,shadowPlane=null,oldShadow=null,nextShadow=0;
 const api=()=>globalThis.OfficeShaderArt;
 const supported=()=>!renderer.software&&renderer.capabilities?.isWebGL2&&api()?.registerPropertyFloor;
 function hide(){
  if(!active)return;
  api().clearOfficeFloor();active=false;
  if(light){scene.remove(light,light.target);light.shadow?.dispose();light=null;}
  if(shadowPlane){scene.remove(shadowPlane);shadowPlane.geometry.dispose();shadowPlane.material.dispose();shadowPlane=null;}
  if(oldShadow){Object.assign(renderer.shadowMap,oldShadow);oldShadow=null;}
 }
 function register(floor,group,bounds,windows,lamps,exclusions=[]){
  hide();record={floor,group,bounds,windows,lamps,exclusions};nextShadow=0;
 }
 let lastStamp=null;
 // Actor batches mark their buffers dirty every tick, even for an identical
 // pose. Compare quantized transforms rather than the upload version.
 function casterStamp(){
  let hash=2166136261;
  const add=x=>{hash=Math.imul(hash^(x|0),16777619);};
  function matrix(a,n){for(let i=0;i<n;i++)add(Math.round(a[i]*256));}
  scene.traverseVisible(n=>{
   if(!n.isMesh||!n.castShadow)return;
   add(n.id);add(n.geometry?.id);add(n.geometry?.attributes?.position?.version);
   matrix(n.matrixWorld.elements,16);
   if(n.isInstancedMesh){add(n.count);matrix(n.instanceMatrix.array,n.count*16);}
  });
  return hash;
 }
 function before(now,inside=true){
  if(!inside||!record||!supported()||!api().isUltra()){hide();return;}
  if(!active){
   active=true;const {floor,group,bounds,windows,lamps,exclusions}=record,[x,z,w,d]=bounds;
   api().setEvening(false);
   // The existing shadow map is reused by 30fps base and cached mirror draws.
   // No extra environment render; only a 512/1024 directional light depth map at 8/12Hz.
   oldShadow={enabled:renderer.shadowMap.enabled,type:renderer.shadowMap.type,autoUpdate:renderer.shadowMap.autoUpdate,needsUpdate:renderer.shadowMap.needsUpdate};
   Object.assign(renderer.shadowMap,{enabled:true,type:T.PCFSoftShadowMap,autoUpdate:false,needsUpdate:true});
   const mobile=api().mobileUltra();light=new T.DirectionalLight(kind==='atlas'?0xffbd70:0xffe6c6,1);
   light.position.set(-15.8,10,-4.9);light.target.position.set(x+w/2,0,z+d/2);
   if(kind==='atlas')light.position.set(-10,16,-7);
   light.castShadow=true;light.shadow.mapSize.set(mobile?512:1024,mobile?512:1024);
   Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:48});light.shadow.camera.updateProjectionMatrix();
   light.shadow.bias=-.00035;light.shadow.normalBias=.018;light.shadow.radius=2;
   scene.add(light,light.target);
   shadowPlane=new T.Mesh(new T.PlaneGeometry(w-.04,d-.04),new T.ShadowMaterial({opacity:kind==='atlas'?.24:.38,depthWrite:false,transparent:true,color:0x161b29}));
   shadowPlane.rotation.x=-Math.PI/2;shadowPlane.position.set(x+w/2,.016,z+d/2);shadowPlane.renderOrder=3;shadowPlane.receiveShadow=true;shadowPlane.raycast=()=>{};shadowPlane.name="PropertyUltraShadowReceiver";
   scene.add(shadowPlane);scene.updateMatrixWorld(true);
   api().registerPropertyFloor(T,floor,group,{bounds,windows,lamps,sun:lamps.length?null:light,exclusions:[...exclusions,()=>shadowPlane]});api().setOfficeFloorActive(true);
   nextShadow=0;
  }
  if(now>=nextShadow){
   if(api().v9){
    const stamp=casterStamp();
    if(!nextShadow||stamp!==lastStamp){renderer.shadowMap.needsUpdate=true;api().shadowChanged();}
    lastStamp=stamp;nextShadow=now+(api().v9Stats().busy?125:250);
   }else{renderer.shadowMap.needsUpdate=true;nextShadow=now+(api().mobileUltra()?125:84);}
  }
 }
 function dirty(){nextShadow=0;}
 function dispose(){hide();record=null;}
 return {register,before,dirty,dispose};
}
