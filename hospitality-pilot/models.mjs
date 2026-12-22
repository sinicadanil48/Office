import {hallThemes} from "./hall-themes.mjs?v=43";
import * as T from './three.module.js'
import {batch,plaque,brass as gold,bone as white,light,ink,jade,wine,wood} from './atelier.mjs'
const pine=0x14544f,sky=0x82cfd4,clay=0xc56343,blue=0x244363,sand=0xf2c486,walnut=0x884933,sea=0x48aba0
function plant(p,x,z,y=0,r=1){
 p.drum(x,y+.26*r,z,.24*r,.52*r,clay,.31*r)
 for(let j=-1;j<2;j++)p.oval(x+j*.2*r,y+(.94-.21*Math.abs(j))*r,z,.19*r,.48*r,.23*r,j===0?jade:0x6ab35c)
}
function lamp(p,x,z,y=0){
 p.drum(x,y+.08,z,.16,.08,gold);p.drum(x,y+.4,z,.03,.61,gold)
 p.drum(x,y+.72,z,.26,.36,light,.17)
}
export function furniture(h,t,upgrade=0,displaySample=true){
 let p=batch(T),{box:B,drum:D,oval:O}=p,c=(h?[blue,sea,wine]:[pine,clay,wine])[t]
 if(h){
  // Cutaway walls. The front lintel and jambs leave the entire doorway clear.
  B(-1.14,.89,-.01,.13,1.74,2.83,c);B(-1.14,1.8,0,.155,.08,2.9,gold)
  B(.94,.51,1.39,1.27,.98,.13,c);B(.94,1.04,1.39,1.31,.085,.16,gold)
  B(.09,.95,1.39,.51,1.86,.13,c)
  for(const x of [-1.14,-.16])B(x,1.04,1.39,.10,2.06,.18,walnut)
  B(-.65,2.01,1.39,1.1,.14,.18,walnut)
  B(-.65,2.10,1.39,1.14,.06,.21,gold)
  B(-.65,.104,1.39,.89,.035,.19,gold)
  B(.08,1.33,1.472,.28,.42,.045,gold);B(.08,1.33,1.5,.22,.31,.02,ink)
  for(let j=0;j<=t;j++)D(.08,1.24+j*.09,1.53,.032,.057,light)
  B(.21,.05,0,2.72,.1,2.93,c);B(.21,.12,0,2.55,.06,2.8,0xe5bf8c)
  B(.21,.84,-1.37,2.72,1.56,.14,walnut);B(.21,1.55,-1.37,2.76,.09,.19,gold)
  B(1.51,.47,0,.12,.84,2.9,walnut);B(1.51,.94,0,.15,.1,2.9,gold)
  for(let i=0;i<6;i++)B(-.86+i*.42,.96,-1.25,.39,.96,.13,c)
  let w=1.15+t*.21
  B(.26,.34,-.13,w,.37,2.04,wood);B(.26,.57,-.13,w+.03,.19,2.01,white)
  B(.26,.71,.16,w+.06,.14,1.48,0xfff3e4);B(.26,.789,.52,w+.09,.05,.44,c)
  for(let j of [-1,1]){B(.26+j*w*.235,.78,-.85,w*.45,.19,.49,white);B(.26+j*w*.235,.89,-.84,w*.36,.04,.035,sand)}
  B(1.19,.46,-.93,.49,.6,.59,walnut);B(1.19,.52,-.63,.22,.04,.03,gold);lamp(p,1.19,-.91,.75)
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
  if(t===2){for(let i of [-1,1])B(.26+i*.32,.94,-.57,.45,.21,.24,gold);B(-.87,.57,-1.04,.32,.86,.38,wood);lamp(p,-.87,-1.04,1)}
 }else{
  D(.08,.017,0,1.28,.034,t===2?wine:0xce8557,1.28,24);D(.08,.044,0,1.2,.02,t===2?0xa73550:0xeaa971,1.2,24)
  for(let s of [-1,1]){
   let x=.81*s
   for(let a of [-1,1])for(let b of [-1,1])B(x+a*.21,.25,b*.21,.08,.43,.08,walnut)
   B(x,.5,0,.62,.14,t===2?1.22:.63,c);B(x+.28*s,.78,0,.12,.58,t===2?1.22:.62,c);B(x+.28*s,1.08,0,.13,.055,t===2?1.23:.64,gold)
   if(t===2)for(let side of [-1,1])B(x,.67,side*.57,.62,.35,.1,c)
  }
  D(0,.13,0,.36,.1,ink);D(0,.5,0,.08,.75,gold)
  if(t){B(0,.9,0,.99,.15,1.26,walnut);B(0,.99,0,1,.045,1.26,t===2?white:sand)}
  else D(0,.93,0,.57,.14,sand,.57,18)
  D(0,1.15,-.31,.1,.28,jade,.06);O(0,1.38,-.31,.13,.15,.12,clay)
  if(displaySample){D(-.22,1.03,.14,.185,.045,white);D(-.22,1.13,.14,.092,.17,white,.115);D(-.22,1.22,.14,.092,.012,wood)
  if(t){D(.23,1.07,.21,.18,.08,gold);D(.23,1.16,.21,.15,.1,clay)}}
 }
 let root=new T.Group()
 root.add(p.make('module'))
 if(h){
  const leaf=batch(T),F=leaf.box
  F(0,1,0,.9,1.84,.082,walnut)
  for(let side of [-1,1]){
   F(0,1.34,.043*side,.71,.89,.024,gold)
   F(0,1.34,.059*side,.64,.81,.022,c)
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
 let group=new T.Group(),p=batch(T),{box:B,drum:D}=p;const palette=hallThemes[h?"hotel":"cafe"][theme]??hallThemes[h?"hotel":"cafe"][0],a=palette.wall,trim=palette.trim
 B(0,-.3,0,12.32,.55,10.82,wood);B(0,-.12,0,12.36,.08,10.86,trim)
 for(let i=0;i<24;i++)for(let j=0;j<12;j++)B(i*.5-5.75,-.045,j*.88-4.84,.492,.09,.87,h?palette.floor[(i+j)%2?0:1]:palette.floor[(i+j)%3])
 B(0,1.65,-5.32,12.2,3.35,.21,a);B(-6.02,1.62,0,.18,3.24,10.74,a)
 for(let y of [.2,1,3.22]){
  B(0,y,-5.17,12,.1,.14,trim);B(-5.91,y,0,.15,.1,10.68,trim)
 }
 for(let z of [-3.72,-1.19,1.34,3.87]){
  B(-5.89,1.97,z,.1,1.85,2.23,sky)
  for(let q of [-1,0,1])B(-5.81,1.94,z+q*1.11,.09,2,.08,white)
  B(-5.8,1.07,z,.22,.13,2.37,white);B(-5.8,2.22,z,.1,.06,2.26,white)
 }
 B(0,2.59,-5.1,4.26,1.06,.18,trim);B(0,2.59,-4.98,4.12,.93,.09,ink)
 plaque(T,group,title,0,2.59,-4.917,3.72,.78)
 for(let x of [-4.1]){
  for(let y of [1.37,2.12]){
   B(x,y,-5,2.85,.11,.42,walnut)
   for(let k=-3;k<4;k++){if(h){B(x+k*.35,y+.31,-4.93,.3,.5,.18,ink);D(x+k*.35,y+.29,-4.82,.055,.18,trim)}
    else D(x+k*.35,y+.26,-4.96,.12,k%2?.35:.43,k%2?white:clay)}
  }
  B(x,3,-4.85,2.82,.09,.33,light)
 }
 for(let i of [-3.49]){
  let y=h&&i>0?.74:1.04
  B(i,y/2,-3.62,3.37,y,.7,a);B(i,y,-3.62,3.44,.16,.8,h?white:walnut)
  for(let k=-3;k<=3;k++)B(i+k*.46,y*.48,-3.253,.39,y*.68,.05,palette.counter)
  B(i,.15,-3.2,3.4,.09,.067,trim)
 }
 for(let i of [-3.35,...h?[-2.46]:[]]){B(i,1.33,-3.63,.17,.53,.13,ink);B(i,1.51,-3.63,.74,.46,.12,ink);B(i,1.51,-3.56,.63,.34,.02,sky)}
 // The reception is a permanent, compact model; purchases never change its footprint.
 lamp(p,-4.61,-3.62,1.1)
 if(!h){
  // Coffee service equipment fits on the same counter rather than spawning new counters.
  B(-2.39,1.31,-3.61,.62,.40,.48,ink);B(-2.39,1.53,-3.37,.62,.12,.065,clay)
  D(-2.49,1.20,-3.37,.066,.13,white);D(-2.21,1.19,-3.39,.085,.12,white)
 }

 B(5.96,.36,0,.17,.72,10.6,a);B(5.96,.76,0,.19,.11,10.65,trim)
 B(.65,.28,5.25,10.74,.56,.12,a);B(.65,.59,5.25,10.76,.09,.17,trim)
 // Permanent compact entrance frame; glass leaf hinges inward without a floating rail.
 // Only the threshold remains; the hall has no exterior landing platform.
 B(-5.37,.031,5.26,1.34,.035,.23,trim)
 for(const x of [-6.015,-4.735])B(x,1.20,5.27,.105,2.4,.15,walnut)
 B(-5.375,2.35,5.27,1.39,.13,.19,trim)
 group.add(p.make('hall'))
 const entry=batch(T),F=entry.box
 F(0,1.14,0,1.10,2.18,.075,0x699da5)
 for(const x of [-.54,.54])F(x,1.14,.043,.075,2.18,.10,walnut)
 for(const y of [.08,1.1,2.22])F(0,y,.045,1.16,.065,.10,trim)
 F(.38,1.10,.10,.10,.24,.085,ink)
 for(const y of [.36,1.85])F(-.50,y,.06,.12,.19,.12,trim)
 // Narrow highlights keep a clear glass appearance in both renderers.
 F(.31,1.56,.047,.045,.63,.012,0xc3ebee);F(.24,1.71,.047,.024,.37,.012,white)
 const glass=entry.make('entrance-door'),hinge=new T.Group();
 hinge.position.set(-5.925,0,5.30);glass.position.set(.55,0,0);hinge.add(glass);
 group.add(hinge);group.userData.entrance=hinge;group.userData.hallTheme=theme;group.userData.staticParts=[...group.children]
 return group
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
 B(0,.52,0,2.1,1.04,.78,t===1?walnut:pine)
 B(0,1.04,0,2.17,.14,.87,t===1?0x9caead:walnut)
 for(let x of [-.72,0,.72]){B(x,.58,.40,.65,.66,.05,t===1?ink:walnut);B(x,.78,.445,.23,.05,.05,gold)}
 B(0,.13,.43,2.11,.07,.07,gold)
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
  B(0,1.40,-.12,1.94,.61,.08,sky);B(0,1.70,.03,2.0,.07,.68,0x99ccd1)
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
 const p=batch(T),{box:B,drum:D}=p,c=t===0?0x527b81:0x9a536c,w=1.92;
 B(0,.15,0,w,.19,.65,walnut);B(0,t?.46:.39,0,w,.13,.69,c);B(0,t?.77:.66,-.31,w,.49,.15,c);
 if(t){B(0,.83,-.31,w,.14,.12,gold);for(let x of [-.90,.90])B(x,.64,0,.13,.36,.71,c);for(let x of [-.44,.44]){B(x,.49,.05,.79,.09,.63,0xb86c83);B(x,.72,-.20,.78,.28,.13,0xb86c83)}}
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
