const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const Economy=require("../office-economy.js");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const workforce=Economy.calculateWorkforceEconomics({
 objects:[
  {type:"desk",cost:1000,level:1},
  {type:"ceo",cost:5000,level:1},
  {type:"reception",cost:1500,level:2}
 ],
 agencyStaff:[{id:"a",role:"producer"}],
 branchStaff:[{id:"b",role:"portfolio_manager"}],
 builtFloors:2
});
assert.equal(workforce.employeeCount,6,"The roster includes one desk employee, one director, two reception staff and two specialists");
assert.ok(workforce.payrollPerSecond>0&&workforce.agencyPayrollPerSecond>0&&workforce.branchPayrollPerSecond>0);
assert.ok(workforce.utilitiesPerSecond>0&&workforce.facilityPerSecond>0&&workforce.maintenancePerSecond>0);
const finance=Economy.calculateFinancials({grossIncomePerSecond:100,...workforce});
assert.equal(finance.grossIncomePerSecond,100);
assert.ok(finance.netIncomePerSecond<100,"Payroll, facilities, utilities and equipment maintenance must reduce net profit");
assert.equal(finance.expensesPerSecond,workforce.expensesPerSecond);
assert.ok(Math.abs(finance.profitMarginPercent-finance.netIncomePerSecond)<.01,"Profit margin must match net profit when gross revenue is $100/sec");
const efficiencyFinance=Economy.calculateFinancials({grossIncomePerSecond:100,...workforce,operatingCostMultiplier:.7});
assert.ok(efficiencyFinance.expensesPerSecond<finance.expensesPerSecond,"IPO operating efficiency must reduce recurring expenses");
assert.equal(Economy.employeeCareerLevel(0),1);
assert.equal(Economy.employeeCareerLevel(3600),3);
assert.equal(Economy.employeeCareerProgress({xp:43200}).maxed,true);
const baseDeskPayroll=Economy.calculateWorkforceEconomics({objects:[{type:"desk",cost:1000}]});
const experienced=Economy.calculateWorkforceEconomics({objects:[{type:"desk",cost:1000,employeeCareer:{xp:43200}}]});
assert.ok(experienced.deskPayrollPerSecond>baseDeskPayroll.deskPayrollPerSecond,"Experienced workers command a higher wage");
assert.ok(Economy.EMPLOYEE_SALARIES.ceo>Economy.EMPLOYEE_SALARIES.desk);
assert.ok(Economy.EMPLOYEE_SALARIES.desk>=3.5,"A workstation must carry a meaningful recurring wage so hiring is an economic decision");
assert.ok(Economy.EMPLOYEE_SALARIES.itsec>Economy.EMPLOYEE_SALARIES.itservice,"Higher-specialization IT roles should cost more to retain");
assert.ok(workforce.facilityPerSecond>0&&workforce.maintenancePerSecond>0,"Built floors and owned assets must incur upkeep");
assert.ok(Economy.SPECIALIST_SALARIES.agency.producer>0&&Economy.SPECIALIST_SALARIES.branch.portfolio_manager>0);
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
assert.ok(html.includes("companyRecordReceipt(o.payout,false);state.totalEarned=(Number(state.totalEarned)||0)+Math.max(0,Number(o.payout)-Number(o.stake))"),"Trading and investment principal is restored to cash without counting as earned revenue");
assert.ok(html.includes("calculateWorkforceEconomics?.({")&&html.includes("operatingCostMultiplier:modifiers.operatingCostMultiplier"),"Live company finances must include every floor, specialist payroll, operating costs and permanent efficiency perks");
assert.ok(html.includes("id=\"businessFinanceReadout\"")&&html.includes("ЧИСТАЯ ПРИБЫЛЬ / СЕК")&&html.includes("Непокрытые расходы"),"The Business page must explain gross revenue, net profit and unpaid operating costs");
assert.ok(!html.includes("business-policy-block")&&!html.includes("business-reserve-block")&&!html.includes("data-business-policy")&&!html.includes("data-business-reserve"),"Policy and reserve UI removed");
assert.ok(html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(state.treasuryReserve)||0)")&&html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(decoded.treasuryReserve)||0)")&&html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(local.treasuryReserve)||0)"),"Legacy reserve funds migrate to main cash");
assert.ok(html.includes("const flow=Number(cachedGameIncome)||0")&&html.includes("state.workforceArrears")&&html.includes("const due=-delta"),"Net cashflow pays operating costs and tracks unpaid bills rather than crediting gross revenue as profit");
assert.ok(html.includes("state.totalEarned=(Number(state.totalEarned)||0)+Math.max(0,cachedGameGrossIncome)*dt"),"Lifetime company turnover tracks gross revenue independently from net profit");
assert.ok(html.includes("workforceArrears:Math.max(0,Number(state.workforceArrears)||0)")&&html.includes("Number(decoded.workforceArrears)||0"),"Unpaid operating expenses must survive local and cloud save restoration");
assert.ok(html.includes("const value=Math.max(0,Number(amount)||0),arrears=Math.max(0,Number(state.workforceArrears)||0),paid=Math.min(value,arrears)")&&html.includes("state.workforceArrears=arrears-paid"),"Contract, VIP and business receipts must reduce unpaid operating expenses before becoming free cash");
assert.ok(!Object.keys(Economy).some(key=>/Reserve|Policy|settleCashFlow|StaffPayroll/.test(key)),"Reserve and policy APIs removed");
assert.ok(html.includes("offlineNetResult+=seconds*finance.netIncomePerSecond")&&html.includes("offlineReward=Math.max(0,offlineNetResult);offlineOperatingExpense=Math.max(0,-offlineNetResult)"),"Offline operations net all profit and operating expense segments before charging cash and arrears");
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
const skilledManager=Economy.calculateObjectSynergies([{type:"manager",employeeCareer:{xp:43200}}],{type:"desk",x:1,y:1});
const starterManager=Economy.calculateObjectSynergies([{type:"manager",employeeCareer:{xp:0}}],{type:"desk",x:1,y:1});
assert.ok(skilledManager.managerBonus>starterManager.managerBonus,"Manager career improves the real IT team aura");
const starterReception=Economy.calculateObjectSynergies([{type:"reception",level:1,employeeCareer:{xp:0}}],null);
const skilledReception=Economy.calculateObjectSynergies([{type:"reception",level:1,employeeCareer:{xp:43200}}],null);
assert.ok(skilledReception.receptionLevel>starterReception.receptionLevel,"Reception career increases client demand capacity");
assert.equal(Economy.calculatePaybackSeconds(1000,20),50);
console.log("OfficeEconomy: payroll, operating expenses, career progression, net cashflow, synergies, comfort, demand and capital operations passed");