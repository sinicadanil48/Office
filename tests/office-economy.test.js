const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Economy = require("../office-economy.js");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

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

assert.ok(html.includes('src="./office-economy.js?v=20261216-workforce-v1"'), "The workforce model must load before the main game script");
assert.ok(html.includes("function incomeDeskUnavailable(o,at=Date.now())"), "Desk uptime must be centralized before income calculation");
assert.ok(html.includes('typeof sysadminIsBroken==="function"&&sysadminIsBroken(o)'), "Broken computers must be excluded from office income");
assert.ok(html.includes("function businessITCount(type){return companyAllObjects().filter(o=>o.type===type).length;}"), "IT operations must count equipment across every physical floor");
assert.ok(html.includes("window.OfficeEconomy.teamProductivity(stats)"), "The income calculation must use the shared workforce productivity model");
assert.ok(html.includes('id="businessWorkforceEfficiency"') && html.includes('id="businessWorkforceAdvice"'), "The Business dashboard must explain current team efficiency");

console.log("Office economy: employee needs, broken desks, team productivity and cross-floor IT operations passed");
