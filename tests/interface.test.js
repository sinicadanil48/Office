const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const floorSource = fs.readFileSync(path.join(__dirname, "..", "building-floors.js"), "utf8");
const introSource = fs.readFileSync(path.join(__dirname, "..", "IntroCutscene.js"), "utf8");

const required = [
  'id="navMoreButton"',
  'id="navMoreMenu"',
  'class="nav-btn active" data-page="floor"',
  'id="devMapZones"',
  'id="devMapProgressBar"',
  'id="devMapProgressTitle"',
  'function developmentRenderMap()',
  'function developmentRenderDetail()',
  'function setNavMore(open)',
  'function rebuildPhysicalFloorStack()',
  'moveGrid.userData.subcellStep=.5',
  'const isValidPlacement=!!placeValid&&!!canPay;',
  'accept.disabled=!isValidPlacement',
  'grid.wallIntersectsDoorBuffer',
  'glass_partition_1',
  'glass_partition_2',
  'glass_wall_door',
  'wall_partition_small',
  'function wallSegmentLength(',
  'if(a.sysadminRepairRequested){m.classList.remove("show");return;}',
  'function sysadminCenterDoorRoute(route,ignore=[],snapshot=null)',
  'sysadminCenterDoorRoute(route,ign,this.collisionSnapshot)',
  'id="devFloorProgress"',
  'function resetCorporateProgressState()',
  'function isLegacyBrokenResetSnapshot(snapshot)',
  'function cleanLegacyBrokenResetSnapshot(snapshot={})',
  'if(decoded.progressResetAt)resetCorporateProgressState();',
  'isLegacyBrokenResetSnapshot(decoded)?cleanLegacyBrokenResetSnapshot(decoded):decoded',
  'floorLayouts={0:[]}',
  'Object.defineProperty(state,"layout"',
  'function cyberSecurityFacilityExists()',
  'if(!cyberSecurityFacilityExists())',
  'function officeIncidentEligible(){return window.OfficeGameEvents?',
  'function activeFloorPlacedEntries()',
  'OfficeGameEvents.eligibleIncidents(OFFICE_INCIDENTS,activeFloorPlacedEntries())',
  'function cyberSecurityLevel(){return window.OfficeGameEvents?.cyberSecurityLevel(companyPlacedEntries())||0;}',
  'companyPlacedEntries().map(entry=>entry.object).filter(o=>o.type==="desk"&&!cyberDeskBlocked(o))',
  'function spawnVip(){if(activeVip&&Date.now()>activeVip.expires)activeVip=null;',
  'if(eligible.length){const o=eligible[Math.floor(Math.random()*eligible.length)];',
  'if(candidates.length){const chosen=candidates[Math.floor(Math.random()*candidates.length)];',

  'function officeIncidentTick()',
  'class="elevator-shell"',
  'id="buildingFloorNumber"',
  'id="buildingFloorLabel"',
  'function animateElevatorFloorChange(direction)',
  'width:112px!important',
  'elevatorDigitRise',
  'office-events.js',
  'ЭТАЖЕЙ БАШНИ: "+towerProgress.built+" / "+towerProgress.max',
  'switchBuildingFloor(id)',
  'ЭТАЖЕЙ БАШНИ: "+towerProgress.built+" / "+towerProgress.max',
  'function wallDoorZoneCells(o){const grid=getOfficeSubGrid();return grid?grid.wallDoorBufferRects(o):[];}',
  'copy.opacity=.13',

  'const UPPER_FLOOR_WORLD_OFFSET=-2',
  'function activeFloorWorldOffset()',
  'threeRoot.position.set(activeFloorWorldOffset(),0,activeFloorWorldOffset())',
  'threeRoot.worldToLocal(threeHit)',
  'Math.round((pos.x-floorOffset)/step)',
  'Math.round((p.x-activeFloorWorldOffset())/step)',
  'state.viewing||!floorPageActive||buildPreviewState?"none":"flex"',
  'function updateLiveBalanceDisplay()',
  'balance-live-fraction',
  'function developmentCenter(animate=true)',
  'developmentCenter(true)',
  'threeCamera.position.set(11.5,Math.max(18,count*2.8+5.4),14.5)'
];
for (const token of required) {
  assert.ok(html.includes(token), "Missing interface contract: " + token);
}
assert.ok(!html.includes('box(level,7.48,.06,.12,frame,0,.12,3.72)'), "The unconditional front beam should be removed");
assert.ok(html.includes('status==="available"?"available"'), "Development dependencies should expose available paths");
assert.ok(!html.includes('towerBuildOverview(true);threeBuildingStackSignature=signature;'), "The normal office scene must not draw a duplicate building stack");
assert.ok(!html.includes('soil.position.set(-UPPER_FLOOR_WORLD_OFFSET,-1.32,-UPPER_FLOOR_WORLD_OFFSET)'), "Upper-floor mode must not add basement soil columns");
assert.ok(!html.includes('createSoilTexture('), "Soil texture generator must be removed");
assert.ok(!html.includes('createBasementEarthCutaway('), "Basement earth/grass generator must be removed");
assert.ok(!html.includes('basementEarth'), "No office scene lifecycle may retain a basement earth group");
assert.ok(!html.includes('upperFloorSoilGroup'), "No physical floor stack may retain copied soil groups");
assert.ok(!html.includes('copy.opacity=.12'), "Tower overview must not add a displaced basement earth cutaway");
assert.ok(html.includes('developmentCenter(true);});'), "Tapping the development detail card must refocus the selected node");
assert.ok(html.includes('id="navMoreButton"') && html.includes('office-live-hud-and-tab-design'), "The compact command deck and tab styles must be present");
const towerStart = html.indexOf("function towerBuildOverview(");
const towerEnd = html.indexOf("\nfunction rebuildPhysicalFloorStack()", towerStart);
assert.ok(towerStart >= 0 && towerEnd > towerStart, "Tower overview renderer must remain a distinct block");
const towerSource = html.slice(towerStart, towerEnd);
assert.ok(towerSource.includes("floorGroups=[]") && towerSource.includes("FLOOR_SPACING=2.55"), "Tower levels must use taller architectural floor spacing");
assert.ok(towerSource.includes("TOWER_CELL=.9") && towerSource.includes("floorSizeFor=floor=>Math.max(5,Number(floor?.gridSize)||5)*TOWER_CELL"), "Tower floor footprints must scale from each real grid size");
assert.ok(towerSource.includes("FLOOR_WALL_HEIGHT=2.32"), "Tower facade height must be increased for the skyscraper proportions");
assert.ok(towerSource.includes("createTowerLayoutModel(level,o)"), "Tower overview must use the shared office furniture renderer");
assert.ok(towerSource.includes("const buildTowerFloor=") && towerSource.includes("const buildPenthouseRoof=") && towerSource.includes("const buildTowerLandscape="), "Tower floor, roof and landscape must be generated by separate functions");
assert.ok(towerSource.includes("makeTowerShop") && towerSource.includes("addTowerCar"), "Tower must include storefronts and animated traffic");
assert.ok(towerSource.includes("roofSize") && towerSource.includes("helipad") && towerSource.includes("antennaTip"), "Final penthouse must include a roof, helipad and spire");
assert.ok(towerSource.includes("if(topId===5)") && towerSource.includes("if(topId<5)"), "The temporary roof must cap floors 01–04 and the helipad must wait for floor 05");
assert.ok(!towerSource.includes("if(!mainStack&&floors.some(floor=>Number(floor.id)===4))"), "Floor 04 must not receive the penthouse antenna");
assert.ok(towerSource.includes("floorId===1") && towerSource.includes("floorId===2") && towerSource.includes("floorId===3"), "Tower overview facades must use distinct window profiles by floor");
assert.ok(html.includes("grid-template-columns:32px minmax(0,1fr)!important") && html.includes("overflow:hidden!important"), "Elevator contents must remain inside the responsive rail");
assert.ok(towerSource.includes("labelZ=maxFloorSize/2+1.05"), "Floor labels must share one aligned facade axis");
assert.ok(html.includes('pointer-events:none!important;touch-action:none'), "Tower UI overlay must let gestures reach the 3D canvas");
assert.ok(html.includes('canvas.addEventListener("pointerdown",e=>'), "Tower orbit gestures must be captured on the 3D canvas");
assert.ok(html.includes('moveByScreen(dx,dy)'), "Tower view must support actual panning");
assert.ok(html.includes('data-pan="left"') && html.includes('data-pan="right"'), "Tower view must expose directional pan controls");
assert.ok(html.includes('towerOrbitPanY=0'), "Tower camera target must support vertical panning");
assert.ok(html.includes('hasUpperFloors=OfficeBuildingFloors.towerProgress(buildingFloors).built>0') && html.includes('switcher.style.setProperty("display",hasUpperFloors&&!state.viewing&&floorPageActive?"flex":"none","important")'), "Elevator must appear on the garage as soon as an upper floor exists");
assert.ok(html.includes(".elevator-up") && html.includes(".elevator-down") && html.includes(".elevator-digit"), "Elevator up/down buttons and floor display must have distinct styles");
assert.ok(html.includes('office-dark-tabs-navigation-20261207') && html.includes('.modal-page{background:rgba(10,18,31,.97)!important'), "Navigation and tab interiors must use the dark theme");
assert.ok(html.includes('dev-map-toolbar{top:calc(env(safe-area-inset-top,0px) + 76px)!important'), "Development map toolbar must sit higher");

