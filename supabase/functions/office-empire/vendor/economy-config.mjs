(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OfficeEconomyConfig = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const REFUND_RATE = 0.55;

  function roundPrice(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return 0;
    if (n < 100) return Math.round(n);
    if (n < 1000) return Math.round(n / 10) * 10;
    if (n < 10000) return Math.round(n / 50) * 50;
    if (n < 100000) return Math.round(n / 250) * 250;
    if (n < 1000000) return Math.round(n / 1000) * 1000;
    if (n < 10000000) return Math.round(n / 10000) * 10000;
    return Math.round(n / 100000) * 100000;
  }

  // Dynamic exponential pricing & rebalanced base incomes for all buildable types.
  // growthRate (r): 1.16–1.22 for income/utility stations, 1.08–1.14 for partitions/decor.
  const OBJECT_ECONOMICS = Object.freeze({
    // Core workstations & leadership
    desk: Object.freeze({ baseCost: 6000, growthRate: 1.22, baseIncome: 24, prestige: 6, upgradeBaseMult: 1.65, upgradeGrowth: 1.72, upgradeIncomeStep: 0.12 }),
    ceo: Object.freeze({ baseCost: 110000, growthRate: 1.19, baseIncome: 72, prestige: 45, upgradeBaseMult: 2.1, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    manager: Object.freeze({ baseCost: 36000, growthRate: 1.19, baseIncome: 43, prestige: 6, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    reception: Object.freeze({ baseCost: 18000, growthRate: 1.16, baseIncome: 28, prestige: 18, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    sysadmin: Object.freeze({ baseCost: 30000, growthRate: 1.16, baseIncome: 32, prestige: 12, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    security: Object.freeze({ baseCost: 48000, growthRate: 1.18, baseIncome: 52, prestige: 30, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    server: Object.freeze({ baseCost: 55000, growthRate: 1.19, baseIncome: 45, prestige: 12, upgradeBaseMult: 1.65, upgradeGrowth: 1.72, upgradeIncomeStep: 0.12 }),
    meeting: Object.freeze({ baseCost: 90000, growthRate: 1.18, baseIncome: 62, prestige: 20, upgradeBaseMult: 1.65, upgradeGrowth: 1.72, upgradeIncomeStep: 0.12 }),

    // IT specialization buildings
    itservice: Object.freeze({ baseCost: 34000, growthRate: 1.19, baseIncome: 36, prestige: 9, upgradeBaseMult: 1.65, upgradeGrowth: 1.72, upgradeIncomeStep: 0.12 }),
    itdev: Object.freeze({ baseCost: 88000, growthRate: 1.19, baseIncome: 66, prestige: 15, upgradeBaseMult: 1.65, upgradeGrowth: 1.72, upgradeIncomeStep: 0.12 }),
    itinfra: Object.freeze({ baseCost: 150000, growthRate: 1.19, baseIncome: 96, prestige: 22, upgradeBaseMult: 2.1, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    itsec: Object.freeze({ baseCost: 280000, growthRate: 1.19, baseIncome: 130, prestige: 30, upgradeBaseMult: 2.1, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),

    // Specialization branch hubs
    agency_studio: Object.freeze({ baseCost: 76000, growthRate: 1.16, baseIncome: 56, prestige: 6 }),
    agency_project: Object.freeze({ baseCost: 56000, growthRate: 1.16, baseIncome: 47, prestige: 9 }),
    agency_contract_hub: Object.freeze({ baseCost: 130000, growthRate: 1.18, baseIncome: 84, prestige: 12 }),
    media_ads: Object.freeze({ baseCost: 50000, growthRate: 1.16, baseIncome: 40, prestige: 15 }),
    media_studio: Object.freeze({ baseCost: 98000, growthRate: 1.17, baseIncome: 70, prestige: 18 }),
    trade_terminal: Object.freeze({ baseCost: 85000, growthRate: 1.16, baseIncome: 59, prestige: 6 }),
    invest_terminal: Object.freeze({ baseCost: 160000, growthRate: 1.16, baseIncome: 90, prestige: 9 }),

    // Amenities & needs
    coffee: Object.freeze({ baseCost: 2900, growthRate: 1.16, baseIncome: 0, prestige: 0, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    foodmachine: Object.freeze({ baseCost: 4400, growthRate: 1.20, baseIncome: 0, prestige: 0 }),
    watercooler: Object.freeze({ baseCost: 2200, growthRate: 1.20, baseIncome: 0, prestige: 0 }),

    // Lounge furniture is bought once per placement; no passive income.
    lounge_sofa: Object.freeze({ baseCost: 4800, growthRate: 1.12, baseIncome: 0, prestige: 0 }),
    lounge_tv: Object.freeze({ baseCost: 9900, growthRate: 1.12, baseIncome: 0, prestige: 0 }),
    lounge_console: Object.freeze({ baseCost: 5500, growthRate: 1.12, baseIncome: 0, prestige: 0 }),
    lounge_pod: Object.freeze({ baseCost: 3500, growthRate: 1.12, baseIncome: 0, prestige: 0 }),

    // Partitions & doors (gentler scaling)
    wall_partition: Object.freeze({ baseCost: 1200, growthRate: 1.08, baseIncome: 0, prestige: 0 }),
    wall_partition_small: Object.freeze({ baseCost: 750, growthRate: 1.08, baseIncome: 0, prestige: 0 }),
    glass_partition_1: Object.freeze({ baseCost: 1600, growthRate: 1.10, baseIncome: 0, prestige: 0 }),
    glass_partition_2: Object.freeze({ baseCost: 2700, growthRate: 1.10, baseIncome: 0, prestige: 0 }),
    glass_wall_door: Object.freeze({ baseCost: 2500, growthRate: 1.10, baseIncome: 0, prestige: 0 }),
    wall_door: Object.freeze({ baseCost: 1900, growthRate: 1.08, baseIncome: 0, prestige: 0 }),
    entrance_door: Object.freeze({ baseCost: 3500, growthRate: 1.0, baseIncome: 0, prestige: 0 }),

    // Decor (moderate scaling)
    painting_1: Object.freeze({ baseCost: 950, growthRate: 1.12, baseIncome: 0, prestige: 0 }),
    painting_2: Object.freeze({ baseCost: 1600, growthRate: 1.12, baseIncome: 0, prestige: 0 }),
    painting_3: Object.freeze({ baseCost: 2600, growthRate: 1.14, baseIncome: 0, prestige: 0 }),
    plant_monstera: Object.freeze({ baseCost: 1200, growthRate: 1.12, baseIncome: 0, prestige: 0 }),
    plant_cactus: Object.freeze({ baseCost: 800, growthRate: 1.12, baseIncome: 0, prestige: 0 }),
    plant_palm: Object.freeze({ baseCost: 2200, growthRate: 1.14, baseIncome: 0, prestige: 0 }),
    bookshelf: Object.freeze({ baseCost: 2800, growthRate: 1.14, baseIncome: 0, prestige: 0 })
  });

  // Physical building floors: 0 = Garage, 1..5 = Tower floors (5 = Penthouse)
  const FLOOR_COSTS = Object.freeze([0, 2300, 750000, 8000000, 55000000, 240000000]);

  // Office tier expansion levels (FLOORS[0..4])
  const OFFICE_TIERS = Object.freeze([
    Object.freeze({ tier: 0, name: "Гараж", floorLabel: "ГАРАЖ · 10×10", gridSize: 5, reqPrestige: 0, cost: 0, incomeMult: 1.0, bonus: 0 }),
    Object.freeze({ tier: 1, name: "Этаж 1 · Коворкинг", floorLabel: "ЭТАЖ 01 · 14×14", gridSize: 7, reqPrestige: 20, cost: 15000, incomeMult: 1.08, bonus: 8 }),
    Object.freeze({ tier: 2, name: "Этаж 2 · Бизнес-центр", floorLabel: "ЭТАЖ 02 · 18×18", gridSize: 9, reqPrestige: 75, cost: 350000, incomeMult: 1.18, bonus: 18 }),
    Object.freeze({ tier: 3, name: "Этаж 3 · IT-башня", floorLabel: "ЭТАЖ 03 · 22×22", gridSize: 11, reqPrestige: 200, cost: 5500000, incomeMult: 1.30, bonus: 30 }),
    Object.freeze({ tier: 4, name: "Этаж 4 · Пентхаус", floorLabel: "ЭТАЖ 04 · ПЕНТХАУС · 26×26", gridSize: 13, reqPrestige: 500, cost: 26000000, incomeMult: 1.45, bonus: 45 })
  ]);

  // Tech Tree / Development Map costs
  const DEVELOPMENT_COSTS = Object.freeze({
    stage2: 250,
    stage3: 660,
    stage4: 9900,
    stage5: 66000,
    stage6: 330000,
    it: 41250,
    media: 41250,
    agency: 41250,
    trade: 41250,
    invest: 41250,
    itservice: 24750,
    itdev: 60500,
    itinfra: 143000,
    itsec: 330000,
    mediaads: 27500,
    mediastudio: 77000,
    agencyteam: 27500,
    agencylarge: 82500,
    trademarket: 38500,
    investportfolio: 60500,
    vip_deals: 176000,
    stage7: 375000,
    stage8: 1800000,
    stage9: 9750000,
    stage10: 67500000
  });

  // Flattened additive development income bonuses (max ~+55% instead of +125%)
  const DEVELOPMENT_INCOME_BONUSES = Object.freeze({
    stages: Object.freeze({ stage3: 0.04, stage4: 0.03, stage5: 0.04, stage7: 0.03, stage8: 0.04, stage9: 0.05, stage10: 0.06 }),
    branches: Object.freeze({ it: 0.03, media: 0.02, agency: 0.025, trade: 0.03, invest: 0.025 }),
    levelBonus: 0.012
  });

  const DEVELOPMENT_BUSINESS_BONUSES = Object.freeze({
    stages: Object.freeze({ stage3: 0.06, stage4: 0.06, stage5: 0.05, stage7: 0.03, stage8: 0.04, stage9: 0.05, stage10: 0.07 }),
    branches: Object.freeze({ it: 0.04, media: 0.06, agency: 0.04, trade: 0.06, invest: 0.05 }),
    levelBonus: 0.02
  });

  // Growth programs (office-growth.js)
  const GROWTH_PROGRAMS = Object.freeze([
    Object.freeze({ id: "workflow", title: "Производственный стандарт", desc: "Оптимизация процессов и рабочих мест.", stage: "stage2", desks: 2, floors: 0, contracts: 0, cost: 9000, minutes: 10, income: 0.03, demand: 0, contractsBonus: 0 }),
    Object.freeze({ id: "clients", title: "Клиентская сеть", desc: "Новые клиенты для свободных рабочих мест.", stage: "stage2", desks: 1, floors: 0, contracts: 1, cost: 16000, minutes: 15, income: 0, demand: 2, contractsBonus: 0 }),
    Object.freeze({ id: "quality", title: "Стандарт качества", desc: "Более дорогие будущие клиентские контракты.", stage: "stage4", desks: 3, floors: 0, contracts: 2, cost: 90000, minutes: 30, income: 0, demand: 0, contractsBonus: 0.06 }),
    Object.freeze({ id: "automation", title: "Автоматизация корпорации", desc: "Повышение дохода всех действующих этажей.", stage: "stage5", desks: 4, floors: 1, contracts: 2, cost: 480000, minutes: 60, income: 0.04, demand: 0, contractsBonus: 0 }),
    Object.freeze({ id: "regional", title: "Региональная сеть", desc: "Дополнительный спрос для масштабного офиса.", stage: "stage7", desks: 5, floors: 2, contracts: 4, cost: 8500000, minutes: 120, income: 0, demand: 5, contractsBonus: 0.04 }),
    Object.freeze({ id: "global", title: "Международный стандарт", desc: "Финальная программа зрелой корпорации.", stage: "stage10", desks: 5, floors: 5, contracts: 5, cost: 150000000, minutes: 240, income: 0.05, demand: 3, contractsBonus: 0.06 })
  ]);

  // Staff hiring costs
  const AGENCY_STAFF_COSTS = Object.freeze({
    creative: 4500,
    account: 7500,
    analyst: 7000,
    producer: 16000
  });

  const BRANCH_STAFF_COSTS = Object.freeze({
    media_strategist: 8000,
    content_producer: 16000,
    trader: 11000,
    risk_analyst: 18000,
    investment_analyst: 17000,
    portfolio_manager: 28000
  });

  // Contract tuning
  const CONTRACT_ECONOMICS = Object.freeze({
    "Обслуживание сети": Object.freeze({ reward: 220, duration: 180000 }),
    "Настройка рабочих мест": Object.freeze({ reward: 340, duration: 270000 }),
    "Срочный аудит": Object.freeze({ reward: 520, duration: 360000 }),
    "Оптимизация сервера": Object.freeze({ reward: 720, duration: 480000 }),
    "Небольшой клиентский проект": Object.freeze({ reward: 420, duration: 300000 }),
    "Креативная концепция": Object.freeze({ reward: 550, duration: 360000 }),
    "Клиентская кампания": Object.freeze({ reward: 700, duration: 420000 }),
    "Анализ аудитории": Object.freeze({ reward: 600, duration: 390000 }),
    "Командный запуск проекта": Object.freeze({ reward: 950, duration: 540000 }),
    "Многоэтапная кампания": Object.freeze({ reward: 1500, duration: 720000 }),
    "Поток заявок в IT-службу": Object.freeze({ reward: 620, duration: 300000 }),
    "Прототип цифрового продукта": Object.freeze({ reward: 1100, duration: 480000 }),
    "Миграция инфраструктуры": Object.freeze({ reward: 1700, duration: 660000 }),
    "Реагирование на киберинцидент": Object.freeze({ reward: 2400, duration: 840000 })
  });

  // Achievements, Daily, VIP, Offline
  const ACHIEVEMENT_REWARDS = Object.freeze({
    firstDesk: 180,
    teamFive: 900,
    serverRoom: 450,
    firstUpgrade: 350,
    firstExpansion: 1800,
    quarterMillion: 3500,
    prestige250: 2200
  });

  // About 90 seconds of established workstation income. Building more floors
  // lifts the ceiling, but balance, transient multipliers and tap income do not.
  const DAILY_BONUS = Object.freeze({
    base: OBJECT_ECONOMICS.desk.baseCost,
    incomeSeconds: 90,
    streakStep: .08,
    maxStreakSteps: 6,
    caps: Object.freeze([1250, 6500, 25000, 75000, 180000, 500000])
  });

  function getDailyReward({ income = 0, floors = 0, streak = 1 } = {}) {
    const rate = Number.isFinite(income) ? Math.max(0, income) : 0;
    const floor = Number.isFinite(floors) ? Math.max(0, Math.min(5, Math.floor(floors))) : 0;
    const days = Number.isFinite(streak) ? Math.max(0, Math.min(DAILY_BONUS.maxStreakSteps, Math.floor(streak) - 1)) : 0;
    const cap = DAILY_BONUS.caps[floor];
    const base = Math.max(DAILY_BONUS.base, rate * DAILY_BONUS.incomeSeconds);
    return { cap, reward: Math.min(cap, roundPrice(Math.min(cap, base * (1 + days * DAILY_BONUS.streakStep)))) };
  }

  const VIP_CONFIG = Object.freeze({
    cooldownMs: 90000,
    durationMs: 15000,
    incomeSeconds: 8,
    prestigeReward: 3
  });

  const OFFLINE_CONFIG = Object.freeze({
    maxMs: 14400000, // 4h standard, Board Pass has a separate 8h limit
    rate: 0.35
  });

  const TRAINING_CONFIG = Object.freeze({
    baseCost: 3500,
    salaryFactor: 600,
    growth: 1.85,
    careerIncomeStep: 0.03,
    maxCareerMult: 1.15
  });

  const IPO_CONFIG = Object.freeze({
    minCapital: 80000000,
    cycleCapitalStep: 40000000,
    maxCycleCapital: 400000000,
    baseCycleStars: 3,
    maxCycleBaseStars: 7,
    maxStartCapital: 100000,
    baseStartCapital: 2500,
    starStartCapital: 2500,
    cycleStartCapital: 1500,
    furnitureValNorm: 25000000,
    // Prestige star multiplier curve (endgame-store.js)
    starTier1Rate: 0.06, // stars 1..20 -> max 2.2x
    starTier2Rate: 0.03, // stars 21..50
    starTier3Rate: 0.015, // stars 51..100
    starTier4Rate: 0.0075, // stars 101+
    operatingPerkRate: 0.04
  });

  function getObjectConfig(typeId) {
    return OBJECT_ECONOMICS[typeId] || { baseCost: 700, growthRate: 1.18, baseIncome: 0, prestige: 0, upgradeBaseMult: 1.8, upgradeGrowth: 1.72, upgradeIncomeStep: 0.12 };
  }

  // Counts owned objects of `typeId` across ALL floors safely (no extra save counter needed).
  function getOwnedCountByType(source, typeId) {
    if (!source || !typeId) return 0;
    if (Array.isArray(source)) {
      let count = 0;
      for (let i = 0; i < source.length; i++) {
        if (source[i] && source[i].type === typeId) count++;
      }
      return count;
    }
    if (typeof source === "object") {
      // Accepts either floorLayouts map ({0:[...], 1:[...]}) or game state ({floorLayouts: ...})
      const layouts = source.floorLayouts && typeof source.floorLayouts === "object" ? source.floorLayouts : source;
      let count = 0;
      const keys = Object.keys(layouts);
      for (let k = 0; k < keys.length; k++) {
        const list = layouts[keys[k]];
        if (!Array.isArray(list)) continue;
        for (let i = 0; i < list.length; i++) {
          if (list[i] && list[i].type === typeId) count++;
        }
      }
      return count;
    }
    return 0;
  }

  function applyDiscount(price, discount) {
    const d = Math.max(0, Math.min(0.65, Number(discount) || 0));
    return Math.max(1, Math.floor((Number(price) || 0) * (1 - d)));
  }

  // Dynamic purchase cost C(n) = round(C0 * r^n), then discount.
  function getDynamicObjectCost(typeId, ownedCount, discount) {
    const cfg = getObjectConfig(typeId);
    const n = Math.max(0, Math.floor(Number(ownedCount) || 0));
    const raw = cfg.baseCost * Math.pow(cfg.growthRate, n);
    const rounded = Math.round(raw);
    return discount ? applyDiscount(rounded, discount) : rounded;
  }

  // Anti-exploit sell refund: refund = floor(REFUND_RATE * C(n - 1, discount)).
  // Guarantees selling decrements n cleanly and buy -> sell is ALWAYS a net loss.
  function getObjectSellRefund(typeId, ownedCount, discount) {
    const n = Math.max(1, Math.floor(Number(ownedCount) || 1));
    const prevBuyPrice = getDynamicObjectCost(typeId, n - 1, discount);
    return Math.max(1, Math.floor(prevBuyPrice * REFUND_RATE));
  }

  // Exponential upgrade cost for workstation/facility level -> level + 1.
  function getUpgradeCost(typeId, currentLevel, discount) {
    const cfg = getObjectConfig(typeId);
    const level = Math.max(1, Math.floor(Number(currentLevel) || 1));
    const baseMult = Number(cfg.upgradeBaseMult) || 1.8;
    const growth = Number(cfg.upgradeGrowth) || 1.72;
    const rounded = roundPrice(cfg.baseCost * baseMult * Math.pow(growth, level - 1));
    return discount ? applyDiscount(rounded, discount) : rounded;
  }

  function getUpgradeIncomeDelta(typeId) {
    const cfg = getObjectConfig(typeId);
    const base = Number(cfg.baseIncome) || 0;
    const step = Number(cfg.upgradeIncomeStep);
    const mult = Number.isFinite(step) ? step : 0.12;
    if (base <= 0 || mult <= 0) return 0;
    return Math.max(1, Math.floor(base * mult));
  }

  // Exponential training cost for employee qualification level 1..5 -> 2..6.
  function getTrainingCost(baseSalary, careerLevel) {
    const salary = Math.max(0, Number(baseSalary) || 0);
    const level = Math.max(1, Math.floor(Number(careerLevel) || 1));
    return roundPrice((TRAINING_CONFIG.baseCost + salary * TRAINING_CONFIG.salaryFactor) * Math.pow(TRAINING_CONFIG.growth, level - 1));
  }

  function getPrestigeIncomeMultiplier(lifetimeStars) {
    const stars = Math.max(0, Math.min(10000, Math.floor(Number(lifetimeStars) || 0)));
    return (
      1 +
      Math.min(stars, 20) * IPO_CONFIG.starTier1Rate +
      Math.min(Math.max(0, stars - 20), 30) * IPO_CONFIG.starTier2Rate +
      Math.min(Math.max(0, stars - 50), 50) * IPO_CONFIG.starTier3Rate +
      Math.max(0, stars - 100) * IPO_CONFIG.starTier4Rate
    );
  }

  function getDevelopmentIncomeMultiplier(progress, deskCountOnFloor) {
    const p = Array.isArray(progress) ? progress : [];
    const desks = Math.max(0, Number(deskCountOnFloor) || 0);
    let m = 1;
    for (const [id, bonus] of Object.entries(DEVELOPMENT_INCOME_BONUSES.stages)) {
      if (id === "stage4" && desks < 3) continue;
      if (p.includes(id)) m += bonus;
    }
    for (const [id, bonus] of Object.entries(DEVELOPMENT_INCOME_BONUSES.branches)) {
      if (p.includes(id)) m += bonus;
    }
    const levels = ["itservice", "itdev", "itinfra", "itsec", "mediaads", "mediastudio", "agencyteam", "agencylarge", "trademarket", "investportfolio"];
    for (let i = 0; i < levels.length; i++) {
      if (p.includes(levels[i])) m += DEVELOPMENT_INCOME_BONUSES.levelBonus;
    }
    return m;
  }

  function getDevelopmentBusinessMultiplier(progress) {
    const p = Array.isArray(progress) ? progress : [];
    if (!p.includes("stage2")) return 1;
    let m = 1;
    for (const [id, bonus] of Object.entries(DEVELOPMENT_BUSINESS_BONUSES.stages)) {
      if (p.includes(id)) m += bonus;
    }
    for (const [id, bonus] of Object.entries(DEVELOPMENT_BUSINESS_BONUSES.branches)) {
      if (p.includes(id)) m += bonus;
    }
    const levels = ["itservice", "itdev", "itinfra", "itsec", "mediaads", "mediastudio", "agencyteam", "agencylarge", "trademarket", "investportfolio"];
    for (let i = 0; i < levels.length; i++) {
      if (p.includes(levels[i])) m += DEVELOPMENT_BUSINESS_BONUSES.levelBonus;
    }
    return m;
  }

  // Total asset value of owned objects accounting for dynamic purchase prices & levels.
  function estimatePortfolioValue(objects) {
    if (!Array.isArray(objects) || !objects.length) return 0;
    const seen = Object.create(null);
    let total = 0;
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (!o || !o.type) continue;
      const n = seen[o.type] || 0;
      seen[o.type] = n + 1;
      const level = Math.max(1, Math.floor(Number(o.level) || 1));
      total += getDynamicObjectCost(o.type, n, 0) + (level > 1 ? getUpgradeCost(o.type, level - 1, 0) : 0);
    }
    return total;
  }

  // Shared tap quote for the headless player and the live HUD.
  const stations = new Set(["server","sysadmin","itservice","itdev","itinfra","itsec","security",
    "agency_studio","agency_project","agency_contract_hub","media_ads","media_studio","trade_terminal","invest_terminal"]);
  const clicker = {
    normalize(raw={}, now=Date.now()) {
      const bound=(v,max,fallback=0)=>Number.isFinite(v)?Math.max(0,Math.min(v,max)):fallback;
      const level=v=>Math.floor(bound(v,10));
      const power=level(raw?.power),crit=level(raw?.crit),battery=level(raw?.battery);
      const capacity=36+3*battery,regen=1.1+battery*.03;
      const at=bound(raw?.at,now,now);
      const energy=Math.min(capacity,bound(raw?.energy,capacity,capacity)+(now-at)*regen/1000);
      return {power,crit,battery,energy,capacity,regen,at:now,last:bound(raw?.last,now)};
    },
    cost(raw,key){
      if(!['power','crit','battery'].includes(key))return Infinity;
      const level=this.normalize(raw)[key];
      return level>=10?Infinity:Math.round(({power:350,crit:500,battery:280})[key]*2.35**level);
    },
    tap(raw,quote,now=Date.now(),random=Math.random){
      const next=this.normalize(raw,now);
      if(next.energy<1 || (next.last && now-next.last<220))return null;
      next.energy--;next.last=now;
      const critical=random()<quote.chance;
      const amount=Math.round(100*quote.normal*(critical?quote.multiplier:1))/100;
      return Number.isFinite(amount)&&amount>0?{next,critical,amount}:null;
    },
    quote(levels, income, objects, floors, prestige) {
      levels=this.normalize(levels);
      const chance=.025+levels.crit*.009, multiplier=2+Math.floor(levels.crit/3);
      const power = levels.power || 0;
      const departments = Math.min(30,objects.filter(o=>stations.has(o.type)).length);
      const tower = Math.min(15,3*floors);
      const reputation = Math.min(15,Math.floor(prestige/25));
      const rate = .30 + power*.015;
      const normal = (0.65 + power*.2 + Math.max(0,income)*rate)*(1+(departments+tower+reputation)/100);
      return { normal, rate, chance, multiplier, departments, tower, reputation };
    }
  };

  return {
    clicker,
    REFUND_RATE,
    OBJECT_ECONOMICS,
    FLOOR_COSTS,
    OFFICE_TIERS,
    DEVELOPMENT_COSTS,
    DEVELOPMENT_INCOME_BONUSES,
    DEVELOPMENT_BUSINESS_BONUSES,
    GROWTH_PROGRAMS,
    AGENCY_STAFF_COSTS,
    BRANCH_STAFF_COSTS,
    CONTRACT_ECONOMICS,
    ACHIEVEMENT_REWARDS,
    DAILY_BONUS,
    getDailyReward,
    VIP_CONFIG,
    OFFLINE_CONFIG,
    TRAINING_CONFIG,
    IPO_CONFIG,
    roundPrice,
    getObjectConfig,
    getOwnedCountByType,
    getDynamicObjectCost,
    getObjectSellRefund,
    getUpgradeCost,
    getUpgradeIncomeDelta,
    getTrainingCost,
    getPrestigeIncomeMultiplier,
    getDevelopmentIncomeMultiplier,
    getDevelopmentBusinessMultiplier,
    estimatePortfolioValue
  };
});
