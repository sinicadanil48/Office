const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Customization = require("../tower-customization.js");

assert.equal(Customization.SKINS.length, 5, "the five tower architecture styles remain available");
assert.deepEqual(Customization.SKINS.map(item => item.id), ["standard", "cyberpunk", "golden", "biotech", "citadel"]);
assert.equal(Customization.ACCESSORIES.length, 0, "all territory accessories are removed");
// Architecture profile levels are always clamped to purchased floors.
assert.deepEqual(Customization.resolveProfileLevels(1, [0, .34, .68, .99]), [0], "one purchased floor must have only one facade belt level");
assert.deepEqual(Customization.resolveProfileLevels(2, [0, .34, .68, .99]), [0, 1], "two purchased floors must not produce a third profile level");
assert.deepEqual(Customization.resolveProfileLevels(5, [0, .28, .56, .99]), [0, 1, 2, 4], "five floors keep distinct facade levels within their actual stack");
assert.deepEqual(Customization.resolveProfileLevels(0, [0, .5, 1]), [], "an empty tower has no facade levels");
assert.deepEqual(Customization.resolveProfileLevels(99, [0, .5, 1]), [0, 2, 4], "profile levels are capped at the five purchasable floors");

assert.ok(Customization.SKINS.every(skin => skin.currency === "cash"), "all paid architecture styles use in-game cash");
const architecturePreviews = Customization.SKINS.map(skin => Customization.architecturePreviewSvg(skin.id));
assert.equal(new Set(architecturePreviews).size, 5, "each tower architecture must have a distinct vector preview");
assert.ok(architecturePreviews.every(svg => svg.startsWith("<svg ") && svg.includes("</svg>") && !svg.includes("<image") && !svg.includes("<foreignObject") && !svg.includes('href="http') && !svg.includes('src="http')), "architecture previews must be complete, self-contained SVG without raster or external assets");

const site = Customization.calculateSiteLayout(6.3, {
  site: { siteWidth: 17.8, siteDepth: 15.1, roadZ: 6.379, roadWidth: 3.7 }
});
assert.ok(site.maxZ < site.roadNearEdge, "the tower podium keeps its road clearance");
assert.ok(site.towerKeepOut.maxX < site.maxX && site.towerKeepOut.minX > site.minX, "the tower footprint remains inside its private plot");
for (const removed of ["entrance", "fountain", "parking", "park", "billboard", "pylon"]) assert.equal(Object.prototype.hasOwnProperty.call(site, removed), false, "site layout no longer tracks accessory placement: " + removed);

const migrated = Customization.normalize({
  endgame: { ipo: { selectedSkin: "cyberpunk", unlockedSkins: ["standard", "cyberpunk", "golden"] } },
  unlockedAccessories: ["entrance", "parking", "fountain"]
});
assert.equal(migrated.towerSkinId, "cyberpunk", "legacy IPO selection migrates into the unified tower skin");
assert.deepEqual(migrated.unlockedTowerSkins, ["standard", "cyberpunk", "golden"]);
assert.deepEqual(migrated.unlockedAccessories, [], "legacy accessory ownership and bonuses are cleared");

assert.deepEqual(Customization.bonuses(migrated), {
  prestige: 0,
  incomePerSecond: 0,
  shield: 0
}, "removed territory accessories no longer grant gameplay bonuses");

assert.deepEqual(Customization.palette("citadel"), {
  main: 0xff4a55,
  deep: 0x252b35,
  glass: 0x4a5565,
  bright: 0x8997a9,
  secondary: 0xe52f48,
  style: "citadel"
});

let cash = 500000;
let saveCalls = 0;
let applyCalls = 0;
let changeCalls = 0;
const profile = { towerSkinId: "standard", unlockedTowerSkins: ["standard"], unlockedAccessories: [] };
const manager = Customization.create({
  getProfile: () => profile,
  getBalance: () => cash,
  spendCash: amount => { if (cash < amount) return false; cash -= amount; return true; },
  applySkin: () => { applyCalls++; },
  save: () => { saveCalls++; },
  onChange: () => { changeCalls++; }
});
assert.deepEqual(manager.buyAccessory("parking"), { ok: false, reason: "removed" });

