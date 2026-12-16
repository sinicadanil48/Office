const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const Economy=require("../office-economy.js");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const finance=Economy.calculateFinancials({grossIncomePerSecond:100,assetValue:10000,employeeCount:12,agencyStaff:[{id:"a",role:"producer"}],branchStaff:[{id:"b",role:"portfolio_manager"}]});
assert.equal(finance.grossIncomePerSecond,100);
assert.equal(finance.netIncomePerSecond,100,"Tycoon income is retained in full; no recurring operating costs are deducted");
assert.equal(finance.expensesPerSecond,0);
assert.equal(finance.payrollPerSecond,0);
assert.equal(finance.utilitiesPerSecond,0);
assert.equal(finance.maintenancePerSecond,0);
assert.equal(finance.profitMarginPercent,100);
assert.equal(Economy.calculateFinancials({grossIncomePerSecond:0.1,assetValue:1000000}).netIncomePerSecond,.1,"Asset ownership must not create passive losses");
const rested={energy:100,mood:100,hunger:100,thirst:100,stress:0};
assert.equal(Economy.employeeProductivity(rested),1);
assert.ok(Economy.employeeProductivity({...rested,energy:20})<1);
assert.equal(Economy.employeeProductivity({...rested,isBroken:true}),0);
assert.equal(Economy.teamProductivity([]),1);
assert.ok(Economy.teamProductivity([rested,{...rested,isBroken:true}])<1);
const demand=Economy.calculateDemand({workstations:10,builtFloors:1});
const expanded=Economy.calculateDemand({workstations:10,builtFloors:1,completedContracts:10,audience:3200,branches:3,developmentNodes:10});
assert.ok(expanded.demandUnits>demand.demandUnits&&expanded.utilization>demand.utilization);
assert.equal(Economy.calculateDemand({workstations:0}).utilization,1);
assert.ok(Economy.calculateClientReputationDelta({quality:.25,workforceProductivity:1})>Economy.calculateClientReputationDelta({quality:.25,workforceProductivity:.5}));
const trade=Economy.capitalOperationProfile("trade"),staffedTrade=Economy.capitalOperationProfile("trade",{trader:1,riskAnalyst:1});
assert.ok(staffedTrade.successChance>trade.successChance);
assert.equal(Economy.resolveCapitalOperation("trade",1000,{},0,0).payout,1070);
assert.equal(Economy.resolveCapitalOperation("invest",1000,{},0,0).payout,1080);
assert.ok(html.includes("function companyFinancialsFor(at=Date.now())")&&html.includes("window.OfficeEconomy.calculateFinancials"));
assert.ok(!html.includes("business-policy-block")&&!html.includes("business-reserve-block")&&!html.includes("data-business-policy")&&!html.includes("data-business-reserve"),"Policy and reserve UI removed");
assert.ok(html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(decoded.treasuryReserve)||0)")&&html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(local.treasuryReserve)||0)"),"Legacy reserve funds migrate to main cash");
assert.ok(html.includes("const flow=Math.max(0,cachedGameGrossIncome)")&&html.includes("state.balance=Math.max(0,Number(state.balance)||0)+delta"),"Only positive office revenue is added to cash");
assert.ok(!Object.keys(Economy).some(key=>/Reserve|Policy|settleCashFlow|StaffPayroll/.test(key)),"Reserve and policy APIs removed");
assert.ok(html.includes("offlineReward+=seconds*finance.netIncomePerSecond"));
assert.ok(html.includes('if(!towerBattleCanFightFromFloor()){toast("Битвы откроются после покупки первого этажа офиса.");return;}'));
assert.ok(html.includes('battleNav.hidden=!battleAllowed'));
assert.ok(html.includes("garageInset=0"));
const comfort=Economy.calculateComfortScore([
 {type:"desk",x:1,y:1},{type:"coffee",x:2,y:1},{type:"plant_palm",x:1,y:1.5},{type:"manager",x:3,y:1},{type:"security",x:4,y:1}
]);
assert.ok(comfort.score>10&&comfort.setCount===3&&comfort.setBonus>=0.24,"Comfort sets reward balanced offices");
const syn=Economy.calculateObjectSynergies([
 {type:"desk",x:1,y:1},{type:"coffee",x:2,y:1},{type:"plant_monstera",x:1,y:1.5},{type:"manager",x:4,y:4}
],{type:"desk",x:1,y:1});
assert.ok(syn.receivedBonus>=0.40&&syn.links.length>=2,"Desk receives coffee, decor, and manager floor-wide synergies");
assert.ok(Economy.calculateReserveYieldPerSecond(100000,"lean")>Economy.calculateReserveYieldPerSecond(100000,"balanced"),"Lean reserve policy yields higher compound reserve returns");
assert.equal(Economy.calculatePaybackSeconds(1000,20),50);
console.log("OfficeEconomy: positive-only Tycoon income, synergies, comfort, staff productivity, demand and capital operations passed");