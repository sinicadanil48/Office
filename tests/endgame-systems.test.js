const assert = require("node:assert/strict");
const Store = require("../endgame-store.js");
const IPO = require("../ipoSystem.js");
const ClanSystem = require("../clanSystem.js");
const CityMap = require("../cityMapSystem.js");

function run() {
  const identity = { playerId: "test-player", playerName: "@test_player" };
  const endgame = Store.normalize(null, identity);
  assert.equal(endgame.map.districts.length, 8, "The city must seed eight distinct districts");
  assert.ok(endgame.holdings.directory.filter(holding => holding.isAI).length >= 3, "The world must include testable AI holdings");
  assert.equal(Store.modifiers(endgame).incomeMultiplier, 1, "A new account starts without endgame income modifiers");
  const EconCfg = require("../economy-config.js");
  const prestigeCurve=Store.modifiers({ipo:{lifetimeStars:20}}).incomeMultiplier;
  assert.ok(Math.abs(prestigeCurve-EconCfg.getPrestigeIncomeMultiplier(20))<1e-9,"First 20 lifetime prestige stars follow the rebalanced multiplier curve");
  assert.ok(Math.abs(Store.modifiers({ipo:{lifetimeStars:50}}).incomeMultiplier-EconCfg.getPrestigeIncomeMultiplier(50))<1e-9,"Prestige income bonuses use diminishing returns after 20 stars");

  const legacyActive = JSON.parse(JSON.stringify(endgame));
  const legacyActiveDistrict = legacyActive.map.districts.find(d => d.id === "starter-suburb");
  legacyActiveDistrict.ownerId = "ai-northstar";
  legacyActiveDistrict.defensePoints = 46;
  legacyActiveDistrict.fortifiedUntil = Date.now() + 60 * 60 * 1000;
  delete legacyActiveDistrict.baseDefensePoints;
  delete legacyActiveDistrict.fortificationBonus;
  const migratedActive = Store.normalize(legacyActive, identity).map.districts.find(d => d.id === "starter-suburb");
  assert.equal(migratedActive.baseDefensePoints, 28, "Legacy fortifications must recover the district's base defense");
  assert.equal(migratedActive.fortificationBonus, 18, "Legacy saves must preserve an active temporary fortification bonus");
  assert.equal(migratedActive.defensePoints, 46);
  assert.ok(migratedActive.fortifiedUntil > Date.now());

  const legacyExpired = JSON.parse(JSON.stringify(legacyActive));
  legacyExpired.map.districts.find(d => d.id === "starter-suburb").fortifiedUntil = Date.now() - 1;
  const migratedExpired = Store.normalize(legacyExpired, identity).map.districts.find(d => d.id === "starter-suburb");
  assert.equal(migratedExpired.baseDefensePoints, 28);
  assert.equal(migratedExpired.fortificationBonus, 0, "Expired legacy fortifications must not remain as permanent defense");
  assert.equal(migratedExpired.defensePoints, 28);
  assert.equal(migratedExpired.fortifiedUntil, 0);


  let hasPenthouse = false;
  const minCap = EconCfg.IPO_CONFIG.minCapital;
  const secondCap = IPO.requiredCapital(1);
  const state = { balance: minCap - 1, treasuryReserve: 0, prestige: 0, totalEarned: 0, endgame };
  let saved = 0;
  let appliedSkin = "standard";
  let resetArgs = null;
  const ipo = IPO.create({newCyclesEnabled:true,
    getState: () => state,
    save: () => { saved += 1; },
    hasPenthouse: () => hasPenthouse,
    getMetrics: () => ({ furnitureValue: 850000, averageLevel: 2.4, rankedWins: 18, elo: 1460 }),
    resetCompany: (startAt, capital) => {
      resetArgs = { startAt, capital };
      state.balance = capital;
      state.prestige = 0;
      state.totalEarned = 0;
      state.treasuryReserve = 0;
    },
    applySkin: skin => { appliedSkin = skin; }
  });
  assert.equal(ipo.MIN_CAPITAL, minCap);
  assert.equal(ipo.canPerform(), false, "IPO is locked without the Penthouse and minimum capital");
  state.treasuryReserve = 1;
  assert.equal(ipo.canPerform(), false, "Reserve capital must not bypass the Penthouse requirement");
  hasPenthouse = true;
  assert.equal(ipo.canPerform(), true, "The liquidity reserve must count toward the IPO threshold");
  state.treasuryReserve = 0;
  hasPenthouse = false;
  state.balance = minCap * 2;
  assert.equal(ipo.canPerform(), false, "Capital alone must not bypass the fifth-floor gate");
  hasPenthouse = true;
  assert.equal(ipo.canPerform(), true, "IPO unlocks after the fifth physical floor and capital threshold");
  state.balance = minCap * 50;
  state.treasuryReserve = 250000;
  const offer = ipo.getPreview();
  assert.equal(offer.balance,minCap * 50 + 250000,"IPO valuation must include reserve and free cash");
  assert.equal(offer.freeCash,minCap * 50);
  assert.equal(offer.liquidityReserve,250000);
  assert.ok(offer.stars >= 1 && offer.shares >= 100 && offer.startCapital >= 2500);
  const deal = ipo.perform();
  assert.equal(deal.ok, true);
  assert.equal(resetArgs.startAt, "floor1");
  assert.equal(state.balance, offer.startCapital);
  assert.equal(state.treasuryReserve,0,"The new company cycle must start with an empty reserve after the old cycle capital is valued");
  assert.equal(endgame.ipo.lifetimeStars, offer.stars);
  assert.ok(endgame.ipo.unlockedSkins.includes("cyberpunk"), "The first IPO must unlock Cyberpunk");
  state.balance = secondCap - 1;
  assert.equal(ipo.canPerform(), false, "The second IPO must require its escalated capital target");
  state.balance = secondCap;
  assert.equal(ipo.canPerform(), true, "The second IPO unlocks at its escalated capital target");
  assert.ok(Math.abs(Store.modifiers({ipo:{tree:{operating:2}}}).incomeMultiplier-(1+2*EconCfg.IPO_CONFIG.operatingPerkRate))<1e-9,"Permanent IPO operating perks increase company income");
  assert.equal(Store.modifiers({ipo:{tree:{operating:2}}}).operatingCostMultiplier,1,"Office economy no longer applies recurring operating costs");
  assert.equal(IPO.PERKS.operating.max,4,"Operating efficiency must have four permanent progression levels");
  assert.equal(ipo.setSkin("cyberpunk"), true);
  assert.equal(appliedSkin, "cyberpunk");
  assert.equal(ipo.buyPerk("attack").ok, true, "Prestige stars must purchase permanent shareholder perks");
  const modifiersAfterIpo = Store.modifiers(endgame);
  assert.ok(modifiersAfterIpo.incomeMultiplier >= 1 + EconCfg.IPO_CONFIG.starTier1Rate);
  assert.ok(modifiersAfterIpo.attackMultiplier > 1);

  state.balance = secondCap;
  let onChangeCount = 0;
  let playerPrestige = 100;
  const clans = ClanSystem.create({
    getEnd: () => state.endgame,
    identity: { id: identity.playerId, username: identity.playerName },
    getBalance: () => state.balance,
    getElo: () => 1280,
    getPrestige: () => playerPrestige,
    spend: amount => {
      if (state.balance < amount) return false;
      state.balance -= amount;
      return true;
    },
    save: () => { saved += 1; },
    onChange: () => { onChangeCount += 1; }
  });
  const prestigeLocked = clans.createHolding({ name: "Prestige Locked Group", tag: "LOCK", minElo: 1100, minPrestige: 101 });
  assert.equal(prestigeLocked.ok, false, "A clan founder must meet the configured prestige requirement");
  assert.equal(prestigeLocked.reason, "prestige");
  const created = clans.createHolding({ name: "Aurora Capital Group", tag: "AURA", color: "#b78a4c", emblem: "✦", minElo: 1100, minPrestige: 100 });
  assert.equal(created.ok, true, "A player must be able to create a holding when both entry thresholds are met");
  assert.equal(created.holding.minPrestige, 100, "The prestige requirement must be stored on the clan record");
  const guestEndgame = JSON.parse(JSON.stringify(state.endgame));
  guestEndgame.holdings.myHoldingId = null;
  let guestElo = 1000, guestPrestige = 200;
  const guestClans = ClanSystem.create({
    getEnd: () => guestEndgame,
    identity: { id: "guest-player", username: "@guest_player" },
    getElo: () => guestElo,
    getPrestige: () => guestPrestige
  });
  assert.equal(guestClans.join(created.holding.id).reason, "elo", "Joining requires the minimum ELO threshold");
  guestElo = 1200;
  assert.equal(clans.updateRequirements({ minElo: 1200, minPrestige: 150 }).ok, true, "The clan president can change admission requirements after creation");
  assert.equal(clans.getHolding().minElo, 1200);
  assert.equal(clans.getHolding().minPrestige, 150);
  const guestHolding = guestEndgame.holdings.directory.find(holding => holding.id === created.holding.id);
  guestHolding.minElo = 1200;
  guestHolding.minPrestige = 150;
  guestPrestige = 149;
  assert.equal(guestClans.join(created.holding.id).reason, "prestige", "Joining requires the minimum prestige threshold too");
  assert.equal(guestClans.updateRequirements({ minElo: 0, minPrestige: 0 }).reason, "permission", "Non-presidents cannot change admission requirements");
  guestPrestige = 150;
  assert.equal(guestClans.join(created.holding.id).ok, true, "Players meeting both thresholds can join the clan");
  state.balance = minCap * 900;
  const secondDeal=ipo.perform("garage");
  assert.equal(secondDeal.ok,true,"A second IPO must be available after reaching its higher threshold");
  assert.equal(secondDeal.startAt,"floor1","Legacy garage callers must be forced into the first office");
  assert.equal(resetArgs.startAt,"floor1","The company reset always starts on the first office floor");
  assert.ok(endgame.ipo.unlockedSkins.includes("golden"), "The second IPO must unlock Golden Emirates");
  assert.ok(endgame.holdings.events.some(event => event.kind === "ipo"), "An IPO must appear in the player's holding event feed");
  assert.equal(ipo.buyPerk("contracts").ok, true);
  assert.equal(ipo.buyPerk("contracts").ok, true);
  assert.equal(Store.modifiers(endgame).contractSlots, 3, "The shareholder tree must unlock a third contract slot");
  assert.equal(clans.getHolding().members[0].role, "president");
  state.balance = Math.max(state.balance, 100000);
  assert.equal(clans.donate(100000).ok, true, "Treasury deposits must increase holding XP and level");
  assert.ok(clans.getHolding().treasury >= 100000);
  assert.ok(clans.getHolding().level >= 4, "Donations must unlock the common holding buffs");
  assert.ok(clans.getBuffs().filter(buff => buff.level <= 4).every(buff => buff.unlocked));
  assert.equal(clans.sendChat("Проверка корпоративного чата").ok, true);
  assert.equal(clans.getData().chat.at(-1).holdingId, clans.getHolding().id);

  const map = CityMap.create({
    getEnd: () => state.endgame,
    clans,
    getBalance: () => state.balance,
    spend: amount => {
      if (state.balance < amount) return false;
      state.balance -= amount;
      return true;
    },
    save: () => { saved += 1; },
    onChange: () => { onChangeCount += 1; }
  });
  const holdingId = clans.getHolding().id;
  assert.equal(clans.getBuffs().length, 9, "Holding progression must contain rewards for levels 2–10");
  const atLevel=level=>Store.modifiers({holdings:{myHoldingId:"team",directory:[{id:"team",level}]}});
  const incomeGain=Math.round((atLevel(10).incomeMultiplier-atLevel(9).incomeMultiplier)*100);
  assert.equal(incomeGain,14);
  assert.equal(atLevel(10).operatingCostMultiplier,1);
  assert.ok(clans.getBuffs().find(buff => buff.id === "corporateNetwork").description.includes("+"+incomeGain+"% к доходу"), "Clan benefits must reflect the actual income modifier");
  const lockedMap=CityMap.create({getEnd:()=>state.endgame,clans,canBattle:()=>false});
  assert.equal(lockedMap.canAttack("starter-suburb").reason,"office_required","Territory battles must remain locked until the first office floor is purchased");
  const xpBeforeDistrictBattles=clans.getHolding().xp;
  const treasuryBeforeFortify=clans.getHolding().treasury;
  const personalBalanceBeforeFortify=state.balance;
  for (let index = 0; index < 4; index += 1) {
    const result = map.recordBattle({ districtId: "starter-suburb", won: true, opponentName: "Городской гарнизон" });
    assert.equal(result.ok, true);
  }
  assert.equal(map.getDistrict("starter-suburb").ownerId, holdingId, "A district changes owner when influence reaches the capture threshold");
  assert.ok(map.getDistrict("starter-suburb").nextRewardAt>Date.now(),"A newly captured district must start a fresh 24-hour dividend period for its new owner");
  assert.ok(clans.getHolding().xp>=xpBeforeDistrictBattles+700,"District wins and capturing a district grant clan XP");
  assert.ok(clans.getMember().weeklyBattleScore>=400,"Every district battle records the active member contribution for the team score");
  assert.ok(clans.getHolding().weeklyBattleScore>=400,"The holding aggregates its members’ weekly battle contribution");
  const firstFortify=map.fortify("starter-suburb");
  assert.equal(firstFortify.ok, true, "Controlled districts must be fortified from the shared treasury");
  assert.equal(firstFortify.defensePoints,46,"The first fortification adds 18 temporary defense points to the captured district base");
  assert.equal(firstFortify.fortificationBonus,18);
  assert.ok(firstFortify.fortifiedUntil>Date.now(),"Fortification must have a visible six-hour expiry");
  assert.equal(state.balance,personalBalanceBeforeFortify,"District fortification does not spend the director's personal balance");
  assert.equal(clans.getHolding().treasury,treasuryBeforeFortify-5000,"Fortification spends $5,000 from the holding treasury");
  const secondFortify=map.fortify("starter-suburb",Date.now()+1000);
  assert.equal(secondFortify.ok,true,"A second treasury payment must be able to reinforce an active fortification");
  assert.equal(secondFortify.defensePoints,64,"Repeated fortifications stack up to the district defense cap");
  assert.equal(secondFortify.fortificationBonus,36);
  assert.ok(secondFortify.fortifiedUntil>firstFortify.fortifiedUntil,"Reinforcement must refresh the six-hour timer");
  assert.equal(clans.getHolding().treasury,treasuryBeforeFortify-10000,"Each reinforcement must spend the shared treasury, not personal cash");
  const fortifiedDistrict=map.getDistrict("starter-suburb");
  state.endgame.map.nextAiAt=secondFortify.fortifiedUntil+CityMap.AI_TICK_MS;
  assert.equal(map.tick(secondFortify.fortifiedUntil),true,"The map tick must expire temporary fortification when its timer ends");
  assert.equal(fortifiedDistrict.defensePoints,28,"Expired bonuses must restore the district's base defense");
  assert.equal(fortifiedDistrict.fortificationBonus,0);
  assert.equal(fortifiedDistrict.fortifiedUntil,0);

  const financial = map.getDistrict("financial-quarter");
  for (let index = 0; index < 5; index += 1) map.recordBattle({ districtId: "financial-quarter", won: true });
  assert.equal(financial.ownerId, holdingId, "The financial quarter can also be captured");
  const treasuryBeforeDividend = clans.getHolding().treasury;
  financial.nextRewardAt = Date.now() - 1;
  map.tick(Date.now());
  assert.ok(clans.getHolding().treasury > treasuryBeforeDividend, "District dividends pay into the holding treasury every 24 hours");

  assert.ok(map.getDistricts().filter(district => district.ownerId === holdingId).length >= 2);
  const holding=clans.getHolding();
  holding.xp=ClanSystem.LEVEL_XP[9];
  clans.addExperience(holding.id,1,"тест развития");
  assert.equal(holding.level,10,"Holding XP can unlock all ten levels");
  const topHoldingModifiers=Store.modifiers(endgame);
  assert.ok(topHoldingModifiers.constructionDiscount>=.05&&topHoldingModifiers.attackMultiplier>1&&topHoldingModifiers.defenseMultiplier>1,"Levels 5–7 affect construction, attack and defense");
  assert.ok(topHoldingModifiers.districtDividendMultiplier>=1.1&&topHoldingModifiers.eloLossProtection>=.17&&topHoldingModifiers.prestigeMultiplier>=1.05,"Levels 8–9 affect territory dividends, ELO safety and prestige");
  assert.ok(topHoldingModifiers.incomeMultiplier>1.15,"Level 10 adds permanent corporate income");
  const aiNow=Date.now()+5000,playerDistricts=map.getDistricts().filter(d=>d.ownerId===holdingId);
  const aiTarget=playerDistricts[Math.abs(Math.floor(aiNow/480000))%playerDistricts.length];
  const aiBots=state.endgame.holdings.directory.filter(h=>h.isAI);
  const aiAttacker=aiBots[Math.abs(Math.floor(aiNow/300000))%aiBots.length];
  const permanentDefense=Number(aiTarget.baseDefensePoints)||Number(aiTarget.defensePoints)||28;
  aiTarget.baseDefensePoints=permanentDefense;aiTarget.fortificationBonus=18;aiTarget.defensePoints=permanentDefense+18;aiTarget.fortifiedUntil=aiNow+60*60*1000;
  const aiThreshold=100+Math.round(aiTarget.defensePoints*.45),aiStrength=8+Math.floor((Number(aiAttacker.level)||1)*1.5);
  aiTarget.influenceByHolding[aiAttacker.id]=aiThreshold-aiStrength;
  state.endgame.map.nextAiAt=aiNow;
  assert.equal(map.tick(aiNow),true,"The AI must resolve its scheduled territory attack");
  assert.equal(aiTarget.ownerId,aiAttacker.id,"An AI capture must transfer district ownership");
  assert.equal(aiTarget.defensePoints,Math.max(28,permanentDefense-5),"A captured district must retain only its permanent base defense after the takeover penalty");
  assert.equal(aiTarget.baseDefensePoints,aiTarget.defensePoints);
  assert.equal(aiTarget.fortificationBonus,0,"Temporary fortifications must not transfer to a new district owner");
  assert.equal(aiTarget.fortifiedUntil,0,"A takeover must clear the former owner's fortification timer");
  assert.ok(aiTarget.nextRewardAt>aiNow,"An AI takeover must start a fresh dividend period instead of inheriting the former owner unpaid time");

  state.endgame.map.nextAiAt = Date.now() - 1;
  assert.equal(map.tick(Date.now()), true, "The simulated city world must periodically process AI activity");
  assert.ok(state.endgame.map.nextAiAt-Date.now()>=CityMap.AI_TICK_MS-1000,"The next AI territory operation is scheduled about six minutes later");
  assert.ok(saved > 0 && onChangeCount > 0, "Actions must persist and refresh the connected interface");

  const serialized = JSON.parse(JSON.stringify(state.endgame));
  const restored = Store.normalize(serialized, identity);
  assert.ok(restored.ipo.unlockedSkins.includes("cyberpunk"));
  assert.ok(restored.ipo.unlockedSkins.includes("golden"));
  assert.equal(restored.holdings.myHoldingId, holdingId);
  const restoredHolding=restored.holdings.directory.find(holding => holding.id === holdingId);
  assert.equal(restoredHolding.minElo,1200,"Clan ELO requirements must survive save normalization");
  assert.equal(restoredHolding.minPrestige,150,"Clan prestige requirements must survive save normalization");
  const restoredAiTarget=restored.map.districts.find(d => d.id === aiTarget.id);
  assert.equal(restoredAiTarget.ownerId,aiAttacker.id,"The AI district takeover must persist after endgame state normalization");
  assert.equal(restoredAiTarget.fortificationBonus,0,"The new owner must not inherit temporary defense after save restoration");
  assert.equal(restoredAiTarget.fortifiedUntil,0);
  assert.equal(restored.holdings.chat.at(-1).holdingId, holdingId);
  console.log("Endgame IPO, holding, district control and AI simulation tests passed");
}

