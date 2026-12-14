const assert = require("node:assert/strict");
const Customization = require("../tower-customization.js");

assert.equal(Customization.SKINS.length, 5, "all five architecture skins are registered");
assert.equal(Customization.ACCESSORIES.length, 6, "all six territory accessories are registered");
assert.deepEqual(Customization.SKINS.map(item => item.id), ["standard", "cyberpunk", "golden", "biotech", "citadel"]);
assert.equal(new Set(Customization.ACCESSORIES.map(item => item.slot)).size, 6, "each accessory owns a dedicated automatic slot");

const site = Customization.calculateSiteLayout(6.3, {
  site: { siteWidth: 17.8, siteDepth: 15.1, roadZ: 6.379, roadWidth: 3.7 }
});
assert.ok(site.maxZ < site.roadNearEdge, "The architectural podium must stop before the road edge");
assert.ok(Math.abs((site.roadNearEdge - site.maxZ) - site.roadClearance) < 1e-9, "The podium must preserve its defined road safety clearance");
assert.ok(site.entrance.z + 0.92 <= site.maxZ, "The VIP carpet and entry steps must remain on the podium");
assert.ok(site.entrance.z + 1.0 <= site.maxZ, "The full cantilever canopy projection must stay behind the podium edge");
assert.ok(site.fountain.x - 1.12 - 0.24 >= site.minX, "The fountain's left lounge bench must remain inside the property line");
assert.ok(site.parking.x + 1.78 + 0.14 <= site.maxX, "The outer EV charging column must remain inside the property line");
assert.ok(site.fountain.x - site.fountain.radius >= site.minX && site.fountain.x + site.fountain.radius <= site.maxX, "The complete fountain bowl must fit inside the property boundary");
assert.ok(site.parking.x - site.parking.width / 2 >= site.minX && site.parking.x + site.parking.width / 2 <= site.maxX, "The full EV parking pavilion must fit inside the property boundary");
assert.ok(site.park.z - site.park.depth / 2 >= site.minZ && site.park.z + site.park.depth / 2 <= site.maxZ, "The sculpture garden must fit inside the property boundary");
assert.ok(site.billboard.x - site.billboard.width / 2 >= site.minX && site.billboard.x + site.billboard.width / 2 <= site.maxX, "The curved media billboard must stay inside the property boundary");
assert.ok(site.pylon.x + site.pylon.radius <= site.maxX, "The Tesla pylon must stay inside the property boundary");
const tower = site.towerKeepOut;
assert.ok(site.maxX < 9 && site.minX > -9, "The redesigned estate must remain inside the city-owned plot");
assert.ok(site.entrance.z >= tower.maxZ + 0.10, "The complete grand entrance must begin outside the tower facade");
assert.ok(site.entrance.z + 1.0 <= site.maxZ, "The entrance canopy must remain within the private apron and clear of the public road");
assert.ok(Math.abs(site.fountain.x) - site.fountain.extent >= tower.maxX + site.towerKeepOut.clearance - 1e-9, "The fountain, lamps and lounge benches must sit beyond the left-side tower keep-out envelope");
assert.ok(site.parking.x - site.parking.extent >= tower.maxX + site.towerKeepOut.clearance - 1e-9, "The full EV pavilion, charging columns and solar canopy must sit outside the right-side tower keep-out envelope");
assert.ok(site.parking.x + site.parking.extent <= site.maxX + 1e-9, "The complete charging pavilion must remain within the private property boundary");
assert.ok(site.park.z + site.park.depth / 2 <= tower.minZ - 0.45, "The sculpture garden must clear the rear facade");
assert.ok(site.park.width / 2 >= 2.78, "Layered garden tree crowns and branch tips must remain inside the paved garden court");
assert.ok(Math.abs(site.billboard.x) - site.billboard.width / 2 >= tower.maxX + site.towerKeepOut.clearance - 1e-9, "The media billboard must not intersect the skyscraper footprint");
assert.ok(site.pylon.x + site.pylon.radius <= site.maxX, "The pylon must remain within the widened private plot");
assert.ok(site.roadClearance >= 0.25, "Road clearance must never be less than 25 cm");

