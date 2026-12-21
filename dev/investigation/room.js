(function(root){
 "use strict";
 const {parts}=root.OfficeInvestigationModels;
 const {bounds,grid,door,catalog}=root.BranchPlan;
 const ink=0x192b40,brass=0xe1a657,blue=0x35628f,mint=0x54f1d4,paper=0xffedc9;
 const base=.166,turn=Math.PI/2,deskSeat=.70;
 const seatedRoles=new Set(["dispatch","logistician","strategist","controller"]);
 const workSide=type=>root.OfficeContacts.models[root.BranchPlan.model(type)]?.side||1;
 function location(o){
  const b=bounds(o);
  return {x:b.x*2+b.w-5,z:b.y*2+b.h-4,yaw:o.rot*turn};
 }
 function fixture(T,o){
  const p=parts(T),B=p.box,type=o.type,ops=type.startsWith("ops_"),hq=type.startsWith("hq_"),lead=type==="ceo",field=type==="security",lab=type.startsWith("lab_"),forensics=type==="lab_forensics",mapper=type==="lab_mapper",audit=type==="lab_auditor",materials=type==="expert_materials",restore=type==="expert_restore";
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
   const top=ops?0x4f706b:hq?0x734c40:materials?0x486873:restore?0x9c663a:lab?0x527278:lead?0xae6039:field?0xb89470:0x53758a,trim=materials?0x8fe7ee:restore?0xffcc88:mapper?0xe9a960:audit?0x8dd3ff:forensics?0xbfa6ff:lead?brass:field?blue:mint;
   for(const s of [-1,1])B(s*.77,.452,-.29,.197,.9,.84,lead?0x6b3929:ink);
   B(0,.926,-.287,1.855,.121,1.057,top);
   B(0,.849,.211,1.79,.041,.039,trim);
   B(0,.55,-.614,1.521,.56,.105,lead?0x763b22:ink);
   B(.028,1.008,.026,.702,.037,.213,field||lead?paper:ink);
   if(type==="ops_dispatch"){
    // Wide, shallow console with status mosaic above the operator's surface.
    B(0,1.091,-.592,1.76,.207,.307,0x243b45);
    B(0,1.212,-.52,1.63,.036,.217,0x416970);
    for(const k of [-1,0,1]){
     const x=k*.535,z=k===0?-.63:-.54;
     B(x,1.447,z,.51,.459,.093,0x192f3b,k*-.18);
     B(x,1.448,z+.058,.411,.354,.022,0x1e4c59,k*-.18);
     for(const j of [0,1,2,3]){
      const xx=x-.129+j*.084;
      B(xx,1.328+(.018*j),z+.083,.055,.067+.04*j,.023,j===2?0xf9bd71:0x7de0be);
     }
    }
    for(const x of [-.68,-.58,-.48,.47,.59,.71])B(x,1.022,-.033,.061,.022,.12,0x8de2cc);
   }else if(type==="ops_logistics"){
    // A vertical dispatch board alongside a horizontal map lightbox.
    B(.461,1.129,-.65,.105,.27,.12,0x273b4d);
    B(.45,1.526,-.66,.714,.711,.074,0x253d4d);
    B(.45,1.532,-.615,.623,.60,.029,0x658893);
    for(const i of [0,1,2]){
     for(const j of [0,1]){
      const x=.296+j*.30,y=1.35+i*.175;
      B(x,y,-.592,.24,.125,.014,j?0xebd4a9:0xb6d5dc);
      B(x,y-.03,-.58,.16,.017,.012,j?0x9b775a:0x486878);
     }
    }
    B(-.426,1.029,-.345,.789,.097,.642,0x273e51);
    B(-.426,1.084,-.346,.706,.021,.546,0x386883);
    p.beam([-.71,1.103,-.478],[-.25,1.103,-.318],.022,.013,0x9debd9);
    p.beam([-.25,1.103,-.318],[-.12,1.103,-.179],.022,.013,0x9debd9);
    for(const [x,z] of [[-.71,-.478],[-.25,-.318],[-.12,-.179]])p.rod(x,1.109,z,.069,.022,0xecc38b);
   }else if(type==="hq_strategist"){
    // Strategy desk: warm hardware, a portrait screen and a physical planning board.
    B(-.572,1.203,-.538,.076,.415,.103,0x76614c);
    B(-.566,1.477,-.56,.471,.665,.096,0x514333);
    B(-.566,1.47,-.502,.375,.561,.025,0x244557);
    for(const i of [0,1,2,3])B(-.64,1.279+i*.107,-.481,.171+(i%2)*.067,.03,.021,i===2?0xe0b675:0x9dc6cb);
    B(.367,1.041,-.329,.862,.095,.651,0x594d43);
    B(.367,1.095,-.327,.784,.02,.58,0xb7af8d);
    for(const x of [.095,.294,.493,.675])B(x,1.109,-.327,.014,.014,.53,0x777960);
    for(const z of [-.52,-.324,-.115])B(.367,1.112,z,.74,.012,.014,0x777960);
    for(const [x,z,c] of [[.13,-.41,brass],[.36,-.28,0x8e564a],[.59,-.48,0x4d786d],[.64,-.15,0x4d786d]])p.rod(x,1.15,z,.075,.069,c);
   }else if(type==="hq_controller"){
    // Curator: filing credenza, stacked folios and a brass task lamp instead of a display wall.
    B(.53,.482,-.36,.659,.869,.906,0x5d4035);
    for(const y of [.23,.458,.68]){
     B(.53,y,.106,.61,.176,.052,0x9b7053);
     B(.53,y,.14,.192,.032,.026,brass);
    }
    for(const i of [0,1,2])B(.54,1.024+i*.086,-.388,.60,.08,.426,[0x418485,0xe2caa3,0xa76552][i],i*.105);
    B(-.61,1.019,-.51,.313,.068,.28,0x876951);
    p.beam([-.61,1.043,-.51],[-.625,1.501,-.55],.039,.044,brass);
    p.beam([-.625,1.501,-.55],[-.35,1.666,-.332],.039,.044,brass);
    p.cone(-.34,1.57,-.314,.192,.111,.171,0x8a6240);
    p.rod(-.34,1.491,-.314,.194,.026,0xffe6af);
    B(-.332,1.009,-.296,.424,.032,.473,0xe4cf9f,-.21);
   }else if(field){
    B(0,1.57,-.758,1.771,1.123,.096,0x6a4228);
    B(0,1.57,-.687,1.629,.996,.058,0xd6af86);
    for(const [x,y] of [[-.503,1.738],[.367,1.703],[.011,1.327]]){
     B(x,y,-.645,.405,.335,.032,paper);
     B(x,y+.12,-.615,.071,.07,.046,0xc3402e);
     p.beam([x,y,-.612],[0,1.567,-.606],.033,.033,0xc3412e);
    }
    for(let i=0;i<3;i++)B(.574,1.035+i*.071,-.339,.462,.065,.451,[blue,paper,brass][i],i*.16);
   }else{
    for(const s of mapper||materials||restore?[]:lead||forensics||audit?[0]:[-1,1]){
     const x=s*.421;
     B(x,1.21,-.521,.076,.493,.083,ink);
     B(x,1.462,-.5,.79,.517,.097,ink);
     B(x,1.462,-.437,.701,.423,.042,lead?0x316782:0x146879);
     for(let j=0;j<3;j++)B(x-.077+(j%2)*.062,1.33+j*.112,-.408,.481-(j%2)*.124,.038,.019,j===2?paper:trim);
    }
    if(mapper){
     B(0,1.055,-.26,1.41,.092,.66,0x263e50);
     B(0,1.107,-.26,1.30,.020,.56,0x286280);
     for(const z of [-.47,-.28,-.09])B(0,1.121,z,1.24,.012,.024,0x5bc3c4);
     for(const x of [-.48,-.17,.12,.43])B(x,1.124,-.26,.025,.013,.51,0xe7d287);
     B(-.19,1.139,-.16,.47,.018,.036,0xe9a960,.35);
    }
    if(audit){
     for(let i=0;i<4;i++){B(.57,1.06+i*.059,-.37,.46,.046,.53,i%2?0xaac6da:0xd9c699,i*.08);B(.57,1.06+i*.059,-.095,.34,.023,.032,0x3492ac);}
     B(-.57,1.117,-.31,.38,.20,.32,0x455b70);
     B(-.57,1.226,-.31,.265,.022,.23,0x8dd3ff);
    }
    if(forensics){
     B(.608,1.093,.012,.444,.222,.385,0x293f4f);
     B(.608,1.222,.012,.389,.036,.311,0xbfa6ff);
     B(.674,1.082,.215,.105,.037,.019,0x69edcc);
     for(const z of [-.25,-.05,.15])B(-.606,1.034,z,.397,.077,.155,0xc0ccd6);
    }
    if(materials){
     B(-.40,1.04,-.30,.67,.085,.42,0x203644);
     B(-.60,1.32,-.44,.115,.50,.135,0xb4dae0);
     p.beam([-.60,1.48,-.44],[-.26,1.48,-.26],.10,.10,0x96bac3);
     p.rod(-.28,1.37,-.27,.106,.19,ink);
     p.rod(-.28,1.267,-.27,.076,.065,0xa4eff7);
     for(const [i,c] of [0xffffff,0xaaa88e,0xb27256].entries()){
      const x=.25+i*.244;B(x,1.034,-.22,.195,.055,.37,0x283942);
      B(x,1.073,-.23,.158,.024,.30,c);
     }
    }
    if(restore){
     B(-.20,1.033,-.18,1.15,.048,.59,0x476253);
     B(-.235,1.064,-.19,.57,.014,.39,0xe9d5a5,-.15);
     for(let i=0;i<5;i++)B(-.23,1.075,-.30+i*.056,.40,.003,.012,0x766e5a,-.15);
     B(.62,1.07,-.39,.38,.07,.27,0x503b32);
     p.beam([.62,1.07,-.39],[.65,1.53,-.42],.047,.047,0xe9a75b);
     p.beam([.65,1.53,-.42],[.34,1.52,-.30],.048,.048,0xe9a75b);
     B(.28,1.49,-.29,.37,.09,.19,0xe9a75b);
     B(.28,1.437,-.29,.29,.015,.14,0xffe6b2);
    }
    if(lead){
     p.rod(.69,1.024,-.345,.159,.059,brass);
     p.rod(.69,1.272,-.345,.041,.447,brass);
     p.cone(.69,1.528,-.345,.159,.25,.275,0xffc564);
     B(-.627,1.035,-.287,.397,.078,.457,0x923b26,-.18);
    }
   }
  }
  if(ops||hq){
   const chair=type==="hq_strategist"||type==="hq_controller"?0x5e493a:0x274551;
   B(0,.503,deskSeat,.492,.109,.463,chair);
   B(0,.699,deskSeat+.192,.457,.393,.084,chair);
   p.rod(0,.291,deskSeat,.067,.328,ink);
   for(const a of [0,1.2566,2.5133,3.7699,5.0265]){
    const x=Math.sin(a)*.20,z=Math.cos(a)*.20;
    p.beam([0,.146,deskSeat],[x,.101,deskSeat+z],.039,.042,ink);
    p.rod(x,.065,deskSeat+z,.052,.051,0x29343b,5);
   }
  }
  const mesh=p.mesh(type);
  placeFixture(mesh,o);return mesh;
 }
 function placeFixture(mesh,o){
  const at=location(o);
  mesh.rotation.y=at.yaw+(workSide(o.type)<0?Math.PI:0);
  mesh.position.set(at.x,base,at.z);
  mesh.userData.item=o;
 }
 function employee(T,o,path){
  const group=new T.Group(),role=catalog[o.type].role;
  let at=location(o);
  const tech=role==="analyst",lead=role==="lead",forensic=role==="forensics",mapper=role==="mapper",audit=role==="auditor",materials=role==="materials",restore=role==="restore",lab=o.type.startsWith("lab_"),side=workSide(o.type),seated=seatedRoles.has(role);
  const jacket=role==="dispatch"?0x227e73:role==="logistician"?0x3e6680:role==="strategist"?0x6a3b43:role==="controller"?0x795742:materials?0x59748b:restore?0xa36939:mapper?0x965229:audit?0x207680:forensic?0x594279:lab?0xb4c7cd:tech?0x197379:lead?0x343354:0x315891,skin=tech?0xc98763:lead?0xe5b586:0xae6747;
  function joint(name,x,y,z,draw){
   const p=parts(T);draw(p.box,p);
   const m=p.mesh(name);m.position.set(x,y,z);group.add(m);return m;
  }
  const torso=joint("Jacket",0,.616,0,B=>{
   B(0,.26,0,.475,.564,.295,jacket);
   B(0,.02,0,.465,.098,.309,ink);
   B(0,.458,.155,.198,.172,.043,paper);
   B(0,.32,.18,.067,.329,.035,lead?0x992f2a:mint);
   B(-.155,.258,.156,.092,.106,.027,brass);
   if(tech)B(0,.408,-.163,.507,.283,.162,0x10515d);
  });
  const rank=root.BranchPlan.tier(o);
  const badge=rank>1?joint("Qualification badge",0,.616,0,B=>{
   B(.16,.422,.165,.116,.075,.026,rank===3?0x845d31:0x264f56);
   for(let i=0;i<rank-1;i++)B(.16,.414+i*.023,.182,.081,.013,.012,rank===3?0xffd98b:0xadf1cf);
  }):null;
  const head=joint("Head",0,1.141,0,(B,p)=>{
   B(0,.183,.017,.377,.402,.353,skin);
   B(0,.355,-.013,.413,.18,.405,lead?0x5a4137:0x241d2b);
   B(0,.219,-.151,.398,.287,.136,ink);
   for(const s of [-1,1]){
    B(s*.096,.171,.2,.056,.052,.029,ink);
    if(tech)B(s*.212,.189,.011,.084,.211,.147,ink);
   }
   if(materials){B(0,.191,.214,.39,.084,.06,0x8de4e4);B(-.18,.169,.207,.072,.088,.07,0x476778);}
   else if(restore){B(0,.379,-.043,.417,.14,.366,0x70422b);B(.136,.161,.218,.153,.045,.041,0xcac9a7);}
   else if(mapper){B(0,.465,-.02,.424,.093,.37,0x704024);B(.14,.418,.105,.17,.073,.19,0xe9a960);}
   else if(audit){B(0,.184,.21,.33,.079,.065,0x193951);B(0,.339,-.024,.37,.11,.34,0x714b3e);}
   else if(tech||forensic)B(0,.461,-.008,.46,.063,.102,ink);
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
    B(0,seated?-.142:-.27,0,.18,seated?.284:.54,.211,ink);
    if(!seated)B(0,-.545,.051,.197,.137,.312,0x211c29);
   });
   let shin=null;
   if(seated){
    shin=joint("Shin",0,0,0,B=>{
     B(0,-.14,0,.174,.307,.192,ink);
     B(0,-.298,.043,.197,.105,.28,0x211c29);
    });
    shin.position.set(0,-.263,0);leg.add(shin);
   }
   return {s,arm,leg,shin};
  });
  group.name=role;group.userData.item=o;
  const end=new T.Vector3(),phase=o.id*1.83;
  const cell=p=>({x:Math.floor(p.x+5),z:Math.floor(p.z+4)});
  const vectors=path=>path.map(c=>new T.Vector3(c.x-4.5,base,c.z-3.5));
  const local=(x,z)=>new T.Vector3(at.x+Math.cos(at.yaw)*x+Math.sin(at.yaw)*z,base,at.z-Math.sin(at.yaw)*x+Math.cos(at.yaw)*z);
  function updateEnd(){
   end.copy(local(0,side*(seated?deskSeat:.583)));
  }
  function toDesk(path){
   const points=vectors(path);
   if(seated&&points.length){
    const l=points.at(-1),dx=l.x-at.x,dz=l.z-at.z;
    const edge=(dx*Math.cos(at.yaw)-dz*Math.sin(at.yaw))>=0?1:-1;
    points.push(local(edge*.52,side*1.04),local(edge*.52,side*deskSeat));
   }
   points.push(end.clone());return points;
  }
  const heading=at=>at.yaw+(side===1?Math.PI:0);
  updateEnd();
  let route=toDesk(path),next=1,clock=0,marker=null,sit=seated&&route.length===1?1:0;
  group.position.copy(route[0]);group.rotation.y=heading(at);
  function update(item,grid,placementChanged){
   group.userData.item=item;
   const walking=next<route.length;
   if(!placementChanged&&(!walking||route.slice(next,-(seated?3:1)).every(p=>grid.getCell(cell(p))?.isWalkable)
     &&grid.getCell(cell(group.position))?.isWalkable))return;
   const goal=grid.objects.get(item.id)?.entries||[];
   const current=cell(group.position);
   const nearby=[current,...[-1,0,1].flatMap(dx=>[-1,0,1].filter(dz=>dx!==0||dz!==0).map(dz=>({x:current.x+dx,z:current.z+dz})))];
   nearby.sort((a,b)=>Math.hypot(a.x-4.5-group.position.x,a.z-3.5-group.position.z)-Math.hypot(b.x-4.5-group.position.x,b.z-3.5-group.position.z));
   const reroute=[...nearby,door].map(p=>grid.findPath(p,goal)).find(Boolean);
   at=location(item);updateEnd();
   if(reroute){route=toDesk(reroute);next=0;}
   else{route=[end.clone()];next=1;group.position.copy(end);}
  }
  function markAssignment(assigned){
   if(assigned&&!marker){
    marker=new T.Mesh(new T.RingGeometry(.39,.50,16),new T.MeshBasicMaterial({color:0xf8d78e,side:T.DoubleSide}));
    marker.rotation.x=-turn;marker.position.y=.018;marker.name="Assigned to case";group.add(marker);
   }
   if(marker)marker.visible=assigned;
  }
  function step(dt,still){
   clock+=dt;
   if(still){next=route.length;group.position.copy(end);sit=seated?1:0;}
   const leaving=seated&&next<route.length&&sit>0;
   if(leaving)sit=Math.max(0,sit-dt*3.1);
   if(!leaving&&next<route.length&&dt>0){
    let credit=dt*2.45;
    while(credit>1e-6&&next<route.length){
     const target=route[next],d=group.position.distanceTo(target);
     if(d>1e-6)group.rotation.y=Math.atan2(target.x-group.position.x,target.z-group.position.z);
     if(d<=credit){group.position.copy(target);next++;credit-=d;}
     else{group.position.lerp(target,credit/d);credit=0;}
    }
   }
   const walk=next<route.length,stride=Math.sin(clock*10),rest=!still&&(clock+phase)%9>6.8;
   if(!walk){
    const goal=heading(at),error=Math.atan2(Math.sin(goal-group.rotation.y),Math.cos(goal-group.rotation.y));
    group.rotation.y=still||!seated?goal:group.rotation.y+error*Math.min(1,dt*11);
    if(seated&&!still&&Math.abs(error)<.13)sit=Math.min(1,sit+dt*2.8);
   }
   if(seated){
    const settle=sit*sit*(3-2*sit),focus=settle*(still?0:1);
    const t=clock+phase,low=.038*settle,dispatch=role==="dispatch",logistics=role==="logistician",strategy=role==="strategist";
    torso.position.y=.616-low;if(badge)badge.position.y=torso.position.y;head.position.y=1.141-low;
    head.rotation.y=focus*(dispatch?.40*Math.sin(t*1.24):logistics?.24+.29*Math.sin(t*1.38):strategy?-.27+.15*Math.sin(t*1.28):.27+.31*Math.sin(t*1.62));
    head.rotation.x=settle*(dispatch?.12:logistics?.27:strategy?.36:.28)+focus*.07*Math.sin(t*2.2);
    for(const {s,leg,arm,shin} of limbs){
     leg.rotation.x=walk&&!leaving?s*stride*.50:-1.42*settle;
     shin.rotation.x=walk&&!leaving?Math.max(0,-s*stride*.32):1.46*settle;
     leg.position.y=.614-.044*settle;
     arm.position.y=1.069-low;
     const reach=dispatch?1.38+.10*Math.sin(t*13+s):logistics?(s===1?1.20+.22*Math.sin(t*3.6):1.28):
      strategy?(s===-1?1.37+.20*Math.sin(t*2.1):1.13):s===1?1.27+.18*Math.sin(t*5):1.30+.09*Math.sin(t*3);
     arm.rotation.x=walk&&!leaving?-s*stride*.41:-settle*(still?1.23:reach);
     arm.rotation.z=focus*(strategy?s*.09+.06*Math.sin(t*2.1):logistics&&s===1?.10*Math.cos(t*3.6):0);
    }
    return;
   }
   head.rotation.y=walk?0:mapper?.44*Math.sin(clock*1.14+phase):audit?-.24+Math.sin(clock*2+phase)*.22:forensic?-.30+Math.sin(clock*1.12+phase)*.34:Math.sin(clock*1.9+phase)*(rest?.64:.13);
   head.rotation.x=walk?0:rest?-.08:.204+Math.cos(clock*3+phase)*.08;
   for(const {s,leg,arm} of limbs){
    leg.rotation.x=walk?s*stride*.504:0;
    arm.rotation.x=walk?-s*stride*.41:rest?-.16:materials?-1.08+Math.sin(clock*3.1+phase+s)*.21:restore?-1.31+Math.sin(clock*4.8+phase+s)*.18:mapper?-1.40+s*Math.sin(clock*2.7+phase)*.32:audit?s===1?-.7+Math.sin(clock*4+phase)*.38:-1.19:forensic?-.94+s*Math.sin(clock*3.4+phase)*.33:-1.32+s*Math.sin(clock*(tech?11:5)+phase)*.128;
   }
  }
  step(0,false);
  return {group,step,update,markAssignment,walking:()=>next<route.length};
 }
 function laboratory(T,tile){
  const p=parts(T,true),B=p.box;
  B(0,.08,0,10,.16,8,0x263345);
  tile(p,0,.162,0,9.98,7.98,0x152636);
  for(let z=0;z<8;z++)for(let x=0;x<10;x++)
   tile(p,x-4.5,.165,z-3.5,.965,.965,(x+z)%2?0x536d78:0x496477);
  for(const z of [-3.02,3.51])tile(p,0,.171,z,9.25,.04,0x8ddac9);
  for(const x of [-4.25,4.35])tile(p,x,.171,0,.04,6.65,0x8ddac9);
  B(0,1.58,-3.87,10,2.84,.22,0x314453);
  B(-4.87,1.58,0,.22,2.84,8,0x3e5361);
  B(0,3,-3.85,10,.16,.28,0x98b5b8);
  B(-4.85,3,0,.29,.16,8,0x98b5b8);
  B(0,.34,-3.72,9.55,.29,.13,0x172b3e);
  for(let i=0;i<5;i++){
   const x=-3.76+i*1.88;
   B(x,1.7,-3.72,1.71,2.14,.11,0x1e3447);
   B(x,1.86,-3.658,1.54,1.48,.04,i%2?0x548898:0x669ba4);
   B(x,1.24,-3.63,1.52,.23,.04,0x3b667b);
   B(x,2.59,-3.63,1.54,.034,.05,i===2?0xb8a5ff:0x81edcf);
  }
  for(const z of [-2.64,-1.23,.16,2.64,3.55]){
   B(-4.71,1.58,z,.09,2.34,.71,0x7d969c);
   B(-4.644,2.55,z,.045,.02,.57,0xa9d9cf);
  }
  // Internal elevator at the same logical spawn as the old lobby; no street door.
  B(-4.685,1.24,1.50,.176,2.12,1.78,0x283b53);
  for(const side of [-1,1]){
   B(-4.586,1.23,1.50+side*.36,.065,1.92,.687,side>0?0x758e9c:0x87a5ac);
   B(-4.52,1.22,1.50+side*.78,.10,2,.095,0xb3cad0);
  }
  B(-4.52,.212,1.50,.16,.10,1.75,0x99a9b0);
  B(-4.52,2.31,1.50,.10,.16,1.70,0xb3cad0);
  B(-4.55,2.50,1.50,.16,.14,.58,0x162739);
  B(-4.46,2.50,1.50,.018,.036,.30,0x79f5d6);
  B(-4.62,1.23,2.49,.14,.42,.14,0x152b40);
  B(-4.54,1.27,2.49,.026,.072,.077,0xa9fae2);
  tile(p,-4.08,.17,1.5,.65,1.57,0x708495);
  // Cutaway suspended strips leave the work surface open to the isometric camera.
  for(const x of [-2.62,2.62]){
   B(x,2.84,-3.31,3.74,.07,.29,0x253a4e);
   B(x,2.799,-3.29,3.61,.024,.20,0xa0e8e0);
  }
  return p.mesh("Laboratory shell · internal elevator");
 }
 function expertise(T,tile){
  const p=parts(T,true),B=p.box;
  B(0,.08,0,10,.16,8,0x423930);
  for(let z=0;z<8;z++)for(let x=0;x<10;x++)
   tile(p,x-4.5,.165,z-3.5,.965,.965,[0x826957,0x806253,0x8a6c58][(3*x+z+x*z)%3]);
  for(const z of [-3.24,3.54])tile(p,0,.170,z,9.16,.037,0xe4b073);
  B(0,1.52,-3.85,10,2.7,.24,0x463c3b);
  B(-4.86,1.52,0,.28,2.7,8,0x55453d);
  B(0,2.93,-3.84,10,.16,.29,0xa17e60);
  B(-4.85,2.93,0,.29,.16,8,0xa17e60);
  for(const x of [-3.76,-1.89,0,1.89,3.76]){
   B(x,1.67,-3.69,1.75,2.22,.10,0x725440);
   B(x,1.74,-3.62,1.53,1.60,.05,0x33474b);
   for(const y of [1.01,1.59,2.17]){
    B(x,y,-3.55,1.52,.045,.08,0xcea16a);
    for(let i=0;i<4;i++){const bx=x-.52+.34*i;B(bx,y+.16,-3.567,.23,.265,.043,i%2?0xa68b70:0x817e70);B(bx,y+.185,-3.541,.15,.037,.006,0xdac6a0);}
   }
   B(x,2.61,-3.6,1.3,.063,.17,0xf1ba75);
  }
  for(const z of [-2.7,-1.42,-.15,3.12]){
   B(-4.68,1.55,z,.10,2.22,.88,0x754f37);
   for(const y of [.7,1.28,1.86,2.4])B(-4.614,y,z,.030,.04,.74,0xa4784f);
  }
  B(-4.68,1.24,1.5,.175,2.16,1.77,0x483a35);
  for(const sign of [-1,1]){
   B(-4.586,1.226,1.5+sign*.363,.064,1.96,.687,sign>0?0x8c8274:0x9b8e7c);
   B(-4.52,1.24,1.5+sign*.79,.10,2.08,.09,0xd9b080);
  }
  B(-4.52,.23,1.5,.16,.09,1.75,0xb5987a);
  B(-4.52,2.31,1.5,.10,.15,1.68,0xd9b080);
  B(-4.53,2.50,1.50,.09,.145,.57,0x344447);
  B(-4.48,2.50,1.50,.015,.038,.31,0xffd29b);
  tile(p,-4.08,.170,1.5,.66,1.56,0xaa8765);
  return p.mesh("Expertise shell · archive and internal elevator");
 }
 function upperOffice(T,tile,executive){
  const p=parts(T,true),B=p.box;
  const core=executive?0x182b39:0x172935, stone=executive?0xb3a38b:0x627784;
  const bronze=executive?0xaf8b52:0x678794, glow=executive?0xf9dba7:0x86dfd3;
  const walnut=0x5e4936, blue=0x24414f, glass=0x496b7d, graphite=0x263942;
  const back=(x,y,w,h,d,c,z=-3.83)=>B(x,y,z,w,h,d,c);
  const side=(z,y,w,h,d,c,x=-4.85)=>B(x,y,z,d,h,w,c);
  // Raised structural base, recessed expansion seams, and a continuous metal reveal.
  B(0,.068,0,10,.137,8,core);
  B(0,.139,0,9.98,.036,7.98,bronze);
  if(executive){
   const woods=[0x756147,0x806950,0x79654c,0x887358,0x7d694f,0x7a664e];
   for(let z=0;z<16;z++){
    const shift=(z%3)*.95;
    for(let i=-1;i<4;i++){
     const start=Math.max(-4.99,-5+i*3.23+shift),end=Math.min(4.99,-5+(i+1)*3.23+shift);
     if(end-start>.025)tile(p,(start+end)/2,.165,z*.5-3.75,end-start-.014,.489,woods[(z*7+(i+1)*5)%woods.length]);
    }
   }
   for(const z of [-3.53,3.54])B(.12,.168,z,9.21,.014,.026,0xa18a62);
  }else{
   const slabs=[0x4a5e67,0x4e626a,0x50646c,0x4c6069];
   for(let z=0;z<8;z++)for(let x=0;x<10;x++)
    tile(p,x-4.5,.165,z-3.5,.991,.991,slabs[(x*13+z*7+x*z*3)%4]);
   for(const z of [-3.54,-3.39])B(0,.169,z,8.96,.014,.026,0x659b95);
  }
  for(const s of [-1,1]){
   B(0,.171,s*3.93,9.87,.016,.075,bronze);
   B(s*4.94,.171,0,.074,.016,7.83,bronze);
  }
  // These are perimeter architectural elements, not furniture, so the grid stays fully buildable.
  B(0,.255,-3.884,9.86,.18,.138,core);
  side(-.85,.255,6.1,.18,.138,core,-4.89);
  const liftZ=1.5;
  side(liftZ,1.49,2.1,2.65,.255,executive?walnut:graphite,-4.88);
  side(liftZ,1.23,1.53,2.08,.12,core,-4.734);
  for(const sign of [-1,1]){
   side(liftZ+sign*.358,1.224,.692,1.997,.035,executive?0x58656a:0x476778,-4.655);
   side(liftZ+sign*.765,1.236,.091,2.2,.14,bronze,-4.70);
   side(liftZ+sign*.298,1.22,.034,1.95,.016,executive?0x778484:0x628296,-4.631);
  }
  side(liftZ,2.345,1.63,.105,.15,bronze,-4.689);
  side(liftZ,2.556,.51,.168,.044,core,-4.66);
  side(liftZ,2.558,.326,.032,.019,glow,-4.627);
  side(liftZ-1.10,1.17,.145,.32,.11,core,-4.76);
  side(liftZ-1.1,1.219,.048,.045,.018,glow,-4.699);
  tile(p,-4.17,.170,1.5,.65,1.51,executive?0x817358:0x52636c);
  if(!executive){
   back(0,1.46,10,2.60,.20,0x31464e,-3.95);
   back(0,2.76,9.91,.094,.14,bronze,-3.832);
   for(const z of [-3.23,-1.85,-.44,2.98]){
    side(z,1.43,1.335,2.46,.17,blue,-4.92);
    side(z-.61,1.43,.040,2.40,.035,0x6a8b92,-4.81);
   }
   for(const x of [-3.68,3.68]){
    back(x,1.56,2,1.77,.16,core);
    back(x,1.56,1.84,1.58,.085,glass,-3.724);
    back(x,1.83,1.82,.255,.022,0x638497,-3.673);
    back(x,1.56,.082,1.63,.12,bronze,-3.658);
    back(x,.68,2.02,.105,.27,bronze,-3.753);
   }
   // Operations board: frame, matte inset, routed status paths and legible markers.
   back(0,1.58,4.77,1.93,.245,core,-3.795);
   back(0,1.59,4.55,1.73,.039,0x203b49,-3.652);
   back(-.72,2.214,2.86,.039,.017,glow,-3.615);
   back(1.61,2.214,.70,.039,.017,0x7691a0,-3.615);
   for(const x of [-1.76,-1.12,-.48,.16,.80,1.44,2.08])back(x,1.458,.012,1.175,.017,0x335463,-3.619);
   for(const y of [.98,1.24,1.5,1.76,2.02])back(0,y,4.22,.012,.017,0x335463,-3.616);
   for(const [x,y,w] of [[-1.44,1.24,1.16],[-.33,1.54,1.08],[.63,1.81,.94],[1.54,1.37,.91]])
    back(x,y,w,.044,.023,glow,-3.599);
   for(const [x,y,h] of [[-.86,1.39,.30],[.21,1.67,.27],[1.10,1.59,.43]])
    back(x,y,.045,h,.024,glow,-3.598);
   for(const [x,y] of [[-2.02,1.24],[-.86,1.54],[.21,1.81],[1.10,1.37],[1.99,1.37]])
    back(x,y,.104,.104,.035,0xceeae0,-3.574);
   for(const [y,c] of [[.76,0x55a998],[.69,0x698dad],[.62,0x967f57]])
    back(0,y,4.34,.017,.024,c,-3.602);
   side(-2.39,2.63,2.19,.069,.154,glow,-4.715);
  }else{
   // Broad glazing occupies most of the back wall. On the left, a walnut gallery and limestone lift.
   back(0,.402,10,.47,.19,stone,-3.93);
   back(0,2.654,10,.24,.21,stone,-3.93);
   for(const x of [-4.91,-2.46,0,2.46,4.91])back(x,1.57,.14,2.0,.22,bronze,-3.86);
   for(const x of [-3.68,-1.23,1.23,3.68]){
    back(x,1.57,2.29,1.93,.08,0x425968,-3.927);
    back(x,1.82,2.25,1.40,.015,0x6a8393,-3.877);
    back(x,.96,2.25,.331,.017,0x506e7e,-3.875);
    back(x,2.292,2.20,.043,.027,0x9caab1,-3.848);
    back(x,1.111,2.29,.061,.10,bronze,-3.84);
    back(x,.617,2.36,.104,.22,stone,-3.822);
   }
   side(-1.73,1.463,4.36,2.62,.175,walnut,-4.91);
   side(-3.17,1.49,1.47,2.49,.07,0x806b55,-4.795);
   for(let i=0;i<16;i++){
    side(-2.31+i*.154,1.48,.055,2.50,.071,i%3===0?0x8d7556:0x69543e,-4.756);
   }
   // Recessed book wall: deep jambs, lit shelves, and muted spines.
   side(-2.72,1.55,1.68,1.89,.215,core,-4.827);
   side(-2.72,1.55,1.49,1.71,.045,0x4c4136,-4.695);
   for(const y of [.762,1.28,1.8,2.312]){
    side(-2.72,y,1.59,.055,.235,bronze,-4.583);
    if(y<2){for(let i=0;i<7;i++){
     const tall=.245+(i*3%5)*.032;
     side(-3.365+i*.186,y+.036+tall/2,.132,tall,.137,[0x9c7658,0x496577,0xc0ad8e,0x5d6863][i%4],-4.606);
    }}
   }
   side(.33,1.454,.32,2.60,.24,stone,-4.849);
   side(2.67,1.454,.28,2.60,.24,stone,-4.849);
   side(-1.97,2.765,3.88,.063,.193,bronze,-4.745);
  }
  return p.mesh(executive?"Executive office shell":"Operations coordination shell");
 }
 function fieldLobby(T,tile){
  const p=parts(T,true),B=p.box,L=p.tile,W=p.panel;
  const limestone=0xa79d89,slate=0x304455,bronze=0xad8a50,glass=0x486878,teal=0x658692;
  const trim=0x193549,warm=0xffd796,side=Math.PI/2;
  B(0,.079,0,10,.158,8,slate);
  L(0,.16,0,9.98,7.98,0x535553);
  for(let z=0;z<8;z++)for(let x=0;x<10;x++)
   tile(p,x-4.5,.165,z-3.5,.987,.987,[0x777d78,0x797f78,0x737973,0x7d8177][(x*7+z*13+x*z)%4]);
  for(const z of [-3.88,3.90])L(0,.173,z,9.84,.045,bronze);
  for(const x of [-4.94,4.94])L(x,.173,0,.045,7.82,bronze);
  B(-4.89,1.53,.02,.22,2.75,7.95,limestone);
  B(0,1.53,-3.91,9.98,2.75,.18,slate);
  B(0,.279,-3.775,9.89,.225,.093,trim);
  B(-4.755,.279,0,.086,.225,7.83,trim);
  for(const z of [-3.27,-1.69,-.118,2.99]){
   W(-4.771,1.631,z,1.513,2.307,0xb2a693,side);
   B(-4.744,1.613,z-.752,.041,2.402,.022,0x8e816b);
  }
  // The door has the same side and setback as the approach tile from the city.
  B(-4.731,1.318,1.51,.205,2.31,1.84,trim);
  for(const k of [-1,1]){
   B(-4.601,1.219,1.51+k*.387,.062,2.071,.744,0x3c6170);
   W(-4.565,1.433,1.51+k*.387,.69,1.374,teal,side);
   W(-4.557,1.894,1.51+k*.387,.675,.137,0x91abb1,side);
   B(-4.544,.971,1.51+k*.134,.041,.44,.049,bronze);
   B(-4.59,1.311,1.51+k*.849,.084,2.218,.069,bronze);
  }
  B(-4.56,2.496,1.51,.286,.11,1.941,warm);
  L(-4.123,.174,1.51,.76,1.78,0x4b6061);
  L(-4.36,.18,1.51,.047,1.756,bronze);
  for(const x of [-3.23,3.23]){
   B(x,1.64,-3.767,2.76,1.92,.17,trim);
   W(x,1.68,-3.67,2.55,1.74,glass);
   W(x,1.93,-3.662,2.53,1.01,teal);
   W(x,1.008,-3.654,2.53,.246,0x527581);
   B(x,1.638,-3.638,.105,1.79,.084,bronze);
   B(x,.711,-3.694,2.79,.088,.202,limestone);
  }
  // An inset briefing gallery keeps the identity architectural, not a blocking piece of furniture.
  B(0,1.624,-3.775,3.12,2.041,.17,trim);
  W(0,1.624,-3.678,2.91,1.842,0x344c61);
  const seal=(n,r,m=r)=>Array.from({length:n},(_,i)=>{const a=Math.PI/2+i*Math.PI*2/n,d=i%2?m:r;return [Math.cos(a)*d,Math.sin(a)*d];});
  p.plate(seal(24,.555),0,1.67,-3.664,bronze);
  p.plate(seal(24,.482),0,1.67,-3.658,trim);
  p.plate(seal(16,.40,.133),0,1.67,-3.650,0xe3bd79);
  p.plate(seal(12,.060),0,1.67,-3.639,0xc0e1e2);
  for(const x of [-.979,.979])for(const y of [1.035,2.275])B(x,y,-3.655,.49,.032,.016,0x7da0a8);
  for(const x of [-3.20,0,3.20]){
   B(x,2.836,-3.775,3.02,.106,.315,limestone);
   B(x,2.767,-3.622,2.76,.041,.124,warm);
  }
  B(-4.76,2.896,-1.265,.23,.092,4.585,limestone);
  return p.mesh("Ground-floor lobby");
 }
 function create(T,light){
  const scene=new T.Scene();
  const sx=.955,sz=.945,ox=5*(1-sx),oz=4*(1-sz);
  const tile=(parts,x,y,z,w,d,c)=>parts.tile(x*sx+ox,y,z*sz+oz,w*sx,d*sz,c);
  const firstShell=fieldLobby(T,tile);
  const secondShell=laboratory(T,tile);secondShell.visible=false;
  const thirdShell=expertise(T,tile);thirdShell.visible=false;
  const fourthShell=upperOffice(T,tile,false),fifthShell=upperOffice(T,tile,true);
  fourthShell.visible=fifthShell.visible=false;
  const shells=[firstShell,secondShell,thirdShell,fourthShell,fifthShell];
  scene.add(...shells);
  for(const shell of shells)root.BranchPerformance?.bakeStatic(shell);
  const a=light.atmosphere(0,false);
  scene.add(new T.AmbientLight(a.ambient,a.ambientI),new T.HemisphereLight(0xdde9f5,0x35414b,.58));
  for(const [color,strength,x,y,z] of [[a.key,a.keyI,-9,18,11],[a.fill,a.fillI,12,9,-10]]){
   const sun=new T.DirectionalLight(color,strength);sun.position.set(x,y,z);scene.add(sun);
  }
  const camera=new T.OrthographicCamera(-7,7,5,-5,.1,80);
  camera.position.set(15,15,15);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  function fit(w,h,top,bottom,left=0,right=0,pose={zoom:1,x:0,y:0}){
   const unit=Math.max(13.14/Math.max(150,w-left-right),10.3/Math.max(145,h-top-bottom));
   const pixel=unit/pose.zoom,mid=1.16+((top-bottom)/2+pose.y)*pixel,offset=((right-left)/2-pose.x)*pixel;
   Object.assign(camera,{left:offset-w*pixel/2,right:offset+w*pixel/2,top:mid+h*pixel/2,bottom:mid-h*pixel/2});
   camera.updateProjectionMatrix();
  }
  const items=new T.Group(),preview=new T.Group();scene.add(items,preview);
  // The back walls and window reveals occupy the first fraction of a tile.
  for(const group of [items,preview]){
   group.scale.set(sx,1,sz);group.position.set(ox,0,oz);
  }
  const workers=[],agents=new Map(),fixtures=new Map();
  let displayed=null,lastLayout=null,contacts=[],contactKey="",ghost=null,ghostTile=null;
  function disposeTree(rootNode){
   rootNode.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose();}});
  }
  function release(group,node){group.remove(node);disposeTree(node);}
  const samePlacement=(a,b)=>a.type===b.type&&a.x===b.x&&a.y===b.y&&a.rot===b.rot;
  function rebuild(layout,arrival,level=1){
   if(displayed===level&&lastLayout===layout&&arrival==null)return;
   shells.forEach((shell,i)=>{shell.visible=i+1===level;});
   const sameFloor=displayed===level;
   if(!sameFloor){
    for(const node of [...items.children])release(items,node);
    fixtures.clear();agents.clear();contacts=[];contactKey="";
   }
   displayed=level;lastLayout=layout;workers.length=0;
   const previous=new Map(agents),remaining=new Set(fixtures.keys()),g=grid(layout);
   agents.clear();
   const dimensions=layout.map(o=>{
    const b=bounds(o);return {x:2*b.x-5,y:2*b.y-4,w:b.w*2,h:b.h*2,elevation:.171};
   });
   const key=dimensions.map(({x,y,w,h})=>x+":"+y+":"+w+":"+h).join("|");
   if(key!==contactKey){
    for(const patch of contacts)release(items,patch);
    const old=new Set(items.children);
    light.contacts(T,items,dimensions);
    contacts=items.children.filter(o=>!old.has(o));
    for(const patch of contacts)root.BranchPerformance?.bakeStatic(patch);
    contactKey=key;
   }
   const ordered=[...contacts];
   for(const o of layout){
    let model=fixtures.get(o.id);
    remaining.delete(o.id);
    if(model?.userData.item.type!==o.type){
     if(model)release(items,model);
     model=fixture(T,o);fixtures.set(o.id,model);items.add(model);root.BranchPerformance?.bakeStatic(model);
    }else if(!samePlacement(model.userData.item,o)){
     model.matrixAutoUpdate=model.matrixWorldAutoUpdate=true;
     placeFixture(model,o);root.BranchPerformance?.bakeStatic(model);
    }else model.userData.item=o;
    ordered.push(model);
    if(!catalog[o.type].role)continue;
    let worker=previous.get(o.id);
    if(worker&&worker.group.userData.item.type===o.type&&BranchPlan.tier(worker.group.userData.item)===BranchPlan.tier(o)){
     worker.update(o,g,!samePlacement(worker.group.userData.item,o));previous.delete(o.id);
    }else{
     const path=o.id===arrival?g.findPath(door,g.objects.get(o.id).entries):[];
     worker=employee(T,o,path||[]);
     items.add(worker.group);
    }
    agents.set(o.id,worker);ordered.push(worker.group);workers.push(worker);
   }
   for(const id of remaining){release(items,fixtures.get(id));fixtures.delete(id);}
   for(const old of previous.values())release(items,old.group);
   // Preserve the established contact/furniture/actor order for transparent sorting and hit ties.
   items.children.splice(0,items.children.length,...ordered);
  }
  function displayAssignments(ids){
   for(const [id,worker] of agents)worker.markAssignment(ids.has(id));
  }
  function mark(o,valid){
   for(const child of items.children)child.visible=!o?.id||child.userData.item?.id!==o.id;
   if(!o){
    if(ghost)release(preview,ghost);
    if(ghostTile)release(preview,ghostTile);
    ghost=ghostTile=null;return;
   }
   if(ghost?.userData.item.type!==o.type){
    if(ghost)release(preview,ghost);
    ghost=fixture(T,o);ghost.material.transparent=true;ghost.material.opacity=.72;
    preview.add(ghost);
   }else placeFixture(ghost,o);
   const b=bounds(o),at=location(o),tint=valid?0x35ffb9:0xff443c;
   ghost.material.emissive.setHex(tint).multiplyScalar(.27);
   if(!ghostTile){
    ghostTile=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.59}));
    ghostTile.rotation.x=-turn;preview.add(ghostTile);
   }
   ghostTile.material.color.setHex(tint);
   ghostTile.scale.set(b.w*2-.04,b.h*2-.04,1);ghostTile.position.set(at.x,.198,at.z);
  }
  return {scene,camera,fit,items,rebuild,mark,workers,displayAssignments};
 }
 root.BranchRoom={create,fixture};
})(globalThis);
