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
  // growthRate (r): 1.18–1.25 for income/utility stations, 1.08–1.14 for partitions/decor.
  const OBJECT_ECONOMICS = Object.freeze({
    // Core workstations & leadership
    desk: Object.freeze({ baseCost: 850, growthRate: 1.25, baseIncome: 4, prestige: 0, upgradeBaseMult: 2.0, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    ceo: Object.freeze({ baseCost: 110000, growthRate: 1.25, baseIncome: 20, prestige: 45, upgradeBaseMult: 2.1, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    manager: Object.freeze({ baseCost: 48000, growthRate: 1.25, baseIncome: 0, prestige: 0, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    reception: Object.freeze({ baseCost: 18000, growthRate: 1.22, baseIncome: 0, prestige: 0, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    sysadmin: Object.freeze({ baseCost: 22000, growthRate: 1.22, baseIncome: 2, prestige: 12, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    security: Object.freeze({ baseCost: 42000, growthRate: 1.24, baseIncome: 10, prestige: 30, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    server: Object.freeze({ baseCost: 18000, growthRate: 1.25, baseIncome: 9, prestige: 0, upgradeBaseMult: 2.0, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    meeting: Object.freeze({ baseCost: 38000, growthRate: 1.24, baseIncome: 12, prestige: 20, upgradeBaseMult: 2.0, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),

    // IT specialization buildings
    itservice: Object.freeze({ baseCost: 35000, growthRate: 1.25, baseIncome: 7, prestige: 8, upgradeBaseMult: 2.0, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    itdev: Object.freeze({ baseCost: 95000, growthRate: 1.25, baseIncome: 14, prestige: 15, upgradeBaseMult: 2.0, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    itinfra: Object.freeze({ baseCost: 260000, growthRate: 1.25, baseIncome: 24, prestige: 22, upgradeBaseMult: 2.1, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),
    itsec: Object.freeze({ baseCost: 650000, growthRate: 1.25, baseIncome: 38, prestige: 30, upgradeBaseMult: 2.1, upgradeGrowth: 1.85, upgradeIncomeStep: 0.12 }),

    // Specialization branch hubs
    agency_studio: Object.freeze({ baseCost: 58000, growthRate: 1.22, baseIncome: 0, prestige: 0 }),
    agency_project: Object.freeze({ baseCost: 36000, growthRate: 1.22, baseIncome: 0, prestige: 0 }),
    agency_contract_hub: Object.freeze({ baseCost: 110000, growthRate: 1.24, baseIncome: 0, prestige: 0 }),
    media_ads: Object.freeze({ baseCost: 32000, growthRate: 1.22, baseIncome: 0, prestige: 0 }),
    media_studio: Object.freeze({ baseCost: 75000, growthRate: 1.23, baseIncome: 0, prestige: 0 }),
    trade_terminal: Object.freeze({ baseCost: 48000, growthRate: 1.22, baseIncome: 0, prestige: 0 }),
    invest_terminal: Object.freeze({ baseCost: 65000, growthRate: 1.22, baseIncome: 0, prestige: 0 }),

    // Amenities & needs
    coffee: Object.freeze({ baseCost: 4200, growthRate: 1.22, baseIncome: 0, prestige: 0, upgradeBaseMult: 2.0, upgradeGrowth: 1.8, upgradeIncomeStep: 0 }),
    foodmachine: Object.freeze({ baseCost: 6500, growthRate: 1.20, baseIncome: 0, prestige: 0 }),
    watercooler: Object.freeze({ baseCost: 3200, growthRate: 1.20, baseIncome: 0, prestige: 0 }),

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
  const FLOOR_COSTS = Object.freeze([0, 2800, 80000, 6500000, 90000000, 600000000]);

  // Office tier expansion levels (FLOORS[0..4])
  const OFFICE_TIERS = Object.freeze([
    Object.freeze({ tier: 0, name: "Гараж", floorLabel: "ГАРАЖ · 10×10", gridSize: 5, reqPrestige: 0, cost: 0, incomeMult: 1.0, bonus: 0 }),
    Object.freeze({ tier: 1, name: "Этаж 1 · Коворкинг", floorLabel: "ЭТАЖ 01 · 14×14", gridSize: 7, reqPrestige: 20, cost: 28000, incomeMult: 1.08, bonus: 8 }),
    Object.freeze({ tier: 2, name: "Этаж 2 · Бизнес-центр", floorLabel: "ЭТАЖ 02 · 18×18", gridSize: 9, reqPrestige: 75, cost: 950000, incomeMult: 1.18, bonus: 18 }),
    Object.freeze({ tier: 3, name: "Этаж 3 · IT-башня", floorLabel: "ЭТАЖ 03 · 22×22", gridSize: 11, reqPrestige: 200, cost: 24000000, incomeMult: 1.30, bonus: 30 }),
    Object.freeze({ tier: 4, name: "Этаж 4 · Пентхаус", floorLabel: "ЭТАЖ 04 · ПЕНТХАУС · 26×26", gridSize: 13, reqPrestige: 500, cost: 220000000, incomeMult: 1.45, bonus: 45 })
  ]);

  // Tech Tree / Development Map costs
  const DEVELOPMENT_COSTS = Object.freeze({
    stage2: 450,
    stage3: 1200,
    stage4: 18000,
    stage5: 120000,
    stage6: 600000,
    it: 75000,
    media: 75000,
    agency: 75000,
    trade: 75000,
    invest: 75000,
    itservice: 45000,
    itdev: 110000,
    itinfra: 260000,
    itsec: 600000,
    mediaads: 50000,
    mediastudio: 140000,
    agencyteam: 50000,
    agencylarge: 150000,
    trademarket: 70000,
    investportfolio: 110000,
    vip_deals: 320000,
    stage7: 2500000,
    stage8: 12000000,
    stage9: 65000000,
    stage10: 450000000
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

  const DAILY_BONUS = Object.freeze({
    base: 400,
    streakStep: 150,
    maxStreakSteps: 6
  });

  const VIP_CONFIG = Object.freeze({
    cooldownMs: 90000,
    durationMs: 15000,
    incomeSeconds: 8,
    prestigeReward: 3
  });

  const OFFLINE_CONFIG = Object.freeze({
    maxMs: 28800000, // 8h cap
    rate: 0.25
  });

  const TRAINING_CONFIG = Object.freeze({
    baseCost: 3500,
    salaryFactor: 600,
    growth: 1.85,
    careerIncomeStep: 0.03,
    maxCareerMult: 1.15
  });

  const IPO_CONFIG = Object.freeze({
    minCapital: 1500000000,
    cycleMultiplier: 6,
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
    return OBJECT_ECONOMICS[typeId] || { baseCost: 1000, growthRate: 1.18, baseIncome: 0, prestige: 0, upgradeBaseMult: 1.8, upgradeGrowth: 1.72, upgradeIncomeStep: 0.12 };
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

  // Dynamic purchase cost C(n) = roundPrice(C0 * r^n), then discount.
  function getDynamicObjectCost(typeId, ownedCount, discount) {
    const cfg = getObjectConfig(typeId);
    const n = Math.max(0, Math.floor(Number(ownedCount) || 0));
    const raw = cfg.baseCost * Math.pow(cfg.growthRate, n);
    const rounded = roundPrice(raw);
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

  return {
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
