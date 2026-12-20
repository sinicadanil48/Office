// Per-actor draw batching is temporary. Animation, raycasts, bounds and
// shadow invalidation still see the original procedural rig outside the render.
(function(root){
 "use strict";
 function create(THREE){
  const cache=new WeakMap(),inverse=new THREE.Matrix4(),local=new THREE.Matrix4();
  let disabled=false;
  const defaultCallbacks=THREE.Object3D.prototype;
  const compatible=(mesh)=>mesh?.isMesh&&!mesh.isInstancedMesh&&!mesh.isSkinnedMesh&&!mesh.morphTargetInfluences&&
   mesh.geometry?.isBufferGeometry&&mesh.material?.isMeshStandardMaterial&&!mesh.material.transparent&&
   mesh.material.alphaTest===0&&mesh.renderOrder===0&&!mesh.customDepthMaterial&&!mesh.customDistanceMaterial&&
   mesh.onBeforeRender===defaultCallbacks.onBeforeRender&&mesh.onAfterRender===defaultCallbacks.onAfterRender&&
   mesh.onBeforeShadow===defaultCallbacks.onBeforeShadow&&mesh.onAfterShadow===defaultCallbacks.onAfterShadow;
  function visibleWithin(node,ancestor){
   for(let p=node;p;p=p.parent){
    if(!p.visible)return false;
    if(p===ancestor)return true;
    if(p.renderOrder!==0)return false;
   }
   return false;
  }
  function build(actor){
   const parts=actor.userData.officeRigDrawParts||[],groups=new Map();
   for(const mesh of parts){
    if(!compatible(mesh))continue;
    const key=[mesh.geometry.uuid,mesh.material.uuid,mesh.castShadow,mesh.receiveShadow,mesh.layers.mask,mesh.frustumCulled].join("|");
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(mesh);
   }
   const result=[];
   for(const sources of groups.values()){
    if(sources.length<2)continue;
    const source=sources[0],mesh=new THREE.InstancedMesh(source.geometry,source.material,sources.length);
    mesh.name="OfficeRigRenderBatch";
    mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow;
    mesh.layers.mask=source.layers.mask;mesh.frustumCulled=source.frustumCulled;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.matrixAutoUpdate=false;
    result.push({mesh,sources,ready:false});
   }
   return result;
  }
  function eligible(actor,mesh,source){
   return compatible(source)&&visibleWithin(source,actor)&&
    source.geometry===mesh.geometry&&source.material===mesh.material&&
    source.castShadow===mesh.castShadow&&source.receiveShadow===mesh.receiveShadow&&
    source.layers.mask===mesh.layers.mask&&source.frustumCulled===mesh.frustumCulled;
  }
  function matrixUsable(matrix){
   // InstancedMesh standard normals support rotation+axis scale, not a local shear
   // (or a mirrored instance). Fall back to the original meshes for those cases.
   const e=matrix.elements;
   const xx=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],yy=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],zz=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];
   const det=e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5]);
   if(!(xx>1e-12&&yy>1e-12&&zz>1e-12&&det>0))return false;
   const xy=e[0]*e[4]+e[1]*e[5]+e[2]*e[6],xz=e[0]*e[8]+e[1]*e[9]+e[2]*e[10],yz=e[4]*e[8]+e[5]*e[9]+e[6]*e[10];
   return xy*xy<=1e-12*xx*yy&&xz*xz<=1e-12*xx*zz&&yz*yz<=1e-12*yy*zz;
  }
  function prepare(actor,group){
   const {mesh,sources}=group;
   if(!sources.every(source=>eligible(actor,mesh,source)))return false;
   let changed=!group.ready;
   const target=mesh.instanceMatrix.array;
   for(let i=0;i<sources.length;i++){
    local.multiplyMatrices(inverse,sources[i].matrixWorld);
    if(!matrixUsable(local)){group.ready=false;return false;}
    for(let k=0;k<16;k++){
     const v=Math.fround(local.elements[k]),at=i*16+k;
     if(target[at]!==v){target[at]=v;changed=true;}
    }
   }
   if(changed){
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    group.ready=true;
   }
   mesh.matrixWorld.copy(actor.matrixWorld);
   return true;
  }
  function draw(scene,actors,render){
   if(disabled)return render();
   const attached=[];
   function restore(){
    for(let i=attached.length-1;i>=0;i--){
     const {mesh,sources}=attached[i];
     for(const source of sources)source.visible=true;
     mesh.removeFromParent();
    }
   }
   try{
    for(const actor of actors){
     if(!actor?.userData?.officeRigDrawParts||!visibleWithin(actor,scene)||!(actor.matrixWorld.determinant()>0))continue;
     let groups=cache.get(actor);
     if(!groups){groups=build(actor);cache.set(actor,groups);}
     inverse.copy(actor.matrixWorld).invert();
     for(const group of groups){
      if(!prepare(actor,group))continue;
      attached.push(group);
      actor.add(group.mesh);
      for(const source of group.sources)source.visible=false;
     }
    }
   }catch(error){
    restore();disabled=true;
    console.warn("Office rig batching disabled; rendering the unchanged individual meshes.",error);
    return render();
   }
   try{return render();}finally{restore();}
  }
  function release(actor){
   const groups=cache.get(actor);
   if(!groups)return;
   for(const {mesh} of groups)mesh.dispose();
   cache.delete(actor);
  }
  return {draw,release};
 }
 const api={create};
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 else root.OfficeRigDraw=api;
})(globalThis);
