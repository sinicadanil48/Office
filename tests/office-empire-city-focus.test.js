const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),THREE=require('three');require('../empire/city-camera');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),clip=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const plots=[{path:2,x:0,z:0,width:9,height:15.5},{path:0,x:24,z:0,width:9,height:15.5},{path:1,x:48,z:0,width:9,height:15.5}],properties=[{id:'hotel',framing:{x:12,z:7,width:4,depth:4,height:3}}];
function fixture(path=2){const canvas=new EventTarget(),camera=new THREE.PerspectiveCamera();Object.assign(canvas,{clientWidth:320,setPointerCapture(){}});let rendered=0,controls=0;const focused=[];
 const c={cityOrbit:null,empireCityPath:path,empireCityBusy:false,cityPropertyPanel:{close(){}},cityHud:{focus:n=>focused.push(n),placeInvestigationFloor(){},placeAtlasEntrance(){}},cityInvestigationFocused:false,cityAtlasFocused:false,cityPropertyFocused:null,cityAtlasLastPosition:'',cancelAtlasWarm(){},towerOverviewGroup:{userData:{empirePlots:plots,cityPropertySites:properties,site:{roadZ:8}}},threeCanvas:canvas,threeCamera:camera,OfficeBuildingFloors:{towerProgress:()=>({built:5})},buildingFloors:[],OfficeEmpireCityCamera:globalThis.OfficeEmpireCityCamera,cityReducedMotion:()=>true,pickCityFloor(){},requestThreeRender(){},investigationPanel:{close(){}},updateCityInvestigationFloor(){},updateCityAtlasEntrance(){},renderBaseCityHud(){rendered++},empireCityControls(){controls++},empireCityReady:()=>true,towerOverviewActive:true,updateTowerOverviewUI(){rendered++;controls++},console};
 vm.runInNewContext(clip('function startCityOrbit(saved=null){','function pickCityFloor(')+clip('function empireCitySelect(path){','function empireRebuildCity('),c);c.startCityOrbit();c.cityOrbit.update(320,568,100);
 const touch=(type,id,x,y)=>canvas.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{button:0,buttons:1,pointerId:id,clientX:x,clientY:y}));
 const centered=point=>Math.hypot(...new THREE.Vector3(...point).project(camera).toArray().slice(0,2))<1e-8;
 return {canvas,camera,c,touch,focused,centered,get rendered(){return rendered},get controls(){return controls}};
}
test('native tower selection survives pinch, rotation, wheel and remains independent of camera preset invalidation',()=>{const f=fixture(),{c,canvas,touch}=f;c.empireCitySelect(0);A.equal(c.empireCityPath,0);c.cityOrbit.update(320,568,200);
 touch('pointerdown',1,120,240);touch('pointerdown',2,200,240);touch('pointermove',1,95,250);touch('pointermove',2,225,230);A.equal(c.empireCityPath,0);A.equal(f.focused.at(-1),'');c.empireCitySelect(1);A.equal(c.empireCityPath,0,'explicit selection cannot change while camera rejects active pointers');touch('pointerup',1,95,250);touch('pointerup',2,225,230);
 canvas.dispatchEvent(Object.assign(new Event('wheel',{cancelable:true}),{deltaY:-300}));A.equal(c.empireCityPath,0);c.empireCitySelect(1);A.equal(c.empireCityPath,1);touch('pointerdown',3,150,240);touch('pointermove',3,170,260);touch('pointerup',3,170,260);A.equal(c.empireCityPath,1);c.empireCitySelect(0);A.equal(c.empireCityPath,0);c.empireCitySelect(2);A.equal(c.empireCityPath,2);A.ok(f.rendered>0);});
test('Home returns to Penthouse even when rebuilding an acquired CIA tower; explicit property focus restores base HUD and manual property behavior stays unchanged',()=>{const f=fixture(0),{c,centered,touch}=f;A.ok(centered([24,5.5,0]));c.cityOrbit.select('home',200);c.cityOrbit.update(320,568,200);A.equal(c.empireCityPath,2);A.ok(centered([0,5.5,0]));A.ok(f.rendered>0);
 c.empireCitySelect(0);A.equal(c.empireCityPath,0);c.cityOrbit.select('property:hotel',300);A.equal(c.empireCityPath,2);A.equal(c.cityPropertyFocused,'hotel');touch('pointerdown',1,150,220);touch('pointermove',1,170,230);touch('pointerup',1,170,230);A.equal(c.empireCityPath,2);A.equal(c.cityPropertyFocused,null);});
