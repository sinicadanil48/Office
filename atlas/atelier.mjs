import "../office-shader-art.js?v=ultra8-v9-mobile-safe1";
// One coloured buffer per rigid assembly. Bake key and fill into vertex colours:
// no material switch per bulb, brass rail, card or bottle.
export const brass=0xe5a655,light=0xffdf94,bone=0xffeed2,coal=0x191323,ink=0x0d1723,
 wine=0x822449,rose=0xe4395f,jade=0x087666,aqua=0x69efce,wood=0x592338,red=0xc51b40;
export const tau=Math.PI*2;
export function batch(T,themeable=false){
 const pos=[],colors=[],indices=[],sourceColors=themeable?[]:null,shade=themeable?[]:null,color=new T.Color(),v=new T.Vector3(),n=new T.Vector3();
 function add(g,x,y,z,c,ry=0){
  if(ry)g.rotateY(ry);
  const p=g.attributes.position,normal=g.attributes.normal;
  color.setHex(c);
  // Preserve the primitive's exact indexed triangles. Expanding every
  // index into duplicate position/color data wastes GPU bandwidth and memory.
  // MeshBasicMaterial consumes these attributes only; per-face normals were
  // already baked into each source vertex's color before indexing.
  const base=pos.length/3;
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j);n.fromBufferAttribute(normal,j);
   pos.push(v.x+x,v.y+y,v.z+z);
   const a=Math.max(.32,.59+.50*n.y+.20*n.z-.27*n.x),k=(c===light||c===aqua||c===bone)?1.24:a;
   colors.push(color.r*k,color.g*k,color.b*(k*.78+.21));
   if(themeable){sourceColors.push(c);shade.push(k)}
  }
  if(g.index){for(let i=0;i<g.index.count;i++)indices.push(base+g.index.getX(i));}
  else for(let j=0;j<p.count;j++)indices.push(base+j);
  g.dispose();
 }
 const box=(x,y,z,w,h,d,c,angle=0,tilt=0)=>add(new T.BoxGeometry(w,h,d).rotateX(tilt),x,y,z,c,angle);
 const bevel=(x,y,z,w,h,d,r,c,angle=0)=>{
  r=Math.max(.001,Math.min(r,w*.22,d*.22));if(r<.012)return box(x,y,z,w,h,d,c,angle);const rise=Math.min(r,h*.23);
  const outline=(inset,Y)=>{const a=w/2-inset,b=d/2-inset,q=Math.max(.001,r-inset*.40);
   return [[-a+q,-b],[-a,-b+q],[-a,b-q],[-a+q,b],[a-q,b],[a,b-q],[a,-b+q],[a-q,-b]].map(([u,v])=>[u,Y,v]);};
  const rings=[outline(0,-h/2),outline(0,h/2-rise*.58),outline(rise*.48,h/2)],verts=[];
  const tri=(a,b,c)=>verts.push(...a,...b,...c);
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){const k=(i+1)%8;tri(rings[j][i],rings[j][k],rings[j+1][k]);tri(rings[j][i],rings[j+1][k],rings[j+1][i]);}
  for(let i=0;i<8;i++){const k=(i+1)%8;tri([0,-h/2,0],rings[0][k],rings[0][i]);tri([0,h/2,0],rings[2][i],rings[2][k]);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();add(g,x,y,z,c,angle);
 };
 const drum=(x,y,z,r,h,c,top=r,sides=12)=>add(new T.CylinderGeometry(top,r,h,sides),x,y,z,c);
 const oval=(x,y,z,w,h,d,c)=>add(new T.SphereGeometry(1,9,6).scale(w,h,d),x,y,z,c);
 const face=(x,y,z,w,h,c)=>add(new T.PlaneGeometry(w,h),x,y,z,c);
 function beam(a,b,w,c,d=w){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
  const g=new T.BoxGeometry(w,dir.length(),d);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  add(g,...u.lerp(v,.5).toArray(),c);
 }
 function arc(x,y,z,r,width,c,start=0,angle=tau,vertical=false,count=32){
  const shape=new T.RingGeometry(r-width,r,count,1,start,angle);
  if(!vertical)shape.rotateX(-Math.PI/2);
  add(shape,x,y,z,c);
 }
 function make(name){
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeBoundingSphere();
  const mesh=new T.Mesh(g,globalThis.OfficeShaderArt.decorate(new T.MeshBasicMaterial({vertexColors:true}),"baked"));
  mesh.name=name;
  if(themeable)mesh.userData.setPalette=palette=>{
   const attr=g.attributes.color;const cache=new Map();
   for(let i=0;i<sourceColors.length;i++){
    const source=sourceColors[i],target=palette[source]??source;
    let c=cache.get(target);if(!c){c=new T.Color(target);cache.set(target,c)}const k=shade[i];attr.setXYZ(i,c.r*k,c.g*k,c.b*(k*.78+.21));
   }attr.needsUpdate=true;
  };
  return mesh;
 }
 return {box,bevel,beam,drum,oval,face,arc,make,add};
}
export function plaque(T,parent,text,x,y,z,w,h){
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=112;
 const ctx=canvas.getContext("2d");
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 87px Georgia,serif";
 ctx.shadowColor="#ffab48";ctx.shadowBlur=14;ctx.fillStyle="#fff1b2";ctx.fillText(text,256,60,493);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 m.position.set(x,y,z);parent.add(m);
}
export function free(group){
 group.traverse(o=>{if(o.isMesh||o.isLine){if(o.isInstancedMesh)o.dispose();o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
 group.clear();
}
const stoolTop=.430,sofaTop=.412;
// One set of geometry anchors for the rendered cushions and occupant rig.
export function fixtureSeats(type){
 if(type==="slot")return [{x:0,z:.687,y:stoolTop,heading:Math.PI,side:0}];
 if(type==="seat")return [-1,1].map(side=>({x:side*.396,z:.058,y:sofaTop,heading:0,side}));
 if(type==="poker")return [-1,0,1].map(side=>({x:side*1.25,z:.70,y:stoolTop,heading:Math.PI,side}));
 if(type==="roulette"||type==="blackjack")return [-1,1].map(side=>({x:side*.912,z:.654,y:stoolTop,heading:Math.PI,side}));
 return [];
}
function chair(p,x,z){
 p.drum(x,.055,z,.189,.10,ink,.19,18);
 p.drum(x,.187,z,.054,.252,brass,.057,8);
 p.drum(x,.312,z,.19,.065,brass,.201);
 p.drum(x,stoolTop-.048,z,.217,.096,wine,.19);
 p.bevel(x,.541,z+.164,.35,.299,.094,.037,0x743c4d);
 p.bevel(x,.561,z+.112,.285,.236,.043,.013,0xb17b65);
 p.box(x,.681,z+.18,.32,.039,.102,brass);
}
function slotMechanics(T){
 const lever=new T.Group(),pieces=batch(T),handle=new T.Object3D();
 pieces.beam([0,0,0],[.12,.39,.032],.061,brass);
 pieces.oval(.12,.402,.032,.091,.092,.091,rose);
 lever.userData.animatedLocal=true;lever.position.set(.447,.869,.248);lever.add(pieces.make("Slot lever"),handle);
 handle.position.set(.12,.402,.032);handle.name="Lever grip";
 const root=new T.Group();root.add(lever);
 let panel=null,paint=()=>{};
 if(typeof document!=="undefined"){
  const canvas=document.createElement("canvas");canvas.width=192;canvas.height=72;
  const c=canvas.getContext("2d"),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  panel=new T.Mesh(new T.PlaneGeometry(.68,.259),new T.MeshBasicMaterial({map}));
  panel.name="Numeric reels";panel.position.set(0,1.492,-.018);root.add(panel);
  let hash="";
  paint=(digits,shift=0)=>{
   const key=digits.join()+":"+shift;if(key===hash)return;hash=key;
   c.fillStyle="#151426";c.fillRect(0,0,192,72);
   c.font="bold 49px monospace";c.textAlign="center";c.textBaseline="middle";
   for(let i=0;i<3;i++){
    c.fillStyle="#fff0b0";c.fillRect(i*64+3,4,58,64);
    c.fillStyle="#40263b";c.fillText(String(digits[i]),i*64+32,36+shift);
   }
   map.needsUpdate=true;
  };
  paint([1,1,1]);
 }
 const frame=(u,final)=>{
  lever.rotation.x=u<.20?Math.sin(u/.20*Math.PI/2)*1.02:u<.55?(1-(u-.20)/.35)*1.02:0;
  const v=Math.floor(u*17),digits=[0,1,2].map(i=>u>.79+i*.068?final[i]:1+(v+i*3)%6);
  paint(digits,u>.93?0:(v%3-1)*3);
  root.userData.spinning=u<1;root.userData.digits=digits;
 };
 return {root,handle,frame};
}
function dealingProps(T){
 const root=new T.Group(),cards=[];
 for(let i=0;i<4;i++){
  const inkTone=i%2?rose:coal,p=batch(T),face=batch(T),back=batch(T);
  p.box(0,0,0,.199,.018,.27,bone);p.box(0,-.013,0,.19,.021,.261,ink);
  for(const z of [-.094,.088])for(const x of [-.049,.049])face.box(x,.013,z,.023,.009,.031,inkTone,.785);
  face.box(0,.014,0,.057,.009,.075,inkTone,.785);
  back.box(0,.013,0,.164,.009,.227,0x214a60);
  back.box(0,.019,0,.087,.008,.087,0xa7c6ba,.785);
  const card=p.make("Dealer card"),front=face.make("Face"),reverse=back.make("Back print");
  card.userData.animatedLocal=true;card.add(front,reverse);card.visible=false;root.add(card);cards.push({card,front,reverse});
 }
 const hand=new T.Object3D();hand.position.set(.66,1.08,-.575);root.add(hand);
 const smooth=n=>(n=Math.max(0,Math.min(1,n)),n*n*(3-2*n));
 function frame(t,round){
  if(!round){for(const {card} of cards)card.visible=false;return null;}
  const seat=round.seatSide*.74;
  for(let i=0;i<cards.length;i++){
   const {card,front,reverse}=cards[i],start=.74+i*.61,u=smooth((t-start)/.45);
   const player=i%2===0,offset=i>1?.113:-.119;
   card.visible=t>=start&&t<round.timing.end;
   card.position.set(.72+(seat*(player?1:.40)+offset-.72)*u,.955+.105*Math.sin(Math.PI*u),-.565+((player?.36:-.43)+.565)*u);
   card.rotation.y=(player?-.15:.12)*u+(i>1?.085:-.085);
   front.visible=player?t>=round.timing.reveal-.44+i*.10:t>=round.timing.reveal;
   reverse.visible=!front.visible;
  }
  const i=Math.floor((t-.74)/.61),q=cards[i];
  return q&&t<.74+i*.61+.37?hand:null;
 }
 return {root,frame};
}
function pokerProps(T){
 const root=new T.Group(),cards=[],piles=[],raises=[];
 function card(i){const p=batch(T),face=batch(T),back=batch(T);
  p.box(0,0,0,.171,.018,.235,bone);
  for(const z of [-.079,.077])face.box((i%3-1)*.025,.014,z,.028,.007,.035,i%2?rose:coal,.785);
  face.box(0,.015,0,.055,.006,.071,i%2?rose:coal,.785);
  back.box(0,.014,0,.147,.009,.211,0x214a60);back.box(0,.020,0,.069,.004,.069,brass,.785);
  const object=p.make("Poker card"),front=face.make("Poker face"),reverse=back.make("Poker back");object.userData.animatedLocal=true;object.add(front,reverse);object.visible=false;root.add(object);cards.push({object,front,reverse});}
 for(let i=0;i<11;i++)card(i);
 for(let i=0;i<3;i++){const p=batch(T);for(let z=0;z<3;z++)for(let y=0;y<4;y++)p.drum((z-1)*.115,y*.019,.015,.048,.018,y===2?bone:i===0?rose:i===1?brass:aqua,.048,10);
  const m=p.make("Poker chips"),extra=m.clone();extra.geometry=m.geometry.clone();extra.material=m.material.clone();m.userData.animatedLocal=extra.userData.animatedLocal=true;m.visible=extra.visible=false;root.add(m,extra);piles.push(m);raises.push(extra);}
 const hand=new T.Object3D();hand.position.set(.4,1.04,-.53);root.add(hand);
 const smooth=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
 function frame(v){
  const active=v?.active??[],dealing=v?.phase==="deal";
  const stage=v?.phase,publicVisible=["reveal","showdown","result"].includes(stage),reveal=["showdown","result"].includes(stage);
  for(let i=0;i<cards.length;i++){
   const {object,front,reverse}=cards[i],player=i<6,slot=Math.floor(i/2)-1,idx=i%2,community=i-6;
   const seated=active.some(o=>o.slot===slot),folded=slot===v?.fold&&["fold","reveal","showdown","result"].includes(stage);
   const start=(slot+1)*.38+idx*1.15;
   object.visible=player?seated&&(!dealing||v.elapsed>=start):publicVisible&&v.elapsed>=0&&community<(v.communityCount??5);
   if(!object.visible)continue;
   let u=player&&dealing?smooth((v.elapsed-start)/.42):!player&&stage==="reveal"?smooth((v.elapsed-community*.28)/.5):1;
   let x=player?slot*1.25+(idx-.5)*.198:(community-2)*.215,z=player?.28:-.24;
   if(player&&folded){const f=stage==="fold"?smooth(v.elapsed/.72):1;x*=1-f*.65;z-=.25*f;}
   object.position.set(.4+(x-.4)*u,.961+.12*Math.sin(Math.PI*u),-.53+(z+.53)*u);
   object.rotation.y=(player?slot*.05:0)+(idx-.5)*.05;
   if(!player&&stage==="reveal"&&v.elapsed<community*.28)object.visible=false;
   front.visible=!player||reveal&&!folded;reverse.visible=!front.visible;
  }
  for(let i=0;i<3;i++){const slot=i-1,p=piles[i],raised=slot===v?.raise,folded=slot===v?.fold;
   p.visible=!v?.practice&&active.some(o=>o.slot===slot)&&!dealing&&stage!=="waiting";
   const u=stage==="chips"?smooth(v.elapsed/.75):1;
   p.position.set(slot*1.04*(raised&&stage==="raise"?.74:1),.967, .18-.13*u);
   const extra=raises[i],raising=raised&&["raise","fold","reveal","showdown","result"].includes(stage),f=stage==="raise"?smooth(v.elapsed/.8):1;
   extra.visible=!v?.practice&&raising;extra.position.set(slot*1.04+.27,.967,.28-.26*f);
   if(folded&&stage==="result")p.visible=extra.visible=false;
  }
  return dealing||stage==="reveal"?hand:null;
 }
 return {root,frame};
}
export function furniture(T,o){
 const p=batch(T),{box:B,bevel:V,drum:D,beam:L,face:F,arc:A}=p;
 let wheel,machine,table;
 function chips(x,y,z,shade){
  for(let i=0;i<4;i++)D(x,y+i*.026,z,.063,.025,i===2?bone:shade,.063,8);
 }
 if(o.type==="slot"){
  const glow=o.id%2?0xff6781:aqua;
  V(0,.1,-.18,.86,.174,1.01,.066,ink);
  V(0,.44,-.256,.738,.62,.804,.048,0x31494a);
  V(0,.86,-.236,.83,.218,.911,.042,coal);
  V(0,1.336,-.38,.859,.895,.604,.060,ink);
  V(0,1.40,-.079,.77,.792,.054,.018,0x43635d);
  V(0,1.905,-.38,.709,.255,.53,.051,brass);
  V(0,1.964,-.38,.526,.319,.491,.042,0x394550);
  B(0,2.129,-.38,.393,.065,.401,light);
  for(const s of [-1,1]){
   B(s*.395,1.394,-.053,.06,.871,.073,glow);
   B(s*.369,.447,.164,.036,.558,.048,brass);
   B(s*.399,1.802,-.361,.048,.062,.637,brass);
  }
  F(0,1.344,-.066,.72,.735,wine);
  B(0,1.175,-.048,.706,.31,.063,brass);
  for(const x of [-.222,0,.222]){
   B(x,1.185,-.008,.186,.265,.044,bone);
   B(x,1.253,.021,.12,.038,.016,red);
   L([x+.042,1.25,.021],[x-.028,1.11,.021],.036,red);
   B(x,1.637,-.035,.083,.086,.03,light);
  }
  for(const s of [-1,1])L([s*.135,1.383,-.025],[0,1.544,-.025],.052,glow);
  B(0,.814,.262,.855,.076,.343,brass);
  B(0,.867,.263,.768,.039,.284,ink);
  for(const x of [-.274,-.155,-.036])D(x,.912,.266,.048,.055,aqua);
  D(.222,.923,.267,.107,.065,rose);
  F(0,.416,.168,.427,.098,ink);F(0,.467,.173,.46,.028,light);
  for(let i=0;i<5;i++)B(0,.24+i*.044,.158,.44,.013,.028,0x637b72);
  V(0,.713,.187,.53,.092,.057,.015,0x293d44);B(0,.714,.22,.46,.028,.018,glow);
  chair(p,0,.687);machine=slotMechanics(T);
 }else if(o.type==="bar"){
  B(0,.136,-.193,3.492,.261,.797,coal);
  B(0,1.082,-.882,3.87,2.162,.192,coal);
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.907;
   B(x,1.38,-.765,.845,1.476,.071,0x126560);
   for(const s of [-1,1])L([x,1.56,-.708],[x+s*.367,2.113,-.708],.039,brass);
  }
  for(const y of [.739,1.244]){
   B(0,y,-.703,3.79,.092,.283,brass);
   B(0,y-.021,-.55,3.733,.031,.038,light);
   for(let i=0;i<14;i++){
    const x=(i-6.5)*.252,h=.175+(i%4)*.046;
    D(x,y+.049+h/2,-.663,.077,h,[rose,light,aqua,0x74a8ec][i%4],.071,7);
    D(x,y+.081+h,-.663,.034,.112,brass,.034,6);
   }
  }
  for(const x of [-1.891,1.891])B(x,1.119,-.714,.113,2.272,.28,brass);
  B(0,2.212,-.768,3.977,.172,.436,wood);
  B(0,2.302,-.751,3.906,.037,.415,light);
  V(0,.477,.567,3.84,.944,.613,.075,0x34534e);
  B(0,.912,.561,3.912,.106,.773,brass);
  V(0,1.001,.567,3.953,.089,.781,.020,0x1d3d45);
  V(0,.97,.567,3.91,.039,.77,.009,0xc0a37a);
  for(let j=-8;j<=8;j++)B(j*.219,.525,.886,.064,.692,.034,j%4?0x997851:light);
  for(const x of [-1.34,0,1.34]){V(x,.51,.905,1.06,.57,.047,.012,0x23413e);for(let n=-2;n<=2;n++)B(x+n*.17,.51,.941,.035,.43,.018,brass);}
  B(0,.123,.918,3.835,.051,.055,brass);
  for(const x of [-1.483,-1.19,1.283,1.567]){
   D(x,1.157,.53,.043,.215,light,.022,7);
   D(x,1.297,.53,.021,.123,x<0?rose:aqua,.113);
  }
 }else if(o.type==="desk"){
  // Concierge podium with a brass fan, a green ledger and a service bell.
  B(0,.09,0,1.88,.16,.83,brass);
  V(0,.573,0,1.79,.91,.735,.070,0x364b48);
  B(0,.561,.378,1.516,.787,.024,jade);
  for(const side of [-1,1])for(let i=0;i<3;i++)
   B(side*(.672+i*.084),.55,.389,.036,.85,.041,brass);
  for(let j=-3;j<=3;j++)L([0,.204,.414],[j*.176,.865-Math.abs(j)*.081,.414],.024,light);
  B(0,1.032,0,1.956,.085,.936,brass);
  V(0,1.12,0,1.93,.111,.917,.028,0x263e43);
  B(-.351,1.206,-.056,.59,.061,.48,jade,.15);
  B(-.358,1.245,-.06,.525,.02,.414,bone,.15);
  D(.49,1.219,.022,.155,.067,brass);
  p.oval(.49,1.267,.022,.129,.113,.129,light);
  D(.49,1.393,.022,.045,.051,brass);
 }else if(o.type==="seat"){
  B(0,.155,0,1.815,.19,.736,wood);B(0,.248,0,1.862,.044,.764,brass);
  B(0,.644,-.318,1.83,.818,.22,wine,0,-.13);
  for(const s of [-1,1]){
   V(s*.396,sofaTop-.082,.058,.766,.164,.675,.037,0x9d5960);
   V(s*.859,.51,0,.212,.571,.813,.047,wine);B(s*.859,.771,0,.228,.049,.833,brass);
   B(s*.551,.594,-.094,.303,.32,.211,s>0?light:jade,s*.32);
  }
  for(let j=-3;j<=3;j++)B(j*.235,.995,-.252,.034,.104,.027,brass);
 }else if(o.type==="poker"){
  // Emerald oval, mahogany base, brass bumper, three individual seats,
  // central card strip and dealer's tray in the same Art Deco palette.
  for(const y of [-1,1]){D(y*1.18,.08,-.14,.32,.15,brass,.27);D(y*1.18,.43,-.14,.205,.59,wood,.25);}
  for(const [y,h,r,d,c] of [[.704,.23,1.91,.775,wood],[.843,.067,1.94,.793,brass],[.895,.064,1.824,.732,0x106d5c]]){
   const outline=new T.Shape();outline.absellipse(0,0,r-.012,d-.012,0,tau,false);
   p.add(new T.ExtrudeGeometry(outline,{depth:h-.024,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,curveSegments:26}).rotateX(-Math.PI/2),0,y-h/2+.012,-.25,c);
  }
  for(const side of [-1,0,1]){chair(p,side*1.25,.70);A(side*1.25,.933,.16,.173,.027,light,0,tau,false,18);chips(side*1.25+.245,.956,.1,side===0?brass:side<0?rose:aqua);}
  B(0,.933,-.267,1.265,.016,.32,0x124b44);
  for(let i=-2;i<=2;i++){B(i*.215,.945,-.267,.183,.015,.27,0x226a58);B(i*.215,.951,-.408,.18,.009,.016,light);}
  B(.41,.968,-.58,.26,.055,.302,ink);B(.41,1.005,-.58,.185,.021,.245,bone);B(.41,1.017,-.58,.16,.009,.215,0x214a60);
  B(-.53,.968,-.58,.76,.045,.155,ink);for(let i=-2;i<=2;i++)chips(-.53+i*.126,1.006,-.58,i%2?aqua:rose);
  table=pokerProps(T);
 }else{
  const roulette=o.type==="roulette";
  for(const s of [-1,1]){
   D(s*.868,.087,-.15,.304,.145,brass,.27);
   D(s*.868,.431,-.15,.18,.601,wood,.223);
   chair(p,s*.912,.654);
  }
  chair(p,0,.72);
  if(roulette){
   for(const [y,w,h,d,c] of [[.702,2.91,.216,1.31,wood],[.828,2.94,.049,1.32,brass],[.876,2.814,.051,1.229,jade]])
    V(0,y,-.195,w,h,d,.025,c);
   D(-.739,.95,-.187,.609,.161,wood,.635,28);
   D(-.739,1.054,-.187,.621,.052,brass,.606,32);
   for(let i=0;i<12;i++){const a=i*tau/12;p.beam([-.739+.602*Math.cos(a),1.061,-.187+.602*Math.sin(a)],[-.739+.648*Math.cos(a),1.027,-.187+.648*Math.sin(a)],.023,0xd8bc85);}
   const r=batch(T);
   r.drum(0,0,0,.547,.024,ink,.536,32);
   for(let i=0;i<37;i++)r.arc(0,.021,0,.526,.236,i===0?aqua:i%2?rose:coal,i*tau/37,tau/37-.013,false,2);
   r.drum(0,.081,0,.292,.128,brass,.124,12);r.drum(0,.201,0,.049,.172,light);
   r.box(0,.284,0,.347,.038,.049,light);
   wheel=r.make("Rotor");wheel.userData.animatedLocal=true;wheel.position.set(-.739,1.085,-.187);
   const pointer=new T.Object3D(),bake=batch(T);
   pointer.position.set(0,.31,0);bake.oval(0,0,0,.069,.069,.069,bone);
   const ball=bake.make("Roulette ball");
   ball.userData.animatedLocal=true;ball.position.set(.45,.057,0);wheel.add(pointer,ball);
   table={frame(t,round){
    if(!round)return null;
    const raw=Math.max(0,Math.min(1,(t-round.timing.run)/(round.timing.reveal-round.timing.run)));
    const u=1-(1-raw)**3,result=round.outcome==="win"?1.22:2.99;
    wheel.rotation.y=u*(Math.PI*5+result);
    const turn=(1-(1-raw)**2)*(-Math.PI*7)+(1-raw)*.2,rad=.46-.12*raw;
    ball.position.set(Math.cos(turn)*rad,.077+.033*Math.sin(raw*Math.PI),Math.sin(turn)*rad);
    return t>round.timing.run-.30&&t<round.timing.run+.54?pointer:null;
   }};
   for(let i=0;i<6;i++)for(let j=0;j<3;j++)
    B(.092+i*.203,.912,-.598+j*.224,.174,.016,.192,(i+j)%2?red:coal);
   B(.6,.923,.098,1.206,.017,.043,bone);
   chips(.912,.943,.243,rose);chips(1.17,.943,.238,brass);
  }else{
   // Curved felt and horseshoe rail around a straight dealer edge.
   for(const [y,h,r,c] of [[.691,.205,1.444,wood],[.825,.067,1.454,brass],[.879,.072,1.354,0x135983]]){
    const outline=new T.Shape();
    outline.moveTo(-r,.862);outline.lineTo(-r,.073);
    outline.absellipse(0,.073,r,.58,Math.PI,0,false);
    outline.lineTo(r,.862);outline.closePath();
    p.add(new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false,curveSegments:10}).rotateX(-Math.PI/2),0,y-h/2,0,c);
   }
   for(let i=-2;i<=2;i++){
    const x=i*.461,z=.161-i*i*.071;
    A(x,.923,z,.161,.034,light,0,tau,false,14);

   }
   B(0,.943,-.688,.949,.056,.172,ink);
   for(let j=-2;j<=2;j++)chips(j*.161,.987,-.691,j%2?rose:aqua);
   B(.99,1,-.632,.328,.179,.197,coal);table=dealingProps(T);
  }
 }
 const mesh=p.make(o.type);
 mesh.userData.pick=o.id;
 if(wheel){mesh.add(wheel);mesh.userData.wheel=wheel;}
 if(machine){mesh.add(machine.root);mesh.userData.machine=machine;}
 if(table){if(table.root)mesh.add(table.root);mesh.userData.choreography=table;}
 return mesh;
}
