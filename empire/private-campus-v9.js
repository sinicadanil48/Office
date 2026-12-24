/* Branch-specific architecture extends, rather than replaces, the approved V8
 * facade. Campus objects are miniature fictional props outside the build grid. */
window.BranchCampusV9=(()=>{
function landscape(parent,path){
 const root=new THREE.Group();root.name=path?'V9 Spectrum industrial campus':'V9 Bureau civic campus';parent.add(root);
 const kit=OfficeModels.batch(root);
 // Space for the full-width tower: translate side assets and paths, never
 // scale the parked cars, seating, trees, gates, or equipment meshes.
 const sideOffset=1.18,frontOffset=1.47,sideX=x=>Math.abs(x)>=2.20?x+Math.sign(x)*sideOffset:x;
 const B=(x,y,z,...args)=>kit.box(sideX(x),y,z,...args),V=(x,y,z,...args)=>kit.bevel(sideX(x),y,z,...args),D=(x,y,z,...args)=>kit.drum(sideX(x),y,z,...args);
 const rawB=(...args)=>kit.box(...args),rawV=(...args)=>kit.bevel(...args);
 const road=0x3e454b,white=0xe6e5d7,curb=path?0x4c5d6e:0xc2b7a3,concrete=path?0x57616a:0xcfc6b5,grass=path?0x283c34:0x507b36,blue=0x126ab0,ink=0x1b2b3a,metal=0x8c9ca3,cyan=0x2fc8d3;
 // Compact lot occupies the space of the removed second building, with a
 // public approach beside the avenue. Keep the approved tower entirely intact.
 rawV(0,.01,0,12.0,.09,10.2,.14,concrete);
 rawB(0,.066,.22,6.76,.04,6.68,curb);
 for(const q of [-1,1]){V(q*3.55,.085,-.70,2.38,.14,4.70,.05,curb);B(q*3.55,.16,-.70,2.23,.035,4.53,path?road:grass);}
 rawB(0,.083,4.00,1.95,.025,2.18,concrete);
 for(let i=0;i<8;i++)rawB(0,.10,3.25+i*.23,1.80,.018,.025,curb);
 if(path)rawB(0,.075,5.02,11.9,.035,.16,curb);
 else for(const [a,b] of [[-5.84,-4.61],[-3.49,5.84]])rawB((a+b)/2,.075,5.02,b-a,.035,.16,curb);
 const animated=[];
 function car(x,z,color,police=false,van=false,yaw=0){
  const g=new THREE.Group();g.position.set(sideX(x),.17,z);g.rotation.y=yaw;root.add(g);const a=OfficeModels.batch(g),{box:X,bevel:Q}=a;const len=van?1.13:1.04,w=.52;
  Q(0,.10,0,w,.19,len,.045,color);Q(0,.24,-.08,w*.86,van?.29:.20,len*(van?.78:.54),.038,color);
  Q(0,.255,.20,w*.74,.13,.048,.009,0x53738b);Q(0,.255,-.38,w*.72,.12,.038,.009,0x426073);
  for(const s of [-1,1]){X(s*.232,.25,-.08,.026,.13,.43,0x456880);for(const q of [-1,1]){const tire=new THREE.Mesh(new THREE.CylinderGeometry(.113,.113,.067,12),new THREE.MeshStandardMaterial({color:0x141b20,roughness:.8}));tire.rotation.z=Math.PI/2;tire.position.set(s*.258,.09,q*.33);g.add(tire);X(s*.296,.09,q*.33,.018,.08,.08,metal);}X(s*.17,.14,.53,.12,.052,.025,0xfff0bd);X(s*.17,.14,-.53,.10,.043,.025,0xbd5035);}
  if(police){for(const s of [-1,1])X(s*.267,.155,.05,.024,.062,.77,blue);X(0,.355,-.03,.37,.045,.112,0x19354f);const top=.38;const lights=[[-.10,0x267dff],[.10,0xff4b46]].map(([xx,c])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.152,.065,.09),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.3}));m.position.set(xx,top,-.03);g.add(m);return m;});animated.push(t=>lights.forEach((v,i)=>v.material.emissiveIntensity=.20+.55*Math.pow(Math.sin(t*1.6+i*Math.PI/2),2)));}
  if(path&&!police){for(const s of [-1,1])X(s*.266,.15,0,.022,.035,.72,cyan);if(van){X(0,.39,-.23,.38,.035,.48,0x2c444d);for(let n=0;n<3;n++)X(0,.42,-.42+n*.14,.33,.018,.08,cyan);}}
  const m=a.finish();m.castShadow=true;m.receiveShadow=true;return g;
 }
 function hedge(x,z,w,d){V(x,.20,z,w,.36,d,.07,0x356642);for(let i=0;i<Math.round(w/.24);i++)D(x-w/2+.12+i*.24,.34,z,.15,.10,.09,0x5b8b48,1,7);}
 function lamp(x,z){D(x,.16,z,.04,.027,1.02,ink,1,8);V(x,.17+1.02,z,.20,.060,.16,.015,ink);B(x,1.17,z,.18,.028,.14,path?cyan:0xf8dfb0);}
 function tree(x,z){D(x,.17,z,.055,.043,.48,0x674f3a,1,7);D(x,.58,z,.34,.23,.30,0x4c7b37,1,8);D(x,.83,z,.27,.15,.28,0x67934c,1,8);}
 if(!path){
  // Police parking lot on left; secure civic grounds and public lawn on right.
  // Three transverse bays share one clearly separate longitudinal aisle.
  // Vehicles sit inside painted rectangles, facing the aisle to leave.
  const parking={bayLeft:sideX(-4.65),bayRight:sideX(-3.43),laneLeft:sideX(-3.40),laneRight:sideX(-2.34),laneCenter:sideX(-2.87),gateZ:2.97+frontOffset};
  const parked=[];
  B(-3.49,.182,-.81,2.32,.04,3.83,road);
  B(-2.87,.182,2.3675+frontOffset/2,1.06,.04,2.525+frontOffset,road);
  // Continuous boundary at the back and open fronts toward the driving lane.
  for(let i=0;i<=3;i++)B(-4.04,.21,-2.62+i*1.02,1.22,.012,.035,white);
  B(-4.65,.21,-1.09,.035,.012,3.06,white);
  B(-2.34,.21,.45+frontOffset/2,.025,.012,6.12+frontOffset,white);
  for(let i=0;i<3;i++){
   const z=-2.11+i*1.02,police=i!==2,g=car(-4.04,z,police?0xf0f0e9:0x25445d,police,false,Math.PI/2);
   g.name='CIA park bay '+(i+1);parked.push({name:g.name,minX:sideX(-4.65),maxX:sideX(-3.43),minZ:z-.49,maxZ:z+.49});
  }
  // Stop line before the gate and a ground arrow after release.
  B(-2.87,.21,3.18+frontOffset,.92,.012,.045,white);
  B(-2.87,.21,1.65,.045,.012,.54,white);
  kit.tri([sideX(-2.87),.222,1.19],[sideX(-3.01),.222,1.45],[sideX(-2.73),.222,1.45],white);
  root.userData.parking={...parking,parked,booth:{minX:sideX(-4.62),maxX:sideX(-3.66),minZ:2.10+frontOffset,maxZ:2.86+frontOffset},gate:{minX:sideX(-3.40),maxX:sideX(-2.34),z:2.97+frontOffset}};
  for(const q of [-1,1]){hedge(q*3.66,-3.04,2.10,.28);for(let i=0;i<3;i++)D(q*(2.62+i*.72),.16,-2.61,.14,.12,.09,metal,1,8);}
  // Accessible linear park: 0.78-wide footpath from the forecourt to rear,
  // seating bays to the outer side, parallel benches facing the path.
  B(3.22,.182,1.175,.78,.038,7.02,concrete);
  B(3.22,.183,4.81,.86,.036,.49,concrete);
  for(const z of [-1.12,.51]){
   B(4.05,.184,z,.88,.04,1.15,concrete);
   B(3.62,.185,z,.28,.036,.70,concrete);
   V(4.12,.27,z,.27,.085,.80,.02,0x987653);
   B(4.26,.41,z,.054,.18,.77,0x987653);
   for(const q of [-1,1])B(4.12,.19,z+q*.29,.05,.14,.045,ink);
  }
  // Trimmed perimeter planting remains behind seating, with clear corners.
  B(4.55,.18,-.21,.25,.04,3.83,0x4a6945);
  for(const z of [-1.77,-.32,1.37])V(4.55,.27,z,.21,.23,.47,.07,0x356642);
  tree(4.04,-2.16);tree(4.05,1.54);
  root.userData.park={path:{minX:sideX(2.83),maxX:sideX(3.61),minZ:-2.335,maxZ:5.055},benchPads:[{x:sideX(4.05),z:-1.12},{x:sideX(4.05),z:.51}],clearEntry:true};
  // Small gatehouse and raised barrier, distinct from tower entrance.
  V(-4.14,.47,2.48+frontOffset,.78,.61,.66,.035,0xddd4c6);V(-4.14,.81,2.48+frontOffset,.96,.12,.76,.03,ink);
  for(const q of [-1,1])B(-4.14+q*.40,.54,2.48+frontOffset,.026,.24,.42,0x7197a5);B(-4.14,.51,2.82+frontOffset,.57,.27,.036,0x7197a5);
  // Swing barrier only covers the driveway; the guard booth stands to its left.
  B(-3.49,.48,2.97+frontOffset,.14,.56,.14,metal);
  for(let i=0;i<7;i++)B(-3.40+(i+.5)*(1.06/7),.73,2.97+frontOffset,1.06/7,.065,.065,i%2?white:0xb22d31);
  B(-2.23,.29,2.97+frontOffset,.09,.26,.09,ink);B(-2.23,.42,2.97+frontOffset,.10,.038,.10,white);
  for(const x of [-4.58,2.5,4.58])lamp(x,1.45);
 }else{
  // Spectrum: raised equipment yard, cooling towers, neon paths, power cells
  // and a loading vehicle. All fictional, non-operational props.
  for(const q of [-1,1]){B(q*3.55,.19,.46,2.13,.05,3.22,road);for(const z of [-2.30,1.95])B(q*3.55,.23,z,2.13,.035,.075,cyan);}
  for(let i=0;i<3;i++){const x=-4.15+i*.60;D(x,.22,-1.69,.25,.23,1.00,0x354956,1,10);D(x,1.22,-1.69,.29,.27,.10,metal,1,10);const fan=new THREE.Group();fan.position.set(sideX(x),1.34,-1.69);root.add(fan);const kk=OfficeModels.batch(fan);for(let j=0;j<4;j++)kk.box(0,0,0,.077,.028,.41,cyan,j*Math.PI/4);const mm=kk.finish();mm.rotation.x=Math.PI/2;animated.push(t=>fan.rotation.y=t*(1.9+i*.2));}
  V(-3.57,.32,-.54,2.02,.25,.44,.03,ink);for(let i=0;i<6;i++)B(-4.32+i*.30,.49,-.54,.21,.08,.38,metal);
  car(-3.70,1.03,0x334952,false,true);B(-3.70,.23,1.77,1.73,.03,.043,white);
  // Electric module and glowing bus, visually distinct silhouettes.
  for(let i=0;i<3;i++){const x=2.92+i*.62;V(x,.56,-1.62,.49,.70,.84,.05,0x293d4d);for(let j=0;j<4;j++)B(x,.33+j*.14,-1.17,.38,.035,.045,j%2?metal:cyan);D(x,.93,-1.62,.08,.075,.22,metal,1,8);}
  V(3.56,1.17,-1.62,1.93,.085,.12,.018,metal);
  for(let i=0;i<5;i++){const x=2.54+i*.49;B(x,.50,-2.52,.047,.71,.05,metal);B(x,.80,-2.52,.049,.027,.05,cyan);}
  for(const q of [-1,1])B(3.55,.63,-2.52+q*.004,2.10,.031,.028,metal);
  V(3.71,.41,-.22,.65,.47,.59,.045,ink);for(let j=0;j<5;j++)B(3.71,.26+j*.08,.09,.51,.025,.02,j%2?cyan:metal);
  for(let i=0;i<4;i++){const x=2.85+i*.42;V(x,.25,1.23,.31,.16,.38,.035,0x2f4d5e);B(x,.35,1.23,.23,.026,.25,cyan);}
  for(const q of [-1,1]){B(q*2.35,.17,.22,.07,.045,4.48,cyan);for(let i=0;i<4;i++)V(q*4.50,.34,-1.93+i*1.25,.126,.42,.13,.03,ink);lamp(q*4.38,2.43);}
  const pulse=new THREE.Mesh(new THREE.BoxGeometry(.075,.04,2.94),new THREE.MeshStandardMaterial({color:cyan,emissive:cyan,emissiveIntensity:1.12}));pulse.position.set(sideX(3.22),.23,.22);root.add(pulse);animated.push(t=>pulse.material.emissiveIntensity=.52+.36*Math.sin(t*1.4));
 }
 const m=kit.finish();m.castShadow=m.receiveShadow=true;m.name='V9 campus ground and structures';
 return {root,update:t=>animated.forEach(fn=>fn(t*.001))};
}
return {landscape};
})();
