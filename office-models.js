// Vertex-coloured parts share a single draw per rigid assembly.
window.OfficeModels = (() => {
 const ink=0x14283d, brass=0xf5bd61, mint=0x56f2ba, sky=0x5ad9ff, rose=0xff6688, ivory=0xfff1de;
 function batch(parent){
  const vertices=[], colors=[], palette=new Map();
  function tri(a,b,c,color){
   if(!palette.has(color))palette.set(color,new THREE.Color(color).toArray());
   const rgb=palette.get(color);
   vertices.push(...a,...b,...c);colors.push(...rgb,...rgb,...rgb);
  }
  function quad(a,b,c,d,color){tri(a,b,c,color);tri(a,c,d,color)}
  function drum(x,y,z,r,R,h,color,depth=1){
   const p=(i,t)=>[x+Math.cos(i*Math.PI/8)*(t?R:r),y+t*h,z+Math.sin(i*Math.PI/8)*(t?R:r)*depth];
   for(let i=0;i<16;i++){
    quad(p(i,0),p(i,1),p(i+1,1),p(i+1,0),color);
    tri([x,y+h,z],p(i+1,1),p(i,1),color);
   }
  }
  function box(x,y,z,w,h,d,color,angle=0){
   const p=(i,t)=>{const u=(i===1||i===2?1:-1)*w/2,v=(i>1?1:-1)*h/2;
    return [x+u*Math.cos(angle)-v*Math.sin(angle),y+v*Math.cos(angle)+u*Math.sin(angle),z+t*d/2]};
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(p(i,-1),p(j,-1),p(j,1),p(i,1),color)}
   for(const t of [-1,1])quad(p(0,t),p(1,t),p(2,t),p(3,t),color);
  }
  function finish(){
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
   geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
   const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.65}));
   parent.add(mesh);return mesh;
  }
  return {tri,quad,box,drum,finish};
 }
 function plant(kind){
  const root=new THREE.Group(),pot=batch(root),palm=kind==='palm',cactus=kind==='cactus';
  pot.drum(0,0,0,.135,.18,.27,palm?ink:cactus?0xbc7355:ivory);
  pot.drum(0,.235,0,.182,.182,.017,brass);
  pot.drum(0,.27,0,.158,.158,.008,0x44332b);pot.finish();
  const crown=batch(root), greens=[0x227655,0x45a367,0x17654c,0x88bf68];
  if(cactus){
   // Flattened, scalloped prickly pear pads with small areoles and coral blossoms.
   for(const [x,y,r] of [[0,0,.119],[-.117,.14,.08],[.103,.19,.092],[.047,.33,.068]]){
    for(let i=0;i<8;i++){
     const radius=j=>r*Math.sin(j*Math.PI/8);
     crown.drum(x,y+i*r*.33,0,radius(i),radius(i+1),r*.33,greens[1],.43);
    }
    for(let j=-1;j<=1;j++)for(const s of [-1,1])crown.box(x+j*r*.54,y+r*(1.3+j*.46),s*r*(j?.35:.43),.013,.018,.009,ivory);
    if(y>.25||x<0)crown.drum(x,y+2.55*r,0,.017,.041,.046,rose);
   }
  }else{
   if(palm)for(let k=0;k<9;k++)crown.drum(0,k*.065,0,.047-k*.002,.055-k*.002,.066,k%2?0x956343:0xb48353);
   for(let i=0;i<11;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),rise=(palm?.12:.29)+i*.026;
    function pt(t,w=0,lift=0){
     const u=t*(palm?.5:.39)*(1-i*.04);
     return [u*c-w*s,(palm?.58:0)+t*rise+Math.sin(t*Math.PI)*.153+lift,u*s+w*c];
    }
    for(let j=0;j<12;j++){
     const t=j/12,b=(j+1)/12;
     crown.quad(pt(t,-.009),pt(t,.009),pt(b,.006),pt(b,-.006),greens[3]);
     for(const side of [-1,1]){
      const color=greens[(i+(side+1)/2)%3];
      if(palm)crown.tri(pt(t),pt(b),pt(b+.12,side*.12*Math.sin(b*3),-.07),color);
      else if(j>=4){
       const edge=k=>pt(k/12,side*(k===7||k===9?.048:.145)*Math.sin((k-3)*Math.PI/9),-.025);
       crown.quad(pt(t),edge(j),edge(j+1),pt(b),color);
      }
     }
    }
   }
  }
  const leaves=crown.finish();leaves.position.y=.278;
  const spread=palm?.49:cactus?1:.70;
  leaves.scale.set(spread,1,spread);
  root.userData.sway=t=>{leaves.rotation.z=.022*Math.sin(t);leaves.updateMatrixWorld(true)};
  return root;
 }
 const designs={
  invest_terminal:[brass,'gold'],trade_terminal:[mint,'market'],security:[sky,'camera'],itsec:[mint,'lock'],
  agency_studio:[rose,'slate'],agency_project:[sky,'board'],agency_contract_hub:[brass,'papers'],
  media_ads:[brass,'horn'],media_studio:[rose,'play'],itservice:[sky,'cross'],itdev:[mint,'code'],
  itinfra:[sky,'network'],server:[mint,'rack'],sysadmin:[brass,'tools']
 };
 const tasks={
  invest_terminal:['📊','оценивает активы'],trade_terminal:['📈','закрывает ордер'],
  security:['🛡','проверяет пропуск'],itsec:['🔐','проверяет доступ'],
  agency_studio:['🎬','снимает рекламу'],agency_project:['📋','сдаёт проект'],
  agency_contract_hub:['✍','подписывает договор'],media_ads:['📣','запускает рекламу'],
  media_studio:['▶','монтирует ролик'],itservice:['🔧','проверяет ПК'],
  itdev:['</>','тестирует код'],itinfra:['🌐','настраивает сеть'],
  server:['💾','копирует данные'],sysadmin:['⚙','обновляет ПО']
 };
 function bonus(type){return 20+2*(Number(window.OfficeEconomyConfig.OBJECT_ECONOMICS[type]?.baseIncome)||0)}
 function explain(type){
  const task=tasks[type];
  return task?'Сотрудник подходит и '+task[1]+' · +$'+bonus(type)+' за визит · +1% к силе тапа (до +30%)':'';
 }
 function equip(root,type){
  if(!designs[type]||!root.visible)return;
  const [accent,id]=designs[type], kit=batch(root),B=kit.box;
  // Rear service spine with a dimensional, double-faced department emblem.
  B(-.29,.48,-.36,.034,.95,.05,ink);
  B(-.29,.84,-.36,.045,.11,.06,accent);
  B(-.29,1,-.36,.37,.24,.055,ink);
  B(-.29,.886,-.36,.37,.018,.065,accent);
  const mark=(x,y,w,h,color=accent,a=0)=>B(x-.29,y+1,-.36,w,h,.078,color,a);
  switch(id){
   case 'gold':for(let i=-1;i<=1;i++)mark(i*.078,i?-.04:.03,.071,.053);break;
   case 'market':for(let i=0;i<5;i++){const h=[.05,.11,.07,.13,.17][i];mark(i*.056-.112,h/2-.08,.035,h,i===2?rose:mint)}break;
   case 'camera':mark(-.03,.024,.18,.077,sky,-.22);mark(.087,0,.041,.098,ivory,-.22);mark(-.05,-.05,.03,.067);break;
   case 'lock':mark(0,-.026,.155,.091);for(const x of [-.045,.045])mark(x,.04,.022,.073);mark(0,.076,.11,.02);break;
   case 'slate':mark(0,-.037,.23,.077);mark(0,.057,.24,.035,ivory,.19);break;
   case 'board':for(let j=0;j<3;j++)for(let i=0;i<=j;i++)mark(j*.089-.09,.06-i*.061,.072,.04,[sky,brass,mint][j]);break;
   case 'papers':mark(-.048,0,.123,.155,ivory,.26);mark(.073,0,.081,.027);mark(.116,.024,.098,.029,brass,.91);break;
   case 'horn':mark(-.062,0,.106,.066);mark(-.062,-.058,.031,.066);for(let i=0;i<5;i++)mark(i*.028,0,.029,.064+i*.028);break;
   case 'play':for(let i=0;i<7;i++)mark(i*.022-.061,0,.023,.174-i*.025);break;
   case 'cross':mark(0,0,.16,.052);mark(0,0,.052,.16);break;
   case 'code':for(const s of [-1,1])for(const v of [-1,1])mark(s*.091,v*.032,.099,.022,mint,-s*v*.72);mark(0,0,.021,.16,ivory,-.25);break;
   case 'network':mark(0,.058,.07,.052);mark(0,0,.21,.019);for(const x of [-.1,0,.1])mark(x,-.047,.046,.054);break;
   case 'rack':for(const y of [-.06,0,.06]){mark(0,y,.24,.033,ivory);mark(.137,y,.02,.025)}break;
   case 'tools':for(const s of [-1,1]){mark(0,0,.22,.031,brass,s*.69);mark(s*.09,.065,.063,.045,ivory,s*.69)}break;
  }
  // Department-specific equipment shares the emblem's buffer and footprint.
  // Mount high props at the back, leaving the interaction edge free.
  const pillar=(x,h)=>B(x,h/2,-.394,.031,h,.041,ink);
  const rail=(width,y)=>B(0,y,-.398,width,.033,.052,accent);
  switch(id){
   case 'market':
   case 'gold':{
    const prices=id==='market'?[3,6,4,8,7,9,6,8]:[2,2,3,4,5,6,7,9];
    pillar(.37,.95);B(.154,.89,-.39,.53,.27,.039,ink);
    prices.forEach((v,i)=>{
     const x=-.067+.063*i,up=!i||v>=prices[i-1],h=v*.023;
     if(id==='market'){
      B(x,.78+h,-.39,.009,.088,.05,up?mint:rose);
      B(x,.78+h,-.39,.038,.046,.054,up?mint:rose);
     }else B(x,.77+h/2,-.39,.046,h,.053,brass);
    });
    break;
   }
   case 'camera':
    pillar(.34,.98);
    B(.34,.98,-.31,.157,.115,.267,ivory);
    B(.34,.98,-.161,.12,.099,.037,ink);
    B(.34,.98,-.137,.052,.052,.018,sky);break;
   case 'slate':
   case 'play':
    // Studio lighting truss and illuminated REC tally.
    for(const s of [-1,1]){
     const x=s*(id==='slate'?.81:.39);
     pillar(x,1.04);B(x,.99,-.304,.136,.154,.12,ink);
     B(x,.99,-.237,.119,.131,.021,ivory);
    }
    rail(id==='slate'?1.66:.83,1.08);B(.17,1.11,-.398,.161,.051,.056,rose);break;
   case 'board':
   case 'papers':
    pillar(.78,.93);B(.48,.78,-.412,.69,.411,.044,id==='board'?ivory:ink);
    for(let i=0;i<4;i++){
     const x=.24+i*.16;
     if(id==='board'){
      for(let j=0;j<=i%3;j++)B(x,.913-j*.113,-.41,.119,.08,.063,[brass,sky,rose,mint][i]);
     }else{
      B(x,.78,-.41,.124,.246,.059,ivory);
      for(let j=0;j<3;j++)B(x,.856-j*.043,-.41,.091,.012,.07,ink);
      B(x+.027,.705,-.41,.046,.04,.074,rose);
     }
    }break;
   case 'horn':
    pillar(.35,.91);
    for(let i=0;i<6;i++)B(.35,.91,-.38+i*.036,.083+i*.039,.084+i*.032,.038,i===5?brass:ivory);
    B(.35,.91,-.174,.207,.19,.021,ink);break;
   case 'code':
    pillar(.36,.88);B(.235,.844,-.414,.341,.315,.042,ink);
    for(let i=0;i<8;i++)B(.17+.023*(i%3),.95-i*.031,-.414,.104+.039*(i%4),.013,.051,[mint,rose,sky][i%3]);break;
   case 'network':
   case 'rack':
   case 'lock':
    for(const x of [-.399,.399])pillar(x,1.032);
    rail(.824,1.034);
    for(let i=0;i<5;i++){
     const x=.02+i*.075;
     if(id==='network')kit.drum(x,1.04,-.394,.014,.01,i%2?.13:.075,sky);
     else B(x,1.054,-.394,.045,.032,.066,id==='lock'&&i<2?rose:mint);
    }
    break;
   case 'tools':
   case 'cross':
    pillar(.32,.89);B(.21,.801,-.398,.43,.239,.045,ink);
    for(let i=0;i<5;i++){
     const x=.05+i*.078;
     B(x,.836,-.398,.021,.135,.06,ivory);
     B(x,.744,-.398,.046,.086,.073,i%2?accent:rose);
    }
  }
  const sign=kit.finish();
  sign.material.emissive.set(accent);
  root.userData.signal=t=>{
   sign.material.emissiveIntensity=.08+.06*Math.sin(t*3+root.position.x);
  };
 }
 return {batch,plant,equip,designs,tasks,bonus,explain};
})();
