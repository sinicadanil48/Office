const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const tourJs = fs.readFileSync(path.join(__dirname, "..", "office-tutorial-tour.js"), "utf8");
const tourCss = fs.readFileSync(path.join(__dirname, "..", "office-tutorial-tour.css"), "utf8");

const requiredIds = [
  "hud-balance",
  "hud-income",
  "hud-prestige",
  "hud-comfort",
  "office-deal",
  "office-build",
  "office-move",
  "office-sell",
  "office-lift",
  "team-open",
  "team-focus",
  "tasks-offers",
  "player-tier",
  "player-daily",
  "player-achievements",
  "player-floor-buy",
  "dev-stage3",
  "dev-stage5",
  "city-overview",
  "city-style",
  "battle-arena",
  "ipo-overview",
  "offline-income",
  "top-settings",
  "clan-soon",
];
for (const id of requiredIds) {
  assert.ok(tourJs.includes(`id: "${id}"`), "missing interactive tour step: " + id);
}
assert.ok(html.includes("./office-tutorial-tour.js") && html.includes("./office-tutorial-tour.css"), "index.html must mount the modular interactive guided tour");
assert.ok(tourJs.includes('id = "officeTourProgress"') || tourJs.includes('id="officeTourProgress"'), "tour must expose accessible progressbar");
assert.ok(tourJs.includes("aria-valuetext") && tourJs.includes("officeTourProgressFill"), "tour progressbar must expose accessible values and fill bar");
assert.ok(tourJs.includes("openAction:") && tourJs.includes("runOpenAction"), "tour steps must auto-open their real destination tab or modal");
assert.ok(tourJs.includes("applySpotlightAndPosition") && tourCss.includes(".tour-spotlight"), "tour must render a spotlight cutout around target elements");
assert.ok(tourJs.includes("office_tutorial_progress_v2:") && tourJs.includes("office_tutorial_pending:"), "tour must persist v2 progress and migrate legacy pending flags");
assert.ok(tourJs.includes("root.__officeTutorialReplay = function ()") && tourJs.includes("root.__officeTutorialOpenToc = function ()"), "tour must be replayable and expose TOC");
assert.ok(html.includes('id="playerTourReplay"') && html.includes('id="playerTourToc"'), "Player profile must expose replay and TOC buttons");
assert.ok(html.includes("Награда за минуту:"), "business offers must expose reward relative to completion time");
assert.ok(!tourJs.includes("Биржа") && !tourJs.includes("-15%") && !tourJs.includes("openMore:\"exchange\""), "tour must not reference removed legacy routes");
assert.ok(html.includes("garageFixedAccessExclusionZones(size)"), "waste and cabinet access zones must both be registered");
assert.ok(html.includes("fitGarageObjectInsideRoom(root)"), "stored garage models must fit within the floor");
assert.ok(html.includes("garagePreviewCorrection=fitGarageObjectInsideRoom(p.ghost)"), "the placement preview must use the same garage bounds");
console.log("Tutorial progression and garage boundary safeguards passed");
