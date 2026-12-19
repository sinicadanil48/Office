#!/usr/bin/env node
"use strict";

const EconConfig = require("../economy-config.js");
const Economy = require("../office-economy.js");
const Systems = require("../office-systems.js");
const Floors = require("../building-floors.js");
const Growth = require("../office-growth.js");
const IPO = require("../ipoSystem.js");
const Store = require("../endgame-store.js");

const SIM_DAYS = Number(process.env.SIM_DAYS || 90);
const MODE = process.env.SIM_MODE || "active";
const ACTIVE_HOURS_PER_DAY = MODE==="active" ? 2 : .5;
const OFFLINE_HOURS_PER_DAY = Math.min(24-ACTIVE_HOURS_PER_DAY,EconConfig.OFFLINE_CONFIG.maxMs/3600000);
const Clicker=EconConfig.clicker;

const CONTRACT_POOL = [
  { title: "Обслуживание сети", req: "stage2" },
  { title: "Настройка рабочих мест", req: "stage2" },
  { title: "Срочный аудит", req: "stage2" },
  { title: "Оптимизация сервера", req: "stage2" },
  { title: "Небольшой клиентский проект", req: "stage2" },
  { title: "Поток заявок в IT-службу", req: "itservice", building: "itservice", it: true },
  { title: "Прототип цифрового продукта", req: "itdev", building: "itdev", it: true },
  { title: "Миграция инфраструктуры", req: "itinfra", building: "itinfra", it: true },
  { title: "Реагирование на киберинцидент", req: "itsec", building: "itsec", it: true }
];

const ALL_DEV_NODES = Object.keys(EconConfig.DEVELOPMENT_COSTS);
const BRANCH_ROOTS = ["it", "media", "agency", "trade", "invest"];
const BRANCH_LEVELS = {
  it: ["itservice", "itdev", "itinfra", "itsec"],
  media: ["mediaads", "mediastudio"],
  agency: ["agencyteam", "agencylarge"],
  trade: ["trademarket"],
  invest: ["investportfolio"]
};
const ALL_LEVELS = Object.values(BRANCH_LEVELS).flat();

