import {hallThemes} from "./hall-themes.mjs?v=art4";
import * as T from './three.module.js'
import {batch,plaque,brass as gold,bone as white,light,ink,jade,wine,wood} from './atelier.mjs?v=ultra8-v9-mobile-safe1'
const pine=0x14544f,sky=0x82cfd4,clay=0xc56343,blue=0x244363,sand=0xf2c486,walnut=0x884933,sea=0x48aba0
function plant(p,x,z,y=0,r=1){
 p.drum(x,y+.26*r,z,.24*r,.52*r,clay,.31*r)
 for(let j=-1;j<2;j++)p.oval(x+j*.2*r,y+(.94-.21*Math.abs(j))*r,z,.19*r,.48*r,.23*r,j===0?jade:0x6ab35c)
}
function lamp(p,x,z,y=0){
 p.drum(x,y+.08,z,.16,.08,gold);p.drum(x,y+.4,z,.03,.61,gold)
 p.drum(x,y+.72,z,.26,.36,light,.17)
}
export function furniture(h,t,upgrade=0,displaySample=true,slotIndex=null){
 let p=batch(T),{box:B,bevel:V,drum:D,oval:O}=p,c=(h?[0x82948d,0x777e70,0x94634f]:[0x52766a,0xb57851,0x44655b])[t]
 if(h){
  // Cutaway walls. The front lintel and jambs leave the entire doorway clear.
  B(-1.14,.89,-.01,.13,1.74,2.83,0xd3c9b9);B(-1.14,1.8,0,.155,.08,2.9,0x705345);B(-1.055,.23,0,.035,.28,2.80,0x684d3e)
  B(.94,.51,1.39,1.27,.98,.13,0xcac0b1);B(.94,1.04,1.39,1.31,.085,.16,0x705345);B(.94,.39,1.47,1.10,.56,.035,c)
  B(.09,.95,1.39,.51,1.86,.13,0xd3c9b9);B(.09,.51,1.47,.40,.73,.02,c)
  for(const x of [-1.14,-.16])B(x,1.04,1.39,.10,2.06,.18,walnut)
  B(-.65,2.01,1.39,1.1,.14,.18,walnut)
  B(-.65,2.10,1.39,1.14,.06,.21,gold)
  B(-.65,.104,1.39,.89,.035,.19,gold)
  B(.08,1.33,1.472,.29,.43,.045,gold);B(.08,1.33,1.50,.24,.34,.02,ink);B(.08,1.10,1.515,.2,.04,.027,light)
  // Room number on a recessed brass key plate, batched into the room mesh.
  // Slot index is supplied only by the actual game, not generated from ownership/order.
  const numeral=Number.isInteger(slotIndex)&&slotIndex>=0&&slotIndex<6?String(slotIndex+1):null;
  if(numeral){
   const code=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][Number(numeral)];
   const bars={a:[0,.09,.10,.018],b:[.052,.044,.018,.082],c:[.052,-.044,.018,.082],d:[0,-.09,.10,.018],e:[-.052,-.044,.018,.082],f:[-.052,.044,.018,.082],g:[0,0,.10,.018]};
   for(const seg of code){const [x,y,w,hh]=bars[seg];B(.08+x,1.33+y,1.535,w,hh,.013,light)}
  }else for(let j=0;j<=t;j++)D(.08,1.24+j*.09,1.53,.032,.057,light)
  V(.21,.05,0,2.72,.1,2.93,.021,0x5d4b44);B(.21,.12,0,2.55,.06,2.8,0xc3b091);for(let z=-1.24;z<1.3;z+=.29)B(.21,.154,z,2.52,.005,.014,0x8e765d)
  B(.21,.84,-1.37,2.72,1.56,.14,0xc8beac);B(.21,1.55,-1.37,2.76,.09,.19,0x705345)
  B(1.51,.47,0,.12,.84,2.9,0xbcae9c);B(1.51,.94,0,.15,.1,2.9,0x705345)
  for(let i=0;i<6;i++){V(-.86+i*.42,.96,-1.25,.39,.96,.13,.024,0x785944);V(-.86+i*.42,1.03,-1.168,.32,.72,.035,.008,c);for(let j=-1;j<=1;j++)B(-.86+i*.42+j*.075,1.06,-1.143,.012,.63,.009,0xb8a890);}
  V(.26,1.34,-1.12,.92,.19,.043,.007,0xc6ad82);

  let w=1.15+t*.21
  V(.26,1.03,-1.120,w+.08,.66,.125,.065,0x665342);
  V(.26,1.065,-1.046,w*.95,.54,.055,.024,c);
  for(let j=0;j<7;j++)B(.26+(j-3)*w*.12,1.065,-1.009,w*.018,.47,.018,0xcab798);
  V(.26,1.363,-1.108,w+.036,.055,.074,.012,0xb79a70);
  V(.26,.34,-.13,w,.37,2.04,.061,0x705440);V(.26,.57,-.13,w+.03,.19,2.01,.12,0xece1cb);B(.26,.50,.90,w*.95,.07,.07,0x4c3b33)
  V(.26,.71,.16,w+.06,.14,1.48,.095,0xf8f2e7);V(.26,.789,.52,w+.09,.05,.44,.011,t===2?0xa4765d:0x788b79);V(.26,.804,.58,w*.87,.028,.33,.007,0xd1b995);
  for(let k=0;k<6;k++)B(.26-w*.39+k*w*.156,.820,.52,.011,.008,.38,0xc8b6a2);B(.26,.795,.15,w*.94,.022,.045,0xe9ddd0)
  for(let j of [-1,1]){V(.26+j*w*.235,.78,-.85,w*.45,.19,.49,.087,0xfff8ec);B(.26+j*w*.235,.89,-.84,w*.36,.04,.035,0xd9cbb9);V(.26+j*w*.235,.86,-.59,w*.30,.11,.25,.023,c)}
  V(1.19,.46,-.93,.49,.6,.59,.041,0x745a47);
  V(1.19,.79,-.93,.51,.07,.61,.014,0xc1aa87);V(1.19,.57,-.635,.39,.18,.035,.008,0xbb9a76);B(1.19,.60,-.608,.22,.04,.025,gold);lamp(p,1.19,-.91,.75)
  if(t>0){B(.37,.38,1.12,1.21,.45,.39,c);B(.37,.59,1.12,1.23,.08,.4,gold);plant(p,1.14,.93,.15,.64)}
  if(upgrade){
   // Refresh the room without changing access, door or mattress dimensions.
   const trim=upgrade===2?gold:0x9fcee1
   B(.26,.755,.45,w+.09,.07,.45,upgrade===2?wine:sea)
   B(.26,1.1,-1.16,.82,.59,.08,walnut);B(.26,1.1,-1.105,.72,.49,.035,trim)
   B(.26,1.12,-1.077,.60,.36,.025,upgrade===2?0x284e68:0xc2ded9)
   for(let j of [-1,1])B(.26+j*.24,.91,-.83,.35,.052,.25,trim)
   B(1.19,.47,-.63,.24,.055,.05,trim)
   if(upgrade===2){
    B(-.85,.03,-.35,.40,.03,1.48,0xb87763)
    B(1.41,.63,.45,.08,.54,.66,gold);B(1.36,.63,.45,.045,.45,.54,0xc3ebee)
    D(1.19,.33,.79,.13,.46,walnut)
    O(1.18,.68,.79,.23,.33,.22,jade)
   }
  }
  if(t===2){for(let i of [-1,1])V(.26+i*.32,.93,-.57,.45,.19,.24,.048,0xc0a37a);B(-.87,.57,-1.04,.32,.86,.38,wood);lamp(p,-.87,-1.04,1)}
 }else{
  if(t>0){D(.08,.017,0,1.28,.034,t===2?0x3e5649:0xcfad87,1.28,20);D(.08,.044,0,1.2,.02,t===2?0x688471:0xe0c29b,1.2,20)}
  for(let s of [-1,1]){
   let x=.81*s
   for(let a of [-1,1])for(let b of [-1,1])B(x+a*.21,.25,b*.21,.065,.43,.065,0x664630)
   V(x,.47,0,.65,.09,t===2?1.22:.65,.019,0x644b37);V(x,.53,0,.62,.125,t===2?1.18:.63,.09,c);V(x+.28*s,.78,0,.13,.58,t===2?1.22:.63,.027,0x5d4935);V(x+.235*s,.80,0,.07,.47,t===2?1.16:.57,.015,c);B(x+.28*s,1.08,0,.14,.065,t===2?1.23:.66,0x95734d);if(t===2)for(let k=-2;k<=2;k++)B(x+.192*s,.80,k*.22,.025,.40,.017,0x223e35)
   if(t===2)for(let side of [-1,1])V(x,.67,side*.57,.62,.35,.1,.022,c)
  }
  D(0,.10,0,.36,.085,0x353c3b,.39,18);D(0,.50,0,.075,.79,0xbd9a63,.095,14);D(0,.18,0,.19,.075,0xb19565,.17,14)
  if(t){V(0,.91,0,.99,.13,1.26,.029,0x70513c);V(0,.985,0,1,.06,1.26,.12,t===2?0xe2ddd1:0xb48050);V(0,1.015,0,.91,.017,1.18,.095,t===2?0xeee9de:0xd9a66c)}
  else{D(0,.926,0,.57,.13,0x76513a,.57,18);D(0,.998,0,.558,.028,0xc79663,.558,18)}
  D(0,1.12,-.31,.095,.23,0xc6b49b,.065,10);D(.25,1.038,-.32,.102,.018,white,.102,14);O(0,1.29,-.31,.10,.14,.10,0x4b7554)
  if(displaySample){D(-.22,1.03,.14,.185,.045,white);D(-.22,1.13,.14,.092,.17,white,.115);D(-.22,1.22,.14,.092,.012,wood)
  if(t){D(.23,1.07,.21,.18,.08,gold);D(.23,1.16,.21,.15,.1,clay)}}
 }
 let root=new T.Group()
 root.add(p.make('module'))
 if(h){
  const leaf=batch(T),F=leaf.box
  F(0,1,0,.9,1.84,.082,0x806144)
  for(let side of [-1,1]){
   F(0,1.34,.043*side,.71,.89,.024,gold)
   F(0,1.34,.059*side,.64,.81,.022,0x9a7958);for(let j=-2;j<=2;j++)F(j*.11,1.34,.075*side,.018,.72,.014,0x624a37)
   F(0,.51,.047*side,.72,.54,.026,wood)
   F(-.3,.99,.066*side,.115,.235,.06,gold)
   F(-.245,.994,.115*side,.2,.045,.044,light)
  }
  let sliding=leaf.make('door');sliding.position.set(-.65,0,1.49)
  root.add(sliding);root.userData.door=sliding
 }
 return root
}
export function suitcase(){
 let p=batch(T),B=p.box
 B(0,.33,0,.38,.56,.28,0xbb6339);B(0,.77,0,.15,.38,.035,ink)
 for(let x of [-.125,.125]){B(x,.33,0,.04,.58,.3,gold);B(x,.07,0,.06,.14,.12,ink)}
 return p.make('bag')
}
export function room(h,title,theme=0){
 const group=new T.Group(); let p=batch(T),{box:B,bevel:V,drum:D,oval:O,beam:M,arc:A}=p;
 const palette=hallThemes[h?"hotel":"cafe"][theme]??hallThemes[h?"hotel":"cafe"][0],trim=palette.trim;
 const shell=h?[0xebdfce,0xe0e5e6,0xc0ad9a][theme]:[0xe7d5b9,0xf0e9dd,0xb0a09c][theme];
 const panel=h?[0x526c65,0x697b87,0x53263f][theme]:palette.wall;
 const metal=h?trim:0x413b36,oak=h?0x624533:0x98603b,cap=h?0xefeadc:0xb76f41;
 const tile=(x,z,w,d,c)=>p.add(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),x,0,z,c);
 B(0,-.285,0,12.32,.56,10.82,h?0x293941:0x3e302b);
 B(0,-.085,0,12.36,.06,10.86,trim);
 B(0,-.073,0,12.2,.08,10.6,h?0xada99d:0x886247);
 if(h){
  // Broad stone panels, sparse diagonal mineral seams and brass inlay at the edge.
  for(let i=0;i<8;i++)for(let j=0;j<7;j++){
   const x=-5.25+i*1.5,z=-4.5+j*1.5;
   tile(x,z,1.485,1.485,palette.floor[(i+j)%2]);
   if((i*3+j)%3===0){
    M([x-.61,.003,z-.37],[x+.42,.003,z+.43],.012,0xc1b8a8,.017);
    M([x-.25,.003,z-.08],[x+.62,.003,z+.16],.009,0xf2eee6,.014);
   }
  }
  for(const z of [-5.13,5.13]){B(0,.005,z,11.86,.006,.07,trim);B(0,.005,z*.963,11.5,.006,.025,panel)}
  for(const x of [-5.85,5.85]){B(x,.005,0,.065,.006,10.32,trim);B(x*.958,.005,0,.025,.006,9.95,panel)}
  // Boutique lobby border: sage/bronze double inlay and geometric mosaic,
  // part of the floor only; no raised obstacles or furniture cells.
  for(let i=0;i<8;i++){const x=-5.25+i*1.5;for(const z of [-4.94,4.94]){B(x,.006,z,1.32,.006,.040,0x7d8b7c);B(x,.007,z*.98,1.31,.005,.015,trim);}}
  for(let j=0;j<7;j++){const z=-4.5+j*1.5;for(const x of [-5.59,5.59]){B(x,.006,z,.040,.006,1.31,0x7d8b7c);B(x*.98,.007,z,.015,.006,1.28,trim);}}
  // Stone entrance corridor band is flush with the tiled floor.
  B(-5.45,.004,.0,.14,.006,10.35,h?0x92867f:oak);
 }else{
  // Wide staggered oak planks with fine, flush grain; no extra floor textures or draw calls.
  for(let j=0;j<13;j++){
   let x=-6.08,z=-4.89+j*.815,w=j%2?1:2;
   for(let i=0;x<6.07;i++){
    const length=Math.min(w,6.08-x),center=x+length/2;
    tile(center,z,length-.012,.802,palette.floor[(i+j*2)%3]);
    if((i+j)%3===0)B(center,.002,z+.17,length*.68,.003,.012,0xb98455);
    x+=length;w=2;
   }
  }
  for(const z of [-5.15,5.15])B(0,.005,z,12.08,.009,.08,oak);
  for(const x of [-5.94,5.94])B(x,.005,0,.08,.009,10.34,oak);
 }
 // The actual tiled/wood floor is one distinct batch, so the reflected view
 // can hide only this receiver instead of deleting the real wall geometry.
 const actualFloor=p.make('property-floor');globalThis.OfficeShaderArt.undecorate(actualFloor.material);
 globalThis.OfficeShaderArt.decorate(actualFloor.material,'propertyFloor');group.add(actualFloor);group.userData.artFloor=actualFloor;
 p=batch(T);({box:B,bevel:V,drum:D,oval:O,beam:M,arc:A}=p);
 // Two tall cutaway walls, low foreground edges; all architectural details
 // stay within walls or the existing fixed reception footprint.
 B(0,1.62,-5.32,12.2,3.24,.21,shell);B(-6.02,1.62,0,.18,3.24,10.74,shell);
 B(0,.64,-5.18,12.0,1.20,.12,panel);B(-5.89,.64,0,.10,1.20,10.7,panel);
 for(const y of [.11,1.26,3.20]){
  B(0,y,-5.075,12,.075,.12,y>3?trim:metal);B(-5.81,y,0,.12,.075,10.6,y>3?trim:metal);
 }
 // Raised wall-panel profiles introduce construction detail without occluding NPC paths.
 for(let i=0;i<8;i++){
  const x=-5.22+i*1.49,z=-4.60+i*1.31;
  B(x,.66,-5.10,1.28,.96,.035,h?0x64786b:palette.wall);
  B(-5.82,.66,z,.035,.94,1.12,h?0x64786b:palette.wall);
  for(const dx of [-.61,.61])p.face(x+dx,.65,-5.043,.024,.98,trim);
  for(const dz of [-.53,.53])p.add(new T.PlaneGeometry(.027,.97).rotateY(Math.PI/2),-5.768,.65,z+dz,trim);
 }
 // Four window bays. Deep reveals, tinted exterior, dark metal vs hotel brass.
 for(const z of [-3.72,-1.19,1.34,3.87]){
  B(-5.89,2.18,z,.13,1.74,2.12,h?0xa4b5c3:0x91bcc3);
  B(-5.83,2.2,z,.05,1.48,1.89,h?0x8cabb9:0xa0ced0);
  for(let n=0;n<3;n++)B(-5.79,1.8,z-.62+.60*n,.018,.5,.5,h?0x7998a8:0x84b0b4);
  for(const dz of [-1.04,0,1.04])B(-5.76,2.18,z+dz,.10,1.77,.066,metal);
  for(const y of [1.32,2.42,3.04])B(-5.76,y,z,.10,.065,2.15,metal);
  B(-5.72,1.28,z,.22,.07,2.21,h?cap:oak);
  B(-5.78,2.70,z+.60,.02,.51,.025,0xe0eeed);
  if(h){for(const dz of [-1.11,1.11])B(-5.75,2.22,z+dz,.12,1.83,.08,trim)}
  else{B(-5.78,3.10,z,.12,.06,2.28,oak);for(let i=-4;i<=4;i++)B(-5.77,2.98,z+i*.22,.19,.025,.11,oak)}
 }
 if(h){
  // Art-deco hotel architecture with stepped pilasters and champagne metal fluting.
  for(const x of [-5.72,-2.62,2.15,5.85]){
   B(x,2.22,-5.125,.23,1.87,.15,0x3a4750);
   for(const dx of [-.065,.065])B(x+dx,2.22,-5.025,.018,1.74,.027,trim);
   B(x,3.12,-4.99,.39,.09,.16,trim);B(x,1.35,-4.98,.37,.09,.16,trim);
  }
  // Travertine-like raised wall panels and vertical champagne mullions.
  for(const x of [3.05,4.42,5.63]){V(x,2.22,-5.045,1.08,1.56,.075,.016,0xe0d4c3);for(let j=0;j<4;j++)M([x-.40,1.58+j*.26,-4.997],[x+.43,1.82+j*.22,-4.997],.012,0xb9a894);B(x,2.91,-4.98,1.03,.026,.031,trim);}
  // Stone-backed illuminated hotel wordmark. Keep right-hand purchased décor mounts clear.
  B(-.19,2.40,-5.10,3.98,1.30,.16,0x283b45);
  B(-.19,2.4,-5.00,3.83,1.14,.06,trim);
  B(-.19,2.4,-4.96,3.70,1.02,.04,0x394b43);
  plaque(T,group,title,-.19,2.42,-4.925,3.32,.59);
  // Grand recessed arch on the concierge wall; distinct hotel silhouette.
  const archX=-4.15,archY=2.12,archR=1.08;
  A(archX,archY,-4.965,archR,.125,0x6a5746,0,Math.PI,true,24);
  A(archX,archY,-4.948,archR-.12,.04,trim,0,Math.PI,true,24);
  for(const dx of [-archR+.05,archR-.05])B(archX+dx,1.77,-4.96,.14,.90,.10,0x6a5746);
  for(let j=-4;j<=4;j++){const x=archX+j*.20,height=.69+.21*Math.cos(j*.30);B(x,1.45+height*.5,-4.97,.105,height,.062,0xa18b69)}
  for(const x of [-5.47,2.36]){
   B(x,2.33,-5.03,.22,.78,.12,trim);D(x,2.35,-4.92,.16,.50,light,.115,12);
   B(x,2.05,-4.91,.37,.08,.23,trim);B(x,2.66,-4.91,.37,.08,.23,trim);
  }
  // Permanent concierge desk: stone, inset dark walnut cabinet and champagne trim.
  V(-3.49,.53,-3.62,3.37,1.06,.70,.074,0x46665d);
  B(-3.49,.58,-3.248,3.18,.79,.055,0x936b4c);
  for(let i=0;i<15;i++)B(-4.89+i*.20,.56,-3.20,.048,.77,.055,0xa27b51);
  V(-3.49,1.08,-3.62,3.45,.15,.80,.028,cap);
  B(-3.49,.14,-3.20,3.40,.08,.07,trim);B(-3.49,.97,-3.204,3.35,.04,.06,trim);
  // Fixed small reception accessories, not additional functional furniture.
  for(const x of [-3.93,-2.86]){
   B(x,1.34,-3.63,.18,.38,.14,ink);B(x,1.53,-3.62,.65,.38,.09,ink);
   B(x,1.53,-3.57,.57,.29,.02,0x709aa3);
  }
  B(-4.72,1.19,-3.57,.28,.05,.31,trim);D(-4.72,1.26,-3.57,.115,.11,light,.065,12);
  B(-2.16,1.18,-3.62,.31,.05,.20,0x302a31);B(-2.16,1.239,-3.62,.24,.055,.15,white);
 }else{
  // Scandinavian-European cafe: pale plaster, walnut slat panel,
  // steel-window details, warm light and a stone-topped integrated bar.
  B(-3.87,2.24,-5.09,3.55,1.77,.09,0x977044);
  for(let i=0;i<19;i++)B(-5.51+i*.183,2.25,-5.015,.082,1.68,.06,0xb68349);
  for(const y of [1.58,2.08]){
   B(-4.07,y,-4.92,2.70,.075,.25,oak);
   for(let j=0;j<5;j++)D(-5.08+j*.45,y+.20,-4.91,.11,.29,j%2?white:0xb37c58,.115,10);
  }
  // Shallow arched backlit menu frame and elegant botanical brass rails.
  for(const x of [1.50,3.18,4.85]){V(x,2.18,-5.015,1.41,1.54,.08,.019,0x736047);V(x,2.18,-4.961,1.27,1.37,.04,.008,0x315a4c);A(x,2.48,-4.92,.58,.035,trim,0,Math.PI,true,18);for(let i=-2;i<=2;i++){B(x+i*.17,1.91,-4.933,.035,.72,.019,0xd3c2a0);O(x+i*.17,2.27,-4.90,.075,.16,.032,0x83a075);}}
  // Cafe signage centered above service counter, no purchase slot overlaps.
  B(-.54,2.64,-5.04,3.10,.77,.11,metal);
  B(-.54,2.64,-4.967,2.96,.68,.038,panel);
  plaque(T,group,title,-.54,2.64,-4.94,2.62,.58);
  // Walnut cornice / shallow service canopy with two pendant lamps,
  // confined to the wall (does not cover the restaurant's table cells).
  V(-3.87,3.10,-4.82,3.62,.12,.66,.023,0xb28b61);
  B(-3.87,3.04,-4.50,3.63,.045,.055,metal);
  for(const x of [-5.0,-2.72]){
   D(x,2.94,-4.59,.035,.23,metal,.035,10);D(x,2.72,-4.59,.26,.23,metal,.08,16);
   D(x,2.58,-4.59,.235,.055,light,.225,16);
  }
  // Stone top and subtle fluted oak along the bar's fixed footprint.
  V(-3.49,.52,-3.62,3.37,1.04,.70,.075,0x615142);
  B(-3.49,.54,-3.245,3.20,.84,.05,oak);
  for(let j=0;j<14;j++)B(-4.96+j*.224,.54,-3.196,.115,.79,.055,0xaa7245);
  V(-3.49,1.06,-3.62,3.45,.16,.80,.032,h?cap:0xe2cfb0);
  B(-3.49,.12,-3.20,3.37,.06,.085,metal);
  B(-3.97,1.33,-3.63,.17,.42,.13,ink);B(-3.97,1.50,-3.63,.61,.39,.10,metal);B(-3.97,1.50,-3.57,.52,.30,.018,0x80999a);
  V(-2.37,1.33,-3.64,.72,.44,.49,.045,0x415b59);
  V(-2.37,1.54,-3.66,.68,.054,.44,.012,0x9f8465);B(-2.37,1.52,-3.66,.74,.075,.52,0xc3b9a7);
  for(const x of [-2.57,-2.19]){B(x,1.34,-3.36,.23,.05,.12,metal);D(x,1.22,-3.37,.079,.13,white,.085,10)}
  B(-4.62,1.21,-3.58,.36,.065,.32,metal);D(-4.62,1.32,-3.58,.115,.18,0xc0a37a,.11,12);
 }
 // Cutaway front/right parapets and permanent door. No outside platform.
 B(5.96,.29,0,.17,.58,10.6,panel);B(5.96,.60,0,.19,.09,10.6,trim);
 B(.65,.23,5.25,10.74,.46,.12,panel);B(.65,.49,5.25,10.76,.08,.17,trim);
 B(-5.37,.031,5.26,1.34,.035,.23,metal);
 for(const x of [-6.015,-4.735]){
  B(x,1.2,5.27,.12,2.4,.15,metal);B(x,1.2,5.378,.04,2.30,.065,trim);
 }
 B(-5.375,2.35,5.27,1.39,.14,.19,metal);B(-5.375,2.44,5.27,1.42,.06,.21,trim);
 group.add(p.make('hall'));
 const entry=batch(T),F=entry.box,glassColor=h?0x9ab5bd:0x8cb8bc;
 F(0,1.14,0,1.10,2.18,.075,glassColor);
 for(const x of [-.54,.54])F(x,1.14,.043,.075,2.18,.10,metal);
 for(const y of [.08,1.1,2.22])F(0,y,.045,1.16,.065,.10,h?trim:metal);
 if(!h)F(0,1.61,.045,1.10,.052,.09,metal);
 for(const z of [-.09,.09]){F(.36,1.16,z,.055,.40,.09,trim);F(.36,.98,z,.10,.05,.09,metal);F(.36,1.35,z,.10,.05,.09,metal)}
 for(const y of [.36,1.85])F(-.50,y,.06,.12,.19,.12,trim);
 F(.31,1.66,.047,.045,.34,.012,0xd4e7e5);
 const glass=entry.make('entrance-door'),hinge=new T.Group();hinge.position.set(-5.925,0,5.30);glass.position.set(.55,0,0);hinge.add(glass);
 group.add(hinge);group.userData.entrance=hinge;group.userData.hallTheme=theme;group.userData.staticParts=[...group.children];
 return group;
}
export function city(shared=false){
 let g=new T.Group(),p=batch(T),{box:B,drum:D,oval:O}=p
 B(0,-.45,0,115,.6,115,0x93bd7b)
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  let x=14*i,z=j*13
  B(x,-.13,z,14,.12,13,0x777986);B(x,-.06,z,11.03,.12,10.2,0xe7d7b9);B(x,.002,z,9.67,.023,9,0xb3ce76)
  for(let k=-3;k<=3;k++){B(x+k*2,.005,z-6.5,1.13,.015,.075,white);B(x+7,0,z+k*1.8,.09,.012,1,white)}
  for(let k=0;k<5;k++)B(x+5.92,.005,z+5.43+k*.52,.88,.02,.26,white)
  if(j!==0||i<0||i>(shared?2:1)){
   let floors=1+(i*i+j*j)%5
   B(x,floors*1.15,z,8,floors*2.3,7,(j+i)%2?0xfbba83:0x9ec6c7)
   for(let f=0;f<floors;f++){B(x,f*2.3+1.22,z,8.03,1.31,7.08,0x467382);for(let n=-3;n<=3;n++)B(x+n,f*2.3+1.22,z+3.58,.1,1.37,.16,white)}
   B(x,2.3*floors,z,8.35,.34,7.3,white);B(x-1,2.3*floors+.39,z,3,.66,2,0x7f9192)
  }
  for(let side of [-1,1]){
   let a=x+4.59*side,b=z+3.93
   D(a,.81,b,.16,1.63,wood);O(a,1.75,b,.82,1.1,.84,0x448664);O(a-.26,2.16,b-.07,.65,.87,.73,0x7cb349)
   B(a,.015,b,.91,.02,1.03,0x44714b)
  }
  if((i+j)%2){B(x,.32,z-5.84,1.91,.68,.91,i%2?clay:sea);B(x,.82,z-5.84,1.2,.42,.78,ink)}
 }
 g.add(p.make('district'))
 for(let id of shared?['cafe','hotel','casino']:['cafe','hotel']){
  let m=OfficeCityProperties.createModel(T,id);m.position.x=id==='casino'?28:id==='cafe'?0:14;g.add(m)
 }
 const sun=new T.DirectionalLight(0xffefe1,1.47);sun.position.set(-4,10,6)
 g.add(sun,new T.HemisphereLight(0xfff7dd,0xb3c2d9,1.65))
 return g
}
export function service(h){
 let p=batch(T),{box:B,drum:D}=p
 if(h){
  for(let n=0;n<3;n++)B(.2,.89+n*.13,-.14,1.18,.14,.56,n===2?0x9d8476:0xecd5bd,n*.3)
  B(.1,1.05,.48,.71,.08,.42,white,.5)
 }else{
  D(.13,1.06,.08,.245,.05,white);for(let n=0;n<3;n++)D(.13,1.12+n*.055,.08,.18,.055,n===2?gold:clay)
 }
 return p.make('service')
}

