const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Economy = require("../office-economy.js");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

const finance = Economy.calculateFinancials({ grossIncomePerSecond: 100, assetValue: 10000 });
assert.equal(finance.payrollPerSecond, 12, "Payroll must be visible as a predictable share of gross revenue");
assert.equal(finance.utilitiesPerSecond, 3.5, "Utilities must scale with business activity");
assert.ok(Math.abs(finance.maintenancePerSecond - 2.5012) < 1e-10, "Maintenance must include turnover and asset-based upkeep");
assert.ok(Math.abs(finance.netIncomePerSecond - 81.9988) < 1e-10, "The cash-flow model must deduct all operating costs from gross income");
const loss = Economy.calculateFinancials({ grossIncomePerSecond: 0.1, assetValue: 1000000 });
assert.ok(loss.netIncomePerSecond < 0, "A poorly utilized asset base must be able to produce a real operating loss");
assert.ok(loss.expensesPerSecond > loss.grossIncomePerSecond, "Operating expenses must be fully represented in loss-making scenarios");

const rested = { energy: 100, mood: 100, hunger: 100, thirst: 100, stress: 0 };
const normal = Economy.employeeProductivity(rested);
assert.equal(normal, 1, "A rested, healthy employee must work at full productivity");

const tired = Economy.employeeProductivity({ ...rested, energy: 20 });
const hungry = Economy.employeeProductivity({ ...rested, hunger: 10 });
const thirsty = Economy.employeeProductivity({ ...rested, thirst: 10 });
const stressed = Economy.employeeProductivity({ ...rested, stress: 100 });
assert.ok(tired < normal && tired > 0, "Low energy must reduce output without disabling the employee");
assert.ok(hungry < normal && hungry > 0, "Hunger must reduce output without disabling the employee");
assert.ok(thirsty < normal && thirsty > 0, "Dehydration must reduce output without disabling the employee");
assert.ok(stressed < normal && stressed > 0, "High stress must reduce output without disabling the employee");

const depleted = Economy.employeeProductivity({ energy: 0, mood: 0, hunger: 0, thirst: 0, stress: 100 });
assert.ok(depleted >= 0.25 && depleted < 0.35, "A severely neglected but active employee must retain a reduced, non-zero output");
assert.equal(Economy.employeeProductivity({ ...rested, isBroken: true }), 0, "A broken workstation must have no active output");
assert.equal(Economy.employeeProductivity({ ...rested, available: false }), 0, "An unavailable employee must have no active output");
assert.equal(Economy.teamProductivity([]), 1, "An office without employees must not receive an artificial workforce penalty");
assert.equal(Economy.teamProductivity([rested]), 1);
assert.ok(Economy.teamProductivity([rested, { ...rested, isBroken: true }]) < 1);
assert.equal(Economy.teamProductivity([{ available: false }]), 0, "A team containing only unavailable workers must have zero active productivity");

const tradeBase = Economy.capitalOperationProfile("trade");
const tradeTeam = Economy.capitalOperationProfile("trade", { trader: 1, riskAnalyst: 1 });
assert.equal(tradeBase.successChance, 0.68, "Trade must start with a balanced base success chance");
assert.ok(tradeTeam.successChance > tradeBase.successChance, "Traders and risk analysts must improve deal odds");
assert.ok(tradeTeam.riskReduction > 0, "Risk analysts must reduce trade losses");
const tradeExpectedReturn = tradeBase.successChance * (tradeBase.winMin + tradeBase.winMax) / 2 - (1 - tradeBase.successChance) * (tradeBase.lossMin + (tradeBase.lossMax - tradeBase.lossMin) / 2 * (1 - tradeBase.riskReduction));
assert.ok(tradeExpectedReturn > 0 && tradeExpectedReturn < 0.05, "Unstaffed trading must have a modest, non-dominant expected return");
assert.ok(Math.abs(tradeBase.expectedReturn-tradeExpectedReturn)<1e-12 && tradeTeam.expectedReturn>tradeBase.expectedReturn, "The UI's expected return must match the payoff distribution and improve with specialists");
assert.ok(tradeTeam.successChance > tradeBase.successChance && tradeTeam.riskReduction > tradeBase.riskReduction);
const tradeWin = Economy.resolveCapitalOperation("trade", 1000, {}, 0, 0);
const tradeLoss = Economy.resolveCapitalOperation("trade", 1000, {}, 1, 1);
const protectedLoss = Economy.resolveCapitalOperation("trade", 1000, { riskAnalyst: 1 }, 1, 1);
assert.equal(tradeWin.payout, 1070, "A minimum successful trade must pay the documented +7% floor");
assert.equal(tradeLoss.payout, 750, "A maximum unprotected trade loss must be capped at -25%");
assert.ok(protectedLoss.payout > tradeLoss.payout, "A risk analyst must reduce the downside of a failed trade");
assert.equal(tradeWin.durationMs, 90000);