const designSource = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "tower-customization.js"), "utf8");
for (const nodeName of ["VIPAtriumGrandEntrance", "GrandMusicFountainBasin", "ExecutiveEVChargingPavilion", "ExecutiveSculptureGarden", "CurvedCorporateSkyBillboard", "OrbitalTeslaEnergyPylon", "CorporateGraniteMarbleStylobate"]) {
  assert.ok(designSource.includes('name = "' + nodeName + '"'), "The full premium 3D assembly must include " + nodeName);
}
assert.ok(designSource.includes("new THREE.CanvasTexture(canvas)") && designSource.includes("new THREE.InstancedMesh"), "The media display must use a procedural CanvasTexture and repeated architectural details must be instanced");
assert.ok(designSource.includes("const geometryCache = new Map()") && designSource.includes('cachedGeometry("box:') && designSource.includes('cachedGeometry("cylinder:'), "Repeated accessory primitives must reuse GPU geometry instead of allocating duplicate buffers");
assert.ok(designSource.includes('const unitBoxGeometry = cachedGeometry("box:unit", () => new THREE.BoxGeometry(1, 1, 1))'), "The shared unit box cache must initialize from a real geometry factory");
assert.ok(!designSource.includes('const unitBoxGeometry = cachedGeometry("box:unit", () => unitBoxGeometry)'), "The unit box cache factory must not access its own uninitialized binding");
assert.ok(designSource.includes("const jetDummy = new THREE.Object3D()") && !designSource.includes("const dummy = new THREE.Object3D();\n        entry.transforms.forEach"), "Fountain animation must reuse its matrix helper instead of allocating every rendered frame");
assert.ok(designSource.includes("ExecutiveFleetPart_") && !designSource.includes("const buildExecutiveCar ="), "The three complete premium vehicles must be batched by shared instanced geometry to reduce draw calls");
assert.ok(designSource.includes("group.userData.dispose = () =>") && designSource.includes("node.castShadow = false") && designSource.includes("node.receiveShadow = false"), "Territory resources must be disposable and must not create black blob shadows");


const migrated = Customization.normalize({
  endgame: { ipo: { selectedSkin: "cyberpunk", unlockedSkins: ["standard", "cyberpunk", "golden"] } },
  unlockedAccessories: ["entrance", "entrance", "unknown"]
});
assert.equal(migrated.towerSkinId, "cyberpunk", "legacy IPO selection migrates into the unified tower skin");
assert.deepEqual(migrated.unlockedTowerSkins, ["standard", "cyberpunk", "golden"]);
assert.deepEqual(migrated.unlockedAccessories, ["entrance"]);

const stats = Customization.bonuses({
  towerSkinId: "biotech",
  unlockedAccessories: ["entrance", "fountain", "parking", "park", "billboard", "pylon"]
});
assert.equal(stats.prestige, 125);
assert.equal(stats.incomePerSecond, 46);
assert.equal(stats.shield, 0.06);
assert.deepEqual(Customization.palette("citadel"), {
  main: 0xff4a55,
  deep: 0x252b35,
  glass: 0x4a5565,
  bright: 0x8997a9,
  secondary: 0xe52f48,
  style: "citadel"
});

