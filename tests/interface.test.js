const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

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
  'slabThickness=Number(floor.id)===0?.28:.12',
  'spacing=1.32',
  'copy.opacity=.13',
  'copy.opacity=.12',
  'if(basementEarthGroup)basementEarthGroup.visible=true;',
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
  'let upperFloorSoilGroup=null;',
  'threeCamera.position.set(11.5,Math.max(18,count*2.8+5.4),14.5)'
];
for (const token of required) {
  assert.ok(html.includes(token), "Missing interface contract: " + token);
}
assert.ok(!html.includes('box(level,7.48,.06,.12,frame,0,.12,3.72)'), "The unconditional front beam should be removed");
assert.ok(html.includes('status==="available"?"available"'), "Development dependencies should expose available paths");
assert.ok(!html.includes('towerBuildOverview(true);threeBuildingStackSignature=signature;'), "The normal office scene must not draw a duplicate building stack");
assert.ok(html.includes('soil.position.set(-UPPER_FLOOR_WORLD_OFFSET,-1.32,-UPPER_FLOOR_WORLD_OFFSET)'), "Upper-floor mode must preserve basement soil columns");
assert.ok(html.includes('developmentCenter(true);});'), "Tapping the development detail card must refocus the selected node");
assert.ok(html.includes('id="navMoreButton"') && html.includes('office-live-hud-and-tab-design'), "The compact command deck and tab styles must be present");
const towerStart = html.indexOf("function towerBuildOverview(");
const towerEnd = html.indexOf("\nlet upperFloorSoilGroup", towerStart);
assert.ok(towerStart >= 0 && towerEnd > towerStart, "Tower overview renderer must remain a distinct block");
const towerSource = html.slice(towerStart, towerEnd);
assert.ok(towerSource.includes("floorGroups=[],spacing=1.32"), "Tower floors must use the 1.32-unit physical floor pitch");
assert.ok(towerSource.includes("createTowerLayoutModel(level,o)"), "Tower overview must use the shared office furniture renderer");
assert.ok(towerSource.includes("floorSurface=makeMat(Number(floor.id)===0?0x777b7c:0x55595d"), "Tower floor finish must match the office room palette");
assert.ok(html.includes('pointer-events:none!important;touch-action:none'), "Tower UI overlay must let gestures reach the 3D canvas");
assert.ok(html.includes('canvas.addEventListener("pointerdown",e=>'), "Tower orbit gestures must be captured on the 3D canvas");
assert.ok(html.includes('moveByScreen(dx,dy)'), "Tower view must support actual panning");
assert.ok(html.includes('data-pan="left"') && html.includes('data-pan="right"'), "Tower view must expose directional pan controls");
assert.ok(html.includes('towerOrbitPanY=0'), "Tower camera target must support vertical panning");
assert.ok(html.includes('?"grid":"none"'), "Floor selector must use its two-column vertical-arrow grid");
assert.ok(html.includes('grid-template-columns:38px minmax(0,1fr)') && html.includes('grid-template-rows:38px 38px'), "Floor up/down arrows must be stacked vertically");
assert.ok(html.includes('office-dark-tabs-navigation-20261207') && html.includes('.modal-page{background:rgba(10,18,31,.97)!important'), "Navigation and tab interiors must use the dark theme");
assert.ok(html.includes('dev-map-toolbar{top:calc(env(safe-area-inset-top,0px) + 76px)!important'), "Development map toolbar must sit higher");

const towerControllerStart = html.indexOf("// Tower interaction controller shares the application IIFE");
const threeCanvasDeclaration = html.indexOf("const threeCanvas=");
const threeCanvasScriptStart = html.lastIndexOf("<script", threeCanvasDeclaration);
const threeCanvasScriptEnd = html.indexOf("</script>", threeCanvasDeclaration);
assert.ok(threeCanvasDeclaration >= 0 && threeCanvasScriptStart >= 0 && threeCanvasScriptEnd > threeCanvasDeclaration, "Main 3D application script must exist");
assert.ok(towerControllerStart > threeCanvasDeclaration && towerControllerStart > threeCanvasScriptStart && towerControllerStart < threeCanvasScriptEnd, "Tower controller must initialize after threeCanvas inside the same app IIFE");
assert.ok(!html.includes('<script id="office-main-tower-controls-20261207">'), "Tower controller must not be isolated from private scene state");

const threeCanvasDeclaration = html.indexOf("const threeCanvas=");
const towerControllerPosition = html.indexOf("// Tower interaction controller shares the application IIFE");
const threeCanvasScriptStart = html.lastIndexOf("<script", threeCanvasDeclaration);
const threeCanvasScriptEnd = html.indexOf("</script>", threeCanvasDeclaration);
assert.ok(threeCanvasDeclaration >= 0 && towerControllerPosition > threeCanvasDeclaration, "Tower controller must initialize after threeCanvas is declared");
assert.ok(towerControllerPosition > threeCanvasScriptStart && towerControllerPosition < threeCanvasScriptEnd, "Tower controller must be inside the same script as threeCanvas");
console.log("Interface regression: " + required.length + " contracts passed");
