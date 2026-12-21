"use strict";
// Pre-render small catalog images from the real room mesh. No browser/GPU or asset service is needed.
const {deflateSync}=require("node:zlib");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),T=require("three");
const width=112,height=68,scale=2,W=width*scale,H=height*scale;
// PNG CRC, compatible with the project's Node 20 CI.
function crc32(data){
 let crc=0xffffffff;
 for(const byte of data){
  crc^=byte;
  for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
 }
 return (crc^0xffffffff)>>>0;
}
function chunk(type,data){
 const name=Buffer.from(type),block=Buffer.alloc(data.length+12);
 block.writeUInt32BE(data.length);name.copy(block,4);data.copy(block,8);
 block.writeUInt32BE(crc32(block.subarray(4,-4)),block.length-4);return block;
}
function png(rgba){
 const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);
 header[8]=8;header[9]=6;
 const scan=Buffer.alloc((width*4+1)*height);
 for(let y=0;y<height;y++){
  const out=y*(width*4+1);scan[out]=1;
  for(let i=0;i<width*4;i++)scan[out+1+i]=(rgba[y*width*4+i]-(i>=4?rgba[y*width*4+i-4]:0))&255;
 }
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(scan,{level:9})),chunk("IEND",Buffer.alloc(0))]);
}
const color=x=>Math.round(T.MathUtils.clamp(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055,0,1)*255);
function snapshot(mesh){
 // Angled from the front so controls, shelf contents and painted details are all visible.
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,30);
 camera.position.set(3.1,4.6,7.2);camera.lookAt(0,.63,0);camera.updateMatrixWorld(true);
 const geo=mesh.geometry,positions=geo.attributes.position,colors=geo.attributes.color,normals=geo.attributes.normal;
 const points=Array.from({length:positions.count},(_,i)=>new T.Vector3().fromBufferAttribute(positions,i).applyMatrix4(camera.matrixWorldInverse));
 const box=new T.Box3().setFromPoints(points),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const fit=Math.min((W-24)/size.x,(H-19)/size.y);
 for(const p of points){p.x=W/2+(p.x-center.x)*fit;p.y=H/2-(p.y-center.y)*fit;}
 const depth=new Float32Array(W*H);depth.fill(-Infinity);
 const rgba=new Uint8Array(W*H*4),light=new T.Vector3(-.25,.84,.48).normalize(),n=new T.Vector3();
 const edge=(a,b,x,y)=>(x-a.x)*(b.y-a.y)-(y-a.y)*(b.x-a.x);
 for(let i=0;i<points.length;i+=3){
  const [a,b,c]=[points[i],points[i+1],points[i+2]],area=edge(a,b,c.x,c.y);
  if(area<=1e-8)continue;
  const x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),x1=Math.min(W-1,Math.ceil(Math.max(a.x,b.x,c.x)));
  const y0=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),y1=Math.min(H-1,Math.ceil(Math.max(a.y,b.y,c.y)));
  n.fromBufferAttribute(normals,i);
  const shade=.48+.60*Math.max(0,n.dot(light));
  const channels=[color(colors.getX(i)*shade),color(colors.getY(i)*shade),color(colors.getZ(i)*shade),255];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=edge(b,c,x+.5,y+.5)/area,v=edge(c,a,x+.5,y+.5)/area,w=1-u-v;
   if(u<0||v<0||w<0)continue;
   const z=a.z*u+b.z*v+c.z*w,pixel=y*W+x;
   if(z<=depth[pixel])continue;
   depth[pixel]=z;rgba.set(channels,4*pixel);
  }
 }
 const out=Buffer.alloc(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const total=[0,0,0,0];
  for(let v=0;v<scale;v++)for(let u=0;u<scale;u++){
   const i=((y*scale+v)*W+x*scale+u)*4,a=rgba[i+3];
   for(let j=0;j<3;j++)total[j]+=rgba[i+j]*a;
   total[3]+=a;
  }
  if(!total[3])continue;
  const i=(y*width+x)*4;
  for(let j=0;j<3;j++)out[i+j]=Math.round(total[j]/total[3]);
  out[i+3]=Math.round(total[3]/(scale*scale));
 }
 return png(out);
}
let value;
module.exports=function previews(){
 if(value)return value;
 const ctx=vm.createContext({});ctx.window=ctx;
 for(const name of ["office-contacts","GridSystem","economy-config","office-investigation-models","dev/investigation/plan","dev/investigation/room"]){
  const file=path.resolve(__dirname,"..",name+".js");
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
 }
 value=Object.freeze(Object.fromEntries(Object.entries(ctx.BranchPlan.catalog).filter(([,entry])=>entry.section).map(([type])=>{
  const mesh=ctx.BranchRoom.fixture(T,{id:1,type,x:2,y:1.5,rot:0});
  const image=snapshot(mesh);
  mesh.geometry.dispose();mesh.material.dispose();
  return [type,"data:image/png;base64,"+image.toString("base64")];
 })));
 return value;
};
