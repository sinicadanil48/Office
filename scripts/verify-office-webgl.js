// Optional integration test. Install Playwright and set CHROMIUM_PATH for a system browser.
// Inject only the test functions into the local copy. No player session or backend is used.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');

// npm run test:webgl -- --lounge
function loungeScenario(){
 window.__officeIntroClose?.({skipped:true});
 $("officeTutorialSkip")?.click();
 go("floor");sysadminNextBreakAt=Infinity;
 for(let i=0;i<2;i++){
  const result=OfficeBuildingFloors.purchase({floors:buildingFloors,floorLayouts,currentGridSize:gridSize,balance:1e12});
  buildingFloors=state.buildingFloors=result.floors;
  floorLayouts=state.floorLayouts=result.floorLayouts;
 }
 const obj=(type,x,y,rot=0)=>({type,x,y,rot,level:1,id:type+x+y});
 const desks=[obj("desk",1,1),obj("desk",5,4,3)],tv=obj("lounge_tv",4,2.5),dock=obj("lounge_console",4,3);
 floorLayouts[1]=[...desks,obj("lounge_sofa",2,3,1),tv,dock];
 state.doorSetupCompleted=true;switchBuildingFloor(1);stopThreeRenderLoop();
 const samples=[];
 const capture=view=>{
  renderThreeScene();
  const {calls,triangles,frame}=threeRenderer.info.render;
  samples.push({view,calls,triangles,frame,city:towerOverviewActive,dpr:threeRenderer.getPixelRatio()});
 };
 capture("off");
 const visitors=desks.map(d=>threeOfficeControllers.get(d)),[a,b]=visitors;
 let time=performance.now()/1000;
 function until(done){
  for(let n=0;n<800;n++){
   time+=.05;
   officeWithNavPass(()=>visitors.forEach(c=>c.update(.05,time)));
   if(done())return;
  }
  throw Error("lounge timeout "+visitors.map(c=>c.phase));
 }
 function start(c,step){
  c.stationWait=c.socialCooldown=c.timer=300;
  c._loungeCooldown=0;c.stress=55;
  if(!c.tryRestBreak(.05,.25)||c._restSpot.step!==step)throw Error("expected "+step);
 }
 const playing=c=>c.phase==="loungeRest"&&c.character.userData.gamepad;
 start(a,"tv");until(()=>a.character.userData.gamepad);
 const cancelled=a._restSpot.claim;
 a.startReturn();until(()=>a.phase==="working");
 if(a.character.userData.gamepad||cancelled.game.screen.on||OfficeRest.ownsSeat(cancelled))throw Error("interrupted pickup");
 start(a,"tv");until(()=>playing(a));capture("solo");
 start(b,"pad");until(()=>visitors.every(playing));capture("co-op");
 const claims=visitors.map(c=>c._restSpot.claim);
 if(claims[0].index===claims[1].index||claims[0].game.index===claims[1].game.index)throw Error("duplicate seat or pad");
 a.timer=0;until(()=>!a._restSpot);
 if(!claims[1].game.screen.on||!playing(b))throw Error("interrupted remaining player");
 switchBuildingFloor(2);
 if(claims.some(c=>OfficeRest.ownsSeat(c)||c.game.held||c.game.screen.on)||b.character.userData.gamepad)
  throw Error("lounge floor cleanup");
 return {samples,routes:[]};
}

