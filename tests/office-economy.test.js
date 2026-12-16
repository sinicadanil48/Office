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

assert.ok(html.includes('src="./office-economy.js?v=20261216-corporate-strategy-v3"'), "The workforce model must load before the main game script");
assert.ok(html.includes("function incomeDeskUnavailable(o,at=Date.now())"), "Desk uptime must be centralized before income calculation");
assert.ok(html.includes('typeof sysadminIsBroken==="function"&&sysadminIsBroken(o)'), "Broken computers must be excluded from office income");
assert.ok(html.includes("function businessITCount(type){return companyAllObjects().filter(o=>o.type===type).length;}"), "IT operations must count equipment across every physical floor");
assert.ok(html.includes("window.OfficeEconomy.employeeProductivity({") && html.includes('sum+=o.type==="desk"?base*employeeOutput(o):base'), "Only active workstation output must scale with the shared employee productivity model");
assert.ok(html.includes("return window.OfficeEconomy?.teamProductivity?.(stats)??1"), "The Business dashboard must summarize the same team productivity model");
assert.ok(html.includes('incomeDeskUnavailable(o,at)') && !html.includes("return total*window.OfficeEconomy.teamProductivity(stats)"), "Employee conditions must not reduce passive income from unrelated office objects");
assert.ok(html.includes('id="businessWorkforceEfficiency"') && html.includes('id="businessWorkforceAdvice"'), "The Business dashboard must explain current team efficiency");
assert.ok(html.includes('id="businessFinanceSummary"') && html.includes('id="businessNetIncome"') && html.includes('id="businessProfitMargin"'), "The Business dashboard must show full cash-flow accounting");
assert.ok(html.includes('function companyFinancialsFor(at=Date.now())') && html.includes('window.OfficeEconomy.calculateFinancials'), "Company finance must use the shared economy model");
assert.ok(html.includes('offlineReward+=seconds*finance.netIncomePerSecond') && html.includes('offlineGrossReward+=seconds*finance.grossIncomePerSecond'), "Offline rewards and expenses must use the same financial model");
assert.ok(html.includes('offlineGrossReward=0;localSave();'), "Settled offline losses must be persisted without being charged a second time");
assert.ok(html.includes('resolveCapitalOperation("trade"') && html.includes('resolveCapitalOperation("invest"'), "Risky capital operations must use the shared, tested payoff model");
assert.ok(html.includes('tradeProfile.lossMax') && html.includes('investProfile.lossMax') && html.includes('Фактический результат:'), "The business UI must disclose downside ranges and actual operation results");
assert.ok(html.includes('tradeProfile.expectedReturn') && html.includes('investProfile.expectedReturn'), "The business UI must display expected return alongside probability and risk");
assert.ok(html.includes("Итог станет известен после завершения.") && html.includes("Закрыть'+(now<b.trade.finishAt?'':' · '+money(b.trade.payout))"), "Trade outcomes and payout must stay hidden until settlement");


assert.equal(Economy.DEFAULT_POLICY_ID,"balanced");
assert.equal(Economy.normalizePolicyId("invalid-policy"),"balanced","Unknown company policies must safely fall back to the balanced profile");
assert.equal(Economy.policyProfile("growth").productivityMultiplier,1.16,"Growth strategy must increase workstation output");
assert.ok(Economy.calculateFinancials({grossIncomePerSecond:100,assetValue:10000,policyId:"lean"}).expensesPerSecond<finance.expensesPerSecond,"Lean mode must lower operating expenses before accounting for its lower desk output");
assert.ok(Economy.calculateFinancials({grossIncomePerSecond:100,assetValue:10000,policyId:"growth"}).payrollPerSecond>finance.payrollPerSecond,"Growth mode must carry a higher payroll burden");
assert.ok(Economy.calculateFinancials({grossIncomePerSecond:100,assetValue:10000,policyId:"premium"}).maintenancePerSecond<finance.maintenancePerSecond,"Premium mode must reduce asset maintenance costs");

