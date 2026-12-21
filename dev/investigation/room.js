(function(root){
 "use strict";
 const {parts}=root.OfficeInvestigationModels;
 const {bounds,grid,door,catalog}=root.BranchPlan;
 const ink=0x192b40,brass=0xe1a657,blue=0x35628f,mint=0x54f1d4,paper=0xffedc9;
 const base=.166,turn=Math.PI/2,deskSeat=.70;
 const seatedTypes=new Set(["sysadmin","ceo","ops_dispatch","ops_logistics","hq_strategist","hq_controller"]);
 const workSide=type=>root.OfficeContacts.models[root.BranchPlan.model(type)]?.side||1;
 function location(o){
  const b=bounds(o);
  return {x:b.x*2+b.w-5,z:b.y*2+b.h-4,yaw:o.rot*turn};
 }
 function fixture(T,o){
  const p=parts(T),B=p.box,type=o.type,ops=type.startsWith("ops_"),hq=type.startsWith("hq_"),lead=type==="ceo",field=type==="security",lab=type.startsWith("lab_"),forensics=type==="lab_forensics",mapper=type==="lab_mapper",audit=type==="lab_auditor",materials=type==="expert_materials",restore=type==="expert_restore";
  if(type==="branch_reception"){
   B(0,.089,-.115,1.66,.178,1.24,0x243b4b);
   B(0,.518,-.176,1.63,.88,1.16,0x52667a);
   B(0,.507,.423,1.44,.63,.091,0x273b4d);
   B(0,.512,.480,1.37,.043,.039,0xb38a5b);
   B(0,.992,-.107,1.85,.109,1.33,0x9a8069);
   for(const x of [-.704,.704])B(x,.511,.468,.075,.627,.041,0xc0a074);
   B(-.516,1.062,-.25,.354,.048,.333,0x173148);
   B(-.516,1.107,-.270,.252,.037,.254,0x5c8798,-.10);
   B(-.475,1.133,-.242,.077,.016,.028,0xa9f0c4);
   B(.473,1.079,-.29,.49,.064,.43,0x2d464c);
   for(let i=0;i<3;i++)B(.466,1.121+i*.023,-.243,.388,.018,.275,[0xe4d8c0,0x718c9c,0xa89476][i],i*.15-.18);
  }else if(type==="branch_scanner"){
   B(0,.106,-.055,1.58,.212,1.23,0x273d4c);
   B(0,.40,-.055,1.515,.516,1.162,0x889da7);
   B(0,.714,-.055,1.63,.125,1.23,0x5f7788);
   B(0,.931,.036,1.52,.34,1.02,0x385b70);
   B(0,.947,.554,1.33,.217,.048,0x253d53);
   B(0,1.19,-.205,1.445,.164,.633,0xb8c9c9);
   B(0,1.296,-.226,1.26,.051,.502,0x20394c);
   B(0,1.332,-.218,1.10,.026,.381,0x426b86);
   B(-.475,.944,.586,.172,.051,.028,0x88e4cf);
   for(let i=0;i<4;i++)B(.29+i*.092,.94,.590,.047,.051,.025,i===3?0xe0b175:0x8db7c7);
   B(0,.846,.658,.788,.056,.19,0xaabdc1);
  }else if(type==="branch_archive"){
   B(0,.121,0,1.82,.242,.86,0x524033);
   B(0,.414,-.046,1.73,.55,.72,0x8a6244);
   B(0,.722,0,1.79,.084,.832,0xad8759);
   B(0,.763,0,1.65,.042,.72,0x2d484e);
   for(const x of [-.824,.824])for(const z of [-.352,.352])B(x,1.022,z,.055,.49,.062,0xaf8f68);
   for(const z of [-.355,.355])B(0,1.278,z,1.71,.072,.054,0xa78a68);
   B(0,1.291,-.042,1.55,.031,.194,0x788f98);
   for(const [x,c] of [[-.50,0x5d9c9a],[.04,0xc0af83],[.54,0x957468]]){
    B(x,.812,.046,.273,.069,.282,0x303f40);
    p.cone(x,.932,.040,.082,.135,.172,c);
    B(x,.813,.226,.183,.027,.077,0xdac7a5);
   }
  }else if(type==="branch_map"){
   for(const x of [-.565,.565])for(const z of [-.53,.53])B(x,.442,z,.172,.88,.155,0x273e4b);
   B(0,.916,0,1.84,.181,1.65,0x314955);
   B(0,1.019,-.046,1.66,.047,1.40,0x395d6a);
   B(0,1.052,-.05,1.54,.034,1.25,0x234453);
   for(const [x,z,w,d,c] of [[-.42,-.33,.37,.31,0x57867f],[.20,-.26,.63,.45,0x527e78],[.39,.33,.41,.32,0x6f8974],[-.40,.35,.37,.27,0x4a727b]])
    B(x,1.078,z,w,.017,d,c);
   const spots=[[-.62,.28],[-.19,.12],[.18,-.34],[.51,-.14]];
   for(let i=0;i<spots.length-1;i++){
    const [x,z]=spots[i],[u,v]=spots[i+1];
    p.beam([x,1.103,z],[u,1.103,v],.038,.017,0x9af0d5);
   }
   for(const [x,z] of spots)p.rod(x,1.119,z,.066,.047,0xecc17b,8);
  }else if(type==="branch_cabinet"){
   B(0,.105,0,1.83,.21,.863,0x49372d);
   B(0,.879,-.040,1.76,1.47,.76,0x72513d);
   B(0,1.676,0,1.86,.13,.893,0x986c50);
   B(0,.964,.367,1.56,1.21,.061,0x4b3b37);
   for(const x of [-.559,0,.559]){
    B(x,.555,.414,.495,.510,.040,0x845d45);
    B(x,.717,.451,.133,.035,.023,0xd4aa70);
   }
   for(const y of [.945,1.261])B(0,y,.38,1.58,.055,.137,0x936a4e);
   for(let i=0;i<8;i++){
    const h=.14+.019*(i%4);
    B(-.638+i*.167,1.291+h/2,.418,.109,h,.12,[0x658383,0xb9a17c,0x936c60,0x526c75][i%4]);
   }
   B(.523,1.047,.397,.328,.132,.107,0xa9987b);
  }else if(type==="branch_coffee"){
   B(0,.088,0,1.84,.176,.863,0x233d47);
   B(0,.463,-.021,1.76,.66,.795,0x49666c);
   B(0,.85,0,1.86,.103,.900,0xa17d5c);
   B(0,.499,.399,.71,.46,.039,0x3f575e);
   B(-.522,1.169,-.096,.62,.553,.52,0x38515c);
   B(-.521,1.26,.187,.546,.349,.071,0x73949a);
   B(-.52,1.254,.232,.267,.119,.022,0x243a45);
   B(-.513,1.263,.250,.105,.038,.019,0x84e8c1);
   B(-.52,.949,.193,.431,.046,.335,0x759193);
   for(const x of [.036,.269,.518]){
    p.rod(x,.954,.136,.075,.107,0xe0ceb0,8);
    p.rod(x,1.016,.136,.081,.017,0xb4a282,8);
   }
   B(.569,1.017,-.12,.406,.246,.275,0x7d695b);
  }else if(type==="plant_palm"){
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
   }else if(type==="sysadmin"){
    B(-.01,1.108,-.49,1.25,.148,.269,0x263e50);
    for(const k of [-1,1]){
     const x=k*.422,yaw=-k*.13;
     B(x,1.234,-.508,.072,.237,.086,ink);
     B(x,1.403,-.524,.739,.467,.09,ink,yaw);
     B(x,1.408,-.465,.629,.349,.022,k<0?0x2d687e:0x30515e,yaw);
     if(k<0){
      for(const i of [0,1,2,3])B(x-.202+i*.132,1.289+i*.026,-.426,.073,.048+i*.051,.019,i===3?0xffce88:0x7de0be);
     }else{
      for(const i of [0,1,2,3])B(x-.068,1.311+i*.057,-.419,.349,.020,.013,i===2?0xa6dfe0:0x72aab3);
     }
    }
    for(const i of [0,1,2])B(.024,1.030,-.016+i*.050,.61,.009,.014,0xa0b9bd);
    B(.534,1.028,.105,.128,.057,.168,0x405e66);
    B(-.63,1.043,.089,.222,.063,.20,0xd1c7ac);
   }else if(field){
    B(0,1.57,-.758,1.771,1.123,.096,0x6a4228);
    B(0,1.57,-.687,1.629,.996,.058,0xd6af86);
    for(const [x,y] of [[-.503,1.738],[.367,1.703],[.011,1.327]]){
     B(x,y,-.645,.405,.335,.032,paper);
     B(x,y+.12,-.615,.071,.07,.046,0xc3402e);
     p.beam([x,y,-.612],[0,1.567,-.606],.033,.033,0xc3412e);
    }
    for(let i=0;i<3;i++)B(.574,1.035+i*.071,-.339,.462,.065,.451,[blue,paper,brass][i],i*.16);
    B(-.2,1.037,-.203,.72,.084,.53,ink,-.11);
    B(-.21,1.086,-.207,.628,.016,.432,0x4b8990,-.11);
    for(const i of [0,1,2])B(-.23,1.101,-.29+i*.075,.449-i*.061,.015,.029,i===1?paper:0x92d8c5,-.11);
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
     B(-.388,1.008,-.014,.667,.038,.44,0x4f5c5b,-.10);
     B(-.396,1.034,-.012,.503,.012,.327,0xdac6a0,-.10);
     for(const i of [0,1,2])B(-.426,1.044,-.086+i*.068,.333,.012,.014,0x92816d,-.10);
     B(.356,1.037,.023,.264,.063,.199,0x4b3b38);
     B(.356,1.080,.023,.201,.026,.153,0xb3935e);
    }
   }
  }
  if(seatedTypes.has(type)){
   const chair=lead?0x684d40:type==="hq_strategist"||type==="hq_controller"?0x5e493a:0x274551;
   B(0,.503,deskSeat,.492,.109,.463,chair);
   B(0,lead?.756:.699,deskSeat+.192,.457,lead?.507:.393,.084,chair);
   if(lead)for(const y of [.688,.825,.951])B(0,y,deskSeat+.239,.415,.018,.021,0x94735a);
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
  const tech=role==="analyst",lead=role==="lead",forensic=role==="forensics",mapper=role==="mapper",audit=role==="auditor",materials=role==="materials",restore=role==="restore",lab=o.type.startsWith("lab_"),side=workSide(o.type),seated=seatedTypes.has(o.type);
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
  let route=toDesk(path),next=1,clock=0,marker=null,assigned=false,intent=0,sit=seated&&route.length===1?1:0;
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
  function markAssignment(status){
   assigned=status==="active";
   if(status&&!marker){
    marker=new T.Mesh(new T.RingGeometry(.39,.50,16),new T.MeshBasicMaterial({color:0xf8d78e,side:T.DoubleSide}));
    marker.rotation.x=-turn;marker.position.y=.018;marker.name="Assigned to case";group.add(marker);
   }
   if(marker){
    marker.visible=!!status;
    const color=status==="active"?0x89fbe0:0xf8d78e;
    if(marker.userData.caseColor!==color){marker.material.color.setHex(color);marker.userData.caseColor=color;}
   }
  }
  function step(dt,still){
   clock+=still?0:dt;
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
   // Blend at the desk only. Never let a case action alter a worker's route or seated position.
   const target=assigned&&!walk&&(!seated||sit>.96)?1:0;
   intent=still||walk?0:intent+Math.sign(target-intent)*Math.min(Math.abs(target-intent),dt*2.9);
   const accent=intent*intent*(3-2*intent);
   const beat=clock+phase;
   if(seated){
    const settle=sit*sit*(3-2*sit),focus=settle*(still?0:1);
    const t=clock+phase,low=.038*settle,dispatch=role==="dispatch",logistics=role==="logistician",strategy=role==="strategist";
    torso.position.y=.616-low;if(badge)badge.position.y=torso.position.y;head.position.y=1.141-low;
    head.rotation.y=focus*(dispatch?.40*Math.sin(t*1.24):logistics?.24+.29*Math.sin(t*1.38):strategy?-.27+.15*Math.sin(t*1.28):tech?.34*Math.sin(t*1.82):lead?-.19+.23*Math.sin(t*1.07):.27+.31*Math.sin(t*1.62));
    head.rotation.x=settle*(dispatch?.12:logistics?.27:strategy?.36:.28)+focus*.07*Math.sin(t*2.2);
    head.rotation.y+=(dispatch?.31*Math.sin(t*2.1):tech?-.21*Math.sin(t*1.5):.08*Math.sin(t*2.2))*accent;
    head.rotation.x+=(dispatch?-.06:tech?.125:.09)*accent;
    for(const {s,leg,arm,shin} of limbs){
     leg.rotation.x=walk&&!leaving?s*stride*.50:-1.42*settle;
     shin.rotation.x=walk&&!leaving?Math.max(0,-s*stride*.32):1.46*settle;
     leg.position.y=.614-.044*settle;
     arm.position.y=1.069-low;
     const reach=dispatch?1.38+.10*Math.sin(t*13+s):logistics?(s===1?1.20+.22*Math.sin(t*3.6):1.28):
      strategy?(s===-1?1.37+.20*Math.sin(t*2.1):1.13):tech?1.42+.103*Math.sin(t*12+s):
      lead?(s===-1?1.40+.125*Math.sin(t*4.6):1.18+.074*Math.sin(t*2.5)):s===1?1.27+.18*Math.sin(t*5):1.30+.09*Math.sin(t*3);
     arm.rotation.x=walk&&!leaving?-s*stride*.41:-settle*(still?1.23:reach);
     arm.rotation.z=focus*(strategy?s*.09+.06*Math.sin(t*2.1):logistics&&s===1?.10*Math.cos(t*3.6):lead&&s===-1?.12+.11*Math.cos(t*4.6):0);
     if(accent){
      const tap=(.5+.5*Math.sin(t*(tech?17:dispatch?6.2:3.1)+s*.9))**2;
      if(tech){
       arm.rotation.x+=(-.025-.14*tap)*accent;
       arm.rotation.z+=s*.12*accent;
      }else if(dispatch){
       arm.rotation.x+=(-.035-(s===-1?.24:.08)*tap)*accent;
       arm.rotation.z+=(s===-1?.15:-.07)*accent;
      }else{
       arm.rotation.x+=(-.047-(s===-1?.18:.10)*tap)*accent;
       arm.rotation.z+=s*.083*tap*accent;
      }
     }
    }
    return;
   }
   head.rotation.y=walk?0:mapper?.44*Math.sin(clock*1.14+phase):audit?-.24+Math.sin(clock*2+phase)*.22:forensic?-.30+Math.sin(clock*1.12+phase)*.34:Math.sin(clock*1.9+phase)*(rest?.64:.13);
   head.rotation.x=walk?0:rest?-.08:.204+Math.cos(clock*3+phase)*.08;
   if(accent){
    head.rotation.x+=(.37+.1*Math.sin(beat*2.8)-head.rotation.x)*accent;
    head.rotation.y+=((forensic?.32:.18)*Math.sin(beat*2)-head.rotation.y)*accent;
   }
   for(const {s,leg,arm} of limbs){
    leg.rotation.x=walk?s*stride*.504:0;
    arm.rotation.x=walk?-s*stride*.41:rest?-.16:materials?-1.08+Math.sin(clock*3.1+phase+s)*.21:restore?-1.31+Math.sin(clock*4.8+phase+s)*.18:mapper?-1.40+s*Math.sin(clock*2.7+phase)*.32:audit?s===1?-.7+Math.sin(clock*4+phase)*.38:-1.19:forensic?-.94+s*Math.sin(clock*3.4+phase)*.33:-1.32+s*Math.sin(clock*(tech?11:5)+phase)*.128;
    arm.rotation.z=0;
    if(!walk&&!rest&&!still){
     if(role==="search"&&s===1){const read=(1+Math.sin(beat*1.72))/2;arm.rotation.x=-1.24-.24*read;arm.rotation.z=-.11-.18*read;}
     if(forensic&&s===1){const scan=(1+Math.sin(beat*2.1))/2;arm.rotation.x=-1.24-.17*scan;arm.rotation.z=-.08-.20*scan;}
     if(restore&&s===-1){const turnPage=Math.max(0,Math.sin(beat*1.72))**4;arm.rotation.x=-1.08-.32*turnPage+.055*Math.sin(beat*2.7);arm.rotation.z=.09+.29*turnPage;}
    }
    if(accent){
     const scan=(1+Math.sin(beat*(restore?3.5:forensic?2.45:3.1)))/2;
     const main=restore?s===-1:s===1;
     const reach=forensic?-1.31-.23*scan:role==="search"?-1.25-.27*scan:restore?-1.16-.37*scan:-1.31-.16*scan;
     const x=main?reach:-1.20-.08*scan,cross=main?-s*(.22+.125*scan):s*.055;
     arm.rotation.x+=(x-arm.rotation.x)*accent;
     arm.rotation.z+=(cross-arm.rotation.z)*accent;
    }
   }
  }
  step(0,false);
  return {group,step,update,markAssignment,walking:()=>next<route.length};
 }
 // The elevator always meets the arrival tile on the left wall.
 function departmentLift(p,tile,archive){
  const B=p.box,casing=archive?0x9d7752:0xb4bbb7,frame=archive?0x584339:0x274551,
   trim=archive?0xe1b26d:0x6ab4b1,pane=archive?0x746e63:0x7d9ca5;
  B(-4.842,1.411,1.50,.245,2.50,2.052,casing);
  B(-4.678,1.29,1.50,.165,2.21,1.772,frame);
  for(const s of [-1,1]){
   B(-4.578,1.243,1.5+s*.361,.055,2.025,.693,pane);
   B(-4.549,1.244,1.5+s*.062,.031,1.979,.035,0x35474a);
   B(-4.547,1.263,1.5+s*.753,.074,2.091,.089,trim);
  }
  B(-4.521,.198,1.50,.159,.059,1.72,casing);
  B(-4.55,2.372,1.50,.111,.084,1.62,trim);
  B(-4.575,2.598,1.50,.106,.157,.56,frame);
  const number=archive?[[0,0],[1,0],[2,0],[2,1],[0,2],[1,2],[2,2],[2,3],[0,4],[1,4],[2,4]]:
   [[0,0],[1,0],[2,0],[2,1],[0,2],[1,2],[2,2],[0,3],[0,4],[1,4],[2,4]];
  for(const [x,y] of number)B(-4.512,2.647-y*.024,1.5+(x-1)*.025,.014,.021,.022,archive?0xffd697:0xb8ffe9);
  B(-4.696,1.231,2.596,.118,.37,.14,frame);
  B(-4.628,1.295,2.596,.018,.056,.076,trim);
  tile(p,-4.12,.172,1.5,.70,1.56,archive?0x7a7362:0x617c83);
 }
 function laboratory(T,tile){
  const p=parts(T,true),B=p.box,W=p.panel;
  const slate=0x293d4b,silver=0x9eaeac,turquoise=0x57b8b2,white=0xb9c9c5;
  B(0,.08,0,10,.16,8,slate);
  p.tile(0,.162,0,9.98,7.98,0x506671);
  for(let z=0;z<8;z++)for(let x=0;x<10;x++)
   tile(p,x-4.5,.166,z-3.5,.983,.983,((x*13+z*7)%7===0?0x899f9e:((x+z)%2?0x829695:0x869b9b)));
  for(const z of [-3.6,3.83])p.tile(0,.172,z,9.88,.053,turquoise);
  B(0,1.49,-3.91,10,2.66,.18,silver);
  B(-4.88,1.49,0,.24,2.66,8,white);
  B(0,.295,-3.8,9.91,.198,.101,slate);
  B(-4.738,.295,0,.065,.198,7.84,slate);
  // One broad light wall: sealed panels, visual diagnostics and an accessible left-side lift.
  for(const x of [-3.3,0,3.3]){
   B(x,1.503,-3.783,3.22,2.08,.214,slate);
   W(x,1.53,-3.666,2.98,1.77,x===0?0x284653:0x5c8793);
   B(x,2.618,-3.771,3.17,.142,.292,white);
   B(x,2.518,-3.615,2.87,.044,.095,0xcbfbf4);
  }
  for(const x of [-3.3,3.3]){
   for(const off of [-.968,0,.968]){
    B(x+off,1.52,-3.646,.046,1.754,.028,silver);
    W(x+off+.323,1.41,-3.64,.56,.035,0x93bdc1);
   }
   for(const y of [.945,2.005])W(x,y,-3.637,2.88,.035,0x93b7bb);
  }
  W(0,2.156,-3.640,2.68,.083,turquoise);
  for(const i of [0,1,2,3,4,5,6]){
   const h=[.21,.29,.45,.36,.67,.55,.81][i];
   W(-1.11+i*.37,.91+h/2,-3.638,.21,h,i===6?0xeecc8a:0x80cec3);
  }
  for(const [a,b] of [[[-1.21,1.48,-3.627],[-.65,1.64,-3.627]],[[-.65,1.64,-3.627],[.04,1.53,-3.627]],[[.04,1.53,-3.627],[.65,1.85,-3.627]],[[.65,1.85,-3.627],[1.23,1.92,-3.627]]])
   p.beam(a,b,.038,.018,0xa9dfe1);
  for(const z of [-3.3,-1.96,-.63,3.21]){
   B(-4.744,1.449,z,.100,2.28,1.22,0x9aafac);
   B(-4.678,2.491,z,.052,.054,.982,0xe3fbf5);
  }
  departmentLift(p,tile,false);
  return p.mesh("Laboratory shell · internal elevator");
 }
 function expertise(T,tile){
  const p=parts(T,true),B=p.box,W=p.panel;
  const walnut=0x67503c,wood=0x8e6e4f,sand=0xc4aa82,ink=0x3e4849;
  B(0,.08,0,10,.16,8,0x413731);
  p.tile(0,.162,0,9.98,7.98,0x594638);
  const tones=[0x776451,0x826b55,0x866f59,0x85705e,0x76604d,0x8b7460];
  for(let z=0;z<16;z++){
   const shift=(z%3)*.756;
   for(let i=-1;i<5;i++){
    const start=Math.max(-4.99,-5+i*2.52+shift),end=Math.min(4.99,-5+(i+1)*2.52+shift);
    if(end-start>.035)tile(p,(start+end)/2,.166,z*.5-3.75,end-start-.017,.488,tones[(z*7+(i+1)*3)%tones.length]);
   }
  }
  B(0,1.489,-3.91,10,2.658,.181,sand);
  B(-4.884,1.486,0,.232,2.652,8,0x9f8464);
  for(const x of [-3.78,3.78]){
   B(x,1.503,-3.775,2.245,2.414,.239,walnut);
   W(x,1.495,-3.645,2.043,2.152,ink);
   for(const y of [.54,1.22,1.9]){
    B(x,y,-3.644,2.018,.068,.151,wood);
    for(let i=0;i<5;i++){
     const h=.318+.045*(i%3),bx=x-.74+.375*i;
     B(bx,y+.035+h/2,-3.594,.311,h,.053,[0xab8764,0x708482,0xa6a486,0x866b57,0xa9876b][i]);
     W(bx,y+h*.63,-3.562,.171,.037,0xe0ce9f);
    }
   }
   B(x,2.674,-3.755,2.25,.126,.31,0xb08a58);
   B(x,2.592,-3.567,2.08,.033,.112,0xffd895);
  }
  // Conservation gallery: a framed map and two specimen panels, all inset against the wall.
  for(const [x,w] of [[-1.42,1.48],[.08,1.22],[1.46,1.23]]){
   B(x,1.666,-3.783,w,1.962,.224,walnut);
   W(x,1.666,-3.653,w-.13,1.79,0x585956);
   W(x,2.448,-3.641,w-.18,.055,0xe9be80);
  }
  W(-1.42,1.65,-3.631,1.114,1.341,0xbaa17a);
  for(const y of [1.32,1.52,1.73,1.91])W(-1.42,y,-3.622,.969,.022,0x897d60);
  for(const x of [-1.77,-1.44,-1.11])W(x,1.659,-3.615,.035,1.135,0x998360);
  p.plate([[-.31,-.27],[.05,-.16],[.33,.26],[.02,.37],[-.23,.13]],-1.42,1.627,-3.605,0x577772);
  for(const [x,colors] of [[.08,[0x97acaa,0xc0ad87,0x9f7d63]],[1.46,[0xb49272,0x9b8162,0x728984]]]){
   for(let i=0;i<3;i++){
    const y=1.32+i*.352;
    W(x,y,-3.636,.84,.285,0x3b4142);
    p.plate([[-.28,-.056],[-.15,.095],[.14,.085],[.30,-.041],[.09,-.092]],x,y+.005,-3.618,colors[i]);
   }
  }
  for(const z of [-3.28,-2.14,-1.0,3.36]){
   B(-4.727,1.516,z,.095,2.412,1.09,walnut);
   for(const k of [-.37,-.188,0,.188,.37])B(-4.66,1.51,z+k,.061,2.363,.045,wood);
  }
  departmentLift(p,tile,true);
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
  // Close the west wall to the slab edge. The lift and panel relief sit in front
  // of this backing. The two camera-side faces stay open for the dollhouse view.
  side(0,1.465,8,2.60,.075,executive?walnut:blue,-4.960);
  side(0,.255,7.99,.18,.138,executive?0x594532:core,-4.89);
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
  // The city and lower floors don't need geometry for rooms the player hasn't visited.
  const buildings=new T.Group();buildings.name="Branch room shells";scene.add(buildings);
  const design=[()=>fieldLobby(T,tile),()=>laboratory(T,tile),()=>expertise(T,tile),
   ()=>upperOffice(T,tile,false),()=>upperOffice(T,tile,true)];
  const shells=new Map();
  function showShell(level){
   if(!shells.has(level)){
    const shell=design[level-1]();
    buildings.add(shell);
    root.BranchPerformance?.bakeStatic(shell);
    shells.set(level,shell);
   }
   for(const [id,shell] of shells)shell.visible=id===level;
  }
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
  const items=new T.Group(),preview=new T.Group(),links=new T.Group();preview.name="Branch construction preview";links.name="Layout links";scene.add(items,preview,links);
  // The back walls and window reveals occupy the first fraction of a tile.
  for(const group of [items,preview,links]){
   group.scale.set(sx,1,sz);group.position.set(ox,0,oz);
  }
  const workers=[],agents=new Map(),fixtures=new Map();
  let displayed=null,lastLayout=null,contacts=[],contactKey="",ghost=null,ghostTile=null,obstructionOutline=null;
  function disposeTree(rootNode){
   rootNode.traverse(m=>{if(m.isMesh||m.isLine){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();if(m.isInstancedMesh)m.dispose();}});
  }
  function release(group,node){group.remove(node);disposeTree(node);}
  const samePlacement=(a,b)=>a.type===b.type&&a.x===b.x&&a.y===b.y&&a.rot===b.rot;
  function rebuild(layout,arrival,level=1){
   if(displayed===level&&lastLayout===layout&&arrival==null)return;
   const sameFloor=displayed===level;
   if(!sameFloor)showShell(level);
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
  let shownLink=null;
  function showLayoutLinks(plan){
   if(shownLink===plan)return;
   shownLink=plan;
   for(const node of [...links.children])release(links,node);
   if(!plan?.anchor)return;
   const points=[],colors=[],color=new T.Color(),source=location(plan.anchor);
   const on=0x8ff9d8,off=0xf5c57e;
   function segment(x,z,u,v,tint,y=.214){
    color.setHex(tint);
    points.push(x,y,z,u,y,v);colors.push(color.r,color.g,color.b,color.r,color.g,color.b);
   }
   function frame(item,tint){
    const b=bounds(item),at=location(item),x=b.w-.036,z=b.h-.036;
    const a=at.x-x,c=at.z-z,d=at.x+x,e=at.z+z;
    segment(a,c,d,c,tint);segment(d,c,d,e,tint);segment(d,e,a,e,tint);segment(a,e,a,c,tint);
   }
   frame(plan.anchor,plan.status==="ready"?on:off);
   for(const target of plan.matches){
    const a=location(target.item),tint=target.linked?on:off;
    frame(target.item,tint);segment(source.x,source.z,a.x,a.z,tint,.224);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
   geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
   links.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.88,depthWrite:false})));
  }
  function displayAssignments(ids,activeId=null){
   let changed=false;
   for(const [id,worker] of agents){
    const status=id===activeId?"active":ids.has(id)?"done":"";
    if(worker.caseStatus===status)continue;
    worker.caseStatus=status;worker.markAssignment(status);changed=true;
   }
   return changed;
  }
  function markObstruction(cells){
   if(!cells?.length){if(obstructionOutline)obstructionOutline.visible=false;return;}
   if(!obstructionOutline){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.BufferAttribute(new Float32Array(80*24),3).setUsage(T.DynamicDrawUsage));
    obstructionOutline=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xffd18b,depthTest:false,depthWrite:false}));
    obstructionOutline.name="Placement obstruction";obstructionOutline.frustumCulled=false;obstructionOutline.renderOrder=7;
    preview.add(obstructionOutline);
   }
   const positions=obstructionOutline.geometry.attributes.position;
   let vertex=0;
   for(const {x,z} of cells){
    const l=x-5+.08,r=l+.84,t=z-4+.08,b=t+.84,y=.235;
    positions.setXYZ(vertex++,l,y,t);positions.setXYZ(vertex++,r,y,t);
    positions.setXYZ(vertex++,r,y,t);positions.setXYZ(vertex++,r,y,b);
    positions.setXYZ(vertex++,r,y,b);positions.setXYZ(vertex++,l,y,b);
    positions.setXYZ(vertex++,l,y,b);positions.setXYZ(vertex++,l,y,t);
   }
   positions.needsUpdate=true;
   obstructionOutline.geometry.setDrawRange(0,vertex);obstructionOutline.visible=true;
  }
  function mark(o,valid,cells){
   for(const child of items.children)child.visible=!o?.id||child.userData.item?.id!==o.id;
   if(!o){
    if(ghost)release(preview,ghost);
    if(ghostTile)release(preview,ghostTile);
    if(obstructionOutline)release(preview,obstructionOutline);
    obstructionOutline=ghost=ghostTile=null;return;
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
   markObstruction(cells);
  }
  return {scene,camera,fit,items,rebuild,mark,workers,displayAssignments,showLayoutLinks};
 }
 root.BranchRoom={create,fixture};
})(globalThis);