function formatTime(sec) {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}с`;
  const m = s / 60;
  if (m < 90) return `${m.toFixed(1)} мин`;
  const h = s / 3600;
  if (h < 36) return `${h.toFixed(1)} ч`;
  const d = s / 86400;
  return `${d.toFixed(2)} дн (${h.toFixed(0)} ч)`;
}

function createInitialState() {
  return {
    balance: 2500,
    totalEarned: 0,
    prestige: 0,
    floorTier: 0,
    buildingFloors: [{ id: 0, name: "Гараж", gridSize: 5, built: true }],
    floorLayouts: { 0: [] },
    developmentProgress: ["root", "stage1"],
    developmentSpecialization: null,
    growthPrograms: null,
    completedContracts: 0,
    contractStreak: 0,
    activeContract: null,
    nextVipAt: 0,
    achievementsClaimed: new Set(),
    lastDailyDay: -1,
    dailyStreak: 0,
    endgame: Store.normalize(null, { playerId: "sim", playerName: "Sim" })
  };
}

function allObjects(state) {
  return Object.values(state.floorLayouts).flat();
}

function countType(state, type) {
  return EconConfig.getOwnedCountByType(state.floorLayouts, type);
}

function totalPrestige(state) {
  const objs = allObjects(state);
  const base = objs.reduce((sum, o) => {
    const cfg = EconConfig.OBJECT_ECONOMICS[o.type];
    return sum + (cfg?.prestige || 0) + Math.max(0, (o.level || 1) - 1) * 5;
  }, 0);
  return Math.max(0, base + state.prestige);
}

function demandProfile(state, nowMs) {
  const objs = allObjects(state);
  const comfortScore = Economy.calculateComfortScore(objs).score;
  const receptionLevel = objs.filter(o => o.type === "reception").reduce((sum, o) => sum + Math.max(1, o.level || 1), 0);
  const builtFloors = Floors.towerProgress(state.buildingFloors).built;
  const branches = BRANCH_ROOTS.filter(id => state.developmentProgress.includes(id)).length;
  const devNodes = state.developmentProgress.filter(id => id !== "root").length;
  const d = Economy.calculateDemand({
    workstations: objs.filter(o => o.type === "desk").length,
    completedContracts: state.completedContracts,
    audience: 0,
    reputation: 55,
    comfortScore,
    receptionLevel,
    builtFloors,
    branches,
    developmentNodes: devNodes
  });
  const growth = Growth.benefits(state.growthPrograms, nowMs);
  const demandUnits = d.demandUnits + growth.demandUnits;
  return {
    ...d,
    demandUnits,
    utilization: d.workstations > 0 ? Math.min(1, demandUnits / d.workstations) : 1
  };
}

function computeIncomePerSecond(state, nowMs) {
  const demand = demandProfile(state, nowMs);
  const tierMult = EconConfig.OFFICE_TIERS[Math.min(4, state.floorTier)].incomeMult;
  const growthMult = Growth.benefits(state.growthPrograms, nowMs).incomeMultiplier;
  let total = 0;

  for (const floor of state.buildingFloors) {
    const layout = state.floorLayouts[floor.id] || [];
    const synCtx = Economy.createSynergyContext(layout);
    const comfort = synCtx.comfort;
    const comfortMult = 1 + (comfort.comfortIncomeBonus || 0) + (comfort.setBonus || 0) + Systems.floorTeam(layout).total / 100;
    const deskCount = layout.filter(o => o.type === "desk").length;
    const devMult = EconConfig.getDevelopmentIncomeMultiplier(state.developmentProgress, deskCount);

    let sum = 0;
    for (const o of layout) {
      const cfg = EconConfig.OBJECT_ECONOMICS[o.type];
      if (!cfg) continue;
      const base = (cfg.baseIncome || 0) + (o.baseBonus || 0);
      // As in the client, only extra production depends on the worker.
      const prod = Economy.EMPLOYEE_SALARIES[o.type] ? 0.95 : 1;
      const training = EconConfig.TRAINING_CONFIG;
      const career = Economy.employeeCareerLevel(o.employeeCareer?.xp);
      const careerMult = Math.min(training.maxCareerMult, 1 + (career-1)*training.careerIncomeStep);
      const bonus = o.type === "desk" || o.type.startsWith("it")
        ? Economy.calculateObjectSynergies(layout, o, synCtx).receivedBonus * (o.type === "desk" ? demand.utilization : 1)
        : 0;
      sum += base + base * prod * (careerMult - 1 + careerMult * bonus);
    }
    total += sum * tierMult * devMult * comfortMult;
  }

  return Math.max(0, total * growthMult * Store.modifiers(state.endgame).incomeMultiplier);
}

// Simple grid placement helper: returns a valid half-cell position near existing desks for realistic synergy
function findNextFloorAndCapacity(state) {
  const built = Floors.towerProgress(state.buildingFloors).built;
  // Max realistic usable workstations/objects per floor
  if (built === 0) return { floorId: 0, maxObjects: 9 };
  return { floorId: state.buildingFloors[state.buildingFloors.length - 1].id, maxObjects: 24 };
}

function getFloorWithSpace(state) {
  for (const f of state.buildingFloors) {
    const layout = state.floorLayouts[f.id] || [];
    const cap = f.id === 0 ? 10 : 28;
    if (layout.length < cap) return f.id;
  }
  return null;
}

function placeOnFloor(state, floorId, type) {
  const layout = state.floorLayouts[floorId];
  const idx = layout.length;
  // Arrange in tight rows so coffee/server/decor give realistic synergy within dist<=1.55
  const cols = floorId === 0 ? 3 : 6;
  const x = idx % cols;
  const y = Math.floor(idx / cols);
  const obj = { id: `${type}_${Date.now()}_${idx}`, type, x, y, rot: 0, level: 1, baseBonus: 0 };
  layout.push(obj);
  return obj;
}

function devNodeAvailable(state, id) {
  const p = state.developmentProgress;
  if (p.includes(id)) return false;
  const desks = countType(state, "desk");
  const specs = BRANCH_ROOTS.filter(r => p.includes(r)).length;
  const levels = ALL_LEVELS.filter(l => p.includes(l)).length;
  if (id === "stage2") return p.includes("stage1");
  if (id === "stage3") return p.includes("stage2");
  if (id === "stage4") return p.includes("stage3") && desks >= 3;
  if (id === "stage5") return p.includes("stage4");
  if (id === "vip_deals") return p.includes("stage5") && state.completedContracts >= 2;
  if (BRANCH_ROOTS.includes(id)) {
    if (!p.includes("stage5")) return false;
    if (!state.developmentSpecialization) return id === "it";
    if (id === state.developmentSpecialization) return true;
    return p.includes("stage6");
  }
  for (const [root, lvls] of Object.entries(BRANCH_LEVELS)) {
    const pos = lvls.indexOf(id);
    if (pos >= 0) {
      const prev = pos === 0 ? root : lvls[pos - 1];
      return p.includes(prev);
    }
  }
  if (id === "stage6") {
    const main = BRANCH_LEVELS[state.developmentSpecialization] || [];
    return state.developmentSpecialization && p.includes(state.developmentSpecialization) && main.every(l => p.includes(l));
  }
  if (id === "stage7") return p.includes("stage6") && specs >= 2 && levels >= 2;
  if (id === "stage8") return p.includes("stage7") && specs >= 3 && levels >= 4;
  if (id === "stage9") return p.includes("stage8") && state.floorTier >= 2 && desks >= 5;
  if (id === "stage10") return p.includes("stage9") && state.completedContracts >= 5 && specs >= 4;
  return false;
}

function claimAchievements(state) {
  const rewards = EconConfig.ACHIEVEMENT_REWARDS;
  const checks = [
    ["firstDesk", countType(state, "desk") >= 1],
    ["teamFive", countType(state, "desk") >= 5],
    ["serverRoom", countType(state, "server") >= 1],
    ["firstUpgrade", allObjects(state).some(o => (o.level || 1) > 1)],
    ["firstExpansion", state.floorTier >= 1],
    ["quarterMillion", state.totalEarned >= 100000],
    ["prestige250", totalPrestige(state) >= 250]
  ];
  for (const [id, ok] of checks) {
    if (ok && !state.achievementsClaimed.has(id)) {
      state.achievementsClaimed.add(id);
      const r = rewards[id] || 0;
      state.balance += r;
      state.totalEarned += r;
    }
  }
}

function pickBestContract(state) {
  const p = state.developmentProgress;
  let best = null;
  let bestRate = 0;
  for (const entry of CONTRACT_POOL) {
    if (entry.req && !p.includes(entry.req)) continue;
    if (entry.building && countType(state, entry.building) <= 0) continue;
    const cfg = EconConfig.CONTRACT_ECONOMICS[entry.title];
    if (!cfg) continue;
    const rate = cfg.reward / (cfg.duration / 1000);
    if (rate > bestRate) {
      bestRate = rate;
      best = { ...entry, ...cfg };
    }
  }
  return best;
}

function runDecisions(state, nowMs, simSec, milestones) {
  const record = (key, extra = "") => {
    if (!milestones[key]) {
      milestones[key] = {
        sec: simSec,
        day: (simSec / 86400).toFixed(2),
        income: computeIncomePerSecond(state, nowMs),
        balance: state.balance,
        desks: countType(state, "desk"),
        extra
      };
    }
  };

  claimAchievements(state);

  // Claim ready growth program
  const normG = Growth.normalize(state.growthPrograms);
  if (normG.active && nowMs >= normG.active.finishAt) {
    const res = Growth.claim(state.growthPrograms, normG.active.id, nowMs);
    if (res.ok) state.growthPrograms = res.state;
  }

  // Start next affordable growth program
  if (!Growth.normalize(state.growthPrograms).active) {
    const metrics = {
      progress: state.developmentProgress,
      desks: countType(state, "desk"),
      floors: Floors.towerProgress(state.buildingFloors).built,
      contracts: state.completedContracts,
      balance: state.balance
    };
    const nextG = Growth.inspect(state.growthPrograms, metrics, nowMs).find(g => g.status === "available");
    if (nextG) {
      const res = Growth.start(state.growthPrograms, nextG.id, metrics, nowMs);
      if (res.ok) {
        state.balance -= res.cost;
        state.growthPrograms = res.state;
      }
    }
  }

  // Contracts
  if (state.activeContract && nowMs >= state.activeContract.finishAt) {
    state.balance += state.activeContract.reward;
    state.totalEarned += state.activeContract.reward;
    state.completedContracts += 1;
    state.contractStreak = Math.min(6, state.contractStreak + 1);
    state.activeContract = null;
  }
  if (!state.activeContract && state.developmentProgress.includes("stage2")) {
    const best = pickBestContract(state);
    if (best) {
      const mult = EconConfig.getDevelopmentBusinessMultiplier(state.developmentProgress) * Growth.benefits(state.growthPrograms, nowMs).contractMultiplier;
      const streakBonus = Math.min(0.30, state.contractStreak * 0.05);
      state.activeContract = {
        reward: Math.round(best.reward * mult * (1 + streakBonus)),
        finishAt: nowMs + best.duration
      };
    }
  }

  // Unlock affordable dev nodes (prioritize main path & IT branch)
  const devOrder = [
    "stage2", "stage3", "stage4", "stage5", "vip_deals",
    "it", "itservice", "itdev", "itinfra", "itsec", "stage6",
    "media", "mediaads", "mediastudio",
    "agency", "agencyteam", "agencylarge",
    "trade", "trademarket",
    "invest", "investportfolio",
    "stage7", "stage8", "stage9", "stage10"
  ];
  for (const id of devOrder) {
    if (!devNodeAvailable(state, id)) continue;
    // An optimal player invests in 2 starter desks before locking cash into Stage 3
    if (id === "stage3" && countType(state, "desk") < 2) continue;
    const cost = EconConfig.DEVELOPMENT_COSTS[id];
    if (state.balance >= cost) {
      state.balance -= cost;
      if (id === "it" && !state.developmentSpecialization) state.developmentSpecialization = "it";
      state.developmentProgress.push(id);
      if (["stage2", "stage3", "stage5", "stage6", "stage10", "vip_deals"].includes(id)) {
        record(`dev_${id}`);
      }
    }
  }

  // Check all dev nodes complete
  if (ALL_DEV_NODES.every(id => state.developmentProgress.includes(id))) {
    record("all_dev_nodes");
  }

  // Buy physical building floors
  const nextPlan = Floors.nextPlan(state.buildingFloors, state.floorTier === 0 ? 5 : 7, nowMs);
  if (nextPlan && state.balance >= nextPlan.cost) {
    // Only skip buying floor 01 if we don't have at least 2 desks yet (optimal player gets early desks first)
    const desks = countType(state, "desk");
    if (nextPlan.id > 1 || desks >= 2) {
      const res = Floors.purchase({
        floors: state.buildingFloors,
        floorLayouts: state.floorLayouts,
        balance: state.balance,
        currentGridSize: nextPlan.id === 1 ? 5 : 7,
        now: nowMs
      });
      if (res.ok) {
        state.balance = res.balance;
        state.buildingFloors = res.floors;
        state.floorLayouts = res.floorLayouts;
        record(`floor_0${nextPlan.id}`);
      }
    }
  }

  // Upgrade office tier (FLOORS)
  const nextTier = EconConfig.OFFICE_TIERS[state.floorTier + 1];
  if (nextTier && (state.floorTier > 0 || state.developmentProgress.includes("stage3"))) {
    if (totalPrestige(state) >= nextTier.reqPrestige && state.balance >= nextTier.cost) {
      state.balance -= nextTier.cost;
      state.floorTier = nextTier.tier;
      record(`tier_${nextTier.tier}`);
    }
  }

  // Check 1st IPO eligibility
  const hasPenthouse = state.buildingFloors.some(f => f.id === 5);
  if (hasPenthouse && state.balance >= EconConfig.IPO_CONFIG.minCapital) {
    record("ipo_1");
  }

  // Greedy best-ROI purchase (stop saving override if close to next floor/tier/stage3/stage2)
  const nextStageSaving = (() => {
    const built = Floors.towerProgress(state.buildingFloors).built;
    if (built === 0 && countType(state, "desk") >= 3) {
      return Math.min(Floors.COSTS[1], nextPlan ? nextPlan.cost : Infinity);
    }
    if (hasPenthouse && state.balance >= EconConfig.IPO_CONFIG.minCapital * 0.25) {
      // Late-game: save for IPO once tower is built & ROI degrades
      return EconConfig.IPO_CONFIG.minCapital;
    }
    return Infinity;
  })();

  const baseIncomeNow = computeIncomePerSecond(state, nowMs);
  const candidates = [];
  const openFloorId = getFloorWithSpace(state);

  if (openFloorId !== null) {
    const buildTypes = ["desk", "coffee", "server", "meeting", "security", "ceo", "manager", "reception", "plant_palm", "itservice", "itdev", "itinfra", "itsec"];
    for (const type of buildTypes) {
      if (type === "itservice" && !state.developmentProgress.includes("itservice")) continue;
      if (type === "itdev" && !state.developmentProgress.includes("itdev")) continue;
      if (type === "itinfra" && !state.developmentProgress.includes("itinfra")) continue;
      if (type === "itsec" && !state.developmentProgress.includes("itsec")) continue;
      if ((type === "reception" || type === "manager") && state.floorTier < 1) continue;
      const cost = EconConfig.getDynamicObjectCost(type, countType(state, type), 0);
      if (cost > state.balance || cost >= nextStageSaving) continue;
      const floor = state.floorLayouts[openFloorId];
      const tempObj = { type, x: floor.length % 6, y: Math.floor(floor.length / 6), rot: 0, level: 1, baseBonus: 0 };
      floor.push(tempObj);
      const delta = computeIncomePerSecond(state, nowMs) - baseIncomeNow;
      floor.pop();
      if (delta > 0.05) {
        candidates.push({ kind: "buy", type, floorId: openFloorId, cost, delta, roi: delta / cost });
      }
    }
  }

  // Evaluate upgrading existing objects
  const seenUp = new Set();
  for (const o of allObjects(state)) {
    if (o.type !== "desk") continue;
    const lvl = o.level || 1;
    if (lvl >= 6) continue;
    const key = `${o.type}:${lvl}`;
    if (seenUp.has(key)) continue;
    seenUp.add(key);
    const cost = EconConfig.getUpgradeCost(o.type, lvl, 0);
    if (cost > state.balance || cost >= nextStageSaving) continue;
    const step = EconConfig.getUpgradeIncomeDelta(o.type);
    if (step <= 0) continue;
    o.level = lvl + 1;
    o.baseBonus = (o.baseBonus || 0) + step;
    const delta = computeIncomePerSecond(state, nowMs) - baseIncomeNow;
    o.level = lvl;
    o.baseBonus = (o.baseBonus || 0) - step;
    if (delta > 0.05) {
      candidates.push({ kind: "upgrade", obj: o, cost, delta, roi: delta / cost });
    }
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.roi - a.roi);
    const best = candidates[0];
    // Buy if payback < 6 days (avoid wasting money right before IPO)
    if (best.cost / best.delta < 86400 * 6) {
      state.balance -= best.cost;
      if (best.kind === "buy") {
        placeOnFloor(state, best.floorId, best.type);
        if(best.type==="desk")record("desk"+countType(state,"desk"));
      } else {
        best.obj.level = (best.obj.level || 1) + 1;
        best.obj.baseBonus = (best.obj.baseBonus || 0) + EconConfig.getUpgradeIncomeDelta(best.obj.type);
      }
    }
  }
}

function simulate() {
  const state = createInitialState();
  const milestones = {};
  let nowMs = 1700000000000;
  let simSec = 0;

  for (let day = 0; day < SIM_DAYS; day++) {
    // Claim daily bonus
    if (state.lastDailyDay !== day) {
      state.dailyStreak = state.lastDailyDay === day - 1 ? Math.min(6, state.dailyStreak + 1) : 1;
      state.lastDailyDay = day;
      const db = EconConfig.DAILY_BONUS;
      const reward = db.base + Math.min(db.maxStreakSteps, state.dailyStreak - 1) * db.streakStep;
      state.balance += reward;
      state.totalEarned += reward;
    }

    // Active play window in 15s ticks (60s ticks after day 2 for speed)
    const activeSec = ACTIVE_HOURS_PER_DAY * 3600;
    const step = day===0 ? 15 : 60;
    let elapsedActive = 0;
    while (elapsedActive < activeSec) {
      const inc = computeIncomePerSecond(state, nowMs);
      // A 15-second burst at two taps/s every 30s for 10 minutes, then every minute,
      // then one burst per five minutes. Base level, no crits, full recovery.
      const period=simSec<600?30:day===0?60:300;
      const taps=MODE==="active" && Clicker && elapsedActive%period===0 ? 30 : 0;
      const extra=taps ? taps*Clicker.quote({},inc,allObjects(state),state.buildingFloors.length-1,totalPrestige(state)).normal : 0;
      state.balance += inc * step + extra;
      state.totalEarned += inc * step + extra;
      if (state.developmentProgress.includes("vip_deals") && state.buildingFloors.some(f => f.id === 1) && nowMs >= state.nextVipAt) {
        const vipReward = inc * EconConfig.VIP_CONFIG.incomeSeconds;
        state.balance += vipReward;
        state.totalEarned += vipReward;
        state.prestige += EconConfig.VIP_CONFIG.prestigeReward;
        state.nextVipAt = nowMs + EconConfig.VIP_CONFIG.cooldownMs;
      }
      nowMs += step * 1000;
      simSec += step;
      elapsedActive += step;
      runDecisions(state, nowMs, simSec, milestones);
      if(milestones.ipo_1 && milestones.all_dev_nodes)return {state,milestones,simSec};
    }

    // Offline window (8h cap at OFFLINE_CONFIG.rate)
    if (OFFLINE_HOURS_PER_DAY > 0) {
      const offlineSec = OFFLINE_HOURS_PER_DAY * 3600;
      const inc = computeIncomePerSecond(state, nowMs);
      const gain = inc * offlineSec * EconConfig.OFFLINE_CONFIG.rate;
      state.balance += gain;
      state.totalEarned += gain;
      const away = 86400-activeSec;
      nowMs += away * 1000;
      simSec += away;
    }

    if (milestones.ipo_1 && milestones.all_dev_nodes) break;
  }

  return { state, milestones, simSec };
}

const { state, milestones, simSec } = simulate();
console.log(`\n=== Economy Simulation (${MODE}, ${ACTIVE_HOURS_PER_DAY}h active + ${OFFLINE_HOURS_PER_DAY}h offline/day, max ${SIM_DAYS}d) ===`);
const labels = [
  ["dev_stage2", "Tech: Этап II (Контракты)"],
  ["dev_stage3", "Tech: Этап III (Коворкинг)"],
  ["desk1","Стол 1"],["desk2","Стол 2"],["desk3","Стол 3"],
  ["floor_01", "Гараж → Этаж 01"],
  ["tier_1", "Офис Tier 1 (Коворкинг)"],
  ["floor_02", "Этаж 02"],
  ["dev_stage5", "Tech: Этап V (Ветки)"],
  ["tier_2", "Офис Tier 2 (Бизнес-центр)"],
  ["dev_vip_deals", "Tech: VIP-клиенты"],
  ["dev_stage6", "Tech: Этап VI (Диверсификация)"],
  ["floor_03", "Этаж 03"],
  ["tier_3", "Офис Tier 3 (IT-башня)"],
  ["floor_04", "Этаж 04"],
  ["tier_4", "Офис Tier 4 (Пентхаус)"],
  ["floor_05", "Этаж 05 (Пентхаус)"],
  ["dev_stage10", "Tech: Этап X (Империя)"],
  ["all_dev_nodes", "Tech: ВСЕ узлы развития"],
  ["ipo_1", "1-е IPO (Пентхаус + мин. капитал)"]
];
for (const [key, label] of labels.sort(([a],[b])=>(milestones[a]?.sec??Infinity)-(milestones[b]?.sec??Infinity))) {
  const m = milestones[key];
  if (m) {
    console.log(`${label.padEnd(36)} | ${formatTime(m.sec).padEnd(20)} | $/с: ${m.income.toFixed(1).padStart(9)} | desks: ${String(m.desks).padStart(2)} | bal: $${Math.round(m.balance).toLocaleString("en-US")}`);
  } else {
    console.log(`${label.padEnd(36)} | NOT REACHED in ${(simSec / 86400).toFixed(1)}d`);
  }
}
console.log(`\nEnd state after ${(simSec / 86400).toFixed(1)}d: income=${computeIncomePerSecond(state, 1700000000000 + simSec * 1000).toFixed(1)}/s | bal=$${Math.round(state.balance).toLocaleString("en-US")} | floors=${Floors.towerProgress(state.buildingFloors).built}/5 | tier=${state.floorTier} | dev=${state.developmentProgress.length}/${ALL_DEV_NODES.length + 2} | desks=${countType(state, "desk")}`);
