(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.OfficeInvestigationModels=api;
})(typeof globalThis==="object"?globalThis:this,function(){
 "use strict";
 const C={navy:0x233349,shadow:0x141f32,steel:0x566a7b,concrete:0x849da4,pale:0xb5c6c7,glass:0x39758c,lit:0x75b9bc,teal:0x5fd2c2,amber:0xe9bd77,neutral:0x859fe3,wood:0x806454,floor:0x596a76,trim:0x394b59,black:0x202c3b};
 const EXTERIOR_SIZE=Object.freeze({width:9,depth:7,height:7.6}),INTERIOR_SIZE=Object.freeze({width:10,depth:8,height:3.1});
 const ROLES=Object.freeze({analyst:Object.freeze({x:-2.75,y:.16,z:-.85,yaw:0,color:C.teal}),search:Object.freeze({x:2.55,y:.16,z:-.85,yaw:0,color:C.neutral}),lead:Object.freeze({x:2.45,y:.16,z:2.5,yaw:0,color:C.amber})});
 function parts(T){
  const pos=[],nor=[],col=[],matrix=new T.Matrix4(),v=new T.Vector3(),rgb=new T.Color(),origin=new T.Vector3(),axis=new T.Vector3(0,1,0),spin=new T.Quaternion(),scale=new T.Vector3(1,1,1);
  function put(g,x,y,z,color,ry=0){
   origin.set(x,y,z);spin.setFromAxisAngle(axis,ry);matrix.compose(origin,spin,scale);g.applyMatrix4(matrix);
   const src=g.index?g.toNonIndexed():g,p=src.getAttribute("position"),n=src.getAttribute("normal");rgb.setHex(color);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i);nor.push(v.x,v.y,v.z);col.push(rgb.r,rgb.g,rgb.b);}
   if(src!==g)src.dispose();g.dispose();
  }
  const box=(x,y,z,w,h,d,c,ry)=>put(new T.BoxGeometry(w,h,d),x,y,z,c,ry);
  const rod=(x,y,z,r,h,c,n=8)=>put(new T.CylinderGeometry(r,r,h,n),x,y,z,c);
  const tile=(x,y,z,w,d,c)=>put(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),x,y,z,c);
  function plate(points,x,y,z,c){const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();put(new T.ShapeGeometry(s),x,y,z,c);}
  function mesh(name){
   const geo=new T.BufferGeometry();
   for(const [key,value] of [["position",pos],["normal",nor],["color",col]])geo.setAttribute(key,new T.Float32BufferAttribute(value,3));
   geo.computeBoundingBox();geo.computeBoundingSphere();
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));m.name=name;return m;
  }
  return {box,rod,plate,tile,mesh};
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
 function actor(T,id,r){
  const g=new T.Group(),p=parts(T),B=p.box;
  const style={
   analyst:{skin:0xa86d50,hair:0x282534,coat:0x304b56,edge:0x446671,pants:0x263645,shirt:0x91c4c0,offset:0,turn:-.17},
   search:{skin:0xe0ac86,hair:0x514138,coat:0x3c465d,edge:0x5a6682,pants:0x30374c,shirt:0xa0abd1,offset:.12,turn:.24},
   lead:{skin:0xba8869,hair:0x534840,coat:0x2d394b,edge:0x526278,pants:0x273446,shirt:0xe9ddd0,offset:.02,turn:-.31}
  }[id];
  const {skin,hair,coat,edge,pants,shirt,offset}=style,shoe=0x1d2634;
  for(const s of [-1,1]){
   const x=s*(id==="search"?.17:.124),z=s*offset*.40;
   B(x,.267,z,.204,.405,.216,pants,s*.085);
   B(x,.063,z+.044,.217,.113,.319,shoe,s*.085);
   B(x,.013,z+.043,.22,.022,.323,C.shadow,s*.085);
  }
  B(0,.545,0,id==="search"?.51:.465,.164,.291,coat);
  B(0,.798,0,id==="search"?.536:.487,.449,.307,coat);
  B(0,1.049,0,.146,.114,.145,skin);
  B(0,1.164,.036,.306,.259,.26,skin);
  B(0,1.286,-.003,.329,.135,.282,hair);
  for(const s of [-1,1]){
   B(s*.155,1.158,.048,.045,.080,.067,skin);
   B(s*.068,1.188,.169,.050,.023,.012,shoe);
  }
  B(0,1.146,.173,.041,.045,.035,skin);
  B(0,1.098,.169,.064,.013,.012,0x844f40);
  B(0,.953,.158,.131,.118,.020,shirt);
  for(const s of [-1,1])p.plate([[s*.148,.052],[s*.049,.055],[s*.024,-.07],[s*.119,-.025]],0,.956,.180,edge);
  const arms=(s,reach,start=.328)=>{
   B(s*start,.867,.005,.143,.274,.177,coat,s*.10);
   B(s*start,reach?.741:.700,reach?.086:.015,.133,reach?.143:.221,reach?.267:.163,coat);
   B(s*start,reach?.737:.588,reach?.195:.025,.138,.079,.081,edge);
   B(s*start,reach?.739:.515,reach?.263:.034,.118,.093,.122,skin);
  };
  if(id==="analyst"){
   arms(-1,true,.300);arms(1,true,.300);
   for(const s of [-1,1]){
    B(s*.079,1.19,.183,.129,.072,.022,C.shadow);
    B(s*.079,1.19,.196,.091,.044,.010,0x75b9bc);
   }
   B(0,1.189,.192,.032,.015,.017,C.shadow);
   B(.038,.746,.336,.49,.075,.27,C.black);
   B(.038,.787,.334,.437,.012,.22,0x39758c);
   B(.038,.796,.285,.318,.009,.021,r.color);
   B(-.074,.796,.315,.094,.009,.016,C.pale);
  }else if(id==="search"){
   arms(-1,false,.352);arms(1,false,.352);
   B(0,1.305,-.014,.349,.112,.303,coat);
   B(0,1.266,.165,.298,.035,.163,edge);
   B(0,.656,.164,.491,.049,.032,C.shadow);
   B(-.116,.797,.162,.151,.116,.040,edge);
   B(.119,.796,.162,.154,.116,.040,edge);
   for(const s of [-1,1])B(s*.117,.822,.185,.148,.029,.015,r.color);
   B(-.29,.581,-.031,.176,.187,.273,C.black);
   B(-.355,.617,.022,.059,.112,.213,edge);
   B(.349,.481,.141,.205,.226,.083,0x88785f,.12);
   B(.349,.523,.188,.132,.029,.012,C.pale,.12);
  }else{
   arms(-1,false,.326);arms(1,true,.319);
   B(0,1.312,-.028,.324,.08,.271,hair,.08);
   B(.129,1.260,-.021,.091,.100,.193,hair);
   p.plate([[0,.074],[.032,.034],[.019,-.113],[0,-.140],[-.019,-.113],[-.032,.034]],0,.921,.189,r.color);
   for(const y of [.64,.712])B(0,y,.164,.029,.030,.023,C.pale);
   B(.309,.745,.326,.247,.199,.063,C.black,-.18);
   B(.306,.782,.362,.151,.015,.013,r.color,-.18);
  }
  const markX=id==="search"?.171:.152;
  B(markX,.905,.178,.10,.079,.033,C.shadow);
  p.plate([[-.036,-.018],[0,.025],[.036,-.018],[.021,-.018],[0,.007],[-.021,-.018]],markX,.905,.197,r.color);
  B(0,.846,-.164,.219,.035,.025,r.color);
  g.name="Investigation staff "+id;g.userData.role=id;g.position.set(r.x,r.y,r.z);g.rotation.y=r.yaw+style.turn;g.add(p.mesh("Uniform and body"));return g;
 }
 function createInterior(T,light){
  const g=new T.Group(),p=parts(T),B=p.box;
  const chalk=0xd6d2bd,grey=0x798d9c,gun=0x405466,green=0x52877a,walnut=0xb47a52,mat=0x667782;
  g.name="Investigation Annex · 01";g.userData.roleAnchors=ROLES;
  B(0,.08,0,10,.16,8,C.floor);
  B(0,.102,3.985,9.98,.125,.027,C.shadow);B(4.984,.102,0,.027,.125,7.99,C.shadow);
  // Non-overlapping planar cells; the narrow gaps show the contrasting grout below.
  p.tile(0,.162,0,9.98,7.98,0x637988);
  for(let z=0;z<8;z++)for(let x=0;x<10;x++)p.tile(x-4.5,.165,z-3.5,.96,.96,(x+z)%2?0x94a1a8:0x919da5);
  B(0,1.63,-3.85,10,2.93,.28,gun);B(-4.85,1.63,-.85,.29,2.93,6,gun);
  B(0,3.055,-3.845,9.99,.09,.31,C.concrete);B(-4.84,3.055,-.76,.31,.09,6.18,C.concrete);
  B(0,.49,-3.683,9.62,.66,.061,C.trim);B(-4.67,.49,-.85,.062,.66,5.78,C.trim);
  for(const x of [-4.16,-1.47,1.49,4.23])B(x,1.625,-3.66,.15,2.85,.11,C.steel);
  B(0,.93,-3.632,9.60,.073,.105,grey);B(-4.646,.93,-.85,.079,.073,5.78,grey);
  for(const x of [-2.84,2.89]){
   B(x,2.28,-3.666,2.19,1.08,.089,C.shadow);
   B(x,2.28,-3.612,2.005,.92,.032,0x80b4cb);
   B(x-.46,2.28,-3.588,.80,.85,.015,0xa9d4e1);
   B(x,2.28,-3.57,.052,1.01,.035,C.steel);
   B(x,1.741,-3.537,2.22,.064,.26,grey);
   B(x,2.87,-3.52,1.86,.072,.16,C.pale);
  }
  B(-4.691,2.14,-1.05,.062,1.38,2.64,C.shadow);
  B(-4.651,2.14,-1.05,.021,1.20,2.48,0x81bacb);
  for(const z of [-1.67,-1.05,-.43])B(-4.63,2.14,z,.031,1.20,.041,C.steel);
  B(-4.60,1.46,-1.05,.19,.063,2.64,grey);
  B(0,2.01,-3.653,1.34,1.29,.082,C.shadow);emblem(p,0,2.04,-3.609,.92);
  for(const [x,z,c] of [[-2.65,-2.16,C.teal],[2.55,-2.18,C.neutral],[2.48,1.77,C.amber]]){
   B(x,.180,z,3.43,.026,2.73,mat);
   B(x,.197,z+1.26,3.39,.012,.046,c);
  }
  for(const z of [.63,1.05,1.47,1.89,2.31,2.73,3.15])B(-.15,.172,z,.063,.010,.20,0x96a6a8);
  function desk(x,z,w,tone){
   B(x,.99,z,w,.12,.87,tone);B(x,1.057,z+.44,w,.028,.049,chalk);
   B(x,.57,z-.26,w-.29,.54,.11,C.trim);
   for(const a of [-1,1])B(x+a*(w*.5-.17),.57,z,.14,.82,.77,C.shadow);
  }
  function monitor(x,z,c){
   B(x,1.092,z,.37,.036,.25,C.shadow);B(x,1.20,z,.082,.23,.09,C.steel);
   B(x,1.455,z,.74,.43,.075,C.black);B(x,1.455,z+.046,.67,.359,.017,gun);
   B(x,1.556,z+.058,.58,.055,.009,c);
   for(let i=0;i<3;i++)B(x-.095+i*.077,1.44-i*.06,z+.058,.34-i*.07,.021,.009,i===1?chalk:c);
  }
  function benchChair(x,z,c){
   B(x,.58,z,.42,.099,.43,c);
   B(x,.77,z-.20,.42,.36,.078,c);
   B(x,.39,z,.076,.31,.077,C.shadow);
   B(x,.236,z,.45,.048,.075,C.shadow);B(x,.236,z,.075,.048,.42,C.shadow);
  }
  // IT station: cooling vents and matching instruments on one shared mesh.
  desk(-2.87,-2.32,2.48,0xdac7a6);
  monitor(-3.33,-2.45,C.teal);monitor(-2.48,-2.45,0x65ace2);
  B(-2.88,1.067,-2.07,.51,.025,.17,C.black);
  for(let i=0;i<3;i++)B(-3.054,1.083,-2.12+i*.045,.32,.007,.012,0x839fa9);
  B(-2.47,1.068,-2.08,.086,.029,.138,C.shadow);
  B(-1.26,.91,-3.14,.55,1.47,.53,C.shadow);
  for(let i=0;i<5;i++){
   B(-1.26,1.40-i*.217,-2.858,.45,.155,.029,C.steel);
   B(-1.4,1.40-i*.217,-2.838,.089,.030,.011,i%3?C.teal:C.amber);
   B(-1.20,1.39-i*.217,-2.838,.18,.018,.010,gun);
  }
  // Search station: trace board with a nonliteral map, numbered-color evidence files.
  desk(2.28,-2.20,2.29,walnut);
  for(let i=0;i<4;i++)B(1.70+i*.27,1.075,-2.27,.24,.046,.33,[C.neutral,C.pale,C.amber,C.teal][i],(i-1)*.14);
  B(3.55,.88,-3.16,1.08,1.43,.51,C.steel);
  for(let i=0;i<4;i++){B(3.55,.40+i*.33,-2.89,.96,.272,.049,grey);B(3.55,.445+i*.33,-2.859,.28,.041,.013,chalk);}
  B(3.18,1.73,-1.47,1.79,1.08,.095,C.shadow);
  B(3.18,1.73,-1.411,1.66,.95,.016,0x3e5766);
  for(const [x,y,w,c] of [[2.66,1.91,.37,C.neutral],[3.16,1.62,.46,C.teal],[3.71,1.95,.31,C.amber],[3.53,1.43,.38,chalk]]){
   B(x,y,-1.397,w,.135,.011,c);B(x,y-.04,-1.389,w*.58,.017,.007,C.shadow);
  }
  B(3.18,1.11,-1.50,.086,.25,.083,C.steel);
  // Lead station: warm desk, lamp, visitor seating and small archive console.
  desk(2.47,1.34,2.86,walnut);
  B(2.47,.645,.935,2.52,.493,.094,C.navy);
  B(2.47,.773,.878,2.34,.028,.018,C.amber);
  B(2.12,1.079,1.30,.58,.031,.33,mat,.2);B(2.12,1.101,1.30,.39,.015,.25,chalk,.2);
  B(3.02,1.091,1.53,.39,.055,.22,C.shadow,-.20);
  B(3.49,1.082,1.18,.32,.041,.26,mat);B(3.49,1.29,1.18,.067,.40,.067,C.steel);
  B(3.38,1.51,1.18,.34,.101,.21,C.amber);B(3.38,1.45,1.18,.23,.022,.16,chalk);
  benchChair(1.56,.31,0x75828a);benchChair(2.51,.31,0x75828a);
  B(4.38,.47,1.74,.61,.62,1.32,C.trim);
  B(4.38,.799,1.74,.64,.04,1.34,grey);
  for(const z of [1.32,1.72,2.12])B(4.30,.84,z,.32,.047,.29,z===1.72?C.amber:C.pale);
  // Reception nook: two low storage seats, distant from the workers and main aisle.
  B(-3.01,.45,2.85,2.42,.49,.79,C.shadow);
  B(-3.01,.735,2.85,2.24,.15,.73,green);
  B(-3.01,.92,3.18,2.42,.37,.18,0x587769);
  B(-3.01,.82,2.87,.045,.02,.69,mat);
  B(-3.47,.49,1.71,.89,.059,.48,walnut);
  for(const x of [-3.79,-3.16])B(x,.33,1.71,.08,.28,.34,C.steel);
  B(-3.48,.53,1.71,.46,.017,.19,chalk,-.13);
  for(const [x,z] of [[-.77,-3.18],[-4.32,2.94],[4.51,-.40]]){
   p.rod(x,.34,z,.216,.33,C.shadow,6);
   p.rod(x,.62,z,.148,.34,0x589583,6);p.rod(x+.12,.79,z,.137,.36,0x73a593,5);
  }
  g.add(p.mesh("Cutaway floor and three stations"));
  // Share the main office's soft contact shadows, sitting just above the mats and tile.
  light?.contacts(T,g,[
   ...Object.values(ROLES).map(({x,z})=>({x:x-.39,y:z-.29,w:.78,h:.61,elevation:.197})),
   {x:-4.12,y:-2.76,w:2.48,h:.92,elevation:.197},
   {x:1.13,y:-2.64,w:2.29,h:.92,elevation:.197},
   {x:1.04,y:.90,w:2.86,h:.92,elevation:.197},
   {x:-4.22,y:2.44,w:2.42,h:.82,elevation:.17},
   {x:-3.92,y:1.47,w:.89,h:.48,elevation:.17}
  ]);
  for(const [id,r] of Object.entries(ROLES))g.add(actor(T,id,r));
  return g;
 }
 return Object.freeze({createExterior,createInterior,EXTERIOR_SIZE,INTERIOR_SIZE,ROLES});
});