const towerControllerStart = html.indexOf("// Tower interaction controller shares the application IIFE");
const threeCanvasDeclaration = html.indexOf("const threeCanvas=");
const threeCanvasScriptStart = html.lastIndexOf("<script", threeCanvasDeclaration);
const threeCanvasScriptEnd = html.indexOf("</script>", threeCanvasDeclaration);
assert.ok(threeCanvasDeclaration >= 0 && threeCanvasScriptStart >= 0 && threeCanvasScriptEnd > threeCanvasDeclaration, "Main 3D application script must exist");
assert.ok(towerControllerStart > threeCanvasDeclaration && towerControllerStart > threeCanvasScriptStart && towerControllerStart < threeCanvasScriptEnd, "Tower controller must initialize after threeCanvas inside the same app IIFE");
assert.ok(!html.includes('<script id="office-main-tower-controls-20261207">'), "Tower controller must not be isolated from private scene state");


assert.ok(html.includes('id="office-round-5-ui-geometry-fixes-20261209"'), "Final UI override must remain present");
assert.ok(html.includes('id="office-location-architecture-20261210"') && html.includes('bottom:0!important;') && html.lastIndexOf('id="office-location-architecture-20261210"')>html.indexOf("</head>"), "Bottom navigation must be anchored to the viewport bottom in the final stylesheet");
assert.ok(!html.includes('.bottom-nav{position:relative!important;margin:0 11px 7px!important;'), "No later rule may move the tab bar back into document flow");
assert.ok(html.includes('parent.userData.wallHeight=Number(wallH)||2.32'), "Office facade helpers must receive the real wall height");
assert.ok(html.includes('innerBottom=frameBottom+.055,innerHeight=Math.max(.08,frameHeight-.11)') && html.includes('place(frameBottom,zWall?-.005:.005,w,frameHeight,depth,frame)') && html.includes('place(innerBottom,.042,w-.12,innerHeight,.018,glass)'), "Architectural window frame and glazing must use bottom-edge Y coordinates");
assert.ok(html.includes('activeFloorId!==highestBuiltFloorId') && html.includes('activeId===highestBuiltFloorId'), "Lift and upper-floor preview must use the final built floor ID, not array length");
assert.ok(!towerSource.includes('podiumSize=maxFloorSize+.42') && towerSource.includes('towerFoundationSize=firstTowerSize+.42'), "The tower must have its own footprint-sized foundation and must not use the garage as a podium");
assert.ok(html.includes('OfficeBuildingFloors.towerProgress(buildingFloors)') && html.includes('ЭТАЖЕЙ БАШНИ: "+progress.built+" / "+progress.max'), "Office HUD and tower overview must use the same office-floor progress counter");
assert.ok(towerSource.includes('overviewMode==="garage"?[garageFloor]:OfficeBuildingFloors.towerFloors(allFloors)'), "Garage and tower overviews must render independent floor collections");
assert.ok(towerSource.includes('towerFoundationSize=firstTowerSize+.42') && !towerSource.includes('podiumSize=maxFloorSize+.42'), "Tower foundation must be independent from the Garage podium");
assert.ok(towerSource.includes("const garageBayCount=4") && towerSource.includes("ownGarageBay=1") && towerSource.includes("const bayHeight=1.38") && towerSource.includes("НАШ БОКС"), "Garage overview must render a scaled four-unit co-op and mark the player's box");
assert.ok(towerSource.includes("const compactGarageSite=isGarageOverview&&Number(floor.id)===0") && towerSource.includes("baseDepth=compactGarageSite?2.34") && towerSource.includes("finishDepth=compactGarageSite?2.16"), "Garage co-op must sit on a compact footprint instead of a full 5×5 concrete platform");
assert.ok(!towerSource.includes("floorSize+.48,.18,floorSize+.48,garageRoof"), "Garage overview must not render a monolithic roof slab");
assert.ok(towerSource.includes("if(!(isGarageOverview&&Number(floor.id)===0))layout.forEach"), "Garage cooperative overview must not scatter the full starter-office layout across neighbouring boxes");
assert.ok(towerSource.includes('if(topId<5)') && towerSource.includes('if(topId===5)'), "Tower floors 01–04 must receive a service roof and floor 05 the VIP roof");
assert.ok(html.includes('function setTowerOverviewMode(mode)') && !html.includes('id="towerOverviewModeToggle"') && html.includes('function openGarageOverview()'), "A purchased tower must not expose a Garage return toggle");
assert.ok(html.includes("function closeTowerOverview()") && html.includes("towerOverviewPrevious=null"), "Closing the building overview must restore the office scene and clear overview state");
assert.ok(html.includes('towerOverviewLaunchButton.addEventListener("click"'), "The Garage/Tower overview must have a real HUD launch handler");
assert.ok(html.includes('OfficeBuildingFloors.canVisitFloor(buildingFloors,id)') && html.includes('minFloor=OfficeBuildingFloors.towerProgress(buildingFloors).built>0?1:0') && html.includes('target>maxFloor'), "The elevator must use the purchased floor range and start at floor 01");
assert.ok(html.includes('button.hidden=retiredGarage') && floorSource.includes('delete layouts[0]') && floorSource.includes('delete nextLayouts[0]'), "Garage data and its developer shortcut are retired after the first purchase");
assert.ok(html.includes('towerOverviewMode=progress.built>0?"tower":"garage"') && html.includes('if(!mainStack&&OfficeBuildingFloors.towerProgress(buildingFloors).built>0)overviewMode="tower"'), "The tower overview never renders or switches back to the Garage after floor 01");
assert.ok(html.includes('axis==="z"?-.11:center,axis==="z"?len+.22:.22,height') && html.includes('w.center,w.bottom,offset,w.width,w.height,.045,glass'), "Office wall sections and window glass use bottom-edge Y coordinates");
assert.ok(html.includes('rail(w.center,w.bottom+.025,w.width') && !html.includes('rail(w.center-w.width/2,w.bottom+.025,w.width'), "Window horizontal rails are centred over the opening");
assert.ok(html.includes('opacity:.35,depthWrite:false,side:THREE.DoubleSide,clearcoat:.7'), "Floors 01–03 use visible translucent glazing");
assert.ok(html.includes('Left-side utility cabinet is now shallow and wall-mounted') && html.includes('Flush service panel on the same side wall') && !html.includes('Shelving with books and storage boxes'), "Garage storage must stay flush to the side wall without exposed shelves or a blocked aisle");
assert.ok(!html.includes('Car with wheels and the bright-blue cloth cover') && !html.includes('const carBody=makeMat(0x276d85'), "The Garage must not spawn the old covered or blue display cars");
assert.ok(html.includes('function garageDoorOpeningWidth(n)') && html.includes('const width=garageDoorOpeningWidth(n),height=Math.max(.2,Math.min(Number(wallH)||1.2,1.2)),x=n/2'), "Garage door and wall opening must share one portal width and the office wall height");
const garageDoorFunction=html.match(/function addGarageRollerDoor\(parent,n,wallH=1\.2\)\{([\s\S]*?)\n\}/)?.[1]||"";
assert.ok(/warm\s*=\s*mat\(0xd9b16a/.test(garageDoorFunction), "Garage roller door must declare its warm accent material in local scope");
 assert.ok(garageDoorFunction.includes('const z=-.11,jamb=.22,clearWidth=Math.max(.2,width-jamb*2)') && garageDoorFunction.includes('boxMesh(parent,x,0,z,clearWidth,height-.075,.22,panel)') && !garageDoorFunction.includes('wallFaceZ'), "Garage shutter keeps its original in-opening position and backing panel meets the top rail without overlap");
 assert.ok(!garageDoorFunction.includes('accent=mat') && !garageDoorFunction.includes('boxMesh(parent,x-clearWidth*.27,.17,z+.058'), "The turquoise decorative bar must be absent from the garage shutter");
 assert.ok(garageDoorFunction.includes('leafW,height-.13,.018,panelInset') && garageDoorFunction.includes('.018,height-.13,.018,frame'), "Garage shutter inset leaves and separators must stop below the upper trim to avoid colour overlap");
assert.ok(garageDoorFunction.includes('z+.122,leafW,height-.13,.018,panelInset') && garageDoorFunction.includes('z+.135,glassW,glassH,.012,glass'), "Garage shutter face details must sit in front of the backing panel and remain visible");
 assert.ok(!html.includes('back(n/2,wallH-.075,.12,n-.46,.035,.045,light)') && !html.includes('side(.12,wallH-.075,n/2,.045,.035,n-.46,light)'), "The separate turquoise garage wall rail must be removed independently of the roller shutter");
 assert.ok(html.includes('corner=wallThickness') && html.includes('left+corner') && html.includes('n+corner-right'), "Garage front wall must reach the foundation's outer edges and join the corner");
 assert.ok(html.includes('add(n/2,n+wallThickness*2,0,wallH)'), "Garage side wall must run to the opposite foundation edge, forming a continuous L corner");
assert.ok(html.includes('const cabX=.25,cabY=.35,cabZ=1.75,cabW=1.5,cabH=.76,cabD=.5') && html.includes('box(cabX,cabY,cabZ,cabD,cabH,cabW,graphite)') && html.includes('return{x:0,y:1,w:.5,h:1.5};') && html.includes('garageCabinetZoneIntersects(candidate)'), "Garage storage must sit flush into the floor, occupy exactly three 0.5 m sub-grid cells, and reserve those cells from placement");
 assert.ok(html.includes("#room{touch-action:none!important;pointer-events:auto!important;user-select:none;-webkit-user-select:none}"), "The room input surface must receive touch pointer events and disable browser panning");
assert.ok(html.includes('const canvas=ui,pointers=new Map();let gesture=null;'), "Tower overview gestures must attach to the visible interactive overlay, not the pointer-events-none WebGL canvas");
assert.ok(html.includes('function placementEntranceClear(x,y,w,h){const side=state.entranceDoorSide;if(activeFloorId===0||!side)return true;'), "Basement garage cells must not inherit the office entrance no-build lane");
assert.ok(!html.includes('box(bayX,.012,safeN*.50,bayW,.012,.018,concreteMark)') && !html.includes('const concreteMark=make(0xe2e7e4'), "Garage floor must not render the former white centre stripe");
 assert.ok(html.includes('!furniturePlacementKeepsDeskAccess(p.type,p.x,p.y,p.rot,p.movingObject||null)'), "Every furniture placement must preserve access paths to existing employee desks");
assert.ok(html.includes('const debrisSize=Math.min(1.5,safeN*.30') && html.includes('const boxOne=box(debrisX-.25,.105,debrisZ-.20,.58,.48,.54,cartonA)') && html.includes('const bagOne=sphereMesh'), "Garage car is replaced by a compact pile of boxes and rubbish in the far corner");
assert.ok(html.includes('function garageDebrisReservedZone(n=currentGridSize())') && html.includes('workerClearance=.05') && html.includes('const size=debrisSize+workerClearance') && html.includes('garageDebrisZoneIntersects(candidate)') && html.includes('garageDebrisZoneIntersects(wallSegmentRect(candidate))'), "Furniture and partitions must reserve only the rubbish footprint plus a thin collision margin, not an extra 0.5 m cell");
assert.ok(!html.includes('const vehicleWidth=1.32,vehicleLength=2.20,vehicleHeight=.70') && !html.includes('const carBody=makeMat(0x276d85'), "No vehicle model remains in the starter Garage");
assert.ok(!html.includes('ГАРАЖ · отдельное здание · стартовый подвал закрыт после покупки этажа 01'), "The retired Garage must not remain selectable in the tower overview");
const garageLandscapeStart=towerSource.indexOf('if(overviewMode==="garage"){');
const garageLandscapeEnd=towerSource.indexOf('const siteWidth=maxFloorSize+7.2',garageLandscapeStart);
const garageLandscapeSource=towerSource.slice(garageLandscapeStart,garageLandscapeEnd);
assert.ok(garageLandscapeStart>=0 && garageLandscapeEnd>garageLandscapeStart && !garageLandscapeSource.includes("addTowerCar") && !garageLandscapeSource.includes("makeTowerShop"), "Garage exterior must use its own quiet driveway without traffic or storefront clutter");
assert.ok(html.includes('hasOfficeFloors=officeFloorCount>0') && html.includes('textContent=hasOfficeFloors?"🏙 Башня":"🚗 Гараж"'), "The HUD overview button must unlock the Tower only after floor 01 is purchased");
assert.ok(html.includes('.bottom-nav .nav-btn .ni svg') && html.includes('text-overflow:clip!important'), "Bottom navigation icons and full elevator labels must remain visible");

assert.ok(html.includes('function showNotice(msg){const n=$("notice");if(!n)return false;const text=String(msg??"").trim();') && html.includes('color:#eafff6!important') && html.includes('if(!text){n.textContent="";n.classList.remove("show")'), "Success banners must render readable text and never display an empty notice");
assert.ok(html.includes('function sysadminNotify(msg,success=false)') && html.includes('КОМПЬЮТЕР ВОССТАНОВЛЕН') && html.includes('showNotice("ЗАДАЧА ВЫПОЛНЕНА · "+successMessage)'), "Manual, automatic and incident computer repairs must show a readable completion notice");
assert.ok(html.includes('<script src="./IntroCutscene.js?v=20261211-epic-cinematic-v7"></script>') && introSource.includes("const DURATION = 42000;") && introSource.includes("this.buildMarketBattle()") && introSource.includes("this.buildTower()"), "New players must see the cache-busted standalone 42-second Three.js cinematic for the corporate progression");
assert.ok(html.includes('window.__officeIntroInit=function()') && html.includes('introSeen:"+id') && html.includes('if(window.__officePlayerReady)requestAnimationFrame(()=>window.__officeIntroInit?.())'), "The cinematic must run only after save restoration and be tracked per player account");
assert.ok(html.includes('const INTRO_VERSION="2026-12-10-garage-tower-cutscene-v10"') && html.includes('localStorage.getItem(seenKey(id))==="1"'), "The corrected intro version must not be suppressed by flags written by the failed fallback version");
assert.ok(html.includes('if(forceIntro||pending||!hasSeen(id))') && html.includes('url.searchParams.get("intro")!=="1"') && html.includes('url.searchParams.delete("intro")') && html.includes('localStorage.removeItem(seenKey(id))'), "Existing saves must see the corrected intro once, one-shot ?intro=1 replay must bypass the seen flag, and a progress reset must replay it");
assert.ok(introSource.includes("showFallback(error, code") && introSource.includes("activating self-contained 3D recovery montage") && introSource.includes("this.buildSafeScene(error)"), "A failed primary scene build must launch the self-contained 3D recovery montage instead of only showing a static title card");
assert.ok(introSource.includes("INTRO_WEBGL_UNAVAILABLE") && introSource.includes("INTRO_RECOVERY_FAILED") && introSource.includes("showFatalDiagnostics"), "A failed recovery must expose a stable error code and the primary plus recovery error details");
assert.ok(introSource.includes("this.reducedMotion ? this.garageCameraFixedPosition : followPosition") && introSource.includes("this.applyReducedMotionCamera") && !introSource.includes("this.startedAt -= DURATION - 1"), "Reduced-motion mode must preserve the garage and tower scenes rather than skipping the cinematic");
const introRecoveryStart=introSource.indexOf("showFallback(error, code");
const introRecoveryEnd=introSource.indexOf("saveSceneState()",introRecoveryStart);
const introRecoverySource=introSource.slice(introRecoveryStart,introRecoveryEnd);
assert.ok(introRecoverySource.includes("this.buildSafeScene(error)") && !introRecoverySource.includes("this.onExit = null"), "The 3D recovery path must preserve the original gameplay handoff callback until the recovered scene completes");
assert.ok(introSource.includes("this.watchdogTimer = global.setTimeout") && introSource.includes("DURATION + 3500"), "The cinematic must leave the overlay even if the embedded WebView suspends its render loop");
assert.ok(introSource.includes("playback failed; safely returning to gameplay") && introSource.includes("gameplay redraw warning") && introSource.includes("if (notify && callback)"), "WebGL/render failures must not block cleanup or the handoff into gameplay");
assert.ok(introSource.includes("showFatalDiagnostics") && introSource.includes("}, 5200);"), "Fatal cinematic failures must display a diagnostic report before returning to gameplay");
assert.ok(introSource.includes("buildSafeScene(error)") && introSource.includes("IntroCutscene_Resilient3DMontage") && introSource.includes("const DURATION = 42000;"), "A game model or embedded-browser rendering failure must switch to a complete 42-second 3D montage instead of a title card");
assert.ok(introSource.includes('this.safeMode = true') && introSource.includes('IntroFloor_') && introSource.includes('IntroWorkingElevator'), "The shared primary/recovery montage must contain animated five-floor construction and an elevator");
assert.ok(html.includes('window.__officePlayerReady=true') && html.includes('window.__officeTutorialPlayerId=String(playerId)') && html.includes('requestAnimationFrame(()=>window.__officeIntroInit?.())') && html.includes('if(initialized)return'), "First-run onboarding must not be lost to script-load order or run twice");
assert.ok(html.includes('window.__officePlayerReady=true;window.__officeTutorialPlayerId=String(playerId);requestAnimationFrame(()=>window.__officeIntroInit?.());await refreshLeaderboard()'), "The intro must start immediately after save restoration without waiting for remote leaderboard requests");
assert.ok(html.includes('resetCorporateProgressState();save();if(window.__officeIntroRestart)window.__officeIntroRestart();const synced=await syncPlayer(true)'), "The progress-reset flow must start the cinematic before waiting for cloud synchronization");
assert.ok(html.includes('resetCorporateProgressState();if(window.__officeIntroRestart)window.__officeIntroRestart();else window.__officeIntroOpen?.();let cloudReset=false'), "The settings restart flow must start the cinematic before cloud deletion or upload");
const introModuleTag=html.indexOf('<script src="./IntroCutscene.js?v=20261211-epic-cinematic-v7"></script>');
const introBlockStart=html.indexOf("<script>",introModuleTag)+8;
const introBlock=html.slice(introBlockStart,html.indexOf("</script>",introBlockStart));
assert.ok(introBlock.includes("window.__officeIntroBridge?.getPlayerId?.()") && introBlock.includes("bridge:window.__officeIntroBridge") && !/\\bplayerId\\b|\\bstate\\./.test(introBlock), "The separate intro bootstrap must communicate with the game through the exported bridge, not inaccessible IIFE variables");
assert.doesNotThrow(() => new Function(introSource), "The standalone cinematic module must remain valid JavaScript");
assert.ok(introSource.includes("IntroGarageScene_Design") && introSource.includes("IntroGarageEmptyOfficeChair") && introSource.includes("GarageEnteringEmployee") && introSource.includes("updateGarageVisitor(t)"), "The cinematic garage must show an empty workstation before the single animated entrant arrives");
assert.ok(introSource.includes("G.createDesk(this.garageGroup") && introSource.includes("G.createDesk(interior") && introSource.includes("G.createWorker3D(interior") && introSource.includes("registerSeatedEmployee(employee, \"floor-\" + id)") && introSource.includes("updateSeatedEmployees(time)"), "The garage must reuse the actual desk factory and the tower must reuse and animate seated in-game employees");
assert.ok(introSource.includes("desk.position.z + (Number.isFinite(seatOffset) && seatOffset > 0 ? seatOffset : 0.56)"), "Seated employees must use the desk-local chair offset relative to the workstation position");
assert.ok(introSource.includes("GarageEnteringEmployee") && introSource.includes("this.G.createWorker3D(this.garageGroup") && introSource.includes("updateGarageVisitor(t)") && introSource.includes("garageVisitorPath") && !introSource.includes("IntroGarageSeatedITEmployee"), "One employee must enter through the open garage gate; no duplicate is seated at the desk");
assert.ok(introSource.includes("const followPosition = vec(workerWorld.x + 0.18") && introSource.includes("this.garageCameraInitialized") && introSource.includes("this.camera.lookAt(desiredTarget)"), "The opening camera must follow the entering employee from behind into the garage");
assert.ok(introSource.includes("garageVisitorStartAt = 1.42") && introSource.includes("garageVisitorDuration = 4.35"), "The garage worker must enter after the shutter clears and remain in the follow shot long enough to reach the workstation");
assert.ok(!introSource.includes("IntroGarageCompanySedan"), "The garage entrance and pedestrian route must remain unobstructed");
assert.ok(introSource.includes('typeof G.gridSize === "function" ? G.gridSize() : G.gridSize'), "The intro must accept the numeric gridSize value exported by the gameplay bridge instead of calling it as a function");
assert.ok(introSource.includes("this.scene = new THREE.Scene();") && introSource.includes("this.renderer.render(this.scene, this.camera)") && introSource.includes("this.gameScene = G.scene;"), "The cinematic must render in an isolated Three.js scene without mutating the live gameplay scene");
assert.ok(html.includes('get3D:()=>{\n  return{renderer:threeRenderer') && !html.includes('get3D:()=>{\n  rebuildThreeScene();'), "Opening the intro must not force a full gameplay rebuild that can fail on mobile or disturb employee state");
assert.ok(introSource.includes('typeof this.G.renderer.render !== "function"') && introSource.includes('typeof this.G.scene.add !== "function"') && !introSource.includes('this.G?.root'), "The cinematic readiness check must validate the real renderer and scene exported by get3D(), not a nonexistent root property");
assert.ok(introSource.includes("handleVisibilityChange()") && introSource.includes("this.startedAt +=") && introSource.includes('this.cleanup(true, "completed")') && introSource.includes("showFatalDiagnostics"), "The cinematic timeline must pause while hidden, persist completion only after playback and expose failures");
assert.ok(introSource.includes("IntroGarageScene_Design") && introSource.includes("const followPosition = vec(workerWorld.x + 0.18") && introSource.includes("const broadPosition = vec(7.5, 4.75, -16.5)"), "The garage reveal must fit the open-front workshop in portrait and begin with a shoulder-follow shot");
assert.ok(introSource.includes("AnimatedGarageRollerShutter") && introSource.includes("shutterProgress = smooth(t / 1.42)") && introSource.includes("doorHeight = 1.56") && introSource.includes("GarageRollerShutterCassette"), "The garage shutter must retract into its top cassette and clear the employee entrance");
assert.ok(introSource.includes("clearWidth - 0.2") && introSource.includes("thresholdMat") && introSource.includes("garageVisitorPath") && introSource.includes("IntroGarageEmptyOfficeChair") && !introSource.includes("garageTypingArms"), "The garage must keep a clear visitor route and leave the workstation empty until the entrant reaches it");
assert.ok(introSource.includes("const GRID = 7;") && introSource.includes("const CELL = 0.9;") && introSource.includes("const FLOOR_SPACING = 2.55;") && introSource.includes("const WALL_HEIGHT = 2.32;"), "The cinematic tower must use the exact game grid, floor spacing and facade height");
assert.ok(introSource.includes("floorSize - 0.54") && introSource.includes("floorSize - 0.44") && introSource.includes("opacity: id === 1 ? 0.12") && introSource.includes("opacity: id === 1 ? 0.12 : id === 2 ? 0.11 : 0.10"), "The tower floors must use clear panoramic glass with low-opacity glazing");
assert.ok(!introSource.includes("this.box(level, 1.9, 0.56, 0.09, wallMat"), "Floor labels must not block sightlines through the glass facade");
assert.ok(introSource.includes("IntroTemporaryTowerScaffold") && introSource.includes("scaffoldMaterials") && introSource.includes("updateFloorConstruction(time)") && introSource.includes("const batchCount = 9") && introSource.includes("piece.node.position.y = piece.baseY + (1 - progress) * 0.92"), "The tower must show temporary structural supports and install facade pieces in nine sequential passes at their final positions");
assert.ok(introSource.includes("rebuilding the same cinematic composition") && introSource.includes("this.buildScene()") && introSource.includes("addFallbackDesk") && introSource.includes("IntroSafeOfficeEmployee_"), "The recovery tower must reuse primary geometry and retain desks plus seated employees");
assert.ok(introSource.includes('buildTower() {\n      const G = this.G || {};') && introSource.includes("typeof G.createDesk !== \"function\""), "The recovery tower must bind the game bridge locally before using its desk, meeting, server and coffee factories");
const recoverySceneStart = introSource.indexOf("buildSafeScene(error) {");
const recoverySceneEnd = introSource.indexOf("buildCinematicPolish() {", recoverySceneStart);
const recoveryScene = introSource.slice(recoverySceneStart, recoverySceneEnd);
assert.ok(recoveryScene.includes("const gameBridge = this.G;") && recoveryScene.includes("gridSize: 5") && recoveryScene.includes("floorId: 0") && recoveryScene.includes("createWorker3D:") && recoveryScene.includes("this.buildScene()"), "The recovery scene must rebuild the same five-act cinematic with a guarded employee factory");
assert.ok(introSource.includes("this.buildCity()") && introSource.includes("this.buildMarketBattle()") && introSource.includes("this.buildTower()"), "Both the primary and recovery scenes must share the same city, tender and tower constructors");
assert.ok(introSource.includes("for (let index = 0; index < 5; index++)") && introSource.includes("ЭТАЖ 05 · ПЕНТХАУС"), "The cinematic tower must show all five purchased office floors and the penthouse on level 05");
assert.ok(introSource.includes("G.createMeeting(interior") && introSource.includes("G.createServer(interior") && introSource.includes("G.createCoffee(interior"), "The tower interiors must reuse the actual meeting-room, server and coffee-machine factories");
assert.ok(introSource.includes("IntroWorkingElevator") && introSource.includes("this.elevatorCar.position.y") && introSource.includes("ВЫШЕ ГОРОДА"), "The building tour must show an operating elevator, active office floors and the revised cinematic chapter");
assert.ok(introSource.includes("createAmbientEmployee(interior") && introSource.includes('motion: "walk"') && introSource.includes('motion: "coffee"') && introSource.includes("updateAmbientEmployees(t)"), "The office interiors must show walking staff and employees taking coffee breaks");
assert.ok(introSource.includes('node.userData.state = "work_sit"') && introSource.includes("worker.userData.update(t + index * 0.37)"), "The authentic seated employee rigs must animate at their desks");
assert.ok(!introSource.includes("makeMaterialsUnique") && introSource.includes("GarageEnteringEmployee"), "The intro must use the dedicated animated garage visitor instead of the obsolete duplicate-worker path");
assert.ok(!introSource.includes("this.moneySprites") && !introSource.includes("+ $10") && !introSource.includes("+ $25"), "Money labels must not float in empty space during the garage reveal");
assert.ok(introSource.includes("this.floorBuildPlans = []") && introSource.includes("updateFloorConstruction(time)") && introSource.includes("this.constructionCore"), "Tower construction must assemble independent facade parts and floor modules rather than scale whole floors");
assert.ok(introSource.includes("const wrap01 = (value) => ((value % 1) + 1) % 1;") && introSource.includes("wrap01(time * 0.28 + rig.phase"), "Looping coffee steam must use normalized positive animation progress");
assert.ok(introSource.includes("IntroProjectSigningScene") && introSource.includes("SignedHeadquartersScaleModel") && introSource.includes("ПРОЕКТ НОВОЙ ШТАБ-КВАРТИРЫ") && introSource.includes("КОНТРАКТ ПОДПИСАН"), "The second act must show a signed architectural project and a physical headquarters scale model instead of a KPI board");
assert.ok(!introSource.includes("СРАВНЕНИЕ ПРЕДЛОЖЕНИЙ") && !introSource.includes("marketBidBars") && introSource.includes("marketProjectPieces?.forEach"), "The old changing indicators must be removed and the project model must assemble in the new scene");
assert.ok(introSource.includes("this.exitToGame(true)") && introSource.includes("DURATION / 1000"), "The cinematic must transition automatically into gameplay without an interaction button");
assert.ok(introSource.includes("this.buildCinematicPolish()") && introSource.includes("IntroAnimatedTowerCrane") && introSource.includes("TowerCraneMovingTrolley") && introSource.includes("TowerCraneSuspendedLoad"), "Both cinematic paths must include the animated tower crane and suspended construction load");
assert.ok(introSource.includes("IntroAtmosphericMotes") && introSource.includes("this.moteSeeds") && introSource.includes("positions.needsUpdate = true"), "The cinematic must include lightweight animated atmospheric particles");
assert.ok(introSource.includes("const orbit = 1.22 + (t - 38) * 0.06") && introSource.includes("radius = lerp(22.2, 23.3, finalProgress)"), "The final tower reveal must continue the preceding camera orbit without a visible position jump");
assert.ok(introSource.includes("vec(0, 1.08, 0.25).lerp(vec(0, 1.8, -4.42), move)") && introSource.includes("vec(0, 1.8, -4.42).lerp(vec(0, 5.8, 0), move)"), "The garage, tender and construction shots must blend their camera targets instead of snapping at act boundaries");
assert.ok(introSource.includes("const startAngle = 0.54042") && introSource.includes("const startRadius = 20.40833") && introSource.includes("lerp(10.5, 9.2, orbitProgress)"), "The tower orbit must begin exactly at the construction camera and keep all floors in view");
assert.ok(introSource.includes("vec(7.5, 4.75, -16.5)") && introSource.includes("vec(2.0, 5.9, 12.4)") && introSource.includes("vec(10.5, 10.5, 17.5)"), "Garage, tender and construction camera endpoints must be continuous");
assert.ok(html.includes("hasOfficeFloor") && html.includes("Number(progress.activeFloorId)===1") && html.includes("result.plan.id===1&&!state.doorSetupCompleted") && html.includes("Number(activeFloorId)===1&&!state.doorSetupCompleted"), "The entrance-side choice must remain hidden in the garage and appear only when office floor 01 is opened, including from settings restart and floor navigation");
assert.ok(html.includes("Сторону входа в офис выберешь при открытии первого этажа") && !html.includes("activeFloorId>0&&!state.doorSetupCompleted"), "The startup card and legacy settings gate must no longer request an entrance choice in the garage or on upper floors");
assert.ok(!html.includes('id="officeGrowthSkip"') && !html.includes('id="officeGrowthStart"') && html.includes("body.office-intro-playing>:not(#threeRoom):not(#officeGrowthCinematic)"), "No skip/start controls or gameplay navigation may remain visible during cinematic playback");
assert.ok(html.includes("if(window.__officeGrowth3DActive||threeRenderLoopEnabled)return;") && html.includes("if(!window.__officeGrowth3DActive&&threeRenderer"), "The regular game render loop must stay paused while the cinematic owns the renderer");

assert.ok(html.includes('window.__officeIntroRestart=function()') && html.includes('window.__officeIntroRestart();') && html.includes('office_tutorial_pending:'), "Every confirmed progress reset must start the intro and queue the first-run tutorial for the active player");
assert.ok(html.includes('id="officeTutorial"') && html.includes('id="officeTutorialNext"') && html.includes('window.__officeTutorialStart=function()') && html.includes('officeTutorialHasDesk'), "New and reset players must receive an interactive garage onboarding");
assert.ok(html.includes('event.target.closest("#previewAccept")') && html.includes('event.target.closest(\'#shop [data-type="desk"]\')') && html.includes('window.__officeTutorialStart?.(),1050'), "The garage tutorial must advance from real IT desk selection and successful placement after the entrance reveal");
assert.ok(html.includes('window.__officeTutorialPlayerId=String(playerId)') && html.includes('window.__officeTutorialLayout=()=>state.layout.some(o=>o.type==="desk")'), "Tutorial progress must be scoped to the current player and restored layout");


assert.ok(html.includes('id="officeGrowthDiagnostics"') && html.includes('id="officeGrowthDiagnosticCode"') && html.includes('INTRO_MODULE_UNAVAILABLE') && introSource.includes('INTRO_RENDER_FAILED') && introSource.includes('INTRO_WATCHDOG_TIMEOUT'), "The cinematic must expose readable error codes for bootstrap, WebGL, render and watchdog failures");
assert.ok(introSource.includes("this.createAmbientEmployee(this.marketHub") && introSource.includes("this.marketProjectRoof") && introSource.includes("plot"), "The project signing scene must include people, an architectural site plan and a miniature tower");
assert.ok(introSource.includes('this.garageGroup.name = "IntroGarageScene_Design"') && introSource.includes('GarageRollerShutterCassette') && introSource.includes("IntroGarageEmptyOfficeChair") && !introSource.includes("IntroGarageSeatedITEmployee"), "The garage must show an empty workstation before the single entering employee arrives");
assert.ok(introSource.includes("const DURATION = 42000;") && introSource.includes('t < 7.5') && introSource.includes('t < 15.5') && introSource.includes('t < 30.5') && introSource.includes('t < 38'), "The cinematic must run a complete 42-second five-act story with dedicated time for construction and the final reveal");
assert.ok(html.includes('id="officeGrowthProgressFill"') && introSource.includes('this.progressFill.style.transform') && introSource.includes('Команда становится корпорацией.'), "The intro must show a moving timeline indicator and the extended story captions");
assert.ok(introSource.includes('ГАРАЖ · 001') && introSource.includes('КОНТРАКТ ПОДПИСАН') && introSource.includes('ТВОЯ КОРПОРАЦИЯ'), "The garage, signed tender and final corporate reveal must have distinct cinematic identity beats");
console.log("Interface regression: " + required.length + " contracts passed");

assert.ok(html.includes('threeCanvas.style.touchAction="none"') && html.includes('towerOrbitZoom=clamp(towerOrbitZoom*dist/gesture.distance,.4,3)'), "Garage and tower overview must preserve two-finger pinch zoom and pan without browser gesture interception");
assert.ok(html.includes("const cabX=.25,cabY=.35,cabZ=1.75,cabW=1.5,cabH=.76,cabD=.5") && html.includes("function garageCabinetReservedZone()") && html.includes("return{x:0,y:1,w:.5,h:1.5};"), "Garage cabinet must sit into the floor on a reserved three-cell 0.5 × 1.5 m footprint");
assert.ok(!html.includes("box(safeN*.34,wallH-.075,.12,.92,.035,.055,teal)") && !html.includes("box(.12,wallH-.075,safeN*.34,.055,.035,.92,teal)"), "The two turquoise ceiling rails that obstruct garage placement must be removed");