const reserveDeposit=Economy.transferReserve(1000,250,400,"deposit");
assert.deepEqual(reserveDeposit,{ok:true,reason:null,balance:600,reserve:650,transferred:400},"Reserve deposits must move cash without changing total liquidity");
const reserveClamped=Economy.transferReserve(100,25,500,"deposit");
assert.deepEqual(reserveClamped,{ok:true,reason:null,balance:0,reserve:125,transferred:100},"Reserve deposits must never overdraw the main account");
const reserveWithdraw=Economy.transferReserve(400,650,300,"withdraw");
assert.deepEqual(reserveWithdraw,{ok:true,reason:null,balance:700,reserve:350,transferred:300});
assert.equal(Economy.transferReserve(100,0,50,"withdraw").reason,"reserve");
assert.equal(Economy.transferReserve(100,0,0,"deposit").reason,"amount");
assert.equal(Economy.transferReserve(100,50,10,"invalid").reason,"direction");

const reserveCoveredLoss=Economy.settleCashFlow(40,60,-75);
assert.deepEqual(reserveCoveredLoss,{balance:0,reserve:25,cashUsed:40,reserveUsed:35,unfunded:0},"Operating losses must consume free cash first and then liquidity reserve");
const uncoveredLoss=Economy.settleCashFlow(0,10,-15);
assert.deepEqual(uncoveredLoss,{balance:0,reserve:0,cashUsed:0,reserveUsed:10,unfunded:5},"Unfunded losses must be reported without creating negative balances");
const positiveCashFlow=Economy.settleCashFlow(0,10,5);
assert.deepEqual(positiveCashFlow,{balance:5,reserve:10,cashUsed:0,reserveUsed:0,unfunded:0},"Positive operating profit must remain available as free cash");
assert.equal(Economy.estimateRunway(100,50,-5),30,"Runway must include both cash and reserve");
assert.equal(Economy.estimateRunway(100,50,5),null,"Runway is not a burn metric while the company is profitable");

assert.ok(html.includes("settleCashFlow(state.balance,state.treasuryReserve,delta)"),"Operating losses must draw from free cash and reserve without creating debt");
assert.ok(html.includes("if(offlineReward<0){const settled=window.OfficeEconomy.settleCashFlow(state.balance,state.treasuryReserve,offlineReward)"),"Offline operating losses must also consume the reserve without creating debt");
assert.ok(html.includes("if(offlineReward>0){const settled=window.OfficeEconomy.settleCashFlow(state.balance,state.treasuryReserve,offlineReward)"),"Offline settlements must use the common cash-flow settlement");
assert.ok(html.includes('id="businessPolicyOptions"') && html.includes('data-business-policy="'),"The Business Centre must render selectable company operating strategies");
assert.ok(html.includes('id="businessReserveAmount"') && html.includes('data-business-reserve="deposit"') && html.includes('data-business-reserve="withdraw"'),"The Business Centre must expose a separate transferable liquidity reserve");
assert.ok(html.includes("companyPolicy:window.OfficeEconomy.normalizePolicyId(state.companyPolicy)") && html.includes("treasuryReserve:Math.max(0,Number(state.treasuryReserve)||0)"),"Company policy and reserve must be included in the cloud save snapshot");
assert.ok(html.includes("state.companyPolicy=window.OfficeEconomy.normalizePolicyId(local.companyPolicy)") && html.includes("state.treasuryReserve=Math.max(0,Number(local.treasuryReserve)||0)"),"Company policy and reserve must be restored from local saves");
assert.ok(html.includes("policyId:state.companyPolicy") && html.includes("productivityMultiplier"),"The active company strategy must feed both operating costs and workstation productivity");

console.log("Office economy: employee productivity, business cash flow, operating costs and cross-floor IT operations passed");
