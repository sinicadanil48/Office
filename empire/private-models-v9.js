/* V12. Station geometry in OfficeContacts local coordinates. One body batch,
 * one moving assembly and a replaceable readout for repairable desks.
 * Keep the v9 integration and save keys used by the private game. */
window.BranchModelsV9=(()=>{
const types=['desk','security','sysadmin','ceo','reception','manager','itservice','itdev','itinfra','itsec','agency_studio','agency_project','agency_contract_hub','media_ads','media_studio','trade_terminal','invest_terminal','server','meeting'];
const families=[
 ['dispatch','identity-camera','microfilm','directors-office','concierge','case-review','microscope','tape-reader','tracking-dish','vault','broadcast','map-room','registry','print-shop','editing','teletype','portfolio','archive','council'],
 ['wraparound','watch-wall','gantry','founder','pit-stop','duel','probe','compiler','heat-exchanger','isolation','motion-capture','telemetry','mixing','sequencer','mastering','ticker','analytics','blade','roundtable']
];
function build(g,type,path,f,a,uniform){
 const idx=types.indexOf(type);
 if(idx<0)return null;
 const h=!!path, m=OfficeContacts.models[type], sides=[-1,1], pi=Math.PI;
 if(g.userData.privateBaseBody)g.userData.privateBaseBody.visible=false;
 for(const s of g.userData.screenMeshes||[])s.visible=false;
 const k=OfficeModels.batch(g),{box:B,bevel:V,drum:D}=k;
 const black=0x090f1b, frame=h?0x202c44:0x182833, shell=h?0x41587b:0x84452c,
  edge=h?0x869ab2:0xc38a43, ivory=h?0xb7d2ef:0xe9d8ae,
  glass=h?0x081337:0x0b343b, glow=h?0x16e9d8:0x73dcbf,
  hot=h?0xff517a:0xf9aa38, tint=h?0x8257e2:0x23626b, white=0xeaf7fc;
 const drive=OfficeModels.batch(g);
 let motion;
 function slide(x,y,z,w,d,axis,amp){
  drive.box(0,0,0,w,.016,d,h?glow:hot);
  motion={x,y,z,axis,amp};
 }
 // A local face with yaw and recline. Raised panels and graphics use the
 // same basis, including the inward-facing wings on multi-monitor arms.
 function face(x,y,z,yaw=0,tilt=0,batch=k){
  const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
  const p=(u,v,t)=>[x+c*u+s*(t*ct-v*st),y+ct*v+t*st,z-s*u+c*(t*ct-v*st)];
  function rect(u,v,t,w,H,col,angle=0){
   const X=Math.cos(angle)*w/2,Y=Math.sin(angle)*w/2,A=-Math.sin(angle)*H/2,C=Math.cos(angle)*H/2;
   batch.quad(p(u-X-A,v-Y-C,t),p(u+X-A,v+Y-C,t),p(u+X+A,v+Y+C,t),p(u-X+A,v-Y+C,t),col);
  }
  function block(u,v,t,w,H,d,col){
   const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
   const loop=l=>corners.map(([i,j])=>p(u+i*w/2,v+j*H/2,t+l*d/2));
   const b=loop(-1),r=loop(1);
   batch.quad(...r,col);batch.quad(...b.reverse(),col);b.reverse();
   for(let i=0;i<4;i++){const j=(i+1)%4;batch.quad(b[i],b[j],r[j],r[i],col);}
  }
  function disk(u,v,t,r,col,n=12){
   const point=i=>p(u+r*Math.cos(i*2*pi/n),v+r*Math.sin(i*2*pi/n),t);
   for(let i=0;i<n;i++)batch.tri(p(u,v,t),point(i),point(i+1),col);
  }
  return {rect,block,disk};
 }
 const screens=idx===0?OfficeModels.batch(g):k;
 const uv=[];
 function mappedScreen(x,y,z,yaw,tilt,w,H){
  // Use one UV space per tilted LCD, including overlaid readouts.
  function map([X,Y,Z]){
   const u=(X-x)*Math.cos(yaw)-(Z-z)*Math.sin(yaw);
   const v=(Y-y)*Math.cos(tilt)-((Z-z)*Math.cos(yaw)+(X-x)*Math.sin(yaw))*Math.sin(tilt);
   uv.push(.5+u/w,.5+v/H);
  }
  return {
   tri(a,b,c,col){map(a);map(b);map(c);screens.tri(a,b,c,col);},
   quad(a,b,c,d,col){map(a);map(b);map(c);map(a);map(c);map(d);screens.quad(a,b,c,d,col);}
  };
 }
 function lcd(x,y,z,w,H,mode=0,yaw=0,tilt=.105){
  const {block,rect}=face(x,y,z,yaw,tilt);
  block(0,0,-.021,w+.026,H+.032,.04,black);
  block(0,0,-.046,w*.67,H*.68,.014,frame);
  rect(0,-H/2-.008,0,w,.008,h?tint:edge);
  const q=face(x,y,z,yaw,tilt,idx===0?mappedScreen(x,y,z,yaw,tilt,w,H):k);
  const bar=(u,v,W,L,col,layer=.003)=>q.rect(u*w,v*H,layer,W*w,L*H,col);
  bar(0,0,1,1,glass,0);
  bar(0,.438,1,.115,tint,.001);
  bar(-.35,.44,.21,.035,white);bar(.405,.44,.10,.045,hot);
  if(mode===0){ // linked traces
   for(let j=0;j<3;j++)bar(0,-.31+j*.25,.9,.012,tint,.001);
   let last=-.18;
   for(let j=0;j<8;j++){
    const v=.23*Math.sin((j+idx)*1.6+f)+.018*j-.12;
    const dx=.11*w,dy=(v-last)*H;
    q.rect((j-3.5)*dx,(v+last)*H/2,.004,Math.hypot(dx,dy)+.003,H*.045,j>5?hot:glow,Math.atan2(dy,dx));last=v;
   }
  }else if(mode===1){ // personnel card
   bar(-.257,-.04,.36,.67,tint,.001);
   q.disk(-.257*w,.05*H,.004,Math.min(w*.10,H*.15),ivory,8);
   bar(-.257,-.22,.25,.16,ivory);
   for(let j=0;j<5;j++)bar(.18-(j%2)*.07,.23-.13*j,.44-j%2*.14,.055,j===0?hot:white);
  }else if(mode===2){
   for(let j=0;j<7;j++){
    const l=.19+.53*Math.abs(Math.sin(j*1.14+f+idx));
    bar(-.39+.13*j,-.40+l/2,.083,l,j%3?glow:hot);
   }
  }else if(mode===3){
   for(let j=0;j<6;j++){
    bar(-.395,.26-.125*j,.064,.06,j%2?hot:glow);
    const l=.19+((j*5+f)%7)*.073;
    bar(-.29+l*.5,.26-.125*j,l,.04,j%3?white:glow);
   }
  }else{
   for(let j=0;j<3;j++)q.rect((j-1)*w*.28,-.04*H,.002,.025*w,.72*H,tint,.32);
   for(let j=0;j<3;j++)q.rect(0,(j-1)*.22*H,.002,.91*w,.035*H,tint,-.12);
   for(let j=0;j<4;j++)q.disk((j-1.5)*.21*w,.17*H*Math.sin(j*3.6+f),.005,.059*H,j%2?hot:glow,6);
  }
 }
 function keys(x,y,z,w=.32){
  B(x,y,z,w,.017,.108,black);
  const deck=face(x,y+.009,z,0,pi/2);
  for(let i=0;i<3;i++)for(let j=0;j<8;j++)
   deck.rect((j-3.5)*w*.117,(i-1)*.028,0,w*.098,.021,j===7?hot:h?(i===2?glow:edge):ivory);
  V(x+w*.67,y,z,.057,.024,.083,.012,h?tint:frame);
 }
 function files(x,y,z){
  for(let j=0;j<3;j++)B(x+.011*j,y+j*.013,z,.145,.013,.177,j===2?ivory:j?edge:shell);
  B(x,y+.035,z-.04,.085,.003,.018,hot);
 }
 function drawers(x,y,z,w,H,n){
  V(x,y+H/2,z,w,H,.31,.022,frame);
  for(let i=0;i<n;i++){
   const Y=y+H*(i+.5)/n;
   B(x,Y,z+.157,w-.022,H/n-.014,.019,h?shell:0x633523);
   B(x,Y+.01,z+.176,w*.49,.014,.021,edge);
   if(h)B(x-w*.35,Y,z+.17,.014,.017,.01,i%2?hot:glow);
  }
 }
 function bench(x,w,y=.235,z=-.13,d=.57){
  for(const s of sides){
   const X=x+s*(w/2-.091);
   B(X,.023,z,.141,.04,d*.85,frame);
   if(h){
    for(const a of sides)B(X,(y-.01)/2,z+a*d*.305,.054,y-.019,.072,shell,s*.14);
    B(X,y*.57,z,.066,.032,d*.65,tint);
   }else{
    V(X,y/2,z,.111,y-.018,d*.72,.018,frame);
    B(X,y/2,z+d*.36,.063,y-.046,.011,edge);
   }
  }
  V(x,y-.038,z,w-.027,.034,d-.03,.014,h?tint:edge);
  V(x,y-.012,z,w,.036,d,.015,h?frame:shell);
  B(x,y+.008,z+.055,w*.62,.005,d*.61,h?black:0x183937);
 }
 function chair(c,parent){
  const {x,z}=c,s=Math.sign(z),b=parent?OfficeModels.batch(parent):k;
  // The native actor's seated pelvis bottom is exactly SEAT. Align the
  // replacement upholstery and its dependent parts, not the shared rig.
  const seat=OfficeContacts.SEAT,dy=seat-.144;
  b.drum(x,0,z,.086,.038,.044,frame,1,8);
  b.drum(x,.044,z,.026,.026,seat-.022-.044,edge,1,8);
  b.bevel(x,seat-.022,z,.251,.044,.208,.016,h?frame:0x392c2a);
  b.bevel(x,.244+dy,z+s*.108,.247,.245,.052,.025,frame);
  b.bevel(x,.36+dy,z+s*.106,.177,.067,.067,.016,h?tint:shell);
  for(const q of sides){
   b.box(x+.103*q,.245+dy,z+s*.135,.024,.193,.013,h?glow:edge,-q*.1);
   b.box(x+.133*q,.188+dy,z,.027,.093,.044,edge);
   b.box(x+.133*q,.233+dy,z,.042,.024,.146,frame);
  }
  if(parent)b.finish();
 }
 m.seats.forEach((c,i)=>{
  const old=i===0&&g.userData.chair;
  if(old?.isMesh){
   const hidden=old.material.clone();hidden.colorWrite=false;hidden.depthWrite=false;old.material=hidden;
   chair(c,old);
  }else chair(c);
 });
 function arm(x,y,z,w,H){
  B(x,y+H/2,z,.049,H,.059,edge);
  B(x,y+H,z,w,.041,.046,frame);
  V(x,y+.014,z,.17,.028,.131,.011,frame);
 }
 function fan(x,y,z,r,spin=true){
  const q=face(x,y,z);
  q.disk(0,0,0,r,edge,16);q.disk(0,0,.002,r*.91,black,16);
  const b=spin?face(0,0,0,0,0,drive):q;
  if(spin)motion={x,y,z:z+.006,spin:true};
  for(let j=0;j<7;j++){
   const t=j*2*pi/7;
   b.rect(.52*r*Math.cos(t),.52*r*Math.sin(t),.005,r*.58,r*.22,j%3?shell:glow,t+.42);
  }
  b.disk(0,0,.008,r*.26,h?glow:edge,8);
 }
 function rack(x,y,z,w,H,n){
  V(x,y+H/2,z,w,H,.295,.026,black);
  for(const s of sides)B(x+s*(w/2-.019),y+H/2,z+.15,.032,H,.026,edge);
  for(let i=0;i<n;i++){
   const Y=y+H*(i+.5)/n;
   B(x,Y,z+.155,w-.075,H/n-.018,.025,frame);
   B(x+w*.18,Y,z+.171,w*.24,.017,.01,i%3?glow:hot);
   for(let j=0;j<3;j++)B(x+w*(-.29+j*.091),Y,z+.17,.014,H/n*.47,.011,black);
  }
 }
 function consoleBay(x,y,z,w,H){
  arm(x,y,z-.084,w*.79,H*.62);
  lcd(x,y+H*.62,z,w*.45,H,0);
  for(const s of sides){
   B(x+s*w*.339,y+H*.62,z-.048,.045,.045,.132,edge);
   lcd(x+s*w*.366,y+H*.62,z+.049,w*.227,H*.91,s<0?3:2,-s*.44);
  }
 }
 // Articulated optical head. Pin centres are shared with link ends.
 function scope(x,y,z){
  D(x,y,z,.11,.09,.062,frame,1,10);
  const pts=[[x,y+.055],[x+.065,y+.38],[x-.245,y+.52],[x-.35,y+.327]];
  for(let i=0;i<pts.length;i++){
   const [u,v]=pts[i];
   if(i){
    const [a,b]=pts[i-1],len=Math.hypot(u-a,v-b),angle=Math.atan2(v-b,u-a);
    B((a+u)/2,(b+v)/2,z,len,.084,.085,i===2?frame:ivory,angle);
    B((a+u)/2,(b+v)/2,z+.045,len*.68,.03,.012,edge,angle);
   }
   V(u,v,z,.094,.094,.115,.019,black);
   const pin=face(u,v,z+.059);
   pin.disk(0,0,0,.053,edge);pin.disk(0,0,.003,.026,black,8);
  }
  D(x-.35,y+.19,z,.045,.067,.117,frame,1,10);
  D(x-.35,y+.178,z,.041,.045,.02,glow,1,10);
  slide(x-.35,y+.064,z,.097,.04,'y',.039);
 }
 switch(idx){
  case 0:
   bench(0,.944);
   keys(0,.256,.077);
   if(h){
    consoleBay(0,.24,-.236,.936,.31);
    arm(0,.235,-.389,.26,.56);
    lcd(0,.794,-.316,.533,.265,3,0,-.17);
    rack(-.35,.248,-.035,.199,.219,2);
    V(.361,.38,-.019,.19,.28,.238,.023,shell);
    fan(.361,.389,.104,.082);
   }else{
    drawers(-.336,0,-.18,.236,.227,2);
    drawers(-.351,.24,-.243,.228,.509,5);
    arm(.11,.24,-.331,.59,.22);
    lcd(.011,.475,-.245,.403,.305,1);
    lcd(.343,.522,-.193,.197,.395,3,-.36);
    files(-.312,.252,.035);
    V(.36,.272,.025,.146,.069,.17,.015,black);
    B(.36,.314,.03,.112,.018,.116,ivory);
    slide(.36,.329,.024,.126,.016,'z',.047);
   }
   break;
  case 1:
   bench(0,.94);keys(0,.258,.073);
   if(h){
    for(const s of sides){
     arm(s*.227,.24,-.329,.23,.54);
     for(let i=0;i<2;i++)lcd(s*.227,.448+i*.284,-.222,.409,.236,(i+(s+1))%5,-s*.23,i?-.1:.12);
    }
    V(.347,.32,.021,.184,.146,.199,.018,shell);
    fan(.347,.32,.125,.065);
   }else{
    arm(-.15,.24,-.32,.37,.242);
    lcd(-.15,.504,-.227,.515,.355,1);
    D(.309,.24,-.212,.117,.086,.055,frame);
    D(.309,.29,-.212,.043,.043,.453,edge);
    V(.309,.784,-.178,.238,.202,.292,.039,ivory);
    const lens=face(.309,.784,-.028);
    lens.disk(0,0,0,.09,black);lens.disk(0,0,.004,.064,tint);lens.disk(-.018,.021,.007,.022,white);
    V(.33,.281,.051,.199,.077,.179,.016,frame);
    B(.33,.321,.051,.154,.009,.138,glass);
    slide(.33,.334,.051,.137,.016,'z',.054);
   }
   break;
  case 2:case 6:{
   const Y=idx===2?.235:.375;
   bench(0,.947,Y);
   drawers(-.341,0,-.16,.22,Y-.026,3);
   if(idx===2){
    scope(.299,Y,-.107);
    if(!h){
     B(.012,Y+.275,-.377,.054,.542,.054,edge);
     lcd(-.082,Y+.624,-.326,.409,.189,3,0,-.08);
    }else{
     B(.175,Y+.431,-.364,.493,.736,.043,frame);
     for(let j=0;j<5;j++)B(.175,Y+.624+j*.034,-.337,.396,.012,.014,tint);
     lcd(.152,Y+.435,-.309,.379,.261,2);
    }
    rack(-.334,Y,-.184,.216,.269,3);
    lcd(-.321,Y+.396,-.135,.221,.209,0,.2);
    B(-.052,Y+.021,-.11,.255,.03,.208,glass);
   }else{
    for(const s of sides){
     V(.36*s,Y+.231,-.124,.104,.49,.204,.019,frame);
     B(.36*s,Y+.23,-.017,.041,.407,.013,edge);
    }
    for(let i=0;i<2;i++)B(0,Y+.383+i*.089,-.112,.776,.042,.076,edge);
    V(0,Y+.516,-.125,.855,.083,.162,.024,h?tint:ivory);
    B(0,Y+.021,-.132,.565,.031,.236,glass);
    drive.bevel(0,0,0,.159,.178,.174,.02,h?shell:frame);
    drive.drum(0,-.202,0,.022,.053,.134,edge,1,8);
    drive.box(0,0,.09,.094,.033,.014,glow);
    motion={x:0,y:Y+.391,z:-.039,axis:'x',amp:.204};
    lcd(-.344,Y+.142,.053,.206,.149,2,.26,.26);
   }
   keys(0,Y+.024,.081,.271);
   break;
  }
  case 3:
   bench(0,.938,.235,.09,.491);
   keys(-.07,.259,-.088,.28);
   if(h){
    for(const s of sides){
     arm(.334*s,.24,.209,.12,.19);
     lcd(.322*s,.443,.132,.248,.322,s<0?0:3,pi+s*.4);
    }
    B(0,.142,.302,.868,.188,.09,black);
    fan(.256,.143,.353,.087);fan(-.256,.143,.353,.087,false);
   }else{
    V(0,.133,.283,.89,.241,.124,.03,shell);
    B(0,.133,.35,.741,.138,.016,frame);
    files(.296,.253,.057);D(-.344,.244,.145,.081,.046,.039,edge);
    D(-.344,.28,.145,.015,.015,.287,edge);
    D(-.344,.556,.145,.125,.084,.098,glass,.6,10);
    lcd(.052,.37,.155,.38,.213,2,pi,.24);
    slide(0,.129,.367,.138,.011,'x',.251);
   }
   break;
  case 4:
   if(!h){
    V(0,.18,.249,1.869,.336,.315,.066,shell);
    V(0,.359,.243,1.934,.048,.436,.019,ivory);
    B(0,.185,.411,1.682,.257,.025,frame);
    for(let i=0;i<20;i++)B((i-9.5)*.084,.185,.434,.039,.249,.022,i%5?0x93492b:edge);
    V(0,.208,.453,.467,.252,.043,.019,glass);
    const badge=face(0,.209,.476);
    badge.disk(0,0,0,.105,edge,16);badge.disk(0,0,.003,.078,frame);
    badge.rect(0,0,.006,.079,.079,ivory,pi/4);
    for(const s of sides){
     drawers(s*.805,.383,.206,.253,.355,4);
     D(s*.805,.738,.206,.074,.056,.076,edge);
     D(s*.805,.814,.206,.099,.079,.147,ivory,1,8);
    }
    slide(0,.353,.466,.153,.014,'x',.738);
   }else{
    for(const s of sides){
     rack(s*.811,0,.088,.277,.723,5);
     V(s*.811,.846,.09,.277,.26,.32,.035,shell);
     fan(s*.811,.846,.254,.118,s>0);
    }
    B(0,.174,.18,1.574,.098,.124,edge);
   }
   for(const x of [-.48,0,.48]){
    if(h){
     D(x,.014,.235,.208,.133,.294,frame,1,6);
     D(x,.29,.235,.136,.239,.08,tint,1,6);
     V(x,.371,.223,.458,.054,.352,.021,shell);
    }
    B(x,.445,.255,.065,.132,.059,edge);
    lcd(x,.509,.287,.342,.185,x===0?1:3,0,.219);
    B(x,.393,.098,.277,.023,.084,black);
   }
   break;
  case 5:case 18:{
   const W=idx===5?.849:1.817;
   bench(0,W,.235,0,.317);
   for(const c of m.seats){
    const x=c.x,z=Math.sign(c.z)*.088;
    if(h)lcd(x,.277,z,.219,.112,2,z>0?0:pi,1.13);
    else B(x,.253,z,.196,.012,.118,ivory);
   }
   if(h){
    for(let i=-1;i<=1;i++)D(i*.074,.25,0,.039,.028,.128,glass,1,6);
    slide(0,.379,0,.074,.071,'x',.073);
   }else{
    D(0,.248,0,.095,.07,.057,edge);
    D(0,.301,0,.061,.061,.055,frame);
    drive.box(0,0,0,.147,.027,.049,edge);
    motion={x:0,y:.366,z:0,turn:true};
   }
   break;
  }
  case 8:
   if(h){
    rack(-.286,0,-.248,.334,1.028,8);
    V(.175,.481,-.221,.459,.914,.374,.047,frame);
    B(.175,.968,-.117,.516,.051,.055,edge);
    for(const s of sides){
     D(.175+s*.244,.062,-.117,.033,.033,.922,s<0?tint:glow,1,8);
    }
    fan(.175,.711,-.025,.203);fan(.175,.261,-.025,.203,false);
    lcd(-.269,.503,.023,.312,.182,0,.235);
   }else{
    rack(-.298,0,-.252,.304,.831,6);
    V(.164,.204,-.198,.534,.391,.455,.042,frame);
    D(.164,.39,-.203,.163,.085,.169,edge);
    D(.164,.552,-.203,.092,.096,.137,frame);
    // Concave parabolic reflector on an azimuth spindle, with feed horn.
    const point=(i,r)=>{const a=i*pi/9,u=r*Math.cos(a),v=r*Math.sin(a),l=r*r*1.52;
     return [u,v*.843+l*.538,l*.843-v*.538];};
    for(let i=0;i<18;i++){
     drive.tri([0,0,0],point(i,.137),point(i+1,.137),ivory);
     drive.quad(point(i,.137),point(i,.257),point(i+1,.257),point(i+1,.137),i%3?ivory:edge);
    }
    drive.box(0,.062,.1,.021,.13,.021,frame);
    drive.box(0,.128,.177,.062,.057,.168,glass);
    motion={x:.164,y:.718,z:-.208,sweep:true};
    lcd(.088,.483,.064,.369,.204,0);
   }
   break;
  case 10:
   bench(-.46,.931);
   if(h)consoleBay(-.46,.24,-.26,.879,.29);
   else {arm(-.46,.24,-.313,.52,.217);lcd(-.46,.481,-.236,.564,.298,4);}
   keys(-.391,.26,.074);
   for(const s of sides){
    const x=.55+s*.31;
    D(x,.01,-.239,.112,.053,.054,frame);
    D(x,.064,-.239,.024,.024,.738,edge);
    const lamp=face(x,.801,-.239,-s*.44);
    lamp.block(0,0,0,.187,.326,.092,frame);
    lamp.rect(0,0,.048,.155,.295,h?glow:ivory);
   }
   D(.55,0,.33,.109,.029,.432,frame);
   V(.55,.516,.33,.243,.169,.181,.019,shell);
   B(.55,.505,.193,.123,.123,.109,black);
   V(.55,.639,.33,.129,.072,.118,.016,frame);
   if(h){B(.55,.999,-.244,.755,.064,.067,shell);B(.55,.963,-.24,.631,.02,.057,glow);}
   else{B(.55,.414,-.367,.618,.816,.033,glass);B(.55,.824,-.367,.668,.067,.067,edge);}
   fan(.55,.516,.427,.071);
   break;
  case 11:case 12:{
   const stations=idx===11?[-.50,.36]:[-.61,0,.61];
   if(!h){
    bench(0,1.897);
    for(const s of sides)B(s*.782,.59,-.399,.064,.781,.064,edge);
    V(0,.761,-.365,1.859,.582,.084,.028,frame);
    if(idx===11){
     lcd(-.242,.761,-.302,1.245,.503,4,0,0);
     for(const s of sides)lcd(.627,.761+s*.133,-.302,.414,.207,s<0?2:1,0,0);
    }else{
     for(let i=0;i<6;i++)drawers((i-2.5)*.298,.469,-.246,.292,.54,4);
    }
    slide(0,.449,-.062,.193,.026,'x',.688);
   }else{
    for(const x of stations){
     const W=idx===11?.821:.595;
     bench(x,W);
     arm(x,.243,-.37,W*.86,.579);
     lcd(x,.813,-.295,W*.83,.252,2,0,-.116);
     for(const s of sides)lcd(x+s*W*.24,.492,-.218,W*.422,.284,s<0?0:3,-s*.25);
    }
    if(idx===11){
    V(.869,.437,-.165,.212,.872,.298,.032,shell);
    fan(.869,.74,-.01,.093);
    rack(.869,.035,-.158,.213,.551,4);
    }else{
     B(0,.993,-.373,1.682,.043,.039,shell);
     for(const x of stations)B(x,.889,-.371,.047,.2,.043,edge);
     slide(0,.994,-.337,.171,.033,'x',.723);
    }
   }
   for(const x of stations){
    keys(x,.258,.081,.303);
    if(!h){files(x-.171,.253,-.099);lcd(x,.348,-.067,.32,.151,3,0,.403);}
   }
   break;
  }
  case 9:case 17:{
   const server=idx===17;
   if(h){
    for(const s of sides){
     const x=s*.224;
     rack(x,0,-.169,.42,server?.82:.61,server?7:4);
     V(x,server?1.016:.806,-.168,.418,.383,.336,.033,shell);
     fan(x,server?1.016:.806,.004,.163,s>0);
     B(x,.054,.072,.428,.079,.13,tint);
    }
    if(!server)lcd(0,.509,.105,.411,.227,1);
   }else if(server){
    rack(-.191,0,-.103,.506,1.161,9);
    drawers(.248,0,-.118,.344,1.049,7);
    slide(-.192,.174,.081,.387,.019,'y',.092);
   }else{
    V(0,.488,-.196,.837,.961,.551,.057,frame);
    V(0,.504,.103,.755,.832,.083,.043,edge);
    V(0,.504,.148,.682,.751,.049,.022,shell);
    for(const s of sides)B(-.35,.518+s*.254,.174,.088,.159,.088,ivory);
    const wheel=face(0,0,0,0,0,drive);
    wheel.disk(0,0,0,.167,black,16);
    for(let i=0;i<3;i++)wheel.rect(0,0,.01,.309,.031,edge,i*pi/3);
    wheel.disk(0,0,.019,.053,ivory);
    motion={x:-.087,y:.421,z:.183,spin:true};
    lcd(.149,.736,.199,.206,.124,3);
   }
   break;
  }
  case 7:case 13:case 14:case 15:case 16:{
   bench(0,.935,.375);
   const shift=idx===14?-.129:0;
   keys(shift,.397,.088,.326);
   if(h){
    if(idx===7||idx===16){
     consoleBay(0,.38,-.228,.919,.309);
     if(idx===16){
      arm(0,.38,-.378,.603,.573);
      lcd(0,.959,-.303,.667,.271,0,0,-.153);
     }else rack(.333,0,-.109,.226,.345,3);
    }else{
     arm(0,.39,-.329,.749,.295);
     lcd(0,.696,-.222,idx===15?.866:.494,idx===15?.389:.318,idx===13?2:0);
     if(idx===15)lcd(0,1.002,-.251,.754,.139,3,0,-.18);
     else for(const s of sides){
      V(s*.367,.604,-.18,.167,.441,.204,.023,frame);
      fan(s*.367,.539,-.069,.074,false);fan(s*.367,.726,-.069,.053,false);
     }
     if(idx===13)for(let i=0;i<7;i++)B((i-3)*.06,.412,-.057,.042,.034,.105,i%2?tint:hot);
    }
    slide(shift,.413,.023,.091,.012,'x',.172);
   }else{
    drawers(-.336,0,-.123,.239,.333,3);
    if(idx===7||idx===14){
     V(.173,.681,-.224,.575,.608,.201,.039,frame);
     for(const s of sides)fan(.173+s*.137,.793,-.116,.123,s>0);
     lcd(-.241,.613,-.096,.333,.274,idx===7?3:0,.233);
     for(let i=0;i<5;i++)B(.028+i*.069,.513,-.111,.048,.076,.056,i%2?edge:ivory);
    }else if(idx===16){
     arm(0,.39,-.34,.679,.227);
     for(const s of sides)lcd(s*.223,.631,-.236,.404,.304,s<0?0:2,-s*.166);
     files(.323,.396,.033);
     slide(0,.872,-.25,.126,.024,'x',.294);
     B(0,.854,-.26,.792,.027,.049,frame);
     B(0,.74,-.303,.061,.215,.082,edge);
    }else{
     V(.214,.55,-.199,.461,.332,.411,.034,ivory);
     V(.214,.698,-.2,.414,.105,.29,.02,frame);
     B(.214,.581,.009,.38,.077,.034,black);
     drive.box(0,0,0,.278,.011,.147,ivory);
     drive.box(0,.007,0,.169,.005,.024,hot);
     motion={x:.214,y:.579,z:.043,axis:'z',amp:.048};
     arm(-.229,.39,-.32,.22,.246);
     lcd(-.234,.644,-.202,.369,.309,idx===15?2:4,.148);
     if(idx===13)for(let i=0;i<4;i++)D(.053+i*.101,.745,-.202,.042,.042,.112,[hot,tint,black,edge][i],1,8);
    }
   }
   break;
  }
 }
 // The floor-specific cartridge clips to the back edge of each station.
 const x=idx===10?-.79:idx===4?.81:m.footprint.w/2-.177;
 const z=idx===4?.025:idx===3||idx===5||idx===18?.006:idx===17?-.287:-.361;
 const H=.064+.056*f;
 V(x,H/2,z,.149,H,.149,.015,frame);
 for(let i=0;i<f;i++)B(x,H-.031-i*.042,z+.078,.11,.022,.011,i%2?edge:h?glow:ivory);
 if(f>1){
  const n=f-1;
  for(let i=0;i<n;i++) {
   const u=x-.048+(i+.5)*.096/n;
   if(h)D(u,H,z,.011,.009,.071+i*.042,i%2?tint:glow,1,6);
   else B(u,H+.034,z,.096/n-.002,.072+i*.012,.094,i%2?shell:ivory);
  }
 }
 const rigid=k.finish();
 rigid.name='V12/'+families[path][idx];rigid.castShadow=rigid.receiveShadow=true;
 rigid.material.metalness=h?.29:.16;rigid.material.roughness=h?.38:.51;
 const moving=drive.finish();
 moving.position.set(motion.x,motion.y,motion.z);
 moving.material.metalness=.23;moving.material.roughness=.32;
 if(screens!==k){
  const panel=screens.finish(),geo=panel.geometry;
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  panel.userData.isDeskScreen=true;
  g.userData.screenMeshes=[panel];g.userData.originalScreenMaterials=[panel.material];
 }
 g.userData.privateModel=['v9',path,f,type].join('/');
 g.userData.family=families[path][idx];
 for(const c of new Set([g.userData.character,g.userData.worker,...(g.userData.characters||[]),...(g.userData.meetingAttendees||[])]))uniform(c,type,path,f);
 const phase=idx*.47+f*.83;
 g.userData.signal=t=>{
  if(g.userData.isBroken)return;
  const beat=t*(h?2.36:1.41)+phase;
  if(motion.axis)moving.position[motion.axis]=motion[motion.axis]+motion.amp*(h?Math.sin(beat):Math.tanh(1.7*Math.sin(beat)));
  else if(motion.spin)moving.rotation.z=h?beat*1.63:idx===9?.43*Math.sin(beat):beat*.78;
  else moving.rotation.y=motion.sweep?.524*Math.sin(beat*.52):beat;
 };
 return g;
}
return {types,families,build};
})();
