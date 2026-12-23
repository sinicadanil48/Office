const {test}=require("node:test"),A=require("node:assert/strict"),crypto=require("crypto");
const parts=new Set(["Jacket","Head","Sleeve","Leg","Shin"]);
const hash=a=>crypto.createHash("sha256").update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest("hex");
function geometryKey(m){return [m.geometry.index?hash(m.geometry.index.array):"",...Object.values(m.geometry.attributes).map(a=>hash(a.array)),m.material.customProgramCacheKey()].join(":")}
function matrixKey(m){return [...new Float32Array(m)].join(",")}
function visible(m){for(let p=m;p;p=p.parent)if(!p.visible)return false;return true}
const layout=[{id:1,type:'poker',x:4,y:3,turn:0,paid:true},{id:2,type:'bar',x:7,y:0,turn:0,paid:true},{id:3,type:'slot',x:1,y:2,turn:0,paid:true},{id:4,type:'seat',x:1,y:6,turn:0,paid:true},{id:5,type:'desk',x:2,y:0,turn:0,paid:true},{id:6,type:'bar',x:7,y:7,turn:2,paid:true}];
test("Atlas body batches preserve every visible body transform/material and original ray hit in actual ambient cohort",async()=>{
 const T=await import("../atlas/three.module.js"),{populate}=await import("../atlas/company.mjs?v=barfix1"),{atlasRigBatches}=await import("../atlas/rig-batches.mjs?v=perf83"),{free}=await import("../atlas/atelier.mjs?v=barfix1");
 let visit=0;const scene=new T.Scene(),actors=new T.Group();scene.add(actors);
 const crew=populate(T,actors,layout,2,null,{ambient:true,guard:true,visitorSeed:457,training:()=>({}),nextVisitId:()=>++visit});
 const camera=new T.OrthographicCamera(-8,8,7,-7,.1,80);camera.position.set(15,15,15);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const helper=atlasRigBatches(T,scene,actors);helper.bind();
 const group=scene.children.find(x=>x.name==="Atlas body batches");A.ok(group.children.length>0);
 const frustum=new T.Frustum(),vp=new T.Matrix4(),matrix=new T.Matrix4(),stats=[];
 for(let frame=1;frame<=3200;frame++){
  const t=frame*.05;crew.advanceBar?.(.05);crew.forEach((act,i)=>act(t+i*1.211,.05,t));
  if(frame%40!==0)continue;
  scene.updateMatrixWorld(true);helper.flush(camera);frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const baseline=[],actual=[];let before=0,after=0;
  actors.traverse(m=>{if(m.isMesh&&parts.has(m.name)&&visible(m)&&(!m.frustumCulled||frustum.intersectsObject(m))){const k=geometryKey(m)+"|"+matrixKey(m.matrixWorld.elements);baseline.push(k);before++;if(m.layers.mask&1){actual.push(k);after++;}}});
  for(const m of group.children){if(!visible(m)||!m.count)continue;after++;const key=geometryKey(m);for(let n=0;n<m.count;n++){m.getMatrixAt(n,matrix);actual.push(key+"|"+matrixKey(matrix.elements));}}
  A.deepEqual(actual.sort(),baseline.sort());stats.push([before,after]);
  const versions=group.children.map(x=>x.instanceMatrix.version);helper.flush(camera);A.deepEqual(group.children.map(x=>x.instanceMatrix.version),versions,"unchanged batch matrices should not upload again");
 }
 A.ok(stats.some(([a,b])=>a>=56&&b<a*.72),JSON.stringify(stats));
 const ray=new T.Raycaster();ray.layers.enable(1);const hits=[];
 for(let k=0;k<117;k++){ray.setFromCamera({x:(k%13)/6-1,y:Math.floor(k/13)/4-1},camera);hits.push(ray.intersectObject(actors,true).map(x=>[x.object.uuid,x.faceIndex,x.distance]));}
 helper.clear();for(let k=0;k<117;k++){ray.setFromCamera({x:(k%13)/6-1,y:Math.floor(k/13)/4-1},camera);A.deepEqual(ray.intersectObject(actors,true).map(x=>[x.object.uuid,x.faceIndex,x.distance]),hits[k]);}
 helper.bind();scene.updateMatrixWorld(true);actors.visible=false;helper.flush(camera);A.equal(group.visible,false);actors.visible=true;
 const source=group.children[0].geometry,mat=group.children[0].material;let disposes=0;source.addEventListener("dispose",()=>disposes++);mat.addEventListener("dispose",()=>disposes++);
 helper.dispose();A.equal(disposes,0);free(actors);A.equal(disposes,2);
 const sum=stats.reduce((a,[b,n])=>[a[0]+b,a[1]+n],[0,0]);console.log("Atlas actual ambient body draw submissions",sum[0],"->",sum[1],"across",stats.length,"sample frames");
});
test("Atlas identical actor meshes preserve exact shader material, drink-child visibility and hidden rigs in both routes",async()=>{
 const T=await import("../atlas/three.module.js"),{createAtlasFigure}=await import("../atlas/company.mjs?v=barfix1"),{atlasRigBatches}=await import("../atlas/rig-batches.mjs?v=perf83");
 const scene=new T.Scene(),actors=new T.Group();scene.add(actors);
 for(let i=0;i<8;i++){const f=createAtlasFigure(T,"guest",i);f.group.position.set(i%4-2,0,Math.floor(i/4));f.pose(1,false,.8,.54,0,{bar:"sip",drink:0});actors.add(f.group)}
 const originals=[];actors.traverse(m=>{if(m.isMesh&&parts.has(m.name))originals.push(m)});
 const helper=atlasRigBatches(T,scene,actors);helper.bind();const group=scene.children.find(x=>x.name==="Atlas body batches");
 for(const m of group.children){A.ok(originals.some(x=>x.material===m.material&&x.geometry===m.geometry));A.match(m.material.customProgramCacheKey(),/office-art-v7\|baked/)}
 actors.traverse(m=>{if(m.isMesh&&!parts.has(m.name))A.equal(m.layers.mask,1)});
 const camera=new T.OrthographicCamera(-8,8,8,-8,.1,80);camera.position.set(15,15,15);camera.lookAt(0,0,0);camera.updateMatrixWorld();
 scene.updateMatrixWorld(true);helper.flush(camera);const before=group.children.reduce((sum,m)=>sum+m.count,0);
 actors.children[0].visible=false;helper.flush(camera);A.equal(group.children.reduce((sum,m)=>sum+m.count,0),before-8);
 helper.dispose();
 for(const path of ["../atlas/room.mjs","../atlas-pilot/room.mjs"]){const src=require("fs").readFileSync(require.resolve(path),"utf8");A.match(src,/renderer.capabilities\?\.isWebGL2\|\|renderer.extensions\?\.has\("ANGLE_instanced_arrays"\)/);A.match(src,/bodies\?\.bind\(\)/);A.match(src,/ray.layers.enable\(1\)/);A.match(src,/bodies\?\.dispose\(\);free\(scene\)/);}
});
