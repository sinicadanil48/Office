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
  'if(basementEarthGroup)basementEarthGroup.visible=true;'
];
for (const token of required) {
  assert.ok(html.includes(token), "Missing interface contract: " + token);
}
assert.ok(!html.includes('box(level,7.48,.06,.12,frame,0,.12,3.72)'), "The unconditional front beam should be removed");
assert.ok(html.includes('stateClass=status==="available"?"available"'), "Development dependencies should expose available paths");
console.log("Interface regression: " + required.length + " contracts passed");