export function partyService(){
 const p=batch(T),{drum:D}=p
 D(.22,1.03,-.12,.145,.045,white);D(.22,1.12,-.12,.085,.15,white,.10);D(.22,1.20,-.12,.080,.016,wood)
 return p.make('second-cup')
}

export function guestAmenities(){
 const root=new T.Group()
 for(let n=0;n<3;n++){
  const p=batch(T),{box:B,drum:D}=p
  if(n===0){B(.60,.88,.53,.26,.10,.29,white);B(.60,.95,.53,.23,.05,.26,0xc3ebee)}
  if(n===1){D(.63,.91,.35,.065,.22,sky,.065,9);D(.63,1.04,.35,.052,.04,ink,.05,9)}
  if(n===2){B(.53,.89,-.79,.30,.15,.43,0xffddb4)}
  const m=p.make('guest-amenity-'+n);m.visible=false;root.add(m)
 }
 return root
}

export function cafeAppliance(t){
 const p=batch(T),{box:B,drum:D,oval:O}=p
 B(0,.52,0,2.1,1.04,.78,t===1?0x554539:0x405e4e)
 B(0,1.04,0,2.17,.14,.87,t===1?0xa9aea9:0xd9c7ae)
 for(let x of [-.72,0,.72]){B(x,.58,.40,.65,.66,.05,t===1?0x494943:0x987247);B(x,.78,.445,.23,.05,.05,gold)}
 B(0,.13,.43,2.11,.07,.07,0x64503a);B(0,.94,.421,2.12,.035,.035,gold)
 if(t===0){
  B(-.53,1.40,0,.92,.61,.58,ink);B(-.53,1.65,.04,.96,.08,.61,0xb3cfcd)
  B(-.53,1.59,.31,.8,.05,.10,gold)
  for(let x of [-.75,-.32]){D(x,1.19,.33,.09,.13,white);B(x,1.33,.29,.12,.08,.13,gold)}
  D(.52,1.38,.0,.22,.52,ink,.19);D(.52,1.71,.0,.25,.13,0xc0ad67);D(.52,1.11,.28,.16,.07,0x899daa)
  for(let x of [.16,.40,.64,.88])D(x,1.16,.33,.081,.13,white)
 }else if(t===1){
  B(-.49,1.17,.0,.89,.16,.67,ink)
  for(let x of [-.71,-.27]){D(x,1.28,-.16,.13,.04,0x433d39);D(x,1.28,.19,.13,.04,0x433d39)}
  D(-.68,1.37,.19,.18,.18,0x5c4238);B(-.87,1.45,.19,.24,.055,.05,ink)
  B(.51,1.18,.05,.68,.10,.46,wood);B(.51,1.25,.04,.33,.04,.18,0xde8f50)
  B(0,1.95,-.16,1.93,.16,.75,0x9caead);B(0,2.12,-.28,1.72,.19,.50,0x70858a)
 }else{
  B(0,1.40,-.12,1.94,.61,.08,sky);B(0,1.70,.03,2.0,.07,.68,0xc0d5d4);B(0,1.68,.37,2.0,.045,.045,0x736344)
  for(let x of [-.94,.94])B(x,1.39,0,.07,.60,.65,0x80b5b6)
  B(0,1.38,.31,1.9,.05,.03,gold)
  for(let x of [-.65,-.22,.22,.65]){D(x,1.17,.10,.16,.13,clay);D(x,1.25,.10,.16,.04,sand);O(x,1.30,.10,.12,.05,.12,wine)}
 }
 return p.make('cafe-appliance-'+t)
}
// Compact wall-mounted hotel upgrades. No component crosses the left access
// corridor or changes the mattress/door anchors used by the guest simulation.
export function hotelFitting(t){
 const g=new T.Group(),p=batch(T),{box:B,drum:D}=p
 if(t===0){
  B(.02,.53,0,.10,.55,.88,ink);B(.10,.43,0,.14,.74,.12,gold);B(.10,.10,0,.15,.13,.34,walnut)
  B(-.04,.53,0,.024,.48,.80,0x263e50);B(-.055,.265,0,.025,.025,.78,gold);B(-.07,.28,.35,.025,.045,.045,0x72d9a8)
 }else if(t===1){
  B(0,.29,0,.37,.56,.58,walnut);B(-.197,.29,0,.046,.53,.55,0xb7d2cf);B(-.228,.31,.20,.035,.16,.048,gold)
  B(0,.59,0,.39,.07,.61,gold);B(0,.11,-.18,.39,.06,.12,ink)
  for(let z of [-.13,.09]){D(.025,.68,z,.06,.12,z<0?white:sky);D(.025,.755,z,.048,.03,ink)}
 }else{
  B(.09,.49,0,.12,.89,.53,walnut);B(-.02,.58,0,.42,.065,.69,sand);B(-.03,.12,-.29,.19,.53,.068,gold);B(-.03,.12,.29,.19,.53,.068,gold)
  B(-.04,.64,0,.25,.034,.38,ink);B(.06,.77,0,.05,.22,.38,0x283e51);B(.024,.77,0,.024,.19,.335,0x537582)
  for(let z of [-.16,.16])B(-.075,.675,z,.11,.016,.018,white)
 }
 g.add(p.make('hotel fitting '+t))
 if(t!==1){
  for(let n=0;n<2;n++){
   const v=batch(T),V=v.box
   if(t===0){V(-.065,.53,0,.021,.43,.75,n?0x20616f:0x294978);V(-.08,.44,n?.18:-.14,.015,.18,.27,n?0xd4b571:0x88ced0);V(-.08,.62,n?-.12:.12,.015,.12,.23,0xe3e2be)}
   else{V(.009,.77,0,.012,.17,.31,n?0x2d6871:0x315275);for(let z of [-.085,.02,.1])V(.001,.77,z,.008,.018,.062,0xa9d5d9)}
   const mesh=v.make('fitting display '+n);mesh.visible=false;g.add(mesh)
  }
  g.userData.display=g.children.slice(1)
 }
 return g
}
// A two-place lobby bench or sofa, facing the reception passage. Seats are at
// ±0.44 X and +0.06 Z; no armrest overlaps either of the NPC seating anchors.
export function hotelLobbySeat(t){
 const p=batch(T),{box:B,drum:D}=p,c=t===0?0x54716d:0x6d655b,w=1.92;
 B(0,.15,0,w,.19,.65,0x795b43);B(0,t?.46:.39,0,w,.13,.69,c);B(0,t?.77:.66,-.31,w,.49,.15,c);
 if(t){B(0,.83,-.31,w,.14,.12,gold);for(let x of [-.90,.90]){B(x,.64,0,.13,.36,.71,c);B(x,.83,0,.14,.035,.68,0x9b7c58);}for(let x of [-.44,.44]){B(x,.49,.05,.79,.09,.63,0xc0ac94);B(x,.72,-.20,.78,.28,.13,0xc0ac94)}}
 else {for(let x of [-.84,.84]){B(x,.26,0,.08,.54,.08,gold);B(x,.64,0,.12,.08,.60,walnut)}B(0,.91,-.31,w,.06,.17,gold)}
 for(let x of [-.73,.73])for(let z of [-.23,.23])D(x,.085,z,.065,.17,ink);
 return p.make('hotel-lobby-seat-'+t)
}

