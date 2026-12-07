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
console.log("Interface regression: " + required.length + " contracts passed");