async function scenario(){
 const samples=[],routes=[];
 const capture=view=>{
  stopThreeRenderLoop();
  renderThreeScene();
  const {memory,render}=threeRenderer.info;
  samples.push({view,city:towerOverviewActive,floor:activeFloorId,frame:render.frame,
   calls:render.calls,triangles:render.triangles,geometries:memory.geometries,
   textures:memory.textures,dpr:threeRenderer.getPixelRatio()});
 };
 const obj=(type,x,y,rot=0)=>({type,x,y,rot,level:1,id:type+x+y});
 go('floor');floorPageActive=true;
 // Breakdowns are triggered explicitly below. Keep the memory samples comparable on slow GPUs.
 sysadminNextBreakAt=Infinity;
 window.__officeTutorialReplay();
 for(let i=1;i<=22;i++){
  if($("officeTutorialCount").textContent!=="ШАГ "+i+" / 22")throw Error("guide "+i);
  if($("officeTutorialNext").hidden||$("officeTutorialNext").disabled)throw Error("guide action "+i);
  $("officeTutorialNext").click();
 }
 if($("officeTutorial").classList.contains("show"))throw Error("guide completion");
 openTowerBattleMode();
 if($("towerBattleMode").classList.contains("show"))throw Error("garage battle lock");
 state.balance=1e7;
 if(buildBuildingFloor()||activeFloorId!==0||state.balance!==1e7)throw Error("stage III lock");
 window.officeOpenOffers();
 if(!$("page-tasks").classList.contains("active")||!$("page-tasks").contains($("businessOffers")))throw Error("tasks");
 go("floor");
 // Exercise actual controllers, both HUD labels and one second of game ticks.
 state.layout=[1,2,3,4].map(x=>obj("desk",x,1));
 rebuildThreeScene();
 for(const c of threeOfficeControllers.values())c.energy=20;
 for(const [type,def] of Object.entries(window.OfficeEconomyConfig.OBJECT_ECONOMICS)){
  if(TYPES[type]?.base!==def.baseIncome)throw Error("Catalog mismatch: "+type);
 }
 const rates=floorObjectRates(currentLayout());
 if(rates.size!==4||[...rates.values()].some(rate=>rate!==5))throw Error("Desk rate mismatch");
 last=performance.now();lastIncomeRecalcAt=0;
 const before=state.balance;
 for(let i=0;i<4;i++){clearTimeout(gameFrameId);tick(last+250);}
 if(state.balance-before!==20||$("income").textContent!=="$20"||$("cabIncome").textContent!=="$20")
  throw Error("Garage income "+(state.balance-before)+" / "+$("income").textContent+" / "+$("cabIncome").textContent);
 last=performance.now();
 $("officeGrowthSkip").click();
 // Only replace the transport in this isolated page. No impressions or player accounts.

 window.__officePlayerReady=true;window.__officeCloudRestorePending=false;
 const timers={};
 Object.defineProperties(ads,{ready:{value:true},remaining:{value:8}});
 ads.left=key=>timers[key]||0;
 ads.showRewardedAd=async key=>{timers[key]=key==="turbo"?60:300;};
 const normal=dealQuote(deals.normalize(state.clicker)).normal;
 dropAt=0;updateBonusDrop();if(bonusDrop.hidden)throw Error("missing capsule");await bonusDrop.onclick();
 if(dealQuote(deals.normalize(state.clicker)).normal!==normal*2)throw Error("turbo");
 dropAt=0;updateBonusDrop();await bonusDrop.onclick();
 const base=state.balance;
 last=performance.now();
 for(let i=0;i<4;i++){clearTimeout(gameFrameId);tick(last+250);}
 if(state.balance-base!==30||cachedGameIncome!==20||$("income").textContent!=="$30")throw Error("profit boost");
 timers.turbo=timers.profit=0;
 if(dealQuote(deals.normalize(state.clicker)).normal!==normal||profitFactor()!==1)throw Error("boost expiry");
 state.balance=900;
 if(!offerShortfall(1000,()=>1000))throw Error("gap");
 state.balance+=5;
 $("gapAd").click();await Promise.resolve();
 if(state.balance!==1000||offerShortfall(1500,()=>1500))throw Error("gap amount");
 offlineReward=offlineGrossReward=25;refreshAdUI();
 await $("offlineDouble").onclick();
 if(state.balance!==1050||offlineReward!==0)throw Error("offline x2");
 state.balance=1e7;
 const oldConfirm=window.confirm;
 try{
  window.confirm=()=>true;
  for(let rot=0;rot<4;rot++){
   const desk=obj("desk",2,2,rot);
   state.layout=[desk,obj("desk",1,1)];rebuildThreeScene();
   sysadminSetBroken(desk,true);renderThreeScene();
   $("officeRepairCoachClose").click();
   const pin=repairPins.get(desk),rect=pin?.getBoundingClientRect();
   if(repairPins.size!==1||!rect?.width||rect.bottom<0||rect.top>innerHeight)throw Error("repair marker "+JSON.stringify([rot,repairPins.size,rect,pin?.hidden,pin?.style.transform,document.body.className,threeWorkerGroups.get(desk)?.userData.isBroken,threeWidth,threeHeight]));
   const cash=state.balance;
   pin.click();
   if(sysadminIsBroken(desk)||pin.isConnected||state.balance!==cash-150)throw Error("manual repair "+rot);
  }
 }finally{window.confirm=oldConfirm}
 const [first,second]=state.layout;
 sysadminSetBroken(first,true);sysadminSetBroken(second,true);
 if($("repairCoachAd").hidden)throw Error("missing repair");
 await $("repairCoachAd").onclick();
 if(sysadminIsBroken(first)||sysadminIsBroken(second)||repairPins.size)throw Error("repair all");
 sysadminNextBreakAt=Infinity;
 state.layout=[obj('desk',1,1),obj('coffee',3,1)];
 rebuildThreeScene();resizeThree();capture('garage');
 for(let i=0;i<2;i++){
  const result=OfficeBuildingFloors.purchase({floors:buildingFloors,floorLayouts,currentGridSize:gridSize,balance:1e12});
  buildingFloors=state.buildingFloors=result.floors;
  floorLayouts=state.floorLayouts=result.floorLayouts;
 }
 floorLayouts[1]=[obj('desk',1,1),obj('meeting',3,1),obj('sysadmin',1,4),obj('coffee',4,4)];
 floorLayouts[2]=[obj('ceo',2,3),obj('server',4,2),obj('security',1,1)];
 state.doorSetupCompleted=true;
 focusEmployeeDesk({focusStaff:"desk11",focusKind:"office",focusFloor:"1"});
 if(activeFloorId!==1)throw Error("focus floor");
 const admin=sysadminControllers.get(floorLayouts[1][2]),pc=floorLayouts[1][0];
 pc.level=6;sysadminSetBroken(pc,true);
 if(!$("repairCoachAd").hidden||canOfferRepair())throw Error("repair with admin");
 if(admin?.chooseBroken()!==pc)throw Error("high level repair");
 renderThreeScene();
 if(!repairPins.has(pc))throw Error("office marker");
 switchBuildingFloor(2);
 if(repairPins.size)throw Error("stale marker");
 switchBuildingFloor(1);renderThreeScene();
 if(!repairPins.has(pc))throw Error("missing restored marker");
 sysadminSetBroken(pc,false);pc.level=1;
 if(repairPins.size)throw Error("marker after repair");
 activeVip={x:1,y:1,expires:Date.now()+15000};updateVipHint();
 if(vipHint.hidden||!vipHint.textContent.includes("VIP"))throw Error("VIP timer");
 updateVip3DMarker(1);
 const hint=vipHint.getBoundingClientRect();
 const navBottom=Math.max(...["topHud","officeTools","officeLift"].map(id=>$(id).getBoundingClientRect().bottom));
 if(!navBottom||hint.top<navBottom||hint.height>=48||hint.width>270)throw Error("VIP layout "+JSON.stringify([hint,navBottom]));
 const badge=threeVipMarker;
 if(badge?.parent.userData.object!==pc||!badge.userData.glow.isPointLight||!badge.userData.textSprite.isSprite||badge.children.some(c=>c.isMesh))throw Error("VIP desk");
 activeVip.expires=Date.now()-1;updateVipHint();updateVip3DMarker(2);
 if(!vipHint.hidden||threeVipMarker||badge.parent)throw Error("VIP cleanup");
 activeVip=null;
 const open=$("boardOpen").getBoundingClientRect();
 if(!open.width||open.left<$("officeRankOpen").getBoundingClientRect().right||open.right>$("officeLift").getBoundingClientRect().left)throw Error("Board launcher "+JSON.stringify(open));
 await $("boardOpen").onclick();
 if(!$("boardCard").open||!$("bpSerial").textContent.includes("ПРЕВЬЮ"))throw Error("Board preview");
 $("boardClose").click();
 let membership={number:10001,joined:new Date().toISOString(),deadline:performance.now()+86400000,until:new Date(Date.now()+86400000).toISOString()};
 Object.defineProperty(ads,"member",{get:()=>membership});
 refreshAdUI();
 if(!document.body.classList.contains("bp-active")||!threeWorkerGroups.get(pc)?.userData.character?.userData.boardSuit)throw Error("Board uniform");
 if(companyDynamicObjectCost("desk")!==regularObjectCost("desk")||companyDynamicObjectCost("plant_palm")!==Math.ceil(regularObjectCost("plant_palm")*.9))throw Error("Board prices");
 await $("boardOpen").onclick();
 if(!$("bpSerial").textContent.includes("10001"))throw Error("Board membership");
 $("boardClose").click();
 stopCameraMotion();switchBuildingFloor(2);
 for(let i=0;i<3;i++){
  switchBuildingFloor(1);capture('office');
  openTowerOverview();capture('city');
  if(!towerOverviewGroup.getObjectByName("BoardHelicopter"))throw Error("Board roof");
  closeTowerOverview();
  openTowerBattleMode();
  const battleButton=document.querySelector(".battle-nav-btn");
  if(!battleButton.classList.contains("active")||!towerBattlePreviewController||
     $("towerBattleMode").offsetHeight!==innerHeight)throw Error("battle lobby");
  await new Promise(resolve=>requestAnimationFrame(resolve));
  closeTowerBattleMode();
  if(battleButton.classList.contains("active")||!document.querySelector('.nav-btn[data-page="floor"].active')||
     towerBattlePreviewController||towerBattleArenaController||towerBattleSearchInterval||
     towerBattleLaunchTimer||$("app").inert)throw Error("battle cleanup");
  capture('back');
  switchBuildingFloor(2);capture('second');
 }
 switchBuildingFloor(1);stopThreeRenderLoop();
 membership=null;refreshAdUI();
 if(document.body.classList.contains("bp-active")||threeWorkerGroups.get(pc)?.userData.character?.userData.boardSuit)throw Error("Board expiry");
 for(const type of ['coffee','watercooler','foodmachine'])for(let rot=0;rot<4;rot++){
  const desk=obj('desk',1,2);
  state.layout=[desk,obj(type,4,2,rot)];rebuildThreeScene();
  const c=threeOfficeControllers.get(desk),machine=threeFurnitureGroup.children.find(g=>g.userData.object?.type===type);
  c.stationWait=999;c.socialCooldown=999;
  if(type==='coffee')c.queueForCoffee(machine);else c.beginNeed(type);
  const phases=new Set(),base=performance.now()/1000;
  for(let i=0;i<1200;i++){
   c.update(.033,base+.033*i);phases.add(c.phase);
   if(c.phase==='working')break;
  }
  routes.push({type,rot,phases:[...phases],error:c.character.position.distanceTo(c.deskGroup.userData.seatLocalPos)});
 }
 floorLayouts[activeFloorId]=Object.keys(stationUniforms).map((type,i)=>obj(type,(i%3)*2,Math.floor(i/3)));
 state.layout=floorLayouts[activeFloorId];threeSceneSignature="";rebuildThreeScene();renderThreeScene();
 if(threeBranchStaffModels.length!==14)throw Error("operators "+threeBranchStaffModels.length);
 switchBuildingFloor(1);
 activeVip={x:1,y:1,expires:Date.now()+15000};
 const prestigeBefore=state.prestige;
 await $("vipDouble").onclick();
 if(activeVip||state.prestige-prestigeBefore!==OfficeEconomyConfig.VIP_CONFIG.prestigeReward*2)throw Error("VIP x2");
 return {samples,routes};
}

