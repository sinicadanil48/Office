const {test}=require("node:test"),A=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),T=require("three");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8"),hud=fs.readFileSync(require.resolve("../office-scene-hud.js"),"utf8");
const extract=(a,b)=>{const at=html.indexOf(a),end=html.indexOf(b,at);A.ok(at>=0&&end>at);return html.slice(at,end)};
const doorSource=extract("function updateAutomaticPartitionDoors(nowMs)","\nlet threeRenderRaf=");
function referenceDoors(nowMs,c){
 for(const door of c.doors){
  door.updateMatrixWorld(true);const p=door.getWorldPosition(new T.Vector3());let near=false;
  for(const actor of c.actorRoots){if(!actor.parent)continue;actor.updateMatrixWorld(true);const q=actor.getWorldPosition(new T.Vector3());if(Math.hypot(q.x-p.x,q.z-p.z)<.9){near=true;break;}}
  const target=near?Math.PI*.48:0,current=Number(door.userData.autoDoorAngle)||0,dt=Math.min(.05,Math.max(.001,(nowMs-(door.userData.autoDoorLast||nowMs-16))/1000)),alpha=1-Math.exp(-(near?10:7)*dt),next=T.MathUtils.lerp(current,target,alpha);
  door.userData.autoDoorAngle=next;door.userData.autoDoorLast=nowMs;door.userData.doorPivot.rotation.y=next;
 }
}
function doorFixture(){
 const scene=new T.Scene(),group=new T.Group();scene.add(group);group.position.set(1,0,-2);group.rotation.y=.27;
 const doors=[],actorRoots=[];let rootUpdates=0,positions=0,traversals=0;
 for(let i=0;i<12;i++){
  const g=new T.Group(),pivot=new T.Group();g.userData.object={type:"door"};g.userData.doorPivot=pivot;pivot.userData.isAnimatedDoor=true;g.position.set(i*2,0,0);g.add(pivot);group.add(g);doors.push(g);
 }
 for(let i=0;i<30;i++){
  const holder=new T.Group(),actor=new T.Group();holder.userData.character=actor;actor.position.set(i*.3,0,18);holder.add(actor);group.add(holder);actorRoots.push(actor);
  for(let k=0;k<8;k++){const a=new T.Group();a.position.set(k*.1,.1,.2);actor.add(a);a.updateMatrixWorld=new Proxy(a.updateMatrixWorld,{apply(target,self,args){rootUpdates++;return Reflect.apply(target,self,args)}});}
  actor.getWorldPosition=new Proxy(actor.getWorldPosition,{apply(target,self,args){positions++;return Reflect.apply(target,self,args)}});
 }
 group.traverse=new Proxy(group.traverse,{apply(target,self,args){traversals++;return Reflect.apply(target,self,args)}});
 scene.updateMatrixWorld(true);rootUpdates=positions=traversals=0;
 const c={THREE:T,threeFurnitureGroup:group,threeScene:scene,currentLayout:()=>doors.map(d=>d.userData.object),isDoorWallType:k=>k==="door",officeIncident3D:{},officeNpcRuntime:{},threeOfficeControllers:new Map(actorRoots.map((a,i)=>[i,{character:a}])),sysadminControllers:new Map(),threeAgencyStaffModels:[],doors,actorRoots};
 vm.createContext(c);vm.runInContext(doorSource,c);return {...c,counts:()=>({rootUpdates,positions,traversals})};
}
test("office door proximity observes identical angles with one lazy world-root lookup per actor, not each door/limb",()=>{
 const a=doorFixture(),b=doorFixture();
 for(let frame=0;frame<24;frame++){
  for(let i=0;i<a.actorRoots.length;i++){const x=i*.3,z=frame<8?18:Math.sin(frame*.5+i)*2.1;a.actorRoots[i].position.set(x,0,z);b.actorRoots[i].position.set(x,0,z);}
  const now=1000+frame*50;referenceDoors(now,a);b.updateAutomaticPartitionDoors(now);
  A.deepEqual(b.doors.map(d=>[d.userData.autoDoorAngle,d.userData.doorPivot.rotation.y]),a.doors.map(d=>[d.userData.autoDoorAngle,d.userData.doorPivot.rotation.y]));
 }
 const old=a.counts(),next=b.counts();A.equal(next.rootUpdates,0);A.ok(next.positions<=24*30);A.ok(next.positions<old.positions*.2);A.equal(next.traversals,24);
 console.log("Office door hot path 24 ticks, 12 doors, 30 rigs:",old,"->",next);
});
test("stationary Office camera fit is computed once; changes, explicit invalidation and cinematics retain exact projection",()=>{
 const real={};vm.createContext(real);vm.runInContext(hud+"\nglobalThis.hud=OfficeHUD;",real);
 let fitCalls=0,domReads=0,now=0;const zoomNode={getAttribute(){domReads++;return "false"},setAttribute(){}};
 const c={threeCamera:new T.OrthographicCamera(-1,1,1,-1,.1,80),towerOverviewActive:false,currentGridSize:()=>c.grid,grid:7,upperFloorPreviewOn:false,activeFloorId:1,state:{viewing:false},UPPER_FLOOR_WORLD_OFFSET:1.75,threeWidth:390,threeHeight:844,OfficeHUD:{camera:arg=>{fitCalls++;return real.hud.camera(arg)}},officeSpace:{top:170,bottom:148},cameraZoom:1,threePanX:0,threePanZ:0,panLimits:null,$:()=>zoomNode,officeCameraInputs:null,officeIntroCinematic:null,officeEntryWalk:null,threeCameraCacheKey:"",performance:{now:()=>now},Math};
 vm.createContext(c);vm.runInContext(extract("function updateThreeCamera(){","function fitLargeFloorCamera(){").replace(/\}\s*$/,"}"),c);
 const expected=()=>{
  const fit=real.hud.camera({n:c.upperFloorPreviewOn?7:c.grid,width:c.threeWidth,height:c.threeHeight,...c.officeSpace,zoom:c.cameraZoom,x:c.threePanX,z:c.threePanZ});
  const grid=c.upperFloorPreviewOn?7:c.grid,offset=!c.state.viewing&&(c.activeFloorId>0||c.upperFloorPreviewOn)?c.UPPER_FLOOR_WORLD_OFFSET:0,span=grid+5,d=span*1.75;
  A.equal(c.threeCamera.zoom,fit.zoom);A.deepEqual(c.threeCamera.position.toArray(),[grid/2+offset+fit.x+d,.48+d,grid/2+offset+fit.z+d]);A.deepEqual(c.panLimits,fit);
 };
 c.updateThreeCamera();expected();const original=c.threeCamera.projectionMatrix.elements.slice();
 for(let i=0;i<300;i++)c.updateThreeCamera();A.equal(fitCalls,1);A.equal(domReads,1);A.deepEqual(c.threeCamera.projectionMatrix.elements,original);
 for(const change of [()=>c.cameraZoom=1.5,()=>c.threePanX=.4,()=>c.threePanZ=-.7,()=>c.threeWidth=320,()=>c.officeSpace.top=184,()=>c.grid=9,()=>c.activeFloorId=0,()=>c.upperFloorPreviewOn=true,()=>c.state.viewing=true,()=>c.threeCameraCacheKey=""]){change();c.updateThreeCamera();expected();}
 A.equal(fitCalls,11);c.officeIntroCinematic={start:0,duration:1900,fromZoom:.78,toZoom:1,fromLift:2.35,toLift:1.75};c.threeCameraCacheKey="";
 now=100;c.updateThreeCamera();now=500;c.updateThreeCamera();A.equal(fitCalls,13);
});
test("City cached doorway projection still updates on readiness, camera version, dimensions, and selected site; unchanged investigation arrow writes nothing",()=>{
 let version=1,ready=true,facing=0,points=0,placements=[],panel=false;
 const site={id:"casino",doorFacing:()=>{facing++;return true},doorPoint:()=>{points++;return {x:0,y:0,z:0,project(){return this}}}};
 const c={cityAtlasProjectionCache:null,cityHud:{placeAtlasEntrance:(...p)=>placements.push(p)},cityPropertyFocused:"casino",towerOverviewGroup:{userData:{cityPropertySites:[site]}},officeAtlas:{ready:()=>ready,isOpen:()=>false},officeHospitality:{ready:()=>false,isOpen:()=>false},atlasBusy:false,atlasIncomeTask:null,threeCamera:{position:{}},document:{hidden:false},cityAtlasLastPosition:"",cityAtlasPoint:null,THREE:T,threeWidth:390,threeHeight:844,cityPropertyPanel:{isOpen:()=>panel},cityOrbit:{version:()=>version},warmAtlasEntry(){}};
 vm.createContext(c);vm.runInContext(extract("function updateCityAtlasEntrance(){","\nfunction openCityProperties"),c);
 c.updateCityAtlasEntrance();for(let i=0;i<300;i++)c.updateCityAtlasEntrance();A.equal(facing,1);A.equal(points,1);A.equal(placements.length,1);
 ready=false;c.updateCityAtlasEntrance();A.deepEqual(placements.at(-1),[null,null]);ready=true;c.updateCityAtlasEntrance();A.deepEqual(placements.at(-1),[50,50,"casino"]);A.equal(points,1);
 version++;c.updateCityAtlasEntrance();A.equal(points,2);c.threeWidth=430;c.updateCityAtlasEntrance();A.equal(points,3);
 panel=true;c.updateCityAtlasEntrance();A.equal(points,3);A.equal(placements.at(-1)[2],"casino");
 c.document.hidden=true;c.updateCityAtlasEntrance();A.deepEqual(placements.at(-1),[null,null]);
 const code=fs.readFileSync(require.resolve("../city-hud.js"),"utf8"),start=code.indexOf("function placeInvestigationFloor("),end=code.indexOf("function placeAtlasEntrance(",start);
 let hiddenWrites=0,styleWrites=0;const raw={hidden:true,style:new Proxy({},{set(t,k,v){styleWrites++;t[k]=v;return true}})};
 const floorButton=new Proxy(raw,{set(t,k,v){if(k==="hidden")hiddenWrites++;t[k]=v;return true}});
 const d={floorButton,investigationFloor:()=>{}};vm.createContext(d);vm.runInContext(code.slice(start,end),d);
 for(let i=0;i<300;i++)d.placeInvestigationFloor(null,null);A.equal(hiddenWrites,0);d.placeInvestigationFloor(50,60);for(let i=0;i<300;i++)d.placeInvestigationFloor(50,60);A.equal(hiddenWrites,1);A.equal(styleWrites,2);
});
