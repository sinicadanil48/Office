(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeTowerBattleThree=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const palette={
  player:{main:0x43d8cd,deep:0x172e37,glass:0x31535b,bright:0xffd18a,secondary:0x89f3e7,style:"standard"},
  opponent:{main:0xff7658,deep:0x3e2b2a,glass:0x70483d,bright:0xffb078,secondary:0xff9a70,style:"standard"}
 };
 function setTheme(side,colors={}){
  if(!palette[side])return false;
  ["main","deep","glass","bright","secondary"].forEach(key=>{
   const value=colors[key];if(value===undefined||value===null)return;
   const parsed=typeof value==="string"?parseInt(value.replace(/^#/,""),16):Number(value);
   if(Number.isFinite(parsed))palette[side][key]=parsed>>>0;
  });
  if(["standard","cyberpunk","golden","biotech","citadel"].includes(colors.style))palette[side].style=colors.style;
  return true;
 }
 function getPalette(){return Object.freeze({player:Object.freeze({...palette.player}),opponent:Object.freeze({...palette.opponent})});}
 function blueprint(power={},side="player"){
  const metrics=power&&power.metrics||{};
  const overall=Math.max(1,Number(power.overall)||80);
  const explicitFloors=power&&power.towerFloorsBuilt!==undefined?power.towerFloorsBuilt:(metrics.floors!==undefined?metrics.floors:1);
  const floors=clamp(Math.round(Number(explicitFloors)||1),1,5);
  const upgrades=clamp(Math.round(Number(metrics.upgradeLevels||0)/5),0,12);
  return Object.freeze({side,floors,upgrades,height:2.3+floors*1.18+upgrades*.035+Math.min(.9,overall/1800),overall,
   attack:Math.max(1,Number(power.attack)||80),defense:Math.max(1,Number(power.defense)||82)});
 }
 const TIMING=Object.freeze({practiceRoundMs:8500,practicePrepMs:3000,practiceFinishHoldMs:2400,liveRoundMs:5600,projectileMs:1450,collapseMs:2600,liveFinishChargeMs:780});
 function damageAmount(attack,defense,critical=false,sabotage=false){
  const ratio=Math.max(.35,Number(attack)||1)/Math.max(1,Number(defense)||1);
  return clamp(14+ratio*12+(critical?8:0)+(sabotage?5:0),14,38);
 }
 function intersectUnitSphereSegment(start,end){
  const px=Number(start?.x)||0,py=Number(start?.y)||0,pz=Number(start?.z)||0;
  const dx=(Number(end?.x)||0)-px,dy=(Number(end?.y)||0)-py,dz=(Number(end?.z)||0)-pz;
  const c=px*px+py*py+pz*pz-1;
  if(c<=0)return 0;
  const a=dx*dx+dy*dy+dz*dz;
  if(a<1e-12)return null;
  const b=2*(px*dx+py*dy+pz*dz),discriminant=b*b-4*a*c;
  if(discriminant<0)return null;
  const root=Math.sqrt(discriminant),near=(-b-root)/(2*a),far=(-b+root)/(2*a);
  if(near>=0&&near<=1)return near;
  if(far>=0&&far<=1)return far;
  return null;
 }
 function collapsePose(progress,direction=1){
  const t=clamp(Number(progress)||0,0,1),eased=1-Math.pow(1-t,3),lean=direction<0?-1:1;
  return Object.freeze({tilt:lean*1.16*eased,shift:-lean*.52*eased,drop:.24*eased});
 }
 // The waterfront is built once in world units. Opaque surfaces share one
 // vertex layout and one shader program across the city and both collapse pivots.
 // The colour palette below is authored directly in display space.
 function waterfront(THREE,scene,previewMode,lighting,makeCanvasTexture,shared){
  const day={value:lighting==="day"?1:0},night={value:lighting==="night"?1:0};
  const time={value:0},quality={value:1};
  let seed=32017;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const noise=makeCanvasTexture((ctx,w,h)=>{
   const pixels=ctx.createImageData(w,h);
   for(let i=0;i<pixels.data.length;i+=4){
    const n=Math.floor(random()*256);
    pixels.data.set([n,n,n,255],i);
   }
   ctx.putImageData(pixels,0,0);
  },128,128);
  noise.colorSpace=THREE.NoColorSpace;
  noise.anisotropy=1;
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
   depthWrite:false,depthTest:false,uniforms:{grain:{value:noise},clock:time,day,night},
   vertexShader:`varying vec2 p;
   void main(){p=uv; gl_Position=vec4(position.xy,1.,1.);}`,
   fragmentShader:`uniform sampler2D grain;
    uniform float clock,day,night;
    varying vec2 p;
    void main(){
     float altitude=smoothstep(.57,1.,p.y);
     vec3 color=mix(vec3(1.,.55,.36),vec3(.39,.34,.61),smoothstep(.61,.83,p.y));
     color=mix(color,vec3(.028,.075,.22),smoothstep(.78,1.,p.y));
     vec2 uv=p*vec2(.052,.23)+vec2(clock*.00028,.128);
     float cloud=.59*texture2D(grain,uv).r+.29*texture2D(grain,uv*2.59).r+.12*texture2D(grain,uv*6.6).r;
     color+=smoothstep(.46,.67,cloud)*vec3(.29,.105,.085)*(1.-altitude);
     color=mix(color,vec3(.16,.155,.345),smoothstep(.62,.84,cloud)*.59);
     float d=length((p-vec2(.553,.716))*vec2(1.,1.84));
     color+=vec3(1.,.48,.125)*(.48*exp(-d*5.)+.47*exp(-d*16.));
     color=mix(color,vec3(1.,1.,.86),1.-smoothstep(.043,.046,d));
     vec3 noon=mix(vec3(.9,.935,1.),vec3(.078,.39,.78),smoothstep(.48,1.,p.y));
     noon+=smoothstep(.37,.82,cloud)*.36+exp(-d*13.)*.49;
     vec3 dark=mix(vec3(.32,.18,.51),vec3(.01,.025,.115),smoothstep(.6,.91,p.y));
     dark+=vec3(.21,.41,.73)*exp(-d*9.);
     dark+=vec3(.47,.75,1.)*(1.-smoothstep(.032,.035,d));
     dark+=.086*cloud;
     color=mix(mix(color,noon,day),dark,night);
     gl_FragColor=vec4(color,1.);
    }`
  }));
  sky.renderOrder=-1000;sky.frustumCulled=false;scene.add(sky);
  const stone=0,glass=1,neon=2,pavers=3,water=4,road=5,hero=6;
  function surface(){
   return new THREE.ShaderMaterial({
    uniforms:{grain:{value:noise},clock:time,detail:quality,day,night,damage:{value:0},energy:{value:1}},
    vertexShader:`
     attribute vec4 ink;
     varying vec4 paint;
     varying vec3 world,N;
     varying vec2 pane;
     void main(){
      paint=ink;pane=uv;
      N=normalize(mat3(modelMatrix)*normal);
      vec4 point=modelMatrix*vec4(position,1.);
      world=point.xyz;
      gl_Position=projectionMatrix*viewMatrix*point;
     }`,
    fragmentShader:`
     uniform sampler2D grain;
     uniform float clock,damage,energy,detail,day,night;
     varying vec4 paint;
     varying vec3 world,N;
     varying vec2 pane;
     float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
     }
     void main(){
      float k=paint.a;
      vec3 tint=paint.rgb,view=normalize(cameraPosition-world);
      vec3 c=tint*(.58+.27*N.y+.44*max(0.,dot(N,vec3(.76,.45,-.46))));
      if(abs(k-1.)<.2 || k>5.5){
       bool closeup=k>5.5;
       vec2 pos=vec2(pane.x+floor(paint.r*100.),pane.y);
       vec2 cell=floor(pos),g=fract(pos);
       float key=hash(cell),band=hash(vec2(cell.y,.23));
       vec3 r=reflect(-view,N);
       float fresnel=1.-abs(dot(view,N));
       float horizon=clamp(.28+.032*world.y+.14*r.x+.29*fresnel,0.,1.);
       float reflection=pow(max(0.,1.-abs(r.x+.36)*1.42),5.);
       float glint=step(.54,hash(vec2(floor(r.x*27.),4.)))*.09;
       vec3 glassColor=mix(vec3(.014,.058,.135),tint,horizon);
       glassColor+=vec3(.93,.45,.18)*reflection*(.12+.43*horizon);
       glassColor+=vec3(.17,.44,.7)*(.13*band+glint+.38*fresnel);
       glassColor*=.51+.37*key+.18*g.y;
       float lit=step((closeup?.62:.71)+.24*day-.048*night,key*.82+band*.28);
       float on=step(damage,hash(cell+12.1));
       vec3 room=mix(vec3(.44,.86,1.),vec3(1.,.69,.36),step(.32,hash(cell+8.2)));
       float blind=step(.84,key)*step(.55,g.y);
       float led=step(.83,g.y)*(.35+.65*key);
       float shade=.48+.26*g.y+led*.76-.3*blind;
       float mullion=step(.06,g.x)*step(.13,g.y)*step(g.x,.95)*step(g.y,.95);
       if(!closeup)mullion=step(.22,g.x)*step(.34,g.y);
       glassColor+=day*vec3(.18,.24,.32)*horizon;
       c=mix(glassColor*(1.-.33*night),room*shade,lit*.86);
       c=mix(glassColor*.43,c,mullion)*(.28+.72*on)*energy;
       if(closeup){c+=vec3(.18,.32,.4)*step(.98,g.y)*energy;c+=vec3(.08,.13,.22)*horizon*horizon*energy;}
       else c=mix(vec3(.066,.118,.236),c,.52);
      }else if(k>1.5 && k<2.5){
       c=tint*energy;
      }else if(k>2.5){
       vec2 q=world.xz;
       float fleck=texture2D(grain,q*.074).r;
       float shine=0.;
       if(abs(k-4.)<.1){
        float wave=texture2D(grain,q*vec2(.011,.18)+clock*vec2(.006,.013)).r;
        float light=exp(-abs(q.x-q.y*.38-2.+wave*3.)*.53);
        float trail=hash(vec2(floor(q.x*.88+wave*.8),7.));
        c=mix(vec3(.026,.19,.29),vec3(.22,.35,.57),wave);
        c+=vec3(1.,.55,.18)*(light+.4*step(.84,trail))*smoothstep(.23,.79,wave);
        c+=vec3(.06,.28,.36)*smoothstep(.71,.89,fleck);
       }else{
        if(k<3.5){
         vec2 tile=fract(q*vec2(1.42,1.1));
         c*=.87+.18*hash(floor(q*vec2(1.42,1.1)));
         c*=mix(.68,1.,step(.035,min(tile.x,tile.y)));
        }
        if(detail>.5){
         vec2 pool=vec2(mod(q.x+2.15,4.3)-2.15,min(abs(q.y-4.86),abs(q.y+4.86)));
         shine=exp(-dot(pool,pool*vec2(1.9,.32)));
        }
        c+=vec3(.6,.33,.14)*shine*(.45+.55*fleck);
        c+=vec3(.085,.14,.21)*fleck*fleck;
       }
      }
      if(k<.2 || abs(k-3.)<.1 || abs(k-5.)<.1){
       c*=1.+.31*day-.27*night;
      }
      float air=smoothstep(6.,41.,-world.z);
      vec3 haze=mix(vec3(.31,.32,.54),vec3(.9,.44,.39),smoothstep(15.,55.,-world.z));
      haze=mix(mix(haze,vec3(.51,.72,.9),day),vec3(.116,.105,.285),night);
      c=mix(c,haze,.82*air);
      if(world.z< -44. && k<.2){
       float mist=1.-smoothstep(-8.,5.,world.y+.11*(world.z+40.));
       c=mix(c,vec3(.12,.12,.26),.38+.105*N.x+.04*sin(world.x*1.26+world.z*.41));
       c+=vec3(.22,.17,.21)*mist*(1.-night);
      }
      gl_FragColor=vec4(c,1.);
     }`
   });
  }
  // Bake chamfered footprints, sloping faces and service roofs into indexed
  // batches. No per-window boxes or transparent layers on distant buildings.
  function builder(){
   const points=[],normals=[],uv=[],ink=[],indices=[];
   const a=new THREE.Vector3(),b=new THREE.Vector3(),n=new THREE.Vector3();
   function face(p,q,r,s,color,kind=stone,u=1,v=1){
    const i=points.length/3;
    a.fromArray(p);b.fromArray(q).sub(a);n.fromArray(r).sub(a).cross(b).negate().normalize();
    const vertices=s?[p,q,r,s]:[p,q,r];
    for(const pt of vertices){
     points.push(...pt);normals.push(n.x,n.y,n.z);
     ink.push((color>>16&255)/255,(color>>8&255)/255,(color&255)/255,kind);
    }
    uv.push(0,0,u,0,u,v);
    indices.push(i,i+1,i+2);
    if(s){uv.push(0,v);indices.push(i,i+2,i+3);}
   }
   function block(x,y,z,w,h,d,color,kind=stone,cut=.05,top=1){
    const l=w*.5,f=d*.5,c=Math.min(l*.92,f*.92,cut);
    const ring=c?[[l-c,f],[-l+c,f],[-l,f-c],[-l,-f+c],[-l+c,-f],[l-c,-f],[l,-f+c],[l,f-c]]:[[l,f],[-l,f],[-l,-f],[l,-f]];
    const bottom=ring.map(([dx,dz])=>[x+dx,y,z+dz]),cap=ring.map(([dx,dz])=>[x+dx*top,y+h,z+dz*top]);
    const step=kind===hero?.415:.48,rows=Math.max(1,Math.round(h/(kind===hero?.493:.55)));
    for(let i=0;i<ring.length;i++){
     const j=(i+1)%ring.length;
     const cols=Math.max(1,Math.round(Math.hypot(bottom[i][0]-bottom[j][0],bottom[i][2]-bottom[j][2])/step));
     face(bottom[j],bottom[i],cap[i],cap[j],color,kind,cols,rows);
    }
    for(let i=1;i<cap.length-1;i++)face(cap[0],cap[i+1],cap[i],null,kind===glass||kind===hero?0x34405c:color,kind===neon?neon:stone);
   }
   function finish(parent,name,mat=surface()){
    const geometry=new THREE.BufferGeometry();
    for(const [key,data,size] of [["position",points,3],["normal",normals,3],["ink",ink,4],["uv",uv,2]]){
     geometry.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
    }
    geometry.setIndex(indices);
    const mesh=new THREE.Mesh(geometry,mat);mesh.name=name;parent.add(mesh);
    return mesh;
   }
   return {face,block,finish};
  }
  const world=builder(),{block,face}=world;
  const props=[],foliage=[],lamps=[];
  const box=(x,y,z,w,h,d,c,angle=0)=>props.push([x,y,z,w,h,d,c,angle]);
  const slab=(x,y,z,w,d,c,k=stone)=>face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,k);
  function bridgeCable(x,y,toX,toY,z,r,c){
   box((x+toX)/2,(y+toY)/2,z,Math.hypot(toX-x,toY-y),r,r,c,Math.atan2(toY-y,toX-x));
  }
  // The elevated civic square is flanked by two lower terraces. A canal
  // flows under a cable-stayed viaduct, with a second city on the far bank.
  slab(0,-2.24,-12,136,92,0x263658,water);
  for(let level=0;level<3;level++){
   let prev;
   for(let i=-60;i<=60;i++){
    const top=[i*1.2,.3+level*1.67+random()*1.44+Math.cos(i*.36)*1.6,-49-level*7+random()*2];
    if(prev){
     const l=[prev[0],-5,prev[2]+3],r=[top[0],-5,top[2]+3];
     face(l,r,top,null,0x38395c);face(l,top,prev,null,0x543554);
    }
    prev=top;
   }
  }
  const skylineLandmarks=[
   {x:-17,z:-23,h:12,type:"artdeco"},{x:-12.1,z:-24,h:7,type:"stepped"},
   {x:-6.4,z:-27,h:6,type:"spire"},{x:1.7,z:-24,h:10.6,type:"stepped"},
   {x:6.5,z:-26,h:10.7,type:"artdeco"},{x:14,z:-24,h:18,type:"spire"}
  ];
  function landmark(x,z,height,type,w=3.3){
   if(z<-19)height*=.57+.32*Math.min(1,Math.abs(x-z*.34)/11);
   const tint=[0x338dc4,0x5566ad,0x45949f,0xa4759a,0x7c88aa][Math.floor(random()*5)];
   const trim=random()<.45?0xffad6e:0x67b9da;
   const count=type==="artdeco"?4:type==="stepped"?3:2;
   let y=-1.75;
   for(let i=0;i<count;i++){
    const span=w*(1-.19*i),h=i?height*.36/(count-1):height*.64;
    block(x,y,z,span,h,span*.89,tint,glass,type==="spire"?span*.28:.18,type==="spire"?.84:1);
    y+=h;
    block(x,y,z,span+.08,.086,span*.89+.08,i===count-1?trim:0x515070,i===count-1?neon:stone,.15);
    if(type==="artdeco")for(const side of [-1,1])box(x+side*span*.38,y-h*.5,z+span*.45,.065,h,.08,0xcc917e);
   }
   if(type!=="stepped"){
    box(x,y+.84,z,.09,1.68,.09,0x52617f);box(x,y+1.72,z,.13,.13,.13,0xff7970);
   }
  }
  for(let row=0;row<3;row++)for(let i=-10;i<8;i++){
   const x=i*4.2+random()*1.7,z=-31-row*6;
   landmark(x,z,3.5+random()*4.4+row*.45,random()<.54?"stepped":"spire",2.4+random()*1.35);
  }
  for(const {x,z,h,type} of skylineLandmarks)landmark(x,z,h,type);
  block(0,-2.4,-27,102,.72,14,0x1f324e,stone,0);
  for(let i=-11;i<=10;i++){
   const x=i*3.4,z=-20;
   box(x,-1.49,z,3.34,.06,.18,0xffb45e);
   if(i%2)block(x,-1.7,z-1,2.95,2.5+random()*3.2,1.9,0x577098,glass,.3);
  }
  const viaduct=-13.7;
  block(0,-.82,viaduct,74,.34,1.15,0x4c5c85,stone,0);
  box(0,-.48,viaduct+.56,74,.06,.05,0xffcf7e);
  for(const x of [-30,-17,-4,9,22]){
   block(x,-2.4,viaduct,.72,2.25,1.5,0x334264);
   for(const sign of [-1,1]){
    bridgeCable(x+sign*.55,-.32,x,4.52,viaduct+.66,.15,0xe4c8be);
    for(let i=1;i<=7;i++)bridgeCable(x,4.38-i*.19,x+sign*i*.86,-.48,viaduct+.65,.035,0xe3a986);
   }
   lamps.push([x,4.55,viaduct+.67,.6,0xff7849]);
  }
  const promenade=previewMode?5.8:9.1;
  const park=new THREE.Group();park.name="ExecutiveArenaLandscapedDistrict";scene.add(park);
  function tree(x,y,z,size){
   box(x,y+size*.35,z,.1,.78*size,.1,0x493241);
   const warm=random()<.29;
   for(let i=0;i<3;i++){
    const col=(warm?[0x993d38,0xb3522f,0xf08d42]:[0x114453,0x17615b,0x418761])[i];
    foliage.push([x+size*(random()-.5)*.36,y+size*(.64+i*.23),z+size*(random()-.5)*.3,size*(.56-i*.085),size*.42,col]);
   }
   block(x,y+.006,z,size*.95,.011,size*.74,0x162d3c,stone,size*.28);
  }
  for(const sign of [-1,1]){
   // Lower office blocks and stepped embankments along the side streets.
   for(let i=0;i<3;i++){
    const x=sign*(promenade+2.1+i*3.7);
    block(x,-2.4,-1,3.66,2.1-i*.46,16,0x36415b,stone,.32);
    for(let j=0;j<6;j++)tree(x,-.29-i*.46,5-j*2.24,.9+random()*.44);
    for(let j=0;j<3;j++)landmark(x,-9-j*3.6,3.8+i*1.8+random()*2.3,j?"stepped":"artdeco",2.78);
   }
  }
  block(0,-2.47,0,promenade*2,2.21,17.5,0x23314d,stone,.7);
  // Transverse roads leave the entire footprint of each playable tower clear.
  for(const side of [-1,1]){
   const z=side*6.32;
   slab(0,-.24,z,2*promenade,2.5,0x182639,road);
   for(const edge of [-1,1]){
    const curbZ=z+edge*1.28;
    box(0,-.17,curbZ,2*promenade,.16,.096,0x8e9db7);
    slab(0,-.22,z+edge*1.12,2*promenade,.035,0xe5a761,neon);
    for(let i=-6;i<=6;i++){
     if(Math.abs(i)*1.44>promenade-.5)continue;
     slab(i*1.44,-.22,z+edge*.047,.83,.027,0xeecc85,neon);
    }
    for(let i=-5;i<=5;i++)slab(edge*3.06,-.209,z+i*.197,.86,.104,0xb0c3cb,neon);
   }
   block(0,-.29,side*8.17,promenade*2,.24,1.08,0x435772,stone,.15);
   for(let j=-5;j<=5;j++){
    const x=j*1.55;
    if(Math.abs(x)>promenade-.46)continue;
    if(j%3===0){
     box(x,.64,side*8.25,.052,1.63,.052,0x4c5262);
     lamps.push([x,1.49,side*8.25,1.04,0xffc467]);
    }else tree(x,-.045,side*8.25,.76+random()*.48);
   }
   box(0,-.01,side*8.65,promenade*2-.58,.046,.06,0xffc781);
  }
  block(0,-.31,0,2*promenade,.225,10.08,0x465673,stone,.25);
  slab(0,-.078,0,promenade*2-.14,9.98,0x405073,pavers);
  const pads=previewMode?[0]:[-4.3,4.3];
  for(const x of pads){
   const rim=x>0?0xff674c:0x42ffea;
   block(x,-.074,0,6.96,.079,6.85,0x142135,stone,.95);
   block(x,.006,0,6.46,.055,6.45,rim,neon,.94);
   block(x,.062,0,6.33,.085,6.32,0x263651,stone,.92);
   block(x,.147,0,5.75,.084,5.7,0x131e32,stone,.76);
   for(let n=0;n<5;n++){
    box(x,.18-n*.053,3+n*.31,2.65,.11,.314,0x8491ab);
    box(x,.212-n*.053,3.143+n*.31,2.62,.026,.042,n%2?rim:0xffd095);
   }
   for(const e of [-1,1]){
    for(const sign of [-1,1]){
     const x0=x+e*2.61,z0=sign*3.97;
     block(x0,-.074,z0,2.12,.24,1.04,0x8896a4,stone,.18);
     block(x0,.17,z0,2,.09,.94,0x194738,stone,.15);
     tree(x0-e*.48,.27,z0,.89); tree(x0+e*.39,.27,z0,1.19);
     box(x0,.046,z0+sign*.53,1.7,.05,.038,rim);
     for(let i=0;i<4;i++)box(x+e*1.48,.056,sign*(3.26+i*.41),.1,.19,.1,0xffcb85);
    }
    for(let j=0;j<9;j++)box(x+e*3.05,.16,(j-4)*.53,.09,.056,.31,j%4===0?0xffd783:rim);
   }
  }
  if(!previewMode){
   // A recessed reflecting pool down the axis between the two raised plinths.
   block(0,-.073,0,1.46,.115,8.85,0x9ca9bd,stone,.32);
   slab(0,.047,0,1.26,8.48,0x226677,water);
   for(const side of [-1,1])for(let i=-5;i<=5;i++)box(side*.68,.12,i*.76,.04,.12,.46,0xffcf70);
  }
  for(let i=-2;i<=2;i++)for(const s of [-1,1]){
   const x=i*4.3;
   if(Math.abs(x)>promenade)continue;
   const z=4.86*s;
   box(x,.875,z,.057,1.9,.06,0x25324c);box(x,1.84,z,.38,.075,.15,0xffdb85);
   lamps.push([x,1.86,z,1.46,0xffb052]);
  }
  // Faceted retaining wall, drainage arches and lit metal caps above the water.
  for(let j=-6;j<=6;j++){
   const x=j*1.42;
   if(Math.abs(x)+.68>promenade)continue;
   block(x,-2.22,8.79,1.33,1.82,.3,0x415070,stone,.095);
   box(x,-1.42,8.943,.85,1.12,.032,0x0f192b);
   box(x,-.79,8.98,.86,.055,.04,0xffb657);
   box(x,-.36,8.97,1.41,.07,.06,0x6b8bab);
  }
  world.finish(park,"TerracedWaterfront");
  // Draw repeated street furniture and foliage in a fixed number of batches.
  const transform=new THREE.Object3D();
  function instances(geometry,items,place){
   const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({toneMapped:false,fog:false}),items.length);
   items.forEach((item,i)=>{
    transform.rotation.set(0,0,0);
    const color=place(transform,...item);transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);mesh.setColorAt(i,new THREE.Color(color));
   });
   park.add(mesh);return mesh;
  }
  instances(shared.boxGeometry,props,(t,x,y,z,w,h,d,c,angle)=>{
   t.position.set(x,y,z);t.scale.set(w,h,d);t.rotation.z=angle;return c;
  });
  const leafGeometry=new THREE.IcosahedronGeometry(1,0);
  const leafTint=[],normal=leafGeometry.attributes.normal;
  for(let i=0;i<normal.count;i++){
   const l=.62+.38*normal.getY(i)+.19*normal.getX(i);
   leafTint.push(l,l,l);
  }
  leafGeometry.setAttribute("color",new THREE.Float32BufferAttribute(leafTint,3));
  const trees=instances(leafGeometry,foliage,(t,x,y,z,r,h,c)=>{
   t.position.set(x,y,z);t.scale.set(r,h,r);t.rotation.y=random()*6;return c;
  });
  trees.material.vertexColors=true;
  const lightMap=makeCanvasTexture((ctx,w,h)=>{
   const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
   g.addColorStop(0,"#fff");g.addColorStop(.16,"#ffffff92");g.addColorStop(.43,"#ffffff26");g.addColorStop(1,"#ffffff00");
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  },64,64);
  const glows=instances(new THREE.PlaneGeometry(1,1),lamps,(t,x,y,z,size,c)=>{
   t.position.set(x,y,z+.09);t.scale.setScalar(size);t.rotation.x=-.39;return c;
  });
  Object.assign(glows.material,{transparent:true,blending:THREE.AdditiveBlending,map:lightMap,depthWrite:false});
  // The glass envelope is a single opaque draw per fighter. Damaged rooms
  // switch off using a stable pane ID rather than rewriting instance buffers.
  function facade(parent,hostile,height,colors,skin){
   const b=builder(),top=height+.34;
   const rgb=new THREE.Color(colors.glass).lerp(new THREE.Color(hostile?0xe95c64:0x25bedb),.73).getHex();
   const trim=hostile?0xff613c:colors.main,metal=hostile?0x5c3449:0x254d66;
   const gold=hostile?0xffaf6a:colors.bright;
   const crown=skin==="citadel"?.9:skin==="golden"?1.62:1.46;
   b.block(0,.32,0,4.58,height+.02,4.58,rgb,hero,.22);
   for(const e of [-1,1]){
    // Twin elevator galleries break out beyond the service core.
    const h=height*(hostile?1:.72)+.38;
    b.block(e*2.29,.28,0,.97,h,3.27,rgb,hero,.38,hostile?.72:.89);
    b.block(e*2.29,.28+h,0,.99,.11,3.35,metal,stone,.38);
    b.block(e*2.29,.4+h,0,.91,.054,3.15,trim,neon,.36);
    for(const s of [-1,1]){
     const x=e*2.66,z=s*1.22;
     b.block(x,.3,z,.11,h,.15,metal,stone,0);
     b.block(x+e*.058,.34,z,.04,h-.15,.064,trim,neon,0);
    }
    const x=e*(hostile?1.83:1.72),y=height+(hostile?1.76:.21);
    b.block(x,.3,2.31,.46,y,.46,metal,stone,.105,hostile?.49:.88);
    b.block(x,.38,2.54,.088,y-.1,.055,trim,neon,.01);
    b.block(x,.34+y,2.34,.27,.082,.22,gold,neon,.04);
    if(hostile){
     // A split, swept-back fork framing the opponent's antenna mast.
     b.block(e*1.72,top-.1,-1.09,1.02,2.39*crown,2.38,rgb,hero,.35,.43);
     b.block(e*1.72,top+2.39*crown-.1,-1.09,.46,.13,1.08,trim,neon,.13);
     b.block(e*1.72,top+2.39*crown,-1.09,.06,.62,.06,gold,neon,0);
     for(let j=0;j<3;j++){
      const z=2.56+j*.016,yy=top-.52-j*.37,xx=e*1.61;
      if(yy<1.95)break;
      const left=Math.min(0,xx),right=Math.max(0,xx);
      b.face([left,yy-(e<0?0:.64),z],[right,yy-(e>0?0:.64),z],[right,yy+.12-(e>0?0:.64),z],[left,yy+.12-(e<0?0:.64),z],j===0?gold:trim,neon);
     }
    }else{
     // Brass sun fins and a projecting faceted observation gallery.
     for(let j=0;j<3;j++){
      const xx=e*(1.23-j*.21);
      b.block(xx,.3,2.39,.072,height+.46+j*.15,.23,j===0?gold:metal,j===0?neon:stone,0);
     }
     for(let j=0;j<3;j++){
      const xx=e*(2.13-j*.19);
      b.block(xx,top+.15,-1.44,.14,.75+j*.43,.2,j===2?trim:gold,neon,0);
     }
    }
   }
   if(!hostile){
    const rise=Math.min(2.08,height*.32);
    b.block(0,top-rise,0,5.23,rise,5.28,rgb,hero,.84);
    for(const y of [top-rise,top-.065]){
     b.block(0,y,0,5.34,.12,5.36,metal,stone,.84);
     b.block(0,y+.125,0,5.36,.052,5.37,trim,neon,.84);
    }
    for(let i=0;i<3;i++){
     const w=3.45-i*.84;
     b.block(0,top+.21+i*.51*crown,-.25,w,.5*crown,2.91-i*.58,rgb,hero,.48);
     b.block(0,top+.21+(i+.94)*.51*crown,-.25,w+.07,.067,2.97-i*.58,i===1?gold:trim,neon,.48);
    }
    b.block(0,top+1.6*crown,-.55,.57,.48,.57,metal,stone,.14,.54);
    b.block(0,top+1.98*crown,-.55,.088,1.24,.088,gold,neon,0,.23);
   }
   const mesh=b.finish(parent,hostile?"TwinSpire":"ObservationCrown");
   return mesh.material.uniforms;
  }
  return {facade,noise,quality,time,glows};
 }
 function mount(root,initial={}){
  if(!root)return null;
  const canvas=root.querySelector("canvas");
  const view=root.ownerDocument&&root.ownerDocument.defaultView;
  const THREE=view&&view.THREE,previewMode=initial.preview===true;
  if(!canvas||!THREE||!THREE.WebGLRenderer)return null;
  const reduced=root.ownerDocument.body.classList.contains("reduce-motion")||view.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const orbit={id:null,x:0,velocity:0,yaw:0};
  const gestures=new AbortController();
  if(previewMode){
   canvas.addEventListener("keydown",event=>{
    if(!["ArrowLeft","ArrowRight"].includes(event.key))return;
    event.preventDefault();orbit.velocity=0;orbit.yaw+=(event.key==="ArrowLeft"?-1:1)*Math.PI/8;
   },{signal:gestures.signal});
   canvas.addEventListener("pointerdown",event=>{
    if(!event.isPrimary)return;
    canvas.setPointerCapture(event.pointerId);
    orbit.id=event.pointerId;orbit.x=event.clientX;orbit.velocity=0;
   },{signal:gestures.signal});
   canvas.addEventListener("pointermove",event=>{
    if(event.pointerId!==orbit.id)return;
    const step=(event.clientX-orbit.x)*.012;
    orbit.x=event.clientX;orbit.velocity=clamp(step,-.09,.09);orbit.yaw+=step;
   },{signal:gestures.signal});
   canvas.addEventListener("lostpointercapture",()=>{orbit.id=null;},{signal:gestures.signal});
  }
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:previewMode?"low-power":"default"});}
  catch(error){gestures.abort();console.warn("3D battle arena could not initialize",error);return null;}
  renderer.setPixelRatio(Math.min(Number(view.devicePixelRatio)||1,Number(view.innerWidth)<700?1.12:1.35));
  renderer.setClearColor(0x061321,0);
  if("outputColorSpace" in renderer&&THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;
  if(THREE.ACESFilmicToneMapping!==undefined)renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.98;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x171f2a);
  scene.fog=new THREE.FogExp2(0x1b3554,.019);
  const camera=new THREE.PerspectiveCamera(40,1,.1,140);
  camera.position.set(0,10.2,23);camera.lookAt(0,4.2,0);
  const $=selector=>root.querySelector(selector);
  // Detached effects are owned by this renderer only. Key by geometry/material
  // variant, bound each free list and release inactive entries on teardown.
  const pools=new Map();
  function borrow(key,make){
   let pool=pools.get(key);
   if(!pool){pool=[];pools.set(key,pool);}
   const mesh=pool.pop()||make();
   mesh.userData.pool=key;mesh.visible=true;
   mesh.scale.setScalar(1);mesh.rotation.set(0,0,0);
   return mesh;
  }
  function recycle(mesh){
   scene.remove(mesh);
   const pool=pools.get(mesh.userData.pool);
   if(pool&&pool.length<24)pool.push(mesh);
   else releaseTree(mesh);
  }
   const pushDebris=item=>{
    if(debris.length>=190){const old=debris.shift();if(old.light)scene.remove(old.light);else{recycle(old.mesh);}}
    debris.push(item);
   };
   const pushImpact=item=>{
    if(impacts.length>=48){const old=impacts.shift();recycle(old.mesh);}
    impacts.push(item);
   };
   function trackFloatingLabel(node,side,heightFactor=.64){
    const occupied=new Set(floatingLabels.filter(item=>item.side===side).map(item=>item.stackIndex));
    let stackIndex=0;while(occupied.has(stackIndex))stackIndex++;
    floatingLabels.push({node,side,heightFactor,stackIndex});
    node.addEventListener("animationend",()=>{const index=floatingLabels.findIndex(item=>item.node===node);if(index>=0)floatingLabels.splice(index,1);node.remove();},{once:true});
   }
   function updateFloatingLabels(){
    if(!floatingLabels.length)return;
    camera.updateMatrixWorld();
    for(let index=0;index<floatingLabels.length;index++){
     const item=floatingLabels[index];if(!item.node.isConnected)continue;
     const tower=item.side==="player"?playerTower:opponentTower;if(!tower)continue;
     const point=labelProjectScratch.set(tower.position.x,.34+tower.userData.spec.height*item.heightFactor,.82).project(camera);
     const x=(point.x*.5+.5)*width,y=(-point.y*.5+.5)*height;
     item.node.style.left=clamp(x,34,width-34)+"px";
     item.node.style.top=clamp(y-item.stackIndex*42,30,height-38)+"px";
     item.node.style.transform="translate(-50%,-110%)";
    }
   }
   let flashFrame=0;
   function triggerArenaFlash(color,alpha=.22){
    if(reduced||!flashLayer||!view.requestAnimationFrame)return;
    flashLayer.style.setProperty("--tb-flash-color","#"+Number(color).toString(16).padStart(6,"0"));
    flashLayer.style.setProperty("--tb-flash-alpha",String(clamp(alpha,0,.42)));
    flashLayer.classList.remove("active");
    if(!flashFrame)flashFrame=view.requestAnimationFrame(()=>{flashFrame=0;if(!destroyed)flashLayer.classList.add("active");});
   }
  const calloutLayer=root.ownerDocument.createElement("div");calloutLayer.className="tb-hit-callouts";calloutLayer.setAttribute("aria-hidden","true");root.appendChild(calloutLayer);
   const flashLayer=root.ownerDocument.createElement("div");flashLayer.className="tb-arena-flash";flashLayer.setAttribute("aria-hidden","true");root.appendChild(flashLayer);
   const floatingLabels=[];
   const labelProjectScratch=new THREE.Vector3();
  const status=$("[data-arena-status]")||$("#tbLiveArenaStatus");
  const roundLabel=$("[data-arena-round]")||$("#tbLiveArenaRound");
  const ownLabel=$("[data-arena-player]")||$("#tbLiveArenaPlayer");
  const rivalLabel=$("[data-arena-opponent]")||$("#tbLiveArenaOpponent");
  const say=(node,value)=>{
   if(!node)return;
   const text=String(value??"");
   if((view?.OfficeI18n?.sourceText(node)??node.textContent)!==text)node.textContent=text;
  };
  const hpNodes={
   player:{bar:$("[data-hp-player-bar]"),value:$("[data-hp-player-value]"),side:$("[data-hp-player]")},
   opponent:{bar:$("[data-hp-opponent-bar]"),value:$("[data-hp-opponent-value]"),side:$("[data-hp-opponent]")}
  };
  let health={player:100,opponent:100};
  const material=(color,emissive=0,extra={})=>new THREE.MeshStandardMaterial(Object.assign({
   color,emissive,emissiveIntensity:emissive?0.42:0.05,metalness:.62,roughness:.32
  },extra));
  const makeCanvasTexture=(draw,width=512,height=512)=>{
   const canvas=root.ownerDocument.createElement("canvas");canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext("2d");draw(ctx,width,height);
   const texture=new THREE.CanvasTexture(canvas);
   texture.colorSpace=THREE.SRGBColorSpace||texture.colorSpace;
   texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4);
   texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;
   return texture;
  };
  const skyEnvironment=makeCanvasTexture((ctx,w,h)=>{
   const sky=ctx.createLinearGradient(0,0,0,h);
   [[0,"#050d23"],[.28,"#112952"],[.42,"#403870"],[.49,"#cc6277"],[.515,"#ffab69"],[.57,"#512d54"],[.72,"#121c39"],[1,"#070e1c"]].forEach(([stop,color])=>sky.addColorStop(stop,color));
   ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
   const sun=ctx.createRadialGradient(w*.205,h*.493,1,w*.205,h*.493,h*.14);
   sun.addColorStop(0,"#fff8cd");sun.addColorStop(.14,"#ffe5a0");sun.addColorStop(.15,"#ffb36599");sun.addColorStop(1,"#f4767100");
   ctx.fillStyle=sun;ctx.fillRect(0,0,w,h);
   for(let i=0;i<180;i++){
    ctx.fillStyle=i%3?"#ff989812":"#331e5115";
    ctx.fillRect((i*97)%w,h*.39+i%37,10+i%63,1+i%2);
   }
  },512,256);
  skyEnvironment.mapping=THREE.EquirectangularReflectionMapping;skyEnvironment.wrapS=THREE.RepeatWrapping;skyEnvironment.wrapT=THREE.ClampToEdgeWrapping;
  scene.environment=skyEnvironment;
  const flareMap=makeCanvasTexture((ctx,w,h)=>{
   const glow=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
   glow.addColorStop(0,"#fff");glow.addColorStop(.12,"#ffffffbc");glow.addColorStop(.4,"#ffffff40");glow.addColorStop(1,"#ffffff00");
   ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  },64,64);
  const hexTexture=makeCanvasTexture((ctx,w,h)=>{
   ctx.clearRect(0,0,w,h);ctx.strokeStyle="rgba(142,255,241,.82)";ctx.lineWidth=2.2;
   const size=25,stepX=size*1.72,stepY=size*1.5;
   for(let row=-1;row<h/stepY+2;row++)for(let col=-1;col<w/stepX+2;col++){
    const cx=col*stepX+(row%2)*stepX*.5,cy=row*stepY;
    ctx.beginPath();
    for(let i=0;i<6;i++){const angle=Math.PI/3*i;const x=cx+Math.cos(angle)*size,y=cy+Math.sin(angle)*size;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.closePath();ctx.stroke();
   }
  });
  const shared={
   boxGeometry:new THREE.BoxGeometry(1,1,1),
   floorPlateGeometry:new THREE.BoxGeometry(1,.055,1),
   headlightBeamGeometry:new THREE.ConeGeometry(.32,1.65,14,1,true),
   sphereGeometry:new THREE.SphereGeometry(1,9,7),
   laserBeamGeometry:new THREE.CylinderGeometry(.78,1,1,12,1,true),
   laserCoreGeometry:new THREE.CylinderGeometry(.2,.24,1,10,1,true),
   hexTexture
  };
  const env={
   platform:material(0x29343a,0x0d1d24,{metalness:.8,roughness:.3}),
   curb:material(0x40474a,0x091116,{metalness:.68,roughness:.42}),
   center:material(0x8ffff0,0x1faaa4,{emissiveIntensity:2,metalness:.18,roughness:.2}),
   deck:material(0x17242a,0x06121e,{metalness:.68,roughness:.38}),
   foliage:material(0x263f39,0x10251f,{roughness:.9}),
   headlightBeam:new THREE.MeshBasicMaterial({color:0xffdca0,transparent:true,opacity:.075,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),
  };
  const ambient=new THREE.HemisphereLight(0xa2cbff,0x28455d,.82);scene.add(ambient);
  const keyLight=new THREE.DirectionalLight(0xffdebc,1.23);keyLight.position.set(-11,18,9);scene.add(keyLight);
  // Ground contacts are baked into the plaza. No second shadow render pass.
  const horizonLight=new THREE.DirectionalLight(0xffba70,2.28);horizonLight.position.set(8,7,-14);scene.add(horizonLight);
  const warmLight=new THREE.PointLight(0xffba69,21,30,2);warmLight.position.set(0,8,-4);scene.add(warmLight);
  const blueLight=new THREE.PointLight(0x2cc9ff,35,22,2);blueLight.position.set(-6,6,2);scene.add(blueLight);
  const redLight=new THREE.PointLight(0xff6457,32,22,2);redLight.position.set(6,6,2);scene.add(redLight);
  const impactLight=new THREE.PointLight(0xffffff,0,18,2);scene.add(impactLight);
  let impactLightUntil=0,impactLightPeak=0;
  const lighting=new URLSearchParams(view.location?.search||"").get("sky");
  const district=waterfront(THREE,scene,previewMode,lighting,makeCanvasTexture,shared);
  if(lighting==="day"){ambient.intensity=1.36;keyLight.intensity=2.05;}
  if(lighting==="night"){ambient.intensity=.46;keyLight.intensity=.82;}
  const economyOnly=reduced||Number(view.navigator?.deviceMemory||8)<=3;
  let lowDetail=economyOnly;
  let averageDelta=16.67,qualitySamples=0;
  function tuneDetail(delta){
   if(!economyOnly&&delta>0){
    averageDelta=averageDelta*.92+delta*.08;
    if(++qualitySamples>=36){
     if(averageDelta>26)lowDetail=true;
     else if(averageDelta<19)lowDetail=false;
     qualitySamples=0;
    }
   }
   district.glows.material.opacity=lowDetail?.59:1;
   district.quality.value=lowDetail?0:1;
  }
  tuneDetail(0);
  // A single dynamic instance buffer carries all traffic on both boulevards.
  const traffic=[
   [-4.52,-6.86,1.45,0xf6ac4c],[2.68,-5.8,-1.4,0xb6c7e4],
   [3.16,5.76,1.16,0x79abd8],[-2.52,6.85,-1.56,0xec754a]
  ];
  const carParts=[
   [0,.18,0,1.16,.21,.58,0],[0,.347,0,.69,.17,.49,0x132544],
   [-.04,.439,0,.5,.032,.44,0]
  ];
  for(const side of [-1,1]){
   carParts.push([.57,.19,side*.17,.052,.067,.123,0xfff2c7],[-.57,.18,side*.17,.04,.07,.11,0xff4128]);
   for(const x of [-.33,.33])carParts.push([x,.11,.29*side,.214,.21,.061,0x0e1726]);
  }
  const cars=new THREE.InstancedMesh(shared.boxGeometry,new THREE.MeshBasicMaterial({toneMapped:false}),carParts.length*traffic.length);
  const headlights=new THREE.InstancedMesh(shared.headlightBeamGeometry,env.headlightBeam,traffic.length*2);
  const carTransform=new THREE.Object3D();
  for(const batch of [cars,headlights]){
   batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);batch.frustumCulled=false;scene.add(batch);
  }
  const trafficEpoch=performance.now(),span=previewMode?11.3:17.8;
  let lastTraffic=-Infinity;
  function updateCity(time){
   const elapsed=reduced?0:Math.max(0,(time-trafficEpoch)/1000);
   district.time.value=elapsed;
   if(elapsed-lastTraffic<(lowDetail?.08:.035))return;
   let index=0,beam=0;
   for(const [origin,z,speed,paint] of traffic){
    const x=((origin+elapsed*speed+span/2)%span+span)%span-span/2;
    const sign=Math.sign(speed);
    carTransform.rotation.set(0,0,0);
    for(const [dx,y,dz,w,h,d,color] of carParts){
     carTransform.position.set(x+dx*sign,y-.233,z+dz);
     carTransform.scale.set(w,h,d);carTransform.updateMatrix();
     if(lastTraffic<0)cars.setColorAt(index,new THREE.Color(color||paint));
     cars.setMatrixAt(index++,carTransform.matrix);
    }
    for(const side of [-1,1]){
     carTransform.rotation.z=sign*Math.PI/2;
     carTransform.position.set(x+sign*1.14,-.13,z+.17*side);
     carTransform.scale.set(.56,.74,.56);carTransform.updateMatrix();
     headlights.setMatrixAt(beam++,carTransform.matrix);
    }
   }
   lastTraffic=elapsed;cars.instanceMatrix.needsUpdate=headlights.instanceMatrix.needsUpdate=true;
   headlights.visible=!lowDetail;
  }
  const platformGeometry=new THREE.BoxGeometry(4.65,.27,4.65);
  const ringGeometry=new THREE.EdgesGeometry(new THREE.BoxGeometry(4.69,.29,4.69));
  const sharedGeometrySet=new Set(Object.values(shared).filter(value=>value&&value.isBufferGeometry).concat([platformGeometry,ringGeometry]));
  const sharedMaterialSet=new Set(Object.values(env));
  const sharedTextureSet=new Set([hexTexture,skyEnvironment,district.noise,flareMap]);
  const disposedGeometries=new WeakSet(),disposedMaterials=new WeakSet(),disposedTextures=new WeakSet();
  function releaseGeometry(geometry){
   if(!geometry||sharedGeometrySet.has(geometry)||disposedGeometries.has(geometry))return;
   disposedGeometries.add(geometry);geometry.dispose();
  }
  function releaseMaterial(materialValue,forceShared=false){
   if(!materialValue||(!forceShared&&sharedMaterialSet.has(materialValue))||disposedMaterials.has(materialValue))return;
   disposedMaterials.add(materialValue);
   ["map","alphaMap","aoMap","emissiveMap","normalMap","roughnessMap","metalnessMap","roughnessMap"].forEach(key=>{
    const texture=materialValue[key];
    if(texture&&!sharedTextureSet.has(texture)&&!disposedTextures.has(texture)){disposedTextures.add(texture);texture.dispose();}
   });
   materialValue.dispose();
  }
  function releaseTree(target){
   if(!target)return;
   target.traverse(object=>{
    if(object.isInstancedMesh)object.dispose();
    releaseGeometry(object.geometry);
    if(Array.isArray(object.material))object.material.forEach(mat=>releaseMaterial(mat));else releaseMaterial(object.material);
   });
  }

  // Fold static props into batches in the local space of their parent. Cars and
  // collapse pivots keep independent transforms. Never bake dynamic instance data.
  function batchStatic(parent,exclude=new Set()){
   const buckets=new Map(),inverse=new THREE.Matrix4();
   parent.updateWorldMatrix(true,true);
   inverse.copy(parent.matrixWorld).invert();
   function collect(node){
    if(!node.visible||exclude.has(node))return;
    if(node.isMesh&&!node.children.length){
     const m=node.material,g=node.geometry;
     if(!m.color||m.map||m.transparent||node.instanceColor||node.instanceMatrix?.usage===THREE.DynamicDrawUsage)return;
     if(!g.parameters||node.castShadow||node.receiveShadow)return;
     const key=g.type+JSON.stringify(g.parameters)+m.type+":"+m.emissive?.getHex()+":"+m.emissiveIntensity+":"+m.roughness+":"+m.metalness;
     if(!buckets.has(key))buckets.set(key,[]);
     buckets.get(key).push(node);
    }else node.children.forEach(collect);
   }
   collect(parent);
   const local=new THREE.Matrix4(),instance=new THREE.Matrix4();
   for(const nodes of buckets.values()){
    if(nodes.length<2)continue;
    const mat=nodes[0].material.clone();mat.color.setHex(0xffffff);
    const count=nodes.reduce((n,node)=>n+(node.isInstancedMesh?node.count:1),0);
    const batch=new THREE.InstancedMesh(nodes[0].geometry,mat,count);
    let offset=0;
    for(const node of nodes){
     local.multiplyMatrices(inverse,node.matrixWorld);
     const size=node.isInstancedMesh?node.count:1;
     for(let i=0;i<size;i++){
      if(node.isInstancedMesh){node.getMatrixAt(i,instance);instance.premultiply(local);}
      else instance.copy(local);
      batch.setMatrixAt(offset,instance);batch.setColorAt(offset++,node.material.color);
     }
     node.removeFromParent();
    }
    parent.add(batch);
   }
  }
  let ownPower=initial.ownPower||{attack:80,defense:82,overall:81};
  let rivalPower=initial.rivalPower||{attack:80,defense:82,overall:81};
  let ownName=String(initial.ownName||"ВАША БАШНЯ"),rivalName=String(initial.rivalName||"СОПЕРНИК");
  let playerTower=null,opponentTower=null,centerCore=null,centerRing=null;
  let width=320,height=260,active=false,destroyed=false,raf=0,observer=null,lastFrameAt=0,lastRafAt=0,frameAccumulator=0;
  let projectiles=[],beams=[],impacts=[],debris=[],roundQueue=[],liveSequence=null,battle=null,continuousBattle=null,finishSequence=null,finishedResult=null;
  let cameraTargetPosition=camera.position.clone();
  let cameraTargetLook=new THREE.Vector3(0,4,0);
  const overviewPosition=camera.position.clone(),overviewLook=new THREE.Vector3(0,4,0);
  let cameraShakeUntil=0,cameraShakeStrength=0;
  function towerFor(side,power){
   const spec=Object.assign({},blueprint(power,side)),colors=Object.assign({},palette[side],power&&power.towerPalette||{}),architectureSkin=String(power?.towerSkinId||colors.style||"standard"),group=new THREE.Group();
   const width=4.5,depth=4.5,rows=spec.floors,floorHeight=2.32,floorStep=2.55;
   spec.height=(rows-1)*floorStep+floorHeight;
   colors.style=architectureSkin;
   if(side==="opponent")Object.assign(colors,{deep:0x161426,main:0xff3729,secondary:0xff513a,bright:0xffad48,glass:0x5c3044});
   const bodyMaterial=material(colors.deep,colors.deep,{emissiveIntensity:.3,metalness:.82,roughness:.22,envMapIntensity:.78});
   const frameMaterial=material(colors.deep,colors.main,{emissiveIntensity:.32,metalness:.92,roughness:.19,envMapIntensity:1.05});
   const trimMaterial=material(colors.bright,colors.bright,{emissiveIntensity:.22,metalness:.9,roughness:.2,envMapIntensity:.9});
   const accentMaterial=material(colors.secondary,colors.main,{emissiveIntensity:.86,metalness:.64,roughness:.24});
   const goldMaterial=material(colors.bright,colors.bright,{emissiveIntensity:.42,metalness:.82,roughness:.22});
   const glassWindowMaterial=new THREE.MeshPhysicalMaterial({
    color:colors.glass,metalness:.2,roughness:.12,transmission:0,transparent:true,opacity:.42,
    clearcoat:.9,clearcoatRoughness:.1,envMapIntensity:1.28,side:THREE.DoubleSide
   });
   glassWindowMaterial.emissive=new THREE.Color(colors.deep);glassWindowMaterial.emissiveIntensity=.24;
   const floorMaterial=material(colors.deep,colors.deep,{metalness:.46,roughness:.38});
   const deskMaterial=material(0x625b50,0x211c16,{metalness:.38,roughness:.48});
   const monitorMaterial=material(0x142c33,colors.main,{emissiveIntensity:1.75,metalness:.2,roughness:.2});
   const interiorLightMaterial=new THREE.MeshBasicMaterial({color:0xffdca2});
   const base=new THREE.Mesh(platformGeometry,env.platform);base.position.y=.12;group.add(base);
   const padInset=new THREE.Mesh(shared.boxGeometry,material(0x303a3e,0x101d23,{metalness:.58,roughness:.46}));
   padInset.scale.set(4.12,.025,4.12);padInset.position.y=.27;group.add(padInset);
   const baseGlow=new THREE.LineSegments(ringGeometry,new THREE.LineBasicMaterial({color:colors.secondary,transparent:true,opacity:.7}));
   baseGlow.position.y=.28;group.add(baseGlow);
   const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0x03070a,transparent:true,opacity:.45,depthWrite:false}));
   shadow.rotation.x=-Math.PI/2;shadow.scale.set(2.42,2.42,1);shadow.position.y=.012;group.add(shadow);
   const collapsePivot=new THREE.Group();collapsePivot.position.y=.34;
   const structure=new THREE.Group();structure.position.y=-.34;collapsePivot.add(structure);group.add(collapsePivot);
   const coreGeometry=architectureSkin==="golden"
    ?new THREE.CylinderGeometry(.62,.78,spec.height,8,1,false)
    :architectureSkin==="biotech"
     ?new THREE.CylinderGeometry(.70,.84,spec.height,12,1,false)
     :architectureSkin==="citadel"
      ?new THREE.BoxGeometry(.98,spec.height,.94)
      :shared.boxGeometry;
   const core=new THREE.Mesh(coreGeometry,bodyMaterial);
   const customCoreGeometry=architectureSkin==="golden"||architectureSkin==="biotech"||architectureSkin==="citadel";
   const coreScaleX=architectureSkin==="golden"?1.55:architectureSkin==="biotech"?1.22:architectureSkin==="citadel"?1.42:.86;
   const coreScaleZ=architectureSkin==="golden"?1.38:architectureSkin==="biotech"?1.18:architectureSkin==="citadel"?1.35:.92;
   core.scale.set(coreScaleX,customCoreGeometry?1:spec.height,coreScaleZ);
   core.position.set(0,.34+spec.height/2,-.01);structure.add(core);
   const frameColumns=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,4);
   const frameDummy=new THREE.Object3D();let frameIndex=0;
   for(const x of [-width/2,width/2])for(const z of [-depth/2,depth/2]){
    frameDummy.position.set(x,.34+spec.height/2,z);frameDummy.scale.set(.14,spec.height+.18,.14);frameDummy.rotation.set(0,0,0);frameDummy.updateMatrix();
    frameColumns.setMatrixAt(frameIndex++,frameDummy.matrix);
   }
   frameColumns.instanceMatrix.needsUpdate=true;structure.add(frameColumns);
   const floorBeams=new THREE.InstancedMesh(shared.boxGeometry,trimMaterial,(rows+1)*4);
   const floors=new THREE.InstancedMesh(shared.floorPlateGeometry,floorMaterial,rows);
   const desks=new THREE.InstancedMesh(shared.boxGeometry,deskMaterial,rows*2);
   const monitors=new THREE.InstancedMesh(shared.boxGeometry,monitorMaterial,rows*2);
   const ceilingPanels=new THREE.InstancedMesh(shared.boxGeometry,interiorLightMaterial,rows*3);
   const partitions=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,rows*2);
   const accentStrips=new THREE.InstancedMesh(shared.boxGeometry,accentMaterial,rows*2);
   const dummy=new THREE.Object3D();let beamIndex=0,deskIndex=0,monitorIndex=0,lightIndex=0,partitionIndex=0,accentIndex=0;
   for(let row=0;row<=rows;row++){
    const y=row===rows ? .34+spec.height : .34+row*floorStep;
    for(const edge of [-1,1]){
     dummy.position.set(0,y,edge*(depth/2));dummy.scale.set(width,.085,.09);dummy.rotation.set(0,0,0);dummy.updateMatrix();floorBeams.setMatrixAt(beamIndex++,dummy.matrix);
     dummy.position.set(edge*(width/2),y,0);dummy.scale.set(.09,.085,depth);dummy.updateMatrix();floorBeams.setMatrixAt(beamIndex++,dummy.matrix);
    }
    if(row===rows)continue;
    const floorY=.34+row*floorStep;
    dummy.position.set(0,floorY,0);dummy.scale.set(width-.19,.055,depth-.18);dummy.rotation.set(0,0,0);dummy.updateMatrix();floors.setMatrixAt(row,dummy.matrix);
    for(const side of [-1,1]){
     const x=side*.62;
     dummy.position.set(x,floorY+.17,.18);dummy.scale.set(.48,.045,.36);dummy.updateMatrix();desks.setMatrixAt(deskIndex++,dummy.matrix);
     dummy.position.set(x,floorY+.29,.34);dummy.scale.set(.19,.16,.035);dummy.updateMatrix();monitors.setMatrixAt(monitorIndex++,dummy.matrix);
     dummy.position.set(x+side*.31,floorY+.23,-.27);dummy.scale.set(.06,.3,.38);dummy.updateMatrix();partitions.setMatrixAt(partitionIndex++,dummy.matrix);
    }
    for(const x of [-.78,0,.78]){
     dummy.position.set(x,floorY+floorHeight*.78,-.18);dummy.scale.set(.42,.025,.17);dummy.updateMatrix();ceilingPanels.setMatrixAt(lightIndex++,dummy.matrix);
    }
    for(const z of [-depth/2-.012,depth/2+.012]){
     dummy.position.set(0,floorY+floorHeight*.08,z);dummy.scale.set(width,.028,.026);dummy.updateMatrix();accentStrips.setMatrixAt(accentIndex++,dummy.matrix);
    }
   }
   [floorBeams,floors,desks,monitors,ceilingPanels,partitions,accentStrips].forEach(mesh=>{mesh.instanceMatrix.needsUpdate=true;structure.add(mesh);});
   const hostile=side==="opponent";
   const facade=district.facade(structure,hostile,spec.height,colors,architectureSkin);
   const mullions=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,(rows+1)*2);
   let mullionIndex=0;
   for(let row=0;row<=rows;row++){
    const y=row===rows ? .34+spec.height : .34+row*floorStep;
    for(const z of [-depth/2-.06,depth/2+.06]){
     dummy.position.set(0,y,z);dummy.scale.set(width,.045,.055);dummy.rotation.set(0,0,0);dummy.updateMatrix();mullions.setMatrixAt(mullionIndex++,dummy.matrix);
    }
   }
   mullions.instanceMatrix.needsUpdate=true;structure.add(mullions);
   const sideFins=new THREE.InstancedMesh(shared.boxGeometry,frameMaterial,6);
   let finIndex=0;
   for(const x of [-1,0,1])for(const z of [-1,1]){
    dummy.position.set(x*(width*.455),.34+spec.height/2,z*(depth*.455));dummy.scale.set(.045,spec.height+.12,.045);dummy.updateMatrix();sideFins.setMatrixAt(finIndex++,dummy.matrix);
   }
   sideFins.instanceMatrix.needsUpdate=true;structure.add(sideFins);
   const roof=new THREE.Mesh(shared.boxGeometry,env.platform);
   roof.scale.set(width+.22,.2,depth+.22);roof.position.set(0,.34+spec.height+.08,0);structure.add(roof);
   const roofArchitecture=window.OfficeTowerCustomization;
   if(roofArchitecture&&typeof roofArchitecture.decorateRoof==="function"){
    const roofProfile=new THREE.Group();roofProfile.name="TowerTabArchitectureRoof";
    roofProfile.position.y=.34+spec.height+.18;structure.add(roofProfile);
    roofArchitecture.decorateRoof(THREE,roofProfile,architectureSkin,4.5,0);
    roofProfile.traverse(node=>{if(node.isMesh){node.castShadow=false;node.receiveShadow=false;}});
   }
   const roofPad=new THREE.Mesh(new THREE.CylinderGeometry(.9,.98,.12,40),material(0x26373a,colors.main,{emissiveIntensity:.18,metalness:.78,roughness:.28}));
   roofPad.position.set(0,.34+spec.height+.22,0);structure.add(roofPad);
   const helipadRing=new THREE.Mesh(new THREE.TorusGeometry(.78,.026,8,56),new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.95,blending:THREE.AdditiveBlending}));
   helipadRing.rotation.x=Math.PI/2;helipadRing.position.set(0,.34+spec.height+.3,0);structure.add(helipadRing);
   const helipadInner=new THREE.Mesh(new THREE.TorusGeometry(.57,.012,6,48),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.74}));
   helipadInner.rotation.x=Math.PI/2;helipadInner.position.set(0,.34+spec.height+.305,0);structure.add(helipadInner);
   const helipadMark=new THREE.Group();
   const h1=new THREE.Mesh(shared.boxGeometry,new THREE.MeshBasicMaterial({color:colors.bright}));
   const h2=new THREE.Mesh(shared.boxGeometry,helipadMark.children[0]?.material||new THREE.MeshBasicMaterial({color:colors.bright}));
   const h3=new THREE.Mesh(shared.boxGeometry,h1.material);
   h1.scale.set(.095,.018,.48);h1.position.set(-.16,.34+spec.height+.315,0);
   h2.scale.set(.095,.018,.48);h2.position.set(.16,.34+spec.height+.315,0);
   h3.scale.set(.34,.018,.095);h3.position.set(0,.34+spec.height+.315,0);
   helipadMark.add(h1,h2,h3);structure.add(helipadMark);
   const roofLampMaterial=new THREE.MeshBasicMaterial({color:colors.secondary});
   const roofLamps=new THREE.InstancedMesh(shared.sphereGeometry,roofLampMaterial,10);
   for(let i=0;i<10;i++){
    const angle=i*Math.PI*.2;dummy.position.set(Math.cos(angle)*.83,.34+spec.height+.31,Math.sin(angle)*.83);
    dummy.scale.set(.045,.045,.045);dummy.rotation.set(0,0,0);dummy.updateMatrix();roofLamps.setMatrixAt(i,dummy.matrix);
   }
   roofLamps.instanceMatrix.needsUpdate=true;structure.add(roofLamps);
   const weaponRigs=[];
   const turretShell=material(0x303b43,0x13242e,{metalness:.86,roughness:.27,emissiveIntensity:.3});
   const turretBarrel=material(0x667981,0x1d343c,{metalness:.92,roughness:.22,emissiveIntensity:.18});

   for(let gunIndex=0;gunIndex<2;gunIndex++){
    const direction=side==="player"?1:-1,z=gunIndex===0?-.66:.66;
    const rig=new THREE.Group();rig.position.set(direction*2.15,spec.height+1.05,z*2);rig.scale.setScalar(1.48);
    const mountBase=new THREE.Mesh(new THREE.CylinderGeometry(.19,.23,.13,14),goldMaterial);mountBase.position.y=.035;rig.add(mountBase);
    const housing=new THREE.Mesh(shared.boxGeometry,turretShell);housing.scale.set(.31,.18,.34);housing.position.set(0,.15,0);rig.add(housing);
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.052,.073,.58,12),turretBarrel);
    barrel.rotation.z=direction>0?-Math.PI/2:Math.PI/2;barrel.position.set(direction*.245,.16,0);rig.add(barrel);
    const muzzle=new THREE.Group();muzzle.position.set(direction*.55,.16,0);rig.add(muzzle);
    const muzzleGlow=new THREE.MeshBasicMaterial({color:0xffdc83,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false});
    const muzzleCore=new THREE.Mesh(new THREE.SphereGeometry(.083,12,10),muzzleGlow);muzzle.add(muzzleCore);
    const muzzleRing=new THREE.Mesh(new THREE.TorusGeometry(.09,.018,7,24),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:.52,blending:THREE.AdditiveBlending}));
    muzzleRing.rotation.y=Math.PI/2;muzzle.add(muzzleRing);
    structure.add(rig);weaponRigs.push({group:rig,barrel,muzzle,muzzleCore,muzzleRing,fireUntil:0,baseBarrelX:barrel.position.x});
   }
   const droneBodyMaterial=material(0x25323a,colors.main,{emissiveIntensity:.28,metalness:.82,roughness:.28});
   const droneRotorMaterial=material(0x78868b,0x202c32,{emissiveIntensity:.12,metalness:.78,roughness:.34});
   const droneLightMaterial=new THREE.MeshBasicMaterial({color:colors.secondary});
   const droneBodies=new THREE.InstancedMesh(shared.boxGeometry,droneBodyMaterial,3);
   const droneRotors=new THREE.InstancedMesh(shared.boxGeometry,droneRotorMaterial,6);
   const droneLeds=new THREE.InstancedMesh(shared.sphereGeometry,droneLightMaterial,6);
   [droneBodies,droneRotors,droneLeds].forEach(mesh=>{
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.castShadow=false;mesh.receiveShadow=false;structure.add(mesh);
   });
   const dronePhases=[0,Math.PI*2/3,Math.PI*4/3],droneDummy=new THREE.Object3D();
   let lastDroneUpdate=-Infinity;
   function updateDrones(time){
    if(time-lastDroneUpdate<1000/24)return;
    lastDroneUpdate=time;
    for(let index=0;index<dronePhases.length;index++){
     const phase=dronePhases[index],direction=side==="player"?1:-1,angle=time*.00068*direction+phase;
     const radius=1.28,x=Math.cos(angle)*radius,z=Math.sin(angle)*.92*radius;
     const y=.34+spec.height+.76+Math.sin(time*.0021+phase)*.11;
     droneDummy.position.set(x,y,z);droneDummy.rotation.set(.035*Math.sin(time*.003+phase),-angle+Math.PI/2,.045*Math.cos(time*.002+phase));
     droneDummy.scale.set(.24,.075,.17);droneDummy.updateMatrix();droneBodies.setMatrixAt(index,droneDummy.matrix);
     for(let rotor=0;rotor<2;rotor++){
      const sideOffset=rotor===0?-.22:.22,base=index*2+rotor;
      droneDummy.position.set(x+Math.cos(angle)*sideOffset,y+.025,z-Math.sin(angle)*sideOffset);
      droneDummy.rotation.set(0,time*.017*(rotor?1:-1)+phase,0);
      droneDummy.scale.set(.19,.018,.028);droneDummy.updateMatrix();droneRotors.setMatrixAt(base,droneDummy.matrix);
      droneDummy.position.set(x+Math.cos(angle)*sideOffset,y+.045,z-Math.sin(angle)*sideOffset);
      droneDummy.rotation.set(0,0,0);droneDummy.scale.set(.055,.055,.055);droneDummy.updateMatrix();droneLeds.setMatrixAt(base,droneDummy.matrix);
     }
    }
    droneBodies.instanceMatrix.needsUpdate=true;droneRotors.instanceMatrix.needsUpdate=true;droneLeds.instanceMatrix.needsUpdate=true;
   }
   updateDrones(0);

   const mast=new THREE.Mesh(new THREE.CylinderGeometry(.025,.055,.82,9),goldMaterial);
   mast.position.set(.48,.34+spec.height+.72,0);structure.add(mast);
   const spire=new THREE.Mesh(new THREE.ConeGeometry(.055,.52,9),goldMaterial);
   spire.position.set(.48,.34+spec.height+1.39,0);structure.add(spire);
   const beacon=new THREE.Mesh(new THREE.SphereGeometry(.105,14,12),new THREE.MeshStandardMaterial({color:0xffd99b,emissive:colors.secondary,emissiveIntensity:2.4,roughness:.16,metalness:.16}));
   beacon.position.set(.48,.34+spec.height+1.67,0);structure.add(beacon);
   const roofHalo=new THREE.Mesh(new THREE.TorusGeometry(.38,.014,7,48),new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.86,blending:THREE.AdditiveBlending}));
   roofHalo.rotation.x=Math.PI/2;roofHalo.position.set(.48,.34+spec.height+1.43,0);structure.add(roofHalo);
   const emblemTexture=makeCanvasTexture((ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);ctx.strokeStyle="#"+colors.secondary.toString(16).padStart(6,"0");ctx.lineWidth=7;
    ctx.beginPath();for(let i=0;i<6;i++){const angle=Math.PI/3*i-Math.PI/6,x=w/2+Math.cos(angle)*45,y=h/2+Math.sin(angle)*45;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.stroke();
    ctx.shadowColor="#"+colors.main.toString(16).padStart(6,"0");ctx.shadowBlur=18;ctx.fillStyle="#f5e6c6";ctx.font="bold 60px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(side==="player"?"К":"N",w/2,h/2+3);
   },128,128);
   const emblem=new THREE.Mesh(new THREE.PlaneGeometry(.86,.89),new THREE.MeshBasicMaterial({map:emblemTexture,transparent:true,opacity:.84,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
   emblem.position.set(0,.34+spec.height*.58,depth/2+.44);structure.add(emblem);

   const entryBase=new THREE.Mesh(shared.boxGeometry,env.deck);
   entryBase.scale.set(1.56,.16,.68);entryBase.position.set(0,.31,depth/2+.29);structure.add(entryBase);
   const entrySteps=new THREE.Group();
   const stepLower=new THREE.Mesh(shared.boxGeometry,trimMaterial);stepLower.scale.set(1.82,.095,.34);stepLower.position.set(0,.16,depth/2+.56);entrySteps.add(stepLower);
   const stepUpper=new THREE.Mesh(shared.boxGeometry,env.platform);stepUpper.scale.set(1.58,.075,.29);stepUpper.position.set(0,.245,depth/2+.42);entrySteps.add(stepUpper);
   structure.add(entrySteps);
   const entryPosts=new THREE.InstancedMesh(shared.boxGeometry,trimMaterial,2);
   [-.72,.72].forEach((x,index)=>{
    dummy.position.set(x,.96,depth/2+.13);dummy.scale.set(.075,1.27,.09);dummy.rotation.set(0,0,0);dummy.updateMatrix();entryPosts.setMatrixAt(index,dummy.matrix);
   });
   entryPosts.instanceMatrix.needsUpdate=true;structure.add(entryPosts);
   const entryDoors=new THREE.InstancedMesh(shared.boxGeometry,glassWindowMaterial,2);
   [-.23,.23].forEach((x,index)=>{
    dummy.position.set(x,.84,depth/2+.145);dummy.scale.set(.445,.96,.042);dummy.rotation.set(0,0,0);dummy.updateMatrix();entryDoors.setMatrixAt(index,dummy.matrix);
   });
   entryDoors.instanceMatrix.needsUpdate=true;structure.add(entryDoors);
   const doorSeam=new THREE.Mesh(shared.boxGeometry,goldMaterial);
   doorSeam.scale.set(.025,.84,.025);doorSeam.position.set(0,.83,depth/2+.178);structure.add(doorSeam);
   const canopy=new THREE.Mesh(shared.boxGeometry,env.platform);
   canopy.scale.set(1.72,.12,.62);canopy.position.set(0,1.54,depth/2+.35);structure.add(canopy);
   const canopyLight=new THREE.Mesh(shared.boxGeometry,new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.9,blending:THREE.AdditiveBlending}));
   canopyLight.scale.set(1.48,.025,.035);canopyLight.position.set(0,1.475,depth/2+.665);structure.add(canopyLight);
   const entrySign=new THREE.Mesh(shared.boxGeometry,accentMaterial);
   entrySign.scale.set(.82,.14,.045);entrySign.position.set(0,1.72,depth/2+.15);structure.add(entrySign);
   const lobbyPlanters=[];
   for(const x of [-.98,.98]){
    const pot=new THREE.Mesh(shared.boxGeometry,env.curb);pot.scale.set(.23,.27,.23);pot.position.set(x,.47,depth/2+.4);structure.add(pot);
    const leaves=new THREE.Mesh(shared.sphereGeometry,env.foliage);leaves.scale.set(.24,.34,.23);leaves.position.set(x,.76,depth/2+.4);structure.add(leaves);
    lobbyPlanters.push(pot,leaves);
   }
   const shieldMaterial=new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(hostile?0xff6239:0x39e6ff)},uOpacity:{value:0},
     uClock:{value:0},uImpact:{value:new THREE.Vector3()},uHitAt:{value:-10}},
    vertexShader:`varying vec3 vNormal; varying vec3 vView; varying vec3 vPoint;
     void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.0);
      vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); vPoint=position;
      gl_Position=projectionMatrix*mv;
     }`,
    fragmentShader:`uniform vec3 uColor,uImpact; uniform float uOpacity,uClock,uHitAt;
     varying vec3 vNormal,vView,vPoint;
     void main(){
      float fresnel=pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),2.1);
      float alpha=(0.02+fresnel*0.2)*uOpacity;
      float sweep=pow(.5+.5*cos(17.*vPoint.y-6.*uClock),12.);
      float age=max(0.,uClock-uHitAt);
      float ripple=exp(-30.*abs(distance(vPoint,uImpact)-age*1.35))*max(0.,1.-age);
      gl_FragColor=vec4(uColor+vec3(ripple),alpha+uOpacity*(sweep*.08+ripple*.85));
     }`,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
   });
   const shield=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),shieldMaterial);
   shield.scale.set(4.02,spec.height*.81+1.65,4.02);shield.position.y=.34+spec.height*.5;structure.add(shield);
   const shieldWire=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),new THREE.MeshBasicMaterial({color:colors.bright,transparent:true,opacity:0,wireframe:true,depthWrite:false,blending:THREE.AdditiveBlending}));
   shieldWire.scale.copy(shield.scale).multiplyScalar(1.006);shieldWire.position.copy(shield.position);structure.add(shieldWire);
   const shieldHex=new THREE.Mesh(new THREE.SphereGeometry(1,36,28),new THREE.MeshBasicMaterial({map:hexTexture,color:colors.secondary,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
   shieldHex.scale.copy(shield.scale).multiplyScalar(1.012);shieldHex.position.copy(shield.position);structure.add(shieldHex);
   const shieldRing=new THREE.Mesh(new THREE.TorusGeometry(1.25,.025,8,56),new THREE.MeshBasicMaterial({color:colors.secondary,transparent:true,opacity:.12,blending:THREE.AdditiveBlending}));
   shieldRing.position.y=.34+spec.height*.47;shieldRing.rotation.x=Math.PI/2;shieldRing.scale.set(1.7,.95,1);structure.add(shieldRing);

   // Reuse the exact exterior architecture builders from the Tower tab.
   // Combat-only systems (turrets, shields, drones and the helipad) stay independent.
   const towerTop=.34+spec.height;
   const towerArchitecture=window.OfficeTowerCustomization;
   let sharedArchitectureFloorCount=0;
   if(towerArchitecture&&typeof towerArchitecture.decorateFloor==="function"){
    const profileSize=4.5;
    for(let row=0;row<rows;row++){
     const floorProfile=new THREE.Group();
     floorProfile.name="TowerTabArchitectureFloor_"+row;
     floorProfile.position.y=.34+row*floorStep;
     floorProfile.scale.set(width/profileSize,1,depth/profileSize);
     structure.add(floorProfile);
     towerArchitecture.decorateFloor(THREE,floorProfile,architectureSkin,profileSize,floorHeight,row);
     floorProfile.traverse(node=>{if(node.isMesh){node.castShadow=false;node.receiveShadow=false;}});
     sharedArchitectureFloorCount++;
    }
   }else{
    // Defensive compact fallback while the shared customization bundle is unavailable.
    const fallbackMaterial=material(colors.bright,colors.bright,{metalness:.86,roughness:.24});
    const fallbackBars=new THREE.InstancedMesh(shared.boxGeometry,fallbackMaterial,rows*8);
    const fallbackDummy=new THREE.Object3D();let fallbackIndex=0;
    for(let row=0;row<rows;row++){
     const y=.34+(row+.5)*floorHeight;
     for(const side of [-1,1]){
      fallbackDummy.position.set(0,y,side*(depth/2+.11));fallbackDummy.scale.set(width+.16,.07,.12);fallbackDummy.updateMatrix();fallbackBars.setMatrixAt(fallbackIndex++,fallbackDummy.matrix);
      fallbackDummy.position.set(side*(width/2+.11),y,0);fallbackDummy.scale.set(.12,.07,depth+.16);fallbackDummy.updateMatrix();fallbackBars.setMatrixAt(fallbackIndex++,fallbackDummy.matrix);
     }
    }
    fallbackBars.instanceMatrix.needsUpdate=true;fallbackBars.castShadow=false;fallbackBars.receiveShadow=false;structure.add(fallbackBars);
   }
   structure.userData.architectureSkinId=architectureSkin;
   structure.userData.hasStructuralProfile=true;
   structure.userData.sharesTowerTabArchitecture=sharedArchitectureFloorCount===rows;
   structure.userData.architectureFloorCount=sharedArchitectureFloorCount;
   const baseX=side==="player"?-4.3:4.3;group.position.x=baseX;
   batchStatic(structure,new Set([core,beacon,...weaponRigs.map(rig=>rig.group)]));
   const soot=makeCanvasTexture((ctx,w,h)=>{
    const gradient=ctx.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);
    gradient.addColorStop(0,"#090911");gradient.addColorStop(.38,"#1e1110dc");
    gradient.addColorStop(.62,"#31202382");gradient.addColorStop(1,"#130f1700");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#ff8648";
    for(let i=0;i<14;i++)ctx.fillRect(w*(.32+.36*Math.random()),h*(.34+.3*Math.random()),1,1);
   },64,64);
   const damageMarks=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({map:soot,transparent:true,depthWrite:false}),8);
   damageMarks.frustumCulled=false;damageMarks.count=0;structure.add(damageMarks);
   group.userData={side,spec,facade,structure,collapsePivot,beacon,roofHalo,helipadRing,helipadInner,shield,shieldWire,shieldHex,shieldRing,weaponRigs,glow:baseGlow,bodyMaterial,updateDrones,
    damageUntil:0,shieldUntil:0,shieldStrength:1,empUntil:0,chargeUntil:0,impactCount:0,baseX,damageMarks,collapse:null,damageTier:0};
   return group;
  }
  const centerGroup=new THREE.Group();
  centerRing=new THREE.Mesh(new THREE.TorusGeometry(.86,.035,10,64),new THREE.MeshBasicMaterial({color:0x6cebe1,transparent:true,opacity:.72}));
  centerRing.rotation.x=Math.PI/2;
  centerCore=new THREE.Mesh(new THREE.OctahedronGeometry(.38,1),env.center);centerGroup.add(centerRing,centerCore);
  for(let i=0;i<3;i++){
   const orbit=new THREE.Mesh(new THREE.TorusGeometry(1.05+i*.13,.012,6,48),new THREE.MeshBasicMaterial({color:i%2?0xff99ad:0x63e9dc,transparent:true,opacity:.4,depthWrite:false}));
   orbit.position.y=.08+i*.1;orbit.rotation.set(.5+i*.38,.2+i*.45,.1);centerGroup.add(orbit);
  }
  centerGroup.visible=false; // A clear fire lane replaces the floating centre ornament.
  const starPositions=[];
  for(let i=0;i<210;i++)starPositions.push((Math.random()-.5)*34,2+Math.random()*13,-13-Math.random()*12);
  const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
  const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0x9bcbd8,size:.045,transparent:true,opacity:.65}));scene.add(stars);
  function disposeTower(group){
   if(!group)return;scene.remove(group);releaseTree(group);
  }
  function freezeStaticArenaTransforms(){
   const dynamicNodes=new Set([stars,...trailPuffs]);
   for(const part of rocketParts)dynamicNodes.add(part.batch);
   const addTowerDynamics=tower=>{
    if(!tower)return;
    const data=tower.userData;
    if(data.shieldWire)dynamicNodes.add(data.shieldWire);
    if(data.shieldRing)dynamicNodes.add(data.shieldRing);
    if(data.shieldHex)dynamicNodes.add(data.shieldHex);
    if(data.roofHalo)dynamicNodes.add(data.roofHalo);
    const rigs=data.weaponRigs||[];
    for(let index=0;index<rigs.length;index++){
     if(rigs[index].barrel)dynamicNodes.add(rigs[index].barrel);
     if(rigs[index].muzzleRing)dynamicNodes.add(rigs[index].muzzleRing);
    }
   };
   addTowerDynamics(playerTower);addTowerDynamics(opponentTower);
   scene.traverse(node=>{
    if(typeof node.updateMatrix==="function")node.updateMatrix();
    node.matrixAutoUpdate=dynamicNodes.has(node);
    node.matrixWorldNeedsUpdate=true;
   });
   // The scene origin is immutable. Only the small set above keeps per-frame local matrix updates.
   scene.updateMatrix();scene.matrixAutoUpdate=false;scene.updateMatrixWorld(true);
  }
  function placeTowers(){
   disposeTower(playerTower);disposeTower(opponentTower);
   playerTower=towerFor("player",ownPower);
   if(previewMode){playerTower.position.x=0;playerTower.userData.baseX=0;opponentTower=null;scene.add(playerTower);}
   else{opponentTower=towerFor("opponent",rivalPower);scene.add(playerTower,opponentTower);}
   const y=previewMode?playerTower.userData.spec.height*.48+1.1:Math.min(playerTower.userData.spec.height,opponentTower.userData.spec.height)*.48+1.1;
   centerGroup.position.set(0,y,-.45);
   freezeStaticArenaTransforms();
  }
  function resize(){
   const rect=root.getBoundingClientRect();width=Math.max(260,Math.round(rect.width||320));height=Math.max(210,Math.round(rect.height||260));
   renderer.setSize(width,height,false);camera.aspect=width/height;
   const maxHeight=Math.max(playerTower?.userData.spec.height||6,opponentTower?.userData.spec.height||6);
   const targetY=.34+maxHeight*.49+(previewMode?.36:0),verticalFov=THREE.MathUtils.degToRad(camera.fov),horizontalFov=2*Math.atan(Math.tan(verticalFov/2)*camera.aspect);
   const halfHeight=maxHeight*.57+2.54,halfWidth=previewMode?4.7:7.15,distance=Math.max(halfHeight/Math.tan(verticalFov/2),halfWidth/Math.tan(horizontalFov/2))*1.12;
   // Keep the full roof silhouette clear of the owner caption and the stats tray.
   camera.position.set(distance*(previewMode?.29:.38),targetY+distance*(previewMode?.254:.319),distance*.96);
   if(previewMode){
    const inset=Math.min(.36,100/height);
    camera.position.sub(new THREE.Vector3(0,targetY,0)).multiplyScalar(1+inset*.65);
    camera.position.y+=targetY;
   }else if(camera.aspect<.58){
    camera.position.x*=.8;
    camera.position.z*=1.08;
   }
   overviewPosition.copy(camera.position);overviewLook.set(0,targetY,0);cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);camera.updateProjectionMatrix();
  }
  function paintHealth(){
   ["player","opponent"].forEach(side=>{
    const nodes=hpNodes[side],value=Math.round(health[side]);
    if(nodes.bar)nodes.bar.style.width=value+"%";
    if(nodes.value)nodes.value.textContent=value+"%";
    if(nodes.side)nodes.side.classList.toggle("critical",value<=28);
   });
  }
  function showCombatCallout(targetSide,amount,critical=false,sabotage=false,blocked=false){
   if(!calloutLayer||destroyed)return;
   const node=root.ownerDocument.createElement("div");
   node.className="tb-hit-callout "+(targetSide==="player"?"against-player":"against-opponent")+(critical?" critical":"")+(blocked?" blocked":"");
   node.textContent=blocked?"Блок":(critical?"✦ ":"")+"−"+Math.max(0,Math.round(amount))+"%";
   calloutLayer.appendChild(node);trackFloatingLabel(node,targetSide,.66);
  }
  function showAbilityCallout(side,ability){
   if(!calloutLayer||!ability)return;
   const names={overdrive:"Перегрузка",volley:"Залп",fortify:"Барьер",shield:"Щит",emp:"ЭМИ"};
   const node=root.ownerDocument.createElement("div");
   node.className="tb-hit-callout ability "+(side==="player"?"against-player":"against-opponent");
   node.textContent=names[ability]||"СПОСОБНОСТЬ АКТИВИРОВАНА";
   calloutLayer.appendChild(node);trackFloatingLabel(node,side,.78);
  }
  // One travelling wave per emitter. Keep its arcs in a single dynamic buffer.
  const pulses=[];
  function emitEMP(actor,target,time){
   const ring=borrow("emp",()=>new THREE.Mesh(new THREE.TorusGeometry(1,.029,6,80),new THREE.MeshBasicMaterial({
    color:0x9feaff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
   })));
   ring.position.set(actor.position.x,actor.userData.spec.height*.5+.5,0);
   ring.rotation.x=Math.PI/2;
   const bolts=borrow("bolts",()=>new THREE.Line(new THREE.BufferGeometry().setAttribute("position",
    new THREE.BufferAttribute(new Float32Array(33*3),3).setUsage(THREE.DynamicDrawUsage)),
    new THREE.LineBasicMaterial({color:0xe6e1ff,transparent:true,blending:THREE.AdditiveBlending})));
   const points=bolts.geometry.attributes.position;
   bolts.frustumCulled=false;scene.add(ring,bolts);
   pulses.push({actor,target,time,ring,bolts,points});
  }
  function updatePulses(time){
   for(let i=pulses.length-1;i>=0;i--){
    const pulse=pulses[i],{actor,target,ring,bolts,points}=pulse;
    const age=(time-pulse.time)/1150;
    if(age>=1){
     recycle(ring);recycle(bolts);pulses.splice(i,1);continue;
    }
    ring.scale.setScalar(.6+age*14);ring.material.opacity=1-age;
    bolts.material.opacity=(1-age)*(.8+.2*Math.sin(time*.04));
    for(let k=0;k<33;k++){
     const u=k/32*Math.min(1,age*2.6),jitter=Math.sin(k*48.3+Math.floor(time/45)*31.)*Math.sin(u*Math.PI);
     points.setXYZ(k,THREE.MathUtils.lerp(actor.position.x,target.position.x,u),
      .5+THREE.MathUtils.lerp(actor.userData.spec.height,target.userData.spec.height,u)*.55+jitter*.58,2.6+jitter*.25);
    }
    points.needsUpdate=true;
    if(age>.38&&!pulse.hit){
     pulse.hit=true;createImpactBurst(new THREE.Vector3(target.position.x,.5+target.userData.spec.height*.55,2.6),0x98caff,true);
    }
   }
  }
  let accentAt=-2000,accentSide=1;
  function activateAbilityVisual(side,ability,time){
   if(!ability)return;
   const actor=side==="player"?playerTower:opponentTower,target=side==="player"?opponentTower:playerTower;
   if(!actor)return;
   accentAt=time;accentSide=side==="player"?-1:1;showAbilityCallout(side,ability);
   const point=new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.72,1.23);
   const ringAt=(position,color,radius,duration=920)=>{
    const ring=borrow("skill:"+radius,()=>new THREE.Mesh(new THREE.TorusGeometry(radius,.035,7,40),
     new THREE.MeshBasicMaterial({transparent:true,opacity:.95,blending:THREE.AdditiveBlending})));
    ring.material.color.setHex(color);
    ring.position.copy(position);ring.rotation.x=Math.PI/2;scene.add(ring);pushImpact({mesh:ring,start:time,duration,baseScale:1});
   };
   if(ability==="overdrive"||ability==="volley"){
    actor.userData.chargeUntil=time+VOLLEY_VISUAL_MS;createImpactBurst(point,palette[side].bright,true);
    ringAt(new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.7,1.23),palette[side].bright,.72,1100);
    if(target)for(let i=0;i<6;i++)addProjectile(actor,target,palette[side].bright,true,time+i*92,0,true,false,"assault",true,(i-2.5)*.09);
   }else if(ability==="fortify"||ability==="shield"){
    actor.userData.shieldUntil=time+3000;actor.userData.shieldStrength=1.62;
    createImpactBurst(new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.52,1.23),palette[side].bright,true);
    ringAt(new THREE.Vector3(actor.position.x,.34+actor.userData.spec.height*.42,1.23),palette[side].bright,1.12,1050);
   }else if(ability==="emp"&&target){
    target.userData.damageUntil=time+1450;target.userData.empUntil=time+2600;target.userData.chargeUntil=0;target.userData.shieldUntil=0;
    emitEMP(actor,target,time);
   }
  }
  function updateDamageState(tower,hp){
   if(!tower)return;const data=tower.userData,tier=hp<=20?2:hp<50?1:0;
   if(tier===data.damageTier)return;
   data.facade.damage.value=tier===2?.84:tier===1?.47:0;
   if(tier>data.damageTier){
    const point=new THREE.Vector3(tower.position.x,.34+data.spec.height*(tier===2?.62:.48),2.4);
    createImpactBurst(point,tier===2?0xffb36e:palette[data.side].bright,tier===2);
    const smoke=[];
    for(let i=0;i<(tier===2?4:2);i++)smoke.push({
     position:point.clone().add(new THREE.Vector3((Math.random()-.5)*.9,0,0)),
     velocity:new THREE.Vector3((Math.random()-.5)*.3,.55+Math.random()*.45,0),
     gravity:-.12,spin:0,scale:.12+Math.random()*.1,color:0x526674
    });
    createParticleBatch(smoke,shared.sphereGeometry,"smoke",1700,true);
   }
   data.damageTier=tier;
  }
  function resetHealth(){
   health.player=100;health.opponent=100;finishSequence=null;
   [playerTower,opponentTower].forEach(tower=>{
    if(!tower)return;const data=tower.userData;
    data.damageMarks.count=0;data.fade=0;data.collapse=null;data.damageUntil=0;data.shieldUntil=0;data.shieldStrength=1;data.empUntil=0;data.chargeUntil=0;data.impactCount=0;data.damageTier=0;data.facade.damage.value=0;data.shield.material.uniforms.uOpacity.value=0;data.shieldWire.material.opacity=0;
    tower.rotation.set(0,0,0);tower.position.set(data.baseX,0,0);tower.scale.set(1,1,1);tower.updateMatrix();
    data.collapsePivot.rotation.set(0,0,0);data.collapsePivot.position.set(0,.34,0);data.collapsePivot.updateMatrix();
    data.structure.rotation.set(0,0,0);data.structure.position.set(0,-.34,0);data.structure.updateMatrix();
   });
   paintHealth();
  }
  function setCameraFocus(side,intensity=1){
   const tower=side==="player"?playerTower:opponentTower,x=tower?tower.position.x:0,h=tower?.userData.spec.height||6;
   cameraTargetPosition.set(x*.28,Math.max(5.5,h*.69),overviewPosition.z-(intensity*1.25));cameraTargetLook.set(x*.2,h*.49,.1);
  }
  const scorchTransform=new THREE.Object3D();
  function addDamageMark(tower){
   if(!tower)return;
   const {damageMarks,spec}=tower.userData;
   if(damageMarks.count>=8)return;
   scorchTransform.position.set((Math.random()-.5)*3.2,.92+Math.random()*(spec.height-1.1),2.32);
   scorchTransform.rotation.z=Math.random()*Math.PI;
   scorchTransform.scale.set(1.05,1.3,1);scorchTransform.updateMatrix();
   damageMarks.setMatrixAt(damageMarks.count++,scorchTransform.matrix);
   damageMarks.instanceMatrix.needsUpdate=true;
  }
  function shieldSurfacePoint(tower,position){
   const shield=tower.userData.shield;tower.updateMatrixWorld(true);
   const local=shield.worldToLocal(position.clone());
   if(local.lengthSq()<1e-8)local.set(0,0,1);
   local.normalize();
   return shield.localToWorld(local);
  }
  function createShieldContact(tower,position,color){
   if(!tower||!position)return null;
   const point=shieldSurfacePoint(tower,position);
   const uniforms=tower.userData.shield.material.uniforms;
   uniforms.uImpact.value.copy(point);
   tower.userData.shield.worldToLocal(uniforms.uImpact.value);
   uniforms.uHitAt.value=performance.now()*.001;
   const hex=borrow("shieldPatch",()=>new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.018,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.88,depthWrite:false,blending:THREE.AdditiveBlending})));
   hex.material.color.setHex(color);
   hex.rotation.x=Math.PI/2;hex.position.copy(point);scene.add(hex);pushImpact({mesh:hex,start:performance.now(),duration:520,baseScale:1});
   const ring=borrow("shieldRing",()=>new THREE.Mesh(new THREE.TorusGeometry(.24,.018,6,6),new THREE.MeshBasicMaterial({color:0xffe1ad,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending})));
   ring.position.copy(point);scene.add(ring);pushImpact({mesh:ring,start:performance.now(),duration:620,baseScale:1});
   return point;
  }
  function createParticleBatch(particles,geometry,variant,duration,smoke=false){
   if(!particles.length)return;
   const mesh=borrow("particles:"+variant,()=>{
    const mat=variant==="shards"?new THREE.MeshStandardMaterial({metalness:.45,roughness:.48,transparent:true}):
     new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:smoke?THREE.NormalBlending:THREE.AdditiveBlending});
    return new THREE.InstancedMesh(geometry,mat,40);
   });
   mesh.count=particles.length;mesh.material.opacity=smoke?.24:.98;
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;
   const dummy=debrisDummy;
   particles.forEach((particle,index)=>{
    dummy.position.copy(particle.position);dummy.rotation.set(0,0,0);
    dummy.scale.setScalar(particle.scale||.09);dummy.updateMatrix();
    mesh.setMatrixAt(index,dummy.matrix);
    if(particle.color!=null)mesh.setColorAt(index,new THREE.Color(particle.color));
   });
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   scene.add(mesh);
   pushDebris({mesh,start:performance.now(),duration,particles,instanced:true,smoke});
  }
  const shieldFrameScratch={
   player:{inverse:new THREE.Matrix4(),start:new THREE.Vector3(),end:new THREE.Vector3(),hit:new THREE.Vector3()},
   opponent:{inverse:new THREE.Matrix4(),start:new THREE.Vector3(),end:new THREE.Vector3(),hit:new THREE.Vector3()}
  };
  function prepareArenaWorldMatrices(){
   // Static scene nodes have frozen local matrices; this updates only animated transforms.
   scene.updateMatrixWorld();
   if(playerTower)shieldFrameScratch.player.inverse.copy(playerTower.userData.shield.matrixWorld).invert();
   if(opponentTower)shieldFrameScratch.opponent.inverse.copy(opponentTower.userData.shield.matrixWorld).invert();
  }
  function shieldIntersection(tower,start,end,time){
   if(!tower||!start||!end)return null;
   const data=tower.userData,shield=data.shield;
   if(!shield||data.shieldUntil<=time||data.empUntil>time||data.collapse)return null;
   const scratch=shieldFrameScratch[data.side];if(!scratch)return null;
   const localStart=scratch.start.copy(start).applyMatrix4(scratch.inverse);
   const localEnd=scratch.end.copy(end).applyMatrix4(scratch.inverse);
   const hitT=intersectUnitSphereSegment(localStart,localEnd);
   if(hitT===null)return null;
   return scratch.hit.copy(start).lerp(end,hitT);
  }
  function createImpactBurst(position,color,heavy=true){
   const ring=borrow("impact",()=>new THREE.Mesh(new THREE.TorusGeometry(.24,.045,8,36),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending})));
   ring.material.color.setHex(color);
   ring.position.copy(position);ring.quaternion.copy(camera.quaternion);scene.add(ring);
   pushImpact({mesh:ring,start:performance.now(),duration:850,baseScale:1});
   // Pooled camera-facing light bloom, no full-screen post-processing pass.
   if(!reduced){
    const glow=borrow("impact-light",()=>new THREE.Mesh(new THREE.PlaneGeometry(1,1),
     new THREE.MeshBasicMaterial({map:flareMap,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false})));
    glow.material.color.setHex(color);glow.position.copy(position);glow.quaternion.copy(camera.quaternion);
    scene.add(glow);pushImpact({mesh:glow,start:performance.now(),duration:heavy?510:340,baseScale:1});
   }
   const count=reduced?4:heavy?28:9,sparks=[];
   for(let i=0;i<count;i++){
    const sparkColor=i%3===0?0xfff0c3:i%3===1?0xffbc66:color;
    const angle=Math.random()*Math.PI*2,speed=.8+Math.random()*(heavy?3.8:2.5);
    sparks.push({
     position:position.clone(),
     velocity:new THREE.Vector3(Math.cos(angle)*speed,1.0+Math.random()*(heavy?4.5:2.8),Math.sin(angle)*speed*.55),
     gravity:heavy?5.8:4.2,spin:(Math.random()-.5)*8,scale:i%3===0?.09:.055,color:sparkColor
    });
   }
   createParticleBatch(sparks,shared.boxGeometry,"sparks",1350,false);
   const smokeCount=heavy?7:4,smoke=[];
   for(let i=0;i<smokeCount;i++)smoke.push({
    position:position.clone().add(new THREE.Vector3((Math.random()-.5)*.55,0,0)),
    velocity:new THREE.Vector3((Math.random()-.5)*.6,.65+Math.random()*.7,(Math.random()-.5)*.3),
    gravity:-.12,spin:0,scale:.15+Math.random()*.14,color:0x647783
   });
   createParticleBatch(smoke,shared.sphereGeometry,"smoke",1900,true);
   cameraShakeUntil=performance.now()+(heavy?640:480);cameraShakeStrength=heavy?.135:.052;
   impactLight.color.setHex(color);impactLight.position.copy(position);impactLightPeak=heavy?72:46;impactLightUntil=performance.now()+360;triggerArenaFlash(color,heavy ? .12 : .035);
  }
  function beginCollapse(tower){
   if(!tower||tower.userData.collapse)return;
   const data=tower.userData,now=performance.now(),direction=data.side==="player"?-1:1;
   data.collapse={startedAt:now,direction};
   createImpactBurst(new THREE.Vector3(tower.position.x,.52,1.23),palette[data.side].main,true);
   triggerArenaFlash(palette[data.side].bright,.42);cameraShakeUntil=now+920;cameraShakeStrength=Math.max(cameraShakeStrength,.4);impactLight.color.setHex(palette[data.side].bright);impactLight.position.set(tower.position.x,.9,1.23);impactLightPeak=112;impactLightUntil=now+620;
   const shards=[];
   for(let i=0;i<34;i++){
    const width=.12+Math.random()*.2,height=.1+Math.random()*.2,depth=.1+Math.random()*.12;
    shards.push({
     position:new THREE.Vector3(tower.position.x+(Math.random()-.5)*1.1,.55+Math.random()*data.spec.height,1.25+(Math.random()-.5)*.35),
     velocity:new THREE.Vector3(direction*(1.2+Math.random()*2.8),.9+Math.random()*2.5,(Math.random()-.5)*1.25),
     gravity:7.2,spin:(Math.random()-.5)*10,scale:Math.max(width,height,depth),
     color:i%3===0?palette[data.side].bright:palette[data.side].deep
    });
   }
   createParticleBatch(shards,shared.boxGeometry,"shards",2350,false);
   const smoke=[];
   for(let i=0;i<8;i++)smoke.push({
    position:new THREE.Vector3(tower.position.x+(Math.random()-.5)*1.2,.22+Math.random()*.2,1.2+(Math.random()-.5)*.5),
    velocity:new THREE.Vector3((Math.random()-.5)*.7,.45+Math.random()*.55,(Math.random()-.5)*.3),
    gravity:-.12,spin:0,scale:.22+Math.random()*.2,color:0x758895
   });
   createParticleBatch(smoke,shared.sphereGeometry,"smoke",2300,true);
  }
  function applyDamage(targetSide,amount,critical=false,sabotage=false){
   const target=targetSide==="player"?playerTower:opponentTower;
   const before=health[targetSide],next=clamp(before-Math.max(0,amount),0,100);
   health[targetSide]=next;paintHealth();
   if(next<before)showCombatCallout(targetSide,before-next,critical,sabotage,false);
   if(target)updateDamageState(target,next);
   if(target&&next<before)setCameraFocus(targetSide,.38);
   if(target){
    const data=target.userData;data.damageUntil=performance.now()+1050;data.impactCount++;
    addDamageMark(target);
    const impact=new THREE.Vector3(target.position.x,.34+data.spec.height*(.46+Math.random()*.24),1.23);
    const shieldContact=data.shieldUntil>performance.now()?createShieldContact(target,impact,palette[targetSide].bright):null;
    createImpactBurst(shieldContact||impact,critical?0xffe0a0:palette[targetSide].bright,critical||amount>=25);
    if(next<=0&&before>0)beginCollapse(target);
   }
   say(status,(critical?"КРИТИЧЕСКИЙ УДАР · ":"")+
    (sabotage?"СИСТЕМА ЗАЩИТЫ НАРУШЕНА · ":"")+
    (targetSide==="player"?"ВАША БАШНЯ ПОЛУЧИЛА УРОН":"БАШНЯ СОПЕРНИКА ПОЛУЧИЛА УРОН")+
    " · −"+Math.round(before-next)+"% HP");
  }
  function weaponOrigin(tower,index=0,target=null,worldUpdated=false){
   const point=target||new THREE.Vector3();
   if(!tower)return point.set(0,0,0);
   if(!worldUpdated)tower.updateMatrixWorld(true);
   const rigs=tower.userData.weaponRigs||[],rig=rigs[Math.abs(index)%Math.max(1,rigs.length)];
   if(rig?.muzzle)return point.setFromMatrixPosition(rig.muzzle.matrixWorld);
   return point.set(tower.position.x,.34+tower.userData.spec.height+.5,1.23);
  }
  function rocketTrajectory(item,t,a,b,target=item.scratch.point){
   const point=target.copy(a).lerp(b,t),phase=(item.weaponIndex||0)*2.35+(item.launchTime%1301)*.006+(item.spread||0)*3.1;
   const wave=Math.sin(t*Math.PI),weave=Math.sin(t*Math.PI*2+phase);
   const arc=item.tactic==="precision"?.92:item.tactic==="disruption"?2.65:3.35+item.weaponIndex*.55;
   point.y+=wave*(arc+.52*Math.abs(Math.sin(phase)))+wave*weave*.2;
   point.x+=wave*((item.spread||0)*2.25+Math.sin(phase)*.88)+wave*weave*.22;
   point.z+=wave*(Math.cos(phase)*.82+(item.spread||0)*.7)+wave*(1.55+weave*.18);
   return point;
  }
  // Reserve for both six-shot skills and simultaneous regular salvos. Each
  // component has one draw call regardless of the number of missiles in flight.
  const rocketParts=[],trailPuffs=[],missileCapacity=32;
  const rocketMatrix=new THREE.Matrix4(),rocketTint=new THREE.Color();
  function createRocketModel(){
   const dummy=new THREE.Object3D();
   function component(geometry,material,y,offsets=null,tinted=false){
    const batch=new THREE.InstancedMesh(geometry,material,missileCapacity*(offsets?.length||1));
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.frustumCulled=false;batch.count=0;scene.add(batch);
    rocketParts.push({batch,offsets:offsets||[new THREE.Matrix4().makeTranslation(0,y,0)],tinted});
   }
   const metal=material(0x758594,0x293144,{metalness:.78,roughness:.27});
   component(new THREE.CylinderGeometry(.058,.071,.48,12),metal,0);
   component(new THREE.ConeGeometry(.061,.19,10),new THREE.MeshBasicMaterial({color:0xfff4da}),.335);
   component(new THREE.CylinderGeometry(.082,.066,.12,10),metal,-.285);
   const fins=[];
   for(let i=0;i<4;i++){
    const angle=i*Math.PI/2;
    dummy.position.set(Math.cos(angle)*.095,-.205,Math.sin(angle)*.095);
    dummy.rotation.y=-angle;dummy.updateMatrix();fins.push(dummy.matrix.clone());
   }
   component(new THREE.BoxGeometry(.17,.13,.025),new THREE.MeshBasicMaterial(),0,fins,true);
   const flame=new THREE.ConeGeometry(.14,.72,10);
   flame.rotateZ(Math.PI);
   component(flame,new THREE.MeshBasicMaterial({color:0xff973e,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}),-.68);
   component(new THREE.CylinderGeometry(.04,.04,.32,6),new THREE.MeshBasicMaterial({color:0xfff3b4}),-.48);
   for(let i=0;i<5;i++){
    const puff=new THREE.InstancedMesh(shared.sphereGeometry,new THREE.MeshBasicMaterial({
     transparent:true,depthWrite:false,opacity:.8-i*.15,blending:i<2?THREE.AdditiveBlending:THREE.NormalBlending
    }),missileCapacity);
    puff.instanceMatrix.setUsage(THREE.DynamicDrawUsage);puff.frustumCulled=false;puff.count=0;
    trailPuffs.push(puff);scene.add(puff);
   }
  }
  if(!previewMode)createRocketModel();
  function drawMissile(item){
   item.mesh.updateMatrix();
   for(const {batch,offsets,tinted} of rocketParts){
    for(const offset of offsets){
     rocketMatrix.multiplyMatrices(item.mesh.matrix,offset);
     batch.setMatrixAt(batch.count,rocketMatrix);
     if(tinted)batch.setColorAt(batch.count,rocketTint.setHex(item.color));
     batch.count++;
    }
   }
  }
  function uploadBatch(batch){
   batch.visible=batch.count>0;
   if(!batch.visible)return;
   batch.instanceMatrix.needsUpdate=true;
   if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
  }
  function addProjectile(from,to,color,landed,launchTime,damage=0,critical=false,sabotage=false,tactic="assault",visualOnly=false,spread=0,weaponIndex=0){
   const mesh=borrow("missile",()=>new THREE.Object3D());
   mesh.visible=false;
   projectiles.push({
    mesh,from,to,color,landed,launchTime,
    duration:tactic==="precision"?TIMING.projectileMs*.78:tactic==="disruption"?TIMING.projectileMs*.92:TIMING.projectileMs,
    damage,critical,sabotage,tactic,visualOnly,spread,weaponIndex,
    scratch:{origin:new THREE.Vector3(),target:new THREE.Vector3(),previous:new THREE.Vector3(),point:new THREE.Vector3(),direction:new THREE.Vector3()}
   });
  }
  function createAttackArc(from,to,color,time){
   const point=new THREE.Vector3(to.position.x,.34+to.userData.spec.height*.56,1.25);
   for(let index=0;index<3;index++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.34+index*.12,.045,9,40),new THREE.MeshBasicMaterial({color:index===0?0xf4ffff:color,transparent:true,opacity:.92-index*.16,depthWrite:false,blending:THREE.AdditiveBlending}));
    ring.position.copy(point);ring.rotation.y=Math.PI/2;ring.rotation.z=index*.22;scene.add(ring);
    pushImpact({mesh:ring,start:time+index*72,duration:760,baseScale:1});
   }
   triggerArenaFlash(color,.18);
  }
  function laserTrajectory(from,to,t,weaponIndex=0,launchTime=0,origin=null,target=null,output=new THREE.Vector3()){
   const a=origin||weaponOrigin(from,weaponIndex),b=target||to.userData.shield.getWorldPosition(new THREE.Vector3()),phase=weaponIndex*2.6+(launchTime%1103)*.0065;
   const point=output.copy(a).lerp(b,t),wave=Math.sin(t*Math.PI),weave=Math.sin(t*Math.PI*2+phase);
   point.y+=wave*(.34+Math.abs(Math.sin(phase))*.46)+weave*.16;
   point.z+=wave*Math.cos(phase)*.72+weave*.13;
   point.x+=wave*(Math.sin(phase)*.78+(weaponIndex%2?-.22:.22))+weave*.16;
   return point;
  }
  function placeBeamSegment(segment,start,end,width,delta,upAxis){
   delta.copy(end).sub(start);
   const length=delta.length();
   segment.visible=length>.001;segment.position.copy(start).add(end).multiplyScalar(.5);
   segment.scale.set(width,Math.max(.001,length),width);
   segment.quaternion.setFromUnitVectors(upAxis,delta.lengthSq()>1e-10?delta.normalize():upAxis);
  }
  function addLaserBeam(from,to,color,landed,launchTime,damage,critical,sabotage,visualOnly=false,width=.15,duration=1120,weaponIndex=0){
   const mesh=new THREE.Group(),segments=[],segmentCount=8;
   const outerMaterial=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
   const coreMaterial=new THREE.MeshBasicMaterial({color:0xf5ffff,transparent:true,opacity:.99,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
   for(let index=0;index<segmentCount;index++){
    const segment=new THREE.Mesh(shared.laserBeamGeometry,outerMaterial);
    const core=new THREE.Mesh(shared.laserCoreGeometry,coreMaterial);core.scale.set(.28,1,.28);segment.add(core);mesh.add(segment);segments.push(segment);
   }
   scene.add(mesh);
   const pulses=[];
   for(let index=0;index<3;index++){
    const pulse=new THREE.Mesh(new THREE.SphereGeometry(width*(index===0?1.35:1.02),12,10),new THREE.MeshBasicMaterial({color:0xe9ffff,transparent:true,opacity:.94,depthWrite:false,blending:THREE.AdditiveBlending}));
    scene.add(pulse);pulses.push(pulse);
   }
   beams.push({
    mesh,segments,width,coreMaterial,pulses,from,to,color,landed,launchTime,duration,damage,critical,sabotage,visualOnly,weaponIndex,
    scratch:{origin:new THREE.Vector3(),target:new THREE.Vector3(),previous:new THREE.Vector3(),end:new THREE.Vector3(),curve:new THREE.Vector3(),delta:new THREE.Vector3()}
   });
   const source=weaponOrigin(from,weaponIndex);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(width*2.2,.025,7,36),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.98,blending:THREE.AdditiveBlending}));
   ring.position.copy(source);ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(from.userData.side==="player"?1:-1,0,0));scene.add(ring);
   pushImpact({mesh:ring,start:launchTime,duration:480,baseScale:1});
   from.userData.weaponRigs?.[Math.abs(weaponIndex)%Math.max(1,from.userData.weaponRigs.length)]&&(from.userData.weaponRigs[Math.abs(weaponIndex)%from.userData.weaponRigs.length].fireUntil=launchTime+360);
  }
  function dispatchAttack(from,to,color,landed,launchTime,damage,critical,sabotage,tactic){
   const style=tactic||"assault";
   if(style==="breach"){addLaserBeam(from,to,color,landed,launchTime,damage,critical,sabotage,false,.2,1260,0);return;}
   if(style==="precision"){addLaserBeam(from,to,color,landed,launchTime,damage,critical,sabotage,false,.075,920,1);return;}
   const count=style==="assault"?4:style==="disruption"?3:1;
   if(style==="assault")addLaserBeam(from,to,color,false,launchTime,0,false,false,true,.04,670,0);
   for(let i=0;i<count;i++){
    const stagger=style==="disruption"?i*116:i*132;
    const spread=(i-(count-1)/2)*(style==="assault"?.16:.21);
    addProjectile(from,to,color,landed,launchTime+stagger,i===count-1?damage:0,critical,sabotage,style,i!==count-1,spread,i%2);
   }
   if(style==="disruption")createAttackArc(from,to,color,launchTime);
  }
  function strike(round,meta={},launchTime=performance.now()){
   const isLive=meta.live===true||meta.playerLanded!==undefined||meta.opponentLanded!==undefined;
   if(isLive){
    activateAbilityVisual("player",meta.playerAbility,launchTime);
    activateAbilityVisual("opponent",meta.opponentAbility,launchTime+90);
    const playerLanded=meta.playerLanded===true,opponentLanded=meta.opponentLanded===true;
    const ownDamage=Number(meta.playerDamage)||damageAmount(meta.playerAttack,meta.opponentDefense,meta.playerCritical,meta.playerSabotage);
    const rivalDamage=Number(meta.opponentDamage)||damageAmount(meta.opponentAttack,meta.playerDefense,meta.opponentCritical,meta.opponentSabotage);
    dispatchAttack(playerTower,opponentTower,palette.player.main,playerLanded,launchTime,ownDamage,!!meta.playerCritical,!!meta.playerSabotage,meta.playerAttackTactic||"assault");
    dispatchAttack(opponentTower,playerTower,palette.opponent.main,opponentLanded,launchTime+110,rivalDamage,!!meta.opponentCritical,!!meta.opponentSabotage,meta.opponentAttackTactic||"assault");
    opponentTower.userData.shieldUntil=Math.max(opponentTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);playerTower.userData.shieldUntil=Math.max(playerTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);
    playerTower.userData.shieldStrength=Math.max(meta.playerAbility==="fortify"?1.52:1,meta.playerDefenseTactic==="bastion"?1.35:meta.playerDefenseTactic==="adaptive"?1.16:meta.playerDefenseTactic==="counter"?1.06:.92);
    opponentTower.userData.shieldStrength=Math.max(meta.opponentAbility==="fortify"?1.52:1,meta.opponentDefenseTactic==="bastion"?1.35:meta.opponentDefenseTactic==="adaptive"?1.16:meta.opponentDefenseTactic==="counter"?1.06:.92);
    if(meta.playerCounter){
     createAttackArc(playerTower,opponentTower,palette.player.bright,launchTime+230);
     dispatchAttack(playerTower,opponentTower,palette.player.bright,Number(meta.playerCounterDamage)>0,launchTime+300,Number(meta.playerCounterDamage)||0,false,false,"precision");
    }
    if(meta.opponentCounter){
     createAttackArc(opponentTower,playerTower,palette.opponent.bright,launchTime+340);
     dispatchAttack(opponentTower,playerTower,palette.opponent.bright,Number(meta.opponentCounterDamage)>0,launchTime+410,Number(meta.opponentCounterDamage)||0,false,false,"precision");
    }
   }else{
    activateAbilityVisual("player",round.playerAbility,launchTime);
    activateAbilityVisual("opponent",round.opponentAbility,launchTime+90);
    const playerLanded=round.playerLanded===true,opponentLanded=round.opponentLanded===true;
    const playerDamage=Number(round.playerDamage)||damageAmount(round.playerAttack,round.playerEffectiveDefense,!!round.playerCritical,!!round.playerSabotage);
    const opponentDamage=Number(round.opponentDamage)||damageAmount(round.opponentAttack,round.opponentEffectiveDefense,!!round.opponentCritical,!!round.opponentSabotage);
    dispatchAttack(playerTower,opponentTower,palette.player.main,playerLanded,launchTime,playerDamage,!!round.playerCritical,!!round.playerSabotage,round.playerAttackTactic);
    dispatchAttack(opponentTower,playerTower,palette.opponent.main,opponentLanded,launchTime+90,opponentDamage,!!round.opponentCritical,!!round.opponentSabotage,round.opponentAttackTactic);
    playerTower.userData.shieldUntil=Math.max(playerTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);
    opponentTower.userData.shieldUntil=Math.max(opponentTower.userData.shieldUntil,launchTime+TIMING.projectileMs+900);
    playerTower.userData.shieldStrength=Math.max(round.playerAbility==="fortify"?1.52:1,round.playerDefenseTactic==="bastion"?1.35:round.playerDefenseTactic==="adaptive"?1.16:round.playerDefenseTactic==="counter"?1.06:.92);
    opponentTower.userData.shieldStrength=Math.max(round.opponentAbility==="fortify"?1.52:1,round.opponentDefenseTactic==="bastion"?1.35:round.opponentDefenseTactic==="adaptive"?1.16:round.opponentDefenseTactic==="counter"?1.06:.92);
    if(round.playerCounter){
     createAttackArc(playerTower,opponentTower,palette.player.bright,launchTime+240);
     dispatchAttack(playerTower,opponentTower,palette.player.bright,Number(round.playerCounterDamage)>0,launchTime+310,Number(round.playerCounterDamage)||0,false,false,"precision");
    }
    if(round.opponentCounter){
     createAttackArc(opponentTower,playerTower,palette.opponent.bright,launchTime+340);
     dispatchAttack(opponentTower,playerTower,palette.opponent.bright,Number(round.opponentCounterDamage)>0,launchTime+410,Number(round.opponentCounterDamage)||0,false,false,"precision");
    }

   }
   const no=round.round||round.round_number||"";
   say(roundLabel,"РАУНД "+no+" / 3 · "+(meta.label||"АТАКА ЗАРЯЖЕНА"));
   say(status,meta.status||(isLive?"ДВОЙНОЙ ЗАЛП · ОДНОВРЕМЕННАЯ ПРОВЕРКА ПОПАДАНИЙ":"ОБОЮДНЫЙ ОГОНЬ · РАУНД "+no));
  }
  function clearProjectile(item){
   recycle(item.mesh);

  }
  function clearBeam(item){
   if(!item)return;recycle(item.mesh);
   (item.pulses||[]).forEach(node=>{scene.remove(node);releaseTree(node);});
  }
  let lastEffectsTime=0;
  const rocketUpAxis=new THREE.Vector3(0,1,0),beamUpAxis=new THREE.Vector3(0,1,0);
  const debrisDummy=new THREE.Object3D();
  function updateEffects(time){
   const dt=lastEffectsTime?clamp((time-lastEffectsTime)/1000,0,.05):1/60;lastEffectsTime=time;

   updatePulses(time);
   // Compact active effect arrays in place. No per-frame filter()/keep[] allocations.
   let write=0;
   for(const part of rocketParts)part.batch.count=0;
   for(const puff of trailPuffs)puff.count=0;
   for(let read=0;read<projectiles.length;read++){
    const item=projectiles[read],scratch=item.scratch;
    if(time<item.launchTime){projectiles[write++]=item;continue;}
    if(!item.mesh.visible){
     item.mesh.visible=true;
     const rig=item.from.userData.weaponRigs[item.weaponIndex%2];
     if(rig)rig.fireUntil=time+210;
    }
    const t=clamp((time-item.launchTime)/item.duration,0,1);
    const a=weaponOrigin(item.from,item.weaponIndex,scratch.origin,true);
    const b=scratch.target.setFromMatrixPosition(item.to.userData.shield.matrixWorld);
    b.x+=item.spread*4;b.z=2.52;b.y+=item.weaponIndex*.46;
    const previousT=item.previousT||0;item.previousT=t;
    const previousPoint=rocketTrajectory(item,previousT,a,b,scratch.previous);
    const point=rocketTrajectory(item,t,a,b,scratch.point);
    const shieldHit=shieldIntersection(item.to,previousPoint,point,time);
    const flightDirection=scratch.direction.copy(point).sub(previousPoint).normalize();
    item.mesh.position.copy(point);item.mesh.quaternion.setFromUnitVectors(rocketUpAxis,flightDirection);
    item.mesh.scale.setScalar(1.72+Math.sin(time*.045)*.045);
    if(write<missileCapacity&&!shieldHit&&t<1){
     drawMissile(item);
     for(let index=0;index<(lowDetail?3:trailPuffs.length);index++){
      const puff=trailPuffs[index],past=t-.04-index*.035;
      if(past<0)break;
      rocketTrajectory(item,past,a,b,debrisDummy.position);
      debrisDummy.scale.setScalar(.115+index*.034);
      debrisDummy.updateMatrix();
      puff.setMatrixAt(puff.count,debrisDummy.matrix);
      puff.setColorAt(puff.count++,rocketTint.setHex(index===0?0xffdc7d:index===1?item.color:0x9ab8c5));
     }
    }
    if((shieldHit||t>=1)&&item.visualOnly&&item.damage>0){
     showCombatCallout(item.to.userData.side,item.damage,item.critical);
     item.to.userData.damageUntil=time+420;
    }
    let alive=true;
    if(shieldHit){
     createShieldContact(item.to,shieldHit,item.color);createImpactBurst(shieldHit,0x88ddff,false);
     if(!item.visualOnly)showCombatCallout(item.to.userData.side,0,false,false,true);
     clearProjectile(item);alive=false;
    }else if(t>=1){
     if(item.landed&&!item.visualOnly)applyDamage(item.to.userData.side,item.damage,item.critical,item.sabotage);
     else if(!item.landed&&!item.visualOnly){
      item.to.userData.shieldUntil=time+1450;showCombatCallout(item.to.userData.side,0,false,false,true);
      const shieldPoint=createShieldContact(item.to,b,item.color);createImpactBurst(shieldPoint||b,0x9fefff,false);
     }else if(item.visualOnly){
      if(item.landed)createImpactBurst(b,item.color,item.damage>0);
      else{item.to.userData.shieldUntil=time+950;createShieldContact(item.to,b,item.color);createImpactBurst(b,0x9fefff,false);}
     }
     clearProjectile(item);alive=false;
    }
    if(alive)projectiles[write++]=item;
   }
   projectiles.length=write;
   for(const part of rocketParts)uploadBatch(part.batch);
   for(const puff of trailPuffs)uploadBatch(puff);

   write=0;
   for(let read=0;read<beams.length;read++){
    const item=beams[read],scratch=item.scratch;
    const t=clamp((time-item.launchTime)/item.duration,0,1);
    const a=weaponOrigin(item.from,item.weaponIndex||0,scratch.origin,true);
    const b=scratch.target.setFromMatrixPosition(item.to.userData.shield.matrixWorld);
    const count=item.segments.length;
    const previous=scratch.previous.copy(a);
    let shieldHit=false,shieldHitPoint=null,visibleFraction=t;
    for(let index=0;index<count;index++){
     const pathT=t*(index+1)/count;
     const end=laserTrajectory(item.from,item.to,pathT,item.weaponIndex||0,item.launchTime,a,b,scratch.end);
     const contact=shieldIntersection(item.to,previous,end,time);
     if(contact){end.copy(contact);shieldHit=true;shieldHitPoint=contact;visibleFraction=pathT;}
     placeBeamSegment(item.segments[index],previous,end,item.width,scratch.delta,beamUpAxis);
     previous.copy(end);
     if(shieldHit){
      for(let rest=index+1;rest<count;rest++)item.segments[rest].visible=false;
      break;
     }
    }
    const pulse=.82+.18*Math.sin(time*.035),segments=item.segments;
    for(let index=0;index<segments.length;index++)segments[index].material.opacity=(item.visualOnly?.22:.42)*(1-t*.48)*pulse;
    item.coreMaterial.opacity=.98*(1-t*.48);
    for(let index=0;index<item.pulses.length;index++){
     const node=item.pulses[index],progress=Math.min(visibleFraction,clamp(t*(1.15+index*.1)+index*.14,0,1));
     node.position.copy(laserTrajectory(item.from,item.to,progress,item.weaponIndex||0,item.launchTime,a,b,scratch.curve));
     node.scale.setScalar((.88+Math.sin(time*.04+index)*.24)*(item.visualOnly?.72:1.12));
     node.material.opacity=(1-t*.58)*.92;
    }
    let alive=true;
    if(shieldHit||t>=1){
     clearBeam(item);alive=false;
     if(shieldHit){
      createShieldContact(item.to,shieldHitPoint,item.color);createImpactBurst(shieldHitPoint,item.color,true);
      if(!item.visualOnly)showCombatCallout(item.to.userData.side,0,false,false,true);
     }else if(item.landed&&!item.visualOnly)applyDamage(item.to.userData.side,item.damage,item.critical,item.sabotage);
     else if(!item.landed&&!item.visualOnly){
      item.to.userData.shieldUntil=time+1450;showCombatCallout(item.to.userData.side,0,false,false,true);
      const endpoint=laserTrajectory(item.from,item.to,1,item.weaponIndex||0,item.launchTime,a,b,scratch.curve);
      createImpactBurst(endpoint,0x9fefff,true);
     }else if(item.visualOnly&&item.landed){
      const endpoint=laserTrajectory(item.from,item.to,1,item.weaponIndex||0,item.launchTime,a,b,scratch.curve);
      createImpactBurst(endpoint,item.color,false);
     }
    }
    if(alive)beams[write++]=item;
   }
   beams.length=write;

   write=0;
   for(let read=0;read<impacts.length;read++){
    const item=impacts[read],t=(time-item.start)/item.duration;
    if(t>=1){recycle(item.mesh);continue;}
    item.mesh.scale.set(.55+t*4,.55+t*4,.55+t*4);
    item.mesh.material.opacity=(1-t)*.95;
    impacts[write++]=item;
   }
   impacts.length=write;

   impactLight.intensity=impactLightUntil>time?impactLightPeak*clamp((impactLightUntil-time)/360,0,1):0;

   write=0;
   for(let read=0;read<debris.length;read++){
    const item=debris[read],t=(time-item.start)/item.duration;
    if(t>=1){
     if(item.light)scene.remove(item.light);
     else{recycle(item.mesh);}
     continue;
    }
    if(item.light){item.light.intensity=(1-t)*80;debris[write++]=item;continue;}
    const seconds=Math.max(0,(time-item.start)/1000);
    if(item.instanced){
     const particles=item.particles;
     for(let index=0;index<particles.length;index++){
      const particle=particles[index];
      particle.position.x+=particle.velocity.x*dt;
      particle.position.y+=particle.velocity.y*dt;
      particle.position.z+=particle.velocity.z*dt;
      particle.velocity.y-=particle.gravity*dt;
      if(!item.smoke&&particle.position.y<.08){
       particle.position.y=.08;particle.velocity.y=Math.abs(particle.velocity.y)*.24;
       particle.velocity.x*=.76;particle.velocity.z*=.76;particle.spin*=.72;
      }
      debrisDummy.position.copy(particle.position);
      debrisDummy.rotation.set(particle.spin*seconds*.5,particle.spin*seconds*.25,particle.spin*seconds);
      const scale=particle.scale*(item.smoke?1+t*1.15:Math.max(.22,1-t*.62));
      debrisDummy.scale.setScalar(scale);debrisDummy.updateMatrix();
      item.mesh.setMatrixAt(index,debrisDummy.matrix);
     }
     item.mesh.instanceMatrix.needsUpdate=true;
     item.mesh.material.opacity=(item.smoke?.24:.98)*(1-t);
     debris[write++]=item;continue;
    }
    item.mesh.position.x+=item.velocity.x*dt;
    item.mesh.position.y+=item.velocity.y*dt;
    item.mesh.position.z+=item.velocity.z*dt;
    item.velocity.y-=item.gravity*dt;
    if(!item.smoke&&item.mesh.position.y<.08){
     item.mesh.position.y=.08;item.velocity.y=Math.abs(item.velocity.y)*.24;
     item.velocity.x*=.76;item.velocity.z*=.76;item.spin*=.72;
    }
    item.mesh.rotation.x+=item.spin*dt;item.mesh.rotation.z+=item.spin*.7*dt;
    if(item.smoke){item.mesh.scale.multiplyScalar(Math.pow(1.012,dt*60));item.mesh.material.opacity=.24*(1-t);}
    else item.mesh.material.opacity=1-t;
    debris[write++]=item;
   }
   debris.length=write;
  }
  function updateCharge(side,time){
   const tower=side==="player"?playerTower:opponentTower;
   if(!tower)return;
   tower.userData.chargeUntil=time+180;
  }
  const VOLLEY_VISUAL_MS=2100;
  let lastDisplayedCombatSecond=-1;
  function setContinuousTimer(time){
   if(!continuousBattle||continuousBattle.finishAt)return;
   const label=root.ownerDocument.getElementById(continuousBattle.mode==="live"?"tbLiveCombatTimer":"tbPracticeCombatTimer");
   if(!label)return;
   const start=Number(continuousBattle.startedAt)||time;
   const elapsed=Math.max(0,Math.floor((Date.now()-start)/1000));
   if(elapsed===lastDisplayedCombatSecond)return;
   lastDisplayedCombatSecond=elapsed;
   label.textContent=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");
  }
  function visualSalvo(from,to,color,damage,critical=false,launchTime=performance.now()){
   if(!from||!to||damage<=0)return;
   for(let i=0;i<(from.userData.empUntil>launchTime?1:3);i++)addProjectile(from,to,color,true,launchTime+i*118,i===0?damage:0,critical,false,"assault",true,(i-1)*.18,i%2);
  }
  function syncContinuous(next,initialSync=false){
   const current=continuousBattle;if(!current||!next)return false;
   current.state=next;
   const hp=next.hp||{player:next.player_hp,opponent:next.opponent_hp};
   const playerHp=clamp(Number(hp.player??next.player_hp??100),0,100);
   const opponentHp=clamp(Number(hp.opponent??next.opponent_hp??100),0,100);
   const previous={player:health.player,opponent:health.opponent};
   health.player=playerHp;health.opponent=opponentHp;paintHealth();
   const effects=next.effects||{},epochNow=Date.now(),visualNow=performance.now();
   [["player",playerTower,playerHp],["opponent",opponentTower,opponentHp]].forEach(([side,tower,value])=>{
    if(!tower)return;
    const effect=effects[side]||effects[side==="player"?"player_one":"player_two"]||null;
    if(effect){
     const shieldUntil=Number(effect.shieldUntil??effect.shield_until)||0,empUntil=Number(effect.empUntil??effect.emp_until)||0;
     tower.userData.shieldUntil=shieldUntil>epochNow?visualNow+(shieldUntil-epochNow):0;
     tower.userData.empUntil=empUntil>epochNow?visualNow+(empUntil-epochNow):0;
     tower.userData.shieldStrength=shieldUntil>epochNow?1.62:1;
    }
    if(value<previous[side]){
     updateDamageState(tower,value);tower.userData.damageUntil=performance.now()+1050;addDamageMark(tower);
     const point=new THREE.Vector3(tower.position.x,.34+tower.userData.spec.height*.56,1.23);
     if(!next.lastExchange||value<=0||next.status==="completed"){
      point.z=2.55;createImpactBurst(point,value<previous[side]-17?0xffdda0:palette[side].bright,value<previous[side]-17);
      showCombatCallout(side,previous[side]-value,false,false,false);
     }
    }
    if(value<=0&&previous[side]>0)beginCollapse(tower);
   });
   const exchange=next.lastExchange||next.last_exchange;
   const exchangeIndex=Number(next.exchangeIndex??next.exchange_index??exchange?.index)||0;
   if(exchange&&exchangeIndex>current.lastExchangeIndex){
    const playerDamage=Number(exchange.playerDamageToOpponent??exchange.player_one_damage_to_two)||0;
    const opponentDamage=Number(exchange.opponentDamageToPlayer??exchange.player_two_damage_to_one)||0;
    const at=performance.now();
    if(next.status!=="completed")visualSalvo(playerTower,opponentTower,palette.player.main,playerDamage,!!(exchange.playerCritical??exchange.player_one_critical),at);
    if(next.status!=="completed")visualSalvo(opponentTower,playerTower,palette.opponent.main,opponentDamage,!!(exchange.opponentCritical??exchange.player_two_critical),at+100);
    current.lastExchangeIndex=exchangeIndex;
    current.onState?.(next);
   }else if(!initialSync)current.onState?.(next);
   const ability=next.lastAbility||next.last_ability;
   const abilitySeq=Number(ability?.seq)||0;
   if(ability&&abilitySeq>current.lastAbilitySeq){
    const owner=ability.side||ability.owner||"player",skill=ability.ability;
    activateAbilityVisual(owner,skill,performance.now());
    current.lastAbilitySeq=abilitySeq;
    current.onState?.(next);
   }
   const started=Number(next.startedAt??next.started_at)||current.startedAt;
   if(started&&started!==current.startedAt)current.startedAt=started;
   setContinuousTimer(performance.now());
   if((next.status||"active")==="completed"&&!current.finishAt){
    current.finishAt=performance.now()+TIMING.collapseMs+420;
    const winner=next.winnerSide||next.winner_side||null;
    current.winnerSide=winner;
    if(winner==="player")say(status,"ПОБЕДА · БАШНЯ СОПЕРНИКА РАЗРУШЕНА");
    else if(winner==="opponent")say(status,"ПОРАЖЕНИЕ · ВАША БАШНЯ РАЗРУШЕНА");
    else say(status,"МАТЧ ЗАВЕРШЁН · РЕЗУЛЬТАТ ЗАФИКСИРОВАН");
   }
   return true;
  }
  function playContinuous(meta={}){
   if(previewMode||destroyed||!meta.state)return false;
   roundQueue=[];liveSequence=null;battle=null;finishSequence=null;
   projectiles.forEach(clearProjectile);projectiles=[];
   beams.forEach(clearBeam);beams=[];
   resetHealth();
   continuousBattle={
    intro:performance.now(),mode:meta.mode||"live",state:meta.state,startedAt:Number(meta.state.startedAt??meta.state.started_at)||Date.now(),
    lastExchangeIndex:0,lastAbilitySeq:0,finishAt:0,winnerSide:null,onState:meta.onState||null,onComplete:meta.onComplete||null,
    practiceEngine:root.ownerDocument.defaultView.OfficeTowerBattleRealtime||null,lastAiActionAt:0,onFrame:meta.onFrame||null,lastUiAt:0
   };
   lastDisplayedCombatSecond=-1;
   finishedResult=null;
   syncContinuous(meta.state,true);
   say(roundLabel,"БОЙ В РЕАЛЬНОМ ВРЕМЕНИ");
   say(status,"ОБМЕН ЗАЛПАМИ · БОЕВЫЕ СИСТЕМЫ АКТИВНЫ");
   if(!active)setActive(true);
   return true;
  }
  function useAbility(side,ability){
   const current=continuousBattle;
   if(!current||current.mode!=="practice"||!current.practiceEngine)return {ok:false,reason:"not-local"};
   const response=current.practiceEngine.useAbility(current.state,side,ability,Date.now());
   if(response.ok)syncContinuous(current.state);
   return response;
  }
  function animateContinuous(time){
   const current=continuousBattle;if(!current)return;
   if(current.mode==="practice"&&current.state.status==="active"&&current.practiceEngine){
    const engine=current.practiceEngine,now=Date.now(),state=current.state;
    const ai=state.cooldowns?.opponent||{};
    if(now- current.lastAiActionAt>550){
     const effect=state.effects?.player||{};
     let skill=null;
     if(state.hp.player<73&&now>=Number(ai.shield||0))skill="shield";
     else if(effect.volleyUntil>now&&now>=Number(ai.emp||0))skill="emp";
     else if(state.exchangeIndex>1&&now>=Number(ai.volley||0)&&Math.random()<.42)skill="volley";
     if(skill){engine.useAbility(state,"opponent",skill,now);current.lastAiActionAt=now;syncContinuous(state);}
    }
    const before=state.exchangeIndex;
    engine.step(state,ownPower,rivalPower,now,Math.random);
    if(state.exchangeIndex!==before||state.status!=="active")syncContinuous(state);
   }
   setContinuousTimer(time);
   if(current.onFrame&&Date.now()-current.lastUiAt>220){current.lastUiAt=Date.now();current.onFrame(current.state);}
   if(current.finishAt&&time>=current.finishAt&&!current.finishNotified){
    current.finishNotified=true;
    const winner=current.winnerSide||current.state.winnerSide||current.state.winner_side||null;
    if(typeof current.onComplete==="function")current.onComplete({winnerSide:winner,state:current.state});
   }
  }
  function animatePractice(time){
   const roundDuration=TIMING.practiceRoundMs,elapsed=Math.max(0,time-battle.started);
   const completedCount=Math.min(3,Math.floor(elapsed/roundDuration));
   while(battle.completedRounds<completedCount){
    const completedRound=battle.result.rounds[battle.completedRounds];
    battle.completedRounds++;
    if(completedRound&&typeof battle.onRoundComplete==="function")battle.onRoundComplete(completedRound);
   }
   if(elapsed>=roundDuration*3+TIMING.practiceFinishHoldMs){
    if(!battle.finalHit){
     battle.finalHit=true;battle.finalHitAt=time;
     const loser=battle.result.winner==="attacker"?"opponent":"player";
     cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,.35,-1.45));cameraTargetLook.copy(overviewLook).add(new THREE.Vector3(0,.25,0));
     if(health[loser]>0)applyDamage(loser,health[loser],false,false);
     say(status,"ФИНАЛЬНЫЙ УДАР · БАШНЯ ПОТЕРЯЛА УСТОЙЧИВОСТЬ");
     return;
    }
    if(!battle.completed&&time-battle.finalHitAt>=Math.max(1850,TIMING.collapseMs+350)){
     battle.completed=true;finishedResult=battle.result;
     const won=battle.result.winner==="attacker";
     say(status,won?"ПОБЕДА · КОРПОРАЦИЯ УДЕРЖАЛА АРЕНУ":"ПОРАЖЕНИЕ · СОПЕРНИК ЗАХВАТИЛ ПРЕИМУЩЕСТВО");
     say(roundLabel,battle.result.attackerWins+" : "+battle.result.defenderWins+" · МАТЧ ЗАВЕРШЁН");
     if(typeof battle.onComplete==="function")battle.onComplete(battle.result);
    }
    return;
   }
   const index=Math.min(2,Math.floor(elapsed/roundDuration));
   const round=battle.result.rounds[index];if(!round)return;
   const roundElapsed=elapsed-index*roundDuration;
   const attacker=round.attackingSide==="player"?playerTower:opponentTower;
   const target=round.attackingSide==="player"?opponentTower:playerTower;
   if(roundElapsed<TIMING.practicePrepMs){
    if(index!==battle.lastFocusRound){
     battle.lastFocusRound=index;
     setCameraFocus(round.attackingSide,1);
     [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+TIMING.practicePrepMs;tower.userData.shieldUntil=Math.max(tower.userData.shieldUntil,time+TIMING.practicePrepMs+150);}});
     if(typeof battle.onRound==="function")battle.onRound(round);
    }
    [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+150;tower.userData.shieldUntil=Math.max(tower.userData.shieldUntil,time+150);}});
    const seconds=Math.max(1,Math.ceil((TIMING.practicePrepMs-roundElapsed)/1000));
    say(roundLabel,"РАУНД "+round.round+" / 3 · ПОДГОТОВКА "+seconds+" СЕК");
    say(status,"ТАКТИЧЕСКАЯ ПАУЗА · "+seconds+" СЕК · ГОТОВЬТЕ СПОСОБНОСТЬ");
   }
   if(roundElapsed>=TIMING.practicePrepMs&&battle.lastLaunchedRound!==round.round){
    battle.lastLaunchedRound=round.round;
    strike(round,{label:round.critical?"КРИТИЧЕСКАЯ АТАКА":round.attackerTactic==="breach"?"БРОНЕБОЙНЫЙ ПРОРЫВ":"АТАКА · РАУНД "+round.round},time);
   }
   if(roundElapsed>4600){cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);}
  }
  function animateLiveQueue(time){
   if(!liveSequence&&roundQueue.length){
    const item=roundQueue.shift();
    liveSequence={item,started:time,launched:false,completed:false};
    const round=item.round,meta=item.meta||{};
    cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,0,-.8));cameraTargetLook.copy(overviewLook);
    [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+1450;tower.userData.shieldUntil=time+150;tower.userData.shieldStrength=1;}});
    say(roundLabel,"РАУНД "+(round.round||round.round_number||"—")+" / 3 · ПОДГОТОВКА АТАКИ");
    say(status,"ЭНЕРГИЯ НАКАПЛИВАЕТСЯ · ЩИТЫ АКТИВНЫ");
    if(typeof meta.onRound==="function")meta.onRound(round);
   }
   if(!liveSequence)return;
   const item=liveSequence.item,meta=item.meta||{},round=item.round;
   const elapsed=time-liveSequence.started;
   if(elapsed<1200){
    [playerTower,opponentTower].forEach(tower=>{if(tower){tower.userData.chargeUntil=time+130;tower.userData.shieldUntil=time+150;}});
    if(elapsed>700)say(status,"СИСТЕМЫ ОРУЖИЯ ЗАРЯЖЕНЫ · ПУСК");
   }
   if(elapsed>=1250&&!liveSequence.launched){
    liveSequence.launched=true;
    strike(round,Object.assign({},meta,{label:meta.label||"СИНХРОННЫЙ ЗАЛП"}),time);
   }
   if(elapsed>=TIMING.liveRoundMs&&!liveSequence.completed){
    liveSequence.completed=true;
    if(typeof meta.onComplete==="function")meta.onComplete(round);
    liveSequence=null;
    cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);
   }
  }
  function animateFinishSequence(time){
   const sequence=finishSequence;if(!sequence)return;
   const elapsed=time-sequence.started,winner=sequence.winnerSide,loser=sequence.loserSide;
   if(elapsed<TIMING.liveFinishChargeMs){
    const attacker=winner==="player"?playerTower:opponentTower,target=loser==="player"?playerTower:opponentTower;
    if(attacker)attacker.userData.chargeUntil=time+140;
    if(target)target.userData.shieldUntil=time+140;
    say(status,elapsed<360?"ПОБЕДИТЕЛЬ ЗАРЯЖАЕТ ПОСЛЕДНИЙ ЗАЛП":"ЩИТЫ ПРОТИВНИКА ОСЛАБЛЕНЫ · РЕШАЮЩИЙ УДАР");
    return;
   }
   if(!sequence.launched){
    sequence.launched=true;cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,.35,-1.7));cameraTargetLook.copy(overviewLook);
    const from=winner==="player"?playerTower:opponentTower,to=loser==="player"?playerTower:opponentTower;
    if(to&&health[loser]>0)addProjectile(from,to,palette[winner].bright,true,time,health[loser],true,false);
    else if(to&&!to.userData.collapse)beginCollapse(to);
    say(status,"ФИНАЛЬНЫЙ ЗАЛП · РАЗРУШЕНИЕ БАШНИ");
    say(roundLabel,"ФИНАЛ · РЕШАЮЩИЙ УДАР");
   }
   const finishAt=TIMING.liveFinishChargeMs+TIMING.projectileMs+TIMING.collapseMs+420;
   if(elapsed>=finishAt){
    finishSequence=null;say(status,winner==="player"?"ПОБЕДА · БАШНЯ СОПЕРНИКА РАЗРУШЕНА":"ПОРАЖЕНИЕ · ВАША БАШНЯ РАЗРУШЕНА");
    say(roundLabel,"МАТЧ ЗАВЕРШЁН");
    if(typeof sequence.onComplete==="function")sequence.onComplete();
   }
  }
  function animateBattle(time){
   if(continuousBattle)animateContinuous(time);
   else if(battle)animatePractice(time);
   else animateLiveQueue(time);
   if(finishSequence)animateFinishSequence(time);
  }
  const cameraLookScratch=new THREE.Vector3();
  function render(time,frameScale=1){
   const t=time*.001;
   if(centerGroup.visible){
    centerCore.rotation.x=t*.55;centerCore.rotation.y=t*.9;centerRing.rotation.z=-t*.3;
    for(let index=2;index<centerGroup.children.length;index++)centerGroup.children[index].rotation.y+=.0015*(index-1)*frameScale;
   }
   stars.visible=!lowDetail&&lighting!=="day";stars.rotation.y=t*.006;updateCity(time);
   for(let index=0;index<2;index++){
    const tower=index===0?playerTower:opponentTower;
    if(!tower)continue;
    const data=tower.userData;data.updateDrones?.(time);
    const hit=data.damageUntil>time,emped=data.empUntil>time,shielded=data.shieldUntil>time&&!emped,charging=data.chargeUntil>time;
    const weaponRigs=data.weaponRigs||[];
    for(let rigIndex=0;rigIndex<weaponRigs.length;rigIndex++){
     const rig=weaponRigs[rigIndex];
     const firing=rig.fireUntil>time,flash=firing?(.65+.35*Math.sin(time*.07)):0;
     rig.barrel.position.x=rig.baseBarrelX*(1-.55*flash);
     rig.muzzleCore.material.opacity=firing?.98:.16;
     rig.muzzleCore.scale.setScalar(1+flash*3);rig.muzzleCore.updateMatrix();
     rig.muzzleRing.scale.setScalar(1+flash*2);
     rig.muzzleRing.material.opacity=firing?.48+.44*flash:.28;
     rig.muzzleRing.rotation.x=time*.008;
    }
    const flicker=emped?(.1+.8*Math.pow(Math.sin(t*35),6)):data.damageTier?.76+.22*Math.sin(t*16):1;
    data.facade.energy.value=flicker+(hit?.21:charging?.09:0);
    data.beacon.material.emissive.setHex(emped?0x8beaff:palette[data.side].main);
    data.beacon.material.emissiveIntensity=emped?2.8:charging?3.3:1.55+.8*(.5+.5*Math.sin(t*3+index));
    data.bodyMaterial.emissiveIntensity=emped?1.35:hit?1.7:charging ? .9 : .12;
    const shieldPulse=.82+.18*Math.sin(t*9+index);
    data.fade=THREE.MathUtils.damp(data.fade||0,shielded&&!data.collapse?1:0,shielded?16:7,frameScale/60);
    data.shield.visible=data.shieldHex.visible=data.shieldWire.visible=data.fade>.01;
    data.shield.material.uniforms.uClock.value=t;
    data.shield.material.uniforms.uOpacity.value=data.fade*clamp(shieldPulse*data.shieldStrength,0,1.35);
    data.shieldWire.material.opacity=shielded&&!data.collapse ? (.055+.06*shieldPulse)*data.shieldStrength : 0;
    data.shieldWire.rotation.y=t*.32*(index? -1:1);
    data.shieldWire.visible=!lowDetail&&data.shieldWire.visible;
    data.shieldRing.rotation.z=t*.42*(index? -1:1);
    data.shieldRing.material.opacity=shielded&&!data.collapse ? .72+.24*shieldPulse : .08;
    data.shieldHex.material.opacity=data.fade*(.24+.14*shieldPulse);
    data.shieldHex.rotation.y=t*.19*(index?1:-1);data.shieldHex.rotation.z=Math.sin(t*.3+index)*.035;
    data.roofHalo.material.opacity=.58+.34*(.5+.5*Math.sin(t*2.7+index));
    data.roofHalo.rotation.z=t*.42*(index?-1:1);
    data.helipadRing.material.opacity=.72+.22*(.5+.5*Math.sin(t*2.1+index));
    if(data.collapse){
      const pose=collapsePose((time-data.collapse.startedAt)/TIMING.collapseMs,data.collapse.direction),x=data.baseX;
     if(Math.abs(tower.position.x-x)>.00001||Math.abs(tower.position.y)>.00001||Math.abs(tower.position.z)>.00001){
      tower.position.set(x,0,0);tower.updateMatrix();
     }
     const pivotX=.025*Math.sin(t*1.4),pivotZ=pose.tilt;
     if(Math.abs(data.collapsePivot.rotation.x-pivotX)>.00001||Math.abs(data.collapsePivot.rotation.y)>.00001||Math.abs(data.collapsePivot.rotation.z-pivotZ)>.00001){
      data.collapsePivot.rotation.set(pivotX,0,pivotZ);data.collapsePivot.updateMatrix();
     }
    }else{
     const pivotX=hit&&!reduced?Math.sin(time*.055+index)*.012:0;
     if(Math.abs(data.collapsePivot.rotation.x-pivotX)>.00001||Math.abs(data.collapsePivot.rotation.y)>.00001||Math.abs(data.collapsePivot.rotation.z)>.00001){
      data.collapsePivot.rotation.set(pivotX,0,0);data.collapsePivot.updateMatrix();
     }
     const shake=hit&&!reduced?Math.sin(time*.08+index)*.055:0,x=data.baseX+shake;
     if(Math.abs(tower.position.x-x)>.00001||Math.abs(tower.position.y)>.00001||Math.abs(tower.position.z)>.00001){
      tower.position.set(x,0,0);tower.updateMatrix();
     }
    }
   }
   if(previewMode){
    if(orbit.id===null){
     orbit.yaw+=reduced?0:orbit.velocity*frameScale;
     orbit.velocity*=Math.pow(.91,frameScale);
    }
    playerTower.rotation.y=orbit.yaw+(reduced?0:Math.sin(t*.29)*.2);
    playerTower.updateMatrix();
   }
   const shakeTime=Math.max(0,cameraShakeUntil-time);
   const shake=shakeTime>0?cameraShakeStrength*(shakeTime/540):0;
   const jitterX=Math.sin(time*.09)*shake,jitterY=Math.cos(time*.12)*shake*.55;
   if(continuousBattle){
    const intro=Math.pow(1-clamp((time-continuousBattle.intro)/1350,0,1),3);
    const accent=Math.sin(Math.PI*clamp((time-accentAt)/950,0,1));
    camera.position.copy(overviewPosition);
    camera.position.x+=intro*3+accentSide*accent*.7+Math.sin(t*.51)*.36;
    camera.position.y+=intro*4+Math.sin(t*.42)*.23;
    camera.position.z+=intro*6-accent*.82;
    if(continuousBattle.finishAt){
     const u=clamp(1-(continuousBattle.finishAt-time)/3000,0,1);
     camera.position.z-=u*2;camera.position.y+=u;
     cameraTargetLook.x=(continuousBattle.winnerSide==="player"?-1:1)*u*1.65;
    }
   }else camera.position.lerp(cameraTargetPosition,.045);
   camera.position.x+=Math.sin(t*.52)*.035+jitterX;camera.position.y+=Math.cos(t*.43)*.025+jitterY;
   const look=cameraLookScratch.copy(cameraTargetLook);
   look.x+=Math.sin(t*.37)*.035+jitterX*.18;look.y+=Math.cos(t*.41)*.022+jitterY*.12;
   if(reduced){camera.position.copy(overviewPosition);look.copy(overviewLook);}
   camera.lookAt(look);
   updateFloatingLabels();animateBattle(time);if(destroyed)return;prepareArenaWorldMatrices();updateEffects(time);renderer.render(scene,camera);
  }
  const frameInterval=1000/60;
  // Only throttle the display model. Practice AI and the combat clock stay at full rate.
  const idleInterval=1000/(reduced?4:20);
  function frame(time){
   raf=0;if(destroyed||!active)return;
   const now=Number(time)||performance.now(),rafDelta=lastRafAt?Math.min(100,Math.max(0,now-lastRafAt)):frameInterval;
   lastRafAt=now;frameAccumulator+=rafDelta;
   tuneDetail(rafDelta);
   const idle=previewMode&&orbit.id===null&&Math.abs(orbit.velocity)<.01;
   if(idle&&lastFrameAt&&now-lastFrameAt<idleInterval-1){raf=view.requestAnimationFrame(frame);return;}
   if(frameAccumulator>=frameInterval){frameAccumulator%=frameInterval;const frameScale=lastFrameAt?Math.min(3,(now-lastFrameAt)/frameInterval):1;lastFrameAt=now;render(now,frameScale);}
   if(active&&!destroyed)raf=view.requestAnimationFrame(frame);
  }
  const powerSignature=value=>JSON.stringify({skin:value?.towerSkinId,palette:value?.towerPalette,floors:value?.towerFloorsBuilt,attack:value?.attack,defense:value?.defense,overall:value?.overall,metrics:value?.metrics||{}});
  let ownSignature=powerSignature(ownPower),rivalSignature=powerSignature(rivalPower);
  function update(next={}){
   if(next.ownPower)ownPower=next.ownPower;if(next.rivalPower)rivalPower=next.rivalPower;
   if(next.ownName)ownName=String(next.ownName);if(next.rivalName)rivalName=String(next.rivalName);
   const a=powerSignature(ownPower),b=powerSignature(rivalPower);
   if(a!==ownSignature||b!==rivalSignature){ownSignature=a;rivalSignature=b;placeTowers();resize();}
   say(ownLabel,ownName.toUpperCase());say(rivalLabel,rivalName.toUpperCase());paintHealth();
  }
  function play(result,meta={}){
   if(!result||!Array.isArray(result.rounds)||result.rounds.length!==3)return false;
   continuousBattle=null;
   roundQueue=[];liveSequence=null;finishSequence=null;projectiles.forEach(clearProjectile);projectiles=[];beams.forEach(item=>{recycle(item.mesh);});beams=[];debris.forEach(item=>{if(item.light){scene.remove(item.light);}else{recycle(item.mesh);}});debris=[];
   impacts.forEach(item=>{recycle(item.mesh);});impacts=[];
   resetHealth();battle={result,started:performance.now(),completed:false,completedRounds:0,lastFocusRound:-1,lastLaunchedRound:0,onRound:meta.onRound||null,onRoundComplete:meta.onRoundComplete||null,onComplete:meta.onComplete||null};
   finishedResult=null;cameraTargetPosition.copy(overviewPosition);cameraTargetLook.copy(overviewLook);
   say(status,"АРЕНА АКТИВИРОВАНА · ГОТОВНОСТЬ К БОЮ");say(roundLabel,"БОЕВОЙ ПРОТОКОЛ · 3 РАУНДА");
   if(!active)setActive(true);return true;
  }
  function playRound(round,meta={}){
   if(!round||destroyed||finishSequence)return false;
   if(!liveSequence&&roundQueue.length===0&&battle===null&&projectiles.length===0&&impacts.length===0&&meta.resetHealth)resetHealth();
   roundQueue.push({round,meta});
   if(!active)setActive(true);return true;
  }
  function replaceResult(result){
   if(!battle||battle.completed||!result||!Array.isArray(result.rounds)||result.rounds.length!==3)return false;
   const elapsed=performance.now()-battle.started,index=Math.min(2,Math.floor(elapsed/TIMING.practiceRoundMs)),roundElapsed=elapsed-index*TIMING.practiceRoundMs;
   if(index>1||(index===1&&roundElapsed>=TIMING.practicePrepMs))return false;battle.result=result;finishedResult=null;return true;
  }
  function finish(winnerSide,onComplete){
   if(destroyed||!["player","opponent"].includes(winnerSide))return false;
   continuousBattle=null;battle=null;roundQueue=[];liveSequence=null;
   finishSequence={winnerSide,loserSide:winnerSide==="player"?"opponent":"player",started:performance.now(),launched:false,
    onComplete:typeof onComplete==="function"?onComplete:null};
   cameraTargetPosition.copy(overviewPosition).add(new THREE.Vector3(0,.35,-1.7));cameraTargetLook.copy(overviewLook);
   say(status,"ПОСЛЕДНИЙ ПРИКАЗ · ПОДГОТОВКА ФИНАЛЬНОГО ЗАЛПА");
   say(roundLabel,"ФИНАЛЬНЫЙ УДАР · РАЗРУШЕНИЕ БАШНИ");
   if(!active)setActive(true);return true;
  }
  function setActive(value){
   const next=!!value;if(next===active)return;active=next;
   if(!active){orbit.id=null;orbit.velocity=0;lastFrameAt=0;lastRafAt=0;frameAccumulator=0;if(raf){view.cancelAnimationFrame(raf);raf=0;}}
   else if(active&&!destroyed&&!raf){lastFrameAt=0;lastRafAt=0;frameAccumulator=0;resize();raf=view.requestAnimationFrame(frame);}
  }
  function getStats(){
   const {render,memory}=renderer.info;
   return {quality:lowDetail?"economy":"full",programs:renderer.info.programs.length,calls:render.calls,triangles:render.triangles,geometries:memory.geometries,textures:memory.textures,
    missiles:projectiles.length,bursts:debris.length,pooled:Array.from(pools.values()).reduce((n,list)=>n+list.length,0)};
  }
  function destroy(){
   if(destroyed)return;
   if(flashFrame)view.cancelAnimationFrame(flashFrame);
   pulses.length=0;gestures.abort();destroyed=true;active=false;lastFrameAt=0;lastRafAt=0;frameAccumulator=0;finishSequence=null;continuousBattle=null;battle=null;roundQueue=[];liveSequence=null;if(raf)view.cancelAnimationFrame(raf);if(observer)observer.disconnect();else view.removeEventListener("resize",resize);
   projectiles.forEach(clearProjectile);projectiles=[];beams.forEach(clearBeam);beams=[];
   impacts.forEach(item=>{recycle(item.mesh);});impacts=[];
   debris.forEach(item=>{if(item.light){scene.remove(item.light);}else{recycle(item.mesh);}});debris=[];
   disposeTower(playerTower);disposeTower(opponentTower);
   for(const pool of pools.values())for(const mesh of pool)releaseTree(mesh);
   pools.clear();
   releaseTree(centerGroup);releaseTree(scene);Object.values(env).forEach(materialValue=>releaseMaterial(materialValue,true));
   sharedGeometrySet.forEach(geometry=>{if(geometry&&!disposedGeometries.has(geometry)){disposedGeometries.add(geometry);geometry.dispose();}});
   sharedTextureSet.forEach(texture=>{if(texture&&!disposedTextures.has(texture)){disposedTextures.add(texture);texture.dispose();}});
   scene.background=null;scene.environment=null;scene.clear();
   keyLight.shadow.dispose();renderer.dispose();
   // This canvas is dedicated to a single arena. Drop the old GL context
   // (including internal PMREM caches) and give the next mount a fresh canvas.
   if(canvas.parentElement===root){
    canvas.replaceWith(canvas.cloneNode(false));
    renderer.forceContextLoss();
   }
   calloutLayer.remove();flashLayer.remove();floatingLabels.length=0;
  }
  placeTowers();update(initial);resize();
  if(typeof view.ResizeObserver==="function"){observer=new view.ResizeObserver(resize);observer.observe(root);}
  else view.addEventListener("resize",resize);
  if(initial.active!==false)setActive(true);
  return Object.freeze({update,play,playRound,replaceResult,playContinuous,syncContinuous,useAbility,finish,setActive,destroy,getStats,getHealth:()=>Object.freeze({player:health.player,opponent:health.opponent})});
 }
 return Object.freeze({version:19,blueprint,damageAmount,collapsePose,intersectUnitSphereSegment,timing:TIMING,setTheme,getPalette,mount});
});