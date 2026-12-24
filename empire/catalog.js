// One vertex-coloured assembly per rigid body. Only moving parts and
// replaceable displays get separate draw calls.
window.EmpireCatalog=(()=>{
 const builders={},shared=new Map(),leases=new WeakMap();
 // Live copies share the rigid assembly. A ghost can replace its material.
 function release(mesh){
  const lease=leases.get(mesh);if(!lease)return false;
  leases.delete(mesh);
  if(mesh.material!==lease.mat)mesh.material.dispose();
  if(!--lease.count){
   lease.variants?.forEach(geo=>geo.dispose());
   lease.geo.dispose();lease.mat.dispose();shared.delete(lease.key);
  }
  return true;
 }
 function build(type,level=1,style={},garage=false){
  const m=OfficeContacts.models[type],g=new THREE.Group(),kit=OfficeModels.batch(g);
  const {box:B,bevel:V,drum:C}=kit,{DESK:H,SEAT,COUNTER,PANEL}=OfficeContacts;
  const dark=style.shadow||0x122135,trim=garage?0xf9a347:style.cyan||0x49dccc,
   gold=style.gold||0xf3bd59,stone=garage?0x9caab4:style.frameBand||0xf2eee6,
   steel=0x657481,oak=garage?0xb47c51:0x9b6946,blue=0x274854,red=0xd86b52;
  // Premium ergonomic seat; same exact employee contact and sliding pivot.
  function chair(a,cloth=blue,high=.22){
   const sliding=type==='desk'||type==='security'||type==='ceo'||type==='sysadmin';
   const assembly=sliding?OfficeModels.batch(g):kit;
   const {box:B,bevel:V,drum:C}=assembly;
   const {x,z}=a,back=Math.sign(z)||1;
   C(x,0,z,.040,.035,.026,dark,1,8);C(x,.026,z,.019,.023,SEAT-.067,steel,1,8);
   for(let i=0;i<5;i++){const q=i*Math.PI*2/5,dx=Math.cos(q),dz=Math.sin(q);
    const foot=(r,w,y)=>[x+dx*r-dz*w,y,z+dz*r+dx*w];
    assembly.quad(foot(.018,-.015,.026),foot(.12,-.012,.013),foot(.12,.012,.013),foot(.018,.015,.026),steel);
    C(x+dx*.116,.002,z+dz*.116,.023,.023,.025,dark,1,8);
   }
   V(x,SEAT-.020,z,.275,.04,.205,.018,cloth);V(x,SEAT-.038,z,.25,.018,.188,.005,dark);
   V(x,SEAT+high/2-.012,z+back*.105,.25,high,.050,.016,dark);
   V(x,SEAT+high/2-.012,z+back*.078,.219,high*.88,.038,.014,cloth);
   for(let i=0;i<4;i++)V(x,SEAT+high*.18+i*high*.185,z+back*.056,.177,.012,.007,.002,i%2?0x70858b:cloth);
   V(x,SEAT+high*.92,z+back*.095,.18,.04,.045,.009,steel);
   for(const i of [-1,1]){V(x+i*.126,SEAT+.04,z+back*.018,.018,.105,.023,.003,steel);V(x+i*.126,SEAT+.093,z-back*.012,.029,.022,.122,.005,dark);}
   if(sliding)g.userData.chair=rigid(g,assembly,[type,cloth,high,trim].join(":"));
  }
  function table(x,z,w,d,top=stone,h=H){
   for(const i of [-1,1]){const u=x+i*(w/2-.067);
    for(const k of [-1,1])V(u,h*.48,z+k*d*.29,.037,h-.027,.039,.006,dark);
    V(u,.012,z,.058,.024,d*.81,.005,steel);B(u,h-.065,z,.024,.026,d*.61,steel);
   }
   V(x,h-.046,z-d*.34,w*.78,.065,.028,.007,oak);
   V(x,h-.023,z,w-.016,.046,d,.012,oak);V(x,h-.005,z,w-.033,.014,d-.029,.004,top);
   B(x,h-.024,z+d/2+.0015,w*.94,.008,.004,0xc9a16d);V(x+w*.28,h+.002,z-d*.32,.094,.006,.034,.002,dark);
  }
  function keys(a){
   const {x,y,z}=a.hand;V(x,y-.021,z,.255,.011,.078,.003,dark);
   for(let row=0;row<3;row++)for(let k=0;k<8;k++)B(x+(k-3.5)*.026,y-.014,z+(row-1)*.019,.021,.003,.014,row===2&&k<2?trim:0x86949a);
   V(x+.184,y-.011,z,.055,.018,.082,.008,0x33434b);B(x+.184,y,z+.016,.008,.005,.021,trim);
  }
  function monitor(x,y,z,w,dir=1,accent=trim,replace=false){
   const h=w*.57,v=y+.055+h*.5;
   V(x,y+.008,z,.29*w,.016,.093,.004,steel);V(x,y+.041,z,.039,.074,.035,.004,dark);
   V(x,v,z,w,h,.029,.008,dark);B(x,v,z-dir*.018,w*.43,h*.46,.008,steel);
   const panel=replace?OfficeModels.batch(g):kit;
   panel.bevel(x,v,z+dir*.018,w-.016,h-.016,.006,.002,0x142a37);
   const sx=x-dir*w*.32,front=z+dir*.024;
   const pixel=(x0,y0,z0,w0,h0,c)=>{const a=[x0-w0/2,y0-h0/2,z0],b=[x0+w0/2,y0-h0/2,z0],cc=[x0+w0/2,y0+h0/2,z0],d=[x0-w0/2,y0+h0/2,z0];panel.quad(a,b,cc,d,c);};
   pixel(x,v+h*.335,front+dir*.005,w*.91,h*.12,0x486873);pixel(sx,v-h*.065,front+dir*.003,w*.19,h*.53,0x233d48);
   for(let i=0;i<4;i++)pixel(sx,v+h*(.13-i*.12),front+dir*.007,w*.12,.008,i===0?accent:0xb6c1ba);
   for(let i=0;i<5;i++)pixel(x+dir*w*.10,v+h*(.18-i*.10),front+dir*.006,w*(.32+(i%3)*.055),.007,i%2?0x80a1ae:accent);
   for(let i=0;i<4;i++)pixel(x+dir*w*(.15+i*.105),v-h*.29+(i%3)*.010,front+dir*.009,w*.055,.016+(i%3)*.010,0x5eaa9b);
   B(x,v-h/2+.011,z+dir*.022,w*.18,.005,.012,0xc3b082);
   if(replace){const screen=panel.finish();screen.userData.isDeskScreen=true;(g.userData.screenMeshes??=[]).push(screen);(g.userData.originalScreenMaterials??=[]).push(screen.material);}
  }
  g.name='catalog:'+type;g.userData.level=level;g.userData.contacts=m;
  builders[type]({type,level,m,g,kit,B,V,C,H,SEAT,COUNTER,PANEL,dark,trim,gold,stone,steel,oak,blue,red,chair,table,keys,monitor});
  const key=[type,level,trim,stone,gold,dark,oak].join('/');
  const body=rigid(g,kit,key);Object.defineProperty(g.userData,"privateBaseBody",{value:body,enumerable:false});
  // Swap only the geometry, retaining the mesh, picking tags and material.
  // Cache the small set of variants for the lifetime of the shared body.
  if(type==='lounge_tv'||type==='lounge_console'){
   const lease=leases.get(body);
   lease.variants??=new Map();
   g.userData.setLoungeState=state=>{
    if(!leases.has(body))return;
    if(state&&!lease.variants.has(state)){
     const parts=OfficeModels.batch(g);
     builders[type]({B:parts.box,kit:parts,dark,steel,oak,stone,gold,state});
     lease.variants.set(state,parts.geometry());
    }
    body.geometry=state?lease.variants.get(state):lease.geo;
   };
  }
  if(m.operators&&!m.seats.length)body.position.z=["itsec","invest_terminal"].includes(type)?-.25:-.335;
  return g;
 }
 function rigid(g,kit,key){
  let lease=shared.get(key),body;
  if(!lease){
   body=kit.finish();
   lease={key,geo:body.geometry,mat:body.material,count:0};shared.set(key,lease);
  }else{
   body=new THREE.Mesh(lease.geo,lease.mat);g.add(body);
  }
  lease.count++;leases.set(body,lease);
  body.castShadow=body.receiveShadow=true;
  return body;
 }
 function seat(g,ch,i=0){
  const a=g.userData.contacts.seats[i];
  ch.position.set(a.x,a.y,a.z);ch.rotation.y=a.facing;ch.userData.contact=a;
  ch.userData.station=g.userData.contacts.type;ch.userData.chair=g.userData.chair;g.add(ch);
  if(!i)Object.assign(g.userData,{character:ch,worker:ch,seatLocalPos:ch.position.clone(),seatLocalRotY:a.facing});
  ch.userData.update?.(0);
 }
 builders.desk=({level,m,B,V,H,oak,gold,stone,dark,steel,trim,chair,table,keys,monitor})=>{
  chair(m.seats[0],0x52646b,.17+level*.03);table(0,-.05,.91,.46,0xd1b38c);keys(m.seats[0]);
  V(0,H+.072,-.272,.88,.14,.045,.009,0x51645e);B(0,H+.146,-.272,.85,.009,.039,gold);
  V(-.306,H+.023,.026,.13,.042,.146,.006,stone);B(-.306,H+.049,.026,.10,.009,.111,oak);
  const dual=level>=2;
  for(const x of dual?[-.178,.178]:[0])monitor(x,H,-.102,dual?.338:.394,1,trim,true);
  V(.359,H/2,-.03,.108,H-.033,.28,.009,dark);V(.359,H*.46,.122,.074,H*.78,.017,.005,steel);
  for(let i=0;i<level;i++)B(.36,.055+i*Math.min(.035,.15/Math.max(1,level-1)),.113,.065,.011,.008,trim);

 };
 builders.ceo=({m,B,V,C,H,gold,oak,dark,stone,chair,table,monitor})=>{
  chair(m.seats[0],0x79564a,.336);table(0,.054,.94,.46,0xd3bc98);
  B(0,H*.5,.249,.82,H-.046,.024,dark);
  for(let i=-6;i<=6;i++)B(i*.057,H*.5,.265,.014,.15,.012,gold);
  B(0,H+.003,-.102,.35,.006,.14,dark);B(.052,H+.008,-.104,.154,.006,.119,stone);
  monitor(-.267,H,.077,.24,-1,gold);
  C(.324,H,.073,.065,.037,.036,gold);C(.324,H+.036,.073,.014,.014,.13,dark);
  C(.324,H+.166,.073,.094,.055,.076,gold);
 };
 builders.manager=({m,B,H,oak,stone,trim,blue,chair,table,keys,monitor})=>{
  chair(m.seats[0]);chair(m.seats[1],oak,.17);table(0,0,.833,.334);keys(m.seats[0]);
  monitor(-.248,H,.015,.233,-1);
  for(let i=0;i<3;i++)B(.176+i*.016,H+.005+i*.009,.046,.176,.009,.132,[blue,trim,stone][i]);
  B(.22,H+.034,.047,.107,.008,.01,blue,.04);
 };
 builders.reception=({level,m,B,V,C,COUNTER:h,blue,trim,stone,gold,keys,monitor})=>{
  V(0,(h-.012)/2,.22,1.58,h-.012,.37,.036,0x476761);
  V(0,.17,.414,1.44,.26,.034,.008,0x9a6f4a);
  for(const x of [-.79,.79]){
   C(x,0,.22,.186,.186,h,blue);C(x,h-.035,.22,.188,.188,.033,gold);
   C(x,h,.22,.19,.19,.024,stone);
  }
  B(0,h-.011,.216,1.59,.022,.415,stone);
  for(let i=-12;i<=12;i++)B(i*.06,.173,.438,.026,.247,.017,i%2?0x6a4732:0xb58a5b);
  V(0,.19,.461,.34,.16,.026,.008,0x25424b);
  for(let i=-1;i<=1;i++)B(i*.058,.186,.45,.039,.127-Math.abs(i)*.047,.015,gold);
  for(const a of level>1?m.staff.slice(1):[m.staff[0]]){
   monitor(a.x,h,.167,.25,-1);keys(a);
  }
  C(.74,h+.024,.25,.055,.049,.044,gold);C(.74,h+.068,.25,.012,.012,.02,blue);
 };

 function rack({B,dark,steel,trim,red},x,z,w,n){
  B(x,.49,z,w,.98,.46,dark);
  for(const s of [-1,1])B(x+s*(w/2-.022),.5,z+.234,.026,.95,.027,steel);
  for(let i=0;i<n;i++){
   const y=.09+.82*i/n;
   B(x,y,z+.237,w-.088,.72/n,.022,i%2?steel:0x293d54);
   for(let j=0;j<4;j++)B(x-w*.26+j*.028,y,z+.254,.014,.017,.013,j===3&&i%3===0?red:trim);
   B(x+w*.195,y,z+.254,w*.23,.017,.009,dark);
  }
  B(x,.967,z+.24,w-.08,.018,.02,trim);
 }
 builders.server=k=>{
  rack(k,0,.195,.62,10);
  for(let j=-1;j<=1;j++)k.C(j*.155,.98,.195,.066,.066,.01,k.steel);
 };
 builders.itinfra=k=>{
  rack(k,-.216,.12,.385,7);rack(k,.216,.12,.385,8);
  for(let i=-1;i<=1;i++){
   const z=.11+i*.079;
   k.B(0,1.035,z,.52,.021,.022,i?k.trim:k.gold);
   for(const x of [-.25,.25])k.B(x,1,z,.021,.08,.022,i?k.trim:k.gold);
  }
  k.B(0,.39,.402,.38,.16,.084,k.dark);
  for(let i=-3;i<=3;i++)k.B(i*.046,.39,.449,.026,.045,.02,k.gold);
 };
 builders.itservice=({B,C,table,monitor,COUNTER:h,steel,red,trim,stone,dark})=>{
  table(0,.203,.91,.544,steel,h);monitor(-.165,h,.133,.384);
  B(.239,h+.154,.143,.282,.308,.162,dark);
  B(.239,h+.16,.231,.251,.254,.017,trim);
  B(.239,h+.15,.244,.065,.17,.017,stone);B(.239,h+.15,.25,.17,.065,.017,stone);
  for(let i=0;i<4;i++)C(.136+i*.051,h,.35,.017,.017,.123,i%2?red:dark);
  B(-.125,h+.013,.392,.34,.026,.119,dark);
 };
 builders.itdev=({B,COUNTER:h,table,monitor,blue,trim,dark,stone})=>{
  table(0,.184,.917,.58,blue,h);
  B(0,h+.282,.081,.017,.19,.015,dark);
  for(const i of [-1,1]){
   monitor(i*.209,h,.081,.398);
   B(i*.082,h+.387,.085,.023,.127,.03,trim,i*.58);
   B(i*.082,h+.49,.085,.023,.127,.03,trim,-i*.58);
  }
  B(0,h+.435,.085,.022,.184,.03,stone,-.25);
  for(const i of [-1,1])B(i*.09,h+.01,.386,.17,.02,.114,dark,.015*i);
 };
 builders.sysadmin=({m,level,B,H,chair,table,keys,monitor,steel,dark,red,trim})=>{
  table(0,-.071,.93,.49,steel);chair(m.seats[0],dark);keys(m.seats[0]);
  monitor(-.113,H,-.084,.383,1,red);
  B(.257,H+.162,-.081,.227,.324,.225,dark);
  for(let i=0;i<Math.min(level,4);i++)B(.255,H+.067+i*.061,.038,.187,.024,.015,trim);
  B(-.317,H+.044,.1,.18,.088,.128,red);B(-.317,H+.095,.1,.092,.02,.03,dark);
 };

 builders.security=({level,m,B,C,H,chair,table,keys,monitor,dark,steel,trim,red})=>{
  chair(m.seats[0],dark);table(0,-.074,.939,.505,steel);keys(m.seats[0]);
  for(let i=-1;i<=1;i++){
   monitor(i*.29,H,-.095,.272,1,i?trim:red);
   if(level>1)monitor(i*.29,H+.218,-.095,.272);
  }
  C(.366,H,.103,.057,.043,.039,dark);C(.366,H+.039,.103,.014,.014,.072,red);
  B(-.36,H+.062,.088,.072,.124,.062,dark);B(-.38,H+.162,.088,.01,.076,.01,steel);
 };
 builders.itsec=({B,C,dark,trim,steel,blue,red})=>{
  for(const s of [-1,1]){
   B(s*.322,.455,.065,.132,.894,.446,dark);
   B(s*.322,.45,.297,.043,.821,.018,trim);
   B(s*.322,.053,.065,.207,.106,.573,steel);
  }
  B(0,.895,.064,.781,.118,.45,steel);
  B(0,.473,.054,.525,.775,.137,blue);
  B(0,.453,.145,.284,.23,.041,trim);
  for(let i=0;i<9;i++){
   const a=Math.PI*i/8;
   B(.097*Math.cos(a),.569+.097*Math.sin(a),.145,.048,.045,.04,trim,a);
  }
  B(0,.456,.17,.041,.092,.019,dark);
  C(.285,0,.387,.058,.041,.4,steel);B(.285,.432,.387,.14,.088,.109,dark);
  B(.285,.432,.447,.098,.019,.016,red);
 };

 builders.meeting=({m,B,C,H,chair,table,blue,oak,stone,trim,dark})=>{
  table(0,0,1.42,.346,oak);
  for(const s of [-1,1])C(s*.71,H-.022,0,.173,.173,.022,oak);
  m.seats.forEach((a,i)=>{
   chair(a,i===0?blue:dark,.169);
   B(a.x,H+.004,a.hand.z*.81,.236,.008,.102,i===3?stone:dark);
   B(a.x,H+.009,a.hand.z*.81,.188,.003,.078,i===3?oak:blue);
   B(a.x,H+.012,a.hand.z*.81,.119,.003,.009,trim);
  });
  C(0,H,0,.072,.062,.032,dark);C(0,H+.032,0,.05,.05,.006,trim);
 };

 function glassPane(parent,x,y,w,h){
  const pane=new THREE.Mesh(new THREE.BoxGeometry(w,h,.018),new THREE.MeshStandardMaterial({
   color:0x79c6d9,roughness:.18,transparent:true,opacity:.32,depthWrite:false}));
  pane.position.set(x,y,0);parent.add(pane);return pane;
 }
 function partition({type,g,m,B,steel,dark,stone,oak,trim,gold}){
  const w=m.footprint.w,glass=type.startsWith('glass'),door=type.endsWith('door'),entry=type==='entrance_door';
  const half=OfficeContacts.DOOR_HALF;
  if(!entry){
   for(const s of [-1,1])B(s*(w/2-.016),.598,0,.028,1.19,.075,dark);
   B(0,1.17,0,w,.06,.088,steel);
  }
  if(!door){
   B(0,.044,0,w-.064,.088,.072,dark);
   if(glass){
    glassPane(g,0,.61,w-.032,1.077);
   }else{
    B(0,.61,0,w-.038,1.083,.054,stone);
    for(let i=1;i<w*10;i++)B(i*.1-w/2,.287,0,.058,.391,.063,oak);
    B(0,.505,0,w-.017,.019,.081,trim);
   }
   return;
  }
  if(entry){
   // Keep the frame below the 1.08 m wall opening and use a single header.
   for(const s of [-1,1])B(s*(half+.08),.535,0,.16,1.07,.083,dark);
   B(0,1.022,0,.68,.052,.08,dark);
   const sliders=[];
   for(const s of [-1,1]){
    const slider=new THREE.Group(),panel=OfficeModels.batch(slider);
    slider.position.set(s*half/2,0,.056);g.add(slider);sliders.push(slider);
    const pane=glassPane(slider,0,.49,half-.012,.962);pane.name="EntranceClearPane";
    panel.box(0,.026,0,half-.012,.032,.03,dark);
    panel.box(-s*.133,.49,0,.022,.18,.04,steel);panel.finish();
   }
   let t=0;
   g.userData.updateDoor=(open,dt)=>{
    t+=(Number(open)-t)*(1-Math.exp(-10*Math.min(.06,Math.max(0,dt||0))));
    sliders[1].position.x=half*(.5+t);sliders[0].position.x=-sliders[1].position.x;
   };
   return;
  }
  for(const s of [-1,1])B(s*(half+.08),.567,0,.153,1.134,.083,steel);
  B(0,1.057,0,.7,.167,.077,dark);if(!glass)B(0,1.055,0,.47,.026,.087,trim);
  const pivot=new THREE.Group(),leaf=OfficeModels.batch(pivot);
  pivot.position.x=-half;pivot.userData.isAnimatedDoor=true;g.add(pivot);
  if(glass)glassPane(pivot,half,.49,.656,.938);
  else leaf.box(half,.49,0,.656,.938,.041,oak);
  for(const x of [.016,.661])leaf.box(x,.49,0,.025,.956,.053,dark);
  for(const y of glass?[.038,.94]:[.038,.58,.94])leaf.box(half,y,0,.67,.038,.059,glass?dark:steel);
  leaf.box(.575,.455,0,.103,.025,.116,gold);leaf.finish();
  pivot.children.forEach(q=>Object.assign(q.userData,{isDoorLeaf:true,noCollision:true}));
  g.userData.hingePivot=pivot;g.userData.doorLeaf=pivot;
 }
 for(const m of Object.values(OfficeContacts.models))if(m.mount==='edge')builders[m.type]=partition;

 function plant({g,C,type,stone,oak,gold,dark,red}){
  const palm=type==='plant_palm',cactus=type==='plant_cactus';
  C(0,0,0,.1,.143,.18,cactus?oak:stone);C(0,.15,0,.145,.145,.018,gold);
  C(0,.179,0,.131,.131,.012,dark);
  if(cactus){
   C(0,.19,0,.064,.06,.354,0x297558);C(0,.544,0,.06,.02,.044,0x61b574);
   for(const s of [-1,1]){
    const y=.306+s*.05;
    C(s*.074,y,0,.084,.085,.064,0x418f58,.4);
    C(s*.13,y,0,.038,.03,.164,0x50ac72);
    C(s*.13,y+.164,0,.028,.009,.038,red);
   }
   for(let i=0;i<5;i++)C(.062*Math.sin(i*1.25),.208,.062*Math.cos(i*1.25),.007,.006,.326,0x85cb7e);
   return;
  }
  const h=palm?.788:.388;
  C(0,.18,0,.041,.023,h-.18,palm?oak:0x296346);
  const canopy=new THREE.Group(),leaf=OfficeModels.batch(canopy);g.add(canopy);canopy.position.y=h;
  for(let i=0;i<12;i++){
   const a=i*2.4,c=Math.cos(a),s=Math.sin(a),dy=i%4*.053;
   const point=(t,u)=>[.212*t*c-u*s,(palm?dy:dy*1.52)*t+Math.sin(t*Math.PI)*.088-(palm?.105:.043)*t*t,.212*t*s+u*c];
   for(let j=0;j<8;j++){
    const t=j/8,v=(j+1)/8,w=Math.sin(t*Math.PI)*(palm?.052:.074);
    for(const side of [-1,1])leaf.quad(point(t,0),point(t,w*side),point(v,w*side*(palm?.56:.78)),point(v,0),[0x207761,0x53ad68,0x80be58][(i+side+3)%3]);
   }
  }
  leaf.finish();g.userData.sway=t=>{canopy.rotation.z=.026*Math.sin(t)};
 }
 for(const kind of ['palm','monstera','cactus'])builders['plant_'+kind]=plant;
 builders.bookshelf=({B,oak,steel,stone,gold,blue,red,trim})=>{
  for(const x of [-.424,.424])B(x,.498,0,.039,.980,.297,steel);
  for(let i=0;i<=4;i++){
   const y=.018+i*.239;
   B(0,y,0,.891,.036,.321,oak);if(i===4)break;
   const divider=i%2?.185:-.18;
   B(divider,y+.119,0,.022,.231,.276,gold);
   for(let j=0;j<13;j++){
    const x=-.36+j*.06,h=.124+(j*7+i)%5*.017;
    if(Math.abs(x-divider)<.055)continue;
    B(x,y+.018+h/2,.016,.052,h,.201,[stone,blue,trim,red,steel][(i+j)%5]);
    B(x,y+.055,.118,.043,.01,.004,gold);
   }
  }
 };
 for(let i=1;i<=3;i++)builders['painting_'+i]=({m,B,kit,oak,stone,blue,red,gold,trim})=>{
  const w=m.footprint.w,h=i===2?.72:.42;
  B(0,0,0,w,h,.029,oak);B(0,0,.016,w-.032,h-.032,.008,stone);
  B(0,0,.026,w-.077,h-.077,.004,[0,blue,red,trim][i]);
  for(let j=0;j<14;j++){
   const a=j*Math.PI/7,b=(j+1)*Math.PI/7;
   const p=t=>[w*.16+.061*Math.cos(t),h*.146+.061*Math.sin(t),.034];
   kit.tri([w*.16,h*.146,.034],p(a),p(b),gold);
  }
  for(let j=0;j<i+2;j++){
   const x=(j/(i+2)-.5)*(w-.08),y=.04-h/2,z=.04+j*.005;
   kit.tri([x,y,z],[x+.07,(j%2?.12:-.085)*h,z],[Math.min(w/2-.04,x+.239),y,z],j%2?stone:0x184558);
  }
 };

 // Each lounge furnishing is a single opaque vertex-coloured assembly.
 const playerColors=[0xff784c,0x55ecd6];
 builders.lounge_sofa=({B,V,SEAT,dark,oak})=>{
  const shell=0x334c4a,cloth=0x5a8172,piping=0xb6a37a;
  for(const x of [-.8,.8])for(const z of [-.29,.245])B(x,.026,z,.09,.052,.09,oak);
  B(0,.057,-.04,1.89,.052,.694,shell);
  B(0,.062,.309,1.84,.018,.012,oak);
  B(0,.197,-.349,1.86,.316,.125,shell);
  for(const side of [-1,1]){
   const x=side*.418;
   V(x,SEAT-.022,.094,.79,.044,.424,.012,cloth);
   B(x,SEAT-.01,.309,.76,.012,.008,piping);
   V(x,.235,-.18,.79,.272,.221,.042,cloth);
   B(x,.367,-.18,.75,.023,.182,0x30a4a4);
   B(x,.315,-.067,.705,.012,.012,piping);
   V(side*.895,.153,.018,.148,.207,.778,.024,shell);
   V(side*.895,.258,.021,.136,.049,.747,.012,cloth);
   B(side*.895,.284,.02,.094,.009,.68,piping);
   B(side*.7,.21,-.006,.174,.179,.104,playerColors[side<0?0:1],-side*.21);
   B(side*.7,.21,.048,.036,.035,.01,0xffefd7,.78);
  }
 };
 builders.lounge_tv=({B,kit,dark,steel,oak,state})=>{
  for(const x of [-.35,.35])B(x,.031,0,.104,.062,.311,dark);
  B(0,.109,.009,.932,.123,.384,oak);
  B(0,.115,.203,.875,.08,.012,dark);
  B(0,.182,.009,.952,.032,.408,0x244356);
  B(0,.253,-.05,.159,.119,.076,steel);
  B(0,.211,-.025,.445,.023,.155,dark);
  B(0,.516,-.052,.96,.512,.061,0x101d30);
  B(0,.519,-.017,.91,.454,.012,state?0x6152d6:0x162638);
  B(0,.274,-.018,.062,.011,.014,state?playerColors[1]:0xff714c);
  if(!state){
   kit.tri([-.45,.74,-.01],[.23,.74,-.01],[-.45,.36,-.01],0x21384c);
   return;
  }
  // Sunset circuit. Broad colour blocks stay legible on a phone.
  const rect=(x,y,w,h,z,color)=>kit.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],color);
  rect(-.453,.484,.906,.132,-.009,0xff7689);
  for(let i=0;i<16;i++){
   const sun=a=>[.17+.115*Math.cos(a),.586+.115*Math.sin(a),-.007];
   kit.tri([.17,.586,-.007],sun(i*Math.PI/8),sun((i+1)*Math.PI/8),0xffe270);
  }
  for(const side of [-1,1]){
   kit.tri([side*.45,.45,-.005],[side*.31,.627,-.005],[0,.45,-.005],0x373581);
   rect(side<0?-.414:.233,.681,.18,.036,-.004,playerColors[side<0?0:1]);
  }
  rect(-.453,.293,.906,.19,-.003,0x24b7bb);
  for(const [w,z,color] of [[.42,0,0xfff0cc],[.36,.002,0x292854]])
   kit.quad([-w,.293,z],[w,.293,z],[w*.13,.5,z],[-w*.13,.5,z],color);
  rect(-.011,.303,.022,.07,.004,0xfff9df);
  rect(-.006,.41,.012,.041,.004,0xfff9df);
  for(const i of [0,1]){
   const x=i?.09:-.129,y=i?.395:.328,w=i?.12:.174;
   rect(x-w*.5,y,w,.052,.006,playerColors[i]);
   rect(x-w*.31,y+.051,w*.62,.032,.008,0xeaffff);
   rect(x-w*.33,y+.012,w*.66,.014,.01,dark);
  }
  B(0,.76,-.056,.88,.018,.073,playerColors[1]);
 };
 function gamepad(B,x,y,z,index){
  const color=playerColors[index],ink=0x122238;
  B(x,y,z,.157,.041,.078,color);
  for(const side of [-1,1])B(x+side*.063,y-.009,z+.024,.049,.054,.096,color,side*.17);
  B(x-.052,y+.022,z,.041,.009,.014,ink);
  B(x-.052,y+.023,z,.014,.01,.042,ink);
  for(const side of [-1,1])B(x+.052+side*.012,y+.023,z+side*.01,.017,.011,.017,ink);
  B(x,y,z-.04,.055,.018,.008,ink);
 }
 function handheld(torso,index){
  const parts=OfficeModels.batch(torso);
  gamepad(parts.box,0,0,0,index);
  const mesh=rigid(torso,parts,"gamepad/"+index);
  mesh.position.set(0,.1,.152);mesh.rotation.x=-.21;
  return mesh;
 }
 builders.lounge_console=({B,dark,oak,state=0})=>{
  B(0,.025,0,.427,.05,.403,dark);
  B(0,.133,-.012,.382,.18,.33,0x244356);
  B(0,.205,.152,.279,.018,.012,oak);
  B(0,.244,0,.476,.052,.442,oak);
  B(0,.272,0,.465,.015,.43,dark);
  B(0,.363,-.105,.349,.144,.139,dark);
  for(const side of [-1,1])B(side*.173,.37,-.105,.044,.186,.182,0xfff6df,side*.1);
  B(0,.44,-.105,.285,.015,.13,0x364865);
  B(-.031,.38,-.031,.172,.016,.009,0x040d18);
  B(.109,.38,-.031,.027,.02,.01,playerColors[1]);
  for(const i of [0,1]){
   const x=i?.111:-.111;
   B(x,.287,.098,.189,.016,.16,0x405874);
   if(!(state&(1<<i)))gamepad(B,x,.33,.079,i);
  }
 };
 builders.lounge_pod=({B,SEAT,dark,steel,trim,stone,oak})=>{
  B(0,.017,0,.92,.034,.93,dark);
  B(0,.368,-.416,.861,.69,.083,steel);
  for(const x of [-.428,.428]){
   B(x,.364,-.026,.083,.664,.745,dark);
   B(x,.385,.354,.085,.718,.11,stone);
   B(x,.746,-.025,.122,.043,.798,steel);
   B(x,.681,.409,.09,.028,.023,trim);
  }
  // An open skylight keeps the person visible from the office camera.
  B(0,.742,-.373,.767,.034,.135,dark);
  B(0,.745,.356,.784,.033,.099,steel);
  B(0,.735,.411,.516,.019,.023,trim);
  for(let i=-5;i<=5;i++)B(i*.065,.382,-.363,.022,.46,.017,oak);
  B(0,SEAT/2+.011,-.172,.557,SEAT-.022,.367,0x176467);
  B(0,.192,-.32,.557,.177,.081,0x1e7777);
  for(const x of [-.276,.276])B(x,.163,-.166,.046,.027,.285,trim);
  B(0,.036,.246,.594,.021,.325,0x2d555f);
 };

 builders.coffee=({g,B,C,COUNTER:h,stone,oak,steel,dark,red,gold})=>{
  B(0,(h-.012)/2,.143,.762,h-.012,.555,oak);
  B(0,h-.014,.153,.825,.028,.632,dark);
  for(let i=-1;i<=1;i++)B(i*.237,.182,.428,.21,.316,.025,0x89553a);
  B(-.087,h+.166,.087,.446,.332,.265,red);
  B(-.087,h+.292,.27,.436,.126,.194,steel);
  B(-.087,h+.033,.295,.412,.066,.235,dark);
  for(const x of [-.21,.04]){
   C(x,h+.352,.125,.061,.092,.117,0x704637);C(x,h+.469,.125,.097,.097,.016,dark);
   C(x,h+.192,.321,.032,.032,.04,gold);B(x,h+.29,.37,.075,.025,.014,red);
  }
  C(.258,h,.135,.064,.057,.24,steel);C(.258,h+.24,.135,.081,.081,.026,gold);
  const mug=OfficeModels.batch(g);mug.drum(0,0,0,.041,.046,.09,stone);mug.drum(0,.09,0,.04,.04,.003,oak);
  mug.box(.046,.047,0,.035,.037,.018,stone);
  const cup=mug.finish();cup.position.set(.04,h+.066,.342);
  let reset=0;
  g.userData.takeBrewCup=()=>{cup.visible=false;reset=0};
  g.userData.placeUsedCupOnSide=()=>{cup.visible=true;cup.position.set(.259,h,.361);reset=3.5};
  g.userData.update=dt=>{if(reset>0&&(reset-=dt)<=0)cup.position.set(.04,h+.066,.342)};
 };
 builders.foodmachine=({B,C,dark,red,trim,stone,gold,blue,PANEL})=>{
  B(0,.497,0,.767,.994,.338,red);B(-.07,.613,.177,.539,.676,.027,dark);
  for(let i=0;i<4;i++){
   const y=.32+i*.151;B(-.07,y,.203,.531,.017,.087,stone);
   for(let j=0;j<5;j++){
    const x=-.275+j*.102,color=[trim,gold,red,blue,stone][(i+j)%5];
    if(i%2)C(x,y+.01,.206,.036,.032,.115,color);
    else B(x,y+.067,.209,.081,.116,.061,color);
    B(x,y+.067,.244,.045,.02,.005,stone);
   }
  }
  B(.282,.55,.18,.13,.376,.05,dark);B(.282,.662,.206,.1,.092,.016,trim);
  for(let i=0;i<3;i++)B(.282,PANEL+i*.042,.21,.079,.019,.016,stone);
  B(-.07,.157,.18,.427,.122,.042,dark);B(-.07,.097,.214,.43,.021,.061,blue);
 };
 builders.watercooler=({B,C,stone,blue,red,trim,dark,PANEL})=>{
  B(0,.258,0,.304,.496,.306,stone);B(0,.028,0,.326,.056,.337,blue);
  B(0,.344,.154,.242,.193,.018,dark);B(0,.239,.193,.252,.024,.094,blue);
  for(const x of [-.063,.063])B(x,PANEL,.19,.05,.058,.081,x<0?red:trim);
  C(0,.506,0,.066,.137,.084,blue);C(0,.59,0,.137,.137,.257,0x52adea);
  for(const y of [.608,.777,.826])C(0,y,0,.145,.145,.018,trim);
  C(0,.847,0,.137,.112,.032,blue);
 };

 function camera({B,C,dark,steel,red,trim},x,z,dir=1){
  C(x,0,z,.139,.11,.025,steel);C(x,.025,z,.022,.022,.452,dark);
  B(x,.522,z,.222,.176,.235,dark);
  B(x,.64,z,.161,.026,.067,red);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   B(x+.076*Math.cos(a),.524+.076*Math.sin(a),z+dir*.129,.034,.045,.086,steel,a);
  }
  B(x,.524,z+dir*.131,.081,.081,.045,trim);
 }
 builders.agency_studio=k=>{
  const {B,m,table,chair,monitor,keys,H,dark,trim,red,stone}=k;
  table(-.37,-.057,1,.46);chair(m.seats[0]);keys(m.seats[0]);monitor(-.37,H,-.098,.394);
  camera(k,.55,.336,-1);
  B(.453,.436,-.263,.868,.864,.066,dark);
  B(.453,.434,-.224,.815,.751,.022,trim);
  for(const s of [-1,1])B(.453+s*.34,.434,-.206,.047,.741,.019,stone);
  B(.453,.763,-.19,.088,.058,.019,red);
 };
 builders.agency_project=({B,m,chair,table,keys,monitor,H,steel,dark,red,gold,trim,stone})=>{
  table(0,-.061,1.87,.46,steel);
  B(0,.464,-.26,1.72,.919,.059,dark);
  for(let i=0;i<4;i++){
   const x=-.624+i*.416;
   B(x,.658,-.222,.39,.453,.02,stone);
   for(let j=0;j<=i;j++)B(x,.831-j*.102,-.207,.295,.073,.018,[red,gold,trim,steel][i]);
  }
  for(const a of m.seats){chair(a);keys(a);monitor(a.x,H,-.034,.303)}
 };
 builders.agency_contract_hub=({m,B,C,H,chair,table,oak,stone,gold,dark,red})=>{
  table(0,-.073,1.87,.478,oak);
  B(0,.237,-.28,1.75,.466,.136,dark);
  for(let i=-6;i<=6;i++){
   B(i*.126,.361,-.201,.102,.164,.035,i%2?oak:stone);
   B(i*.126,.314,-.178,.08,.019,.013,gold);
  }
  for(const a of m.seats){
   chair(a,dark,.24);B(a.x,H+.004,.061,.335,.008,.207,dark);
   B(a.x,H+.01,.071,.232,.006,.173,stone);
   for(let i=0;i<4;i++)B(a.x,H+.014,.008+i*.023,.164,.002,.006,oak);
   C(a.x+.07,H+.013,.129,.026,.026,.008,red);
   C(a.x+.194,H,.065,.037,.027,.074,gold);
  }
 };

 builders.media_studio=k=>{
  const {B,table,monitor,COUNTER:h,dark,stone,red,trim}=k;
  table(-.155,.217,.59,.507,dark,h);
  monitor(-.143,h,.146,.414);
  for(let i=0;i<6;i++)B(-.317+i*.069,h+.011,.373,.041,.022,.09,i%2?red:trim);
  camera(k,.318,.041);
  B(.319,.714,.043,.026,.173,.027,dark);
  for(let i=0;i<18;i++){
   const a=i*Math.PI/9;
   B(.318+.132*Math.cos(a),.778+.132*Math.sin(a),.053,.034,.051,.041,stone,a);
  }
 };
 builders.media_ads=({B,C,table,COUNTER:h,dark,red,stone,gold,trim,kit})=>{
  table(0,.176,.929,.575,dark,h);
  B(0,.64,.078,.833,.523,.065,0x743ac2);
  B(0,.64,.116,.744,.431,.023,red);
  kit.quad([-.23,.594,.137],[.119,.492,.137],[.119,.804,.137],[-.23,.691,.137],stone);
  B(-.154,.542,.142,.061,.17,.028,gold,.31);
  for(const s of [-1,0,1])B(.242,.65+s*.109,.142,.138,.027,.014,gold,s*.36);
  for(let i=0;i<4;i++)C(-.234+i*.146,h,.367,.05,.05,.038,i===1?red:trim);
 };

 builders.trade_terminal=({B,COUNTER:h,PANEL,table,dark,steel,trim,red,gold})=>{
  table(0,.202,.923,.546,steel,h);
  for(const s of [-1,1]){
   B(s*.262,h+.118,.14,.047,.236,.05,dark);
   B(s*.177,PANEL,.37,.302,.044,.127,s===1?trim:red);
   B(s*.177,PANEL+.024,.37,.108,.006,.014,dark);
   if(s===1)B(.177,PANEL+.024,.37,.014,.006,.082,dark);
  }
  B(0,.743,.144,.88,.405,.055,dark);
  for(let i=0;i<13;i++){
   const x=(i-6)*.061,y=.632+.017*i+.045*Math.sin(i*1.41),color=i%3===2?red:trim;
   B(x,y,.18,.009,.128,.012,color);
   B(x,y,.18,.034,.04+.023*(i%3),.015,color);
   B(x,.563,.18,.044,.012,.014,i%4?steel:gold);
  }
 };

 builders.invest_terminal=({B,C,dark,blue,trim,gold,stone,COUNTER:h})=>{
  C(0,0,.123,.375,.327,.072,dark,.893);
  C(0,.072,.123,.286,.337,h-.072,blue,.895);
  C(0,h,.123,.423,.423,.043,gold,.873);
  B(0,.673,-.064,.675,.494,.087,dark);
  B(0,.676,-.016,.587,.409,.022,blue);
  for(let i=0;i<5;i++){
   const height=.069+i*.058;
   B((i-2)*.103,.496+height*.5,.002,.071,height,.018,i===4?trim:gold);
  }
  for(const s of [-1,1])for(let i=0;i<(s<0?4:7);i++)
   C(s*.246,h+.043+i*.026,.228,.081,.081,.025,i%2?gold:0xdc913d);
  B(0,h+.053,.328,.231,.019,.136,dark);B(0,h+.065,.328,.192,.007,.096,stone);
 };
 return {build,seat,builders,release,rigid,handheld};
})();
