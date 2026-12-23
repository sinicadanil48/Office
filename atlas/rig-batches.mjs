// Hardware-only body instancing. Preserve the original articulated mesh
// hierarchy for posing, hit testing, drink props, mood and shadow logic.
// Batch only opaque baked pieces with byte-identical attributes/indices and
// material program. Use the actual source geometry and V4 material (no
// cloned material, new shading, or second actor controller).
const parts=new Set(["Jacket","Head","Sleeve","Leg","Shin"]);
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function geometryMatches(a,b){
 const keys=Object.keys(a.attributes);
 if(keys.length!==Object.keys(b.attributes).length||keys.some(k=>!b.attributes[k]||a.attributes[k].itemSize!==b.attributes[k].itemSize||a.attributes[k].normalized!==b.attributes[k].normalized||!same(a.attributes[k].array,b.attributes[k].array)))return false;
 return !a.index&&!b.index||!!a.index&&!!b.index&&same(a.index.array,b.index.array);
}
export function atlasRigBatches(T,scene,actors){
 const group=new T.Group(),frustum=new T.Frustum(),vp=new T.Matrix4(),batches=[];
 group.name="Atlas body batches";group.matrixAutoUpdate=false;scene.add(group);group.updateMatrixWorld(true);
 function clear(){
  for(const b of batches){
   for(const p of b.members)p.mesh.layers.mask=p.mask;
   group.remove(b.mesh);b.mesh.dispose();
   // Its geometry/material belong to the unchanged source body mesh.
   // free(actors) disposes them exactly once after this helper clears.
  }
  batches.length=0;group.visible=false;
 }
 function eligible(m){
  const g=m.geometry,a=m.material;
  return m.isMesh&&parts.has(m.name)&&g?.attributes.position&&g.attributes.color&&
   !g.morphAttributes.position&&!m.isSkinnedMesh&&!m.isInstancedMesh&&a?.isMeshBasicMaterial&&
   a.vertexColors&&a.visible&&!a.transparent&&a.opacity===1&&a.depthWrite&&a.depthTest&&a.color?.getHex()===0xffffff&&
   a.side===T.FrontSide&&a.blending===T.NormalBlending&&!a.map&&!a.alphaMap&&!a.wireframe&&m.layers.mask===1;
 }
 function bind(){
  clear();const candidates=new Map();
  for(const rig of actors.children){
   if(!rig.isGroup)continue;
   rig.traverse(m=>{
    if(!eligible(m))return;
    const g=m.geometry,a=m.material,key=[m.name,g.attributes.position.count,g.index?.count??0,a.customProgramCacheKey?.(),a.toneMapped,a.colorWrite,a.depthFunc,a.polygonOffset,a.polygonOffsetFactor,a.polygonOffsetUnits,m.renderOrder,m.frustumCulled].join("|");
    let bucket=candidates.get(key);if(!bucket){bucket=[];candidates.set(key,bucket);}
    let b=bucket.find(q=>geometryMatches(q.source.geometry,g));
    if(!b){b={source:m,members:[]};bucket.push(b);}
    b.members.push({mesh:m,mask:m.layers.mask});
   });
  }
  for(const bucket of candidates.values())for(const b of bucket){
   if(b.members.length<2)continue;
   const source=b.source;
   b.mesh=new T.InstancedMesh(source.geometry,source.material,b.members.length);
   b.mesh.name="Atlas NPC body";b.mesh.castShadow=true;b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   b.mesh.matrixAutoUpdate=false;b.mesh.frustumCulled=false;b.mesh.renderOrder=source.renderOrder;b.mesh.count=0;b.mesh.visible=false;
   group.add(b.mesh);b.mesh.updateMatrixWorld(true);
   for(const p of b.members)p.mesh.layers.set(1);
   batches.push(b);
  }
  group.visible=actors.visible;
 }
 function visible(m){
  for(let p=m;p;p=p.parent){if(!p.visible)return false;if(p===actors)return true;}
  return false;
 }
 function flush(camera){
  group.visible=actors.visible;
  if(!group.visible)return;
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const b of batches){
   let count=0,changed=false;const buffer=b.mesh.instanceMatrix.array;
   for(const {mesh:m} of b.members){
    if(!visible(m)||!m.material.visible||m.frustumCulled&&!frustum.intersectsObject(m))continue;
    const matrix=m.matrixWorld.elements,offset=count*16;let differs=false;
    for(let i=0;i<16;i++)if(buffer[offset+i]!==Math.fround(matrix[i])){differs=true;break;}
    if(differs){b.mesh.setMatrixAt(count,m.matrixWorld);changed=true;}
    count++;
   }
   b.mesh.count=count;b.mesh.visible=count>0;
   if(changed)b.mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function dispose(){clear();scene.remove(group);}
 return {bind,flush,clear,dispose};
}
