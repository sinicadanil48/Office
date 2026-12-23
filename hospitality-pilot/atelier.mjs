import "../office-shader-art.js?v=ultra8-v9-mobile-safe1";
// One coloured buffer per rigid assembly. Bake key and fill into vertex colours:
// no material switch per bulb, brass rail, card or bottle.
export const brass=0xe5a655,light=0xffdf94,bone=0xffeed2,coal=0x191323,ink=0x0d1723,
 wine=0x822449,rose=0xe4395f,jade=0x087666,aqua=0x69efce,wood=0x592338,red=0xc51b40;
export const tau=Math.PI*2;
export function batch(T){
 const pos=[],colors=[],indices=[],color=new T.Color(),v=new T.Vector3(),n=new T.Vector3();
 function add(g,x,y,z,c,ry=0){
  if(ry)g.rotateY(ry);
  const p=g.attributes.position,normal=g.attributes.normal;
  color.setHex(c);
  // Keep the exact original primitive vertex table and triangle order.
  // Colours are still baked from the same local normals; GPU uploads no
  // longer repeat each vertex for every adjacent triangle. The software
  // rasterizer and raycaster already consume optional geometry indices.
  const base=pos.length/3,idx=g.index;
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j);n.fromBufferAttribute(normal,j);
   pos.push(v.x+x,v.y+y,v.z+z);
   const a=Math.max(.32,.59+.50*n.y+.20*n.z-.27*n.x),k=(c===light||c===aqua||c===bone)?1.24:a;
   colors.push(color.r*k,color.g*k,color.b*(k*.78+.21));
  }
  if(idx){for(let i=0;i<idx.count;i++)indices.push(base+idx.getX(i));}
  else for(let j=0;j<p.count;j++)indices.push(base+j);
  g.dispose();
 }
 const box=(x,y,z,w,h,d,c,angle=0,tilt=0)=>add(new T.BoxGeometry(w,h,d).rotateX(tilt),x,y,z,c,angle);
 const bevel=(x,y,z,w,h,d,r,c,angle=0)=>{
  r=Math.max(.001,Math.min(r,w*.22,d*.22));if(r<.012)return box(x,y,z,w,h,d,c,angle);const rise=Math.min(r,h*.23);
  const outline=(inset,Y)=>{const a=w/2-inset,b=d/2-inset,q=Math.max(.001,r-inset*.40);
   return [[-a+q,-b],[-a,-b+q],[-a,b-q],[-a+q,b],[a-q,b],[a,b-q],[a,-b+q],[a-q,-b]].map(([u,v])=>[u,Y,v]);};
  const rings=[outline(0,-h/2),outline(0,h/2-rise*.58),outline(rise*.48,h/2)],verts=[];
  const tri=(a,b,c)=>verts.push(...a,...b,...c);
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){const k=(i+1)%8;tri(rings[j][i],rings[j][k],rings[j+1][k]);tri(rings[j][i],rings[j+1][k],rings[j+1][i]);}
  for(let i=0;i<8;i++){const k=(i+1)%8;tri([0,-h/2,0],rings[0][k],rings[0][i]);tri([0,h/2,0],rings[2][i],rings[2][k]);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();add(g,x,y,z,c,angle);
 };
 const drum=(x,y,z,r,h,c,top=r,sides=12)=>add(new T.CylinderGeometry(top,r,h,sides),x,y,z,c);
 const oval=(x,y,z,w,h,d,c)=>add(new T.SphereGeometry(1,9,6).scale(w,h,d),x,y,z,c);
 const face=(x,y,z,w,h,c)=>add(new T.PlaneGeometry(w,h),x,y,z,c);
 function beam(a,b,w,c,d=w){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
  const g=new T.BoxGeometry(w,dir.length(),d);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  add(g,...u.lerp(v,.5).toArray(),c);
 }
 function arc(x,y,z,r,width,c,start=0,angle=tau,vertical=false,count=32){
  const shape=new T.RingGeometry(r-width,r,count,1,start,angle);
  if(!vertical)shape.rotateX(-Math.PI/2);
  add(shape,x,y,z,c);
 }
 function make(name){
  const g=new T.BufferGeometry();
  // The legacy standalone city can exceed 16-bit indices. Do not
  // introduce a new OES_element_index_uint dependency for WebGL1:
  // retain its exact existing nonindexed representation.
  if(pos.length/3>65535){
   const expand=source=>{const out=new Float32Array(indices.length*3);for(let i=0;i<indices.length;i++)for(let j=0;j<3;j++)out[i*3+j]=source[indices[i]*3+j];return out;};
   g.setAttribute("position",new T.BufferAttribute(expand(pos),3));
   g.setAttribute("color",new T.BufferAttribute(expand(colors),3));
  }else{
   g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
   g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
   g.setIndex(indices);
  }
  g.computeBoundingSphere();
  const mesh=new T.Mesh(g,globalThis.OfficeShaderArt.decorate(new T.MeshBasicMaterial({vertexColors:true}),"baked"));
  mesh.name=name;return mesh;
 }
 return {box,bevel,beam,drum,oval,face,arc,make,add};
}
export function plaque(T,parent,text,x,y,z,w,h){
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=112;
 const ctx=canvas.getContext("2d");
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 87px Georgia,serif";
 ctx.shadowColor="#ffab48";ctx.shadowBlur=14;ctx.fillStyle="#fff1b2";ctx.fillText(text,256,60,493);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 m.position.set(x,y,z);parent.add(m);
}
export function free(group){
 group.traverse(o=>{if(o.isMesh||o.isLine){if(o.isInstancedMesh)o.dispose();o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
 group.clear();
}
const stoolTop=.430,sofaTop=.412;
// One set of geometry anchors for the rendered cushions and occupant rig.
