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
  function drum(x,y,z,r,R,h,color,depth=1,segments=16){
   const p=(i,t)=>[x+Math.cos(i*Math.PI*2/segments)*(t?R:r),y+t*h,z+Math.sin(i*Math.PI*2/segments)*(t?R:r)*depth];
   for(let i=0;i<segments;i++){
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
  // Bevelled solid, rounded rectangular plan, exact original extents.
  function bevel(x,y,z,w,h,d,r,color){
   r=Math.max(0,Math.min(r,w*.24,d*.24,h*.30));
   if(r<.007)return box(x,y,z,w,h,d,color);
   const outline=(inset,Y)=>{const a=w/2-inset,b=d/2-inset,q=Math.max(.001,r-inset*.45);
    return [[-a+q,-b],[-a,-b+q],[-a,b-q],[-a+q,b],[a-q,b],[a,b-q],[a,-b+q],[a-q,-b]].map(([u,v])=>[x+u,y+Y,z+v]);};
   const rings=[outline(0,-h/2),outline(0,h/2-r*.55),outline(r*.48,h/2)];
   const c=new THREE.Color(color),rounded=(factor)=>c.clone().multiplyScalar(factor).getHex();
   for(let j=0;j<2;j++)for(let i=0;i<8;i++){const k=(i+1)%8;quad(rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i],j===1?rounded(1.13):color);}
   for(let i=0;i<8;i++){const k=(i+1)%8;tri([x,y-h/2,z],rings[0][k],rings[0][i],rounded(.82));tri([x,y+h/2,z],rings[2][i],rings[2][k],color);}
  }
  function geometry(){
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
   geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
   return geo;
  }
  function finish(){
   const mesh=new THREE.Mesh(geometry(),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.65}));
   parent.add(mesh);return mesh;
  }
  return {tri,quad,box,bevel,drum,geometry,finish};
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
  B(-.29,.484,-.36,.034,.952,.05,ink);
  B(-.29,.84,-.36,.045,.11,.06,accent);
  B(-.29,1,-.36,.37,.24,.055,ink);
  B(-.29,.886,-.36,.362,.018,.065,accent);
  const mark=(x,y,w,h,color=accent,a=0,depth=.078)=>B(x-.29,y+1,-.36,w,h,depth,color,a);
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
   case 'tools':for(const s of [-1,1]){mark(0,0,.22,.031,brass,s*.69);mark(s*.09,.069,.063,.045,ivory,s*.69,.086)}break;
  }
  const sign=kit.finish();
  sign.material.emissive.set(accent);
  root.userData.signal=t=>{
   sign.material.emissiveIntensity=.08+.06*Math.sin(t*3+root.position.x);
  };
 }
 return {batch,equip,designs,tasks,bonus,explain};
})();
