import {reconcileAtlasModels,isSale} from "../property-pending-visuals.mjs?v=ultra8-feedback1";
import {propertyUltra,atlasLamps,markPropertyCasters} from "../property-ultra.mjs?v=ultra8-v9-mobile-safe1";
import {hallObservation} from "./hall-observation.mjs?v=54";
import {staffRoster} from "./staff-view.mjs?v=ultra8-v9-mobile-safe1";
import {bounds,floor} from "./rules.mjs?v=ultra8-v9-mobile-safe1";
import {plaque,furniture,free} from "./atelier.mjs?v=ultra8-v9-mobile-safe1";
import {depth,street,gallery} from "./palace.mjs?v=ultra8-v9-mobile-safe1";
import {describeGuest} from "./guest-view.mjs?v=ultra8-v9-mobile-safe1";
import {populate,createAtlasFigure} from "./company.mjs?v=ultra8-v9-mobile-safe1";
import {technicianPose,technicianRoute} from "./repair-job.mjs?v=ultra8-v9-mobile-safe1";
import {atlasRigBatches} from "../atlas/rig-batches.mjs?v=ultra8";

// Bake fixed room geometry once. Keep world updates enabled for moving ancestors
// (doors, placed props, and actor rigs still animate and raycast normally).
function bakeLocal(node){node.updateMatrix();node.matrixAutoUpdate=false;}
// Freeze world-space branches whose transforms cannot change. Dynamic
// ancestors (hinges, reels, cards and chips) still propagate their transforms
// to their children every frame, and the camera/character rigs are unmodified.
function bakeRigid(root,isAnimated=()=>false){
 root.updateMatrixWorld(true);
 const animatedBranches=new Set();
 root.traverse(node=>{if(isAnimated(node))for(let p=node;p&&p!==root.parent;p=p.parent)animatedBranches.add(p);});
 function visit(node,underAnimation=false){
  const moving=isAnimated(node),dependent=underAnimation||moving;
  if(!moving)bakeLocal(node);
  if(!dependent&&!animatedBranches.has(node)){
   node.matrixWorldAutoUpdate=false;return;
  }
  for(const child of node.children)visit(child,dependent);
 }
 visit(root);
}
export function casinoRoom(T,canvas,onPick,onEnter,arrow,onCell,onExit,onIncident,onGuest){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
 if(!globalThis.OfficeShaderArt.frameInterval)globalThis.OfficeShaderArt.setMode?.("balanced",false);
 globalThis.OfficeShaderArt.guard(renderer,undefined,T);
 renderer.setClearColor(0x100d1d,0);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),streetCamera=new T.PerspectiveCamera(49,1,.1,100);
 const art=propertyUltra(T,scene,renderer,"atlas");
 // Same fixed isometric axis as the CIA office: orthographic, (15,15,15).
 const hallCamera=new T.OrthographicCamera(-7,7,5,-5,.1,80);
 hallCamera.position.set(15,15,15);hallCamera.lookAt(0,0,0);hallCamera.updateMatrixWorld();
 let camera=streetCamera;
 const visitorSeed=Math.floor(Math.random()*0x1000000),barTotals={served:0,walked:0,assisted:0};
 let visitSerial=0;
 const guests=()=>actors.children.filter(a=>a.name==="guest"&&a.visible&&!a.userData.retired&&a.userData.visitor?.visitId);
 const facade=arrow?street(T):{g:new T.Group()},hall=gallery(T),actors=new T.Group(),items=new T.Group();
 const technical=new T.Group();scene.add(facade.g,hall.g,actors,items,technical);
 const canInstance=renderer.capabilities?.isWebGL2||renderer.extensions?.has("ANGLE_instanced_arrays");
 const bodies=canInstance?atlasRigBatches(T,scene,actors):null;if(bodies)scene.matrixWorldAutoUpdate=false;
 let technician=null,job=null,jobLayout=[],jobRoute=null,liveAdmission=true,liveTraining={};
 if(arrow)plaque(T,facade.g,"А Т Л А С",0,6.318,1.007,4.536,1.243);
 plaque(T,hall.rear,"А Т Л А С",0,3.42,-floor.h*depth/2+.56,1.69,.36);
 // These roots never translate; keeping them auto-updating forced world
 // matrices of every static wall and placed prop to recompute each draw.
 for(const node of [scene,actors,items])bakeLocal(node);
 scene.updateMatrixWorld(true);
 bakeRigid(facade.g);
 bakeRigid(hall.g,node=>!!node.userData.doorHinge);
 const reduce=matchMedia("(prefers-reduced-motion: reduce)");
 const usage=hallObservation();
 let modelRecords=new Map(),crew=[],layoutKey="",staffNumber=-1,spin=null,arrival=0,doorAmount=0,liveFlow=null,artists=new Map(),inside=false,paused=false,suspended=false,standardPlaque=null;
 let practiceId=null,practiceTask=null;
 let focus=null,frame=0,idleTimer=0,motionTimer=0,idleLast=0,clock=0,last=0,dirty=true,dead=false;
 let draft=null,gesture=null,editKey="",lastSize="",canvasClick=null,feedbackHold=false,feedbackFrame=0;
 let zoom=1,panX=0,panY=0;
 const pointers=new Map();
 const guide=new T.Group(),ghost=new T.Group(),pendingRoot=new T.Group(),pendingModels=new Map(),lines=[];
 for(let x=-6;x<=6;x++)lines.push(x,.024,-4.5*depth,x,.024,4.5*depth);
 for(let j=0;j<=9;j++)lines.push(-6,.024,(j-4.5)*depth,6,.024,(j-4.5)*depth);
 const wire=new T.BufferGeometry();
 wire.setAttribute("position",new T.Float32BufferAttribute(lines,3));
 const gridMaterial=new T.LineBasicMaterial({color:0xffe5b4,transparent:true,opacity:.22});
 guide.add(new T.LineSegments(wire,gridMaterial));
 const patch=(color,opacity)=>new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
 const entry=patch(0xdb963c,.39),footprint=patch(0x36f6ba,.73);
 const front=patch(0xffedb9,.96);
 front.scale.set(.74,1,.091);guide.add(front);
 entry.position.set(0,.022,-4*depth);entry.scale.set(2,1,depth);
 guide.add(entry,footprint,ghost);hall.g.add(guide,pendingRoot);guide.visible=false;bakeLocal(guide);bakeLocal(ghost);bakeLocal(pendingRoot);
 art.register(hall.floor,hall.g,[-floor.w/2,-floor.h*depth/2,floor.w,floor.h*depth],[],atlasLamps(floor.w/2,floor.h*depth/2),[facade.g,guide,pendingRoot]);
 function align(m,o){
  const b=bounds(o);
  m.position.set(o.x+b.w/2-6,.03,(o.y+b.h/2-4.5)*depth);
  m.rotation.y=o.turn*Math.PI/2;
  m.scale.set(o.turn%2?1.164:1,1.18,o.turn%2?1:1.164);
 }
 function preview(piece,valid){
  const key=JSON.stringify([piece,valid,layoutKey]);
  if(editKey===key)return;
  editKey=key;draft=piece;
  guide.visible=!!piece||items.children.length===0;
  gridMaterial.opacity=piece?.56:.22;entry.visible=!!piece;
  actors.visible=technical.visible=inside&&!draft;
  for(const m of items.children)m.visible=m.userData.pick!==piece?.id||piece.x===null;
  footprint.visible=!!piece&&piece.x!==null;
  front.visible=footprint.visible;
  if(!footprint.visible)free(ghost);
  else{
   const b=bounds(piece);
   footprint.scale.set(b.w,1,b.h*depth);
   footprint.position.set(piece.x+b.w/2-6,.041,(piece.y+b.h/2-4.5)*depth);
   footprint.material.color.setHex(valid?0x32f2bc:0xff3954);
   const a=piece.turn*Math.PI/2;
   front.position.set(footprint.position.x+Math.sin(a)*(b.w/2-.05),.056,
    footprint.position.z+Math.cos(a)*(b.h*depth/2-.05));
   front.rotation.y=a;
   if(ghost.children[0]?.name!==piece.type){
    free(ghost);const m=furniture(T,piece);
    m.traverse(n=>{if(n.material){n.material.transparent=true;n.material.opacity=.78;}});
    ghost.add(m);
   }
   align(ghost.children[0],piece);
  }
  if(inside&&!paused)fit();else invalidate();
 }
 function pendingVisuals(entries){
  // Let the browser paint the header/pending acknowledgement before a costly
  // WebGL frame. Keep the last confirmed canvas visible for this one paint.
  if(entries.some(o=>!pendingModels.has(o.key))){
   if(feedbackFrame)cancelAnimationFrame(feedbackFrame);
   feedbackHold=true;cancelAnimationFrame(frame);clearTimeout(idleTimer);clearTimeout(motionTimer);frame=idleTimer=motionTimer=0;
   feedbackFrame=requestAnimationFrame(()=>{feedbackFrame=requestAnimationFrame(()=>{feedbackFrame=0;feedbackHold=false;invalidate()})});
  }
  const keys=new Set(entries.map(o=>o.key));
  for(const [key,root] of pendingModels)if(!keys.has(key)){pendingRoot.remove(root);free(root);pendingModels.delete(key);}
  for(const o of entries){
   if(pendingModels.has(o.key))continue;
   const root=new T.Group(),b=bounds(o),sale=isSale(o.kind),marker=patch(sale?0xff6a69:0xffbd63,.42);
   marker.scale.set(b.w,1,b.h*depth);marker.position.set(o.x+b.w/2-6,.061,(o.y+b.h/2-4.5)*depth);marker.renderOrder=5;root.add(marker);
   if(!sale&&draft?.type===o.type&&draft.x===o.x&&draft.y===o.y&&draft.turn===o.turn&&ghost.children.length){
    const model=ghost.children[0];root.add(model);model.traverse(n=>{if(n.material){n.material.transparent=true;n.material.opacity=.58;n.material.depthWrite=false;}n.castShadow=false;n.receiveShadow=false;});
   }
   pendingModels.set(o.key,root);pendingRoot.add(root);bakeRigid(root);
  }
  invalidate();
 }
 function clearPractice(){
  if(practiceId!==null){
   const artist=artists.get(practiceId);
   if(artist&&!artist.npc){artist.machine.frame(1,artist.digits);artists.delete(practiceId);}
   const selected=items.children.find(m=>m.userData.pick===practiceId);
   if(spin&&spin.wheel===selected?.userData.wheel)spin=null;
  }
  if(practiceTask){
   const target=items.children.find(m=>m.userData.pick===practiceId);
   if(target?.name==="poker")target.userData.choreography?.frame(null);
   if(target?.name==="blackjack")target.userData.choreography?.frame(null,null);
  }
  practiceTask=null;practiceId=null;crew.practiceRelease?.();invalidate();
 }
 function update(layout,team,flow,guard=false,flagship=false,nextJob=null,admissionsOpen=true,training={},theme="classic"){
  liveFlow=flow;liveTraining=training;
  if(hall.setTheme(theme,layout))invalidate();
  if(liveAdmission!==admissionsOpen){liveAdmission=admissionsOpen;invalidate();}
  if(job?.started!==nextJob?.started){
   job=nextJob;jobLayout=layout;jobRoute=job?technicianRoute(layout,layout.find(o=>o.id===job.id)):null;
   if(technician){free(technical);technician=null;}
   if(job&&jobRoute){technician=createAtlasFigure(T,"technician",0);technical.add(technician.group);}
   invalidate();
  }
  // The earned plate is created once, using the hall's existing gold sign
  // material and static transform policy. Unearned rooms draw nothing new.
  if(flagship&&!standardPlaque){
   standardPlaque=new T.Group();standardPlaque.name="Atlas flagship certificate";hall.rear.add(standardPlaque);
   plaque(T,standardPlaque,"ФЛАГМАН",0,3.085,-floor.h*depth/2+.56,2.16,.22);
   bakeRigid(standardPlaque);invalidate();
  }
  if(standardPlaque&&standardPlaque.visible!==flagship){standardPlaque.visible=flagship;invalidate();}
  const key=JSON.stringify(layout.map(({id,type,x,y,turn})=>[id,type,x,y,turn]));
  if(key===layoutKey&&staffNumber===team+Number(guard)*10)return;
  if(practiceId!==null)clearPractice();
  // Structural edits replan only to legal tiles; already admitted guests keep
  // their visits and time. Starting or closing bookkeeping never rebuilds them.
  const residents=guests()
   .map(a=>({...a.userData.visitor,reason:a.userData.reason,x:a.position.x,z:a.position.z,angle:a.rotation.y,mood:a.userData.mood?{...a.userData.mood}:null}));
  if(key!==layoutKey){
   spin=null;artists.clear();hall.carpet(layout);
   modelRecords=reconcileAtlasModels(modelRecords,layout,{
    create(o){const m=furniture(T,o);align(m,o);markPropertyCasters(m);items.add(m);bakeRigid(m,node=>!!node.userData.animatedLocal);return m;},
    remove(m){items.remove(m);free(m);},
    keep(m,o){m.userData.machine?.frame(1,[1,1,1]);if(m.userData.wheel)m.userData.wheel.rotation.y=0;m.userData.choreography?.frame(null,null);m.visible=true;},
   });
   const shadows=items.children.map(m=>{const o=layout.find(o=>o.id===m.userData.pick),bb=o?bounds(o):{w:1,h:1};return [m.position.x,m.position.z,Math.max(.5,Math.min(3,Math.max(bb.w,bb.h*depth)*.63)),.9];});
   globalThis.OfficeShaderArt.setRoom("atlas",shadows,[floor.w/2,floor.h*depth/2]);
   globalThis.OfficeShaderArt.setRoomShadow(T,[...items.children],[floor.w/2,floor.h*depth/2],"atlas:"+key);
   layoutKey=key;usage.sync(layout);art.dirty();
  }
  arrival=0;bodies?.clear();free(actors);crew=populate(T,actors,layout,team,flow,{
   doors(){arrival=.28;},
   current(){return liveFlow;},admissionsOpen(){return liveAdmission;},training(){return liveTraining;},practiceTask(id){return practiceTask?.id===id?practiceTask:null;},incident:onIncident,resultChange(){dirty=true;},
   get reduced(){return reduce.matches;},guard,ambient:true,residents,visitorSeed,barTotals,nextVisitId:()=>++visitSerial,
   table(round,time){
    if(reduce.matches)return null;
    const target=items.children.find(m=>m.userData.pick===round.station);
    if(!target||target.userData.wheel&&spin?.wheel===target.userData.wheel)return null;
    const token=target.userData.choreography?.frame(time, time===null?null:round);
    return token?.getWorldPosition(new T.Vector3())??null;
   },
   poker(id,state){
    if(reduce.matches)return null;
    const target=items.children.find(m=>m.userData.pick===id);
    const token=target?.userData.choreography?.frame(state);
    return token?.getWorldPosition(new T.Vector3())??null;
   },
   reel(id,guest,digits){
    const machine=items.children.find(m=>m.userData.pick===id)?.userData.machine;
    if(!machine||reduce.matches)return null;
    if(!artists.has(id)&&guest)artists.set(id,{machine,elapsed:0,digits,npc:true});
    const running=artists.get(id);
    return running?.npc&&running.elapsed<.57?machine.handle.getWorldPosition(new T.Vector3()):null;
   },
  });bodies?.bind();staffNumber=team+Number(guard)*10;
  if(inside&&!paused)fit();else invalidate();
 }
 function active(){return !dead&&!paused&&!suspended&&!feedbackHold&&!document.hidden;}
 function cancel(){usage.break();cancelAnimationFrame(frame);clearTimeout(idleTimer);clearTimeout(motionTimer);frame=idleTimer=motionTimer=0;last=idleLast=0;}
 function queue(){if(!frame&&active()){clearTimeout(idleTimer);idleTimer=0;frame=requestAnimationFrame(tick);}}
 function invalidate(){dirty=true;clearTimeout(motionTimer);motionTimer=0;queue();}
 // At 30 redraws/sec, a 60–120Hz display need not run the full
 // scheduling callback on every native frame. Wake shortly before the
 // same existing 32 ms paint gate; pointer updates still invalidate at once.
 function nextMotion(){
  if(!active()||frame||motionTimer)return;
  const wait=last?Math.max(0,last+(globalThis.OfficeShaderArt.frameInterval?.(32)??32)-performance.now()-9):0;
  if(wait>1)motionTimer=setTimeout(()=>{motionTimer=0;queue();},wait);
  else queue();
 }
 function tick(now){
  frame=0;if(!active())return;
  const motion=inside&&!draft&&!reduce.matches&&(liveAdmission||guests().length>0||!!technician||practiceId!==null);
  const animate=motion&&(actors.children.some(a=>a.name&&!a.isInstancedMesh&&a.visible)||!!technician||!!spin||artists.size>0||!!practiceTask&&practiceTask.elapsed<practiceTask.duration||doorAmount>.005||arrival>0);
  const waiting=inside&&!draft&&actors.children.some(a=>liveAdmission&&a.name==="scheduled-visitor"||a.name==="guest"&&(a.userData.retired?liveAdmission:reduce.matches));
  if(!animate&&waiting){
   // No visible character: wake at a low rate without redrawing an unchanged hall.
   const idleDt=idleLast?Math.min(.33,(now-idleLast)*.001):0;idleLast=now;last=0;clock+=idleDt;
   const visible=a=>a.visible&&a.name==="guest";
   const before=actors.children.filter(visible).length;
   crew.advanceBar?.(idleDt);crew.forEach((act,i)=>act(clock+i*1.211,idleDt,clock));if(practiceId===null&&!reduce.matches)usage.advance(idleDt,id=>crew.stationView?.(id));
   if(before!==actors.children.filter(visible).length)dirty=true;
  }else idleLast=0;
  const interval=(globalThis.OfficeShaderArt.frameInterval?.(32)??32);
  const due=!last||now-last>=interval-.5;
  if((dirty||animate&&due)&&(!globalThis.OfficeShaderArt.mobileUltra?.()||due)){
   const dt=animate&&last?Math.min(.095,(now-last)*.001):0;
   last=now;clock+=dt;
   if(inside&&!draft){
    if(technician){
     const pose=technicianPose(jobLayout,job,Date.now(),jobRoute);technician.group.visible=!!pose;
     if(pose){technician.group.position.set(pose.x+.5-floor.w/2,.012,(pose.y+.5-floor.h/2)*depth);technician.group.rotation.y=pose.heading;technician.pose(clock,pose.walking&&!reduce.matches,0,0,pose.work&&!reduce.matches?1:0);if(pose.door)arrival=.28;}
    }
    if(practiceTask&&!practiceTask.done){
     const a=practiceTask,target=items.children.find(m=>m.userData.pick===a.id);
     a.elapsed=motion?Math.min(a.duration,a.elapsed+dt):a.duration;a.working=a.elapsed<a.duration;
     if(a.type==="blackjack"){
      const timing={run:.1,reveal:2.05,end:90};
      const t=a.phase==="deal"?Math.min(3.2,a.elapsed+0.74):3.2;
      const prop=target?.userData.choreography?.frame(t,{timing,seatSide:0});
      a.prop=prop?.getWorldPosition(new T.Vector3())??null;
     }else if(a.type==="poker"){
      const prop=target?.userData.choreography?.frame({phase:a.phase,elapsed:a.elapsed,active:[{slot:-1},{slot:0},{slot:1}],communityCount:a.board,fold:a.fold?0:null,raise:null,practice:true});
      a.prop=prop?.getWorldPosition(new T.Vector3())??null;
     }
     if(a.elapsed>=a.duration)a.done=true;
    }
    for(const [id,a] of artists){
     a.elapsed+=dt;const u=animate?Math.min(1,a.elapsed/1.26):1;
     a.machine.frame(u,a.digits);if(u===1)artists.delete(id);
    }
    if(animate||!waiting){crew.advanceBar?.(dt);crew.forEach((pose,i)=>pose(clock+i*1.211,dt,clock));if(practiceId===null&&!reduce.matches)usage.advance(dt,id=>crew.stationView?.(id));}
    arrival=Math.max(0,arrival-dt);const target=arrival>.001?1:0;
    const nextDoor=doorAmount+Math.sign(target-doorAmount)*Math.min(Math.abs(target-doorAmount),dt*(target?5:3));
    if(nextDoor!==doorAmount){doorAmount=nextDoor;hall.openDoor(doorAmount);}
    if(spin){
     spin.elapsed+=dt;
     const u=animate?Math.min(1,spin.elapsed/.94):1;
     spin.wheel.rotation.y=spin.initial+(1-(1-u)**3)*Math.PI*5;
     if(u===1)spin=null;
    }
   }
   for(const root of actors.children)if(!root.userData.ultraShadowMarked){markPropertyCasters(root);root.userData.ultraShadowMarked=true;}if(technician)markPropertyCasters(technical);
   if(bodies){scene.updateMatrixWorld();bodies.flush(camera);}art.before(now,inside);renderer.render(scene,camera);dirty=false;
  }
  if(dirty||animate||arrival>0)nextMotion();
  else if(waiting)idleTimer=setTimeout(()=>{idleTimer=0;queue();},220);
 }
 function fit(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const subject=focus&&inside&&items.children.find(m=>m.userData.pick===focus.id);
  camera=inside?hallCamera:streetCamera;
  if(inside){
   hall.cutaway(Math.PI/4);
   const inst=subject?.position.clone();
   let scale=Math.max((floor.w+floor.h*depth)*Math.SQRT1_2/Math.max(150,w-22),
    13.42/Math.max(150,h-172))/zoom;
   let cx=panX*w*scale,cy=-panY*h*scale+(draft?-18*scale:0);
   if(inst){
    const tall=subject.name==="slot"||subject.name==="bar";
    inst.y=tall?1.32:.768;inst.applyMatrix4(camera.matrixWorldInverse);
    const {top,bottom}=focus,space=Math.max(48,bottom-top);
    scale=Math.max(6.45/w,(tall?4.18:3.45)/space)/Math.min(1.4,zoom);
    cx=inst.x;cy=inst.y+((top+bottom)/2-h/2)*scale;
   }
   Object.assign(camera,{left:cx-w*scale/2,right:cx+w*scale/2,top:cy+h*scale/2,bottom:cy-h*scale/2});
  }else{
   const range=21,yaw=.298,pitch=.289,center=4.614,unit=Math.max(14.18/w,22.02/h);
   camera.position.set(Math.sin(yaw)*Math.cos(pitch)*range,center+Math.sin(pitch)*range,Math.cos(yaw)*Math.cos(pitch)*range);
   camera.lookAt(0,center,0);camera.aspect=w/h;
   camera.fov=360/Math.PI*Math.atan(h*unit/(2*range));
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const ratio=globalThis.OfficeShaderArt.pixelRatio(Math.min(2,devicePixelRatio||1)),size=[w,h,ratio].join("/");
  if(lastSize!==size){
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);lastSize=size;
  }
  if(!inside&&arrow){
   const anchor=new T.Vector3(0,3.033,.46).project(camera);
   arrow.style.left=(1+anchor.x)*w/2+"px";
   arrow.style.top=(1-anchor.y)*h/2+"px";
  }
  invalidate();
 }
 function display(interior,hidden){
  if(inside===interior&&paused===hidden)return;
  cancel();abort();inside=interior;paused=hidden;
  hall.g.visible=items.visible=inside;actors.visible=technical.visible=inside&&!draft;facade.g.visible=!inside;
  viewChanged();
 }
 const ray=new T.Raycaster();if(bodies)ray.layers.enable(1);
 // Intersect visible body geometry, not a wide screen rectangle around furniture.
 function visibleHit(node,root){
  while(node&&node!==root){if(!node.visible)return false;node=node.parent;}
  return node===root;
 }
 function pick(e){
  if(!active())return;
  const box=canvas.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-box.left)/box.width*2-1,y:1-(e.clientY-box.top)/box.height*2},camera);
  if(!inside){
   if(arrow&&ray.intersectObject(facade.door).length)onEnter();
   return;
  }
  if(draft){
   const point=ray.ray.intersectPlane(ground,new T.Vector3());
   if(!point)return;
   const x=Math.floor(point.x+floor.w/2),y=Math.floor(point.z/depth+floor.h/2);
   if(x>=0&&x<floor.w&&y>=0&&y<floor.h)onCell(x,y);
   return;
  }
  const hits=ray.intersectObjects(items.children,true);
  const doorHit=hall.rear.visible&&ray.intersectObject(hall.door)[0];
  if(onGuest&&actors.visible){
   const cutoff=Math.min(hits[0]?.distance??Infinity,doorHit?.distance??Infinity);
   for(const hit of ray.intersectObjects(actors.children.filter(a=>a.visible&&!a.isInstancedMesh),true)){
    if(hit.distance>cutoff)break;
    if(!visibleHit(hit.object,actors))continue;
    let actor=hit.object;while(actor.parent!==actors)actor=actor.parent;
    if(actor.name==="guest"&&actor.userData.visitor?.visitId&&!actor.userData.retired){
     if(onGuest(actor.userData.visitor.visitId))return;
    }
    break;
   }
  }
  if(doorHit&&(!hits.length||doorHit.distance<hits[0].distance)){onExit?.();return;}
  for(const hit of hits){
   let target=hit.object;
   while(target&&target!==items){if(target.userData.pick){onPick(target.userData.pick);return;}target=target.parent;}
  }
 }
 const ground=new T.Plane(new T.Vector3(0,1,0),-.024);
 function span(){
  const [a,b]=pointers.values();
  return Math.max(8,Math.hypot(a.x-b.x,a.y-b.y));
 }
 function down(e){
  if(!active()||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===1){
   gesture=e.isPrimary?{x:e.clientX,y:e.clientY,time:e.timeStamp,panX,panY,moved:false}:null;
  }else if(inside&&pointers.size===2){
   const [a,b]=pointers.values(),box=canvas.getBoundingClientRect();
   gesture={pinch:true,span:span(),zoom,panX,panY,
    cx:((a.x+b.x)/2-box.left)/box.width-.5,cy:((a.y+b.y)/2-box.top)/box.height-.5};
  }else gesture=null;
 }
 function bounded(n){return T.MathUtils.clamp(n,-.24-(zoom-1)*.52,.24+(zoom-1)*.52);}
 const reset=q("#view-reset");
 function q(id){return document.querySelector(id);}
 function viewChanged(){
  if(reset)reset.hidden=!inside||paused||!((zoom-1)>.006||Math.abs(panX)>.004||Math.abs(panY)>.004);
  fit();
 }
 function resetView(){zoom=1;panX=panY=0;viewChanged();}
 function move(e){
  if(!gesture||!pointers.has(e.pointerId))return;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(gesture.pinch){
   zoom=T.MathUtils.clamp(gesture.zoom*span()/gesture.span,1,2.4);
   const [a,b]=pointers.values(),box=canvas.getBoundingClientRect();
   const currentX=((a.x+b.x)/2-box.left)/box.width-.5,currentY=((a.y+b.y)/2-box.top)/box.height-.5;
   const factor=zoom/gesture.zoom;
   panX=bounded((gesture.panX+gesture.cx)*factor-currentX);
   panY=bounded((gesture.panY+gesture.cy)*factor-currentY);
   viewChanged();return;
  }
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(!gesture.moved&&Math.hypot(dx,dy)>7)gesture.moved=true;
  if(inside&&gesture.moved){
   panX=bounded(gesture.panX-dx/canvas.clientWidth);panY=bounded(gesture.panY-dy/canvas.clientHeight);
   viewChanged();
  }
 }
 function up(e){
  if(!pointers.has(e.pointerId))return;
  if(!gesture?.pinch)move(e);
  const tap=gesture&&!gesture.pinch&&!gesture.moved&&e.timeStamp-gesture.time<450;
  // Quarantine the remaining finger until it lifts. Never re-arm a tap.
  pointers.delete(e.pointerId);gesture=null;
  if(tap){
   // A trusted touch can synthesize its click after pick() has opened a
   // sheet. In a short landscape viewport that click may now hit Move or
   // Sell instead of the canvas. The pointerup already handled this tap.
   const pending={x:e.clientX,y:e.clientY,until:performance.now()+400};
   canvasClick=pending;pick(e);
   if(canvasClick===pending)pending.until=performance.now()+400;
  }
 }
 function clearCanvasClick(){canvasClick=null;}
 function consumeCanvasClick(e){
  const pending=canvasClick;
  canvasClick=null;
  // A new physical pointerdown clears the guard, so a real second tap,
  // keyboard activation or programmatic click is not swallowed.
  if(!pending||!e.isTrusted||(e.detail===0&&e.pointerType!=="touch"&&e.pointerType!=="pen"&&!e.sourceCapabilities?.firesTouchEvents)||performance.now()>pending.until||
     Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>8)return;
  e.preventDefault();e.stopImmediatePropagation();
 }
 function lost(e){if(pointers.delete(e.pointerId))gesture=null;}
 function abort(){pointers.clear();gesture=null;}
 function refresh(){abort();cancel();invalidate();}
 function leave(){abort();suspended=true;cancel();}
 function resume(){suspended=false;refresh();}
 let budgetFrame=0;
 function budgetFit(){if(!budgetFrame&&!dead)budgetFrame=requestAnimationFrame(()=>{budgetFrame=0;if(!dead)fit()});}
 const observer=new ResizeObserver(fit);observer.observe(canvas);
 const listeners=[[canvas,"pointerdown",down],[canvas,"pointermove",move],[canvas,"pointerup",up],
  [canvas,"lostpointercapture",lost],[canvas,"pointercancel",lost],[document,"pointerdown",clearCanvasClick,true],[document,"click",consumeCanvasClick,true],[document,"visibilitychange",refresh],
  [window,"office:v9-budget",budgetFit],[window,"pagehide",leave],[window,"pageshow",resume],[reduce,"change",refresh]];
 if(reset)listeners.push([reset,"click",resetView]);
 for(const [el,event,fn,capture] of listeners)el.addEventListener(event,fn,capture??false);
 technical.visible=actors.visible=items.visible=hall.g.visible=false;fit();
 return {update,preview,pendingVisuals,display,
 practiceRequest(id){if(practiceId!==null&&practiceId!==id)clearPractice();if(!crew.practiceRequest?.(id))return false;practiceId=id;return true;},
 practiceReady:id=>practiceId===id&&!!crew.practiceReady?.(id),practiceActive:id=>practiceId===id,
 practiceRelease:clearPractice,
 practiceAction(id,type,phase,state){
  if(practiceId!==id||!crew.practiceReady?.(id))return;
  if(type==="slot"||type==="roulette"){this.spin(id,state.round);return;}
  const phases={deal:"deal",hit:"deal",reveal:"reveal",fold:"fold",showdown:"showdown"};
  practiceTask={id,type,phase:phases[phase]??"result",elapsed:0,duration:phase==="deal"?2.9:phase==="reveal"?1.8:phase==="hit"?.8:.72,board:state.round?.board?.length??0,fold:state.result==="fold",working:true,prop:null};
  // Keep the five-card board visible if the player folds late.
  if(type==="poker"&&phase==="fold")practiceTask.phase="result";
  invalidate();
 },
 guests:()=>guests().map(a=>describeGuest(a.userData)).sort((a,b)=>a.id-b.id),barStatus:()=>crew.barView?.()??null,staff:()=>staffRoster(actors.children),stationStatus:id=>crew.stationView?.(id)??null,stationUsage:id=>usage.view(id),pokerStatus:id=>crew.pokerView?.(id)??null,inspect(id,top,bottom){
  const next=id&&top<bottom?{id,top,bottom}:null;
  if(focus?.id===next?.id&&focus?.top===next?.top&&focus?.bottom===next?.bottom)return;
  focus=next;if(inside&&!paused)fit();
 },spin(id,result){
  const selected=items.children.find(m=>m.userData.pick===id);
  const wheel=selected?.userData.wheel,machine=selected?.userData.machine;
  if(wheel&&!reduce.matches){spin={wheel,elapsed:0,initial:wheel.rotation.y};invalidate();}
  if(machine&&Array.isArray(result?.reels)&&result.reels.length===3){
   const digits=result.reels.map(n=>n+1);
   if(reduce.matches)machine.frame(1,digits);
   else artists.set(id,{machine,elapsed:0,digits,npc:false});
   invalidate();
  }
 },dispose(releaseContext=false){
  if(dead)return;dead=true;if(budgetFrame)cancelAnimationFrame(budgetFrame);budgetFrame=0;if(feedbackFrame)cancelAnimationFrame(feedbackFrame);feedbackFrame=0;art.dispose();globalThis.OfficeShaderArt.clearRoomShadow();canvasClick=null;cancel();observer.disconnect();
  for(const [el,event,fn,capture] of listeners)el.removeEventListener(event,fn,capture??false);
  try{bodies?.dispose();free(scene)}finally{renderer.dispose();if(releaseContext)renderer.forceContextLoss?.();}
 }};
}
