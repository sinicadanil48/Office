const assert = require("node:assert/strict");
const Store = require("../endgame-store.js");
const IPO = require("../ipoSystem.js");
const Clan = require("../clanSystem.js");
const City = require("../cityMapSystem.js");

const identity = { id: "player-1", username: "@founder", name: "Founder" };
const endgame = Store.createInitial(identity);
assert.equal(endgame.version, 1);
assert.equal(endgame.districts.items.length, 6, "The megacity must have six active districts");
assert.equal(endgame.holdings.directory.filter(h => h.isBot).length, 4, "A new save must include AI holdings");
assert.deepEqual(endgame.ipo.unlockedSkins, ["standard"]);
assert.equal(Store.modifiers(endgame).incomeMultiplier, 1, "Fresh prestige has no global income boost");

let cash = 100000;
const toasts = [];
const saved = { count: 0 };
const save = () => { saved.count++; };
const clans = Clan.create({
  getEnd: () => endgame,
  identity,
  getBalance: () => cash,
  getElo: () => 1650,
  spend: amount => { if (cash < amount) return false; cash -= amount; return true; },
  save,
  onChange: () => {},
  toast: message => toasts.push(message)
});

const created = clans.createHolding({ name: "Northstar Group", tag: "NSTAR", emblem: "✦", color: "#b58b4b", minElo: 1200, elo: 1650 });
assert.equal(created.ok, true, "Player can create a holding");
assert.equal(cash, 75000, "Holding creation must charge its real fee");
assert.equal(clans.getHolding().members[0].role, "president");

const donated = clans.donate(25000);
assert.equal(donated.ok, true);
assert.equal(clans.getHolding().level, 2, "Treasury deposits must advance holding XP and level");
assert.equal(clans.getBuffs().income, 0.1);
assert.equal(Store.modifiers(endgame).incomeMultiplier, 1.1, "Level-two logistics hub must affect office income");
assert.equal(clans.getHolding().members[0].weeklyContribution, 25000);
assert.ok(clans.directory("", 1500).some(h => h.id === clans.getHolding().id), "Holding directory league filter must use the ELO threshold");
assert.ok(!clans.directory("", 2000).some(h => h.id === clans.getHolding().id), "ELO league filter must exclude holdings below the selected rating band");
endgame.holdings.weekStartedAt = clans.currentWeekStart(Date.now()) - 1;
assert.equal(clans.rotateWeek(), true, "A new UTC week must trigger contribution rollover");
assert.equal(clans.getHolding().members[0].weeklyContribution, 0, "Weekly member contribution must reset at week boundary");
assert.equal(endgame.holdings.weeklyContribution, 0, "Weekly holding contribution must reset at week boundary");
assert.equal(clans.sendChat("Строим новую штаб-квартиру"), true);
assert.match(endgame.holdings.chat[0].text, /штаб-квартиру/);

const city = City.create({
  getEnd: () => endgame,
  clans,
  save,
  onChange: () => {},
  toast: message => toasts.push(message),
  getBalance: () => cash,
  spend: amount => { if (cash < amount) return false; cash -= amount; return true; }
});
const suburb = city.getDistrict("suburb");
assert.equal(suburb.ownerId, null, "Starter suburb begins as a neutral district");
assert.equal(city.canAttack("suburb").ok, true);
assert.equal(city.recordBattle({ districtId: "suburb", won: true }).captured, false);
assert.equal(city.recordBattle({ districtId: "suburb", won: true }).captured, false);
const capture = city.recordBattle({ districtId: "suburb", won: true });
assert.equal(capture.captured, true, "Three successful district battles must capture the neutral suburb");
assert.equal(city.getDistrict("suburb").ownerId, clans.getHolding().id);
assert.equal(Store.modifiers(endgame).eloSafe, true, "Holding the starter suburb activates its rating-safety modifier");

const fortified = city.fortify("suburb", 6000);
assert.equal(fortified.ok, true);
assert.ok(city.getDistrict("suburb").defensePoints > 30);
assert.ok(clans.getHolding().treasury > 25000, "Fortification contribution must credit the holding treasury");

const finance = city.getDistrict("finance");
finance.ownerId = clans.getHolding().id;
endgame.districts.nextRewardAt = 1;
city.tick(Date.now());
assert.ok(clans.getHolding().treasury > 25000, "Financial district cycle must pay dividends into treasury");

const ipoState = {
  balance: 500000,
  endgame: Store.createInitial(identity),
  towerBattle: { rankedWins: 10, rating: 1800 }
};
ipoState.endgame.ipo.lifetimeStars = 0;
const resetCalls = [];
const ipo = IPO.create({
  getState: () => ipoState,
  hasPenthouse: () => true,
  getMetrics: () => ({ furnitureValue: 120000, averageLevel: 2.4, rankedWins: 10, elo: 1800 }),
  resetCompany: (startAt, capital) => { resetCalls.push({ startAt, capital }); ipoState.balance = capital; },
  applySkin: () => {},
  save: () => {},
  onChange: () => {},
  toast: message => toasts.push(message)
});
assert.equal(ipo.eligible().ready, true, "IPO unlock requires the built penthouse and qualifying capital");
const deal = ipo.preview();
assert.ok(deal.stars >= 1 && deal.shares > 0);
const first = ipo.perform("garage");
assert.equal(first.ok, true);
assert.equal(ipoState.endgame.ipo.count, 1);
assert.ok(ipoState.endgame.ipo.lifetimeStars >= 1);
assert.ok(ipoState.endgame.ipo.unlockedSkins.includes("cyberpunk"), "First IPO unlocks Cyberpunk");
assert.equal(ipoState.endgame.ipo.selectedSkin, "cyberpunk");
assert.equal(resetCalls[0].startAt, "garage");

ipoState.balance = 500000;
const second = ipo.perform("floor1");
assert.equal(second.ok, true);
assert.ok(ipoState.endgame.ipo.unlockedSkins.includes("golden"), "Second IPO unlocks Golden Emirate");
assert.equal(ipoState.endgame.ipo.selectedSkin, "golden");
assert.equal(resetCalls[1].startAt, "floor1");
assert.ok(ipoState.balance >= 2500, "IPO must restart with the configured starting capital");

const perk = ipo.buyPerk("pvpPower");
assert.equal(perk.ok, true);
assert.equal(ipoState.endgame.ipo.perks.pvpPower, 1);
assert.equal(ipoState.endgame.ipo.spentStars, perk.cost);
assert.ok(Store.modifiers(ipoState.endgame).attackMultiplier > 1, "Shareholder PvP perk must affect tower attack");

const normalized = Store.normalize(JSON.parse(JSON.stringify(endgame)), identity);
assert.equal(normalized.districts.items.length, 6);
assert.equal(normalized.holdings.ownId, clans.getHolding().id);
assert.equal(Store.modifiers(normalized).incomeMultiplier >= 1.1, true);
assert.ok(saved.count >= 4, "Mutations must request persistence");

console.log("Endgame system tests passed");
