import "../office-shader-art.js?v=ultra8-v9-mobile-safe1";
import * as T from './three.module.js'
// Orthographic Z-buffer fallback for browsers without accelerated graphics.
// Uses identical Three geometry, rigs, face colours, signs, camera and picking.
export function makeRenderer(canvas=document.createElement('canvas')){
 const opts={alpha:true,antialias:true,powerPreference:'low-power'}
 const context=canvas.getContext('webgl2',opts)||canvas.getContext('webgl',opts)
 if(context){const renderer=new T.WebGLRenderer({canvas,context,...opts});globalThis.OfficeShaderArt.guard(renderer,undefined,T);return renderer}
 const ctx=canvas.getContext('2d'),textures=new WeakMap(),colors=new WeakMap()
 let w,h,frame,pixels,depth,ratio=1,projections=new WeakMap(),dead=false
 const vp=new T.Matrix4(),transform=new T.Matrix4()
 let projected=0,reused=0,allocated=0,projectedVertices=0,reusedVertices=0
 function setSize(x,y){
  if(dead)return;let k=Math.min(ratio,900/Math.max(x,y))
  w=canvas.width=Math.round(x*k);h=canvas.height=Math.round(y*k)
  projections=new WeakMap();frame=ctx.createImageData(w,h);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(w*h)
 }
 function render(scene,cam){
  if(dead||!pixels)return;scene.updateMatrixWorld();cam.updateMatrixWorld()
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);projected=reused=allocated=projectedVertices=reusedVertices=0
  pixels.fill(0);depth.fill(2)
  scene.traverseVisible(m=>{
   if(!m.isMesh)return
   let a=m.geometry.attributes,idx=m.geometry.index?.array,p=a.position.array,u=a.uv?.array,
    mat=transform.multiplyMatrices(vp,m.matrixWorld).elements,
    map=m.material.map||m.material.emissiveMap,img=map?.image,tex=img&&textures.get(img)
   if(img&&!tex){tex=img.getContext('2d').getImageData(0,0,img.width,img.height).data;textures.set(img,tex)}
   let rgb=colors.get(m.geometry)
   if(!rgb){
    rgb=new Uint32Array(p.length/3);let c=new T.Color()
    for(let i=0;i<rgb.length;i++){
     if(a.color)c.fromBufferAttribute(a.color,i);else c.set(0xffffff)
     if(a.normal&&a.color)c.multiplyScalar(.58+.59*a.normal.getY(i)+.22*a.normal.getZ(i)-.12*a.normal.getX(i))
     c.convertLinearToSRGB()
     rgb[i]=0xff000000|Math.min(255,c.r*255)|Math.min(255,c.g*255)<<8|Math.min(255,c.b*255)<<16
    }
    colors.set(m.geometry,rgb)
   }
   // Vertex positions are bit-identical; unchanged static geometry reuses the
   // exact projected Float32Array. Animated actors reuse allocation only.
   let memo=projections.get(m)
   if(!memo||memo.source!==p||memo.verts.length!==p.length){
    memo={source:p,verts:new Float32Array(p.length),matrix:new Float64Array(16),version:-1,ready:false}
    projections.set(m,memo);allocated++
   }
   let same=memo.ready&&memo.version===a.position.version&&a.position.usage===T.StaticDrawUsage
   for(let i=0;same&&i<16;i++)if(memo.matrix[i]!==mat[i])same=false
   const verts=memo.verts
   if(!same){
    for(let n=0;n<p.length;n+=3){
     let x=p[n],y=p[n+1],z=p[n+2]
     verts[n]=(mat[0]*x+mat[4]*y+mat[8]*z+mat[12]+1)*w*.5
     verts[n+1]=(1-mat[1]*x-mat[5]*y-mat[9]*z-mat[13])*h*.5
     verts[n+2]=mat[2]*x+mat[6]*y+mat[10]*z+mat[14]
    }
    memo.matrix.set(mat);memo.version=a.position.version;memo.ready=true;projected++;projectedVertices+=p.length/3
   }else {reused++;reusedVertices+=p.length/3}
   for(let n=0;n<(idx?.length||p.length/3);n+=3){
    let i=idx?idx[n]:n,j=idx?idx[n+1]:n+1,k=idx?idx[n+2]:n+2
    let x=verts[3*i],y=verts[3*i+1],z=verts[3*i+2],bx=verts[3*j]-x,by=verts[3*j+1]-y,bz=verts[3*j+2]-z,cx=verts[3*k]-x,cy=verts[3*k+1]-y,cz=verts[3*k+2]-z
    let d=bx*cy-by*cx;if(d>=-.00001)continue
    let x0=Math.max(0,Math.ceil(x+Math.min(0,bx,cx))),x1=Math.min(w-1,Math.floor(x+Math.max(0,bx,cx))),y0=Math.max(0,Math.ceil(y+Math.min(0,by,cy))),y1=Math.min(h-1,Math.floor(y+Math.max(0,by,cy)))
    if(x1<x0||y1<y0)continue
    let color=rgb[i]
    for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
     let s=((xx-x)*cy-(yy-y)*cx)/d,t=((yy-y)*bx-(xx-x)*by)/d
     if(s<-.00001||t<-.00001||s+t>1.00001)continue
     let q=yy*w+xx,v=z+s*bz+t*cz;if(depth[q]<v)continue
     let col=color
     if(tex&&u){
      let px=((1-s-t)*u[2*i]+s*u[2*j]+t*u[2*k])*img.width|0,py=(1-(1-s-t)*u[2*i+1]-s*u[2*j+1]-t*u[2*k+1])*img.height|0,l=(py*img.width+px)*4
      if(m.material.map&&tex[l+3]<55)continue
      if(m.material.map||tex[l]+tex[l+1]+tex[l+2]>40)col=0xff000000|tex[l]|tex[l+1]<<8|tex[l+2]<<16
     }
     depth[q]=v;pixels[q]=col
    }
   }
  })
  ctx.putImageData(frame,0,0)
 }
 return {render,setSize,setPixelRatio:k=>ratio=k,domElement:canvas,software:true,dispose(){dead=true;frame=pixels=depth=null;projections=new WeakMap();canvas.width=canvas.height=1},projectionStats:()=>({projected,reused,allocated,projectedVertices,reusedVertices})}
}
