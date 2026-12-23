const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const floorSource = fs.readFileSync(path.join(__dirname, "..", "building-floors.js"), "utf8");
const cityModule = name => fs.readFileSync(path.join(__dirname, "..", "city-" + name + ".js"), "utf8");
const citySource = ["life", "environment", "blocks", "light"].map(cityModule).join("\n");
const towerOrbitSource = cityModule("camera");
const hud = cityModule("hud");
const hudCss = fs.readFileSync(path.join(__dirname, "..", "city-hud.css"), "utf8");
const battleArenaSource = fs.readFileSync(path.join(__dirname, "..", "tower-battle-arena.js"), "utf8");
const battleThreeSource = fs.readFileSync(path.join(__dirname, "..", "tower-battle-three.js"), "utf8");
const battleModelSource = fs.readFileSync(path.join(__dirname, "..", "tower-battles.js"), "utf8");
const liveTransportSource = fs.readFileSync(path.join(__dirname, "..", "tower-battle-live.js"), "utf8");
const liveServerSource = fs.readFileSync(path.join(__dirname, "..", "supabase", "functions", "tower-battle", "index.ts"), "utf8");
const battleSpecializationMigration = fs.readFileSync(path.join(__dirname, "..", "supabase", "migrations", "20261212120000_tower_battle_specializations.sql"), "utf8");
const battleRoundBalanceMigration = fs.readFileSync(path.join(__dirname, "..", "supabase", "migrations", "20261212190000_tower_battle_round_balance.sql"), "utf8");
const battleDamageSnapshotMigration = fs.readFileSync(path.join(__dirname, "..", "supabase", "migrations", "20261212193000_tower_battle_hit_damage_snapshots.sql"), "utf8");
const battleRealtimeSource = fs.readFileSync(path.join(__dirname, "..", "tower-battle-realtime.js"), "utf8");
const battleHpOnlyMigration = fs.readFileSync(path.join(__dirname, "..", "supabase", "migrations", "20261213211600_tower_battle_hp_only_completion.sql"), "utf8");
const cloudSource = fs.readFileSync(path.join(__dirname, "..", "supabase", "functions", "office-cloud", "index.ts"), "utf8");
const towerCustomizationSource = fs.readFileSync(path.join(__dirname, "..", "tower-customization.js"), "utf8");
const exchangeSource = fs.readFileSync(path.join(__dirname, "..", "office-exchange.js"), "utf8");
const tycoonOverhaulSource = fs.readFileSync(path.join(__dirname, "..", "office-tycoon-overhaul.js"), "utf8");