let cash = 500000;
let stars = 100;
let saveCalls = 0;
let applyCalls = 0;
const profile = { towerSkinId: "standard", unlockedTowerSkins: ["standard"], unlockedAccessories: [] };
const manager = Customization.create({
  getProfile: () => profile,
  getBalance: () => cash,
  getStars: () => stars,
  spendCash: amount => { if (cash < amount) return false; cash -= amount; return true; },
  spendStars: amount => { if (stars < amount) return false; stars -= amount; return true; },
  applySkin: () => { applyCalls++; },
  save: () => { saveCalls++; },
  onChange: () => { applyCalls++; }
});
assert.equal(manager.buyAccessory("entrance").ok, true);
assert.equal(manager.buyAccessory("entrance").reason, "owned");
assert.equal(manager.buySkin("cyberpunk").ok, true);
assert.equal(profile.towerSkinId, "cyberpunk");
const starsBeforePremium = stars;
assert.equal(manager.buySkin("golden").ok, true, "Golden Emirate must be purchasable with in-game cash");
assert.equal(manager.buySkin("citadel").ok, true, "Citadel must be purchasable with in-game cash");
assert.equal(profile.towerSkinId, "citadel");
assert.equal(stars, starsBeforePremium, "Premium tower architectures must not consume premium stars");
assert.equal(Customization.SKINS.find(skin => skin.id === "golden").currency, "cash");
assert.equal(Customization.SKINS.find(skin => skin.id === "citadel").currency, "cash");
assert.equal(manager.selectSkin("standard"), true);
assert.ok(saveCalls >= 5, "purchases and style changes persist");
assert.ok(applyCalls >= 4, "skin changes notify the scene renderer");
assert.ok(designSource.includes('name = "GlassVIPCanopy"') && designSource.includes("PhotovoltaicGlassPanels") && designSource.includes("0x668d99"), "VIP parking must use a light glass canopy instead of dark slats above the vehicles");
assert.ok(designSource.includes('cachedGeometry("box:unit"') && designSource.includes('new THREE.BoxGeometry(1, 1, 1)'), "Accessory assemblies must scale a shared unit box instead of allocating dimension-specific box buffers");

const readOnly = Customization.create({
  getProfile: () => profile,
  isReadOnly: () => true,
  spendCash: () => { throw new Error("read-only visit must not spend"); }
});
assert.equal(readOnly.buyAccessory("fountain").reason, "readonly");
assert.equal(readOnly.buySkin("golden").reason, "readonly");
assert.equal(readOnly.selectSkin("standard"), false);

console.log("Territory accessories, architecture skins, migration, bonuses and read-only purchases passed");

for (const size of [6.3, 7.2]) {
  const sized = Customization.calculateSiteLayout(size, {
    site: { siteWidth: 17.8, siteDepth: 17.1, roadZ: 6.379, roadWidth: 3.7 }
  });
  const envelope = sized.towerKeepOut;
  assert.ok(Math.abs(sized.fountain.x) - sized.fountain.extent >= envelope.maxX + envelope.clearance - 1e-9, "The complete fountain assembly must clear a larger tower footprint");
  assert.ok(sized.parking.x - sized.parking.extent >= envelope.maxX + envelope.clearance - 1e-9, "The entire EV pavilion must clear a larger tower footprint");
  assert.ok(sized.parking.x + sized.parking.extent <= sized.maxX + 1e-9, "The widened site must still contain the full EV pavilion");
  assert.ok(sized.park.z + sized.park.depth / 2 <= envelope.minZ - 0.45, "The rear garden must clear a larger tower footprint");
}

const penthouseSite = Customization.calculateSiteLayout(12.6, {
  site: { siteWidth: 24.1, siteDepth: 21.4, roadZ: 8.206, roadWidth: 3.7 }
});
assert.ok(penthouseSite.width >= 22.6 && penthouseSite.depth >= 16.4, "A 14×14 penthouse must get a private plot large enough for the redesigned landscape");
assert.ok(penthouseSite.fountain.x - penthouseSite.fountain.extent >= penthouseSite.minX - 1e-9, "The full fountain assembly must remain inside the expanded estate boundary");
assert.ok(penthouseSite.parking.x + penthouseSite.parking.extent <= penthouseSite.maxX + 1e-9, "The solar EV pavilion must remain inside the expanded estate boundary");
assert.ok(penthouseSite.pylon.x + penthouseSite.pylon.radius <= penthouseSite.maxX + 1e-9, "The orbital energy pylon must remain inside the expanded estate boundary");
assert.ok(penthouseSite.roadNearEdge > penthouseSite.maxZ, "The road and driveway must stay beyond the private estate frontage");
