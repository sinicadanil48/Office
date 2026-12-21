import {bounds,floor,walkingRoute} from "./rules.mjs";
const px=(x)=>x-floor.w/2,pz=(y)=>y-floor.h/2;
export function casinoRoom(T,canvas,onPick){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-9,9,6,-6,.1,80);
 camera.position.set(12,13,16);camera.lookAt(0,.35,0);
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
 renderer.setClearColor(0x140e1c,0);renderer.outputColorSpace=T.SRGBColorSpace;
 const color={gold:0xc79552,trim:0x73502d,wood:0x352030,stone:0x494052,plum:0x742443,
  felt:0x1d624d,scarlet:0xdf4763,jade:0x55dbbb,milk:0xf9dfac,ink:0x211a2d,paper:0xffe7c2};
 const materials=new Map(),geos=new Map(),actors=new T.Group(),items=new T.Group(),decor=new T.Group();scene.add(decor,items,actors);
 const P=(id,c)=>{const k=id+":"+c;if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color:c,roughness:.72,metalness:id==="gold"?.58:0,...(id==="lamp"?{emissive:c,emissiveIntensity:.42}:{})}));return materials.get(k);};
 const geo=(type,segments=16)=>{
  const k=type+segments;if(!geos.has(k))geos.set(k,type==="cyl"?new T.CylinderGeometry(.5,.5,1,segments):type==="sphere"?new T.SphereGeometry(.5,12,8):new T.BoxGeometry(1,1,1));return geos.get(k);
 };
 function mesh(group,id,x,y,z,w,h,d,c,shape="box",rot=0){
  const m=new T.Mesh(geo(shape),P(id,c));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=rot;group.add(m);return m;
 }
 const B=(g,x,y,z,w,h,d,c)=>mesh(g,c===color.gold?"gold":"raw",x,y,z,w,h,d,c);
 const C=(g,x,y,z,r,h,c)=>mesh(g,c===color.gold?"gold":"raw",x,y,z,r,h,r,c,"cyl");
 const L=(g,x,y,z,w,h,d,c)=>mesh(g,"lamp",x,y,z,w,h,d,c);
 const hemi=new T.HemisphereLight(0xffeed9,0x423250,2),sun=new T.DirectionalLight(0xffdfae,2.4);
 sun.position.set(3,10,7);scene.add(hemi,sun);
 B(decor,0,-.17,0,12.25,.33,9.25,color.ink);
 B(decor,0,.005,0,12,.025,9,color.stone);
 B(decor,0,.033,1.3,1.84,.022,6.34,color.plum);
 for(const x of [-.79,.79])B(decor,x,.051,1.3,.04,.016,6.25,color.gold);
 for(let y=-4;y<4.4;y+=.65){
  for(const x of [-4.25,4.25])for(const offset of [-.68,.68]){
   const line=B(decor,x+offset,.025,y,1.11,.009,.025,color.trim);line.rotation.y=Math.sign(offset)*.68;
  }
 }
 for(const [x,z,w,d] of [[0,-4.55,12.23,.20],[-6.06,0,.20,9.18]]){
  B(decor,x,1.01,z,w,1.98,d,color.wood);B(decor,x,.17,z,w,.16,d+.05,color.gold);B(decor,x,1.82,z,w,.06,d+.05,color.gold);
 }
 for(let x=-5.6;x<=5.7;x+=1.15){
  for(const dx of [-.27,.27]){B(decor,x+dx,1.01,-4.414,.027,1.35,.04,color.gold);
   B(decor,x+dx/2,1.59,-4.408,.024,.29,.05,color.gold);}
  if(Math.round(x*10)%2===0)L(decor,x,1.35,-4.36,.16,.28,.08,color.milk);
 }
 for(let z=-3.6;z<4;z+=1.2){
  B(decor,-5.93,1.04,z,.04,1.42,.045,color.gold);
  L(decor,-5.89,1.35,z+.31,.09,.16,.24,color.milk);
 }
 const doorway=new T.Group();doorway.position.set(0,0,4.34);decor.add(doorway);
 for(const x of [-.96,.96]){B(doorway,x,.53,0,.13,1.05,.16,color.wood);L(doorway,x,1.04,0,.09,.14,.12,color.milk);}
 B(doorway,0,.11,.08,1.65,.18,.38,color.gold);
 let layoutKey="",teamKey=0,display=new Map(),spin=null;
 function model(o){
  const g=new T.Group();g.userData.pick=o.id;
  if(o.type==="slot"){
   B(g,0,.09,0,.86,.18,1.4,color.ink);B(g,0,.69,-.19,.76,1.24,.79,color.wood);
   B(g,0,.83,.26,.80,.15,.43,color.gold);B(g,0,1.40,-.18,.88,.25,.68,color.ink);
   L(g,0,1.42,.17,.68,.092,.03,color.milk);B(g,0,1.11,.23,.69,.37,.025,color.plum);
   for(const x of [-.22,0,.22])L(g,x,1.12,.25,.16,.215,.025,color.jade);
   L(g,.30,.93,.49,.11,.032,.10,color.scarlet);
   C(g,0,.23,.63,.40,.42,color.ink);C(g,0,.46,.63,.44,.11,color.plum);
  }else if(o.type==="roulette"||o.type==="blackjack"){
   const roulette=o.type==="roulette",surface=roulette?color.felt:0x267052;
   for(const x of [-.86,.86]){B(g,x,.24,0,.27,.48,.72,color.wood);B(g,x,.05,0,.43,.09,.85,color.gold);}
   B(g,0,.52,0,2.55,.17,1.22,color.wood);B(g,0,.63,0,2.46,.06,1.15,color.gold);
   B(g,0,.67,0,2.33,.034,1.05,surface);
   if(roulette){
    C(g,-.71,.695,0,.97,.05,color.wood);C(g,-.71,.726,0,.81,.04,color.gold);
    const wheel=new T.Group();wheel.position.set(-.71,.75,0);g.add(wheel);g.userData.wheel=wheel;
    C(wheel,0,0,0,.73,.027,color.ink);
    for(let i=0;i<16;i++){
     const a=i/16*Math.PI*2,t=B(wheel,Math.sin(a)*.272,.013,Math.cos(a)*.272,.095,.017,.19,i===0?color.felt:i%2?color.scarlet:color.ink);t.rotation.y=a;
    }
    C(wheel,0,.06,0,.14,.11,color.gold);
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)B(g,.04+i*.16,.69,-.32+j*.18,.133,.008,.147,(i+j)%2?color.plum:color.ink);
   }else{
    for(const x of [-.68,0,.68]){B(g,x,.696,.24,.31,.012,.16,color.gold);B(g,x,.706,.24,.25,.009,.12,surface);}
    for(const x of [-.15,.06]){const card=B(g,x,.701,-.18,.15,.015,.22,color.paper);card.rotation.y=x;}
    B(g,.84,.73,-.22,.29,.07,.17,color.ink);
   }
   for(const x of [-.66,.08,.81]){
    C(g,x,.19,.80,.39,.39,color.ink);C(g,x,.405,.80,.45,.10,color.plum);
   }
  }else if(o.type==="bar"){
   B(g,0,.44,.25,3.8,.85,.77,color.wood);B(g,0,.90,.25,3.87,.14,.93,color.stone);
   B(g,0,.19,.66,3.62,.06,.04,color.gold);B(g,0,.59,.65,3.62,.047,.03,color.gold);
   for(let i=-6;i<=6;i++)B(g,i*.26,.48,.661,.026,.29,.02,color.gold);
   B(g,0,.75,-.56,3.72,1.46,.22,color.wood);
   for(const y of [.69,1.15]){B(g,0,y,-.44,3.58,.075,.29,color.gold);
    for(let i=0;i<9;i++){
     const x=-1.52+i*.36,h=.14+(i%3)*.06,v=[color.jade,color.milk,color.scarlet][i%3];
     C(g,x,y+.05+h*.5,-.35,.12,h,v);C(g,x,y+.06+h,-.35,.06,.05,color.gold);
    }}
   L(g,0,1.55,-.56,3.53,.042,.28,color.milk);
  }else{
   B(g,0,.20,0,1.88,.37,.83,color.wood);B(g,0,.42,.04,1.67,.17,.67,color.plum);
   B(g,0,.62,-.34,1.86,.47,.21,color.plum);
   for(const x of [-.84,.84])B(g,x,.62,0,.20,.25,.78,color.plum);
   for(const x of [-.69,.69])B(g,x,.061,.36,.15,.099,.12,color.gold);
  }
  const b=bounds(o);g.position.set(px(o.x+b.w/2),.039,pz(o.y+b.h/2));g.rotation.y=o.turn*Math.PI/2;
  return g;
 }
 function person(type){
  const g=new T.Group(),cloth=type==="guest"?0x546381:type==="bar"?0x4a2035:0x315960;
  C(g,0,.67,0,.34,.43,cloth);C(g,0,.99,0,.245,.21,0xc58a72);
  C(g,0,1.085,0,.25,.067,0x342531);
  B(g,0,.84,.117,.13,.16,.027,color.paper);
  if(type!=="guest")B(g,0,.88,.138,.10,.045,.02,color.gold);
  const a=B(g,-.09,.23,0,.128,.43,.14,color.ink),b=B(g,.09,.23,0,.128,.43,.14,color.ink);
  for(const x of [-.208,.208])B(g,x,.715,0,.095,.28,.104,cloth);
  if(type==="waiter"){const tray=C(g,.26,.83,.04,.33,.041,color.gold);C(g,.29,.90,.04,.07,.119,color.jade);tray.position.z=.06;}
  actors.add(g);return {g,a,b,type};
 }
 let crew=[];
 function update(layout,team){
  const k=JSON.stringify(layout);
  if(k===layoutKey&&team===teamKey)return;
  if(k!==layoutKey){items.clear();display=new Map();for(const o of layout){const g=model(o);items.add(g);display.set(o.id,g);}layoutKey=k;}
  const bar=layout.find(o=>o.type==="bar");
  actors.clear();crew=[person("guest"),person("guest")];
  if(bar){crew.push(person("bar"));for(let i=0;i<team;i++)crew.push(person("waiter"));}
  const destinations=layout.filter(o=>["slot","roulette","blackjack","seat"].includes(o.type));
  crew.forEach((staff,i)=>{const target=staff.type==="waiter"&&i===3?bar:destinations[i%destinations.length]||bar;
   staff.route=walkingRoute(layout,target).map(([x,y])=>[px(x+.5),pz(y+.5)]);});
  const b=bar&&bounds(bar);
  for(const n of crew)if(n.type==="bar"){
   const angle=bar.turn*Math.PI/2;n.g.position.set(px(bar.x+b.w/2)+Math.sin(angle)*-.11,.04,pz(bar.y+b.h/2)+Math.cos(angle)*-.11);n.g.rotation.y=angle+.35;
  }
  teamKey=team;dirty=true;queue();
 }
 let frame=0,last=0,dirty=true,dead=false;
 const reduce=matchMedia("(prefers-reduced-motion: reduce)");
 function fit(){
  const {clientWidth:w,clientHeight:h}=canvas;if(!w||!h)return;
  const unit=Math.max(15/w,10.6/h);camera.left=-w*unit/2;camera.right=w*unit/2;camera.top=h*unit/2;camera.bottom=-h*unit/2;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));renderer.setSize(w,h,false);dirty=true;queue();
 }

 function tick(t){
  frame=0;if(dead||document.hidden)return;
  const time=t/1000;
  if((dirty||!reduce.matches)&&(t-last>=32||!last)){
   last=t;
   crew.forEach(({g,a,b,type,route:r},i)=>{
    if(type==="bar"){g.rotation.y+=reduce.matches?0:Math.sin(time*1.1)*.008;return;}
    if(r.length<2){g.position.set(r[0][0],.039,r[0][1]);return;}
    const stride=reduce.matches?i*.6:(time*(type==="waiter"?.44:.31)+i*.86),p=stride%((r.length-1)*2),
     k=p>r.length-1?(r.length-1)*2-p:p,n=Math.min(r.length-2,Math.floor(k)),u=k-n,sign=p>r.length-1?-1:1;
    const [x,z]=r[n],[tx,tz]=r[n+1];g.position.set(x+(tx-x)*u,.039+Math.abs(Math.sin(stride*8))*.022,z+(tz-z)*u);g.rotation.y=Math.atan2(sign*(tx-x),sign*(tz-z));
    a.rotation.x=reduce.matches?0:Math.sin(stride*8)*.46;b.rotation.x=-a.rotation.x;
   });
   if(spin){
    const u=Math.min(1,(t-spin.at)/850);spin.wheel.rotation.y=spin.initial+(1-(1-u)**3)*Math.PI*5;
    if(u===1)spin=null;
   }
   renderer.render(scene,camera);dirty=false;
  }
  if(dirty||!reduce.matches||spin)queue();
 }
 function queue(){if(!frame&&!dead)frame=requestAnimationFrame(tick);}
 function pick(e){
  const box=canvas.getBoundingClientRect(),ray=new T.Raycaster();
  ray.setFromCamera({x:(e.clientX-box.left)/box.width*2-1,y:1-(e.clientY-box.top)/box.height*2},camera);
  for(const hit of ray.intersectObjects(items.children,true)){
   let target=hit.object;
   while(target&&target!==items){if(target.userData.pick){onPick(target.userData.pick);return;}target=target.parent;}
  }
 }
 const observer=new ResizeObserver(fit);observer.observe(canvas);canvas.addEventListener("click",pick);
 document.addEventListener("visibilitychange",queue);fit();
 return {update,spin(id){
  const wheel=display.get(id)?.userData.wheel;
  if(wheel&&!reduce.matches){spin={wheel,at:performance.now(),initial:wheel.rotation.y};queue();}
 },dispose(){
  dead=true;cancelAnimationFrame(frame);observer.disconnect();canvas.removeEventListener("click",pick);document.removeEventListener("visibilitychange",queue);
  renderer.dispose();geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 }};
}
