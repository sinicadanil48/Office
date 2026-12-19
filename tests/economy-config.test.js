const assert = require("node:assert/strict");
const C = require("../economy-config.js");

// 1. Exponential price scaling for repeated purchases of the same type
const p0 = C.getDynamicObjectCost("desk", 0);
const p1 = C.getDynamicObjectCost("desk", 1);
const p2 = C.getDynamicObjectCost("desk", 2);
const p4 = C.getDynamicObjectCost("desk", 4);
const p10 = C.getDynamicObjectCost("desk", 10);
assert.ok(p0 > 0, "Base price must be positive");
assert.ok(p1 > p0 && p2 > p1 && p4 > p2 && p10 > p4, "Price must strictly grow with owned count n");
assert.ok(p4 / p0 > 2, "5th desk must cost more than 2x the 1st desk");
assert.ok(p10 / p0 > 7, "11th desk must reflect exponential growth");

// Growth factor range sanity for core stations (1.15 - 1.25)
for (const typeId of ["desk", "coffee", "foodmachine", "watercooler", "server", "meeting", "security", "sysadmin", "ceo", "reception", "manager", "itservice", "itdev", "itinfra", "itsec"]) {
  const r = C.OBJECT_ECONOMICS[typeId].growthRate;
  assert.ok(r >= 1.15 && r <= 1.25, `${typeId} growthRate ${r} must be in [1.15, 1.25]`);
}

// 2. Sell rollback: selling 1 object decreases next buy price back exactly 1 step
{
  const floorLayouts = { 0: [{ type: "desk" }, { type: "desk" }, { type: "desk" }] };
  const nBefore = C.getOwnedCountByType(floorLayouts, "desk");
  assert.equal(nBefore, 3);
  const priceBeforeSell = C.getDynamicObjectCost("desk", nBefore);
  const prevPrice = C.getDynamicObjectCost("desk", nBefore - 1);
  // Sell one desk
  floorLayouts[0].pop();
  const nAfter = C.getOwnedCountByType(floorLayouts, "desk");
  assert.equal(nAfter, 2);
  const priceAfterSell = C.getDynamicObjectCost("desk", nAfter);
  assert.equal(priceAfterSell, prevPrice, "Next buy price must roll back exactly 1 step after selling");
  assert.ok(priceAfterSell < priceBeforeSell);
}

// 3. Anti-exploit invariant: buy -> sell cycle MUST always be a net loss (with or without discounts)
for (const discount of [0, 0.1, 0.25, 0.5]) {
  for (const typeId of Object.keys(C.OBJECT_ECONOMICS)) {
    for (const n of [0, 1, 3, 7, 15]) {
      const buyPaid = C.getDynamicObjectCost(typeId, n, discount);
      // After buying, owned count becomes n + 1
      const sellRefund = C.getObjectSellRefund(typeId, n + 1, discount);
      assert.ok(
        sellRefund < buyPaid,
        `Exploit detected for ${typeId} at n=${n}, discount=${discount}: buy=${buyPaid}, refund=${sellRefund}`
      );
      const ratio = sellRefund / buyPaid;
      assert.ok(
        ratio <= 0.6 && ratio >= 0.5,
        `Refund ratio out of [0.50, 0.60] for ${typeId} n=${n} d=${discount}: ${ratio}`
      );
    }
  }
}

// 4. Cross-floor counting: buying on Floor 1 raises price of same type on Floor 2
{
  const layouts = {
    1: [{ type: "desk" }, { type: "server" }],
    2: [{ type: "desk" }]
  };
  assert.equal(C.getOwnedCountByType(layouts, "desk"), 2);
  assert.equal(C.getOwnedCountByType({ floorLayouts: layouts }, "desk"), 2);
  const priceWith2 = C.getDynamicObjectCost("desk", C.getOwnedCountByType(layouts, "desk"));
  // Buy a desk on Floor 1 -> Floor 2 must see n=3
  layouts[1].push({ type: "desk" });
  const priceWith3 = C.getDynamicObjectCost("desk", C.getOwnedCountByType(layouts, "desk"));
  assert.ok(priceWith3 > priceWith2, "Buying on Floor 1 must increase price on Floor 2");
}

// 5. Legacy save compatibility: plain objects without price/count metadata work seamlessly
{
  const legacySave = {
    floorLayouts: {
      0: [{ id: "old1", type: "desk", x: 1, y: 1, level: 1 }],
      1: [{ id: "old2", type: "desk", x: 2, y: 2, level: 2 }, { id: "old3", type: "coffee", x: 3, y: 2, level: 1 }]
    }
  };
  assert.equal(C.getOwnedCountByType(legacySave, "desk"), 2);
  assert.equal(C.getOwnedCountByType(legacySave, "coffee"), 1);
  assert.equal(C.getOwnedCountByType(legacySave, "ceo"), 0);
  assert.ok(C.estimatePortfolioValue([...legacySave.floorLayouts[0], ...legacySave.floorLayouts[1]]) > 0);
}

// 6. Exponential upgrade & training costs
assert.ok(C.getUpgradeCost("desk", 1) < C.getUpgradeCost("desk", 2));
assert.ok(C.getUpgradeCost("desk", 2) < C.getUpgradeCost("desk", 3));
assert.ok(C.getUpgradeCost("desk", 3) < C.getUpgradeCost("desk", 4));
assert.ok(C.getTrainingCost(3.8, 1) < C.getTrainingCost(3.8, 3));
assert.ok(C.getTrainingCost(3.8, 3) < C.getTrainingCost(3.8, 5));

// 7. Flattened multipliers sanity
assert.ok(C.getPrestigeIncomeMultiplier(0) === 1);
assert.ok(C.getPrestigeIncomeMultiplier(20) <= 2.3, "20 stars prestige multiplier must be flattened vs old 4x");
assert.ok(C.getDevelopmentIncomeMultiplier(["stage3", "stage4", "stage5", "stage7", "stage8", "stage9", "stage10", "it", "media", "agency", "trade", "invest", "itservice", "itdev", "itinfra", "itsec", "mediaads", "mediastudio", "agencyteam", "agencylarge", "trademarket", "investportfolio"], 10) <= 1.6);

console.log("EconomyConfig: dynamic pricing, sell rollback, anti-exploit, cross-floor count, legacy saves, upgrades and multipliers passed");

// Browser bundles have no CommonJS require fallback.
{
  const vm=require("node:vm"),fs=require("node:fs");
  const browser={window:{}};
  for(const name of ["economy-config","building-floors","ipoSystem","office-growth","endgame-store"])
    vm.runInNewContext(fs.readFileSync(require.resolve("../"+name+".js"),"utf8"),browser);
  assert.deepEqual([...browser.window.OfficeBuildingFloors.COSTS], [...C.FLOOR_COSTS]);
  assert.equal(browser.window.OfficeIPOSystem.MIN_CAPITAL,C.IPO_CONFIG.minCapital);
  assert.equal(C.getDynamicObjectCost("desk",8),Math.round(550*1.22**8));
}