test('owned entrance stays independent of projection and never targets another branch',()=>{
 A.match(html,/cityPropertyFocused\|\|path!==empireCityPath\|\|path===2/);
 const door={hidden:true,style:{},getAttribute:()=> 'Enter'};
 const c={document:{querySelector:s=>s.includes('data-door')?door:null},window:{innerHeight:844,visualViewport:{height:844},Telegram:{WebApp:{viewportHeight:700,safeAreaInset:{bottom:32}}}},empireCityPath:0,towerOverviewActive:true,officeEmpireView:null,cityPropertyFocused:null,officeEmpireBridge:{current:{branches:{unlocked:[0]}}}};
 vm.runInNewContext(clip('function empireProjectDoor(){','async function empireCityAction'),c);
 for(const camera of [null,{},new THREE.PerspectiveCamera()]){
  c.threeCamera=camera;c.empireProjectDoor();A.equal(door.hidden,false);A.equal(door.textContent,'Enter ↓');A.equal(door.style.top,'512px');
 }
 c.window.visualViewport.height=600;c.empireProjectDoor();A.equal(door.style.top,'412px');
 c.officeEmpireBridge.current.branches.unlocked=[];c.empireProjectDoor();A.equal(door.hidden,true);
});
test('late empire readiness keeps the base orbit position and ongoing flight, instead of selecting the new home preset',()=>{
 require('../city-camera');const canvas=new EventTarget(),oldCamera=new THREE.PerspectiveCamera(),newCamera=new THREE.PerspectiveCamera();Object.assign(canvas,{clientWidth:320,setPointerCapture(){}});const options={pick(){},onPreset(){},reduced:()=>false,propertySites:properties,onChange(){}};
 const first=globalThis.OfficeCityCamera.create(canvas,oldCamera,{roadZ:8},5,options);first.update(390,844,100);
 first.select('park',100);first.update(390,844,450);const saved=first.snapshot();first.dispose();
 const next=globalThis.OfficeEmpireCityCamera.create(canvas,newCamera,{roadZ:8},5,{...options,empirePlots:plots});A.equal(next.restore(saved),true);next.update(390,844,450);
 A.deepEqual(next.snapshot().position,saved.position);A.deepEqual(next.snapshot().goal,saved.goal);A.deepEqual(next.snapshot().flight,saved.flight);A.ok(oldCamera.position.distanceTo(newCamera.position)<1e-8);next.dispose();
});

test('cold city waits for status and the complete visual bundle, but the loading cover is cancellable and time bounded',async()=>{
 let statusDone,visualDone,events=[],timeout;const c={empireProbeEligible:()=>true,empireProbe:()=>new Promise(r=>statusDone=r),officeEmpireBridge:{enabled:true},empireLoadVisuals:()=>new Promise(r=>visualDone=r),setTimeout:(fn,delay)=>{A.equal(delay,10000);timeout=fn;return 1},clearTimeout:()=>events.push('clear'),console};
 vm.runInNewContext(clip('async function empirePrepareCity(){','function empireMakeBridge()'),c);
 let done=false;const task=c.empirePrepareCity().then(()=>done=true);await Promise.resolve();A.equal(done,false);statusDone();await new Promise(r=>setImmediate(r));A.equal(done,false);visualDone();await task;A.equal(done,true);A.deepEqual(events,['clear']);
 const stalled=c.empirePrepareCity();timeout();await stalled;A.deepEqual(events,['clear','clear']);
 A.match(html,/await empirePrepareCity\(\);\s*if\(cityOpenRequest!==r\)return;\s*cityOpenRequest=null/);
 A.match(html,/empireRebuildCity\(true\)/);A.match(html,/!!c.group.userData.empirePlots\?\.length!==!!empireCityReady\(\)/);
});

test('CIA gate card in RU/UA/EN displays server requirement and changes checklist at 2500 prestige only',()=>{const c={window:{},PrivateEconomyV24:{ciaGate:{prestige:2500,types:3}}};vm.runInNewContext(fs.readFileSync(require.resolve('../empire/ui.js'),'utf8'),c);const api=c.window.OfficeEmpireUI;
 for(const lang of ['ru','uk','en']){let gate={cost:200000000,floor5:true,types:3,prestige:2499,requiredPrestige:2500,requiredTypes:3};let row=api.cityRequirements(lang,0,gate,gate.cost).at(-1);A.match(row.text,/2499\/2500$/);A.equal(row.met,false);gate.prestige=2500;row=api.cityRequirements(lang,0,gate,gate.cost).at(-1);A.match(row.text,/2500\/2500$/);A.equal(row.met,true);A.match(api.cityText(lang,0).requirements,/2500/);}
});