run();
{
  const min=IPO.MIN_CAPITAL;
  const state={balance:0,endgame:Store.normalize({})};
  const ipo=IPO.create({newCyclesEnabled:true,getState:()=>state,hasPenthouse:()=>true});
  assert.equal(IPO.requiredCapital(0),80000000);
  assert.equal(IPO.requiredCapital(1),120000000);
  assert.equal(IPO.requiredCapital(2),160000000);
  assert.equal(IPO.requiredCapital(10000),400000000);
  assert.equal(ipo.getPreview().estimatedAtTarget,true);
  assert.equal(ipo.getPreview().stars,3);
  assert.equal(ipo.getPreview().shares,16000);
  assert.equal(ipo.perform().ok,false,"the forecast never bypasses the capital gate");
  state.balance=min;
  const offer=ipo.getPreview();
  assert.equal(offer.estimatedAtTarget,false);
  assert.equal(ipo.perform().offer.stars,offer.stars);
  assert.equal(state.endgame.ipo.lifetimeStars,3);
  assert.equal(state.endgame.ipo.availableStars,3);
  assert.equal(state.endgame.ipo.shares,16000);
  const multiplier=Store.modifiers(state.endgame).incomeMultiplier;
  assert.equal(ipo.buyPerk("construction").cost,1);
  assert.equal(ipo.buyPerk("furniture").cost,1);
  assert.equal(state.endgame.ipo.availableStars,1);
  assert.equal(Store.modifiers(state.endgame).incomeMultiplier,multiplier,"spending stars does not reduce their permanent income bonus");
  state.balance=IPO.requiredCapital(1);
  assert.equal(ipo.getPreview().stars,4);
  state.endgame.ipo.cycles=4;
  assert.equal(ipo.getPreview().stars,7);
  const migrated=Store.normalize({ipo:{lifetimeStars:20,availableStars:7,spentStars:13,tree:{attack:2},shares:123}});
  assert.equal(migrated.ipo.tree.attack,2);
  assert.equal(migrated.ipo.availableStars,7);
  assert.equal(migrated.ipo.shares,123);
}
{
  const UI=require("../endgame-ui.js");
  const state={balance:0,endgame:Store.normalize({})};
  let built=4, eligible=false;
  const ipo=IPO.create({newCyclesEnabled:true,getState:()=>state,hasPenthouse:()=>eligible});
  const node={addEventListener(){},removeEventListener(){},querySelector(){return null;},innerHTML:""};
  const ui=UI.create({root:node,mode:"ipo",ipo,services:{getEnd:()=>state.endgame,getProgress:()=>({built,max:5})}});
  const unavailable=ui.renderIpo();
  assert.match(unavailable,/Прогноз при минимальном капитале/);
  assert.match(unavailable,/\+3 ★/);
  assert.match(unavailable,/Не торгуются|не торгуются/);
  assert.match(unavailable,/Ближайший бонус/);
  assert.doesNotMatch(unavailable,/data-eg-ipo>/);
  state.balance=IPO.MIN_CAPITAL;eligible=true;built=5;
  assert.match(ui.renderIpo(),/Награда при текущем капитале/);
  assert.match(ui.renderIpo(),/data-eg-ipo>/);
}