assert.equal(manager.buySkin("cyberpunk").ok, true);
assert.equal(profile.towerSkinId, "cyberpunk");
assert.equal(manager.buySkin("golden").ok, true, "Golden Emirate remains purchasable with in-game cash");
assert.equal(manager.buySkin("citadel").ok, true, "Citadel remains purchasable with in-game cash");
assert.equal(profile.towerSkinId, "citadel");
assert.equal(Customization.SKINS.find(skin => skin.id === "golden").currency, "cash");
assert.equal(Customization.SKINS.find(skin => skin.id === "citadel").currency, "cash");
assert.equal(manager.selectSkin("standard"), true);
assert.equal(applyCalls, 4, "every style purchase or selection applies the scene exactly once");
assert.equal(changeCalls, 4, "each successful style action persists one change");
assert.equal(saveCalls, 4, "each successful style action is saved");
assert.equal(manager.selectSkin("standard"), true, "selecting the already active style is a no-op");
assert.equal(applyCalls, 4, "selecting the active style does not trigger a redundant scene refresh");

const readOnly = Customization.create({
  getProfile: () => profile,
  isReadOnly: () => true,
  spendCash: () => { throw new Error("read-only visit must not spend"); }
});
assert.deepEqual(readOnly.buyAccessory("fountain"), { ok: false, reason: "removed" });
assert.deepEqual(readOnly.buySkin("biotech"), { ok: false, reason: "readonly" });
assert.equal(readOnly.selectSkin("citadel"), false);

const designSource = fs.readFileSync(path.join(__dirname, "..", "tower-customization.js"), "utf8");
const floorDecoration = designSource.slice(designSource.indexOf("function decorateFloor("), designSource.indexOf("function decorateRoof("));
const roomDecoration = designSource.slice(designSource.indexOf("function decorateOfficeFloor("), designSource.indexOf("function ensureStyles("));
assert.ok(designSource.includes("const ACCESSORIES = [];"), "the accessory catalog is empty");
assert.ok(designSource.includes("function buildScene()") && designSource.includes("all territory/accessory geometry has been removed"), "the old territory scene entry point is retained only as a harmless compatibility stub");
assert.ok(!designSource.includes("data-tc-buy-accessory") && !designSource.includes("Территория / Экстерьер"), "the UI no longer offers accessory purchases or a territory tab");
assert.ok(!floorDecoration.includes("foliage") && !floorDecoration.includes("planter") && !floorDecoration.includes("makePlant"), "exterior architecture trim contains no plants or planters");
assert.ok(roomDecoration.includes("wallMountedVines") && roomDecoration.includes("growingOffice") && roomDecoration.includes("vineStemGeometry"), "the Eco-Techno Park office uses wall-mounted climbing vines and flowering plants");
assert.ok(roomDecoration.includes("addInstanced(THREE,group") && roomDecoration.includes("walkableClearance") && !roomDecoration.includes("createPottedPlant"), "the vertical garden is batched and keeps walkable floor cells clear");
assert.ok(floorDecoration.includes("addInstanced(THREE,parent,unitBox") && floorDecoration.includes("boxBatches"), "exterior profile beams are instanced by material to reduce draw calls");
assert.ok(roomDecoration.includes("walkableClearance"), "the room architecture trim documents its clear floor envelope");
assert.ok(roomDecoration.includes("addFloorLine") && roomDecoration.includes("addFrontPanel") && roomDecoration.includes("addLeftPanel"), "each style has floor inlays and two-wall architectural panels");
assert.ok(roomDecoration.includes("addLeftPanel=") && roomDecoration.includes("wallMountedVines"), "the living facade detail attaches to both cutaway office walls");

console.log("Architecture-only customization, instancing, vertical garden and floor-clearance checks passed");
assert.doesNotMatch(roomDecoration,/wallRail|verticalWallAccent/);
assert.match(roomDecoration,/addFrontPanel\(size\+\.06/);
