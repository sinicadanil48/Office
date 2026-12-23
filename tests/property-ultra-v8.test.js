const {test}=require('node:test'),A=require('node:assert/strict'),T=require('three'),fs=require('node:fs');
const shader=require('../office-shader-art.js');
test('Property Ultra uses actual west window openings and existing sconce positions, without real player authority',async()=>{
 const {westWindows,atlasLamps,markPropertyCasters}=await import('../property-ultra.mjs');
 const windows=westWindows();A.equal(windows.length,16);A.equal(new Set(windows.map(w=>w.x)).size,1);A.ok(windows.every(w=>w.x===-5.705&&w.z0<w.z1&&w.y0<w.y1));
 const lamps=atlasLamps(6,6.84);A.equal(lamps.length,7);A.equal(lamps.filter(l=>l.x===-5.62).length,5);
 const group=new T.Group(),body=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()),glass=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true}));group.add(body,glass);markPropertyCasters(group);A.equal(body.castShadow,true);A.equal(glass.castShadow,false);
 A.match(fs.readFileSync(require.resolve('../hospitality-pilot/models.mjs'),'utf8'),/p.make\('property-floor'\)/);A.match(fs.readFileSync(require.resolve('../atlas/palace.mjs'),'utf8'),/floor:plane/);
});
test('Property shadow map is lazy, throttled and removed with renderer state restored',async()=>{
 const {propertyUltra,westWindows}=await import('../property-ultra.mjs');
 const scene=new T.Scene(),group=new T.Group(),floor=new T.Mesh(new T.PlaneGeometry(12,10),new T.MeshBasicMaterial());group.add(floor);scene.add(group);
 const old=globalThis.OfficeShaderArt;let mode='balanced',registered=null,cleared=0;
 globalThis.OfficeShaderArt={registerPropertyFloor(...args){registered=args;},setOfficeFloorActive(){},clearOfficeFloor(){cleared++;},setEvening(){},isUltra:()=>mode==='ultra',mobileUltra:()=>true};
 try{
 const shadowMap={enabled:false,type:T.BasicShadowMap,autoUpdate:true,needsUpdate:false},renderer={shadowMap,capabilities:{isWebGL2:true}},art=propertyUltra(T,scene,renderer,'hospitality');
 art.register(floor,group,[-6.1,-5.3,12.2,10.6],westWindows(),[]);art.before(10,true);A.equal(scene.children.length,1);A.equal(shadowMap.enabled,false);A.equal(registered,null);
 mode='ultra';art.before(20,true);A.equal(registered[1],floor);A.equal(registered[3].bounds[2],12.2);A.equal(scene.children.length,4);let light=scene.children.find(o=>o.isDirectionalLight),plane=scene.getObjectByName('PropertyUltraShadowReceiver');A.equal(light.shadow.mapSize.x,512);A.equal(plane.receiveShadow,true);A.equal(shadowMap.needsUpdate,true);A.equal(shadowMap.autoUpdate,false);
 shadowMap.needsUpdate=false;art.before(120,true);A.equal(shadowMap.needsUpdate,false);art.before(145,true);A.equal(shadowMap.needsUpdate,true);shadowMap.needsUpdate=false;art.dirty();art.before(146,true);A.equal(shadowMap.needsUpdate,true);
 let disposed=0;plane.geometry.addEventListener('dispose',()=>disposed++);plane.material.addEventListener('dispose',()=>disposed++);
 mode='balanced';art.before(147,true);A.equal(cleared,1);A.equal(disposed,2);A.equal(scene.children.length,1);A.deepEqual(shadowMap,{enabled:false,type:T.BasicShadowMap,autoUpdate:true,needsUpdate:false});
 mode='ultra';art.before(250,true);A.equal(scene.children.length,4);art.before(251,false);A.equal(scene.children.length,1);art.dispose();A.equal(cleared,2);
 }finally{globalThis.OfficeShaderArt=old}
});
test('Property floor shader reuses V7 reflection projection, confines atlas reflection to stone and disables redundant SSR only for physical halls',()=>{
 const m=shader.decorate(new T.MeshBasicMaterial({vertexColors:true}),'propertyFloor'),code={vertexShader:T.ShaderLib.basic.vertexShader,fragmentShader:T.ShaderLib.basic.fragmentShader,uniforms:{}};m.onBeforeCompile(code,{});A.match(code.fragmentShader,/uOfficeMirrorMatrix\*vec4\(position,1\.\)/);A.match(code.fragmentShader,/smoothstep\(1\.50,1\.72,abs\(position\.x\)\)/);A.match(shader.cinemaShaders.composite,/if\(propertyMirror<\.5&&floorMask/);A.match(shader.cinemaShaders.composite,/mix\(\.66,\.32,propertyMirror\)/);A.match(code.fragmentShader,/uOfficeArtQuality>0\.0 && true/);
 const npc=shader.decorate(new T.MeshBasicMaterial({vertexColors:true}),'bakedNpcUltra'),k={vertexShader:T.ShaderLib.basic.vertexShader,fragmentShader:T.ShaderLib.basic.fragmentShader,uniforms:{}};npc.onBeforeCompile(k,{});A.match(k.fragmentShader,/uOfficeArtQuality>0\.0 && false/);m.dispose();npc.dispose();
});
