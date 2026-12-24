/* Exclusive two-faction architecture and real build-grid assets. Native model
 * contact anchors, animation rigs, picking and economic roles are retained. */
window.BranchArt=(()=>{
 const T=()=>THREE;
 const schemes=[[
 {base:'#e4ddcf',edge:'#94846b',accent:0xb38b55,wall:0xe6e1d7,frame:0x9b8e79,band:0xc2b59d,glass:0x75909d,desk:0xb29978,ink:0x243b4c,lamp:0xffe6c6,pattern:'limestone'},
 {base:'#c0c5ca',edge:'#536f81',accent:0x467c9b,wall:0xd9e1e4,frame:0x61798a,band:0x9faeb5,glass:0x91bbc7,desk:0xc2ccd2,ink:0x21384b,lamp:0xdaf1ff,pattern:'terrazzo'},
 {base:'#b1a99b',edge:'#524d42',accent:0x957953,wall:0xe4ded0,frame:0x5c6468,band:0xc4bda8,glass:0x7d99a6,desk:0x9c7658,ink:0x293f4b,lamp:0xffe0b0,pattern:'lab'},
 {base:'#a47d59',edge:'#604330',accent:0x98633f,wall:0xe3d3bd,frame:0x624736,band:0xc1aa8a,glass:0x879aaa,desk:0x9a6c45,ink:0x293542,lamp:0xffdb9e,pattern:'parquet'},
 {base:'#ded4bd',edge:'#83694c',accent:0xc49b61,wall:0xf0e3ca,frame:0x826b50,band:0xd5c4a4,glass:0x9db4be,desk:0x9d7752,ink:0x2d3d4d,lamp:0xffead1,pattern:'stone'}
 ],[
 {base:'#353d43',edge:'#72838b',accent:0xc79c4f,wall:0x353c43,frame:0x20262d,band:0x555d64,glass:0x54738a,desk:0x4d565f,ink:0x111921,lamp:0xf0bd69,pattern:'raised'},
 {base:'#343d52',edge:'#6485ab',accent:0x789fd3,wall:0x3c4659,frame:0x252b39,band:0x52667c,glass:0x638da5,desk:0x4b5c77,ink:0x111929,lamp:0xb7d7ff,pattern:'hex'},
 {base:'#3d4140',edge:'#768c85',accent:0x6ba894,wall:0x354341,frame:0x232e2e,band:0x586c68,glass:0x557c80,desk:0x465b55,ink:0x142522,lamp:0xb3efd9,pattern:'grating'},
 {base:'#45404b',edge:'#9a756e',accent:0xca825f,wall:0x453b46,frame:0x312932,band:0x68535d,glass:0x795b77,desk:0x635459,ink:0x211c28,lamp:0xfac19a,pattern:'resin'},
 {base:'#343c48',edge:'#a19b8f',accent:0xb9c6d6,wall:0x293747,frame:0x1e2835,band:0x52616e,glass:0x688ca4,desk:0x435361,ink:0x121d2b,lamp:0xc8e5ff,pattern:'granite'}
 ]];
 const corporate=schemes[0].map(a=>({...a,wall:0xe9edf0,frame:0x5d748b,band:0xadc3d4,glass:0x8dbcd8,accent:0x358cc8,base:'#b6c6d3',edge:'#6b8395',pattern:'terrazzo'}));
 const theme=(p,f)=>(p===2?corporate:schemes[p?1:0])[Math.min(4,Math.max(0,(Number(f)||1)-1))];
 function style(p,f){const a=theme(p,f);return {wall:a.wall,frame:a.frame,frameBand:a.band,glass:a.glass,glassEmissive:p?0x132331:0x254655,cyan:a.accent,gold:a.accent,warm:a.lamp,shadow:a.ink};}
 function finish(p,f){const a=theme(p,f);return {...a,id:(p?'spectral':'bureau')+'-'+f,cacheKey:'private-v9-'+p+'-'+f,floor:f,premium:f===5,gloss:p?(f===5?.26:.42):(f===5?.22:.42),wood:a.pattern==='parquet',shade:a.frame};}
 function floorMap(c,p){
  let seed=29417+p.floor*887+(p.id.startsWith('spectral')?991:0),r=()=> (seed=seed*16807%2147483647)/2147483647;
  c.fillStyle=p.base;c.fillRect(0,0,512,512);
  const line=(x,y,x2,y2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()};
  if(p.pattern==='parquet'){
   for(let j=0;j<20;j++)for(let i=-1;i<9;i++){let x=i*68+(j%2?34:0),y=j*26;c.fillStyle=r()<.5?'#ffffff10':'#39261319';c.fillRect(x,y,67,25);c.strokeStyle='#4b332444';c.lineWidth=.8;c.strokeRect(x,y,68,26);for(let n=0;n<6;n++){c.strokeStyle=n%2?'#ffffff14':'#67422b19';line(x,y+n*4+r()*2,x+67,y+n*4);}}
  }else if(p.pattern==='hex'){
   for(let j=-1;j<10;j++)for(let i=-1;i<11;i++){let x=i*57+(j%2?28:0),y=j*55;c.beginPath();for(let n=0;n<6;n++){let a=Math.PI/3*n;c[n?'lineTo':'moveTo'](x+32*Math.sin(a),y+32*Math.cos(a));}c.closePath();c.fillStyle=r()<.45?'#0000001a':'#ffffff09';c.fill();c.strokeStyle='#0a162b55';c.lineWidth=1.5;c.stroke();}
  }else if(p.pattern==='terrazzo'||p.pattern==='resin'){
   for(let i=0;i<2300;i++){let x=r()*512,y=r()*512,w=1+r()*4;c.fillStyle=i%3===0?'#ffffff36':i%3===1?'#26314030':'#ad917b23';c.fillRect(x,y,w,w*.6);}
   for(let j=0;j<5;j++)for(let i=0;i<5;i++){c.strokeStyle='#3f414538';c.lineWidth=1;c.strokeRect(i*102,j*102,102,102);}
  }else{
   let s=p.pattern==='stone'?128:p.pattern==='limestone'?85.3:p.pattern==='grating'?64:73.14;
   for(let j=0;j<Math.ceil(512/s);j++)for(let i=0;i<Math.ceil(512/s);i++){let x=i*s,y=j*s;c.fillStyle=r()<.45?'#0000000c':'#ffffff0d';c.fillRect(x,y,s,s);c.strokeStyle='#2e303c65';c.lineWidth=1.5;c.strokeRect(x,y,s,s);c.strokeStyle='#ffffff45';line(x+2,y+2,x+s-2,y+2);
    if(p.pattern==='grating'){for(let k=0;k<8;k++){c.fillStyle='#111f294f';c.fillRect(x+5,y+5+k*6,s-10,1.3);}}
    if(p.pattern==='raised'||p.pattern==='lab'){c.fillStyle='#141e2e88';for(const [dx,dy] of [[5,5],[s-7,5],[5,s-7],[s-7,s-7]])c.fillRect(x+dx,y+dy,2.1,2.1);}
   }
   if(p.pattern==='granite'||p.pattern==='stone')for(let j=0;j<35;j++){let y=r()*640-64;c.strokeStyle=j%2?'#fff5db35':'#595a6540';c.lineWidth=.35+r()*1.7;c.beginPath();c.moveTo(0,y);for(let i=0;i<512;i+=10){y+=r()*13-6.5;c.lineTo(i,y);}c.stroke();}
  }
  c.strokeStyle=p.edge;c.lineWidth=3.0;c.strokeRect(17,17,478,478);c.lineWidth=1;c.strokeRect(25,25,462,462);
  for(let i=0;i<2100;i++){c.fillStyle=i%2?'#0000000e':'#ffffff11';c.fillRect(r()*512,r()*512,1,1)}
 }
 function reliefMap(c,p){c.fillStyle='#cccccc';c.fillRect(0,0,128,128);c.strokeStyle='#999';c.lineWidth=.8;const s=p.pattern==='stone'?32:18.3;for(let i=0;i<128;i+=s)for(let j=0;j<128;j+=s)c.strokeRect(i,j,s,s);}
 // Different sill/height and pane rhythm while preserving real door opening and wall segmentation.
 function panes(p,f,n,h){const counts=p?[3,5,4,3,2]:[4,3,5,3,2],bottoms=p?[.19,.25,.34,.16,.08]:[.22,.28,.36,.25,.10];const count=counts[f-1],bottom=bottoms[f-1],gap=f===5?.22:.19,width=(n-.30-(count-1)*gap)/count;return Array.from({length:count},(_,i)=>({center:.15+width/2+i*(width+gap),width,bottom,height:h-bottom-.11}));}
 function campus(root,selected=null,displayFloors=5){
  const built=Math.max(1,Math.min(5,Math.floor(Number(displayFloors)||5)));
  const base=new THREE.Group(),hits=[],levels=[];base.name='Private IPO Campus V9';root.add(base);
  const finishBuilding=(path,x)=>{
   const g=new THREE.Group();g.name=path?'Spectrum Engineering Headquarters':'Bureau Stone Chancery';g.position.set(x,.04,0);base.add(g);
   const hitHeight=12.25-(5-built)*2.08;g.userData.builtFloors=built;
   const hit=new THREE.Mesh(new THREE.BoxGeometry(4.75,hitHeight,4.75),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));hit.visible=false;hit.userData.path=path;hit.position.set(0,hitHeight/2-.005,0);g.add(hit);hits.push(hit);
   const masonry=path?0x26303b:0xd5c8ae,frame=path?0x111b28:0x8e7c61,trim=path?0x778696:0xb59a71,metal=path?0x526a80:0x697b7f,baseTone=path?0x1e2834:0xa99e89,glassColor=path?0x5b819b:0x8dadba;
   const halfForPreview=(p,f)=>p?[1.98,1.95,1.95,1.78,1.63][f]:[2.02,1.98,1.98,1.98,1.82][f];
   // Bureau uses one outward-facing pane per opening, seated behind its frame.
   // The old thick box crossed the visible transoms and its shadowed, edge-on faces made pale stripes.
   // Preserve the Spectrum geometry/material exactly.
   const windows=[],glassGeo=path?new THREE.BoxGeometry(1,1,1):new THREE.PlaneGeometry(1,1),glassMat=new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:path?.13:.025,roughness:path?.17:.25,clearcoat:path?.42:.12,clearcoatRoughness:.20,transparent:true,opacity:path?.27:.22,depthWrite:false,emissive:path?0x17384d:0x505045,emissiveIntensity:.07});
   // emissive wash lights every acquired pane without extra light sources.
   glassMat.userData.lightLevels=[.07,.82];glassMat.userData.lightColors=[path?0x17384d:0x505045,path?0x78bceb:0xffde9c];
   globalThis.OfficeCityLight?.glass(glassMat);
   for(let f=0;f<built;f++){
    const level=new THREE.Group();level.name=(path?'Spectrum':'Bureau')+'-Floor-'+(f+1);level.position.y=f*2.08;g.add(level);if(selected===path||selected===null&&!path)levels.push({id:f+1,group:level,half:halfForPreview(path,f)});
    const k=OfficeModels.batch(level),{box:B,bevel:V}=k;
    const half=halfForPreview(path,f);
    // Open interior behind the glazing, not an opaque tower-wide cube.
    V(0,.12,0,2*half-.15,.12,2*half-.15,.035,baseTone);
    V(0,.065,0,2*half+.15,.13,2*half+.15,.10,frame);
    V(0,1.96,0,2*half+.14,.14,2*half+.14,.10,masonry);
    if(!path){V(0,1.875,0,2*half+.22,.055,2*half+.22,.05,trim);V(0,.16,0,2*half+.12,.028,2*half+.12,.015,trim);}
    for(let side=0;side<4;side++){
     const face=new THREE.Group();face.rotation.y=side*Math.PI/2;level.add(face);
     const a=OfficeModels.batch(face),{box:W,bevel:Q}=a,z=half+.052;
     const bay=path?7:5,span=(half*2-.45)/bay;
     for(let i=0;i<bay;i++){
      const xx=(i-(bay-1)/2)*span;
      if(!path&&f===0&&side===0&&i===2)continue;
      if(path&&f===0&&side===0&&(i===2||i===3||i===4))continue;
      const h=path?1.54:1.45,y=path?1.05:1.03,w=span*(path?.86:.76);
      // Equal tint on Bureau bays; no decorative random opaque bars. Plane sits behind
      // the front joinery; overlap its edges with the frame to avoid pinholes at oblique angles.
      windows.push({level,face,x:xx,y,z:z+(path?.01:.005),w,h,depth:path?.05:1,color:new THREE.Color(glassColor).multiplyScalar(path?.62+((i*3+f*7+side)%7)*.064:.86)});
      W(xx,y+h/2,z+.02,w+.025,.045,.10,frame);W(xx,y-h/2,z+.02,w+.025,.062,.10,trim);
      W(xx-w/2,y,z+.055,.038,h,.09,frame);W(xx+w/2,y,z+.055,.038,h,.09,frame);
      if(path){
       for(let j=0;j<3;j++){const dy=y-.48+j*.39;W(xx,dy,z+.032,w*.86,.019,.016,j===1?0x65819a:0x2f455e);}
       if((i+f+side)%3===0)W(xx,y-.54,z+.04,w*.62,.032,.018,0xb5b18a);
      }else{
       // Thin, straight cream-gold transoms connect frame to frame. Their rear
       // surface is 0.041 world-local units ahead of the glass, never intersecting it.
       for(const dy of [-h/6,h/6])W(xx,y+dy,z+.058,w-.014,.019,.024,trim);
       // Flush limestone reveals between openings, not floating empty gaps around frames.
       // Do not fill the middle doorway on floor one, front face.
       if(i<bay-1&&!(f===0&&side===0&&i===1))W(xx+span/2,y,z-.025,span-w,h+.06,.055,masonry);
       if(i===0||i===bay-1){const edge=(half-.265)-(Math.abs(xx)+w/2);if(edge>0)W(Math.sign(xx)*(Math.abs(xx)+w/2+edge/2),y,z-.025,edge,h+.06,.055,masonry);}
      }
     }
     for(const sign of [-1,1]){
      if(path){Q(sign*(half-.13),1.01,z+.06,.22,1.83,.24,.055,frame);W(sign*(half-.13),1.01,z+.195,.028,1.72,.035,metal);}
      else{Q(sign*(half-.12),1.01,z+.055,.29,1.87,.28,.045,masonry);W(sign*(half-.12),1.01,z+.20,.045,1.72,.035,trim);}
     }
     if(path){
      // Layered structural fins, alternating diagonal engineering braces and vents.
      for(const q of [-1,1]){W(q*(half*.54),1.02,z+.17,.115,1.89,.12,metal,q*(f%2?-.34:.34));W(q*(half*.54),1.02,z+.239,.032,1.89,.025,trim,q*(f%2?-.34:.34));}
      for(let i=0;i<11;i++)W((i-5)*.24,.22,z+.145,.19,.055,.10,frame);
      if(f===2||f===4){Q(0,1.91,z+.19,half*1.82,.15,.28,.045,frame);W(0,1.89,z+.345,half*1.65,.026,.032,metal);}
     }else{
      // The previous +/- .47 * half landed inside adjacent window openings
      // (up to 0.10 intrusion). Place the original limestone pilasters on actual
      // bay seams so the golden frames remain unobstructed even on smaller upper floors.
      for(const q of [-1,1]){const xx=q*(1.5*span),pw=Math.min(.13,span*.24-.045);Q(xx,1.03,z+.11,pw,1.86,.19,.023,masonry);W(xx,1.04,z+.217,.026,1.66,.018,trim);}
      W(0,.20,z+.12,2*half-.30,.15,.22,masonry);W(0,.28,z+.245,2*half-.45,.027,.02,trim);
      if(f===4)Q(0,1.86,z+.11,2*half-.10,.16,.24,.06,masonry);
     }
     if(f===0&&side===0){
      const doorway=path?1.52:1.38;
      Q(0,.83,z+.15,doorway,1.58,.22,.07,frame);W(0,.79,z+.27,doorway-.14,1.40,.05,path?0x3c607b:0x507080);W(0,.81,z+.315,.055,1.42,.05,trim);
      for(const s of [-1,1]){Q(s*(doorway/2+.11),.80,z+.24,.2,1.57,.28,.055,masonry);W(s*.21,.80,z+.33,.036,.25,.03,trim);}
      Q(0,1.67,z+.50,doorway+1.00,.20,.96,.08,frame);W(0,1.58,z+1.02,doorway+.84,.024,.035,path?0xd4be78:0xe2cb99);
      for(let i=0;i<4;i++)Q(0,.035+i*.047,z+.78-i*.15,doorway+.45,.07,.63,.025,path?metal:masonry);
     }
     // Alternate upper-level architectural projections match the Penthouse's
     // actual terrace envelope without widening the ground-floor footprint
     // into the working street lanes. Bureau: stone observation gallery;
     // Spectrum: ventilated equipment/service platform with its own rail trim.
     if((f===1&&side===1)||(f===3&&side===3)){
      const outer=3.045,inner=half+.035,reach=outer-inner,mid=(outer+inner)/2,span=path?1.84:2.06;
      Q(0,.15,mid,span,.19,reach,.055,path?frame:masonry);
      W(0,.255,mid,span-.13,.035,reach-.06,path?metal:trim);
      W(0,.51,outer-.055,span-.08,.048,.07,path?0x59abb6:trim);
      for(const q of [-1,1]){
       W(q*(span/2-.055),.51,mid,.05,.05,reach-.09,path?metal:trim);
       for(const zz of [inner+.14,outer-.12])W(q*(span/2-.055),.375,zz,.07,.29,.07,path?frame:masonry);
       Q(q*span*.36,.02,inner+.14,.12,.19,.39,.025,path?metal:masonry);
      }
      for(let j=0;j<5;j++)W((j-2)*(span-.20)/5,.365,outer-.045,.035,.28,.045,path?metal:trim);
      if(path){for(let j=0;j<6;j++)W((j-2.5)*.24,.275,mid,.075,.016,reach-.19,0x59abb6);W(0,.11,outer-.032,span-.10,.045,.045,0x59abb6);}
      else{W(0,.09,outer-.025,span-.13,.042,.04,trim);for(const q of [-1,1])Q(q*span*.33,.30,inner+.16,.32,.13,.26,.025,masonry);}
     }
     const mesh=a.finish();mesh.castShadow=mesh.receiveShadow=true;
    }
    const structural=k.finish();structural.castShadow=structural.receiveShadow=true;
   }
   const roof=new THREE.Group();roof.name="EmpireTowerRoof";roof.position.y=built*2.08;g.add(roof);const a=OfficeModels.batch(roof),{box:B,bevel:V,drum:D}=a;
   if(path){
    // Asymmetric rooftop service notch and stacked tech bays, no neon skin.
    V(-.26,.14,-.12,3.54,.28,3.46,.12,frame);V(-.55,.47,-.15,2.55,.42,2.40,.14,masonry);
    for(let i=0;i<4;i++){V(.88,.52+i*.15,-.65,.66,.13,1.42,.04,baseTone);B(.88,.52+i*.15,-1.19,.59,.040,.095,metal);}
    for(let i=0;i<3;i++){const x=-1.05+i*.61,h=.49+i*.28;D(x,.67,-.31,.05,.035,h,metal,1,8);D(x,.67+h,-.31,.068,.035,.086,trim);for(let j=0;j<3;j++)D(x,.78+j*.095,-.31,.12,.12,.04,masonry);}
    for(let i=0;i<4;i++)V(-.64+i*.38,.41,1.10,.30,.21,.53,.04,metal);
   }else{
    V(0,.12,0,3.94,.24,3.94,.12,masonry);V(0,.31,0,3.42,.14,3.42,.09,trim);
    for(const s of [-1,1]){V(0,.43,s*1.58,3.25,.25,.12,.03,masonry);V(s*1.58,.43,0,.12,.25,3.25,.03,masonry);}
    V(0,.52,-.30,1.64,.42,1.51,.10,masonry);V(0,.78,-.30,1.95,.11,1.80,.08,trim);
    for(let i=0;i<8;i++){const q=(i-3.5)*.19;B(q,.55,.47,.035,.31,.05,frame);}
    D(0,.80,-.3,.047,.024,.85,trim,1,8);B(0,1.66,-.3,.09,.05,.09,metal);
    for(const q of [-1,1])V(q*.92,.28,.93,.55,.27,.54,.055,frame);
   }
   const m=a.finish();m.castShadow=m.receiveShadow=true;
   // One explicitly batched glazing mesh for the entire tower, transforms are actual face matrices.
   g.updateMatrixWorld(true);const panes=new THREE.InstancedMesh(glassGeo,glassMat,windows.length),tmp=new THREE.Object3D(),inverse=new THREE.Matrix4().copy(g.matrixWorld).invert();
   for(let i=0;i<windows.length;i++){const w=windows[i];tmp.position.set(w.x,w.y,w.z);tmp.rotation.set(0,0,0);tmp.scale.set(w.w,w.h,w.depth);tmp.updateMatrix();const matrix=new THREE.Matrix4().multiplyMatrices(inverse,w.face.matrixWorld).multiply(tmp.matrix);panes.setMatrixAt(i,matrix);panes.setColorAt(i,w.color);}panes.instanceMatrix.needsUpdate=true;panes.instanceColor.needsUpdate=true;panes.name='Actual facade glazing';panes.castShadow=false;panes.receiveShadow=!!path;g.add(panes);
   // District normalization: actual five-storey architecture only, not the
   // grounds or the floor's simulation grid. Keeping X=Z preserves the facade,
   // bay rhythms, roof silhouette and the exact local model/preview alignment.
   g.scale.set(1.43,1.28,1.43);g.updateMatrixWorld(true);
   if(selected===path){
    root.userData.empireDoor=target=>g.localToWorld((target||new THREE.Vector3()).set(0,1.45,halfForPreview(path,0)+.052+.33));
    root.userData.empireStructure=g;
    root.userData.empireBuiltFloors=built;
   }
  };
  if(selected===0||selected===1){const grounds=BranchCampusV9.landscape(base,selected);root.userData.privateCampus=grounds;finishBuilding(selected,0);}else{finishBuilding(0,-2.36);finishBuilding(1,2.36);}
  root.userData.privateHits=hits;return levels;
 }
 function room(parent,n,path,f,title){if(path===2)return;
  const a=theme(path,f),b=OfficeModels.batch(parent),{box:B,bevel:V,drum:D}=b;
  // Inlaid edge structure and custom column/panel rhythm, outside every editable cell.
  for(const z of [-.11,n+.11]){B(n/2,-.13,z,n+.30,.19,.10,a.frame);B(n/2,-.035,z,n+.30,.025,.13,a.accent);}
  for(const x of [-.11,n+.11]){B(x,-.13,n/2,.10,.19,n+.30,a.frame);B(x,-.035,n/2,.13,.025,n+.30,a.accent);}
  for(let side=0;side<2;side++){
   const r=new THREE.Group();if(side){r.rotation.y=Math.PI/2;r.position.set(0,0,n);}parent.add(r);const p=OfficeModels.batch(r),X=p.box,Q=p.bevel;
   // Leave the complete first-floor rough opening free, including both jambs.
   const overlapsEntry=(x,width)=>side===0&&(f===1||window.OfficeWallLift?.eligible(f))&&Math.abs(x-n/2)<(f===1?.56:.98)+width/2;
   const count=path?[7,5,7,5,4][f-1]:[4,5,6,3,4][f-1];
   for(let i=0;i<count;i++){
    const x=(i+.5)*n/count;const h=(path?.38:.32)+(f%3)*.035;
    if(overlapsEntry(x,n/count-.16))continue;
    Q(x,h/2,-.092,n/count-.16,h,.11,.015,a.wall);X(x,h*.72,-.028,n/count-.26,.028,.026,a.accent);
    if(path){for(let k=0;k<4;k++)X(x+(k-1.5)*(n/count-.18)/5,h*.35,-.026,.028,h*.56,.019,a.frame);}
    else{X(x,h*.20,-.026,n/count-.32,.021,.025,a.band);X(x,h*.88,-.024,n/count-.30,.020,.027,a.band);}
   }
   if(path){
    // Engineering perimeter raceways at the rear edge; no traversable cell occupied.
    for(let i=0;i<7;i++){const x=(i+.5)*n/7;if(overlapsEntry(x,.24))continue;X(x,.13,-.11,.065,.24,.12,a.ink);X(x,.24,-.042,.24,.032,.040,a.accent);if(f===3)for(let j=0;j<4;j++)X(x-.09+j*.06,.102,-.033,.036,.09,.018,a.band);}
   }else{for(let i=0;i<5;i++){const x=(i+.5)*n/5;if(overlapsEntry(x,.075))continue;Q(x,.43,-.105,.075,.85,.10,.012,a.band);X(x,.46,-.048,.025,.61,.03,a.accent);}}
   const mesh=p.finish();mesh.castShadow=true;mesh.receiveShadow=true;mesh.raycast=()=>{};
  }
  const cx=n*.62;
  // A real floor-by-floor wall feature: framed directories, analytical screens,
  // maintenance diagrams, council panels; no generic tower-customization assets.
  // No floating title or wall signage near doors; floor identity lives in HUD.
  if(f===2||f===4){for(let i=0;i<5;i++){const x=.63+i*.32;V(x,.58,-.025,.28,.48,.085,.025,a.frame);for(let j=0;j<3;j++)B(x,.49+j*.08,.025,.20-(j%2)*.05,.026,.012,j===1?a.accent:a.band);}}
  if(f===3){for(let i=0;i<9;i++)B(.48+i*.16,.47,-.045,.10,.235,.09,i%3?a.band:a.accent);}
  if(f===5){for(let i=0;i<5;i++){const x=.72+i*.32;D(x,.33,-.025,.042,.026,.28+i*.025,a.accent,1,8);B(x,.32,-.02,.18,.04,.06,a.ink);}}
  const m=b.finish();m.castShadow=m.receiveShadow=true;m.raycast=()=>{};
 }
 function uniform(ch,type,path,f){if(path===2)return;
  if(!ch?.userData.rig||ch.userData.branchUniform)return;ch.userData.branchUniform=true;
  const a=theme(path,f),idx=Math.max(0,PrivateWork.types.indexOf(type)),r=ch.userData.rig;
  const shade=path?[a.ink,a.frame,a.band,0x28374b][idx%4]:[0x263748,0x58636b,0x6a594b,0x333e47][idx%4];
  ch.userData.setClothing?.({shirt:shade,pants:path?0x20252d:0x263441,styleIndex:(idx+f)%5});
  const head=OfficeModels.batch(r.head),torso=OfficeModels.batch(r.torso),{box:B,bevel:V}=head,b=torso.box;
  if(path){
   // Fabric collars, headset plates, wrist optics: industrial not a neon costume.
   V(0,.152,-.015,.15,.060,.16,.024,a.ink);B(0,.176,-.037,.12,.026,.085,a.frame);
   if(idx%3!==1){V(-.088,.078,.008,.035,.065,.064,.009,a.frame);V(.088,.078,.008,.035,.065,.064,.009,a.frame);B(0,.156,0,.154,.018,.036,a.band);}
   if(idx%4===0)B(0,.081,.073,.126,.026,.015,a.accent);
   b(0,.134,.065,.095,.12,.012,a.frame);b(0,.166,.074,.061,.018,.009,a.accent);b(-.064,.075,.061,.028,.072,.020,a.band);
  }else{
   b(0,.15,.061,.042,.114,.010,0xd5d3c7);b(0,.119,.068,.014,.101,.009,a.accent);
   for(const s of [-1,1])b(s*.03,.158,.061,.033,.072,.009,a.ink,-s*.44);
   b(.064,.143,.073,.040,.038,.009,0xe6e3d8);b(.064,.154,.081,.027,.009,.006,a.accent);
   if(idx===1||idx===8||idx===9){V(-.082,.075,0,.025,.050,.045,.008,a.ink);B(-.084,.055,.046,.008,.008,.083,a.ink);}
  }
  for(let i=0;i<f;i++)b(.061,.098-i*.008,.076,.022,.005,.006,a.accent);
  head.finish();torso.finish();
 }
 function detail(g,type,path,f){if(path===2)return g;
  if(!g||g.userData.privateModel||!f)return g;const a=theme(path,f),m=OfficeContacts.models[type],work=PrivateWork.types.includes(type),infra=PrivateWork.infrastructure.includes(type);
  if(!m)return g;
  if(work||infra)return BranchModelsV9.build(g,type,path,f,a,uniform);
  return BranchAmenitiesV9.build(g,type,path,f);
 }
 return {style,finish,floorMap,reliefMap,panes,campus,room,detail,uniform};
})();
