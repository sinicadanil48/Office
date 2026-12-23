const {test}=require("node:test"),A=require("node:assert/strict");
test("hospitality indexed primitive buffers preserve every original triangle corner and baked colour",async()=>{
 const T=await import("../hospitality-pilot/three.module.js"),{batch,light,aqua,bone}=await import("../hospitality-pilot/atelier.mjs?v=perf83");
 const p=batch(T),fixtures=[
  [new T.BoxGeometry(1.34,.72,.91).rotateX(.23),.17,1.3,-.88,0x82948d,.44],
  [new T.CylinderGeometry(.28,.64,1.25,24),-1.1,.42,.8,light,.17],
  [new T.SphereGeometry(1,9,6).scale(.22,.6,.35),1.2,.9,1.7,aqua,-.38],
  [new T.PlaneGeometry(2,1).rotateX(-Math.PI/2),.2,.02,.4,bone,.31]
 ];
 const expectedPos=[],expectedColors=[],v=new T.Vector3(),n=new T.Vector3(),color=new T.Color();
 for(const [geo,x,y,z,c,angle] of fixtures){
  const copy=geo.clone();p.add(copy,x,y,z,c,angle);geo.rotateY(angle);color.setHex(c);
  const a=geo.attributes.position,normal=geo.attributes.normal,index=geo.index;
  for(let i=0;i<(index?.count??a.count);i++){
   const j=index?index.getX(i):i;
   v.fromBufferAttribute(a,j);n.fromBufferAttribute(normal,j);expectedPos.push(v.x+x,v.y+y,v.z+z);
   const shade=Math.max(.32,.59+.50*n.y+.20*n.z-.27*n.x),k=(c===light||c===aqua||c===bone)?1.24:shade;
   expectedColors.push(color.r*k,color.g*k,color.b*(k*.78+.21));
  }
  geo.dispose();
 }
 const mesh=p.make("fixture"),g=mesh.geometry;A.ok(g.index.array instanceof Uint16Array);
 const unroll=a=>{const out=new Float32Array(g.index.count*3);for(let i=0;i<g.index.count;i++)for(let j=0;j<3;j++)out[3*i+j]=a.array[3*g.index.getX(i)+j];return out;};
 A.deepEqual(unroll(g.attributes.position),new Float32Array(expectedPos));
 A.deepEqual(unroll(g.attributes.color),new Float32Array(expectedColors));
 A.ok(g.attributes.position.count<g.index.count);g.dispose();mesh.material.dispose();
});
test("large legacy assemblies remain nonindexed for WebGL1, while normal rooms use 16-bit indices",async()=>{
 const T=await import("../hospitality-pilot/three.module.js"),{batch}=await import("../hospitality-pilot/atelier.mjs?v=perf83");
 const p=batch(T);for(let i=0;i<2732;i++)p.box(i/50,0,0,.1,.1,.1,0x94c3aa);
 const m=p.make("large");A.equal(m.geometry.index,null);A.equal(m.geometry.attributes.position.count,2732*36);
 m.geometry.dispose();m.material.dispose();
 const {furniture}=await import("../hospitality-pilot/models.mjs?v=perf83");
 for(const h of [false,true])for(let t=0;t<3;t++){const model=furniture(h,t,2,false,2);model.traverse(x=>{if(x.isMesh){A.ok(x.geometry.index.array instanceof Uint16Array);x.geometry.dispose();x.material.dispose()}});}
});
