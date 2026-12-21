(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.OfficeInvestigationModels=api;
})(typeof globalThis==="object"?globalThis:this,function(){
 "use strict";
 const C={navy:0x233349,shadow:0x141f32,steel:0x566a7b,concrete:0x849da4,pale:0xb5c6c7,glass:0x39758c,lit:0x75b9bc,teal:0x5fd2c2,amber:0xe9bd77,neutral:0x859fe3,wood:0x806454,floor:0x596a76,trim:0x394b59,black:0x202c3b};
 const EXTERIOR_SIZE=Object.freeze({width:9,depth:7,height:7.6}),INTERIOR_SIZE=Object.freeze({width:10,depth:8,height:3.1});
 const ROLES=Object.freeze({
  analyst:Object.freeze({x:-2.84,y:.178,z:-1.19,yaw:2.77,color:C.teal}),
  search:Object.freeze({x:1.19,y:.178,z:-1.58,yaw:1.31,color:C.neutral}),
  lead:Object.freeze({x:1.77,y:.178,z:.772,yaw:.35,color:C.amber})
 });
 function parts(T,cutaway=false){
  const pos=[],nor=[],col=[],matrix=new T.Matrix4(),v=new T.Vector3(),rgb=new T.Color(),origin=new T.Vector3(),axis=new T.Vector3(0,1,0),spin=new T.Quaternion(),scale=new T.Vector3(1,1,1);
  // The annex has a fixed orthographic view along (1,1,1). Omit back faces
  // only on the static architecture. Keep staff and exterior fully modeled.
  const eye=cutaway?new T.Vector3(1,1,1):null;
  const tri=new T.Triangle(),normal=new T.Vector3();
  function put(g,x,y,z,color,ry=0){
   origin.set(x,y,z);spin.setFromAxisAngle(axis,ry);matrix.compose(origin,spin,scale);g.applyMatrix4(matrix);
   const src=g.index?g.toNonIndexed():g,p=src.getAttribute("position"),n=src.getAttribute("normal");rgb.setHex(color);
   for(let i=0;i<p.count;i+=3){
    if(eye&&tri.setFromAttributeAndIndices(p,i,i+1,i+2).getNormal(normal).dot(eye)<=0)continue;
    for(let j=i;j<i+3;j++){
     v.fromBufferAttribute(p,j);pos.push(v.x,v.y,v.z);
     v.fromBufferAttribute(n,j);nor.push(v.x,v.y,v.z);col.push(rgb.r,rgb.g,rgb.b);
    }
   }
   if(src!==g)src.dispose();g.dispose();
  }
  const box=(x,y,z,w,h,d,c,ry)=>put(new T.BoxGeometry(w,h,d),x,y,z,c,ry);
  const rod=(x,y,z,r,h,c,n=8)=>put(new T.CylinderGeometry(r,r,h,n),x,y,z,c);
  const tile=(x,y,z,w,d,c)=>put(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),x,y,z,c);
  const panel=(x,y,z,w,h,c,ry=0)=>put(new T.PlaneGeometry(w,h),x,y,z,c,ry);
  const cone=(x,y,z,top,bottom,h,c)=>put(new T.CylinderGeometry(top,bottom,h,8),x,y,z,c);
  function beam(a,b,w,d,c){
   const from=new T.Vector3(...a),to=new T.Vector3(...b),delta=to.clone().sub(from);
   const shape=new T.BoxGeometry(w,delta.length(),d);
   shape.applyQuaternion(spin.setFromUnitVectors(axis,delta.normalize()));
   const mid=from.lerp(to,.5);
   put(shape,mid.x,mid.y,mid.z,c);
  }
  function plate(points,x,y,z,c){const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();put(new T.ShapeGeometry(s),x,y,z,c);}
  function mesh(name){
   const geo=new T.BufferGeometry();
   for(const [key,value] of [["position",pos],["normal",nor],["color",col]])geo.setAttribute(key,new T.Float32BufferAttribute(value,3));
   geo.computeBoundingBox();geo.computeBoundingSphere();
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));m.name=name;return m;
  }
  return {box,rod,plate,tile,panel,beam,cone,mesh};
 }
 function emblem(p,x,y,z,s){
  const points=[[-.54,.48],[.54,.48],[.54,-.04],[0,-.55],[-.54,-.04]];
  p.plate(points.map(([a,b])=>[a*s,b*s]),x,y,z,C.concrete);
  p.plate(points.map(([a,b])=>[a*s*.82,b*s*.82]),x,y,z+.004,C.navy);
  p.plate([[-.24,-.1],[0,.21],[.24,-.1],[0,.01]].map(([a,b])=>[a*s,b*s]),x,y,z+.009,C.teal);
 }
 function createExterior(T){
  const g=new T.Group(),p=parts(T),B=p.box;g.name="Investigation Annex";
  const stone=0x9daeb4,face=0xc5cfd0,slate=0x303f54,deep=0x182737;
  // Broad plinth, dark wings and an asymmetric stone stair-step to the crown.
  B(0,.12,0,9,.24,7,C.concrete);
  B(0,.39,-.27,8.52,.30,6.12,deep);B(0,2.01,-.34,8.06,2.96,5.56,slate);
  B(0,3.54,-.34,8.40,.19,5.82,stone);B(0,3.69,-.34,8.53,.10,5.95,face);
  B(-.82,4.52,-.65,5.91,1.56,4.92,deep);B(-.82,5.34,-.65,6.10,.14,5.08,stone);
  B(-1.22,5.89,-1.03,4.06,.99,3.27,slate);B(-1.22,6.44,-1.03,4.26,.15,3.46,face);
  for(const s of [-1,1]){
   for(let i=0;i<3;i++){
    const x=s*(1.55+i*.79);
    B(x,1.99,2.462,.57,2.24,.055,deep);
    B(x,2.015,2.503,.45,2.03,.026,(i+(s>0?1:0))%3===0?0x668d9a:0x426779);
    B(x,2.22,2.529,.45,.060,.036,C.steel);
   }
   for(let i=0;i<4;i++)B(s*(1.17+i*.79),2.02,2.53,i===0?.19:.115,2.64,.24,i===0?face:stone);
   for(let i=0;i<4;i++){
    const z=-2.51+i*1.17;
    B(s*4.05,2,z,.06,2.00,.77,(i+s)%3===0?0x668d9a:0x426779);
    B(s*4.09,2,z-.48,.16,2.49,.14,stone);
   }
  }
  for(const s of [-1,1]){
   B(s*3.90,1.96,2.46,.27,2.83,.24,face);
   B(s*3.97,1.96,2.37,.11,2.70,.23,stone);
  }
  for(let i=0;i<7;i++){
   const x=-3.32+i*1.10;
   B(x,2,-3.142,.73,1.89,.062,i%3===0?0x668d9a:0x426779);
   B(x,2.22,-3.187,.73,.067,.046,C.steel);
   B(x-.48,2,-3.165,.125,2.38,.16,stone);
  }
  for(let i=0;i<5;i++){
   const x=-2.87+i*1.03;
   B(x,4.53,1.828,.72,1.02,.04,i===2?0x709aa3:0x426779);
   B(x-.46,4.52,1.856,.108,1.26,.205,stone);
  }
  for(let i=0;i<3;i++)B(-2.51+i*1.19,5.93,.62,.86,.51,.055,0x426779);
  // A stone portal and broad treads mark the clickable front of the annex.
  B(0,.268,3.252,2.46,.056,.466,stone);B(0,.310,3.062,2.32,.081,.47,face);B(0,.354,2.866,2.17,.085,.47,stone);
  B(0,1.22,2.482,1.84,1.62,.12,deep);
  for(const s of [-1,1]){
   B(s*.418,1.22,2.555,.747,1.46,.04,C.glass);
   B(s*.12,1.13,2.585,.042,.23,.033,C.amber);
   B(s*1.01,1.37,2.575,.26,1.92,.34,face);
   B(s*1.00,1.33,2.758,.10,.26,.033,C.amber);
  }
  B(0,2.265,2.80,2.58,.20,.89,face);B(0,2.13,3.016,2.27,.064,.24,deep);B(0,2.11,3.069,1.58,.037,.08,C.teal);
  B(0,2.91,2.515,1.53,1.05,.17,stone);B(0,2.91,2.615,1.35,.93,.075,deep);emblem(p,0,2.915,2.662,.83);
  for(const s of [-1,1]){
   B(s*3.16,.41,3.02,1.44,.32,.61,stone);B(s*3.16,.579,3.02,1.34,.04,.52,0x36454d);
   for(let i=-1;i<=1;i++)p.rod(s*3.16+i*.35,.70+(i===0?.05:0),3.02,.18,i===0?.36:.26,i===0?0x6a937d:0x507765,5);
  }
  B(2.89,3.88,-1.61,1.58,.27,1.94,stone);B(2.89,4.028,-1.61,1.47,.05,1.83,0x425659);
  for(const z of [-2.10,-1.56,-1.02])p.rod(2.89,4.21,z,.24,.31,0x507765,5);
  B(1.47,5.55,-1.68,1.01,.31,.79,C.steel);
  for(let i=0;i<3;i++)B(1.47,5.62+i*.07,-1.276,.71,.033,.026,deep);
  B(-1.50,6.65,-1.22,.84,.27,.68,C.steel);
  p.rod(-1.50,7.14,-1.22,.055,.77,C.pale,6);
  B(-1.50,7.57,-1.22,.19,.06,.085,C.amber);
  g.add(p.mesh("Annex architecture"));return g;
 }
 // All poses are built in local space, with the employee looking towards +Z.
 function actor(T,id,r){
  const g=new T.Group(),p=parts(T),B=p.box,L=p.beam;
  const tech=id==="analyst",field=id==="search";
  const skin=tech?0xcc8b65:field?0xa85e40:0xd28f66;
  const hair=tech?0x251c29:field?0x2c1d24:0x635044;
  const coat=tech?0x14777c:field?0xb95626:0x213955;
  const sleeve=tech?0x24a594:field?0xc56a30:0x689ab8;
  const pants=field?0x334455:0x1d2b45,shoe=0x191b26;
  const head=tech?1.22:field?1.39:1.49;
  const lean=tech?.19:field?.08:.03;
  if(tech){
   // Swivel chair, seated legs and a hoodie leaning into the keyboard.
   B(0,.08,0,.67,.095,.11,shoe);B(0,.069,0,.11,.098,.67,shoe);
   for(const s of [-1,1]){
    B(s*.298,.039,0,.094,.078,.133,shoe);
    B(0,.039,s*.298,.13,.078,.09,shoe);
   }
   p.rod(0,.29,0,.062,.38,C.steel,6);
   B(0,.485,0,.65,.13,.57,C.black);
   B(0,.72,-.265,.62,.52,.13,0x274358);
   B(0,1,-.265,.56,.055,.14,r.color);
   for(const s of [-1,1]){
    B(s*.145,.59,.24,.225,.19,.54,pants);
    L([s*.145,.6,.44],[s*.17,.1,.36],.19,.2,pants);
    B(s*.17,.065,.46,.21,.13,.35,shoe);
    L([s*.29,.94,.095],[s*.36,.79,.36],.185,.18,coat);
    L([s*.36,.79,.36],[s*.23,.84,.66],.15,.145,sleeve);
    B(s*.23,.85,.73,.14,.105,.16,skin);
   }
   L([0,.58,0],[0,1.04,.155],.5,.34,coat);
   B(0,.995,-.045,.58,.19,.27,sleeve);
  }else{
   // A field jacket over a wide walking stance, or a tailored waistcoat.
   for(const s of [-1,1]){
    const x=s*(field?.223:.145),z=s*(field?.145:.05);
    B(x,.066,z+.04,.215,.132,.33,shoe,s*.16);
    L([x,.11,z],[s*.115,.64,0],.197,.218,pants);
   }
   B(0,.64,0,.46,.19,.31,pants);
   B(0,field?.965:1.012,.01,field?.49:.53,field?.51:.57,.337,coat);
   if(field){
    B(0,.68,0,.56,.23,.36,coat);B(0,.806,.01,.52,.078,.359,shoe);
    B(0,1.2,.04,.54,.11,.375,0x783522);
    L([-.22,1.19,.195],[.23,.755,.195],.07,.043,0x492d28);
    B(-.288,.718,.055,.18,.26,.33,0x633927);
    // Raised folder and a free arm bent back at the elbow.
    L([-.304,1.135,0],[-.347,.888,-.08],.19,.18,sleeve);
    L([-.347,.888,-.08],[-.24,.756,.13],.147,.15,coat);
    B(-.24,.737,.186,.14,.15,.14,skin);
    L([.29,1.14,0],[.365,.885,.085],.18,.19,sleeve);
    L([.365,.885,.085],[.293,1,.357],.15,.15,coat);
    B(.19,1.14,.37,.41,.37,.07,0xe3ab51,-.16);
    B(.19,1.16,.417,.33,.265,.025,0xffebbe,-.16);
    B(.292,1.007,.403,.156,.132,.14,skin);
   }else{
    p.plate([[-.165,.24],[.165,.24],[0,-.11]],0,1.05,.185,sleeve);
    p.plate([[0,.24],[.05,.05],[0,-.052],[-.05,.05]],0,1.05,.19,0xa13128);
    B(.155,1.12,.193,.103,.048,.025,r.color);
    L([.3,1.19,0],[.49,.98,-.03],.188,.19,sleeve);
    L([.49,.98,-.03],[.32,.806,.082],.14,.14,skin);
    B(.295,.805,.103,.14,.15,.13,skin);
    L([-.3,1.186,.025],[-.37,.973,.215],.189,.19,sleeve);
    L([-.37,.973,.215],[-.32,.873,.59],.14,.14,skin);
    B(-.32,.875,.637,.166,.104,.192,skin);
   }
  }
  B(0,head-.17,lean,.154,.162,.167,skin);
  B(0,head,lean,.368,.336,.327,skin);
  B(0,head+.126,lean-.034,.406,.145,.355,hair);
  B(0,head+.025,lean-.141,.389,.21,.103,hair);
  for(const s of [-1,1]){
   B(s*.085,head+.007,lean+.168,.046,.036,.018,shoe);
   B(s*.188,head-.02,lean,.053,.10,.085,skin);
  }
  if(tech){
   B(0,head+.196,lean-.014,.45,.077,.099,C.shadow);
   for(const s of [-1,1]){
    B(s*.205,head+.079,lean-.014,.06,.225,.081,C.shadow);
    B(s*.224,head,lean-.014,.102,.198,.181,0xdf712b);
    B(s*.28,head,lean-.014,.035,.131,.114,0xffbd42);
   }
  }else if(field){
   B(0,head+.149,lean-.254,.278,.244,.25,hair,.28);
   L([0,head+.132,lean-.26],[0,head-.205,lean-.417],.174,.172,hair);
   B(-.116,head+.073,lean+.123,.163,.106,.084,hair,.18);
  }else{
   B(.055,head+.178,lean+.029,.322,.117,.297,0x97816d,-.16);
   B(.166,head+.084,lean+.035,.066,.153,.192,hair);
   B(0,head-.078,lean+.172,.174,.061,.035,0x66402d);
   for(const s of [-1,1])B(s*.093,head+.007,lean+.187,.149,.085,.023,ink);
   B(0,head+.007,lean+.195,.07,.025,.024,ink);
  }
  g.name="Investigation staff "+id;g.userData.role=id;
  g.position.set(r.x,r.y,r.z);g.rotation.y=r.yaw;
  g.add(p.mesh("Uniform and body"));return g;
 }
 const brass=0xc9933d,oak=0xb67b50,walnut=0x693829,ivory=0xe8d8b4,ink=0x192332;
 function shell(p,tile=p.tile){
  const B=p.box,W=p.panel,side=Math.PI/2;
  B(0,.08,0,10,.16,8,0x526174);
  p.tile(0,.162,0,9.98,7.98,0x556774);
  for(let z=0;z<8;z++)for(let x=0;x<10;x++)
   tile(x-4.5,.165,z-3.5,.963,.963,(x+z)%2?0x818d92:0x7c898f);
  // Staggered brickwork on the entry wall. Leave the openings clear.
  B(-4.88,1.58,.12,.24,2.84,7.76,0x805543);
  for(let row=0;row<10;row++){
   const y=.328+row*.28;
   for(let col=0;col<11;col++){
    const a=Math.max(-3.74,-3.74+col*.78-(row%2)*.39),b=Math.min(3.99,-3.74+(col+1)*.78-(row%2)*.39);
    if(b-a<.08)continue;
    if((a>=-3.36&&b<=-.04&&y>1.22&&y<2.63)||(a>=.62&&b<=2.2&&y<2.62))continue;
    W(-4.747,y,(a+b)/2,b-a-.026,.255,[0xb55b3b,0xc97c56,0xbc6443,0xd68b64][(row*3+col*7+row*col)%4],side);
   }
  }
  B(0,1.58,-3.88,10,2.84,.24,0x607b86);
  B(0,3.05,-3.86,10,.10,.28,0xc7cabe);
  B(-4.86,3.05,.145,.28,.10,7.71,0xe4d2b3);
  B(0,.33,-3.705,9.53,.33,.11,C.trim);
  for(const x of [-4.56,-.32,.23,4.84])B(x,1.73,-3.699,.105,2.48,.12,0x3a5564);
  // Deep navy reveals, alternate sky reflections and projecting stone sills.
  B(-4.68,1.977,-1.795,.16,1.52,3.46,ink);
  for(let i=0;i<4;i++){
   const z=-3.04+i*.827;
   W(-4.59,1.977,z,.766,1.38,i%2?0x76b9d3:0x9bcddd,side);
   W(-4.58,1.435,z,.766,.262,i%2?0x5c8fa5:0x6494af,side);
  }
  B(-4.575,1.203,-1.795,.37,.116,3.6,ivory);
  B(-4.609,2.747,-1.795,.289,.136,3.56,C.navy);
  B(-2.46,2.075,-3.68,3.81,1.37,.145,C.navy);
  for(let i=0;i<4;i++){
   const x=-3.84+i*.92;
   W(x,2.075,-3.6,.859,1.22,i%2?0x81bdcf:0x9ecfe0);
   W(x,1.6,-3.591,.859,.24,0x618fa3);
  }
  B(-2.46,1.38,-3.59,3.88,.12,.31,C.pale);
  B(-2.46,2.731,-3.621,3.85,.103,.205,C.navy);
  // Warm clerestory reveal above the workstations.
  B(.008,2.819,-3.604,9.593,.132,.23,0x284356);
  B(-2.451,2.788,-3.473,3.727,.067,.052,0xffda94);
  B(2.568,2.942,-3.498,4.14,.101,.292,0x5d3829);
  B(2.568,2.882,-3.352,3.926,.067,.05,0xffc35d);
  // Glazed door, transom, inset push bar, striped threshold and entry runner.
  B(-4.655,1.42,1.47,.19,2.52,1.86,walnut);
  B(-4.517,1.369,1.47,.102,2.36,1.613,0x1a3d47);
  W(-4.457,1.752,1.47,1.31,1.196,0x6597a5,side);
  for(let i=0;i<3;i++)W(-4.444,1.406+i*.22,1.47,1.31,.045,0x9dbbc1,side);
  B(-4.407,1.046,1.47,.15,.094,1.26,brass);
  B(-4.418,.644,1.47,.098,.53,1.277,0x294f53);
  B(-4.324,1.178,.92,.113,.385,.097,brass);
  B(-4.5,2.636,1.47,.31,.16,2.09,oak);
  B(-4.405,2.7,1.47,.18,.18,.68,0x177a66);
  W(-4.307,2.7,1.47,.522,.115,0x82ffbc,side);
  B(-4.47,.189,1.47,.55,.048,1.82,brass);
  p.tile(-3.515,.174,1.47,1.3,1.83,0x174c50);
  for(const x of [-4.08,-2.95])p.tile(x,.18,1.47,.046,1.76,0xc89148);
 }
 function technology(p){
  const B=p.box,W=p.panel,blue=0x204159,cyan=0x33d6ef;
  p.tile(-2.613,.172,-2.098,3.94,2.94,0x446477);
  p.tile(-2.613,.175,-.704,3.88,.06,0x4aa7ba);
  // The lighter worktop returns down the window wall.
  B(-3.005,.925,-2.38,2.79,.128,1.069,0xc5cbbd);
  B(-4.039,.925,-1.33,.722,.128,1.031,0xb1beb4);
  B(-3.111,.863,-1.844,2.549,.065,.052,0x36cadd);
  B(-3.005,.822,-2.35,2.67,.078,.906,blue);
  B(-4.039,.48,-1.217,.61,.615,.661,blue);
  B(-1.844,.485,-2.383,.24,.628,.872,ink);
  B(-4.108,.485,-2.648,.232,.628,.434,ink);
  for(let i=0;i<2;i++)B(-3.72,.394+.27*i,-1.217,.04,.085,.442,C.steel);
  // Dual monitors on a shared T arm, each with a different large graphic.
  B(-2.776,1.014,-2.699,.484,.048,.323,ink);
  B(-2.776,1.325,-2.698,.093,.67,.109,ink);
  B(-2.776,1.53,-2.603,1.33,.097,.106,ink);
  for(const x of [-3.346,-2.207]){
   B(x,1.544,-2.488,1.079,.726,.139,ink);
   W(x,1.544,-2.411,.954,.601,0x06466a);
  }
  for(let i=0;i<4;i++){
   const h=[.21,.339,.259,.452][i];
   W(-3.65+i*.196,1.325+h/2,-2.399,.132,h,cyan);
  }
  for(let i=0;i<3;i++)W(-2.297,1.705-i*.149,-2.399,[.592,.39,.693][i],.069,i===1?0x6c91f9:C.teal);
  B(-2.549,1.007,-2.021,.813,.036,.277,C.navy);
  B(-2.549,1.033,-2.029,.686,.016,.137,C.steel);
  B(-1.934,1.024,-2.096,.146,.07,.213,C.navy);
  B(-4.068,1.137,-1.36,.475,.284,.493,blue);
  B(-4.04,1.305,-1.36,.363,.052,.418,C.teal);
  // Rack: deep slots and luminous bars on the two faces seen from the aisle.
  B(-1.085,1.282,-2.959,1.005,2.218,.871,ink);
  B(-1.085,2.443,-2.959,1.072,.102,.955,blue);
  for(let j=0;j<3;j++)p.tile(-1.085,2.504,-3.204+j*.227,.751,.099,ink);
  B(-.565,1.297,-2.624,.041,2.021,.075,cyan);
  for(let i=0;i<4;i++){
   const y=.486+.513*i;
   B(-1.085,y,-2.497,.868,.381,.103,blue);
   W(-1.157,y+.054,-2.431,.528,.075,cyan);
   W(-.775,y-.056,-2.431,.111,.11,i===1?C.amber:C.teal);
   W(-.577,y,-2.959,.62,.184,0x396282,Math.PI/2);
  }
  B(-1.085,2.33,-2.473,.839,.068,.099,0x78f9ff);
 }
 function investigations(p){
  const B=p.box,W=p.panel;
  p.tile(2.656,.172,-2.12,3.933,2.886,0x85755c);
  p.tile(2.656,.175,-.743,3.875,.058,0xf0bb63);
  // Broad plan and pinned notes over a shallow wall of filing drawers.
  B(2.604,2.03,-3.674,3.991,1.767,.158,walnut);
  W(2.604,2.03,-3.585,3.79,1.572,0xb57843);
  W(2.366,2.066,-3.574,2.21,1.317,0xe2d29f);
  p.plate([[-.98,.49],[-.38,.51],[-.117,.15],[-.42,-.355],[-.932,-.064]],2.366,2.066,-3.564,0x6d9d89);
  p.plate([[.035,.19],[.656,.515],[.97,.15],[.39,-.514],[.086,-.298]],2.366,2.066,-3.564,0x709d96);
  const route=[[1.65,1.902,-3.543],[2.153,2.37,-3.543],[2.68,1.772,-3.543],[3.124,2.169,-3.543]];
  for(let i=0;i<route.length;i++){
   if(i){
    const [x,y,z]=route[i-1],dx=route[i][0]-x,dy=route[i][1]-y;
    p.beam([x+dx*.07,y+dy*.07,z],[x+dx*.93,y+dy*.93,z],.056,.028,0xa13620);
   }
   B(route[i][0],route[i][1],-3.52,.129,.122,.055,0xca3723);
  }
  for(const [x,y,c] of [[1,2.35,C.pale],[.992,1.843,C.amber],[3.969,2.33,ivory],[3.994,1.71,0xe4a459]]){
   W(x,y,-3.566,.36,.438,c);W(x,y+.169,-3.553,.114,.092,0xaa3325);
  }
  B(2.66,.641,-3.252,3.93,.92,.675,0x384e56);
  for(let i=0;i<4;i++)for(const y of [.435,.879]){
   const x=1.227+i*.95;
   B(x,y,-2.883,.879,.369,.077,0x526f67);
   B(x,y+.036,-2.811,.284,.066,.08,brass);
  }
  B(2.66,1.158,-3.248,4.024,.116,.745,0x89644a);
  for(let i=0;i<3;i++){
   const x=4.191-i*.19;
   B(x,1.472,-3.084,.181,.512,.377,[0x8c3225,ink,0xc07e32][i]);
   W(x,1.523,-2.89,.106,.18,ivory);
  }
  B(2.8,.944,-1.607,2.631,.137,1.015,oak);
  B(1.781,.526,-1.584,.14,.699,.863,walnut);
  B(3.821,.526,-1.6,.514,.699,.91,walnut);
  for(const y of [.401,.693])B(3.821,y,-1.136,.45,.218,.059,oak);
  for(let i=0;i<3;i++){
   const x=2.054+i*.141,z=-1.641+i*.069,y=1.044+i*.064;
   B(x,y,z,.62,.06,.514,[0xb73e26,0xdc962d,0x35858a][i],-.2+i*.18);
  }
  B(2.355,1.213,-1.532,.355,.019,.185,ivory,.16);
  B(3.03,1.041,-1.57,.494,.056,.61,0xf3e2ba,-.174);
  B(3.088,1.082,-1.59,.306,.025,.066,0x966334,-.174);
  // Articulated task light, with an amber reflector aimed down at the folders.
  B(3.647,1.056,-1.773,.344,.087,.268,ink);
  p.beam([3.647,1.073,-1.773],[3.846,1.668,-1.773],.083,.084,ink);
  p.beam([3.846,1.668,-1.773],[3.391,1.84,-1.633],.084,.084,ink);
  p.cone(3.373,1.751,-1.633,.108,.255,.242,0xca4e25);
  p.rod(3.373,1.612,-1.633,.238,.046,0xffcc60);
 }
 function director(p){
  const B=p.box;
  // Bordered wool rug, bookcase and the director's dark walnut desk.
  p.tile(2.647,.172,2.015,4.156,3.475,0x612d27);
  p.tile(2.647,.174,2.015,3.955,3.271,0xd29a54);
  p.tile(2.647,.176,2.015,3.847,3.163,0x772b27);
  B(4.325,.694,1.88,.619,1.025,2.63,walnut);
  B(4.325,1.256,1.88,.689,.1,2.694,oak);
  for(const z of [.942,1.875,2.819]){
   B(4.648,.69,z,.05,.844,.794,0x854529);
   B(4.684,.927,z,.044,.057,.27,brass);
  }
  for(let i=0;i<5;i++){
   const h=[.452,.46,.37,.507,.517][i];
   B(4.292,1.306+h/2,1.987+i*.159,.36,h,.146,[ink,0x285549,brass,walnut,ink][i]);
  }
  B(2.262,.568,1.912,2.645,.774,.792,walnut);
  B(2.262,.58,2.33,2.382,.538,.052,0x874730);
  B(2.262,.577,2.364,2.116,.071,.034,brass);
  B(2.262,.939,1.914,2.827,.08,.917,brass);
  B(2.262,.998,1.914,3.024,.127,1.098,0x76391f);
  B(2.021,1.074,1.939,1.174,.025,.637,0x14463d);
  B(1.97,1.103,1.94,.54,.033,.443,ivory,.184);
  B(2.462,1.1,1.943,.054,.045,.442,brass,.197);
  B(1.218,1.113,1.892,.417,.102,.55,ink,-.16);
  B(1.218,1.18,1.892,.276,.034,.367,0xc47036,-.16);
  // Brass banker's lamp with a green glass shade.
  p.cone(3.108,1.121,1.964,.132,.237,.116,brass);
  p.rod(3.108,1.407,1.964,.054,.501,brass);
  for(const dx of [-.326,.326])B(3.108+dx,1.684,1.944,.072,.212,.316,brass);
  B(3.108,1.69,1.944,.628,.212,.351,0x087051);
  B(3.108,1.58,1.944,.623,.074,.384,0xffcf71);
  for(const x of [1.562,3.04]){
   B(x,.354,3.047,.851,.348,.725,walnut);
   B(x,.572,3.041,.793,.157,.693,0xbe6930);
   B(x,.815,3.358,.96,.723,.19,0x743624);
   B(x,1.201,3.358,.967,.082,.206,oak);
   for(const s of [-1,1]){
    B(x+s*.413,.646,3.015,.15,.44,.658,0x954925);
    B(x+s*.413,.88,3.015,.155,.065,.668,oak);
   }
  }
 }
 function reception(p){
  const B=p.box;
  // Low waiting bench leaves an open path from the entrance across the floor.
  B(-1.84,.414,3.332,2.287,.493,.826,0x243d40);
  B(-1.84,.874,3.679,2.33,.641,.179,0x16615d);
  for(const x of [-2.364,-1.316])B(x,.685,3.238,.993,.18,.644,0x31887d);
  for(const x of [-2.945,-.735])B(x,.676,3.264,.169,.508,.716,0x185552);
  B(-1.764,.624,1.996,1.178,.107,.713,oak);
  for(const s of [-1,1])B(-1.764+s*.438,.392,1.996,.115,.451,.509,ink);
  B(-1.85,.722,1.981,.544,.089,.368,0x275073,.215);
  B(-1.85,.778,1.981,.404,.032,.246,ivory,.215);
  for(const [x,y,z] of [[-3.844,.166,3.288],[4.34,1.306,1.059],[-4.258,.166,.01]]){
   p.cone(x,y+.195,z,.256,.176,.39,0xc98957);
   p.rod(x,y+.398,z,.225,.035,0x4c3928);
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3+.23,h=i%2?.836:1.11;
    p.beam([x,y+.389,z],[x+Math.cos(a)*.329,y+h,z+Math.sin(a)*.329],.159,.15,[0x297358,0x509949,0x226149][i%3]);
   }
  }
 }
 function createInterior(T,light){
  const g=new T.Group(),p=parts(T,true);
  g.name="Investigation Annex · 01";g.userData.roleAnchors=ROLES;
  shell(p);technology(p);investigations(p);director(p);reception(p);
  g.add(p.mesh("Cutaway floor and three stations"));
  // All contact patches use the office's existing single instanced draw.
  light?.contacts(T,g,[
   ...Object.values(ROLES).map(({x,z,y})=>({x:x-.374,y:z-.289,w:.748,h:.58,elevation:y+.003})),
   {x:-4.306,y:-2.988,w:2.891,h:1.29,elevation:.178},
   {x:1.437,y:-2.16,w:2.729,h:1.201,elevation:.178},
   {x:.823,y:1.411,w:2.961,h:1.123,elevation:.181},
   ...[1.562,3.04].map(x=>({x:x-.494,y:2.66,w:.988,h:.802,elevation:.181})),
   {x:.754,y:-3.588,w:3.939,h:.79,elevation:.18},
   {x:4.011,y:.552,w:.624,h:2.648,elevation:.182},
   {x:-1.611,y:-3.408,w:1.042,h:.913,elevation:.18},
   {x:-2.991,y:2.896,w:2.304,h:.86,elevation:.17},
   {x:-2.336,y:1.646,w:1.198,h:.721,elevation:.17}
  ]);
  for(const [id,r] of Object.entries(ROLES))g.add(actor(T,id,r));
  return g;
 }
 return Object.freeze({parts,shell,createExterior,createInterior,EXTERIOR_SIZE,INTERIOR_SIZE,ROLES});
});
