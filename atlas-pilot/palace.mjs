import {themes} from "./themes.mjs?v=49";
import {batch,brass,light,bone,coal,ink,wine,rose,jade,aqua,wood,tau} from "./atelier.mjs?v=ultra8-v9-mobile-safe1";
import {bounds,floor} from "./rules.mjs?v=ultra8-v9-mobile-safe1";
export const depth=1.52;
// Shared brass fan motif on the marquee, the mirrored back wall and the carpet.
function fan(p,x,y,z,r){
 for(let i=-5;i<=5;i++){
  const a=i*.276;
  p.beam([x,y,z],[x+Math.sin(a)*r,y+Math.cos(a)*r,z],.034,i%2?brass:light);
 }
 for(const k of [.47,.95])p.arc(x,y,z+.018,r*k,.049,brass,.19,Math.PI-.38,true,28);
}
function palm(p,x,z,s){
 p.drum(x,.274*s,z,.357*s,.548*s,0x164446,.474*s);
 p.drum(x,.537*s,z,.485*s,.098*s,brass);
 for(let i=0;i<11;i++){
  const a=i*2.4,u=Math.cos(a)*s,v=Math.sin(a)*s,h=(1.343+.31*(i%3))*s;
  const tip=[x+u*.511,h,z+v*.511];
  p.beam([x,.53*s,z],tip,.104*s,0x137869);
  p.beam(tip,[x+u*.874,h-.282*s,z+v*.874],.188*s,i%2?0x25936c:0x185651,.135*s);
 }
}
function post(p,x,z,y=0){
 p.drum(x,y+.066,z,.181,.132,brass,.11);
 p.drum(x,y+.535,z,.046,.873,brass,.042,8);
 p.oval(x,y+1.013,z,.123,.123,.123,light);
}
function ropes(p,x,z,step,count){
 for(let i=0;i<=count;i++){
  post(p,x,z+i*step);
  if(!i)continue;
  for(let j=0;j<6;j++){
   const point=k=>[x,.93-.306*Math.sin(k*Math.PI/6),z+(i-1+k/6)*step];
   p.beam(point(j),point(j+1),.075,rose);
  }
 }
}
function column(p,x,y,z,h){
 const b=p.box;
 b(x,y+h*.5,z,.51,h,.55,0x452038);
 for(const offset of [-.192,0,.192])b(x+offset,y+h*.5,z+.294,.057,h,.078,brass);
 for(const s of [-1,1])for(let i=0;i<3;i++)
  b(x,y+h*.5+s*(h*.5-.1-.163*i),z,.945-.148*i,.139,.86-.117*i,i===1?light:brass);
 b(x,y+h*.631,z+.344,.174,h*.39,.127,light);
}
// Soft lamp spill, grouped into one draw per location.
function lighting(T,parent,points){
 const tex=document.createElement("canvas");tex.width=tex.height=64;
 const ctx=tex.getContext("2d"),glow=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [k,a] of [[0,1],[.21,.55],[.54,.132],[1,0]])glow.addColorStop(k,"rgba(255,160,66,"+a+")");
 ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(tex);map.colorSpace=T.SRGBColorSpace;
 const lights=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  map,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending
 }),points.length);
 const transform=new T.Object3D();
 points.forEach(([x,y,z,w,h],i)=>{
  transform.position.set(x,y,z);transform.scale.set(w,h,1);transform.rotation.x=-.45;transform.updateMatrix();
  lights.setMatrixAt(i,transform.matrix);
 });
 lights.frustumCulled=false;parent.add(lights);
}
export function street(T){
 const g=new T.Group(),p=batch(T),{box:B,face:F,drum:D}=p;
 // Recessed lobby, stepped crown and neighbouring blocks at night.
 B(0,-.356,1.17,48,.531,34,0x222434);
 B(0,-.05,.938,34,.091,6.93,0x635667);
 for(let i=-6;i<=6;i++)B(i*1.21,.009,2.309,.022,.016,4.123,0x342938);
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const h=10+j*3.7;
   B(s*(6.73+j*3.777),h/2,-7-j*2,3.79,h,4,0x20273e);
   for(let i=0;i<12;i++)for(let k=0;k<4;k++)
    F(s*(5.64+j*3.777+k*.697),1+i*1.34,-4.98-j*2,.362,.76,(i+k+j)%4?0x425278:0xe39863);
  }
  B(s*3.61,3.98,-1.99,3.34,7.95,3.97,0x462239);
  for(let i=0;i<3;i++){
   const x=s*(2.569+.91*i);
   B(x,4.44,.076,.755,8.841,.377,0x191e34);
   B(x,4.36,.297,.497,7.674,.092,0x175062);
   B(x,4.13,.372,.046,7.828,.046,brass);
   for(let j=0;j<4;j++)B(x,1.23+j*1.99,.359,.665,.159,.128,brass);
  }
  column(p,s*1.947,0,.449,8.785);column(p,s*5.028,0,.36,8.168);
  for(let j=0;j<3;j++)B(s*2.01,8.752-j*.237,-.352,.137,.085,1.13,brass);
  B(s*1.72,2.910,.776,.114,5.801,.091,light);
  for(let i=0;i<3;i++){
   const x=s*(1.672+i*.892),h=11.86-i*1.019;
   B(x,h/2,-1.968,.829,h,2.027,ink);
   for(const j of [-1,1])B(x+j*.244,h/2,-.911,.054,h,.121,brass);
   B(x,h-.07,-.904,.748,.146,.112,light);
  }
  palm(p,3.72*s,1.275,1.42);
  ropes(p,1.623*s,1.322,1.426,2);
 }
 B(0,6.374,-1.71,3.071,12.748,2.067,coal);
 B(0,3.38,-.092,3.785,6.761,.341,ink);
 B(0,10.073,-.61,2.728,4.563,.294,wood);
 for(const x of [-.789,-.383,0,.383,.789])B(x,10.14,-.41,.099,5.39,.19,brass);
 B(0,6.32,.406,5.321,2.118,.921,wood);
 B(0,6.32,.897,5.156,1.832,.166,ink);
 fan(p,0,7.443,.593,2.04);
 for(let i=0;i<3;i++){
  B(0,5.071-i*.164,.878,6.839-i*.409,.145,2.566-i*.081,i===1?light:brass);
  B(0,7.32+i*.127,.468,5.511-i*.432,.084,1.271,i===1?light:brass);
 }
 for(let j=-11;j<=11;j++)p.oval(j*.265,4.797,2.138,.056,.061,.034,bone);
 for(const s of [-1,1]){
  B(s*.77,1.713,.183,1.479,3.412,.079,0x165262);
  B(s*.766,1.584,.23,1.285,2.798,.038,0x227384);
  B(s*.767,.376,.264,1.286,.327,.04,brass);
  for(const dx of [0,.674,1.475])B(s*dx,1.704,.282,.062,3.409,.067,brass);
  B(s*.226,1.491,.374,.073,.945,.11,light);
 }
 fan(p,0,3.478,.283,1.237);
 for(const h of [.055,3.41])B(0,h,.302,3.058,.082,.116,brass);
 B(0,.027,2.326,2.889,.035,4.203,wine);
 for(const s of [-1,1])B(s*1.334,.052,2.326,.058,.015,4.188,light);
 B(0,-.056,4.57,18,.143,.287,brass);
 for(let i=-4;i<=4;i++)B(i*2.63,-.07,6.83,1.397,.02,.103,0xd1ae8e);
 // A vintage town car at the kerb.
 B(-2.056,.338,5.843,3.64,.49,1.362,ink);
 B(-2.056,.582,5.843,3.41,.223,1.331,0x136568);
 B(-2.259,.891,5.843,1.937,.599,1.207,0x234059);
 B(-2.259,1.223,5.843,1.977,.096,1.289,0x136568);
 B(-2.233,.863,6.451,.051,.571,.04,brass);
 B(-2.056,.431,6.532,3.591,.061,.032,brass);
 for(const s of [-1,1]){
  B(-.219,.446,5.843+s*.447,.069,.178,.245,bone);
  p.beam([-2.257+s*.938,1.20,5.864],[-2.257+s*1.214,.683,5.864],.092,0x42687b,1.173);
  for(const u of [-1,1]){
   const x=-2.056+u*1.146,z=5.843+s*.633;
   p.oval(x,.235,z,.339,.339,.178,coal);
   p.oval(x,.235,z+s*.129,.185,.19,.098,brass);
  }
  for(let j=0;j<4;j++)B(s*(1.611+j*.43),7.684-j*.135,.466,.109,1.516-j*.236,.16,light);
 }
 for(let i=-5;i<=5;i++)B(i*2.636,-.07,9.164,1.376,.02,.112,0xd1ae8e);
 g.add(p.make("Atlas • Avenue"));
 lighting(T,g,[[-1.94,4.52,2.21,3.62,3.07],[1.94,4.52,2.21,3.62,3.07],
  [-5,5.172,.959,2.2,5.771],[5,5.172,.959,2.2,5.771],[0,7.42,1.065,5.841,1.271],
  [0,3.42,.503,3.776,1.851],[-.096,.543,6.335,1.939,1.262]]);
 // A real planar hit surface aligned with the two leaves, not the whole facade.
 const door=new T.Mesh(new T.PlaneGeometry(3.04,3.42),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
 door.position.set(0,1.71,.445);door.name="Front doors";g.add(door);
 return {g,door};
}
export function gallery(T){
 const g=new T.Group(),p=batch(T,true),{box:B}=p;
 const gridW=floor.w, gridD=floor.h*depth, halfW=gridW/2, halfD=gridD/2, back=-halfD, wallT=.24;
 const rear=new T.Group(),west=new T.Group(),base=batch(T,true),doors=[];
 g.add(rear,west);
 const forest=0x143237,highForest=0x23484a,walnut=0x2b1f26,bronze=0xad7c4c,champagne=0xf2cc92;
 const wallH=3.62, doorWidth=2.76, doorH=2.86, spanX=gridW;
 const wallZ=back+wallT/2, jamb=doorWidth/2, wingW=(spanX-doorWidth)/2;
 for(const side of [-1,1]){
  const cx=side*(jamb+wingW/2);
  B(cx,wallH/2,wallZ,wingW,wallH,wallT,forest);
  B(cx,.36,wallZ+.145,wingW,.71,.043,walnut);
  for(const y of [.15,.74,3.25,3.47])B(cx,y,wallZ+.177,wingW,.034,.056,y===.74?bronze:brass);
  for(let i=0;i<2;i++){
   const x=side*(jamb+wingW*(.25+i*.5)),w=wingW*.5-.23;
   B(x,2,wallZ+.146,w,2.38,.05,walnut);
   B(x,2,wallZ+.175,w-.105,2.245,.025,bronze);
   B(x,2,wallZ+.192,w-.158,2.185,.018,highForest);
   // Champagne-metal art deco arch framing a sculpted dark green center.
   p.arc(x,2.42,wallZ+.242,Math.min(w*.38,.78),.043,champagne,0,Math.PI,true,22);
   for(const dx of [-1,1]){B(x+dx*Math.min(w*.38,.78),1.85,wallZ+.25,.041,1.13,.052,bronze);B(x+dx*(w*.42),2.0,wallZ+.23,.035,1.94,.04,champagne);}
   p.bevel(x,1.19,wallZ+.233,w*.67,.15,.075,.016,walnut);
   for(let j=-4;j<=4;j++)B(x+j*(w-.24)/10,2,wallZ+.206,.024,2.151,.019,forest);
   // Champagne-glass sconce mounted into each recessed panel.
   B(x,2.08,wallZ+.228,.255,1.055,.084,walnut);
   B(x,2.08,wallZ+.281,.15,.82,.078,champagne);
   for(const cap of [-1,1])B(x,2.08+cap*.43,wallZ+.292,.211,.075,.098,bronze);
  }
  B(side*(jamb+.075),doorH/2,wallZ+.263,.15,doorH,.248,forest);
  const leaf=batch(T,true),L=leaf.box;
  L(side*.639,1.371,wallZ+.231,1.254,2.742,.142,0x13292e);
  L(side*.639,1.45,wallZ+.307,1.036,2.22,.04,bronze);
  L(side*.639,1.45,wallZ+.334,.963,2.153,.024,0x254244);
  L(side*.639,.665,wallZ+.35,.884,.455,.021,walnut);
  for(let k=0;k<8;k++)L(side*.639+(k-3.5)*.11,1.76,wallZ+.355,.023,1.51,.023,k%2?0x35575a:0x406566);
  L(side*.639,1.04,wallZ+.366,.939,.025,.032,champagne);
  L(side*.149,1.38,wallZ+.364,.065,.51,.077,brass);
  const pivot=new T.Group(),hingeX=side*1.25,hingeZ=wallZ+.23,mesh=leaf.make("Entrance door leaf");
  mesh.geometry.translate(-hingeX,0,-hingeZ);
  pivot.userData.doorHinge=true;
  pivot.position.set(hingeX,0,hingeZ);pivot.add(mesh);rear.add(pivot);doors.push({pivot,side});
 }
 B(0,(wallH+doorH)/2,wallZ,doorWidth,wallH-doorH,wallT,forest);
 B(0,doorH,wallZ+.31,doorWidth+.19,.116,.246,forest);
 B(0,.034,wallZ+.33,doorWidth,.06,.37,walnut);
 B(0,3.41,wallZ+.248,2.28,.39,.09,walnut);
 B(0,3.22,wallZ+.301,2.28,.025,.042,bronze);
 B(0,3.59,wallZ+.301,2.28,.025,.042,bronze);
 B(0,wallH-.016,wallZ,spanX,.104,wallT,wood);
 rear.add(p.make("Back wall with Atlas entrance"));
 const door=new T.Mesh(new T.PlaneGeometry(doorWidth,doorH),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide}));
 door.name="Casino interior exit";door.position.set(0,doorH/2,wallZ+.423);rear.add(door);

 const side=batch(T,true),wallX=-halfW+wallT/2,westSpan=gridD-wallT,westZ=wallT/2;
 side.box(wallX,wallH/2,westZ,wallT,wallH,westSpan,forest);
 side.box(wallX+.145,.36,westZ,.045,.71,westSpan,walnut);
 for(let j=0;j<5;j++){
  const unit=westSpan/5,z=-halfD+wallT+(j+.5)*unit,w=unit-.24;
  side.box(wallX+.145,2,z,.05,2.38,w,walnut);
  side.box(wallX+.175,2,z,.025,2.245,w-.105,bronze);
  side.box(wallX+.193,2,z,.018,2.185,w-.158,highForest);
  for(const dz of [-1,1]){side.box(wallX+.237,1.87,z+dz*(w*.375),.052,1.20,.043,bronze);side.box(wallX+.227,2.05,z+dz*w*.43,.044,1.91,.039,champagne);}
  side.box(wallX+.251,2.48,z,.062,.032,w*.76,champagne);
  side.bevel(wallX+.24,1.19,z,.075,.15,w*.68,.016,walnut);
  for(let i=-4;i<=4;i++)side.box(wallX+.207,2,z+i*(w-.24)/10,.018,2.151,.024,forest);
  side.box(wallX+.23,2.08,z,.084,1.055,.255,walnut);
  side.box(wallX+.282,2.08,z,.078,.82,.15,champagne);
  for(const cap of [-1,1])side.box(wallX+.292,2.08+cap*.43,z,.098,.075,.211,bronze);
 }
 for(const y of [.15,.74,3.25,3.47])side.box(wallX+.154,y,westZ,.058,.032,westSpan,y===.74?bronze:brass);
 side.box(wallX,wallH-.016,westZ,wallT,.104,westSpan,walnut);
 west.add(side.make("Left wall"));
 base.bevel(0,-.191,0,gridW,.368,gridD,.072,0x301e36);
 base.box(0,-.408,0,gridW,.08,gridD,brass);
 base.box(0,-.523,0,gridW,.15,gridD,ink);
 for(const sign of [-1,1]){
  base.box(sign*(halfW-.035),.012,0,.07,.026,gridD-.14,brass);
  base.box(0,.012,sign*(halfD-.035),gridW,.026,.07,brass);
 }
 g.add(base.make("Plinth"));
 lighting(T,west,Array.from({length:5},(_,i)=>[-halfW+.38,2.02,(i-2)*2.735,1.9,2.5]));
 lighting(T,rear,[[-4.7,2.12,wallZ+.66,1.55,3],[4.7,2.12,wallZ+.66,1.55,3]]);
 // Same two-wall shell at every orientation. Hide walls only from their outside.
 function cutaway(yaw){
  west.visible=Math.sin(yaw)>-.24;
  rear.visible=Math.cos(yaw)>-.24;
 }
 const canvas=document.createElement("canvas");canvas.width=768;canvas.height=1152;
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const plane=new T.Mesh(new T.PlaneGeometry(gridW,gridD),globalThis.OfficeShaderArt.decorate(new T.MeshBasicMaterial({map}),"floorBaked"));
 plane.name="Build grid floor";plane.rotation.x=-Math.PI/2;plane.position.y=.004;g.add(plane);
 let theme="classic",activePalette=themes.classic.palette;
 function carpet(layout){
  const c=canvas.getContext("2d");
  c.setTransform(canvas.width/gridW,0,0,canvas.height/gridD,canvas.width/2,canvas.height/2);
  const fill=(x,z,w,d,t)=>{c.fillStyle=activePalette.tiles[t]??t;c.fillRect(x,z,w,d);};
  function pool(x,z,w,d,color){
   c.save();c.translate(x,z);c.scale(w,d);
   const gradient=c.createRadialGradient(0,0,0,0,0,1);gradient.addColorStop(0,color);gradient.addColorStop(1,"transparent");
   fill(-1,-1,2,2,gradient);c.restore();
  }
  fill(-halfW,-halfD,gridW,gridD,"#191d25");
  for(let i=0;i<floor.w;i++)for(let j=0;j<floor.h;j++){
   const x=i-halfW,z=(j-floor.h/2)*depth;
   fill(x+.007,z+.007,.986,depth-.014,(i+j)%2?"#343a42":"#30353e");
   c.save();c.strokeStyle="#c7ad8151";c.lineWidth=.019;c.strokeRect(x+.065,z+.065,.87,depth-.13);
   if((i+j)%4===0){c.strokeStyle="#c6a57534";c.lineWidth=.014;c.beginPath();c.moveTo(x+.13,z+.16);c.lineTo(x+.87,z+depth-.16);c.moveTo(x+.87,z+.16);c.lineTo(x+.13,z+depth-.16);c.stroke();}c.restore();
   c.save();c.beginPath();c.rect(x+.007,z+.007,.986,depth-.014);c.clip();
   for(let k=0;k<3;k++){
    const q=(Math.sin(i*81.3+j*17.1+k*12.7)+1)/2;
    c.strokeStyle=k===0?"#aeac9c32":"#bbbcba18";c.lineWidth=k===0?.016:.009;
    c.beginPath();c.moveTo(x-.08,z+q*depth);
    c.bezierCurveTo(x+.35,z+(q+.06)*depth,x+.4,z+(q-.18)*depth,x+1.1,z+(q+.26)*depth);c.stroke();
   }
   c.restore();
  }
  const runner=c.createLinearGradient(-1.44,0,1.44,0);
  for(const [k,col] of [[0,"#331e29"],[.11,"#602b3c"],[.5,"#68283b"],[.89,"#602b3c"],[1,"#331e29"]])runner.addColorStop(k,activePalette.runner[col]??col);
  fill(-1.44,-halfD,2.88,gridD,runner);
  // Woven geometric runner: layered diamond, fan and metal inlay, flush with the existing grid.
  for(let j=0;j<Math.ceil(gridD/.78);j++){const z=-halfD+.39+j*.78;
   c.save();c.translate(0,z);c.strokeStyle="#c9a67c54";c.lineWidth=.026;
   c.beginPath();c.moveTo(0,-.32);c.lineTo(.79,0);c.lineTo(0,.32);c.lineTo(-.79,0);c.closePath();c.stroke();
   c.strokeStyle="#ecd5ac38";c.beginPath();c.moveTo(0,-.19);c.lineTo(.43,0);c.lineTo(0,.19);c.lineTo(-.43,0);c.closePath();c.stroke();
   for(const side of [-1,1]){c.beginPath();c.moveTo(side*.9,-.35);c.lineTo(side*1.14,0);c.lineTo(side*.90,.35);c.stroke();}
   c.restore();
  }
  for(let j=0;j<110;j++)fill(-1.29,-halfD+j*gridD/110,2.58,.009,"#e7b99513");
  for(const s of [-1,1]){
   for(const x of [1.206,1.345,halfW-.17])fill(x*s,-halfD,x<1.3?.023:.039,gridD,x<2?"#cda36f":"#b58b61");
   for(let j=-2;j<=2;j++)pool((halfW-.15)*s,j*2.737,1.65,2.11,"#ffcc6c38");
   for(let j=0;j<22;j++){
    c.save();c.translate(s*1.08,-halfD+.35+j*.59);c.rotate(.785);fill(-.034,-.034,.068,.068,"#e0ad74");c.restore();
   }
  }
  c.save();c.translate(0,.84);
  for(const [r,t] of [[1.294,"#be9865"],[1.257,"#142c31"],[1.153,"#b48955"],[1.128,"#1b3c3b"]]){
   c.fillStyle=activePalette.tiles[t]??t;c.beginPath();c.arc(0,0,r,0,tau);c.fill();
  }
  for(let i=0;i<16;i++){
   c.fillStyle=i%2?"#c58643":"#ffda8c";c.beginPath();c.moveTo(0,i%2?.693:1.064);c.lineTo(-.132,.221);c.lineTo(.132,.221);c.fill();c.rotate(tau/16);
  }
  c.restore();
  for(const o of layout){
   const b=bounds(o),x=o.x+b.w/2-6,z=(o.y+b.h/2-4.5)*depth;
   pool(x,z,b.w*.91+.26,b.h*.93+.374,"#070615f0");
   pool(x,z+.139,b.w*.762,b.h*.874,"#060617d4");
   if(o.type==="slot")pool(x,z+.217,1,1.692,"#ff38564a");
  }
  map.needsUpdate=true;
 }
 function setTheme(id,layout){
  if(!Object.hasOwn(themes,id)||id===theme)return false;
  theme=id;activePalette=themes[id].palette;
  g.traverse(n=>n.userData.setPalette?.(activePalette.walls));
  carpet(layout);return true;
 }
 return {g,rear,west,door,floor:plane,carpet,cutaway,setTheme,openDoor(n){doors.forEach(({pivot,side})=>pivot.rotation.y=side*1.43*n);}};
}
