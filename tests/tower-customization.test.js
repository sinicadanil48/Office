const assert = require("node:assert/strict");
const Customization = require("../tower-customization.js");

assert.equal(Customization.SKINS.length, 5, "all five architecture skins are registered");
assert.equal(Customization.ACCESSORIES.length, 6, "all six territory accessories are registered");
assert.deepEqual(Customization.SKINS.map(item => item.id), ["standard", "cyberpunk", "golden", "biotech", "citadel"]);
assert.equal(new Set(Customization.ACCESSORIES.map(item => item.slot)).size, 6, "each accessory owns a dedicated automatic slot");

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

let cash = 100000;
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
assert.equal(manager.selectSkin("standard"), true);
assert.ok(saveCalls >= 3, "purchases and style changes persist");
assert.ok(applyCalls >= 2, "skin changes notify the scene renderer");

const readOnly = Customization.create({
  getProfile: () => profile,
  isReadOnly: () => true,
  spendCash: () => { throw new Error("read-only visit must not spend"); }
});
assert.equal(readOnly.buyAccessory("fountain").reason, "readonly");
assert.equal(readOnly.buySkin("golden").reason, "readonly");
assert.equal(readOnly.selectSkin("standard"), false);

console.log("Territory accessories, architecture skins, migration, bonuses and read-only purchases passed");
