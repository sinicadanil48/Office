/* Native V50 visual assets only. No account data, persistence or network. */
window.OfficeEmpireScene=(()=>{
 const T=()=>window.THREE;
  function model(item,path,f,createCharacter){const m=OfficeContacts.models[item.type];if(!m)return null;const g=EmpireCatalog.build(item.type,item.level||1,BranchArt.style(path,f),false);if(createCharacter&&PrivateWork.types.includes(item.type)){const variant=Math.abs(Math.round(item.x*14+item.y*2))%5,ch=createCharacter({isBoss:item.type==='ceo',variantIndex:variant});ch.userData.setClothing?.({shirt:path===0?[0x34506b,0x446178,0xb5c6ce,0x5e7185,0x304353][variant]:[0x253546,0x2d4556,0x466064,0x323346,0x36554f][variant],pants:path===0?0x202c3a:0x151d27});if(m.seats.length){EmpireCatalog.seat(g,ch);ch.userData.empireWorkState=({desk:'sit',agency_project:'meeting_review',agency_contract_hub:'meeting_note'})[item.type]||'work_sit';ch.userData.state=ch.userData.empireWorkState}else{const a=m.operators?.[0]||m.staff?.[0]||m.stand;ch.position.set(a.x,a.y,a.z);ch.rotation.y=a.facing;ch.userData.contact=a;ch.userData.station=item.type;ch.userData.state=({reception:'reception_work',itservice:'work_producer',itdev:'work_account',itinfra:'work_lead',itsec:'work_analyst',media_ads:'work_creative',media_studio:'work_producer',trade_terminal:'work_trader',invest_terminal:'work_lead'})[item.type]||'work';ch.userData.empireWorkState=ch.userData.state;g.add(ch);g.userData.character=ch;ch.userData.update?.(0)}}
   BranchArt.detail(g,item.type,path,f);const rot=Number(item.rot)||0;g.rotation.y=rot*Math.PI/2;const w=rot%2?m.footprint.d:m.footprint.w,d=rot%2?m.footprint.w:m.footprint.d;g.position.set(Number.isFinite(item.posX)?item.posX:item.x+w/2,Number(item.posY)||0,Number.isFinite(item.posZ)?item.posZ:item.y+d/2);g.userData.empireItem=item.id;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return g}
 function architecture(content,path,f,n,arrival){const THREE=T(),style=BranchArt.style(path,f),finish=BranchArt.finish(path,f),actualWindowOpenings=[];const entrance=f===1?{posX:n/2}:null,liftOpening=window.OfficeWallLift?.cut(f,n)||null,doorWidth=1,doorHeight=1.08,isDoorOn=axis=>!!entrance&&axis==='z';const mat=(color,roughness=.8,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});const wallMat=mat(style.wall,.86,.04);function boxMesh(parent,x,y,z,w,h,d,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y+h/2,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
const wallH=(path?[1.20,1.30,1.39,1.25,1.36]:[1.30,1.24,1.28,1.38,1.40])[Math.max(0,f-1)],wallBase=0,wallHeight=wallH;
  const columnFrame=mat(style.frame,.25,.88),columnAccent=mat(style.gold,.25,.78,{emissive:style.gold,emissiveIntensity:.24});
  const glass=new THREE.MeshPhysicalMaterial({color:style.glass,metalness:.26,roughness:.17,transmission:0,transparent:true,opacity:.21,clearcoat:.65,clearcoatRoughness:.10,depthWrite:false,side:THREE.DoubleSide,emissive:style.glassEmissive,emissiveIntensity:.22,envMapIntensity:1.15});
   const frame=mat(style.frame,.25,.88,{envMapIntensity:.82}),accent=mat(style.gold,.25,.78,{emissive:style.gold,emissiveIntensity:.24});
   const splitOfficeWall=(axis)=>{
  const doorOn=isDoorOn(axis),doorCenter=axis==="z"?Number(entrance?.posX??.78):Number(entrance?.posZ??.78);
  
  const panes=BranchArt.panes(path,Math.max(1,f),n,wallHeight);
  const liftOn=axis==="z"&&liftOpening;const openings=(window.OfficeWallLift?.cutPanes(panes,liftOn)||panes).map(pane=>({...pane,kind:"window"})).filter(pane=>!doorOn||Math.abs(pane.center-doorCenter)>=(pane.width+doorWidth)/2+.08);if(liftOn)openings.push(liftOn);
  if(doorOn)openings.push({center:doorCenter,width:doorWidth,bottom:0,height:doorHeight,kind:"door"});
  const add=(start,end,bottom,top)=>{const len=end-start,height=top-bottom;if(len<.02||height<.02)return;const center=(start+end)/2;boxMesh(content,axis==="z"?center:-.11,bottom,axis==="z"?-.11:center,axis==="z"?len:.22,height,axis==="z"?.22:len,wallMat);};
  const bounds=[0,wallHeight,...openings.flatMap(w=>[w.bottom,w.bottom+w.height])].filter(y=>y>=0&&y<=wallHeight).sort((a,b)=>a-b).filter((y,i,a)=>i===0||Math.abs(y-a[i-1])>.001);
  for(let k=0;k<bounds.length-1;k++){const bottom=bounds[k],top=bounds[k+1],mid=(bottom+top)/2,cuts=openings.filter(w=>mid>w.bottom+.001&&mid<w.bottom+w.height-.001).map(w=>[Math.max(0,w.center-w.width/2),Math.min(n,w.center+w.width/2)]).sort((a,b)=>a[0]-b[0]);let cursor=0;for(const [left,right] of cuts){add(cursor,left,bottom,top);cursor=Math.max(cursor,right);}add(cursor,n,bottom,top);}
   openings.filter(w=>w.kind==="window").forEach(w=>{
   actualWindowOpenings.push({axis,center:w.center,width:w.width,bottom:w.bottom,height:w.height});
   const offset=.025,verticalHeight=Math.max(.06,w.height-.07),verticalBottom=w.bottom+(w.height-verticalHeight)/2;
   // boxMesh() uses the lower face as its Y origin; keep the glazing inside the opening.
   const pane=axis==="z"?boxMesh(content,w.center,w.bottom,offset,w.width,w.height,.045,glass):
    boxMesh(content,offset,w.bottom,w.center,.045,w.height,w.width,glass);
   pane.name="OfficeClearPane";pane.castShadow=false;
   const rail=(center,bottom,width,height,depth,material)=>{if(axis==="z")boxMesh(content,center,bottom,offset,width,height,depth,material);else boxMesh(content,offset,bottom,center,depth,height,width,material);};
   // Horizontal rails are centred on the opening, not on its left edge.
   rail(w.center,w.bottom+.025,w.width,.035,.11,frame);
   rail(w.center,w.bottom+.09,w.width,.024,.126,columnAccent);
   rail(w.center,w.bottom+w.height-.045,w.width,.034,.105,frame);
   const vertical=(x,material=frame)=>rail(x,verticalBottom,.035,verticalHeight,.124,material);
   vertical(w.center-w.width/2);vertical(w.center+w.width/2);
   if(w.width>1.0){vertical(w.center,frame);if(w.width>1.65){vertical(w.center-w.width*.25,frame);vertical(w.center+w.width*.25,frame);}}
  });
 }; splitOfficeWall("z");splitOfficeWall("x");
  const column=(x,z)=>{boxMesh(content,x,0,z,.145,wallH,.145,columnFrame);boxMesh(content,x+.018,.08,z+.018,.025,wallH-.16,.025,columnAccent);};
  column(-.11,-.11);column(n+.11,-.11);column(-.11,n+.11);
  const sillMat=mat(style.frameBand,.42,.76);
  const entranceGap=doorWidth+.12,frontRun=n+.24,frontSegment=Math.max(0,(frontRun-entranceGap)/2);
  if(frontSegment>.04){
   const sideOffset=(entranceGap+frontSegment)/2;
   boxMesh(content,n/2-sideOffset,0,-.11,frontSegment,.085,.20,sillMat);
   boxMesh(content,n/2+sideOffset,0,-.11,frontSegment,.085,.20,sillMat);
  }
  boxMesh(content,n/2,0,n+.11,n+.24,.085,.20,sillMat);
  boxMesh(content,-.11,0,n/2,.20,.085,n+.24,sillMat);
  const warmInteriorLight=new THREE.PointLight(finish.lamp,false?.86:.33,Math.max(7,n*1.45),2);warmInteriorLight.position.set(n*.47,wallH-.20,n*.44);warmInteriorLight.updateMatrix();warmInteriorLight.matrixAutoUpdate=false;content.add(warmInteriorLight);
  const cyanInteriorLight=new THREE.PointLight(style.cyan,.16,Math.max(4,n*.72),2);cyanInteriorLight.position.set(n*.74,wallH*.62,n*.64);cyanInteriorLight.updateMatrix();cyanInteriorLight.matrixAutoUpdate=false;content.add(cyanInteriorLight);
  BranchArt.room(content,n,path,f,"");
  content.userData.wallLift=window.OfficeWallLift?.create(THREE,content,n,f,style,arrival);

  if(entrance){const door=EmpireCatalog.build('entrance_door',1,style,false);BranchArt.detail(door,'entrance_door',path,f);door.position.set(n/2,0,-.11);content.add(door);content.userData.entranceDoor=door;}
 }
 function make(canvas,createCharacter,onPick,dispose,tools,ui){
  const THREE=T(), renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'}),scene=new THREE.Scene();
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,120),light=new THREE.DirectionalLight(0xffefd7,1.35);light.position.set(-5,12,8);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-10,right:10,top:10,bottom:-10});scene.add(light,new THREE.HemisphereLight(0xdce9ff,0x758289,1.15));
  let thumbs=new Map(),content,frame=0,last=0,mode='city',size=10,center=new THREE.Vector3(),items=[],ground,life=null,closed=false;
  const release=root=>{if(dispose){dispose(root);return}const geometries=new Set(),mats=new Set();root.traverse(o=>{if(o.isMesh){if(window.EmpireCatalog.release(o))return;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)mats.add(m)}});geometries.forEach(g=>g?.dispose());mats.forEach(m=>{m.map?.dispose();m.dispose()});};
  const layer=document.getElementById('officeEmotions').cloneNode(false);
  ui.querySelector('body').append(layer);
  let saleHighlight=null,saleHighlightId=null;
  function highlightSell(id){
   if(id===saleHighlightId&&saleHighlight)return;
   if(saleHighlight){scene.remove(saleHighlight);saleHighlight.geometry.dispose();saleHighlight.material.dispose();saleHighlight=null}
   saleHighlightId=null;
   const group=id!=null&&items.find(g=>g.userData.object?.id===id);if(!group)return;
   group.updateMatrixWorld(true);saleHighlight=new THREE.BoxHelper(group,0xffc247);saleHighlight.material.transparent=true;saleHighlight.material.opacity=.95;saleHighlight.material.depthTest=false;saleHighlight.renderOrder=1000;scene.add(saleHighlight);saleHighlightId=id;
  }
  function clear(){highlightSell(null);life?.dispose();ghost=null;if(content){scene.remove(content);release(content)}content=new THREE.Group();scene.add(content);items=[];ground=null;life=null}
  let zoom=1,panX=0,panZ=0,moveMode=false,placeMode=null;
  function layout(){
   const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
   const box=id=>ui.getElementById(id)?.getBoundingClientRect();
   const top=Math.max((box('topHud')?.bottom||0)+10,(box('officeTools')?.bottom||0)+4,(box('officeLift')?.bottom||0)+4);
   const actions=box('buildPreviewBar')||box('floorActions');
   const bottom=actions?.height?Math.max(0,height-actions.top+12):30;
   const fit=tools.OfficeHUD.camera({n:7,width,height,top,bottom,zoom,x:panX,z:panZ});
   const span=mode==='room'?12:size;
   camera.left=-span*width/height/2;camera.right=-camera.left;camera.top=span/2;camera.bottom=-span/2;
   camera.zoom=mode==='room'?fit.zoom:1;
   if(mode==='room')center.set(3.5+fit.x,.48,3.5+fit.z);
   ui.getElementById('officeZoom')?.setAttribute('aria-pressed',String(zoom>1.1));
   camera.position.copy(center).addScalar(span*1.75);camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);layout();renderer.render(scene,camera)}
  function city(path,account,owned){clear();mode='city';scene.background=new THREE.Color(0xa6c6d6);size=Math.max(22,16*canvas.clientHeight/Math.max(1,canvas.clientWidth));center.set(0,4,0);BranchArt.campus(content,path,owned?Math.max(1,account?.rooms?.buildingFloors?.length||1):5);if(!owned){const tower=content.userData.empireStructure;tower?.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity*=.42;o.material.depthWrite=false;}})}resize()}
  let previousRoom='',floorItems=[],pathId,floorId,ghost,selection;function room(path,f,account){const roomKey=path+':'+f,arrival=previousRoom!==roomKey;if(arrival){previousRoom=roomKey;panX=panZ=0;zoom=1;canvas.classList.remove('empire-entering');requestAnimationFrame(()=>canvas.classList.add('empire-entering'))}clear();mode='room';scene.background=null;renderer.setClearColor(0x000000,0);if(typeof OfficeLight!=='undefined')OfficeLight.backdrop(canvas.parentElement.querySelector('.empire-sky'),f,false);const n=7;center.set(n/2,.2,n/2);size=Math.max(13,11*canvas.clientHeight/Math.max(1,canvas.clientWidth));const tex=document.createElement('canvas');tex.width=tex.height=512;BranchArt.floorMap(tex.getContext('2d'),BranchArt.finish(path,f));const map=new THREE.CanvasTexture(tex);map.colorSpace=THREE.SRGBColorSpace;ground=new THREE.Mesh(new THREE.PlaneGeometry(n,n),new THREE.MeshStandardMaterial({map,roughness:BranchArt.finish(path,f).gloss,metalness:.06}));ground.rotation.x=-Math.PI/2;ground.position.set(n/2,-.02,n/2);ground.receiveShadow=true;content.add(ground);const grid=new THREE.GridHelper(n,n*2,0x8caaad,0xb5c6c1);grid.position.set(n/2,.016,n/2);grid.visible=false;content.add(grid);content.userData.grid=grid;architecture(content,path,f,n,arrival);const layout=structuredClone(account?.rooms?.floorLayouts?.[f]||[]);
 const previous=pathId===path&&floorId===f?floorItems:[];
 const arrivals=new Set(layout.filter(o=>!floorItems.some(old=>old.id===o.id)).map(o=>o.id));
 floorItems=layout;pathId=path;floorId=f;for(const item of layout){const g=model(item,path,f,createCharacter);if(g){g.userData.object=item;content.add(g);items.push(g)}}life=OfficeEmpireWorkerLife.create(content,layout,items,f,tools,arrivals,{camera,canvas,layer,previous});resize()}
  function valid(candidate,ignore){
   const {x,y,type,rot}=candidate,B=OfficeContacts.bounds,origin={x:7,z:0};
   const grid=new OfficeSubGridSystem(7).rebuild(floorItems,B,7,ignore);
   if(tools.walls.has(type)){
    const walls=floorItems.filter(o=>o!==ignore&&tools.walls.has(o.type));
    return grid.canPlaceWall(candidate,walls,origin).valid;
   }
   const box=B(candidate);
   if(box.x<4&&box.x+box.w>3&&box.y<.5&&box.y+box.h>0)return false;
   if(!grid.canPlace(type,box,rot).valid)return false;
   const next=new OfficeSubGridSystem(7).rebuild(floorItems.filter(o=>o!==ignore).concat(candidate),B,7);
   const reachable=next.accessibleObjects(origin),before=grid.accessibleObjects(origin);
   for(const r of next.objects.values())if(r.accessRequired&&!reachable.has(r.object)&&(r.object===candidate||before.has(r.object)))return false;
   return !!next.getCell(origin)?.isWalkable;
  }
  function preview(x,y,type,rot,move){
   const ignore=floorItems.find(o=>o.id===move);
   selection=type?{type,rot}:null;
   for(const g of items)g.visible=!ignore||g.userData.object!==ignore;
   if(ghost&&(!type||ghost.type!==type||!Number.isFinite(x))){
    content.remove(ghost.group);release(ghost.group);ghost=null;
   }
   if(!type||!Number.isFinite(x))return false;
   const candidate={type,x,y,rot,level:ignore?.level||1},ok=valid(candidate,ignore);
   if(!ghost){
    const group=new THREE.Group(),g=model(candidate,pathId,floorId);
    tools.prepareOfficeGhost(g);group.add(g);content.add(group);ghost={type,ghost:g,group};
   }
   Object.assign(ghost,candidate);
   const b=OfficeContacts.bounds(candidate),wall=tools.walls.has(type),len=OfficeContacts.models[type].footprint.w;
   ghost.ghost.position.set(wall?x+(rot%2?0:len/2):b.x+b.w/2,.006,wall?y+(rot%2?len/2:0):b.y+b.h/2);
   ghost.ghost.rotation.y=rot*Math.PI/2;
   tools.tintOfficeGhost(ghost,ok);
   if(!wall)tools.drawOfficeCells(ghost,ok,ghost.group,7,OfficeContacts.bounds);
   return ok;
  }
  function nearest(type){return tools.officeNearestBuildCell(7,null,(x,y)=>valid({type,x,y,rot:0}))}
  function cell(p){return tools.officeSnapCell(p.x,p.z,selection,7)}
  const ray=new THREE.Raycaster(),xy=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),pointers=new Map();let moved=false;
  function cast(x,y){const r=canvas.getBoundingClientRect();xy.set((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1);ray.setFromCamera(xy,camera);return ray.ray.intersectPlane(plane,new THREE.Vector3())}
  function owner(){
   let node=ray.intersectObjects(items,true)[0]?.object;
   while(node&&!node.userData.empireItem)node=node.parent;
   return node?.userData.object;
  }
  function pan(a,b){
   if(!a||!b)return;
   panX+=a.x-b.x;panZ+=a.z-b.z;layout();
  }
  function zoomAt(x,y,next){
   const from=cast(x,y);zoom=THREE.MathUtils.clamp(next,.85,3.2);layout();pan(from,cast(x,y));
  }
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,zoom*Math.exp(-e.deltaY*.0012))},{passive:false});
  canvas.addEventListener('pointerdown',e=>{
   if(mode!=='room')return;
   moved=!!pointers.size;
   const x=e.clientX,y=e.clientY,point=cast(x,y),anchor=point&&cell(point);
   const item=moveMode?(ghost||owner()):null;
   pointers.set(e.pointerId,{x,y,startX:x,startY:y,anchor,item,origin:item&&{x:item.x,y:item.y}});
   canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
   const old=pointers.get(e.pointerId);if(mode!=='room'||!old)return;
   const x=e.clientX,y=e.clientY;
   if(pointers.size>=2){
    const other=[...pointers.values()].find(p=>p!==old);
    const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(x-other.x,y-other.y);
    const cx=(x+other.x)/2,cy=(y+other.y)/2;
    pan(cast((old.x+other.x)/2,(old.y+other.y)/2),cast(cx,cy));
    if(a>1&&b>1)zoomAt(cx,cy,zoom*b/a);
    moved=true;
   }else if(Math.hypot(x-old.startX,y-old.startY)>(old.item?9:5)||moved){
    moved=true;
    if(old.item&&old.anchor){
     if(!ghost)onPick({id:old.item.id});
     const point=cast(x,y);
     if(point)onPick(tools.officeDragCell(old.origin,old.anchor,cell(point),tools.walls.has(old.item.type)));
    }else pan(cast(old.x,old.y),cast(x,y));
   }else if(selection){const point=cast(x,y);if(point)onPick(cell(point))}
   old.x=x;old.y=y;
  });
  canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);moved=true});
  canvas.addEventListener('pointerup',e=>{if(mode!=='room'||!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(moved||pointers.size||Math.hypot(e.clientX-old.startX,e.clientY-old.startY)>8)return;cast(e.clientX,e.clientY);if(!placeMode&&window.OfficeWallLift?.hits(ray,content?.userData.wallLift,items)){content.userData.wallLift.userData.lift.open(performance.now(),matchMedia("(prefers-reduced-motion: reduce)").matches);const b=ui.getElementById("officeLift");if(b?.getAttribute("aria-expanded")!=="true")b?.click();return;}const hit=ray.intersectObjects(items,true)[0];let o=hit?.object;while(o&&!o.userData.empireItem)o=o.parent;const floor=ray.intersectObject(ground)[0]?.point;if(floor)onPick({id:o?.userData.empireItem,...cell(floor)});else if(o)onPick({id:o.userData.empireItem,x:-1,y:-1})});
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  function loop(now){if(closed)return;frame=requestAnimationFrame(loop);if(document.hidden||now-last<33)return;last=now;content?.userData.wallLift?.userData.lift.update(now);content?.userData.privateCampus?.update(now);life?.update(now*.001);for(const g of items){g.userData.signal?.(now*.001);}renderer.render(scene,camera)}frame=requestAnimationFrame(loop);
  function thumbnail(type,path,f){const key=[type,path,f].join('/');if(thumbs.has(key))return thumbs.get(key);const single=new THREE.Scene();single.add(new THREE.HemisphereLight(0xffffff,0x40516c,2));const sun=new THREE.DirectionalLight(0xffe6c6,1.3);sun.position.set(1,4,3);single.add(sun);const obj=model({type,x:0,y:0,rot:0,level:1},path,f,null);if(!obj)return '';single.add(obj);const bounds=new THREE.Box3().setFromObject(obj),center=bounds.getCenter(new THREE.Vector3()),extent=bounds.getSize(new THREE.Vector3()),span=Math.max(1,extent.length()*1.14);const c=new THREE.OrthographicCamera(-span*.65,span*.65,span/2,-span/2,.01,30);c.position.copy(center).add(new THREE.Vector3(3,3,4));c.lookAt(center);renderer.setPixelRatio(1);renderer.setSize(144,112,false);renderer.render(single,c);const uri=canvas.toDataURL('image/webp',.79);release(obj);renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));resize();thumbs.set(key,uri);return uri;}
  return {city,room,thumbnail,layout,highlightSell,toggleZoom(){panX=panZ=0;zoom=zoom>1.1?1:1.88;layout()},nearest,preview,grid(enabled,mode){placeMode=mode;moveMode=mode==='move';if(content?.userData.grid)content.userData.grid.visible=enabled},close(){closed=true;cancelAnimationFrame(frame);ro.disconnect();clear();renderer.dispose();renderer.forceContextLoss();}};
 }
 return {make,model};
})();
