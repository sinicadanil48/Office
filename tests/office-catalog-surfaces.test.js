const test=require('node:test');
const assert=require('node:assert/strict');
const THREE=require('three');
Object.assign(global,{THREE,window:global});
require('../office-contacts');
require('../office-models');
require('../office-catalog');

// Clip projected triangle pairs; touching edges or points don't overlap.
function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
function inter(a,b){
 let p=a;
 const flip=Math.sign(cross(...b));
 for(let k=0;k<3&&p.length;k++){const a=b[k],z=b[(k+1)%3],next=[];for(let i=0;i<p.length;i++){
 const u=p[i],v=p[(i+1)%p.length],du=cross(a,z,u)*flip,dv=cross(a,z,v)*flip;
 if(du>=0)next.push(u);if((du>=0)!==(dv>=0)){const t=du/(du-dv);next.push([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t]);}
 }p=next;}
 if(p.length<3)return null;
 let area=0;for(let i=1;i+1<p.length;i++)area+=cross(p[0],p[i],p[i+1]);
 return Math.abs(area)>.0000001?p:null;
}

function visibleOverlap(group){
 const epsilon=.0006, vertices=[], opaque=[];
 const ray=new THREE.Raycaster();
 group.updateMatrixWorld(true);
 group.traverse(mesh=>{
  const pos=mesh.geometry?.getAttribute('position'),color=mesh.geometry?.getAttribute('color');
  if(!mesh.isMesh||mesh.material.transparent||!pos||!color)return;
  opaque.push(mesh);
  for(let i=0;i<pos.count;i+=3){
   const points=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(pos,i+j).applyMatrix4(mesh.matrixWorld));
   const normal=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0]));
   if(normal.lengthSq()<1e-14)continue;
   normal.normalize();
   const magnitude=normal.toArray().map(Math.abs),axis=magnitude.indexOf(Math.max(...magnitude));
   if(normal.getComponent(axis)<0)normal.negate();
   const axes=[0,1,2].filter(j=>j!==axis),uv=points.map(p=>axes.map(j=>p.getComponent(j)));
   vertices.push({normal,axis,axes,uv,depth:normal.dot(points[0]),color:[color.getX(i),color.getY(i),color.getZ(i)].join(',')});
  }
 });
 for(let i=0;i<vertices.length;i++)for(let j=i+1;j<vertices.length;j++){
  const a=vertices[i],b=vertices[j];
  if(a.color===b.color||a.axis!==b.axis||Math.abs(a.depth-b.depth)>epsilon||a.normal.dot(b.normal)<.999999)continue;
  const overlap=inter(a.uv,b.uv);
  if(!overlap)continue;
  const point=new THREE.Vector3();
  a.axes.forEach((axis,k)=>point.setComponent(axis,overlap.reduce((s,p)=>s+p[k],0)/overlap.length));
  point.setComponent(a.axis,(a.depth-a.normal.dot(point))/a.normal.getComponent(a.axis));
  for(const side of [-1,1]){
   ray.set(point.clone().addScaledVector(a.normal,side*2),a.normal.clone().multiplyScalar(-side));
   ray.far=2+epsilon*2;
   // Internal joints shouldn't fail: a third surface may cover the whole overlap.
   const hit=ray.intersectObjects(opaque,false)[0];
   if(hit&&hit.distance>2-epsilon*2)return point.toArray().map(n=>n.toFixed(5)).join('/');
  }
 }
 return null;
}
function release(root){
 root.traverse(mesh=>{
  if(OfficeCatalog.release(mesh))return;
  mesh.geometry?.dispose();mesh.material?.dispose();
 });
}
test('surface audit detects differently-colored overlapping faces, not a shallow inset',()=>{
 function sample(x,d){
  const g=new THREE.Group(),kit=OfficeModels.batch(g);
  kit.box(0,.1,0,.2,.2,.2,0xffffff);
  kit.box(x,.12,.02,.2,.2,d,0xff0000);
  kit.finish();
  try{return visibleOverlap(g);}finally{release(g);}
 }
 assert.ok(sample(.04,.16));
 assert.equal(sample(.01,.15),null);
});
test('office catalog has no exposed near-coplanar surfaces of different colors',()=>{
 const multi=new Set(['desk','reception','security','sysadmin']);
 const conflicts=[];
 for(const type of Object.keys(OfficeCatalog.builders))for(const level of multi.has(type)?[1,2,3,4,5,6]:[1]){
  const root=OfficeCatalog.build(type,level);
  OfficeModels.equip(root,type);
  try{
   const point=visibleOverlap(root);
   if(point)conflicts.push(type+' L'+level+' at '+point);
  }finally{release(root);}
 }
 assert.deepEqual(conflicts,[]);
});
test('glass keeps its boundary frame and swinging door, with no center bars',()=>{
 for(const type of ['glass_partition_1','glass_partition_2','glass_wall_door']){
  const root=OfficeCatalog.build(type);
  try{
   root.updateMatrixWorld(true);
   const getHits=(x,y)=>new THREE.Raycaster(new THREE.Vector3(x,y,1),new THREE.Vector3(0,0,-1)).intersectObject(root,true);
   for(const [x,y] of [[0,.46],[0,.49],[0,.59],[0,.72],[.1,.58],[-.1,.58]]){
    const hits=getHits(x,y);
    assert.ok(hits.length&&hits.every(hit=>hit.object.material.transparent),type+' clear glass');
   }
   if(type==='glass_wall_door'){
    assert.ok(getHits(.25,.455).some(hit=>!hit.object.material.transparent),'door handle');
    const {hingePivot}=root.userData;
    assert.ok(hingePivot);
    hingePivot.rotation.y=Math.PI/2;
    root.updateMatrixWorld(true);
    assert.equal(getHits(0,.58).length,0,'open doorway');
   }
  }finally{release(root);}
 }
});

test('each solid partition grants the same comfort and set eligibility as its glass counterpart',()=>{
 const economy=require('../office-economy');
 const fixtures=[['wall_partition_small','glass_partition_1',3],['wall_partition','glass_partition_2',5],['wall_door','glass_wall_door',5]];
 for(const [solid,glass,points] of fixtures){
  const summary=type=>economy.calculateComfortScore([{type:'desk'},{type:'coffee'},{type}]);
  assert.equal(economy.COMFORT_POINTS[solid],points);
  assert.deepEqual(summary(solid),summary(glass));
  assert.equal(summary(solid).setCount,1);
 }
});
