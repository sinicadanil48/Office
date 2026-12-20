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
  function plate(points,x,y,z,c){const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();put(new T.ShapeGeometry(s),x,y,z,c);}
  function mesh(name){
   const geo=new T.BufferGeometry();
   for(const [key,value] of [["position",pos],["normal",nor],["color",col]])geo.setAttribute(key,new T.Float32BufferAttribute(value,3));
   geo.computeBoundingBox();geo.computeBoundingSphere();
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));m.name=name;return m;
  }
  return {box,rod,plate,mesh};
 }
 function emblem(p,x,y,z,s){
  const points=[[-.54,.48],[.54,.48],[.54,-.04],[0,-.55],[-.54,-.04]];
  p.plate(points.map(([a,b])=>[a*s,b*s]),x,y,z,C.concrete);
  p.plate(points.map(([a,b])=>[a*s*.82,b*s*.82]),x,y,z+.004,C.navy);
  p.plate([[-.24,-.1],[0,.21],[.24,-.1],[0,.01]].map(([a,b])=>[a*s,b*s]),x,y,z+.009,C.teal);
 }
 function createExterior(T){
  const g=new T.Group(),p=parts(T),B=p.box;g.name="Investigation Annex";
  B(0,.12,0,9,.24,7,C.concrete);B(0,.38,-.16,8.6,.28,6.42,C.shadow);
  B(0,2.1,-.28,8.1,3.35,5.72,C.navy);B(0,3.78,-.28,8.36,.25,5.90,C.concrete);
  B(-.79,4.78,-.52,5.9,1.82,5.0,C.shadow);B(-.79,5.71,-.52,6.14,.20,5.25,C.pale);
  B(-1.06,6.12,-.83,3.68,.64,2.93,C.navy);B(-1.06,6.49,-.83,3.84,.13,3.1,C.steel);
  B(.02,5.87,-1.34,.85,.23,.62,C.steel);B(-1.07,6.79,-.87,.5,.5,.5,C.steel);
  p.rod(-1.07,7.23,-.87,.045,.74,C.pale,6);B(-1.07,7.51,-.87,.28,.05,.05,C.amber);
  for(const z of [-3.165,2.605]){
   for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const x=-3.48+i*.995,y=.99+j*1.12;
    if(z>0&&j===0&&Math.abs(x)<1.17)continue;
    B(x,y,z,.72,.69,.07,(i+j)%5===0?C.lit:C.glass);B(x-.28,y,z+(z>0?.05:-.05),.04,.66,.03,C.shadow);
   }
  }
  for(const sx of [-1,1]){
   for(let j=0;j<2;j++)for(let i=0;i<5;i++)B(sx*4.07,1.06+j*1.1,-2.62+i*1.08,.075,.68,.78,(j+i)%4===0?C.lit:C.glass);
   B(sx*3.79,1.65,2.65,.24,2.98,.20,C.pale);
  }
  for(let i=0;i<6;i++)B(-3.13+i*.94,4.67,1.99,.64,.65,.065,i%3===0?C.lit:C.glass);
  B(0,.20,3.28,2.51,.13,.43,C.pale);B(0,.32,3.06,2.23,.12,.43,C.concrete);
  B(0,1.04,2.62,1.48,1.48,.10,C.shadow);
  for(const x of [-.38,.38]){B(x,1.06,2.68,.65,1.37,.045,C.glass);B(x*.34,.97,2.72,.09,.19,.05,C.pale);}
  for(const x of [-.98,.98])B(x,1.1,2.78,.17,1.58,.22,C.pale);
  B(0,1.92,2.89,2.45,.16,.85,C.pale);B(0,1.83,3.29,1.90,.047,.085,C.teal);
  B(0,2.89,2.64,1.51,1.28,.15,C.shadow);emblem(p,0,2.90,2.722,1.01);
  for(const x of [-3.38,3.38]){B(x,.39,3.02,1.11,.25,.52,C.trim);for(let i=-1;i<=1;i++)p.rod(x+i*.27,.59,3.02,.16,.22,0x44685e,6);}
  g.add(p.mesh("Annex architecture"));return g;
 }
 function actor(T,id,r){
  const g=new T.Group(),p=parts(T),B=p.box,L=C.black,H={analyst:0xa96f52,search:0xe6b28a,lead:0xb88461}[id];
  for(const side of [-1,1]){B(side*.132,.248,0,.231,.43,.239,C.navy);B(side*.132,.073,.06,.24,.14,.36,L);B(side*.315,.77,.025,.135,.38,.173,r.color);B(side*.315,.53,.065,.132,.125,.166,H);}
  B(0,.78,0,.50,.53,.30,r.color);B(0,.54,.008,.503,.085,.317,C.shadow);
  B(0,1.06,0,.16,.13,.16,H);B(0,1.237,.025,.36,.33,.31,H);B(0,1.414,-.019,.37,.11,.34,id==="lead"?0x65554d:L);
  B(.145,.89,.158,.08,.063,.029,id==="lead"?C.pale:C.amber);B(0,.74,.158,.037,.27,.021,C.shadow);
  for(const x of [-.086,.086])B(x,1.264,.185,.049,.022,.018,L);
  if(id==="analyst")for(const x of [-.11,.11]){B(x,1.27,.184,.146,.066,.029,C.steel);B(x,1.271,.202,.101,.038,.012,0x8cddff);}
  if(id==="search")B(0,1.428,-.02,.39,.066,.357,C.navy);
  if(id==="lead")B(0,.93,.165,.041,.117,.023,C.amber);
  g.name="Investigation staff "+id;g.userData.role=id;g.position.set(r.x,r.y,r.z);g.rotation.y=r.yaw;g.add(p.mesh("Uniform and body"));return g;
 }
 function createInterior(T){
  const g=new T.Group(),p=parts(T),B=p.box;g.name="Investigation Annex · 01";g.userData.roleAnchors=ROLES;
  B(0,.08,0,10,.16,8,C.floor);
  B(0,1.62,-3.85,10,2.96,.28,C.navy);B(-4.85,1.62,-.85,.29,2.96,6.0,C.navy);
  B(0,3.054,-3.845,9.99,.09,.31,C.concrete);B(-4.84,3.054,-.76,.31,.09,6.18,C.concrete);
  B(0,.49,-3.683,9.62,.68,.061,C.trim);B(-4.67,.49,-.85,.062,.68,5.78,C.trim);
  for(const x of [-3.3,0,3.35]){
   B(x,2.13,-3.688,1.93,1.16,.06,C.shadow);B(x,2.13,-3.642,1.78,1.014,.045,C.glass);
   B(x,2.13,-3.61,.046,1.014,.022,C.steel);B(x,1.61,-3.58,1.89,.044,.18,C.pale);
  }
  B(-4.67,2.21,-.94,.07,1.57,2.44,C.shadow);B(-4.61,2.21,-.94,.068,1.4,2.28,C.glass);
  for(const z of [-1.52,-.37])B(-4.567,2.21,z,.023,1.40,.035,C.steel);
  for(const [x,z,c] of [[-2.73,-1.98,C.teal],[2.55,-1.98,C.neutral],[2.65,1.83,C.amber]]){
   B(x,.173,z,3.38,.024,2.85,C.trim);B(x,.191,z-1.42,3.37,.013,.046,c);
  }
  B(-2,.17,2.74,2.38,.015,2.2,0x677985);B(-2,.18,3.49,2.17,.012,.055,C.pale);
  B(-2.87,.99,-2.31,2.64,.11,.91,C.steel);B(-2.87,1.05,-2.31,2.67,.036,.94,C.pale);
  for(const x of [-3.97,-1.76])B(x,.58,-2.32,.12,.80,.71,C.shadow);
  for(const x of [-3.47,-2.48]){B(x,1.18,-2.37,.24,.23,.19,C.shadow);B(x,1.48,-2.37,.85,.50,.082,C.black);B(x,1.48,-2.32,.75,.405,.015,C.glass);for(let i=0;i<3;i++)B(x-.07,1.56-i*.09,-2.302,.44-i*.06,.023,.013,i===0?C.teal:C.pale);}
  B(-1.38,.78,-3.16,.51,1.21,.50,C.shadow);for(let i=0;i<4;i++){B(-1.38,1.24-i*.22,-2.895,.43,.125,.018,C.steel);B(-1.49,1.24-i*.22,-2.878,.052,.045,.016,C.teal);}
  B(3.53,.84,-3.23,1.3,1.34,.50,C.steel);
  for(let i=0;i<4;i++){B(3.53,.37+i*.30,-2.967,1.16,.253,.057,C.concrete);B(3.53,.40+i*.30,-2.928,.31,.05,.049,C.black);}
  B(2.27,1.00,-2.08,2.32,.105,.95,C.wood);for(const x of [1.32,3.23])B(x,.57,-2.10,.14,.79,.78,C.shadow);
  for(let i=0;i<4;i++)B(1.72+i*.24,1.088,-2.16,.23,.046,.33,[C.neutral,C.pale,C.amber,C.teal][i],(i-1)*.14);
  B(0,1.55,-3.66,1.0,.90,.05,C.shadow);emblem(p,0,1.55,-3.626,.64);
  B(2.48,1.02,1.4,2.96,.14,1.02,C.wood);B(2.48,.65,1.05,2.83,.64,.14,C.navy);
  for(const x of [1.10,3.85])B(x,.60,1.40,.12,.82,.83,C.shadow);
  B(2.06,1.105,1.38,.53,.035,.32,C.pale,.3);B(3.0,1.109,1.56,.53,.051,.23,C.shadow,-.15);
  B(3.93,1.30,1.22,.11,.39,.11,C.steel);B(3.93,1.50,1.22,.34,.11,.30,C.amber);
  B(4.44,1.32,2.83,.65,2.32,.17,C.shadow);B(4.44,1.35,2.721,.54,1.91,.039,C.glass);
  for(let i=0;i<4;i++)B(-3.41+i*.24,1.05,-.27,.14,.031,.18,C.teal);
  for(const [x,z] of [[-.83,-3.22],[-4.34,2.94],[4.49,-.55]]){p.rod(x,.34,z,.22,.33,C.shadow,6);p.rod(x,.68,z,.183,.49,0x589583,6);p.rod(x+.12,.83,z,.131,.35,0x73a593,5);}
  g.add(p.mesh("Cutaway floor and three stations"));
  for(const [id,r] of Object.entries(ROLES))g.add(actor(T,id,r));
  return g;
 }
 return Object.freeze({createExterior,createInterior,EXTERIOR_SIZE,INTERIOR_SIZE,ROLES});
});