// Wall modules share the real in-world and shop geometry. They have no floor
// footprint and do not intersect the existing back-wall sign or high shelf.
export function wallDecor(t,h=false){
 const p=batch(T),{box:B,drum:D,oval:O}=p,base=h?0x293d58:0x235855,trim=h?0xdeb47c:0xedc782
 B(0,0,0,1.30,1.03,.095,walnut);B(0,0,.058,1.22,.95,.05,trim);B(0,0,.092,1.12,.85,.045,base)
 if(t===0){
  // Individually sculpted layered leaves inset in a brass wood frame.
  for(const [x,y,a] of [[-.35,-.11,-.6],[-.18,.16,.3],[.03,-.08,-.2],[.24,.18,.55],[.38,-.16,-.5],[-.32,.30,.8]]){
   O(x,y,.155,.13,.28,.065,0x699d61,.6);B(x-.07,y-.15,.16,.031,.29,.04,0xc0ad67,a);
  }
  B(0,-.31,.16,.72,.035,.025,trim)
 }else if(t===1){
  B(0,0,.14,.08,.71,.05,trim)
  for(const x of [-.35,.35]){B(x,.07,.17,.13,.12,.17,trim);D(x,.17,.23,.09,.13,trim);O(x,.04,.235,.12,.23,.10,0xffe6bc);B(x,-.20,.12,.11,.08,.10,trim)}
  B(0,-.34,.12,.67,.045,.045,trim)
 }else{
  B(0,.01,.16,1.05,.72,.05,0x0d1d2b);B(-.32,.21,.195,.32,.11,.02,0xffd98f)
  for(let j=0;j<3;j++){B(-.32,-.02-j*.13,.22,.28,.045,.025,0xb6d5c6);B(.32,-.02-j*.13,.22,.14,.045,.025,0x6daaa3)}
  for(let j=0;j<3;j++)B(-.11+j*.15,.20,.205,.08,.22-(j*.04),.025,j===2?trim:0x63ac97)
 }
 return p.make('wall-decor-'+t)
}

// A real small table sign, present only for a reserved meeting.
export function tableReservationSign(){const g=new T.Group(),p=batch(T),{box:B}=p;B(0,.027,0,.42,.054,.21,walnut);B(0,.115,0,.04,.16,.04,gold);B(0,.20,0,.38,.20,.045,pine);g.add(p.make('reservation-stand'));plaque(T,g,'БРОНЬ',0,.20,.027,.342,.166);return g}
