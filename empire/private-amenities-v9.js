/* Private furnishing geometry. Native contacts, door groups, animation
 * callbacks, appliance inventory and shared base leases remain owned by the
 * catalogue. All opaque details belonging to one rigid part share a draw. */
window.BranchAmenitiesV9=(()=>{
const types=['bookshelf','lounge_tv','lounge_sofa','plant_monstera','coffee','watercooler','foodmachine','wall_partition','wall_partition_small','glass_partition_1','glass_partition_2','wall_door','glass_wall_door','entrance_door','plant_cactus','plant_palm','lounge_console','lounge_pod','painting_1','painting_2','painting_3'];
function build(g,type,path,f){
 if(!types.includes(type)||g.userData.privateAmenity)return g;
 const inner=g.userData.privateBaseBody?g:g.children.find(c=>c.userData?.privateBaseBody);
 if(!inner)return g;
 inner.userData.privateBaseBody.visible=false;
 const m=OfficeContacts.models[type],w=m.footprint.w,seat=OfficeContacts.SEAT;
 const k=OfficeModels.batch(inner),{box:B,bevel:V,drum:D}=k;
 const h=!!path,sides=[-1,1],pi=Math.PI;
 const black=0x090f1b,frame=h?0x202c44:0x182833,shell=h?0x41587b:0x84452c,
  edge=h?0x869ab2:0xc38a43,ivory=h?0xb7d2ef:0xe9d8ae,glass=h?0x081337:0x0b343b,
  glow=h?0x16e9d8:0x73dcbf,hot=h?0xff517a:0xf9aa38,tint=h?0x8257e2:0x23626b,
  leather=h?0x364968:0x204641,shade=h?0x222942:0x52291c,white=0xeaf7fc;
 // Flat inlays are two triangles, with no overlapping solid boxes.
 function label(x,y,z,W,H,c,b=k){
  b.quad([x-W/2,y-H/2,z],[x+W/2,y-H/2,z],[x+W/2,y+H/2,z],[x-W/2,y+H/2,z],c);
 }
 function disk(x,y,z,r,c,n=10,b=k){
  const p=i=>[x+r*Math.cos(i*2*pi/n),y+r*Math.sin(i*2*pi/n),z];
  for(let i=0;i<n;i++)b.tri([x,y,z],p(i),p(i+1),c);
 }
 function grille(x,y,z,W,H,n=6,c=black){
  for(let i=0;i<n;i++)label(x+((i+.5)/n-.5)*W,y,z,W*.55/n,H,c);
 }
 function readout(x,y,z,W,H){
  label(x,y,z,W,H,black);
  label(x-W*.185,y+H*.16,z+.002,W*.48,H*.18,glow);
  for(let i=0;i<4;i++)label(x+W*(.13*i-.36),y-H*.18,z+.002,W*.09,H*.13,i===2?hot:ivory);
  disk(x+W*.292,y,z+.002,Math.min(W,H)*.155,h?hot:edge,8);
 }
 function foot(x,z){
  B(x,.027,z,.068,.054,.067,frame);
  B(x,.049,z,.072,.015,.071,edge);
 }
 function plinth(W,H,d,z=0){
  V(0,.037,z,W-.062,.073,d-.045,.017,black);
  V(0,H/2+.027,z,W,H-.054,d,.032,h?frame:shell);
  B(0,H-.025,z+d/2,.88*W,.018,.014,h?tint:edge);
 }
 function art(x,y,z,W,H,b=k,variant=0){
  const panel=(u,v,a,d,col,t)=>label(x+W*u,y+H*v,z+t,W*a,H*d,col,b);
  panel(0,0,1,1,h?glass:0x174652,0);
  disk(x+W*(variant===1?-.22:.22),y+H*.181,z+.003,.176*Math.min(W,H),h?hot:0xffc267,16,b);
  const p=(u,v,t)=>[x+W*u,y+H*v,z+t];
  for(let j=0;j<3;j++){
   const v=-.15-j*.106,t=.005+j*.003;
   for(let i=0;i<5;i++){
    const a=i*.2-.5,u=a+.2;
    const peak=q=>v+.095*Math.sin((q+variant)*11+2*j)+.048*Math.cos(q*5);
    b.quad(p(a,-.5,t),p(u,-.5,t),p(u,peak(u),t),p(a,peak(a),t),[h?tint:0x43878a,h?shell:0x22555b,frame][j]);
   }
  }
  for(let i=0;i<7;i++){
   const u=-.426+i*.116,Ht=.12+.31*Math.pow(Math.cos((i+variant)*1.28),2);
   panel(u,-.49+Ht/2,.082,Ht,black,.015);
   for(let j=0;j<3;j++)panel(u,-.51+Ht-j*.035,.049,.014,j===0?glow:edge,.018);
  }
 }
 if(type==='coffee'){
  // Original cup rests at (.04,.441,.342), then returns at (.259,.375,.361).
  plinth(.902,.348,.671,.073);
  V(0,.355,.074,.935,.04,.741,.016,h?shell:frame);
  for(const s of sides){
   B(.212*s,.194,.412,.386,.225,.025,h?shell:shade);
   B(.212*s,.258,.434,.141,.023,.022,edge);
   if(h)grille(.212*s,.147,.426,.24,.073);
  }
  V(-.069,.406,.318,.436,.066,.229,.013,black);
  for(let i=0;i<9;i++)B(-.254+i*.046,.44,.323,.019,.002,.168,edge);
  V(-.082,.582,.049,.59,.414,.349,.044,frame);
  V(-.082,.719,.247,.607,.163,.262,.032,h?shell:shade);
  readout(-.078,.723,.38,.296,.112);
  for(const x of [-.21,.04]){
   D(x,.555,.33,.024,.044,.037,edge,1,8);
   D(x,.592,.33,.063,.063,.049,black,1,10);
   B(x-.048,.607,.371,.116,.025,.029,shell);
   disk(x<0?-.296:.14,.727,.381,.045,edge);
   disk(x<0?-.296:.14,.727,.384,.027,h?glow:ivory);
  }
  if(h){
   for(let i=0;i<2;i++){
    const x=-.237+i*.269;
    D(x,.79,.064,.067,.107,.157,i?glass:shade,1,8);
    D(x,.941,.064,.111,.111,.034,shell,1,8);
    B(x,.873,.158,.037,.094,.019,i?tint:glow);
   }
   V(.307,.568,.017,.167,.381,.267,.023,shell);
   grille(.307,.5,.154,.132,.112,5);readout(.307,.661,.154,.14,.074);
   B(.251,.701,.032,.149,.053,.071,tint);
  }else{
   D(-.19,.786,.039,.092,.135,.138,0x593225,1,12);
   D(-.19,.924,.039,.141,.136,.03,edge,1,12);
   D(.312,.375,.024,.084,.073,.252,ivory,1,12);
   D(.312,.616,.024,.084,.081,.031,edge,1,12);
   for(let j=0;j<3;j++)D(.308,.388+j*.05,.211,.051,.061,.049,ivory,1,8);
   B(.193,.552,.249,.023,.19,.026,edge,.18);
  }
 }else if(type==='watercooler'){
  plinth(.395,.255,.363,-.018);
  V(0,.381,-.069,.388,.292,.253,.022,frame);
  B(0,.349,.063,.267,.179,.022,black);
  V(0,.245,.167,.295,.027,.151,.011,edge);
  V(0,.476,.089,.401,.104,.206,.026,h?shell:shade);
  for(const s of sides){
   B(s*.063,.448,.191,.068,.047,.044,s<0?0xe95643:0x359bdf);
   D(s*.063,.392,.169,.021,.028,.042,edge,1,8);
   B(s*.161,.345,.065,.043,.202,.129,h?shell:edge);
  }
  grille(0,.154,.166,.217,.064);
  if(h){
   for(const s of sides){
    D(s*.095,.52,-.017,.081,.081,.326,s<0?0x186198:0x1a9ba3,1,10);
    D(s*.095,.821,-.017,.087,.082,.039,edge,1,10);
    B(s*.095,.692,.066,.027,.191,.012,s<0?ivory:glow);
   }
   V(0,.873,-.016,.403,.068,.239,.019,frame);
   readout(0,.677,.099,.126,.085);
   B(0,.68,.078,.135,.092,.034,frame);
  }else{
   D(0,.526,-.026,.116,.092,.055,edge,1,12);
   D(0,.581,-.026,.086,.166,.068,0x3283ad,1,12);
   D(0,.649,-.026,.166,.166,.236,0x3f9dc1,1,12);
   D(0,.885,-.026,.166,.138,.038,0x92cade,1,12);
   for(const y of [.662,.826])D(0,y,-.026,.17,.17,.019,0x7ac8dd,1,12);
   label(-.036,.743,.144,.035,.11,0xabe5ec);
  }
 }else if(type==='foodmachine'){
  plinth(.878,.322,.413);
  V(0,.642,-.13,.869,.718,.178,.029,frame);
  for(const s of sides)B(s*.412,.635,.03,.053,.737,.354,h?shell:shade);
  V(0,1.005,0,.898,.096,.456,.033,h?shell:frame);
  B(.316,.636,.064,.154,.668,.308,h?frame:shell);
  readout(.316,.8,.221,.129,.161);
  for(let i=0;i<9;i++)label(.273+i%3*.043,.626-Math.floor(i/3)*.046,.221,.031,.031,i===8?hot:ivory);
  grille(.315,.407,.221,.108,.068,5);
  V(-.078,.172,.212,.532,.134,.04,.014,black);
  B(-.078,.135,.233,.497,.027,.024,edge);
  const pack=[hot,glow,ivory,h?tint:0xb94831,0x4d8e59];
  for(let i=0;i<3;i++){
   const y=.313+i*.218;
   B(-.075,y,.074,.614,.032,.255,edge);
   for(let j=0;j<5;j++){
    const x=-.324+j*.124,c=pack[(i*3+j+f)%5];
    if(i===0){
     D(x,y+.015,.114,.047,.047,.14,c,1,7);
     D(x,y+.155,.114,.046,.042,.011,ivory,1,7);
    }else{
     B(x,y+.098,.109,.097,.157,.096,c,i===2?.052:0);
     label(x,y+.144,.161,.082,.02,ivory);
    }
    label(x,y+.089,.165,.055,.036,frame);
    label(x,y,.205,.054,.013,black);
   }
  }
  if(h){
   B(.202,.632,.21,.024,.657,.027,tint);
   B(-.132,.994,.23,.446,.028,.012,glow);
   grille(.309,.15,.212,.142,.083,5);
  }else{
   for(const s of sides)B(s*.413,.65,.214,.031,.663,.026,edge);
   label(.012,1.005,.231,.541,.021,edge);
   disk(.306,1.005,.231,.036,ivory);
  }
 }else if(type==='bookshelf'){
  plinth(.93,.274,.39,-.014);
  for(const s of sides){
   B(s*.427,.656,-.008,.058,.839,.385,h?shell:shade);
   B(s*.214,.155,.185,.385,.172,.035,frame);
   B(s*.214,.181,.215,.134,.023,.027,edge);
  }
  B(0,.651,-.18,.808,.791,.039,frame);
  V(0,1.072,0,.959,.072,.439,.021,h?frame:shell);
  const colors=[tint,edge,ivory,h?0x377996:0x9c472d,leather];
  for(let j=0;j<3;j++){
   const y=.276+j*.255;
   B(0,y,0,.814,.031,.399,h?shell:shade);
   if(!h||j===1){
    for(let i=0;i<9;i++){
     const x=(i-4)*.084,H=.154+.022*((i+f+j)%3);
     if(!h&&j===2&&i>=5)continue;
     B(x,y+.016+H/2,.016,.075,H,.284,colors[(i+2*j)%5]);
     label(x,y+.118,.161,.047,.054,white);
     label(x,y+.052,.161,.065,.014,black);
    }
    if(!h&&j===2)for(let i=0;i<3;i++)B(.207,y+.042+i*.055,.023,.292,.047,.274,colors[i]);
   }else{
    for(let i=0;i<3;i++){
     const x=(i-1)*.259;
     V(x,y+.124,.005,.242,.197,.359,.019,black);
     B(x,y+.13,.192,.212,.126,.023,shell);
     B(x,y+.161,.213,.105,.027,.022,frame);
     label(x,y+.096,.207,.127,.019,i===1?glow:hot);
    }
   }
  }
  if(h)for(const s of sides)grille(s*.426,.68,.189,.044,.643,2,glow);
  else B(0,1.064,.223,.874,.017,.015,edge);
 }else if(type==='lounge_sofa'){
  // Match both native seat tops and keep the head/shoulder volumes free.
  for(const s of sides){
   for(const z of [-.236,.278])foot(s*.832,z);
   if(h){
    V(s*.5,.063,.037,.812,.067,.71,.02,black);
    V(s*.5,.322,-.17,.696,.524,.223,.065,frame);
    V(s*.5,.559,-.097,.442,.145,.184,.037,tint);
    for(const j of sides){
     const x=s*.5+j*.356;
     V(x,.205,.065,.118,.216,.528,.027,shell);
     V(x,.315,.085,.127,.057,.506,.019,black);
     B(x,.27,.337,.057,.019,.012,glow);
     B(x,.39,-.158,.078,.328,.15,frame,-j*.168);
    }
   }else{
    V(s*.895,.178,.002,.178,.278,.756,.049,shade);
    V(s*.895,.308,.002,.192,.086,.775,.032,leather);
    B(s*.895,.188,.384,.091,.133,.016,shell);
    B(s*.895,.144,.394,.057,.018,.012,edge);
   }
   const x=h?s*.5:s*.405,W=h?.593:.788;
   V(x,seat-.023,.115,W,.046,.504,.016,leather);
   V(x,.328,-.123,W,.424,.204,.056,leather);
   B(x,.116,.37,W*.925,.014,.013,h?tint:edge);
   if(!h){
    for(let j=-1;j<=1;j++)for(const y of [.256,.409])disk(x+j*.212,y,-.017,.021,edge,6);
    V(s*.69,.244,.043,.181,.205,.139,.04,shell);
    B(s*.69,.244,.118,.092,.092,.011,edge,pi/4);
   }else{
    for(const j of sides)B(x+j*.21,.351,-.014,.044,.279,.017,shell,-j*.157);
    B(x,.184,-.004,.422,.053,.061,black);
   }
  }
  if(!h){
   V(0,.07,.001,1.842,.052,.716,.018,shell);
   V(0,.304,-.278,1.818,.506,.158,.045,shade);
   B(0,.55,-.204,1.687,.018,.035,edge);
  }
 }else if(type==='lounge_tv'){
  plinth(.904,.236,.395);
  for(const s of sides){
   B(s*.315,.14,.2,.207,.127,.019,h?shell:shade);
   B(s*.315,.162,.218,.092,.018,.018,edge);
   B(s*.24,.349,-.079,.056,.251,.079,edge);
  }
  B(0,.134,.202,.355,.096,.027,black);
  label(-.026,.135,.218,.192,.018,h?glow:ivory);
  disk(.128,.135,.218,.015,hot,6);
  V(0,.608,-.065,.933,.554,.099,.022,black);
  B(0,.34,-.006,.877,.021,.015,h?tint:edge);
  art(0,.618,-.011,.874,.466);
  if(h){
   for(const s of sides){
    V(s*.389,.298,.095,.124,.123,.141,.021,shell);
    disk(s*.389,.298,.17,.051,black);
    disk(s*.389,.298,.173,.023,glow);
   }
  }else{
   V(0,.278,.068,.667,.081,.134,.019,frame);
   grille(0,.279,.137,.55,.046,19,edge);
  }
  const play=OfficeModels.batch(inner);
  label(0,.616,.013,.867,.461,glass,play);
  for(let i=0;i<9;i++)label(0,.43+i*.046,.016,.009,.022,ivory,play);
  for(const s of sides)label(s*.362,.616+s*.098,.016,.023,.121,s<0?hot:glow,play);
  disk(.107,.56,.019,.021,white,8,play);
  const live=play.finish();live.visible=false;
  g.userData.setLoungeState=inner.userData.setLoungeState=state=>{live.visible=!!state;};
 }else if(type==='lounge_console'){
  plinth(.438,.254,.399);
  B(0,.16,.203,.305,.093,.018,black);
  grille(0,.16,.216,.229,.046,7,edge);
  V(0,.273,0,.471,.044,.426,.018,h?shell:shade);
  V(0,.366,-.116,.369,.151,.155,.018,frame);
  label(0,.388,-.034,.24,.021,black);
  label(.116,.342,-.034,.041,.013,glow);
  if(h){
   for(const s of sides)B(s*.18,.387,-.112,.038,.215,.156,shell,s*.113);
   for(let i=-2;i<=2;i++)B(i*.048,.449,-.114,.022,.016,.108,glow);
  }else{
   V(0,.467,-.12,.247,.061,.093,.013,shade);
   B(0,.472,-.067,.162,.022,.017,edge);
  }
  const pads=sides.map(s=>{
   const x=s*.111,p=OfficeModels.batch(inner);
   B(x,.304,.09,.196,.018,.162,black);
   p.bevel(x,.353,.089,.158,.07,.096,.021,s<0?hot:glow);
   for(const j of sides){
    p.box(x+j*.057,.343,.133,.055,.062,.073,frame);
    p.drum(x+j*.043,.386,.083,.021,.019,.016,black,1,8);
   }
   return p.finish();
  });
  g.userData.setLoungeState=inner.userData.setLoungeState=mask=>pads.forEach((p,i)=>{p.visible=!(mask&(1<<i));});
 }else if(type==='lounge_pod'){
  plinth(.923,.103,.842);
  V(0,.403,-.408,.914,.74,.098,.034,frame);
  V(0,seat-.022,-.044,.712,.044,.581,.015,leather);
  V(0,.329,-.294,.672,.448,.127,.042,leather);
  for(const s of sides){
   V(s*.409,.409,-.114,.106,.761,.65,.035,h?shell:shade);
   V(s*.403,.287,.217,.144,.368,.316,.029,frame);
   B(s*.399,.467,.228,.115,.023,.254,edge);
   for(let i=0;i<5;i++)B(s*.349,.564,-.258+i*.094,.022,.304,.049,h?tint:shell);
  }
  if(h){
   for(const s of sides)B(s*.399,.665,.272,.069,.272,.074,shell,-s*.23);
   grille(0,.664,-.35,.53,.083,11,tint);
  }else V(0,.568,-.316,.442,.128,.104,.031,shell);
  V(0,.807,-.097,.941,.097,.773,.027,h?frame:shell);
  B(0,.751,.235,.517,.02,.039,h?glow:ivory);
 }else if(type.startsWith('plant_')){
  const palm=type==='plant_palm',cactus=type==='plant_cactus';
  if(h){
   V(0,.108,0,.399,.201,.379,.031,frame);
   V(0,.207,0,.43,.05,.406,.015,shell);
   readout(0,.102,.193,.184,.087);
   for(const s of sides)B(s*.154,.108,.194,.037,.109,.012,tint);
  }else{
   D(0,.004,0,.142,.198,.208,shell,1,10);
   D(0,.188,0,.207,.207,.042,edge,1,10);
   D(0,.032,0,.156,.161,.018,shade,1,10);
  }
  D(0,.223,0,.168,.168,.014,0x362521,1,10);
  if(cactus){
   for(const s of [-1,0,1]){
    const x=s*.104,y=s===0?.643:s<0?.48:.539,r=s?.045:.065;
    D(x,.233,0,r,r,y-.233,s?0x3e9362:0x31765d,1,8);
    D(x,y,0,r,.022,.046,0x68ab53,1,8);
    D(x,y+.046,0,.018,.029,.026,s?hot:ivory,1,6);
    for(const j of sides)B(x+j*r*.56,(y+.236)/2,r*.78,.009,y-.233,.009,0x7eba69);
   }
  }else{
   // Reuse the catalogue's swaying group and its original pivot.
   const crown=inner.children.find(n=>n.isGroup),leaves=OfficeModels.batch(crown);
   for(const c of crown.children)c.visible=false;
   D(0,.232,0,.025,.016,crown.position.y-.213,palm?shade:0x236344,1,8);
   for(let i=0;i<10;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),r=.221-(i%3)*.026;
    const tip=palm?-.153+.089*(i%4):.044+.077*(i%4);
    const point=(t,u)=>[r*t*c-s*u,tip*t+Math.sin(pi*t)*.104-Math.abs(u)*.32,r*t*s+c*u];
    for(const q of sides)for(let j=0;j<5;j++){
     const t=j*.2,l=t+.2,width=v=>Math.sin(v*pi)*(palm?.048:.078);
     const col=[0x146653,0x398c47,0x79ae4a,h?0x179c82:0x226841][(i+(q>0?1:0))%4];
     leaves.quad(point(t,0),point(t,width(t)*q),point(l,width(l)*q*(palm?.28:j%2?.48:1)),point(l,0),col);
    }
   }
   leaves.finish();
  }
 }else if(type.startsWith('painting_')){
  const id=Number(type.slice(-1)),H=id===2?.72:.42;
  B(0,0,0,w,H,.032,h?frame:shell);
  B(0,0,.019,w-.034,H-.034,.013,h?tint:edge);
  art(0,0,.029,w-.068,H-.068,k,id);
  if(h){
   for(let i=0;i<5;i++)label(-w*.32+i*.041,H*.373,.051,.023,.012,i===1?hot:glow);
  }else B(0,-H*.47,.043,w*.237,.028,.023,edge);
  for(const s of sides)B(s*(w*.5-.019),0,.034,.019,H,.016,h?edge:shade);
 }else{
  const entry=type==='entrance_door',door=type.endsWith('door'),clear=type.startsWith('glass');
  const half=OfficeContacts.DOOR_HALF;
  const tintPane=n=>{
   if(!n.isMesh||!n.material.transparent)return;
   n.material.color.setHex(h?0x4e9ab2:0x9bc8c4);
   n.material.opacity=entry?.17:.28;
  };
  if(door){
   // No stationary foot rail, handles or centre post inside the opening.
   const H=entry?1.074:1.193,cap=entry?.089:.219;
   for(const s of sides){
    const x=s*(half+.08);
    V(x,H/2,0,.156,H,entry?.05:.102,.016,frame);
    const front=entry?.026:.055;
    B(x+s*.035,H*.5,front,.074,H-.067,.022,h?shell:shade);
    if(!entry){
     V(x,.516,.073,.094,.204,.04,.011,black);
     label(x,.564,.098,.063,.041,glow);
     for(let i=0;i<3;i++)label(x,.513-i*.027,.098,.047,.013,edge);
     for(const y of [.093,H-.123])B(x,y,.076,.133,.062,.021,h?edge:shell);
    }else{
     // Slider track lies in front of the original jamb. Put the entry
     // indicators on the outside returns, clear of both moving leaves.
     B(x+s*.058,.87,.031,.027,.125,.021,h?glow:ivory);

    }
   }
   V(0,H-cap/2,0,.729,cap,.124,.017,h?shell:shade);
   if(!entry){
    B(0,H-.093,.07,.574,.105,.026,frame);
    if(h){
     grille(0,H-.093,.087,.443,.053,13,edge);
     for(const s of sides)label(s*.243,H-.093,.087,.031,.071,glow);
    }else{
     for(const s of sides)label(s*.157,H-.093,.087,.182,.013,edge);
     B(0,H-.093,.087,.059,.059,.012,edge,pi/4);
    }
   }
   if(entry){
    // Keep the slider objects referenced by OfficeCatalog.updateDoor.
    for(const slider of inner.children.filter(n=>n.isGroup)){
     const s=Math.sign(slider.position.x);
     for(const n of slider.children)if(n.isMesh&&n.material.transparent)tintPane(n);else n.visible=false;
     const rail=OfficeModels.batch(slider);
     rail.box(s*.158,.49,0,.016,.957,.029,frame);
     rail.box(0,.961,0,.326,.022,.028,frame);
     rail.box(-s*.115,.487,.026,.017,.148,.018,h?edge:frame);
     for(const y of [.418,.556])rail.box(-s*.115,y,.013,.021,.016,.031,black);
     rail.finish();
    }
   }else{
    const pivot=inner.userData.hingePivot;
    for(const n of pivot.children)if(n.isMesh&&n.material.transparent)tintPane(n);else n.visible=false;
    const leaf=OfficeModels.batch(pivot),L=leaf.box;
    for(const x of [.016,.661])L(x,.49,0,.025,.956,.055,frame);
    for(const y of [.038,.941])L(half,y,0,.665,.041,.057,frame);
    if(clear){
     for(const s of sides){
      for(const y of [.113,.869])L(half+s*.271,y,0,.074,.073,.062,h?shell:edge);
      for(let i=0;i<4;i++)label(half+s*(.033+i*.061),.533,.013,.042,.021,h?glow:ivory,leaf);
     }
    }else{
     L(half,.49,0,.632,.887,.039,h?frame:shade);
     for(const s of sides){
      if(!h){
       for(const [y,H] of [[.228,.263],[.664,.443]]){
        L(half,y,s*.022,.546,H,.014,edge);
        L(half,y,s*.031,.509,H-.034,.016,shell);
        L(half,y,s*.042,.437,H-.104,.011,shade);
       }
      }else{
       L(.255,.482,s*.025,.347,.803,.019,shell);
       for(let i=0;i<4;i++)L(.244,.183+i*.054,s*.038,.218,.023,.016,black,-.11);
       L(.488,.496,s*.023,.036,.844,.016,tint);
       L(.256,.76,s*.042,.212,.094,.017,black);
       L(.256,.76,s*.053,.157,.029,.011,glow);
      }
     }
    }
    for(const s of sides){
     L(.581,.458,s*.04,.056,.141,.034,frame);
     L(.551,.477,s*.063,.109,.027,.026,edge);
    }
    const n=leaf.finish();
    Object.assign(n.userData,{isDoorLeaf:true,noCollision:true});
   }
  }else{
   for(const s of sides){
    const x=s*(w/2-.027);
    V(x,.601,0,.051,1.187,.086,.01,frame);
    for(const y of [.134,1.076])B(x,y,0,.054,.083,.098,h?shell:edge);
   }
   V(0,.068,0,w,.12,.091,.016,frame);
   V(0,1.161,0,w,.077,.092,.016,h?shell:shade);
   if(clear){
    for(const n of inner.children)tintPane(n);
    const n=Math.round(w*10);
    for(let i=0;i<n;i++){
     const x=(i-(n-1)*.5)*(w-.144)/n;
     if(h){
      label(x,.596,.012,.037,i%3?.032:.078,i%3?edge:glow);
      if(i===1||i===n-2)B(x,.169,0,.061,.097,.057,shell);
     }else{
      B(x,.222,0,.017,.21,.034,edge);
      B(x,.527,0,.029,.029,.024,edge,pi/4);
     }
    }
    if(!h)B(0,.326,0,w-.08,.029,.047,shade);
    else for(const s of sides)B(s*(w/2-.084),1.072,0,.067,.092,.052,frame);
   }else{
    B(0,.619,0,w-.077,1.036,.049,frame);
    const n=w===1?2:1,W=(w-.103)/n;
    for(let i=0;i<n;i++){
     const x=(i-(n-1)/2)*W;
     for(const s of sides){
      if(h){
       B(x,.673,s*.027,W-.028,.848,.025,shell);
       B(x,.752,s*.041,W-.081,.511,.014,shade);
       for(let j=0;j<6;j++)B(x,.589+j*.062,s*.053,W*.54,.027,.012,frame,-.1);
       B(x,.357,s*.046,W-.072,.136,.018,frame);
       B(x-W*.151,.369,s*.059,W*.35,.028,.012,glow);
       for(const j of sides)B(x+j*W*.343,.951,s*.055,.027,.027,.014,edge);
      }else{
       B(x,.797,s*.027,W-.031,.586,.02,leather);
       B(x,.797,s*.039,W-.093,.52,.011,glass);
       B(x,.327,s*.029,W-.031,.278,.017,shade);
       for(let j=-2;j<=2;j++)B(x+j*W*.159,.327,s*.044,W*.102,.241,.017,shell);
      }
     }
    }
    if(!h)B(0,.478,0,w-.069,.029,.11,edge);
   }
  }
 }
 const result=k.finish();result.castShadow=result.receiveShadow=true;
 result.material.roughness=type==='lounge_sofa'?.76:h?.38:.5;
 result.material.metalness=type.startsWith('plant_')?0:h?.26:.11;
 result.name='v13/support/'+path+'/'+f+'/'+type;
 g.userData.privateAmenity=result.name;
 g.userData.privateModel=['v9',path,f,type].join('/');
 return g;
}
return {types,build};
})();