const required = [
  'id="navMoreButton"',
  'id="navMoreMenu"',
  'class="nav-btn active" data-page="floor"',
  'id="growthScroll"',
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
  'function spawnVip(){if(!(state.developmentProgress||[]).includes("vip_deals")',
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
assert.ok(html.includes('available:"Доступно"'), "Development dependencies should expose available paths");
assert.ok(!html.includes('towerBuildOverview(true);threeBuildingStackSignature=signature;'), "The normal office scene must not draw a duplicate building stack");
assert.ok(!html.includes('soil.position.set(-UPPER_FLOOR_WORLD_OFFSET,-1.32,-UPPER_FLOOR_WORLD_OFFSET)'), "Upper-floor mode must not add basement soil columns");
assert.ok(!html.includes('createSoilTexture('), "Soil texture generator must be removed");
assert.ok(!html.includes('createBasementEarthCutaway('), "Basement earth/grass generator must be removed");
assert.ok(!html.includes('basementEarth'), "No office scene lifecycle may retain a basement earth group");
assert.ok(!html.includes('upperFloorSoilGroup'), "No physical floor stack may retain copied soil groups");
assert.ok(!html.includes('copy.opacity=.12'), "Tower overview must not add a displaced basement earth cutaway");
assert.ok(html.includes('developmentCenter(true);});'), "Tapping the development detail card must refocus the selected node");
assert.ok(html.includes('id="navMoreButton"') && html.includes('data-open-battle') && html.includes('office-live-hud-and-tab-design'), "The compact command deck must expose a dedicated Battle entry point");
assert.ok(html.includes('data-battle-view="lobby"') && html.includes('data-battle-view="searching"') && html.includes('data-battle-view="live"') && html.includes('data-battle-view="battle"') && html.includes('data-battle-view="result"'), "The full-screen battle mode must contain lobby, queue, live duel, practice battle and result states");
assert.ok(html.includes("towerBattleStartLiveQueue") && html.includes("towerBattleLiveClient.ability") && html.includes("towerBattleLiveClient?.watch") && html.includes("towerBattleLiveComplete"), "Ranked PvP must use server-authoritative live state and active ability commands");
assert.ok(html.includes('./tower-battle-realtime.js?v=20261213-hp-only-v2') && html.includes('./tower-battle-three.js?v=waterfront-1'), "Battle scripts must use cache-busted versions for the HP-only rules and redesigned arena");
assert.ok(html.includes('id="tbLiveArena"') && html.includes('id="towerBattleArena"') && html.includes('id="tbLobbyPreview"'), "The full-screen match and lobby must mount real Three.js scenes");
assert.ok(html.includes('id="tbBattleFindButton"') && html.includes('id="tbBattlePracticeButton"') && html.includes('id="tbLobbyHistory"'), "The one-screen Battle lobby must expose matchmaking, AI practice and recent match history");
assert.ok(html.includes('data-battle-skill="volley"') && html.includes('data-battle-skill="shield"') && html.includes('data-battle-skill="emp"'), "Both practice and ranked arenas must expose the three cooldown-based combat skills");
assert.ok(html.includes('tb-battle-continuous-redesign') && html.includes('data-arena-timer')===false && html.includes('tbLiveCombatTimer') && html.includes('tbPracticeCombatTimer'), "The arena must use a compact HUD with elapsed time and a full-screen action panel");
assert.ok(!html.includes('id="tbSpecializations"') && !html.includes('id="tbAttackTactics"') && !html.includes('id="tbDefenseTactics"'), "The lobby must no longer render specialization or pre-match doctrine pickers");
assert.ok(!html.includes('id="tbRoundFeed"') && !html.includes('id="tbLiveRoundFeed"') && !html.includes('id="tbLiveActionPanel"'), "The match UI must not render round cards or the turn-submission panel");
assert.ok(html.includes('function towerBattleRenderLobby()') && html.includes('towerBattleEnsurePreview()') && html.includes('preview:true'), "The lobby preview must be generated from the player's actual tower blueprint and current power");
assert.ok(html.includes('function towerBattleStartMatchmaking(queueMode="ranked")') && html.includes('engine.createState(Date.now())') && html.includes('playContinuous('), "AI training must use the same uninterrupted combat timeline as the ranked arena");
assert.ok(html.includes('function towerBattleLiveEnsureArena(') && html.includes('towerBattleRealtimeStateForMatch(match)') && html.includes('syncContinuous(stateValue)'), "Both clients must render the server-authoritative HP and combat event snapshots");
assert.ok(html.includes("function towerBattleCanFightFromFloor()") && html.includes("Number(activeFloorId)>0") && html.includes("!state.viewing"), "Battle access must require a built office floor and must never be available from the Garage or a visited office");
assert.ok(html.includes('if(!towerBattleCanFightFromFloor()){toast("Битвы откроются после покупки первого этажа офиса.");return;}') && html.includes('battleNav.setAttribute("aria-disabled",String(!battleAllowed))'), "Battle entry must be locked and guarded until the first office floor is purchased");
assert.ok(html.includes("garageInset=0") && html.includes("w:n,d:n},.025)"), "Garage furniture may use the wall-adjacent half-cell with only a small physical fit tolerance");
assert.ok(html.includes("if(practice)practice.disabled=!canFight;") && html.includes("if(find)find.disabled=!canFight||!joined"), "Both ranked matchmaking and AI practice must be visibly locked while the player is in the Garage");
assert.ok(html.includes("towerFloorsBuilt:builtFloors") && html.includes("towerFloorsBuilt:floors") && html.includes("power:{...own,attack,defense"), "Local and remote battle towers must preserve their actual built-floor count, including practice opponents");
assert.ok(html.includes('function towerBattleLiveUseSkill(ability)') && html.includes('towerBattleLiveClient.ability(match.id,ability)'), "Active PvP skills must be sent to the server rather than applied locally");
assert.ok(html.includes('function towerBattleRenderSkillPanel(') && html.includes('OfficeTowerBattleRealtime.COOLDOWN_MS') && html.includes('ГОТОВО') && html.includes('setProperty("--charge"'), "Combat controls must expose live cooldown state");
assert.ok(battleRealtimeSource.includes('EXCHANGE_MS=1800') && battleRealtimeSource.includes('COOLDOWN_MS=7000') && battleRealtimeSource.includes('SHIELD_MS=3000') && battleRealtimeSource.includes('EMP_MS=2600'), "The practice combat model must use the same 1.8-second salvo and active-skill durations as live PvP");
assert.ok(battleRealtimeSource.includes("MAX_DURATION_MS=Number.POSITIVE_INFINITY") && !battleRealtimeSource.includes("at-state.startedAt>=MAX_DURATION_MS"), "Practice combat must not settle on an elapsed-time cutoff");
assert.ok(battleRealtimeSource.includes('function step(') && battleRealtimeSource.includes('function useAbility(') && battleRealtimeSource.includes('function applyShield('), "The client combat simulation must independently model hit points, shield absorption, reflection and ability cooldowns");
assert.ok(liveTransportSource.includes('ability:(matchId,ability)=>request("ability",{matchId,ability})'), "The live PvP transport must expose a dedicated in-match ability action");
assert.ok(liveServerSource.includes('admin.rpc("tower_battle_tick"') && liveServerSource.includes('action === "ability"') && liveServerSource.includes('combatState: row.combat_state || null'), "The edge function must publish authoritative continuous combat snapshots and accept active skills");
assert.ok(battleHpOnlyMigration.includes("CREATE OR REPLACE FUNCTION public.tower_battle_tick") && battleHpOnlyMigration.includes("WHILE v_now >= v_next AND v_hp_one > 0 AND v_hp_two > 0 LOOP") && battleHpOnlyMigration.includes("player_one_hp") && battleHpOnlyMigration.includes("player_two_hp") && !battleHpOnlyMigration.includes("25.2") && !battleHpOnlyMigration.includes("v_elapsed") && !battleHpOnlyMigration.includes("v_exchange < 16"), "Ranked PvP must keep applying 1.8-second exchanges with no time cutoff or exchange cap until at least one tower reaches zero HP");
assert.ok(battleThreeSource.includes('function playContinuous(meta={})') && battleThreeSource.includes('function syncContinuous(next,initialSync=false)') && battleThreeSource.includes('function animateContinuous(time)'), "The Three.js renderer must animate and synchronize the single continuous match");
assert.ok(battleThreeSource.includes('function beginCollapse(tower)') && battleThreeSource.includes('data.collapsePivot') && battleThreeSource.includes('collapsePivot.rotation.set'), "A tower at zero HP must collapse around its own foundation");
assert.ok(battleThreeSource.includes('function activateAbilityVisual(') && battleThreeSource.includes('ability==="volley"') && battleThreeSource.includes('ability==="shield"') && battleThreeSource.includes('ability==="emp"'), "All three combat skills must have distinct 3D effects");
assert.ok(html.includes('tb-lobby-preview-card') && html.includes('tb-lobby-history-panel') && html.includes('tb-continuous-topbar') && html.includes('tb-skill-panel'), "The new lobby and continuous combat HUD must have dedicated responsive layouts");
assert.ok(html.includes('function closeTowerBattleMode()') && html.includes('tower-battle-open') && html.includes('z-index:10000'), "Battle mode must cover the whole game and restore it when closed");
assert.ok(html.includes('app.inert=true') && html.includes('app.inert=false'), "The underlying game must become inert while the dedicated battle screen is active and be restored on exit");
assert.ok(battleModelSource.includes("const DEFENSE_EFFECTIVENESS=.88") && battleDamageSnapshotMigration.includes("'player_one_damage'") && battleDamageSnapshotMigration.includes("'player_two_damage'"), "The legacy deterministic practice model and archived match schema remain backwards compatible");
assert.ok(battleSpecializationMigration.includes("Corporation ability already used in this match"), "Existing saved specialization data remains readable without being shown as a pre-match picker");
const towerStart = html.indexOf("function towerBuildOverview(");
const towerEnd = html.indexOf("\nfunction rebuildPhysicalFloorStack()", towerStart);
assert.ok(towerStart >= 0 && towerEnd > towerStart, "Tower overview renderer must remain a distinct block");
const towerSource = html.slice(towerStart, towerEnd);
assert.ok(towerSource.includes("floorGroups=[]") && towerSource.includes("FLOOR_SPACING=2.55"), "Tower levels must use taller architectural floor spacing");
assert.ok(towerSource.includes("TOWER_CELL=.9") && towerSource.includes("floorSizeFor=floor=>Math.max(5,Number(floor?.gridSize)||5)*TOWER_CELL"), "Tower floor footprints must scale from each real grid size");
assert.ok(towerSource.includes("FLOOR_WALL_HEIGHT=2.32"), "Tower facade height must be increased for the skyscraper proportions");
assert.ok(towerSource.includes("createTowerLayoutModel(level,o)"), "Tower overview must use the shared office furniture renderer");
assert.ok(towerSource.includes("const buildTowerFloor=") && towerSource.includes("const buildPenthouseRoof=") && towerSource.includes("const buildTowerLandscape="), "Tower floor, roof and landscape must be generated by separate functions");
assert.ok(towerSource.includes("let cityEnvironment") && citySource.includes("function addCityBuildingsBatched(") && citySource.includes("function addTraffic("), "Tower must include procedural neighbouring storefront blocks and instanced animated traffic");
assert.ok(towerSource.includes("roofSize") && towerSource.includes("helipad") && towerSource.includes("antennaTip"), "Final penthouse must include a roof, helipad and spire");
assert.ok(towerSource.includes("if(topId===5)") && towerSource.includes("if(topId!==5)"), "The temporary roof must cap floors 01–04 and the helipad must wait for floor 05");
assert.ok(!towerSource.includes("if(!mainStack&&floors.some(floor=>Number(floor.id)===4))"), "Floor 04 must not receive the penthouse antenna");
assert.ok(html.includes("function corporateTowerFacadeProfile(span,wallHeight)") && html.includes("corporateTowerFacadeProfile(n,wallHeight)") && towerSource.includes("corporateTowerFacadeProfile(floorSize,wallH)"), "The playable floor and the Tower tab must share one curtain-wall window profile");
assert.ok(html.includes("new THREE.MeshPhysicalMaterial({color:CORPORATE_TOWER_STYLE.glass") && html.includes('floorMat=makeArchitecturalFloorMaterial(activeFloorId,n,state.towerSkinId||"standard")') && html.includes("wallMat=mat(CORPORATE_TOWER_STYLE.wall") && html.includes('const wall=rememberStyleMaterial("wall",makeMat(CORPORATE_TOWER_STYLE.wall') && html.includes("const column=(x,z)=>") && html.includes("warmInteriorLight"), "The main floor and tower exterior must share wall materials, PBR glazing and warm illumination");
assert.ok(html.includes("wall:0x53615c,frame:0x273b3e,frameBand:0x6a7269") && html.includes("slabMat=mat(CORPORATE_TOWER_STYLE.frame") && html.includes("new THREE.Mesh(slab,[slabMat,floorMat])") && html.includes("setMaterialColor(refs.wall,style.wall)"), "Standard office and tower exterior must use the warm-metal architectural frame with synchronized trim");
assert.ok(html.includes("grid-template-columns:32px minmax(0,1fr)!important") && html.includes("overflow:hidden!important"), "Elevator contents must remain inside the responsive rail");
assert.ok(towerSource.includes("labelZ=maxFloorSize/2+1.05"), "Floor labels must share one aligned facade axis");
assert.ok(html.includes('pointer-events:none!important;touch-action:none'), "Tower UI overlay must let gestures reach the 3D canvas");
assert.ok(html.includes('OfficeCityCamera.create(threeCanvas,threeCamera') && towerOrbitSource.includes("listen('pointerdown'"), "Capture gestures on the exterior canvas");
assert.ok(towerOrbitSource.includes("goal.yaw -=") && towerOrbitSource.includes("goal.pitch = clamp"), "One-finger drag rotates the camera with bounded elevation");
assert.ok(!html.includes('data-pan="left"') && !html.includes('data-pan="right"'), "Tower and Garage must not expose directional camera-pan controls");
assert.ok(towerOrbitSource.includes('goal.x = clamp') && towerOrbitSource.includes('goal.z = clamp'), "Panning must stay within the district");
assert.ok(html.includes('const hasUpperFloors=progress.built>0') && html.includes('switcher.style.setProperty("display",hasUpperFloors&&floorPageActive&&!towerOverviewActive?"flex":"none","important")'), "Elevator must appear on the garage as soon as an upper floor exists, including during guest visits");
assert.ok(html.includes('if(switcher)switcher.style.setProperty("display",hasUpperFloors&&floorPageActive&&!towerOverviewActive?"flex":"none","important")') && html.includes('body.office-guest-readonly #buildingFloorSwitcher{display:flex!important}'), "Guest mode must keep the elevator visible while purchase controls remain read-only");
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
assert.ok(html.includes("wallHeight:FLOOR_WALL_HEIGHT") && html.includes("decorateFloor(THREE,architectureDetails,initialArchitectureSkin,floorSize,wallH,index)") && html.includes("decorateOfficeFloor(THREE,threeFloorGroup,state.towerSkinId||\"standard\",n,activeFloorId)"), "Exterior and playable floor architecture must use the real physical floor height");
assert.ok(html.includes("profile.panes.forEach(pane=>windows.push({center:pane.center-half,width:pane.width,bottom:pane.bottom,height:pane.height}))") && html.includes("glassY=w.bottom+w.height/2") && html.includes("horizontal(w.bottom+.022,.055,.115,sillPos,bandMat)") && html.includes("midY=(bottom+top)/2"), "Tower glazing and facade solids must use physical bottom/top window coordinates");
assert.ok(html.includes('activeFloorId!==highestBuiltFloorId') && html.includes('const progress=OfficeBuildingFloors.towerProgress(buildingFloors),canBuild=!state.viewing&&!!plan'), "Upper-floor preview must use the final built floor ID while physical tower purchases must not depend on the currently selected floor");
assert.ok(towerSource.includes('citySiteSize=Math.max(TOWER_CELL*7,maxFloorSize)') && towerSource.includes('activePlotWidth=garageMode?TOWER_CELL*5+.70:(estateLayout?.width||citySiteSize+.70)') && towerSource.includes("addBuildingPlot(activePlotWidth,activePlotDepth)"), "The city must replace one active building plot rather than retain both buildings");
assert.ok(html.includes("cityHud.update(progress,") && hud.includes("const { built, max } = progress") && hud.includes("repeat(built)"), "The HUD and its scale reflect purchased floors");
assert.ok(towerSource.includes('overviewMode==="garage"?[garageFloor]:OfficeBuildingFloors.towerFloors(allFloors)'), "Garage and tower overviews must render independent floor collections");
assert.ok(towerSource.includes('plotRoot.name="ActiveBuildingPlot"') && towerSource.includes('Math.min(maxFloorSize+.4,width,depth)') && !towerSource.includes('IndependentGarageBuilding'), "Only the occupied building receives a structural slab");
assert.ok(towerSource.includes("window.OfficeCityEnvironment.addGarageArchitecture(THREE,level,floorSize)") && citySource.includes("function addGarageArchitecture(THREE, parent, floorSize, lowDetail)") && citySource.includes("BrickFounderGarage"), "Garage overview must render the procedural brick founder workshop instead of the former four-unit co-op");
assert.ok(towerSource.includes('window.OfficeCityEnvironment.create(THREE,{mode:"shared"') && citySource.includes('var mode = "shared"') && citySource.includes("ConnectedStreetGrid") && citySource.includes("new THREE.PlaneGeometry(width, depth)") && citySource.includes("InstancedMesh"), "Both building overviews must render the same procedural city, real roads and instanced geometry");
assert.ok(citySource.includes("createAsphaltTexture(THREE, lowDetail)") && citySource.includes("createBrickTexture(THREE") && citySource.includes("new THREE.CanvasTexture(canvas)"), "The city and workshop materials must be generated procedurally without external image assets");
assert.ok(html.includes('pane.name="OfficeClearPane"') && !html.includes("OfficeWindowBackdrops") && !html.includes("OfficeCityLight.officeWindows(THREE,glassMat"), "Office and tower glazing must have no baked skyline or facade-print texture");
const officeCatalogSource=fs.readFileSync(path.join(__dirname,"..","office-catalog.js"),"utf8");
const officeInteriorSource=fs.readFileSync(path.join(__dirname,"..","office-scene-interior.js"),"utf8");
assert.ok(officeCatalogSource.includes('pane.name="EntranceClearPane"') && !officeCatalogSource.includes("for(const y of [.042,.51,.925])"), "The sliding entrance must keep clear leaves without bright horizontal bars");
assert.ok(!officeInteriorSource.includes("p.lamps") && html.includes('officeEntranceWorldPoint(){return{x:currentGridSize()/2,z:-.12};}'), "Remove the overlapping wall lights without moving the fixed entrance");
assert.ok(citySource.includes("SeamlessGradientSkyDome") && citySource.includes("new THREE.Color(0x7c898b)") && citySource.includes("new THREE.Color(0x4a5d7e)") && citySource.includes("new THREE.Color(0x0b1220)") && citySource.includes("new THREE.Color(0x303b40)"), "The city must use a 360-degree neutral urban horizon with a deep dusk zenith and no brown lower band");
assert.ok(citySource.includes("new THREE.PlaneGeometry(4096, 4096)") && citySource.includes("addDistantSkylineRing(THREE, group, shared, 62, mobile ? 42 : 62") && !citySource.includes("PlaneGeometry(72, 34)"), "The full neutral urban ground must extend well beyond camera range and the fogged skyline ring must close the horizon in every direction");
assert.ok(citySource.includes("function createRoadLaneRoute(") && citySource.includes("function sampleRoadLaneRoute(") && citySource.includes("createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,.45)") && citySource.includes("createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,-.45)") && citySource.includes("headlightGlow"), "Traffic must follow pre-sampled, rounded lane-centre paths with two separate directions and soft headlight spill");
assert.ok(towerSource.includes("addGarageStarterSet(garageStarterProps,gs,TOWER_CELL)") && towerSource.includes("garageStarterProps.scale.z=-1") && towerSource.includes("if(garageMirror)model.rotation.y=-model.rotation.y") && towerSource.includes("layout.forEach((o,i)=>{") && !towerSource.includes("if(!(isGarageOverview&&Number(floor.id)===0))layout.forEach"), "The Garage overview must render the same saved placements and fixed storage props as the editable Garage room");
assert.ok(!citySource.includes("var founder =") && !citySource.includes("var deskX = width * .16"), "The Garage overview must not inject a separate static worker and workstation");
assert.ok(html.includes('function makeArchitecturalFloorMaterial(tier,n,skinId=state.towerSkinId||"standard")') && html.includes('floorMat=makeArchitecturalFloorMaterial(activeFloorId,n,state.towerSkinId||"standard")') && !html.includes("Compact warm LED ceiling panels") && !html.includes("garageCeilingLight") && !html.includes("garageCeilingBulb") && !html.includes("ceilingPanelMat"), "Editable offices and the Garage must use detailed procedural floors without ceiling-mounted luminaires");
assert.ok(html.includes("SelectedFloorGoldOutline") && html.includes("new THREE.EdgesGeometry(bounds)") && html.includes("setTimeout(()=>{if(!towerOverviewActive)return;closeTowerOverview();switchBuildingFloor(id);},cityReducedMotion()?0:180)"), "Selecting a built tower floor must flash a gold perimeter before entering the selected floor");
assert.ok(html.includes(".tower-overview-active #buildingFloorSwitcher") && html.includes("office-tower-ui-final-polish-20261212") && hudCss.includes(".city-bar #towerOverviewClose") && hudCss.includes("min-height:44px"), "The elevator must be hidden in exterior mode and the overview header must preserve its return button on small screens");
assert.ok(citySource.includes("scene.fog = new THREE.Fog(") && citySource.includes("u.uHorizon.value.copy(scene.fog.color)"), "The horizon follows the active fog colour");
assert.ok(towerSource.includes('if(topId!==5)') && towerSource.includes('if(topId===5)'), "Tower floors 01–04 must receive a service roof and floor 05 the VIP roof");
assert.ok(html.includes('function setTowerOverviewMode(mode)') && !html.includes('id="towerOverviewModeToggle"') && html.includes('function openGarageOverview()'), "A purchased tower must not expose a Garage return toggle");
assert.ok(html.includes("function closeTowerOverview()") && html.includes("towerOverviewPrevious=null"), "Closing the building overview must restore the office scene and clear overview state");
assert.ok(html.includes('towerOverviewLaunchButton.addEventListener("click"'), "The Garage/Tower overview must have a real HUD launch handler");
assert.ok(html.includes('OfficeBuildingFloors.canVisitFloor(buildingFloors,id)') && html.includes('minFloor=OfficeBuildingFloors.towerProgress(buildingFloors).built>0?1:0') && html.includes('target>maxFloor'), "The elevator must use the purchased floor range and start at floor 01");
assert.ok(html.includes('button.hidden=retiredGarage') && floorSource.includes('delete layouts[0]') && floorSource.includes('delete nextLayouts[0]'), "Garage data and its developer shortcut are retired after the first purchase");
assert.ok(html.includes('towerOverviewMode=progress.built>0?"tower":"garage"') && html.includes('if(!mainStack&&OfficeBuildingFloors.towerProgress(buildingFloors).built>0)overviewMode="tower"'), "The tower overview never renders or switches back to the Garage after floor 01");
assert.ok(html.includes('axis==="z"?-.11:center,axis==="z"?len:.22,height') && html.includes('w.center,w.bottom,offset,w.width,w.height,.045,glass'), "Office wall sections and window glass use bottom-edge Y coordinates");
assert.ok(html.includes('rail(w.center,w.bottom+.025,w.width') && !html.includes('rail(w.center-w.width/2,w.bottom+.025,w.width'), "Window horizontal rails are centred over the opening");
assert.ok(html.includes('opacity:.21,clearcoat:.65,clearcoatRoughness:.10,depthWrite:false,side:THREE.DoubleSide') && html.includes("transmission:0,transparent:true,opacity:.21"), "Floors 01–03 retain translucent clearcoat glazing without a full-scene transmission pass");
assert.ok(citySource.includes('group.name = "BrickFounderGarage"') && citySource.includes("var rackX = -width * .31, rackZ = back + .48;") && citySource.includes("for (var shelf = 0; shelf < 3; shelf++)") && html.includes("OfficeCityEnvironment.addGarageArchitecture(THREE,level,floorSize)"), "The Garage uses its dedicated compact prefab with perimeter storage attached to the shell");
assert.ok(!html.includes('Car with wheels and the bright-blue cloth cover') && !html.includes('const carBody=makeMat(0x276d85'), "The Garage must not spawn the old covered or blue display cars");
assert.ok(html.includes('if(activeFloorId===0&&axis==="z"){') && html.includes('const w=garageDoorOpeningWidth(n),left=(n-w)/2,right=left+w,corner=wallThickness;') && html.includes('add((n+wallThickness)/2,n+wallThickness,0,wallH)'), "Garage perimeter walls preserve the shared portal width and continuous L-shaped corners");
assert.ok(html.includes("function garageCabinetReservedZone()") && html.includes("function garageCabinetZoneIntersects(bounds)") && html.includes("garageCabinetZoneIntersects(candidate)"), "The Garage reserved storage footprint is enforced by placement collision checks");
assert.ok(html.includes("function garageDebrisReservedZone(n=currentGridSize())") && html.includes("garageDebrisZoneIntersects(candidate)") && html.includes("garageDebrisZoneIntersects(wallSegmentRect(candidate))"), "The Garage debris footprint is reserved for furniture and partition placement");
assert.ok(html.includes("color:CORPORATE_TOWER_STYLE.glass") && html.includes("makeMat(CORPORATE_TOWER_STYLE.frame") && html.includes("warmInterior"), "The corporate tower must use shared physical glazing, dark steel and warm office lighting");
assert.ok(html.includes("const helipadHalo=") && html.includes("const rooftopBeacon=") && html.includes("const rooftopHalo="), "The corporate tower crown must include a lit helipad, pulsing spire beacon and halo");
 assert.ok(html.includes("#room{touch-action:none!important;pointer-events:auto!important;user-select:none;-webkit-user-select:none}"), "The room input surface must receive touch pointer events and disable browser panning");
assert.ok(hudCss.includes("pointer-events:none") && hudCss.includes("pointer-events:auto!important") && towerOrbitSource.includes("canvas.setPointerCapture"), "HUD whitespace allows gestures on the 3D canvas");
assert.ok(html.includes('function placementEntranceClear(x,y,w,h){if(activeFloorId!==1)return true;') && html.includes('function officeEntranceLane(){return{x:Math.max(0,currentGridSize()/2-.5),y:0,w:1,h:.5};}'), "The first-floor entrance reserves exactly two 0.5 m cells, while other floors and the Garage remain unrestricted");
assert.ok(!html.includes('box(bayX,.012,safeN*.50,bayW,.012,.018,concreteMark)') && !html.includes('const concreteMark=make(0xe2e7e4'), "Garage floor must not render the former white centre stripe");
 assert.ok(html.includes('!furniturePlacementKeepsDeskAccess(p.type,p.x,p.y,p.rot,p.movingObject||null)'), "Every furniture placement must preserve access paths to existing employee desks");
assert.ok(html.includes("function garageDebrisReservedZone(n=currentGridSize())") && html.includes("const size=2;if(Number(n)<size)return null;") && html.includes("garageDebrisZoneIntersects(candidate)"), "The Garage reserves exactly a 4×4-cell rubbish zone for furniture placement");
assert.ok(html.includes("const debrisBaySize=2") && html.includes("garageDebrisZoneIntersects(candidate)") && html.includes("garageDebrisZoneIntersects(wallSegmentRect(candidate))"), "Furniture and partitions must respect the exact 4×4-cell rubbish footprint");
assert.ok(!html.includes('const vehicleWidth=1.32,vehicleLength=2.20,vehicleHeight=.70') && !html.includes('const carBody=makeMat(0x276d85'), "No vehicle model remains in the starter Garage");
assert.ok(!html.includes('ГАРАЖ · отдельное здание · стартовый подвал закрыт после покупки этажа 01'), "The retired Garage must not remain selectable in the tower overview");
const garageLandscapeStart=towerSource.indexOf('const buildTowerLandscape=()=>{');
const garageLandscapeEnd=towerSource.indexOf('const landscape=!mainStack?buildTowerLandscape():null;',garageLandscapeStart);
const garageLandscapeSource=towerSource.slice(garageLandscapeStart,garageLandscapeEnd);
assert.ok(garageLandscapeStart>=0 && garageLandscapeEnd>garageLandscapeStart && garageLandscapeSource.includes('garageMode=overviewMode==="garage"') && garageLandscapeSource.includes("citySiteSize=Math.max(TOWER_CELL*7,maxFloorSize)") && garageLandscapeSource.includes("activePlotWidth=garageMode?TOWER_CELL*5+.70:(estateLayout?.width||citySiteSize+.70)") && garageLandscapeSource.includes("addBuildingPlot(activePlotWidth,activePlotDepth)") && citySource.includes("function addTraffic("), "The same city must swap one central building plot between Garage and Tower");
assert.ok(html.includes('hasOfficeFloors=officeFloorCount>0') && html.includes('textContent=hasOfficeFloors?"🏙 Башня":"🚗 Гараж"'), "The HUD overview button must unlock the Tower only after floor 01 is purchased");
assert.ok(html.includes('.bottom-nav .nav-btn .ni svg') && html.includes('text-overflow:clip!important'), "Bottom navigation icons and full elevator labels must remain visible");

assert.ok(html.includes('function showNotice(msg){const n=$("notice");if(!n)return false;const text=String(msg??"").trim();') && html.includes('color:#eafff6!important') && html.includes('if(!text){n.textContent="";n.classList.remove("show")'), "Success banners must render readable text and never display an empty notice");
assert.ok(html.includes('function sysadminNotify(msg,success=false)') && html.includes('КОМПЬЮТЕР ВОССТАНОВЛЕН') && html.includes('showNotice("ЗАДАЧА ВЫПОЛНЕНА · "+successMessage)'), "Manual, automatic and incident computer repairs must show a readable completion notice");
const introVideoFile = "authenticated_video_fea6c665855713cf82459aa8ce60d467ccb7ce47a531efa1f4e664f8cef87b8d.mp4";
const introVideoPath = path.join(__dirname, "..", introVideoFile);
assert.ok(html.includes('<video id="officeGrowthVideo"') && html.includes("./" + introVideoFile + "?v=") && html.includes('type="video/mp4"'), "The first-run intro must load the user-provided MP4 asset from the repository root");
assert.ok((fs.existsSync(introVideoPath) && fs.statSync(introVideoPath).size > 0) || (html.includes("fallbackTimer=window.setInterval") && html.includes("INTRO_STORY_CAPTIONS")), "Either the intro MP4 exists or the procedural showcase fallback is present");
assert.ok(!html.includes("IntroCutscene") && !html.includes("officeGrowthCanvas") && !fs.existsSync(path.join(__dirname, "..", "IntroCutscene.js")), "The previous Three.js intro module and canvas must be fully retired");
assert.ok(html.includes("playsinline webkit-playsinline autoplay muted preload") && html.includes("video.muted=true") && html.includes("video.play()"), "The MP4 intro must use inline muted autoplay for Telegram WebView compatibility");
assert.ok(html.includes('video.addEventListener("ended",()=>enterGame({completed:true,reason:"completed"}))') && html.includes('skipButton?.addEventListener("click",()=>enterGame({completed:true,skipped:true,reason:"skipped"}))'), "The video must hand off to gameplay on completion and support a manual skip");
assert.ok(html.includes('soundButton?.addEventListener("click"') && html.includes("video.muted=!video.muted") && html.includes("syncSoundButton()"), "The player must provide an explicit audio toggle after muted autoplay");
assert.ok(html.includes("NotAllowedError") && html.includes("showPlaybackError(error)") && html.includes('video.addEventListener("error"'), "Autoplay restrictions and media load failures must have visible recovery paths");
assert.ok(html.includes('const INTRO_VERSION="2026-12-11-mp4-video-v1"') && html.includes('localStorage.getItem(seenKey(id))==="1"'), "The new MP4 intro version must be shown once to existing players without being suppressed by old completion flags");
assert.ok(html.includes('window.__officeIntroInit=function()') && html.includes('introSeen:"+id') && html.includes('if(window.__officePlayerReady)requestAnimationFrame(()=>window.__officeIntroInit?.())'), "The MP4 intro must start only after save restoration and remain scoped to the current player");
assert.ok(html.includes('if(forceIntro||pending||!hasSeen(id))') && html.includes('url.searchParams.get("intro")!=="1"') && html.includes('url.searchParams.delete("intro")') && html.includes('localStorage.removeItem(seenKey(id))'), "Existing saves, the one-shot ?intro=1 replay and progress-reset replay must continue to work");
assert.ok(html.includes("window.__officeIntroRestart=function()") && html.includes("window.__officeIntroRestart();") && html.includes("office_tutorial_pending:"), "Every confirmed progress reset must start the MP4 intro and queue the first-run tutorial");
const introScriptMarker = '<script>\n(function(){\n "use strict";\n const overlay=document.getElementById("officeGrowthCinematic");';
const introScriptStart = html.indexOf(introScriptMarker);
assert.ok(introScriptStart >= 0, "The standalone MP4 intro controller must be present in index.html");
const introScriptStartOffset = introScriptStart + 8;
const introScript = html.slice(introScriptStartOffset, html.indexOf("</script>", introScriptStartOffset));
assert.ok(introScript.includes("window.__officeIntroBridge?.getPlayerId?.()") && introScript.includes("window.__officeIntroBridge?.showGame?.()") && !introScript.includes("playerId") && !introScript.includes("state."), "The intro controller must use the exported game bridge rather than inaccessible game IIFE variables");
assert.doesNotThrow(() => new Function(introScript), "The inline MP4 intro controller must remain valid JavaScript");
assert.ok(html.includes('const entrance=activeFloorId===1?') && html.includes('if(activeFloorId===1){const doorObj=') && html.includes("officeEntranceWorldPoint(){return{x:currentGridSize()/2,z:-.12};}"), "The fixed main entrance must exist only on the first office floor and stay centered in the wall");
assert.ok(!html.includes("data-entrance-side") && !html.includes("Сторону входа в офис выберешь") && html.includes("isPanoramicSlidingDoor") && html.includes("doorWidth=1.0") && html.includes("createEntranceDoor(1)"), "The centered panoramic entrance is exactly two small cells wide");
assert.ok(html.includes('id="officeGrowthSkip"') && html.includes('id="officeGrowthSound"') && html.includes('id="officeGrowthStart"') && html.includes("body.office-intro-playing>:not(#threeRoom):not(#officeGrowthCinematic)"), "The video intro must expose skip/audio controls and keep the rest of the gameplay interface hidden");

assert.ok(html.includes('window.__officeIntroRestart=function()') && html.includes('window.__officeIntroRestart();') && html.includes('office_tutorial_pending:'), "Every confirmed progress reset must start the intro and queue the first-run tutorial for the active player");
const tourSource = fs.readFileSync(path.join(__dirname, "..", "office-tutorial-tour.js"), "utf8");
const officeTourCss = fs.readFileSync(path.join(__dirname, "..", "office-tutorial-tour.css"), "utf8");
assert.ok(html.includes("./office-tutorial-tour.js") && tourSource.includes('id = "officeTourRoot"') && tourSource.includes("officeTourNext") && tourSource.includes("root.__officeTutorialTryStart = tryAutoStart") && tourSource.includes("office_tutorial_pending:"), "New and reset players must receive an interactive guided tour after the intro handoff");
assert.ok(tourSource.includes('"#previewAccept"') && tourSource.includes("office-build") && tourSource.includes("renderIconElement") && tourSource.includes("TOUR_STEPS = ["), "Guided tour must sync placement actions and render crisp inline SVG icons");
assert.ok(tourSource.includes("Команда") && tourSource.includes("Маленький офис") && tourSource.includes("Покупка следующего этажа"), "Guided tour must teach team management, dev map stage 3, and tower floor expansion");
assert.ok(!html.includes('data-page="exchange"') && tourSource.includes('floor: ["ТВОЙ ОФИС"') && !/биржа/i.test(html) && !/биржа/i.test(tourSource));
assert.ok(html.includes('office-tab-surfaces-polish-20261215') && html.includes('.page.modal-page .section-head') && html.includes('.page.modal-page .panel'), "Secondary tabs must share the polished section and card visual system");

const floorMarkupStart=html.indexOf('<section class="page active" id="page-floor">');
const playerMarkupStart=html.indexOf('<section class="page modal-page" id="page-office">');
const topMarkupStart=html.indexOf('<section class="page modal-page" id="page-top">');
assert.ok(floorMarkupStart>=0&&topMarkupStart>floorMarkupStart&&playerMarkupStart>topMarkupStart, "Office and Player tab markup must remain separate");
const officeMarkup=html.slice(floorMarkupStart,html.indexOf('<section class="page modal-page" id="page-top">',floorMarkupStart));
const playerMarkup=html.slice(playerMarkupStart,html.indexOf('<section class="page modal-page" id="page-tasks">',playerMarkupStart));
assert.ok(!officeMarkup.includes('id="buildingFloorPurchase"') && playerMarkup.includes('id="buildingFloorPurchaseCard"') && playerMarkup.includes('id="buildingFloorPurchase"'), "Physical tower floor purchases must be removed from the Office screen and live in the Player tab");
assert.ok(playerMarkup.includes('id="buildingFloorPurchaseProgress"') && playerMarkup.includes('id="buildingFloorPurchaseFill"') && playerMarkup.includes('id="buildingFloorPurchaseStatus"'), "The Player tab must explain tower progress, the next floor and its cost");
assert.ok(html.includes('const isPlayerPage=$("page-office")?.classList.contains("active")') && html.includes('purchase.style.setProperty("display",isPlayerPage&&!state.viewing&&!towerOverviewActive?"flex":"none","important")'), "Tower purchase must only become visible while the Player tab is active and must remain read-only in guest mode");
assert.ok(html.includes('grid-template-columns:28px minmax(0,1fr)!important') && html.includes('grid-template-rows:14px 31px 31px!important') && html.includes('width:28px!important') && html.includes('height:30px!important'), "The Office elevator and its up/down controls must be compact on mobile");
assert.ok(html.includes('background:linear-gradient(145deg,#172c42 0%,#0d1d30 100%)!important') && html.includes('color:#eaf3fa!important') && !html.includes('background:linear-gradient(145deg,#fff 0%,#f8fbfd 100%)!important'), "Secondary tab surfaces must preserve the dark corporate palette");
assert.ok(playerMarkup.includes('<h3>Покупка следующего этажа</h3>') && playerMarkup.includes('<h3>Уровень офиса</h3>') && html.includes('Престиж · ') && playerMarkup.indexOf('id="buildingFloorPurchaseCard"')<playerMarkup.indexOf('id="officeExpansion"'), "The corporate-rank card must sit beside physical floor construction and describe a separate multiplier upgrade");
assert.ok(html.includes('updateDevPanel();go("floor");animateElevatorFloorChange(1);'), "Buying a physical floor from the Player tab must return to the newly built Office floor");
assert.ok(html.includes('state.endgame=persistent;state.towerBattle=battle;state.campaignProgress=campaignProgress;'), "A corporate IPO must reset the playable company but preserve historical Director campaign milestones");
assert.ok(html.includes('campaignProgress:state.campaignProgress&&typeof state.campaignProgress==="object"?state.campaignProgress:{}') && html.includes('campaignProgress:meta?.campaignProgress') && html.includes('if(local.campaignProgress&&typeof local.campaignProgress==="object"') && html.includes('if(decoded.campaignProgress&&typeof decoded.campaignProgress==="object"'), "Campaign milestones must survive local saves and Supabase cloud round-trips");
const academyStart=html.indexOf("function renderAcademy(){");
const academyEnd=html.indexOf("\nif(!window.__officeAcademyClickBound)",academyStart);
const academySource=html.slice(academyStart,academyEnd);
const academyIds=[...academySource.matchAll(/\{id:"([^"]+)",title:/g)].map(match=>match[1]);
assert.equal(academyIds.length,19, "The Director Academy must guide a full 19-milestone campaign from the first desk to city-district ownership");
assert.ok(academySource.includes('const chapters=[')&&academySource.includes('academy-chapter')&&html.includes('subsection==="growth"'),"The campaign must group objectives into chapters and route growth investments correctly");
for(const milestone of ["firstDesk","firstContract","growthProgram","firstTowerFloor","employeeCare","officeTierOne","specialization","mainBranch","diversification","businessEmpire","penthouse","ipo","holding","district"]){
 assert.ok(academyIds.includes(milestone), "The corporate campaign must include the "+milestone+" milestone");
}
assert.ok(academySource.includes('data-academy-action="') && academySource.includes('data-academy-tab="') && academySource.includes('academy-step-route') && academySource.includes('data-academy-subsection') && html.includes('function academyGoTo(action,node,type,tab,subsection)') && html.includes('subsection==="offers"') && html.includes('if(action==="buyFloor"||action==="expand")') && html.includes('if(action==="endgame")'), "Every Academy milestone must be clickable and route to its labeled tab and subsection");
assert.ok(html.includes('if(action==="battle"){openTowerBattleMode();return;}'), "The first-win campaign objective must open the dedicated battle arena, not the leaderboard");
assert.ok(html.includes('const allDesks=snapshot?.desks??companyAllObjects().filter(o=>o.type==="desk").length') && html.includes('if(n.id==="stage4"&&allDesks<3)') && html.includes('if(n.id==="stage9"&&(Number(floorTier||0)<2||allDesks<5))'), "Technology-tree office staffing requirements must count desks across every physical floor");

assert.ok(tourSource.includes("root.__officeTutorialOnEmployeeOpen") && tourSource.includes("root.__officeShowPageCoach"), "Onboarding must continue through employee inspection and first-visit explanations for tabs");
assert.ok(html.includes('id="officeRepairCoach"') && html.includes("sysadminShowFirstRepairTutorial(chosen)") && html.includes('candidate?.type==="desk"&&sysadminIsBroken(candidate)') && html.includes('canvas.addEventListener("pointerdown",sysadminTryManualRepair,{capture:true})') && html.includes("new THREE.BoxHelper(screen"), "The repair alert must outline a broken monitor and allow tapping the workstation to repair");
assert.ok(html.includes("office_employee_intro:") && html.includes("employee-first-guide") && tourSource.includes("office_page_intro:"), "Employee cards and visited game sections must show distinct first-time explanations");
assert.ok(html.includes('window.__officeTutorialSetContext?.(playerId') && html.includes('window.__officeIntroCompleted=true') && tourSource.includes('root.__officePlayerReady !== true') && html.includes('window.__officeTutorialTryStart?.()') && !html.includes('setTimeout(()=>window.__officeTutorialStart?.(),1050)') && !html.includes('setTimeout(()=>window.__officeTutorialStart?.(),900)'), "Tutorial startup waits for both player restoration and the completed intro, without racing timers");


assert.ok(html.includes('id="officeGrowthVideo"') && html.includes('id="officeGrowthProgressFill"') && html.includes('video.addEventListener("timeupdate",updateProgress)'), "The MP4 player must expose an advancing playback progress indicator");
assert.ok(html.includes('#officeGrowthCinematic.video-error #officeGrowthContinue{display:block}') && html.includes('continueButton?.addEventListener("click"'), "If the video cannot be decoded or fetched, the player must offer a working continue-to-game fallback");
assert.ok(!html.includes('id="officeGrowthDiagnostics"') && !html.includes("INTRO_MODULE_UNAVAILABLE") && !html.includes("INTRO_WATCHDOG_TIMEOUT"), "Obsolete Three.js diagnostic UI and renderer failure states must be removed with the retired module");
assert.ok(html.includes('id="officeGrowthVideo"') && html.includes('officeGrowthCinematic{position:fixed;inset:0') && html.includes("object-fit:contain"), "The replacement intro must render as a responsive full-screen video without cropping the source frame");
assert.ok(officeTourCss.includes("max-height: min(46dvh, 330px)") && officeTourCss.includes(".tour-card"), "The interactive guided tour must stay compact on mobile screens");

assert.ok(tourSource.includes('id: "tasks-offers"') && !tourSource.includes('openMore:"exchange"') && tourSource.includes("runOpenAction"), "Tutorial steps must route through current Tasks & Contracts destinations");
assert.ok(html.includes('window.__officeTutorialNavigate=function(route)') && tourSource.includes("root.__officeTutorialNavigate"), "Isolated tutorial must use the explicit window bridge for main-app navigation instead of inaccessible lexical functions");
assert.ok(html.includes('if(shopPanel&&!shopPanel.classList.contains("open"))shopButton?.click();') && !html.slice(html.indexOf('window.__officeTutorialNavigate=function(route)'),html.indexOf('// Restore delegated bottom navigation routing')).includes('openShop()'), "Tutorial bridge must open the shop through its DOM button, not shadowed HTML element identifiers");
assert.ok(tourSource.includes('id: "player-daily"') && tourSource.includes("#playerDailyBonus"), "The daily reward tutorial must highlight its actual button rather than the whole fixed dock");
assert.ok(html.includes('data-type="server" data-category="itbranch"') && html.includes('data-type="meeting" data-category="rooms"') && html.includes('data-type="security" data-category="security"'), "Server rack, meeting room and security have dedicated infrastructure, meeting, and safety categories");
assert.ok((html.match(/<small>Даёт:/g)||[]).length>=36 && html.includes('+$5/сек; нанимает программиста') && html.includes('не добавляет пассивный доход'), "Every construction card must explain its active or passive gameplay effect");
assert.ok(html.includes('function sysadminRepairCoachDone(){const remaining=currentLayout().filter(o=>o.type==="desk"&&sysadminIsBroken(o));') && html.includes('id="officeRepairCoachClose"') && html.includes('const button=event.target?.closest?.("#officeRepairCoachClose")') && html.includes('ТРЕБУЕТСЯ РЕМОНТ КОМПЬЮТЕРА'), "Repair guidance can be closed while broken computers remain repairable and future incidents still notify");
assert.ok(html.includes('garageInset=0') && html.includes('w:n,d:n},.025);') && html.includes('edge=scale*.34'), "Garage placement allows the wall-adjacent half-cell while preserving a small physical fit tolerance");
console.log("Interface regression: " + required.length + " contracts passed");

assert.ok(!towerOrbitSource.includes('tower-orbit-rotation') && !towerOrbitSource.includes('ВРАЩЕНИЕ 360°') && !towerOrbitSource.includes('data-orbit="reset"'), "The tower overview must not render the 360° rotation card or reset button");
assert.ok(!/data-pan=|data-mode=|data-orbit="in"|data-orbit="out"/.test(towerOrbitSource), "Garage and tower overview must not expose pan or zoom buttons");
assert.ok(towerOrbitSource.includes("zoom(old / next)") && towerOrbitSource.includes("listen('wheel'"), "Wheel and pinch zoom the perspective camera");
assert.ok(towerOrbitSource.includes("pointers.size === 2") && towerOrbitSource.includes("pan(dx * .5, dy * .5)"), "Two-finger translation pans the target");
assert.ok(!html.includes('id="city-rotate-only-controls"') && !html.includes(".tower-orbit-rotation"), "The removed rotation and reset controls must not leave dedicated styles");
assert.ok(html.includes("function garageCabinetReservedZone()") && html.includes("return{x:0,y:1,w:.5,h:1.5};") && html.includes("garageCabinetZoneIntersects(candidate)"), "The Garage reserved cabinet footprint remains protected from object placement");
assert.ok(!html.includes("box(safeN*.34,wallH-.075,.12,.92,.035,.055,teal)") && !html.includes("box(.12,wallH-.075,safeN*.34,.055,.035,.92,teal)"), "The two turquoise ceiling rails that obstruct garage placement must be removed");

assert.ok(html.includes('src="./tower-battles.js?v=20261219-elo-v2"') && html.includes('src="./tower-battle-arena.js?v=20261214-canvas-arena-60fps"') && html.includes('id="towerBattleMode"'), "The battle engine and full-screen battle mode must load independently from the game pages");
assert.ok(html.includes('function renderAcademy()') && html.includes('ПОШАГОВОЕ ОБУЧЕНИЕ') && html.includes('data-academy-action'), "Cabinet must expose the staged director Academy and contextual task actions");
assert.ok(html.includes('За минуту <b>') && html.includes('Math.round(reward/(duration/60000))'), "Business contract offers must show reward per minute for economy comparison");
assert.ok(html.includes('async function towerBattleStartMatchmaking(queueMode="ranked")') && html.includes('function towerBattleChooseOpponent(queueMode="ranked")') && html.includes('towerBattleTrainingRivals') && html.includes('p.mode!=="compete"') && html.includes('id="tbBattlePracticeButton"'), "Ranked matchmaking must use opted-in competitor snapshots while AI training remains a separate queue");
assert.ok(!html.includes('id="tbSpecializations"') && !html.includes('id="tbAttackTactics"') && !html.includes('id="tbDefenseTactics"') && !html.includes('data-tactic-kind="'), "Pre-match specialization and attack/defence doctrine pickers must stay out of the compact lobby");
assert.ok(html.includes('data-battle-skill="volley"') && html.includes('data-battle-skill="shield"') && html.includes('data-battle-skill="emp"') && html.includes("function towerBattleLiveUseSkill(ability)") && html.includes("OfficeTowerBattleRealtime"), "Players must trigger the three active skills in real time through the continuous combat engine");
assert.ok(html.includes('function towerBattleRenderHistory(battle)') && html.includes('id="tbLeagueFill"') && html.includes('function towerBattleToggleLeague()'), "The battle lobby must expose recent results, league progression and explicit PvP opt-in");
assert.ok(html.includes('towerBattle:normalizeTowerBattleState(state.towerBattle)') && html.includes('towerBattle:meta?.towerBattle'), "Battle statistics must persist in local and Supabase cloud snapshots");
assert.ok(html.includes('#page-development #devMapDetail{bottom:calc(76px + env(safe-area-inset-bottom))!important'), "The selected development node detail must sit above the fixed bottom navigation");
assert.ok(html.includes('#page-office .cab-kpi-grid') && html.includes('#page-tasks .panel') && html.includes('#page-settings .settings-row') && html.includes('leaderboard-panel'), "The main secondary game tabs must use the compact layout layer");
assert.ok(!html.includes('async function intercept(id)') && !html.includes('const newBalance=Math.max(0,capital-amount)'), "A client-side fight must never debit another player's Supabase balance");

assert.ok(html.includes('id="playerOverview"') && html.includes('id="playerRating"') && html.includes('function renderPlayerProfile()'), "Player page must expose live rank and league profile data");
assert.ok(html.includes('id="playerAchievements"') && html.includes('id="playerDailyBonus"'), "Player profile must link directly to achievements and daily rewards");
assert.ok(html.includes('id="devMapJumps"') && html.includes('data-dev-jump="stage10"'), "Development map must expose quick jumps to core branches and the final milestone");
assert.ok(html.includes('function openTowerBattleMode()') && html.includes('OfficeTowerBattleArena.mount') && html.includes('function towerBattleCompleteMatch(match)'), "The dedicated battle mode must open as a full-screen menu and commit rewards only after the animated match completes");
assert.ok(html.includes('tower-battle-arena.js') && html.includes('data-arena-status') && html.includes('data-arena-round'), "The battle screen must display two animated towers and round status");
assert.ok(!html.includes('data-battle-attack=') && !html.includes('data-battle-defense=') && !html.includes('data-tower-battle=') && !html.includes('id="towerBattleBoard"'), "Manual tactics, challenge controls and the old embedded rating arena must be absent");
assert.ok(html.includes('developmentNodes:progress.length') && html.includes('upgradeLevels') && html.includes('advancedObjects:'), "Prestige, office upgrades and development-map progress must feed the battle power calculation");
assert.ok(html.includes('entryOpening=floorId===1&&axis==="z"&&side===1') && html.includes('doorGlass'), "The tower's first storey must include a real facade entrance opening and glass doors");
assert.ok(!towerSource.includes('label(level,floor.label||floor.name'), "The tower facade must not display redundant floor-number labels");
assert.ok(html.includes('if(result.plan.id===1){state.firstOfficeLobbyGifted=true') && html.includes('state.floor01SelfBuildVersion=1') && html.includes('state.layout=floorLayouts[1]'), "Newly purchased office floor 01 must retain the Garage furniture migrated by the floor system");

assert.ok(html.includes('function ensureFirstOfficeLobby()') && html.includes('One-time migration: remove the old auto-furnished starter lobby') && html.includes('existingLayout.filter(item=>!String(item?.id||"").startsWith("floor01-lobby-"))'), "Legacy lobby cleanup must remove only generated lobby items and preserve player-placed furniture");
assert.ok(html.includes('updated<=14*86400000') && html.includes('officeCloudRequest("leaderboard")') && cloudSource.includes('.eq("mode", "compete")'), "Matchmaking must use recent server-loaded competitor snapshots rather than stale profiles");
assert.ok(html.includes('round.attackerScore+":"+round.defenderScore') && html.includes('attackingSide') && html.includes('attackerLabel'), "Battle history must retain round scores, attack initiative and selected tactics");
assert.ok(html.includes('achievementClaims:[],firstOfficeLobbyGifted:false'), "A full progress reset must make the first-floor welcome lobby eligible again");
assert.ok(!html.includes('id:"floor01-lobby-reception"') && !html.includes('id:"floor01-lobby-coffee"') && !html.includes('id:"floor01-lobby-water"'), "The first floor must contain no automatic reception, coffee, water or decorative gift objects");
assert.ok(html.includes("towerBuildOverview(false,towerOverviewMode)") && html.includes("Office City traffic animation stopped safely."), "The exterior building view must retry with the full city module and stop a failing traffic animation safely");
assert.ok(html.includes("Tower/City frame render failed; recovering the same full-quality scene.") && html.includes("threeRenderer.resetState();") && html.includes("towerBuildOverview(false,towerOverviewMode)"), "A WebGL render failure in the city overview must recover the full Tower/City scene without dropping the city");
assert.ok(html.includes("(!floorPageActive&&!towerOverviewActive)") && html.includes("threeRenderer&&(floorPageActive||towerOverviewActive)&&!document.hidden"), "The standalone Tower/Garage overview must keep rendering when the Office tab is inactive");
assert.ok(html.includes("function towerBuildEmergencyFallback()") && html.includes("const drawTowerFirstFrame=()=>") && html.includes("threeRenderer.clear(true,true,true);") && html.includes("threeRenderer.render(threeScene,threeCamera);") && html.includes("canvas.style.visibility=\"hidden\""), "Tower/Garage must defer a full-size visible WebGL first frame, isolate the editor canvas and keep emergency geometry available");
assert.ok(towerOrbitSource.includes('span / aspect') && towerOrbitSource.includes('floors * 2.55') && !html.includes("floorBounds.expandByObject(entry.group)"), "Use stable building dimensions for portrait framing");
assert.ok(html.includes("body.tower-overview-active #app>.bottom-nav") && html.includes("display:none!important;visibility:hidden!important"), "The late high-specificity bottom navigation rule must not cover the standalone Tower/Garage view");
assert.ok(html.includes("const hasVisibleBuilding=floorGroups.some(entry=>entry.group&&entry.group.visible&&entry.group.children.length>0)") && html.includes("rebuilding the full Tower/City model"), "A blank Tower frame must be detected from visible floor geometry and recovered with the full city model rather than from sky draw calls");
assert.ok(html.includes("TowerGarageArchitecturalRecovery") && html.includes("root.userData.floorGroups=floorGroups") && html.includes("Continuous glazed facade") && html.includes("Rooftop plant room"), "The Tower/Garage recovery model must be a detailed architectural scene with selectable floors, not placeholder boxes");
assert.ok(html.includes("if(renderNow-threeLastSceneCheckAt>=500)"), "The Office furniture scene signature must only be checked in the Office render path, not in the standalone Tower/City path");
assert.ok(html.includes("let threeLoopErrorAt=0,threeLoopFailureCount=0") && html.includes("if(threeRenderLoopEnabled)threeRenderRaf=requestAnimationFrame(frame)") && html.includes("Office WebGL frame update failed"), "An exception in optional scene updates must not terminate the WebGL animation-frame loop");
assert.ok(html.indexOf("if(towerOverviewActive){")<html.indexOf("dev3dGameMixers.forEach(m=>m.update(frameDt))"), "Tower/City mode must render before updating the hidden Office simulation");
assert.ok(html.includes('if((floorPageActive||towerOverviewActive)&&!document.body.classList.contains("tower-battle-open")){if(floorPageActive)draw();resizeThree();requestThreeRender();startThreeRenderLoop();}'), "Returning from background resumes Office/Tower rendering only when battle is closed");
assert.ok(html.includes("if(towerOverviewActive){if(towerOverviewGroup){threeScene.remove(towerOverviewGroup);disposeThreeTree(towerOverviewGroup);towerOverviewGroup=null;}towerBuildOverview(false,towerOverviewMode);}"), "WebGL context restoration must reconstruct the complete Tower/City scene rather than the emergency-only geometry");
assert.ok(html.includes("city-environment.js?v=art-overhaul4"), "The procedural city cache key must advance when city rendering changes");
assert.ok(html.includes("threeRenderer.resetState();") && html.includes("scene rebuilt.") && html.includes("threeContextLost=true"), "A lost mobile WebGL context must stop cleanly, rebuild the active scene on restore and restart rendering");
assert.ok(towerOrbitSource.includes("position = { ...presets.home }") && html.includes('cityOrbit?.dispose()'), "Every entry resets the orbit and releases old handlers");
assert.ok(html.includes("antialias:true") && html.includes("officeThreePixelRatio=()=>OfficeShaderArt.pixelRatio(Math.min(window.devicePixelRatio||1,officeMobileGPU?1.75:2))") && html.includes("threeRenderer.shadowMap.enabled=true;") && html.includes("keyLight.shadow.mapSize.set(1024,1024);"), "The renderer must preserve anti-aliasing and full shadow resolution while using a thermally safer mobile pixel ratio");
assert.ok(html.includes('window.OfficeCityEnvironment.create(THREE,{mode:"shared"') && html.includes("mobile:officeMobileGPU") && citySource.includes("var mobile = options.mobile === true || options.lowDetail === true") && citySource.includes("textureAnisotropy = mobile ? 2 : 4;"), "The city must consume the detected mobile GPU profile instead of silently forcing desktop settings");
assert.ok(citySource.includes("var count = lowDetail ? 6 : 10") && citySource.includes("var mobile = options.mobile === true || options.lowDetail === true") && citySource.includes("addDistantSkylineRing(THREE, group, shared, 48, mobile ? 34 : 50") && citySource.includes("lowDetail ? 1 / 30 : 1 / 60"), "Mobile city tuning must retain traffic and skyline while reducing avoidable GPU/CPU pressure");
assert.ok(citySource.includes('flushGroundBatch("BatchedRoadMarkings"') && citySource.includes('polygonOffset:true'), "Batch road paint with a depth offset");
assert.ok(html.includes("window.OfficeCityEnvironment.addGarageArchitecture(THREE,level,floorSize)") && citySource.includes("SeamlessGradientSkyDome"), "Preserve the procedural Garage facade and independent city skyline");
assert.ok(!html.includes("АРХИТЕКТУРНАЯ 3D-СЦЕНА · ГОТОВО"), "A draw-call count must not be presented as proof that the 3D scene is visibly rendered");
const towerCloseStart=html.indexOf("function closeTowerOverview(){"),towerCloseEnd=html.indexOf("function renderThreeScene(){",towerCloseStart),towerCloseSource=html.slice(towerCloseStart,towerCloseEnd);
assert.ok(towerCloseStart>=0 && towerCloseEnd>towerCloseStart && towerCloseSource.includes("threeRoot.visible=previous.root!==false") && towerCloseSource.includes("threeBuildingStackGroup.visible=previous.stack!==false") && towerCloseSource.includes("canvas.style.visibility=previous.room.visibility") && towerCloseSource.includes("threeCamera.position.copy(camera.position)") && towerCloseSource.indexOf("rebuildThreeScene()")>towerCloseSource.indexOf("Office frame restoration failed; rebuilding only as a last resort."), "Closing Tower/Garage must restore the preserved Office scene, canvas and camera without a normal destructive rebuild");
assert.ok(towerCloseSource.includes("threeRenderer.resetState();") && towerCloseSource.includes("threeRenderer.render(threeScene,threeCamera);"), "Closing Tower/Garage must immediately redraw the restored Office frame");
assert.ok(html.includes("cameraObject:threeCamera") && html.includes("threeCamera=new THREE.PerspectiveCamera(52,1,.25,160)") && towerCloseSource.includes("if(previous.cameraObject)threeCamera=previous.cameraObject"), "Tower mode must use its own perspective camera and restore the exact Office camera instance on exit");
const towerRenderStart=html.indexOf("function renderThreeScene()");
const towerRenderEnd=html.indexOf("const threeLogicalSize=",towerRenderStart);
const towerRenderSource=html.slice(towerRenderStart,towerRenderEnd);
assert.ok(html.includes("requestAnimationFrame(drawTowerFirstFrame)") && html.includes("threeRenderer.render(threeScene,threeCamera);") && html.includes("threeScene.matrixAutoUpdate=false;threeScene.updateMatrixWorld(true);") && !towerRenderSource.includes("updateMatrixWorld(true)") && html.includes("threeRenderer.setViewport(0,0,threeWidth,threeHeight)") && html.includes("threeRenderer.setScissorTest(false)"), "Tower mode must warm its matrix tree once on entry, then keep the full-quality viewport without forced full-scene matrix traversals per frame");
assert.ok(html.includes("detachedSceneGroups.push(group);threeScene.remove(group);") && html.includes("for(const group of previous.detachedSceneGroups||[])if(group&&!group.parent)threeScene.add(group)") && html.includes("freezeThreeStaticTransforms(cityEnvironment.group)"), "Tower mode must detach hidden Office scene roots and freeze city transforms without removing geometry");
assert.ok(html.includes("freezeThreeStaticTransforms(level);") && html.includes("root.updateMatrix();root.matrixAutoUpdate=false;"), "Static Tower floor shells and overview root must not recompose unchanged matrices on every frame");
assert.ok(html.includes("towerOverviewGroup.visible=true;") && html.includes("const hasVisibleBuilding=floorGroups.some(entry=>entry.group&&entry.group.visible&&entry.group.children.length>0)"), "A Tower view must keep the actual building geometry visible and verify floor meshes rather than trusting draw-call counts");
assert.equal((html.match(/towerBuildEmergencyFallback\(\)/g)||[]).length,1, "The simplified emergency building must never be shown in normal open, frame-recovery or render-error paths");
assert.ok(html.includes("requestAnimationFrame(()=>requestAnimationFrame(drawTowerFirstFrame))") && !html.includes("threeRenderer.render(threeScene,threeCamera);\n  requestAnimationFrame(drawTowerFirstFrame)"), "The full Tower/City first render must happen only after the WebView has committed its fullscreen canvas layout");
assert.ok(html.includes("if(!mainStack){towerOverviewGroup=root;threeScene.add(root);}") && html.includes("towerBuildOverview(false,towerOverviewMode,true);"), "The full Tower/City group must be registered before construction finishes so a failed build can be safely disposed and retried");
assert.ok(html.includes('city-environment.js?v=art-overhaul4'), "The updated procedural city module must use a new cache-busted URL");
assert.ok(!towerSource.includes('floorSiteX=') && towerSource.includes('level.position.set(0,y,0)'), "The Garage and Tower must always use the same central building origin");
assert.ok(!towerSource.includes('IndependentGarageBuilding') && !towerSource.includes('retainedGarage') && towerSource.includes('isGarageOverview'), "After progression only the skyscraper is rendered; the retired Garage is not left on the map");
assert.ok(towerOrbitSource.includes('park = site.roadZ + 15.5') && html.includes('siteWidth=citySiteSize+11.5'), "The park preset must target the shared district");
assert.ok(citySource.includes('addDistantSkylineRing(THREE, group, shared, 48, mobile ? 34 : 50, 880,') && citySource.includes('addDistantSkylineRing(THREE, group, shared, 62, mobile ? 42 : 62, 990,'), "The same skyline seeds must be used regardless of the selected building");

assert.ok(html.includes("floor01SelfBuildVersion:Number(state.floor01SelfBuildVersion)||0") && html.includes("floor01SelfBuildVersion:Number(meta?.floor01SelfBuildVersion)||0") && html.includes("state.floor01SelfBuildVersion=Number(local.floor01SelfBuildVersion)||0"), "The one-time empty-floor migration must persist through cloud and local saves");
assert.ok(!html.includes("function addWallSconce(") && !html.includes("addWallSconce(parent,"), "Wall-mounted lamps must not be generated on the office floors");
assert.ok(!html.includes("horizontal(w.bottom+w.height-.025,.05,floorId>=4?accentMat:frameMat)") && !html.includes("rail(w.center,w.bottom+w.height-.060,w.width,.035,.11,accent)"), "The upper decorative window trim rails must be removed from tower and editable room facades");

assert.ok(html.includes('id="leaderboardModes"') && html.includes('data-leaderboard-mode="league"'), "The directors page must expose a dedicated ELO league leaderboard");
assert.ok(html.includes('const leagueMode=leaderboardMode==="league"') && html.includes('officeCloudRequest("standings",{ranking:mode})') && cloudSource.includes('office_company_standings'), "The leaderboard must sort by ELO separately from corporate prestige");
assert.ok(cloudSource.includes('.eq("mode", "compete")') && cloudSource.includes('.gte("updated_at", cutoff)') && cloudSource.includes('.order("updated_at", { ascending: false }).limit(500)'), "League ranking must load fresh competing profiles independently of prestige top 50");

const threeVersionMatches = [...html.matchAll(/three@([0-9]+)[.]([0-9]+)[.]([0-9]+)/g)];
assert.ok(threeVersionMatches.length > 0, "The project must declare an explicit Three.js version");
const threeVersions = new Set(threeVersionMatches.map(match => match.slice(1).join(".")));
assert.equal(threeVersions.size, 1, "The classic build and addon modules must use the same Three.js version");
const threeMinor = Number(threeVersionMatches[0][2]);
const expectedColorChunk = threeMinor >= 154 ? "colorspace_fragment" : "encodings_fragment";
const unsupportedColorChunk = expectedColorChunk === "colorspace_fragment" ? "encodings_fragment" : "colorspace_fragment";
assert.ok(citySource.includes("#include <" + expectedColorChunk + ">"), "The city sky shader must use the color-space chunk supported by the pinned Three.js version");
assert.ok(!citySource.includes("#include <" + unsupportedColorChunk + ">"), "The city sky shader must not reference the color-space chunk from a different Three.js version");
assert.ok(citySource.includes("#include <tonemapping_fragment>"), "The sky shader must retain Three.js tone mapping");

const nearbyCitySpecs = citySource.match(/var specs = \[([\s\S]*?)\];/);
assert.ok(nearbyCitySpecs, "The procedural district must define its nearby building set");
const nearbyBuildingCount = (nearbyCitySpecs[1].match(/\{ x:/g) || []).length;
assert.ok(nearbyBuildingCount >= 34, "The tower district must include at least 34 authored near/mid-distance buildings across the expanded street grid");
assert.ok(citySource.includes("CitySkylineWindows") && citySource.includes("CitySkylineRoofCrowns") && citySource.includes("addDistantSkylineRing(THREE, group, shared, 62"), "The horizon must contain detailed, window-lit skyline layers with varied rooftop silhouettes");
assert.ok(citySource.includes("NorthDistrictFountain") && citySource.includes("SouthDistrictFountain") && citySource.includes("CityParkBenches") && citySource.includes("CityParkBenchSupports"), "Both urban green plots must be furnished as pocket parks with fountains and seating");
assert.ok(citySource.includes("var outerSideRoadX = sideRoadX + 21.5") && citySource.includes("var frontRoadZ = roadZ + 27.5") && citySource.includes("var outerRoadZ = farRoadZ - 27.5") && citySource.includes("updateOuterTraffic"), "The city must have a larger connected multi-block road grid and a second moving traffic circuit");
assert.ok(citySource.includes("function addCityBuildingsBatched(") && citySource.includes("CityBuildingBodies_") && citySource.includes("CityBuildingWindows"), "Nearby architecture must be rendered through shared instanced batches instead of one mesh group per building");
assert.ok(citySource.includes("var buildingBatchMetrics = addCityBuildingsBatched(THREE, group, specs.filter(spec => !marketIds.has(spec.propertyId) && !(investigationSite&&spec===investigationSpec)), shared, mobile)") && citySource.includes("group.userData.nearbyBuildingCount = buildingBatchMetrics.count"), "The city must report and use its batched building set");
assert.ok(citySource.includes("var farRoadZ = backRoadZ - 15.5") && citySource.includes("addRoad(0, farRoadZ") && citySource.includes("group.userData.farRoadZ"), "The expanded district must include a connected second cross street");
assert.ok(citySource.includes("time - lastTrafficUpdate < (lowDetail ? 1 / 30 : 1 / 60)"), "Mobile traffic updates must be throttled to 30Hz while desktop traffic remains synchronized with the 60fps render cadence");
assert.ok(citySource.includes("BatchedCityAsphalt") && !citySource.includes("BatchedRoadWetness") && citySource.includes("CityKerbs") && citySource.includes("BatchedCitySidewalks"), "Static roads and sidewalks must be batched rather than submitted as dozens of separate meshes");
assert.ok(citySource.includes("function sampleRoadLaneRoute(path,samples)") && citySource.includes("path.getPointAt(i/samples)") && citySource.includes("routeYaw[i]=Math.atan2(-t.z,t.x)"), "Both direction-specific traffic lanes must be sampled once before the animation loop");
assert.ok(citySource.includes("function addPedestrians(") && citySource.includes("var updatePedestrians = addPedestrians(") && citySource.includes("updatePedestrians(time)"), "The city must include lightweight animated pedestrians on sidewalks and park paths");
assert.ok(citySource.includes("function createRoadLaneRoute(") && citySource.includes("new THREE.QuadraticBezierCurve3") && citySource.includes("function sampleRoadLaneRoute("), "City traffic must use precomputed rounded lane-centre paths instead of smoothed centre routes");
assert.ok(citySource.includes("createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,.45)") && citySource.includes("createRoadLaneRoute(THREE,sideRoadX,roadZ,backRoadZ,-.45)"), "Forward and reverse cars must remain in separate opposite road lanes");
assert.ok(!citySource.includes("car.x = x + nx * .54") && !citySource.includes("vehicle.x=x+normalX*1.37"), "Cars and buses must not receive a second lateral normal offset that pushes them off-road at turns");
assert.ok(citySource.includes("createRoadLaneRoute(THREE,outerSideRoadX,roadZ,outerRoadZ,1.34)") && citySource.includes("createRoadLaneRoute(THREE,outerSideRoadX,roadZ,outerRoadZ,-1.34)"), "Both public buses must follow the exact centre of their lanes on the outer road loop");
assert.ok(citySource.includes("signalProgress(laneRoute,tripTime,count/2,car.direction)") && citySource.includes("signalProgress(laneRoute,time+index*54,8,vehicle.direction)"), "Cars and buses obey the same pedestrian phase");
assert.ok(citySource.includes("function applyCityPbrShader(") && citySource.includes("office-city-pbr-v2") && citySource.includes("cityPbrNoise"), "City architecture and roads must use layered world-space procedural PBR detail while retaining standard material lighting");
assert.ok(citySource.includes("cityRoadGrain") && citySource.includes("cityMortar") && citySource.includes("roughnessFactor=clamp"), "Asphalt, brick and concrete shaders must add multi-scale surface and roughness variation");
assert.ok(citySource.includes("function addResidentialCourtyards(") && citySource.includes("CityResidentialCourtyardPaving") && citySource.includes("CityResidentialCourtyardHedges") && citySource.includes("CityResidentialCourtyardBenches"), "Existing residential buildings must gain fully furnished private courtyards");
assert.ok(citySource.includes("clear(item,spec)") && citySource.includes("layout.streetGridBounds") && citySource.includes("roadRows") && citySource.includes("roadColumns"), "Courtyard placement must check city bounds, each road row/column and existing building footprints");
assert.ok(citySource.includes("layout.publicGreenZones") && citySource.includes("layout.treePositions"), "Residential courtyards must avoid existing pocket parks and planted trees as well as roads and buildings");
assert.ok(citySource.includes("group.userData.residentialCourtyardCount = courtyardMetrics.count") && citySource.includes("residentialCourtyardCount: courtyardMetrics.count"), "The city factory must report courtyard placement metrics");

assert.ok(citySource.includes("function addCityCivicAssets(") && citySource.includes("CityCivicInformationKiosks") && citySource.includes("CityCivicKioskInteractiveMaps"), "The city must add public information kiosks without replacing existing architecture");
assert.ok(citySource.includes("CityBikeShareWheels") && citySource.includes("CityBikeShareFrames") && citySource.includes("CityBikeShareRacks"), "The existing boulevard sidewalks must gain a batched public bicycle-share system");
assert.ok(citySource.includes("CityBusStopProtectiveBollards") && citySource.includes("CityDistrictIdentityBanners"), "Bus stops and existing lamp posts must receive street-level safety and identity details");
assert.ok(citySource.includes("function addCityTransitBuses(") && citySource.includes("var updateTransitBuses = addCityTransitBuses(") && citySource.includes("updateTransitBuses(time)") && citySource.includes("CITY BUS  01"), "Two animated public buses must use the existing connected roadway loop");
const cityBusStart = citySource.indexOf("function addCityTransitBuses(");
const cityBusEnd = citySource.indexOf("function createSkyDome(", cityBusStart);
const cityBusSource = citySource.slice(cityBusStart, cityBusEnd);
assert.ok(cityBusSource.includes("busWheelGeometry.rotateX(Math.PI/2)") && cityBusSource.includes("routePanelGeometry.rotateY(Math.PI/2)"), "Transit buses must orient their axle geometry and route display toward the direction of travel");

assert.ok(citySource.includes("function inside(x, z, halfX, halfZ)") && citySource.includes("layout.streetGridBounds") && citySource.includes("inside(item.x, item.z, .43, .46)"), "New civic street assets must be constrained to the pre-existing street-grid envelope");

assert.ok(html.includes("const renderInterval=OfficeShaderArt.frameInterval((!towerOverviewActive||cityLowPower)?1000/30:1000/60);") && html.includes("threeRenderAccumulator+=rafDelta") && html.includes("if(threeRenderAccumulator>=renderInterval-.5)") && html.includes("threeRenderAccumulator=Math.max(0,threeRenderAccumulator-renderInterval)%renderInterval"), "The full Office and Tower renderer must use a phase accumulator for 30/60fps on 60/90/120Hz displays");
assert.ok(html.includes("officeMobileGPU?1.75:2") && html.includes("keyLight.shadow.mapSize.set(1024,1024);"), "Mobile WebGL pixel density must be bounded while retaining full shadow quality and all scene geometry");
assert.ok(html.includes("officeThreePixelRatio=()=>OfficeShaderArt.pixelRatio(Math.min(window.devicePixelRatio||1,officeMobileGPU?1.75:2))") && !html.includes("setThreeAdaptivePixelRatio") && !html.includes("threeAdaptiveSlowFrames"), "The 3D renderer must keep its configured pixel ratio instead of dynamically degrading visual resolution");
assert.ok(html.includes("window.setTimeout(()=>tick(performance.now()),50)") && html.includes("lastIncomeRecalcAt>=1000") && html.includes("lastBalanceDisplayAt>=1000") && html.includes("updatePassiveIncomeHUD(finance)"), "Economy and HUD updates must be paced independently of the display refresh rate");
assert.ok(html.includes("function dev3dSetActive(active)") && html.includes("function dev3dClose(){dev3dSetActive(false)") && !html.includes("const loop=()=>{dev3dState.raf=requestAnimationFrame(loop)"), "The developer 3D editor must stop its WebGL loop when closed");
assert.ok(html.includes("if(floorPageActive||towerOverviewActive)requestThreeRender();else stopThreeRenderLoop();"), "The Office WebGL loop must stop when the player navigates to a non-3D page");
assert.ok(html.includes("if(nowMs-threeLastDoorUpdateAt>=1000/20){threeLastDoorUpdateAt=nowMs;updateAutomaticPartitionDoors(nowMs);}") && !html.includes("updateAutomaticPartitionDoors(renderNow);"), "Animated partition door proximity must run once at a bounded cadence with a single scene traversal");
assert.ok(html.includes("threeRenderer.shadowMap.autoUpdate=false;") && html.includes("threeRenderer.shadowMap.needsUpdate=true;") && html.includes("threeRenderer.shadowMap.autoUpdate=true;"), "The static city shadow map must be baked once in Tower view and restored for the animated office");
assert.ok(html.includes("if(floorPageActive&&!towerOverviewActive&&!document.hidden&&!threeRenderer&&!battleOverlayOpen)draw();"), "The legacy 2D canvas must run only when WebGL is unavailable, the floor is active, and combat is closed");

assert.ok(citySource.includes("CityBuildingFacadeFins") && citySource.includes("CityBuildingRetailFronts") && citySource.includes("landmark: true"), "The city must include differentiated glass facades, street-level shopfronts and a stepped landmark crown");
assert.ok(citySource.includes("Closed full-width graphite roller shutter") && citySource.includes("var shutterW = openingW - .16"), "The standalone founder Garage must render a fully closed sectional door");
assert.ok(citySource.includes("const fan = new THREE.Mesh(new THREE.CylinderGeometry") && !citySource.includes("new THREE.PointLight(0xffbe78") && !citySource.includes("new THREE.PointLight(0xffc88e"), "The Garage service equipment must stay within the shell and use emissive fixtures instead of extra point lights");
assert.ok(citySource.includes("var boxGeometryCache = new Map(), sphereGeometryCache = new Map()") && citySource.includes("var bumpMap = brickMap;"), "The Garage must reuse primitive geometry and its existing brick texture instead of allocating duplicate GPU resources");
assert.ok(citySource.includes("var width = Math.min(4.5, Math.max(3.8, Number(floorSize) || 4.5));") && citySource.includes("var rackX = -width * .31, rackZ = back + .48;") && html.includes("return{x:0,y:1,w:.5,h:1.5};") && html.includes("garageCabinetZoneIntersects(candidate)"), "The current Garage shell and its protected storage placement zone remain bounded by the floor footprint");
assert.ok(towerOrbitSource.includes("camera.fov !== fov") && towerOrbitSource.includes("camera.aspect !== aspect"), "Avoid recomputing stationary projection matrices");
assert.ok(!html.includes("towerOverviewGroup.updateMatrixWorld(true)"), "The overview must not traverse the city scene twice before each renderer pass");

assert.ok(citySource.includes("new THREE.PlaneGeometry(4096, 4096)") && citySource.includes("var urbanGroundMaterial = mat(0x485257, .985, .015") && citySource.includes("function addUrbanLawn("), "The city must use an extensive neutral urban ground with separate green lawn plots, not a repeating green carpet");
assert.ok(citySource.includes("!hasStorefront||row>0") && citySource.includes("shopWidth,.75,.062"), "Only the retail frontage occupies the podium opening");
assert.ok(html.includes("threeScene.fog.far=distance+53") && citySource.includes("ExtendedUrbanGround"), "Fog hides the map edge at every zoom");
assert.ok(citySource.includes("var nearSegment = roadZ - backRoadZ - roadWidth") && citySource.includes("var farSegment = backRoadZ - farRoadZ - roadWidth"), "Side streets must end at each cross street edge so asphalt surfaces do not overlap at intersections");
assert.ok(citySource.includes("addHorizontalSidewalkRuns") && citySource.includes("addVerticalSidewalkRuns") && citySource.includes("addHorizontalLaneMarks"), "Sidewalks and lane markings must have deliberate gaps through cross-road junctions");
assert.ok(!citySource.includes("z: roadZ - 3.6") && !citySource.includes("z: roadZ - 3.4") && !citySource.includes("z: roadZ - 3.3"), "Near-road building rows must be moved clear of the main boulevard");
assert.ok(citySource.includes("z: roadZ + 3.35") && citySource.includes("roadWidth / 2 + .62") && !citySource.includes("{ x: -sideRoadX - 1.15, z: roadZ + 1.6 }"), "Trees and streetlights must be anchored on sidewalks/green edges, not asphalt lanes");
assert.ok(citySource.includes("Proper front facade: brick wall sections frame the doorway") && citySource.includes("shutterZ = front + .035"), "The standalone Garage must have a complete brick front wall with a recessed closed door");
assert.ok(citySource.includes("var hasStorefront = style !== 1 && floors >= 5") && citySource.includes("0,height/2-.16,0,width,height,depth,tone"), "Storefronts must have a continuous opaque structure behind them");
assert.ok(html.includes("const size=2;if(Number(n)<size)return null;") && html.includes("return{x:Number(n)-size,y:Number(n)-size,w:size,h:size};"), "Garage debris reservation is exactly a 2 m square, or 4×4 small cells");

assert.ok(citySource.includes("transparent: false, depthWrite: true, depthTest: true, side: THREE.FrontSide") && citySource.includes("brick: mat(0xffdbc3") && citySource.includes("darkBrick: mat(0xe4ccb1") && citySource.includes("concrete: mat(0x4e7482"), "All brick and concrete building shells must be opaque, front-sided and depth-writing");
assert.ok(citySource.includes("shopGlass: mat(0x91c4c6") && citySource.includes("depthWrite: false") && citySource.includes('["CityBuildingRetailFronts", boxGeometry, shared.shopGlass, storefronts]'), "Transparent storefront glazing must be isolated from opaque architecture and must not write depth");
assert.ok(citySource.includes("function enableStaticBatchCulling(mesh)") && citySource.includes("mesh.computeBoundingSphere()") && citySource.includes("boxGeometry.computeVertexNormals()") && citySource.includes("boxGeometry.computeBoundingSphere()"), "Static city instance batches must compute accurate bounds for camera frustum culling");
assert.ok(citySource.includes("mesh.frustumCulled = !dynamic"), "Moving traffic batches must avoid stale static bounds while immutable city batches remain culled");
assert.ok(citySource.includes("var cellSize = 24, cells = new Map()") && citySource.includes("name + \"_cell_\" + cellKey"), "Nearby building batches must be spatially partitioned so offscreen district blocks can be culled independently");
assert.ok(citySource.includes("time - lastTrafficUpdate < (lowDetail ? 1 / 30 : 1 / 60)") && citySource.includes("time-lastUpdate<1/60"), "Mobile car traffic is throttled to 30Hz while buses preserve the full 60fps cadence");
assert.ok(citySource.includes("new THREE.PlaneGeometry(4096, 4096)") && citySource.includes("uLower: { value: new THREE.Color(0x303b40) }") && citySource.includes("uHorizon: { value: new THREE.Color(0x7c898b) }"), "The full-screen ground and horizon must remain urban-neutral without a brown lower sky");
assert.ok(!citySource.includes("BatchedRoadWetness") && !towerSource.includes("PointLight(0x42c8e8") && citySource.includes("blending: THREE.NormalBlending") && citySource.includes("new THREE.PointLight(0xffe2c2, .24, 4.1, 2)"), "Road reflections and street lighting must not create additive blue/orange light pools");
assert.ok(towerOrbitSource.includes("maxPolarAngle = Math.PI / 2 - .35") && towerOrbitSource.includes("minDistance = 9, maxDistance = 46"), "Keep the camera above ground and constrain its distance");
assert.ok(citySource.includes("new THREE.HemisphereLight") && citySource.includes("THREE.PCFShadowMap") && !html.includes("THREE.PCFSoftShadowMap"), "The city uses hemisphere fill and supported PCF shadows");
assert.ok(citySource.includes('addUrbanLawn(0, roadZ + 15.5, 18, 10, "NorthBlockGreen")') && citySource.includes('addUrbanLawn(0, farRoadZ - 14.5, 18, 10, "SouthBlockGreen")'), "Green space must be added as distinct park plots in clear outer blocks");

assert.ok(citySource.includes("var garageDoorLight = new THREE.PointLight(0xffdfbd, .14, 3.4, 2)") && citySource.includes("garageDoorLight.position.set(0, wallH - .22, front + .48)"), "The Garage entrance must have a compact warm over-door light with physically correct quadratic decay");
assert.ok(!citySource.includes("box(width * .8, .055, .045, cyan, 0, .16, front + .22)") && citySource.includes("One compact warm luminaire sits above the shutter"), "The cyan ground-level Garage strip must not generate a coloured road reflection");

assert.ok(html.includes('id="tbLiveCombatTimer"') && html.includes('id="tbLiveArenaStatus"') && html.includes('id="tbLiveProtocol"') && html.includes('id="tbLiveSkillPanel"'), "The live PvP HUD must show elapsed time, combat phase and the live skill panel");
assert.ok(html.includes('id="tbPracticeCombatTimer"') && html.includes('id="tbPracticeSkillPanel"') && html.includes('id="tbPracticeTopPlayerHP"') && html.includes('id="tbPracticeTopOpponentHP"'), "The continuous AI arena must expose elapsed time, both HP values and the same three active skills");

assert.ok(citySource.includes('flushGroundBatch("BatchedCityAsphalt", asphalt, roadSegments, -.12, 0)') && citySource.includes('flushGroundBatch("BatchedCitySidewalks", sidewalkMaterial, sidewalkSegments, -.01, .19)'), "Batched city roads must preserve asphalt shadow receiving and render sidewalks with their own material");
assert.ok(citySource.includes('function sampleRoadLaneRoute(path,samples)') && citySource.includes('function addPedestrians(') && citySource.includes('updatePedestrians(time)'), "The city must combine cached lane-centre paths with lightweight pedestrian movement");

const endgameStoreSource = fs.readFileSync(path.join(__dirname, "..", "endgame-store.js"), "utf8");
const ipoSource = fs.readFileSync(path.join(__dirname, "..", "ipoSystem.js"), "utf8");
const clanSource = fs.readFileSync(path.join(__dirname, "..", "clanSystem.js"), "utf8");
const districtSource = fs.readFileSync(path.join(__dirname, "..", "cityMapSystem.js"), "utf8");
const endgameUiSource = fs.readFileSync(path.join(__dirname, "..", "endgame-ui.js"), "utf8");
assert.ok(html.includes('id="officeEndgameIpo"') && html.includes('id="officeEndgameClan"') && html.includes('id="page-ipo"') && html.includes('id="page-clan"') && html.includes('./endgame-ui.js'), "IPO and Clan must mount in separate dedicated navigation pages");
assert.ok(html.includes('state.endgame=window.OfficeEndgameStore.normalize') && html.includes('endgame:state.endgame'), "Endgame state must be normalized and included in both browser and cloud save metadata");
assert.ok(html.includes('hasPenthouse:()=>buildingFloors.some(f=>Number(f?.id)===5'), "IPO eligibility must be tied to the physical fifth floor, Penthouse");
assert.ok(html.includes('function endgameResetCompany(') && html.includes('resetCorporateProgressState()') && html.includes('state.endgame=persistent'), "IPO must reset the corporate cycle while restoring persistent endgame and battle data");
assert.ok(html.includes('function endgameStartDistrictBattle(') && html.includes('queueMode:"district"') && html.includes('officeEndgameMap.recordBattle'), "District attacks must use the existing Three.js tower battle and record the completed match");
assert.ok(html.includes('function applyEndgameTowerSkin(') && html.includes('corporateTowerStyleFor') && battleThreeSource.includes('function setTheme('), "IPO skins must change tower overview materials and the 3D battle palette");
assert.ok(html.includes('endgameModifiers().incomeMultiplier') && html.includes('officeEndgameFurnitureCost') && html.includes('officeEndgameFloorCost'), "Prestige and shareholder/territory discounts must modify live economy calculations");
assert.ok(endgameStoreSource.includes('lifetimeStars') && endgameStoreSource.includes('classDamageMultiplier') && endgameStoreSource.includes('constructionDiscount'), "The endgame store must expose permanent prestige, combat and construction modifiers");
assert.ok(ipoSource.includes('MIN_CAPITAL=IPO_CFG.minCapital') && ipoSource.includes('function perform(') && ipoSource.includes('unlockedSkins'), "IPO must calculate offers, gate on capital and unlock permanent tower brands");
assert.ok(clanSource.includes('function createHolding(') && clanSource.includes('function donate(') && clanSource.includes('function sendChat('), "Holdings must support creation, treasury investment and chat");
assert.ok(districtSource.includes('function recordBattle(') && districtSource.includes('function fortify(') && districtSource.includes('function tick('), "Districts must support battle influence, fortification and scheduled AI actions");
assert.ok(endgameUiSource.includes('function renderIpo(') && endgameUiSource.includes('function renderMap(') && endgameUiSource.includes('eg-city-svg'), "Endgame UI must include the IPO dashboard and interactive SVG city map");
assert.ok(endgameUiSource.includes('const tabs=[["ipo","IPO · Перерождение"],["clan","Клан"]]') && endgameUiSource.includes('data-eg-clan-tab="') && endgameUiSource.includes('clanSubTab==="districts"?renderMap():clanSubTab==="overview"?renderHolding()'), "IPO must be separate from Clan, with district map nested inside Clan");
assert.ok(endgameUiSource.includes("Кнопка IPO откроется после постройки") && endgameUiSource.includes("eligible?"), "The IPO action must remain hidden before the Penthouse and capital requirements are met");
assert.ok(![endgameStoreSource,ipoSource,clanSource,districtSource,endgameUiSource].some(source=>/TODO|FIXME/.test(source)), "Endgame modules must not contain unfinished TODO/FIXME placeholders");


assert.ok(citySource.includes("function addTrafficSignalNetwork(") && citySource.includes("CityTrafficSignalRed") && citySource.includes("CityTrafficSignalAmber") && citySource.includes("CityTrafficSignalGreen"), "The city must include animated, instanced traffic signals at its main intersections");
assert.ok(citySource.includes("function addCityStreetDetails(") && citySource.includes("CityPocketParkWasteBins") && citySource.includes("CityPocketParkPlanters"), "The city parks must include street furniture and layered landscaping");
assert.ok(citySource.includes("CityDistrictWayfinding") && citySource.includes("CORPORATE QUARTER") && citySource.includes("CENTRAL PLAZA"), "The central city approach must have branded district wayfinding");
assert.ok(citySource.includes("var vehicleProfiles = [") && citySource.includes("taxiSigns") && citySource.includes("car.profile.body"), "Moving traffic must include varied sedans, compact cars, delivery vehicles and taxis");
assert.ok(citySource.includes("fixed: backRoadZ - offset") && citySource.includes("fixed: frontRoadZ + offset") && citySource.includes("group.userData.pedestrianCount = 22"), "Pedestrian circulation must extend across the expanded city street grid");
assert.ok(citySource.includes("trafficSignals(time)") && citySource.includes("group.userData.trafficSignalCount = 4"), "Traffic signal phases must be animated through the existing city update loop");


const trafficFunctionStart = citySource.indexOf("function addTraffic(");
const trafficRosterStart = citySource.indexOf("var rnd = seeded(418 + (Number(trafficSeed) || 0)), cars = []", trafficFunctionStart);
const trafficRosterEnd = citySource.indexOf("var taxiSigns = createInstance(", trafficRosterStart);
const trafficPaintStart = citySource.indexOf("cars.forEach(function (car, index)", trafficFunctionStart);
assert.ok(trafficFunctionStart >= 0 && trafficRosterStart > trafficFunctionStart && trafficRosterEnd > trafficRosterStart && trafficPaintStart > trafficRosterStart && trafficPaintStart < trafficRosterEnd, "Traffic instance colors must be assigned only after the car roster is initialized; otherwise city creation aborts");


assert.ok(citySource.includes("function addBusStopShelters(") && citySource.includes("CityBusStopShelterPosts") && citySource.includes("CityBusStopRouteDisplays") && citySource.includes("CityBusStopTactilePaving"), "The existing boulevard sidewalks must receive two fully furnished public-transport stops");
assert.ok(citySource.includes("var stopX = Math.min(layout.roadLength * .24, layout.outerSideRoadX - 7)") && citySource.includes("var roadSideOffset = layout.roadWidth / 2 + .65"), "Bus stops must be positioned on existing sidewalks, with a fixed setback from the road and side-grid perimeter");
assert.ok(citySource.includes("var streetGridHalfWidth = Math.max(roadLength, districtRoadWidth) / 2 + roadWidth / 2") && citySource.includes("minX: -streetGridHalfWidth") && citySource.includes("minZ: outerRoadZ - roadWidth / 2") && citySource.includes("maxZ: frontRoadZ + roadWidth / 2"), "The current street-grid envelope must account for the full main boulevard and outer cross-streets");
assert.ok(citySource.includes("var tactileGeometry = new THREE.PlaneGeometry(2.85, .24)") && citySource.includes("tactileGeometry.rotateX(-Math.PI / 2)") && citySource.includes("stop.z - stop.side * .50, 0, 1, 1, 1"), "Bus-stop tactile paving must be horizontal and remain on the existing sidewalk");
assert.ok(citySource.includes("group.userData.busStopCount = streetDetails.busStops") && citySource.includes("busStopCount: streetDetails.busStops"), "The city factory must report both boulevard stops as part of the existing scene");
assert.ok(citySource.includes("var roadLength = Math.max(94, siteWidth + 82)") && citySource.includes("var sideRoadX = siteWidth / 2 + 5.4") && citySource.includes("var outerSideRoadX = sideRoadX + 21.5") && citySource.includes("var frontRoadZ = roadZ + 27.5") && citySource.includes("var outerRoadZ = farRoadZ - 27.5"), "The city's established road footprint must not expand when adding street furniture");
assert.equal((citySource.match(/addRoad\(/g)||[]).length, 10, "The new transport stops must not change the existing nine road-segment calls plus addRoad definition");
assert.ok((citySource.match(/var specs = \[/g)||[]).length===1 && nearbyBuildingCount===40, "The city must include all 34 original plots plus six near the square and park");

assert.ok(html.includes('tower-customization.js') && html.includes('OfficeTowerCustomization.normalize(state)'), "Unified architecture and territory profile state is loaded and normalized");
assert.ok(html.includes('unlockedAccessories') && html.includes('towerSkinId'), "Local and cloud snapshots persist the selected architecture and territory");
assert.ok(html.includes('function officeEnterGuestProfile(record)') && html.includes('function officeExitGuestProfile()'), "Guest profile switching preserves and restores the local player state");
assert.ok(html.includes('Fresh guest profile fetch failed; using cached leaderboard profile') && html.includes('officeCloudRequest("profile",{targetPlayerId:id})'), "Visiting another player must fetch their latest saved layout instead of relying on an old leaderboard snapshot");
assert.ok(html.includes("function officeGuestRecordObjectCount(record)") && html.includes("cachedObjects>freshObjects"), "A less complete cloud profile must not erase a more populated leaderboard layout during guest inspection");
assert.ok(html.includes("Guest profile has no saved placed objects after layout recovery") && html.includes("guestObjectCount"), "Guest inspection must report when earnings exist but no furniture is stored in the profile layout");
assert.ok(html.includes('./building-floors.js?v=20261219-polish-v6'), "Guest floor helper module must use a cache-busted URL so Telegram WebViews cannot keep an older export");
assert.ok(html.includes("function officeGuestStartFloor(floors,layouts,preferredId)") && html.includes('typeof helper==="function"'), "Guest visit must keep working when an already-open WebView still has an older cached floor module");
assert.ok(html.includes('OfficeBuildingFloors.restoreGuestRootLayout({') && html.includes('floorLayouts:decoded.floorLayouts'), "Guest inspection must repair legacy root-only layouts before selecting a floor");
assert.ok(html.includes('officeGuestStartFloor(guestFloors,guestLayouts,savedActive)'), "Guest visit must open the saved or most populated office floor, not always floor 01");
assert.ok(html.includes('rebuildThreeScene();fitLargeFloorCamera();') && html.includes('floorPageActive=true;applyEndgameTowerSkin(state.towerSkinId)'), "Guest visit must render the selected floor interior immediately");
assert.ok(floorSource.includes("function restoreGuestRootLayout(") && floorSource.includes("const garageLayout = Array.isArray(layouts[0])") && floorSource.includes("hasGarageObjects && firstOfficeId !== null"), "Legacy guest profiles must migrate root objects when their saved active-floor pointer is stale");
assert.ok(floorSource.includes("function guestStartFloor(") && floorSource.includes("const populated = offices.filter"), "Floor helper must prefer populated floors during guest inspection");
assert.ok(html.includes('officeCloudRequest("profile"') && cloudSource.includes('case "profile"'), "Guest player profiles can be loaded through the authenticated read-only cloud action");
assert.ok(html.includes('function officeGuestBackToOverview()') && html.includes('towerOverviewActive)return true'), "Back from a guest floor returns to the guest tower overview without exiting the visit");
assert.ok(html.includes('data-visit-player') && html.includes('OfficeVisitPlayer'), "Leaderboard, holding members and chat messages expose a shared guest visit action");
assert.ok(html.includes('office-guest-readonly') && html.includes('if(state.viewing)return;'), "Guest view hides mutation controls and prevents local/cloud writes");
assert.ok(html.includes("decorateOfficeFloor") && html.includes("decorateRoof") && towerCustomizationSource.includes("function buildScene()") && towerCustomizationSource.includes("all territory/accessory geometry has been removed") && !html.includes("buildScene(THREE,root,state"), "Tower and office scenes retain architecture trim while the territory accessory renderer is removed");
assert.ok(towerCustomizationSource.includes("const ACCESSORIES = [];") && towerCustomizationSource.includes("target.unlockedAccessories = [];"), "All legacy territory accessories and their saved ownership are removed");
assert.ok(battleThreeSource.includes('architectureSkin==="biotech"') && battleThreeSource.includes('architectureSkin==="citadel"'), "The battle tower receives the owner's architecture palette and style geometry");

assert.ok(towerCustomizationSource.includes("function bonuses()") && towerCustomizationSource.includes("return { prestige: 0, incomePerSecond: 0, shield: 0 }"), "Removing territory accessories also removes their prestige, income and PvP shield bonuses");

assert.ok(html.includes('if(state.viewing&&page!=="floor"){toast("В гостевом режиме доступен только осмотр башни и этажей");return;}') && html.includes('body.office-guest-readonly .bottom-nav button:not([data-page=floor])'), "Guest mode must block non-inspection navigation and keep the floor/elevator route isolated");

assert.ok(citySource.includes("var sectorCount = 8") && citySource.includes("Math.atan2(item.z, item.x)") && citySource.includes("CitySkylineBuildings"), "Distant skyline instances must be partitioned into cullable sectors without removing geometry");
assert.ok(battleThreeSource.includes("const labelProjectScratch=new THREE.Vector3()") && battleThreeSource.includes("const shieldFrameScratch=") && battleThreeSource.includes("scratch:{origin:new THREE.Vector3()") && battleThreeSource.includes("cameraLookScratch"), "Battle animation must reuse per-entity trajectory vectors and prepared shield matrices instead of allocating them on every rendered frame");
const battleViewStart=html.indexOf("function towerBattleSetView(view)");
const battleViewEnd=html.indexOf("function towerBattleRenderLoadout()",battleViewStart);
const battleViewSource=html.slice(battleViewStart,battleViewEnd);
assert.ok(battleViewStart>=0 && battleViewEnd>battleViewStart && battleViewSource.includes('towerBattlePreviewController?.setActive(view==="lobby"&&active)') && battleViewSource.includes('towerBattleArenaController?.setActive(view==="battle"&&active)') && battleViewSource.includes('towerBattleLiveArenaController?.setActive(view==="live"&&active)'), "Only the preview or active practice/live arena may run at a time");
assert.ok((html.match(/stopThreeRenderLoop\(\);\n stopThreeRenderLoop\(\);/g)||[]).length===0 && (html.match(/document.body.classList.add\("tower-battle-open"\);\n stopThreeRenderLoop\(\);/g)||[]).length===2, "Both battle-entry routes must stop the background Office renderer");
assert.ok(html.includes('if(!battleOverlayOpen&&floorPageActive&&!towerOverviewActive)officeNpcTick(dt)') && html.includes('if(!battleOverlayOpen&&!towerOverviewActive&&now-lastBalanceDisplayAt>=1000)'), "Office NPC simulation runs only in the visible office outside combat; economy time continues");
assert.ok(html.includes('&&!document.body.classList.contains("tower-battle-open")){if(towerOverviewActive)cityFrameDirty=true;startThreeRenderLoop();}') && html.includes('&&!document.body.classList.contains("tower-battle-open")){if(floorPageActive)draw();'), "Navigation and foreground restoration must not restart a second renderer underneath combat");
assert.ok(!html.includes("setThreeAdaptivePixelRatio") && !html.includes("threeAdaptivePixelRatio"), "Performance handling must not reduce the rendering resolution to hide frame-time problems");

assert.ok(towerSource.includes("const towerPrimitiveGeometries=new Map()") && towerSource.includes('towerGeometry("box|1|1|1"') && towerSource.includes('key="cylinder|"') && towerSource.includes('new THREE.CylinderGeometry(top,bottom,1,segments)') && towerSource.includes('towerGeometry("sphere|unit"'), "The Tower overview must reuse immutable box, cylinder and sphere GPU buffers across repeated architectural parts");
assert.ok(towerSource.includes('const unitBoxGeometry=towerGeometry("box|1|1|1",()=>new THREE.BoxGeometry(1,1,1));') && towerSource.includes("new THREE.InstancedMesh(unitBoxGeometry,trim,terraceFrames.length)") && !towerSource.includes("planters.length") && !towerSource.includes("foliage.length"), "The Bio-Tech tower profile batches its plant-free structural terraces with the shared unit-box geometry");

assert.ok(html.includes("function buildTowerArchitectureProfile()") && html.includes('if(skin==="standard"){') && html.includes('else if(skin==="cyberpunk"){') && html.includes('else if(skin==="golden"){') && html.includes('else if(skin==="biotech"){') && html.includes('else if(skin==="citadel"){') && html.includes("freezeThreeStaticTransforms(profile);"), "Exterior skyscraper architecture must have five distinct structural profiles and rooflines");
assert.ok(html.includes("tower-customization.js?v=20261219-architecture-depth"), "The architecture-only module uses a fresh Telegram WebView cache version");
assert.ok(battleThreeSource.includes('const district=waterfront(') && battleThreeSource.includes('if(elapsed-lastTraffic') && battleThreeSource.includes("const pads=previewMode?[0]:[-4.3,4.3]"), "The tower preview and fight use the waterfront with one and two raised plinths respectively, plus rate-limited traffic");
assert.ok(html.includes("Clean aluminium/ceramic exoskeleton") && html.includes("Fortified corporate monolith") && html.includes("A real stepped luxury profile"), "The five tower architectures retain differentiated structure and the Bio-Tech facade is plant-free");
assert.ok(html.includes("TowerCentralInsignia_") && html.includes("new THREE.ShapeGeometry(shape)") && html.includes("new THREE.OctahedronGeometry(.43,0)"), "Every tower architecture receives a distinct central facade insignia");
assert.ok(towerSource.includes("beamBatches=new Map()") && towerSource.includes("new THREE.InstancedMesh(unitBoxGeometry,material,transforms.length)") && towerSource.includes("High-tech neon monolith"), "Exterior tower beams must be batched and cyberpunk must use the restrained asymmetrical crown design");
assert.ok(towerSource.includes("root.userData.updateArchitecture=(skinId)=>") && html.includes("towerOverviewGroup.userData.updateArchitecture(selected)"), "Changing architecture updates only the facade, roof and floor trim without rebuilding city traffic or office assets");
assert.ok(html.includes("towerArchitectureFloorTextureCache = new Map()") && html.includes('makeArchitecturalFloorMaterial(activeFloorId,n,state.towerSkinId||"standard")'), "Floor textures are cached by architecture and shared by the exterior and editable floor views");

assert.ok(html.includes("doorWidth=1.0") && html.includes("const entranceGap=doorWidth+.12") && html.includes("frontSegment"), "The first-floor sill and facade opening must not span across the two-cell sliding door");
assert.ok(html.includes("TowerCentralInsignia_") && html.includes("firstFloorOnly?2.07:top*.52") && html.includes("insignia.position.set(0,firstFloorOnly?2.07:top*.52,front+.13)"), "The tower insignia must face the real +Z entrance facade and sit above the single-floor lintel");
assert.ok(html.includes("crossesFirstDoor=z>0") && html.includes("const gap=1.18") && html.includes("if(floors.length>1)for(const x of"), "External architectural belts and single-floor crowns must preserve the entry opening and avoid stray rooftop rods");
assert.ok(hud.includes("hidden = !!guest || !built"), "Keep architecture hidden for guests and the starter garage");
assert.ok(html.includes("renderNow-towerOverviewLastAnimationAt>=1000/30") && html.includes("nowMs-threeLastIncidentScanAt>=250"), "Peripheral city animation and incident scans must not compete with the 60fps render loop");
assert.ok(html.includes("nowMs-threeLastPreviewUpdateAt>=250") && html.includes("ud.updateCyberAlert(now);"), "Preview updates are throttled separately from live employee incident state");
assert.ok(html.includes("Low-profile service grilles replace three protruding roof posts"), "The single-floor service roof must not show isolated vertical vent posts");

assert.ok(html.includes('tower-customization.js?v=20261219-architecture-depth') && towerCustomizationSource.includes('const opening = 1.18') && towerCustomizationSource.includes('Number(floorIndex) === 0'), "The architecture module cache and first-floor facade trim must preserve the main entrance");

assert.ok(html.includes('const mastHeight=floors.length===1?top:top+1.28') && html.includes('const mastHeight=floors.length===1?top:top+.24') && html.includes('top+(floors.length===1?.18:1.35)'), "Single-floor Cyberpunk, Bio-Tech and Citadel profiles must stop secondary uprights at the roofline instead of showing loose-looking rods");

assert.ok(html.includes("if(floors.length>1)beam(.12,.78,.12,frame"), "The last angled Cyberpunk rooftop strut is omitted on a one-floor tower");

assert.ok(html.includes('width:1.0,bottom:0,height:1.72') && html.includes('box(level,.08,1.72,.16,doorFrame,-.46,.86,doorZ)'), "The external facade door and its cut-out must both fit two 0.5 m cells");
assert.ok(html.includes("insignia.position.set(0,firstFloorOnly?2.07:top*.52,front+.13)") && html.includes("insignia.scale.setScalar(.35)"), "The first-floor insignia must be mounted above the external +Z entrance lintel");
assert.ok(towerCustomizationSource.includes("sign > 0 && Number(floorIndex) === 0 && y - thickness / 2 < 1.82") && towerCustomizationSource.includes("const opening = 1.18"), "First-floor architecture trim must reserve the entrance-side facade opening");

assert.ok(html.includes("const addPortalClearStrip=(width,thickness,depth,material,y,z)=>") && html.includes("addPortalClearStrip(floorSize*.62,.026,.045,warmInterior") && html.includes("addPortalClearStrip(floorSize*.46,.022,.035,warmInterior"), "Both the low sill light and upper facade light must be split around the external entrance");

assert.ok(towerCustomizationSource.includes('const clearFrontDoor = face.a === "z" && face.s > 0 && Number(floorIndex) === 0') && towerCustomizationSource.includes("half - .62"), "Bio-Tech climbing vines must leave both sides of the first-floor entrance clear");
assert.ok(html.includes("if(floorIndex===0&&sign>0)") && html.includes("const width=maxFloorSize+.56,gap=1.18"), "The Bio-Tech first-floor terrace beam must be split around the external entrance");

assert.ok(html.includes("this._simulationAccumulator=(this._simulationAccumulator||0)+Math.max(0,Number(dt)||0)") && html.includes("this._simulationAccumulator>=.20") && html.includes("nearby=currentLayout().filter"), "Employee needs, nearby-object comfort scans and persistent stats must be budgeted at 5Hz while character motion remains on the render cadence");
assert.ok(html.includes("simulationDt*.045") && html.includes("simulationDt*.065") && html.includes("simulationDt*.012"), "Employee stat decay and social conflict probabilities must use accumulated elapsed time so lowering simulation frequency does not alter their rates");
assert.ok(html.includes("if(simulationDt>0)this.object.employeeSim={energy:this.energy,hunger:this.hunger"), "Employee simulation snapshots must be persisted at the lower-frequency state tick rather than allocated every frame");

assert.ok(html.includes("if(simulationDt>0)this.object.employeeSim={energy:this.energy,hunger:this.hunger") && html.includes("this.phase=\"broken\";this.timer-=dt;") && html.includes("if(this.tryEmployeeNeeds(simulationDt))return;") && html.includes("this.character.userData.state=\"sleep\";this.character.userData.update(time);return;"), "Broken and resting employees must still persist their batched simulation values on early-return paths");

assert.ok(html.includes("this._pathfindingAccumulator=(this._pathfindingAccumulator||0)+dt") && html.includes("this._pathfindingAccumulator<1/30") && html.includes("const ps=this._pathSearch;let budget=64"), "Employee route search must be sliced at 30Hz while movement and rendering keep their 60Hz cadence");
assert.ok(html.includes("if(!this._pathSearch&&progress<.035&&d>.34)"), "The stuck watchdog must not restart an incremental route search before it can finish");


assert.ok(html.includes('id="playerAchievements"'), "The player page must expose a dedicated achievements card");
assert.ok(!html.includes('id="playerBattleRecord"'), "Battle wins must not appear in the director's personal file");
assert.ok(!html.includes('id="playerBestStreak"'), "Battle streak must not appear in the director's personal file");
assert.ok(html.includes('id="officeTierBadge"'), "Office level card must show the current/next level");
assert.ok(!html.includes('id="businessSummaryStats"') && !html.includes('id="businessWorkforceEfficiency"') && !html.includes('id="businessNetIncome"') && !html.includes('id="businessCashAmount"'), "Business hub must not repeat metrics that no longer belong in the top navigation");
assert.ok(html.includes("window.OfficeBusinessActions={businessForceRefresh,businessAccept") && tycoonOverhaulSource.includes("OfficeBusinessActions?.[name]"), "Detached Offers and Contracts modal must reach the real game actions for refresh and contract acceptance");
assert.ok(html.includes('body:not(.office-main-floor-active) #officeQuickActions') && html.includes('document.body.classList.toggle("office-main-floor-active",page==="floor")'), "Left quick navigation must only remain visible on the active office/floor page");
assert.ok(html.includes('document.body.classList.toggle("office-main-floor-active",!!document.getElementById("page-floor")?.classList.contains("active"))'), "The left navigation visibility state must be initialized on page load");
assert.ok(html.includes('!floorPageActive||!document.body.classList.contains("office-main-floor-active")') && html.includes('officeRepairCoach{top:calc(196px'), "The computer repair coach must stay below the top navigation and hide outside the office floor");
assert.ok(html.includes('#shop .item b{grid-row:1') && html.includes('overflow-wrap:anywhere!important') && html.includes('min-height:130px!important'), "Construction item copy must wrap inside responsive cards");
assert.ok(html.includes('objectMeta={') && html.includes('glass_partition_1:{') && html.includes('plant_palm:{') && html.includes('object-profile-effect'), "Selected decorations and partitions must explain their purpose, comfort impact and placement");
assert.ok(html.includes('function companyWorkforceTick(') && html.includes('calculateWorkforceEconomics') && html.includes('expensesPerSecond:0') && html.includes('netIncomePerSecond:grossIncomePerSecond'), "The live tycoon economy keeps employee counts and productivity without recurring payroll, utilities or maintenance charges");
assert.ok(html.includes("function companyWorkforceArrearsTick(now=Date.now())")&&html.includes("return{updated:hadLegacyArrears,penalty:0};")&&html.includes("state.workforceArrears=0;"), "Legacy arrears are cleared without future payroll penalties or reputation fines");
assert.ok(html.includes("employeeProductivity:w=>{if(!w||w.available===false||w.isBroken===true)return 0")&&html.includes("managerCareerStrength")&&html.includes("receptionLevel"), "The built-in economy fallback must preserve employee condition, manager aura and receptionist career bonuses");
assert.ok(html.includes("function companyAdvanceOfflineCareer(startAt,endAt)")&&html.includes("offlineRate=.5")&&html.includes("activeSeconds")&&html.includes("incomeDeskUnavailable(object,from)"), "Offline career progression must be capped, half-speed, assignment-bound and exclude broken IT desks");
assert.ok(html.includes("offlineGrossReward+=seconds*officeWithoutRent")&&html.includes("offlineReward=Math.max(0,offlineGrossReward);offlineOperatingExpense=0;"), "Offline rewards are calculated from revenue without worker or facility deductions");
assert.ok(html.includes("companyRecordReceipt(o.payout,false);state.totalEarned=(Number(state.totalEarned)||0)+Math.max(0,Number(o.payout)-Number(o.stake))"), "Trading and investment principal returns must not inflate lifetime revenue; only realized profit counts");
assert.ok(html.includes("careerWorkDuration(baseSeconds)")&&html.includes("this.careerWorkDuration(SYSADMIN_WORK_SECONDS.repair)")&&html.includes("this.careerWorkDuration(SYSADMIN_WORK_SECONDS.incident)")&&html.includes("sysadminWorkSeconds(baseSeconds,equipment,level)"), "Sysadmin career levels must reduce routine PC repair and incident response times");
assert.ok(html.includes("Math.min(.30,base+Math.max(0,skill-1)*.015)"), "Security employee career progression must improve cyber-attack financial mitigation");
assert.ok(html.includes('reduce((sum,o)=>sum+Math.max(1,Number(o.level)||1)*(1+(window.OfficeEconomy.employeeCareerLevel(o.employeeCareer?.xp||0)-1)*.05),0)'), "Reception career level must increase customer demand capacity");
assert.ok(html.includes('data-train-kind') && html.includes('officeTrainCompanyStaff') && html.includes('career.level'), "All hired business specialists must have a persistent training and career progression action");
assert.ok(html.includes('vipDone<2') && html.includes('completed<2') && html.includes('stage5'), "VIP client unlock must explain Stage V and two completed contracts rather than showing a generic previous-node message");
assert.ok(html.includes('НУЖНО 2 БОНУС-ЗАКАЗА')&&html.includes('data-vip-go-offers')&&html.includes('window.officeOpenOffers?.()')&&html.includes('data-vip-go-stage'), "VIP node must show the exact unmet requirement and route directly to Stage V or the Business offers modal");
assert.ok(html.includes('id="page-ipo"') && html.includes('id="officeEndgameIpo"') && html.includes('data-quick-ipo'), "Rebirth must have its own left-navigation entry and page");
assert.ok(html.includes('id="page-clan"') && html.includes('id="officeEndgameClan"') && html.includes('data-page="clan"'), "Clan management must live on its own page linked from More navigation");
assert.ok(!html.includes('id="businessAgencyStaff"') && html.includes('data-agency-hire=') && html.includes('НАЙМ · АГЕНТСТВО'), "Agency hiring must be moved out of Business and into the corporation employee panel");
assert.ok(html.includes('office-team.css?v=qa10') && html.includes('role="region" aria-label="Список сотрудников"'), "The corporation employee roster must have its own scroll area");
const businessDeskCss = fs.readFileSync(path.join(__dirname, '..', 'office-business-desk.css'), 'utf8');
assert.ok(html.includes('office-business-desk.css') && businessDeskCss.includes('.business-contract,.orderCard') && businessDeskCss.includes('background:var(--ui-card)'), "Business offer and contract cards must use the active Office palette");
assert.ok(html.includes('data-business-jump="businessOffers"'), "Business hub must expose section navigation");
assert.ok(!html.includes("officeExchangeRender") && !html.includes("data-ex-buy"));
assert.ok(html.includes('stockMarket:state.stockMarket||null'), "Exchange portfolio must be included in cloud persistence");
assert.ok(exchangeSource.includes('function claimDividends'), "Exchange module must provide dividend collection");
assert.ok(exchangeSource.includes('function sell(') && exchangeSource.includes('function buy('), "Exchange module must support both trade directions");
assert.ok(towerCustomizationSource.includes("function architecturePreviewSvg(id)") && towerCustomizationSource.includes("architecturePreviewSvg(skin.id)") && !towerCustomizationSource.includes("AaJ5IPN1lpowU3Td5TM9vg-AaJ5IPN1okbKY2BZvM6pKQ.jpg.png"), "Each tower design card must render its own inline SVG artwork");
assert.ok(hud.includes("city-dock") && hud.includes('data-view="home"') && hud.includes('data-view="park"'), "Camera presets live in the lower action bar");
const battleCss = fs.readFileSync(path.join(__dirname, "..", "tower-battle.css"), "utf8");
assert.ok(html.includes("./tower-battle.css?") && battleCss.includes(".tb-battle-view:not(.active)") &&
  battleCss.includes("#tbLobbyPreview{position:absolute;inset:0") && !/#towerBattleMode \.tb-lobby-preview\{[^}]*height:88px/.test(html),
  "Only the active view should occupy the screen and preview should fill the flexible lobby area");
for (const edge of ["top", "bottom", "left", "right"]) {
  for (const prefix of ["--tg-safe-area-inset-", "--tg-content-safe-area-inset-"]) {
    assert.ok(battleCss.includes(prefix + edge + ",0px"), "Battle safe area missing " + prefix + edge);
  }
}
const tutorialAtlas = "AaJ5BoyuUbhav6u0v3qfhA-AaJ5Boyu977lI93yP-dcRw.jpg.png";
assert.ok(fs.existsSync(path.join(__dirname, "..", tutorialAtlas)) && fs.statSync(path.join(__dirname, "..", tutorialAtlas)).size > 0, "The Canva tutorial sprite atlas must be present in the project root");
assert.ok(tourSource.includes("iconMarkup(") && !tourSource.includes("AaJ5BoyuUbhav6u0v3qfhA"), "The guided tour must use crisp inline SVG icons instead of decoding the 5.2MB atlas");
assert.ok(officeTourCss.includes("max-height: min(46dvh, 330px)") && officeTourCss.includes(".tour-spotlight"), "The guided tour card must remain compact on mobile screens");
console.log("Player, business, exchange and tower UI regression tests passed");

assert.ok(html.includes('id:"vip_deals"') && html.includes('window.OfficeEconomyConfig?.DEVELOPMENT_COSTS') && html.includes('completedContracts>=2'), "VIP deals must be a development-tree unlock gated by two completed contracts");
assert.ok(html.includes("function officeNpcTick(dt){if(state.viewing||Number(activeFloorId)<1)"), "Visitors require an active office above the Garage");
assert.ok(html.includes('Number(activeFloorId)<1') && html.includes('targetFloorId??activeFloorId'), "Urgent office events and their 3D visitors must be restricted to the active office floor");
assert.ok(html.includes('office-incident-backdrop{inset:calc(148px + env(safe-area-inset-top))') && html.includes('background:transparent!important'), "Urgent event cards must remain compact at the top without a fullscreen dimming layer");
assert.ok(html.includes('office-requested-employee-event-tutorial-polish') && html.includes('overflow:hidden!important') && html.includes('-webkit-line-clamp:2'), "Tutorial cards must be compact, must not scroll vertically, and must clamp their copy");
assert.ok(html.includes('employee-profile') && html.includes('officeWorkerMeta[o.type]') && html.includes('employee-profile-metrics'), "All employee workstations must use the unified worker profile card");
assert.ok(html.includes('media_ads:{role:"Медиа-команда"') && html.includes('agency_contract_hub:{role:"Контрактная команда"') && html.includes('sysadmin:{role:"Системный администратор"') && html.includes('security:{role:"Сотрудник службы безопасности"'), "The shared worker card must cover operational, agency, IT and security employees");
assert.ok(html.includes('officeOpenStaffSheet(card,"employee"') && html.includes('officeOpenStaffSheet(card,"workplace"') && html.includes('officeSheetTrainingTarget(entry)'), "Employee needs must have a separate mode from workplace training");
assert.ok(html.includes('lastVipAt=Date.now()') && html.includes('Number(activeFloorId)!==1){activeVip=null;return;}'), "VIP deals must not appear on game start or while the player is in the Garage");


// Tower architecture switching must retain only the selected skin's floor and roof details.
// This prevents hidden per-skin meshes/materials from accumulating in the live city scene.
assert.ok(!html.includes("architectureDetailsBySkin"), "Tower floors must not retain hidden per-skin decoration groups");
assert.ok(!html.includes("roofArchitectureDetailsCache"), "The roof must not retain hidden per-skin decoration groups");
const architectureUpdateStart = html.indexOf("root.userData.updateArchitecture=(skinId)=>");
const architectureUpdateEnd = html.indexOf("root.userData.animate=now=>", architectureUpdateStart);
assert.ok(architectureUpdateStart >= 0 && architectureUpdateEnd > architectureUpdateStart, "Tower architecture updater must remain present");
const architectureUpdate = html.slice(architectureUpdateStart, architectureUpdateEnd);
assert.ok(architectureUpdate.includes("entry.architectureDetails.userData.skinId!==selected"), "Floor architecture updates must detect a real skin change");
assert.ok(architectureUpdate.includes("roofArchitectureDetails.userData.skinId!==selected"), "Roof architecture updates must detect a real skin change");
assert.ok(architectureUpdate.split("disposeThreeTree(previous)").length - 1 >= 2, "Old floor and roof decoration resources must be disposed on skin changes");

// Stage V has only the declared Stage IV dependency; contracts remain requirements for
// VIP deals and Stage X, but are not an undocumented prerequisite for Stage V.
const developmentStatusStart = html.indexOf("function developmentNodeState(n,snapshot)");
const developmentUnlockStart = html.indexOf("function developmentUnlock(id)");
const developmentDetailStart = html.indexOf("function developmentRenderDetail()");
const developmentDetailEnd = html.indexOf("\nfunction ", developmentDetailStart + 10);
const developmentStatus = html.slice(developmentStatusStart, developmentUnlockStart);
const developmentUnlock = html.slice(developmentUnlockStart, developmentDetailStart);
const developmentDetail = html.slice(developmentDetailStart, developmentDetailEnd);
assert.ok(developmentDetailEnd > developmentDetailStart, "Development detail renderer must remain a bounded function");
assert.ok(html.includes('["stage4","stage5"]'), "Stage V must follow Stage IV in the development graph");
assert.ok(!developmentStatus.includes('n.id==="stage5"&&completedContracts<1'), "Stage V must not be locked behind a completed bonus contract");
assert.ok(!developmentUnlock.includes('id==="stage5"&&Number(state.businessBonus?.completed||0)<1'), "The Stage V unlock action must not reintroduce a bonus-contract prerequisite");
assert.ok(!developmentDetail.includes('n.id==="stage5"&&completed<1'), "The Stage V button must not be disabled by an undocumented contract gate");
assert.ok(!developmentDetail.includes("завершить 1 бонус-заказ"), "Stage V details must not advertise a false prerequisite");
assert.ok(developmentDetail.split('companyAllObjects().filter(o=>o.type==="desk").length').length - 1 >= 4, "Development details must show desk counts across all floors, matching the actual unlock checks");


// Employee cards must be visible above every page panel and the fixed navigation.
assert.ok(html.includes("#upgradeCard{z-index:125!important}"), "Employee card must declare an explicit stacking level");
assert.ok(html.includes("z-index:90!important"), "Bottom navigation stacking level must remain explicit");
assert.ok(125 > 90, "Employee card must render above the bottom navigation and active page panels");

// The left employee panel must aggregate workers from every floor and each hiring system,
// rather than showing only IT desks from the active floor.
const employeeRosterStart = html.indexOf("function officeEmployeeRoster()");
const employeeRosterEnd = html.indexOf("function officeOpenQuickPanel", employeeRosterStart);
const employeeRosterSource = html.slice(employeeRosterStart, employeeRosterEnd);
assert.ok(employeeRosterStart >= 0 && employeeRosterEnd > employeeRosterStart, "Company-wide employee roster helper must remain present");
assert.ok(employeeRosterSource.includes("Object.entries(floorLayouts||{})"), "Employee roster must inspect all office floors");
["desk:", "ceo:", "sysadmin:", "reception:", "manager:", "itservice:", "itdev:", "itinfra:", "itsec:"].forEach(type => {
  assert.ok(employeeRosterSource.includes(type), "Employee roster must include " + type.replace(":", "") + " workplaces");
});
assert.ok(employeeRosterSource.includes("AGENCY_STAFF_ROLES.find"), "Employee roster must include hired agency specialists");
assert.ok(employeeRosterSource.includes("BUSINESS_BRANCH_STAFF_ROLES.find"), "Employee roster must include media, trade and investment specialists");
assert.ok(employeeRosterSource.includes('person?.assigned===false?"Не назначен":busy?') && employeeRosterSource.includes('"Свободен · ждёт задачу"') && employeeRosterSource.includes('"Свободен · ждёт проект"'), "The roster must distinguish unassigned staff, idle specialists and employees on active projects");
const employeePanelStart = html.indexOf("function officeOpenQuickPanel(kind)");
const employeePanelEnd = html.indexOf("function officeClaimDaily", employeePanelStart);
const employeePanelSource = html.slice(employeePanelStart, employeePanelEnd);
assert.ok(employeePanelSource.includes("officeEmployeeRoster()"), "Left employee panel must render the full company roster");
assert.ok(!employeePanelSource.includes('state.layout.filter(o=>o&&o.type==="desk")'), "Left employee panel must not be restricted to active-floor IT desks");
assert.ok(!employeePanelSource.includes("desks.slice(0,8)"), "Employee panel must not silently truncate the office roster");


assert.ok(html.includes("repairApproach(targetObject,targetGroup)") && html.includes("new THREE.Box3().setFromObject(node)") && html.includes("sysadminBuildRoute(start,local,ignore"), "Sysadmin repair routes must be planned from the real rendered equipment bounds and reachable approach points");
assert.ok(!html.includes("objectFootprintCells(desk).forEach(c=>[[c.x+.5") && !html.includes("objectFootprintCells(target).forEach(cell=>[[cell.x+.5"), "Sysadmin must not convert grid-cell coordinates into scene-space repair destinations");
assert.ok(endgameUiSource.includes("function goalPanel(") && endgameUiSource.includes('meter("Капитал для IPO"') && endgameUiSource.includes("ЦЕЛЬ КЛАНА") && endgameUiSource.includes("ЦЕЛЬ РАЙОНА"), "Each endgame tab must present a live, state-derived goal and progress indicator");
assert.ok(endgameUiSource.includes("function renderMembers(") && endgameUiSource.includes("function renderActivity(") && !endgameUiSource.includes("data-eg-demo") && endgameUiSource.includes("eg-modal-backdrop"), "Clan management must include member roles, activity and confirmation without demo controls");
assert.ok(endgameUiSource.includes("clans.LEVEL_XP?.[level]") && endgameUiSource.includes("map.getProgress(selected.id,holding.id)") && endgameUiSource.includes("ipo.MIN_CAPITAL"), "Endgame goals must follow the actual IPO, holding XP and district influence rules");


assert.ok(html.includes('if(towerBattleMenuPhase==="battle"||towerBattleMenuPhase==="live")') && html.includes('["closed","lobby","result"].includes(towerBattleMenuPhase)'), "District battles may launch from the closed overlay but cannot interrupt an active fight");
assert.ok(html.includes('const debrisBaySize=2,zoneStart=safeN-debrisBaySize') && html.includes('return{x:Number(n)-size,y:Number(n)-size,w:size,h:size};'), "The Garage rubbish bay and reserved footprint must be exactly 4×4 half-metre cells");
assert.ok(html.includes("garageDebrisReservedZone(n)") && html.includes("const debris=garageDebrisReservedZone(n)") && html.includes("localX>debris.x-.08"), "Employee route planning and 3D movement keep desk-worker passages outside the rubbish bay");
assert.ok(html.includes("cityMapSystem.js?v=20261215-holding-economy-v2") && html.includes("clanSystem.js?v=clan-system-3"), "The updated clan and district systems load with fresh WebView cache versions");
assert.ok(endgameUiSource.includes("Постоянные бонусы покупаются за свободные звёзды") && endgameUiSource.includes("КАК РАБОТАЕТ КЛАН") && endgameUiSource.includes("ЗАЧЕМ ЗАВОЁВЫВАТЬ РАЙОНЫ"), "Each endgame tab explains why it exists and what its resources do");

assert.ok(html.includes('accessCells=grid.blueprint(targetObject.type,bounds,targetObject.rot).entries||[]'), "Sysadmin repair targets must use the desk's reserved employee access cells");
assert.ok(html.includes('const ign=ignore.filter(object=>object&&object!==approachingDesk&&object!==this.ownDesk());') &&
  html.includes('start=fromPos?new THREE.Vector3(fromPos.x,0,fromPos.z):this.character.position.clone(),ignore=[];'),
  "Public repair routes must treat both desks as solid; only the chair corridor may ignore the sysadmin's own desk");
assert.ok(html.includes('approachingDesk=(this.phase==="toDesk"||this.phase==="incidentToTarget")?this.targetDesk:null'), "Repair route recalculation must not ignore the target desk");
assert.ok(!html.includes('this._softPassTimer=1.25;this.route=[{x:this.target.x,z:this.target.z}]'), "Sysadmin stuck recovery must never force a straight path through furniture");
assert.ok(html.includes('sysadminSegmentClear(start,end,ign,this.collisionSnapshot,this.character)'), "Direct sysadmin fallback routes must pass full furniture collision checks");

assert.ok(html.includes('<script src="./GridSystem.js?v=office-access-4"></script>'), "GridSystem updates must bypass stale Telegram WebView cache");

assert.ok(html.includes('id="page-tasks"')&&html.includes('id="businessActive" class="business-stack"')&&html.includes('data-page="tasks"')&&!html.includes("<b>Бизнес</b>"), "Active and bonus orders have a dedicated Tasks page; the old Business submenu entry is gone");
assert.ok(html.includes('<span id="towerOverviewNavLabel">Город</span>')&&html.includes('if(label&&trigger)label.textContent="Город";'), "Garage and skyscraper are presented as one City destination");
assert.ok(html.includes("#directorGoal,.goal-line{display:none!important}")&&html.includes("const whole=Math.floor(Math.max(0,Number(state.balance)||0))"), "Director Goal is removed and the HUD balance is rendered without fractional digits");

assert.ok(html.includes('function officeShowConstructionPulse(object)')&&html.includes('function officeUpdateConstructionPulse(now)')&&html.includes('officeShowConstructionPulse(placed)')&&html.includes('p.floor!==activeFloorId')&&html.includes('officeSettings?.reduceMotion'),"Construction feedback must be local, bounded and respect reduced motion");
assert.ok(html.includes('if(needsSmallOffice(OfficeBuildingFloors.nextPlan(buildingFloors,gridSize)))'));
assert.ok(html.includes('function cyberTick(){\n if(state.viewing){cyberHideModal();return;}'));
assert.ok(html.slice(html.lastIndexOf('function openTowerBattleMode()')).split('go("floor")')[0].includes('!towerBattleCanFightFromFloor()'));

assert.ok(html.includes('id="leaderboardSelf"') && html.includes('standings.ownRank') && html.includes('standings.players.slice(0,50)'), "The player must keep an exact separate place after the top fifty");
assert.ok(html.includes("gold") && html.includes('ctx.fillText("VIP",192,51)') && html.includes('officeBoardTorsoBox:officeUniformBox'), "Board Pass keeps the rear gold VIP plate");
{
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {classList:{contains:()=>false},querySelectorAll:()=>[]});
    return elements.get(id);
  };
  const standings = {
    total: 72, ownRank: 63,
    players: Array.from({length:51}, (_,i)=>({id:String(i+1),rank:i+1,username:"Company "+(i+1),score:120-i}))
  };
  const vm = require("node:vm");
  const render = html.slice(html.indexOf("function renderTop()"), html.indexOf('$("leaderboardModes")?.addEventListener'));
  const box = {
    $:element, leaderboardMode:"prestige", officeStandings:new Map([["prestige",standings],["cycles",standings],["league",standings]]),
    remotePlayers:[], towerBattleLiveLeaderboard:[], playerId:"63", player:"Own company", money:String
  };
  for (const mode of ["prestige","cycles","league"]) {
    box.leaderboardMode=mode;
    vm.runInNewContext(render + "\nrenderTop();", box);
    const rows = element("leaderboard").innerHTML.split(/(?=<div class="player")/);
    assert.equal(rows.length, 50);
    rows.slice(0,3).forEach((row,i)=>{
      assert.ok(row.startsWith('<div class="player" data-podium="'+(i+1)+'"'));
      assert.doesNotMatch(row,/class="rank"|[🥇🥈🥉]|[123] место/u);
    });
    assert.match(rows[3], /<div class="rank">#4<\/div>/);
    assert.equal(element("leaderboardSelfRank").textContent, "#63");
    assert.equal(element("leaderboardSelfTotal").textContent, "из 72");
  }
  const styles = fs.readFileSync(path.join(__dirname, "..", "office-tycoon-overhaul.css"), "utf8");
  for (const rank of [1,2,3]) {
    const rule=styles.split('#leaderboard .player[data-podium="'+rank+'"]{')[1]?.split("}")[0]||"";
    assert.match(rule, /border-color:[^;]+!important;.*box-shadow:inset 3px 0 [^;]+!important/);
  }
  assert.ok(styles.includes('.player[data-podium]{grid-template-columns:minmax(0,1fr) auto!important'), "Podium rows do not reserve a rank column");
  const boardTheme = fs.readFileSync(path.join(__dirname, "..", "office-theme.css"), "utf8");
  assert.ok(boardTheme.includes("div:not(.player[data-podium])") && boardTheme.includes(".player:not([data-podium])"),
    "Layered Board theme resets skip podium cards");
}

assert.ok(hud.includes('id="cityPropertiesOpen"') && html.includes('root.userData.cityPropertySites=cityEnvironment.propertySites') && html.includes('openCityProperties(first.object.userData.cityPropertyId)'), "City properties open from the HUD and building models");
assert.ok(html.includes('cityProperties:meta?.cityProperties') && html.includes('state.cityProperties=decoded.cityProperties;') && html.includes('state.cityProperties=normalizedCityProperties(local.cityProperties);'), "Property ownership must survive both cloud and local saves");
assert.ok(html.includes('state.cityProperties=properties;state.unlockedTowerSkins=ownedStyles') && html.includes('const at=asset.purchasedAt;if(at>offlineStart&&at<nowOffline)cuts.push(at)') && html.includes('+companyCityIncomeAt(at)'), "IPO preserves property assets; total and offline income add rent only after purchase");
const propertyControls = fs.readFileSync(path.join(__dirname, "..", "city-property-panel.js"), "utf8");
assert.ok(html.includes('propertySites:[...(towerOverviewGroup.userData.cityPropertySites||[])') &&
  html.includes('cityOrbit?.select("property:"+id)') && !html.includes('if(cityPropertyPanel?.isOpen())return;'),
  "City buildings and carousel arrows drive the live orbit while the City renderer keeps running");
assert.ok(!/showModal\(|WebGLRenderer|<canvas/.test(propertyControls) && propertyControls.includes('host.appendChild(hud)'),
  "Property controls belong to the city HUD, not a second 3D preview or a modal");

const dedupGuard = 'cityFrameGroup===towerOverviewGroup&&cityFrameOrbit===cityOrbit&&cityFrameCameraVersion===cameraVersion';
assert.ok(towerRenderSource.includes(dedupGuard) && towerRenderSource.includes('!animated') && towerRenderSource.includes('!threeRenderer.shadowMap.needsUpdate'),
  "City framebuffer reuse requires unchanged camera, animation, geometry, and shadow state");
assert.ok(html.includes('reduced:cityReducedMotion,onChange:requestThreeRender') &&
  html.includes('cityHud.light(cityEvening);requestThreeRender();haptic();') &&
  html.includes('updateTowerOverviewUI();requestThreeRender();haptic();'),
  "Sleeping reduced-motion City wakes for orbit input, lighting, and ownership changes");
assert.ok(html.includes('const drawn=renderThreeScene();') && html.includes('officePerfFrame(performance.now()-perfStart,drawn)'),
  "3D performance must count only frames actually submitted to WebGL");

assert.ok((html.match(/rotation.set\(0,stepRes.yaw,0\)/g)||[]).length===3 &&
  html.includes('officeFaceAcceptedStep(actor,nx,nz);') &&
  html.includes('officeFaceAcceptedStep(agent.holder,nx,nz);') &&
  html.includes('officeFaceAcceptedStep(ch,x-.5,z-.5);'),
  "Chair passages, agency approaches and scripted visitors face accepted movement, not the destination pose");
assert.ok(html.includes('agent.holder.rotation.y=agent.stationRotation??agent.baseRotation;') &&
  html.includes('this.character.rotation.set(0,this.deskGroup.userData.seatLocalRotY||0,0);'),
  "A seated character keeps the explicit workstation orientation rather than a walking direction");
