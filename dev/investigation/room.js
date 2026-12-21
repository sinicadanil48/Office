(function(root){
 "use strict";
 const {parts,shell}=root.OfficeInvestigationModels;
 const {bounds,grid,door,catalog}=root.BranchPlan;
 const ink=0x192b40,brass=0xe1a657,blue=0x35628f,mint=0x54f1d4,paper=0xffedc9;
 const base=.166,turn=Math.PI/2;
 function location(o){
  const b=bounds(o);
  return {x:b.x*2+b.w-5,z:b.y*2+b.h-4,yaw:o.rot*turn};
 }
 function fixture(T,o){
  const p=parts(T),B=p.box,type=o.type,lead=type==="ceo",field=type==="security",lab=type==="lab_analyst"||type==="lab_forensics",forensics=type==="lab_forensics";
  if(type==="plant_palm"){
   p.cone(0,.256,0,.303,.216,.508,0xbd7449);
   p.rod(0,.472,0,.312,.093,brass);
   for(let i=0;i<9;i++){
    const a=i*2.4,h=i%2?1.37:1.04;
    const tip=[.26*Math.cos(a),h,.26*Math.sin(a)];
    p.beam([0,.447,0],tip,.153,.116,[0x1e745e,0x43984f,0x75b84f][i%3]);
    p.beam(tip,[tip[0]*1.56,h-.19,tip[2]*1.56],.158,.078,0x398054);
   }
  }else if(type==="lounge_sofa"){
   B(0,.238,0,3.71,.31,1.43,0x5d3831);
   B(0,.703,-.62,3.78,1.03,.337,0xae552e);
   for(const s of [-1,1]){
    B(s*1.719,.564,.116,.381,.631,1.32,0xbf673e);
    B(s*.757,.493,.15,1.459,.238,1.066,0xd78a50);
    B(s*.757,.917,-.419,1.459,.557,.221,0xd78a50);
    B(s*1.18,.806,-.189,.492,.39,.247,s===1?paper:0x217e7b,s*.18);
   }
  }else if(type==="server"){
   for(const s of [-1,1]){
    const x=s*.431;
    B(x,1.053,-.076,.812,2.066,1.223,ink);
    B(x,2.081,-.07,.826,.119,1.266,0x4c7182);
    for(let i=0;i<6;i++){
     B(x,.244+.303*i,.55,.697,.232,.085,0x395063);
     B(x-.092,.24+.303*i,.603,.402,.052,.028,i%3?mint:brass);
     B(x+.256,.24+.303*i,.603,.058,.067,.028,paper);
    }
   }
  }else{
   const top=lab?0x527278:lead?0xae6039:field?0xb89470:0x53758a,trim=forensics?0xbfa6ff:lead?brass:field?blue:mint;
   for(const s of [-1,1])B(s*.77,.452,-.29,.197,.9,.84,lead?0x6b3929:ink);
   B(0,.926,-.287,1.855,.121,1.057,top);
   B(0,.849,.211,1.79,.041,.039,trim);
   B(0,.55,-.614,1.521,.56,.105,lead?0x763b22:ink);
   B(.028,1.008,.026,.702,.037,.213,field||lead?paper:ink);
   if(field){
    B(0,1.57,-.758,1.771,1.123,.096,0x6a4228);
    B(0,1.57,-.687,1.629,.996,.058,0xd6af86);
    for(const [x,y] of [[-.503,1.738],[.367,1.703],[.011,1.327]]){
     B(x,y,-.645,.405,.335,.032,paper);
     B(x,y+.12,-.615,.071,.07,.046,0xc3402e);
     p.beam([x,y,-.612],[0,1.567,-.606],.033,.033,0xc3412e);
    }
    for(let i=0;i<3;i++)B(.574,1.035+i*.071,-.339,.462,.065,.451,[blue,paper,brass][i],i*.16);
   }else{
    for(const s of lead||forensics?[0]:[-1,1]){
     const x=s*.421;
     B(x,1.21,-.521,.076,.493,.083,ink);
     B(x,1.462,-.5,.79,.517,.097,ink);
     B(x,1.462,-.437,.701,.423,.042,lead?0x316782:0x146879);
     for(let j=0;j<3;j++)B(x-.077+(j%2)*.062,1.33+j*.112,-.408,.481-(j%2)*.124,.038,.019,j===2?paper:trim);
    }
    if(forensics){
     B(.608,1.093,.012,.444,.222,.385,0x293f4f);
     B(.608,1.222,.012,.389,.036,.311,0xbfa6ff);
     B(.674,1.082,.215,.105,.037,.019,0x69edcc);
     for(const z of [-.25,-.05,.15])B(-.606,1.034,z,.397,.077,.155,0xc0ccd6);
    }
    if(lead){
     p.rod(.69,1.024,-.345,.159,.059,brass);
     p.rod(.69,1.272,-.345,.041,.447,brass);
     p.cone(.69,1.528,-.345,.159,.25,.275,0xffc564);
     B(-.627,1.035,-.287,.397,.078,.457,0x923b26,-.18);
    }
   }
  }
  const mesh=p.mesh(type),at=location(o);
  mesh.rotation.y=at.yaw+(lead?Math.PI:0);mesh.position.set(at.x,base,at.z);mesh.userData.item=o;
  return mesh;
 }
 function employee(T,o,path){
  const group=new T.Group(),at=location(o),role=catalog[o.type].role;
  const tech=role==="analyst",lead=role==="lead",forensic=role==="forensics",lab=o.type==="lab_analyst"||forensic,side=lead?-1:1;
  const jacket=forensic?0x594279:lab?0xb4c7cd:tech?0x197379:lead?0x343354:0x315891,skin=tech?0xc98763:lead?0xe5b586:0xae6747;
  function joint(name,x,y,z,draw){
   const p=parts(T);draw(p.box,p);
   const m=p.mesh(name);m.position.set(x,y,z);group.add(m);return m;
  }
  joint("Jacket",0,.616,0,B=>{
   B(0,.26,0,.475,.564,.295,jacket);
   B(0,.02,0,.465,.098,.309,ink);
   B(0,.458,.155,.198,.172,.043,paper);
   B(0,.32,.18,.067,.329,.035,lead?0x992f2a:mint);
   B(-.155,.258,.156,.092,.106,.027,brass);
   if(tech)B(0,.408,-.163,.507,.283,.162,0x10515d);
  });
  const head=joint("Head",0,1.141,0,(B,p)=>{
   B(0,.183,.017,.377,.402,.353,skin);
   B(0,.355,-.013,.413,.18,.405,lead?0x5a4137:0x241d2b);
   B(0,.219,-.151,.398,.287,.136,ink);
   for(const s of [-1,1]){
    B(s*.096,.171,.2,.056,.052,.029,ink);
    if(tech)B(s*.212,.189,.011,.084,.211,.147,ink);
   }
   if(tech||forensic)B(0,.461,-.008,.46,.063,.102,ink);
   else if(!lead){
    p.rod(0,.425,0,.284,.146,blue);
    B(0,.374,.217,.396,.045,.23,ink);
    B(0,.44,.267,.085,.091,.023,brass);
   }else B(0,.302,-.257,.253,.243,.181,0x533e35);
  });
  const limbs=[-1,1].map(s=>{
   const arm=joint("Sleeve",s*.295,1.069,0,B=>{
    B(0,-.192,0,.145,.472,.166,jacket);
    B(0,-.417,.011,.149,.07,.175,tech?mint:paper);
    B(0,-.513,.024,.144,.139,.149,skin);
   });
   const leg=joint("Leg",s*.134,.614,0,B=>{
    B(0,-.27,0,.18,.54,.211,ink);
    B(0,-.545,.051,.197,.137,.312,0x211c29);
   });
   return {s,arm,leg};
  });
  group.name=role;group.userData.item=o;
  const end=new T.Vector3(Math.sin(at.yaw)*side*.583,base,Math.cos(at.yaw)*side*.583);
  end.x+=at.x;end.z+=at.z;
  const route=path.map(c=>new T.Vector3(c.x-4.5,base,c.z-3.5));
  route.push(end);group.position.copy(route[0]);
  let next=1,clock=0,phase=o.id*1.83;
  function step(dt,still){
   clock+=dt;
   if(still){next=route.length;group.position.copy(end);}
   if(next<route.length){
    const target=route[next],d=group.position.distanceTo(target);
    group.rotation.y=Math.atan2(target.x-group.position.x,target.z-group.position.z);
    if(d<=dt*2.45){group.position.copy(target);next++;}
    else group.position.lerp(target,dt*2.45/d);
   }
   const walk=next<route.length,stride=Math.sin(clock*10),rest=!still&&(clock+phase)%9>6.8;
   if(!walk)group.rotation.y=at.yaw+(side===1?Math.PI:0);
   head.rotation.y=walk?0:forensic?-.30+Math.sin(clock*1.12+phase)*.34:Math.sin(clock*1.9+phase)*(rest?.64:.13);
   head.rotation.x=walk?0:rest?-.08:.204+Math.cos(clock*3+phase)*.08;
   for(const {s,leg,arm} of limbs){
    leg.rotation.x=walk?s*stride*.504:0;
    arm.rotation.x=walk?-s*stride*.41:rest?-.16:forensic?-.94+s*Math.sin(clock*3.4+phase)*.33:-1.32+s*Math.sin(clock*(tech?11:5)+phase)*.128;
   }
  }
  step(0,false);
  return {group,step};
 }
 function create(T,light){
  const scene=new T.Scene(),p=parts(T,true);
  const sx=.955,sz=.945,ox=5*(1-sx),oz=4*(1-sz);
  shell(p,(x,y,z,w,d,c)=>p.tile(x*sx+ox,y,z*sz+oz,w*sx,d*sz,c));
  scene.add(p.mesh("Empty floor"));
  const labTrim=parts(T);
  labTrim.box(0,2.77,-3.695,3.8,.085,.043,0x9fe5db);
  labTrim.box(0,2.83,-3.697,.72,.034,.051,0xbfa6ff);
  const labLight=labTrim.mesh("Lab light band");labLight.visible=false;scene.add(labLight);
  const a=light.atmosphere(0,false);
  scene.add(new T.AmbientLight(a.ambient,a.ambientI),new T.HemisphereLight(0xdde9f5,0x35414b,.58));
  for(const [color,strength,x,y,z] of [[a.key,a.keyI,-9,18,11],[a.fill,a.fillI,12,9,-10]]){
   const sun=new T.DirectionalLight(color,strength);sun.position.set(x,y,z);scene.add(sun);
  }
  const camera=new T.OrthographicCamera(-7,7,5,-5,.1,80);
  camera.position.set(15,15,15);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  function fit(w,h,top,bottom){
   const unit=Math.max(13.14/w,10.3/Math.max(145,h-top-bottom));
   const mid=1.16+(top-bottom)*unit/2;
   Object.assign(camera,{left:-w*unit/2,right:w*unit/2,top:mid+h*unit/2,bottom:mid-h*unit/2});
   camera.updateProjectionMatrix();
  }
  const items=new T.Group(),preview=new T.Group();scene.add(items,preview);
  // The back walls and window reveals occupy the first fraction of a tile.
  for(const group of [items,preview]){
   group.scale.set(sx,1,sz);group.position.set(ox,0,oz);
  }
  const workers=[];
  function clear(group){
   group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose();}});
   group.clear();
  }
  function rebuild(layout,arrival,level=1){
   labLight.visible=level===2;clear(items);workers.length=0;
   const g=grid(layout);
   light.contacts(T,items,layout.map(o=>{
    const b=bounds(o);return {x:2*b.x-5,y:2*b.y-4,w:b.w*2,h:b.h*2,elevation:.171};
   }));
   for(const o of layout){
    items.add(fixture(T,o));
    if(!catalog[o.type].role)continue;
    const path=o.id===arrival?g.findPath(door,g.objects.get(o.id).entries):[];
    const worker=employee(T,o,path||[]);
    items.add(worker.group);workers.push(worker);
   }
  }
  function mark(o,valid){
   clear(preview);
   for(const child of items.children)child.visible=!o?.id||child.userData.item?.id!==o.id;
   if(!o)return;
   const ghost=fixture(T,o),b=bounds(o),at=location(o),tint=valid?0x35ffb9:0xff443c;
   ghost.material.transparent=true;ghost.material.opacity=.72;ghost.material.emissive.setHex(tint).multiplyScalar(.27);
   const tile=new T.Mesh(new T.PlaneGeometry(b.w*2-.04,b.h*2-.04),new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.59}));
   tile.rotation.x=-turn;tile.position.set(at.x,.198,at.z);preview.add(ghost,tile);
  }
  return {scene,camera,fit,items,rebuild,mark,workers};
 }
 root.BranchRoom={create,fixture};
})(globalThis);
