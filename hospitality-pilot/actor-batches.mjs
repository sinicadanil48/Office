// Render the rigid NPC body pieces by instancing identical baked geometry.
// Original articulated rigs stay in the scene: their real poses, nested props,
// projection badges and ray picking keep the same transforms and identities.
// This helper is used only by the hardware renderer (not the CPU rasterizer).
const parts=new Set(['Jacket','Head','Sleeve','Leg','Shin']);
const sameBuffer=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function actorBatches(T,scene){
 const group=new T.Group(),batches=new Map(),entries=new Map(),frustum=new T.Frustum(),viewProjection=new T.Matrix4();
 group.name='instanced-actor-bodies';group.matrixAutoUpdate=false;scene.add(group);
 function matches(a,b){return sameBuffer(a.attributes.position.array,b.attributes.position.array)&&sameBuffer(a.attributes.color.array,b.attributes.color.array)&&(!a.index&&!b.index||!!a.index&&!!b.index&&sameBuffer(a.index.array,b.index.array))}
 function add(figure,role,id){
  const list=[];
  figure.group.traverse(m=>{
   if(!m.isMesh||!parts.has(m.name)||!m.geometry.attributes.color||!m.material.isMeshBasicMaterial)return;
   // Legs and shoes have the same appearance on every figure; head, sleeve
   // and torso also share exact baked colours for each role/palette index.
   const key=m.name==='Leg'||m.name==='Shin'?m.name:m.name+':'+role+':'+id%4;
   let bucket=batches.get(key);if(!bucket){bucket=[];batches.set(key,bucket)}
   let batch=bucket.find(q=>matches(q.geometry,m.geometry));
   if(!batch){batch={geometry:m.geometry.clone(),material:globalThis.OfficeShaderArt.decorate(m.material.clone(),"bakedNpcUltra"),mesh:null,capacity:0,parts:[],count:0};bucket.push(batch)}
   // Do not toggle visibility: animated service props parented to the same
   // sleeve must stay visible. The raycaster keeps layer 1 enabled instead.
   m.layers.set(1);batch.parts.push(m);list.push({batch,m});
  });
  entries.set(figure,list);
 }
 function remove(figure){
  for(const {batch,m} of entries.get(figure)??[]){const i=batch.parts.indexOf(m);if(i>=0)batch.parts.splice(i,1)}
  entries.delete(figure)
 }
 function flush(camera){
  frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const bucket of batches.values())for(const batch of bucket){
   // Match the ordinary renderer's per-mesh camera culling when zoomed in.
   const visible=batch.parts.filter(m=>!m.frustumCulled||frustum.intersectsObject(m)),count=visible.length;
   if(!count){if(batch.mesh)batch.mesh.visible=false;continue}
   if(!batch.mesh||batch.capacity<count){
    if(batch.mesh){group.remove(batch.mesh);batch.mesh.dispose()}
    batch.capacity=2**Math.ceil(Math.log2(count));
    batch.mesh=new T.InstancedMesh(batch.geometry,batch.material,batch.capacity);batch.mesh.name='NPC bodies';batch.mesh.castShadow=true;batch.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.mesh.frustumCulled=false;batch.mesh.matrixAutoUpdate=false;group.add(batch.mesh);batch.mesh.updateMatrixWorld(true)
   }
   batch.mesh.count=count;batch.mesh.visible=true;
   for(let i=0;i<count;i++)batch.mesh.setMatrixAt(i,visible[i].matrixWorld);
   batch.mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function clear(){
  for(const bucket of batches.values())for(const {geometry,material,mesh} of bucket){if(mesh){group.remove(mesh);mesh.dispose()}geometry.dispose();material.dispose()}
  batches.clear();entries.clear()
 }
 function dispose(){clear();scene.remove(group)}
 return {add,remove,flush,clear,dispose}
}