async function run(){
 const lounge=process.argv.includes('--lounge');
 const root=path.resolve(__dirname,'..');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:lounge,hasTouch:lounge});
  const errors=[];
  page.on('console',message=>{
   if(message.text().includes("is not a property of THREE."))errors.push(message.text());
  });
  page.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('const $=id=>document.getElementById(id);',
   match=>match+'\nwindow.verifyOffice='+(lounge?loungeScenario:scenario).toString()+';');
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.pathname.endsWith('/three.min.js'))return route.fulfill({path:path.join(path.dirname(require.resolve('three')),'three.min.js')});
   if(url.origin!=='http://local.test')return route.abort();
   if(url.pathname==='/index.html')return route.fulfill({contentType:'text/html',body:html});
   if(!/^\/[\w.-]+\.(js|css)$/.test(url.pathname))return route.abort();
   return route.fulfill({path:path.join(root,url.pathname)});
  });
  await page.goto('http://local.test/index.html',{timeout:120000,waitUntil:'domcontentloaded'});
  if(lounge)await page.waitForFunction(()=>window.__officePlayerReady,null,{timeout:180000});
  const {samples,routes}=await page.evaluate(()=>window.verifyOffice());
  console.table(samples);console.table(routes);
  assert.deepEqual(errors,[]);
  for(const [i,s] of samples.entries()){
   assert.ok(s.calls>0&&s.triangles>0&&s.dpr<=2);
   assert.equal(s.city,s.view==='city');
   if(i)assert.ok(s.frame>samples[i-1].frame);
   if(i>=5)for(const key of ['geometries','textures'])assert.ok(s[key]<=samples[i-4][key],s.view+' '+key);
  }
  for(const r of routes){
   assert.ok(r.phases.includes(r.type==='coffee'?'drinking':'needPause'));
   assert.equal(r.phases.at(-1),'working');assert.ok(r.error<1e-5);
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