const investBase = Economy.capitalOperationProfile("invest");
const investTeam = Economy.capitalOperationProfile("invest", { investmentAnalyst: 1, portfolioManager: 1 });
assert.equal(investBase.successChance, 0.68, "Investments must not be near-guaranteed for an unstaffed portfolio");
assert.ok(investTeam.successChance > investBase.successChance && investTeam.riskReduction > 0);
const investExpectedReturn = investBase.successChance * (investBase.winMin + investBase.winMax) / 2 - (1 - investBase.successChance) * (investBase.lossMin + (investBase.lossMax - investBase.lossMin) / 2 * (1 - investBase.riskReduction));
assert.ok(investExpectedReturn > 0 && investExpectedReturn < 0.05, "Unstaffed investing must have a modest, non-dominant expected return");
assert.ok(Math.abs(investBase.expectedReturn-investExpectedReturn)<1e-12 && investTeam.expectedReturn>investBase.expectedReturn, "Portfolio staff must improve expected return through transparent chance and downside modifiers");
const investWin = Economy.resolveCapitalOperation("invest", 1000, {}, 0, 0);
const investLoss = Economy.resolveCapitalOperation("invest", 1000, {}, 1, 1);
const managedLoss = Economy.resolveCapitalOperation("invest", 1000, { portfolioManager: 1 }, 1, 1);
assert.equal(investWin.payout, 1080, "A minimum successful investment must pay the documented +8% floor");
assert.equal(investLoss.payout, 720, "A maximum unprotected investment loss must be capped at -28%");
assert.ok(managedLoss.payout > investLoss.payout, "A portfolio manager must reduce investment downside");
assert.equal(investWin.durationMs, 240000);
assert.equal(Economy.capitalOperationProfile("unknown"), null);

assert.ok(html.includes('src="./office-economy.js?v=20261216-tycoon-cashflow-v2"'), "The workforce model must load before the main game script");
assert.ok(html.includes("function incomeDeskUnavailable(o,at=Date.now())"), "Desk uptime must be centralized before income calculation");
assert.ok(html.includes('typeof sysadminIsBroken==="function"&&sysadminIsBroken(o)'), "Broken computers must be excluded from office income");
assert.ok(html.includes("function businessITCount(type){return companyAllObjects().filter(o=>o.type===type).length;}"), "IT operations must count equipment across every physical floor");
assert.ok(html.includes("window.OfficeEconomy.employeeProductivity({") && html.includes('sum+=o.type==="desk"?base*employeeOutput(o):base'), "Only active workstation output must scale with the shared employee productivity model");
assert.ok(html.includes("return window.OfficeEconomy?.teamProductivity?.(stats)??1"), "The Business dashboard must summarize the same team productivity model");
assert.ok(html.includes('incomeDeskUnavailable(o,at)') && !html.includes("return total*window.OfficeEconomy.teamProductivity(stats)"), "Employee conditions must not reduce passive income from unrelated office objects");
assert.ok(html.includes('id="businessWorkforceEfficiency"') && html.includes('id="businessWorkforceAdvice"'), "The Business dashboard must explain current team efficiency");
assert.ok(html.includes('id="businessFinanceSummary"') && html.includes('id="businessNetIncome"') && html.includes('id="businessProfitMargin"'), "The Business dashboard must show full cash-flow accounting");
assert.ok(html.includes('function companyFinancialsFor(at=Date.now())') && html.includes('window.OfficeEconomy.calculateFinancials'), "Company finance must use the shared economy model");
assert.ok(html.includes('state.balance=Math.max(0,(Number(state.balance)||0)+delta)'), "Operating losses must never push a player's cash balance into debt");
assert.ok(html.includes('offlineReward+=seconds*finance.netIncomePerSecond') && html.includes('offlineGrossReward+=seconds*finance.grossIncomePerSecond'), "Offline rewards and expenses must use the same financial model");
assert.ok(html.includes('resolveCapitalOperation("trade"') && html.includes('resolveCapitalOperation("invest"'), "Risky capital operations must use the shared, tested payoff model");
assert.ok(html.includes('tradeProfile.lossMax') && html.includes('investProfile.lossMax') && html.includes('Фактический результат:'), "The business UI must disclose downside ranges and actual operation results");
assert.ok(html.includes('tradeProfile.expectedReturn') && html.includes('investProfile.expectedReturn'), "The business UI must display expected return alongside probability and risk");
assert.ok(html.includes("Итог станет известен после завершения.") && html.includes("Закрыть'+(now<b.trade.finishAt?'':' · '+money(b.trade.payout))"), "Trade outcomes and payout must stay hidden until settlement");

console.log("Office economy: employee productivity, business cash flow, operating costs and cross-floor IT operations passed");
