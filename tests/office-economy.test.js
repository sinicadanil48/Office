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
assert.equal(workforce.employeeCount,6,"The roster still counts office and specialist employees");
for(const field of ["payrollPerSecond","agencyPayrollPerSecond","branchPayrollPerSecond","utilitiesPerSecond","facilityPerSecond","maintenancePerSecond","expensesPerSecond"]){
 assert.equal(workforce[field],0,"Recurring worker and facility cost is disabled: "+field);
}
const finance=Economy.calculateFinancials({grossIncomePerSecond:100,...workforce});
assert.equal(finance.grossIncomePerSecond,100);
assert.equal(finance.netIncomePerSecond,100,"All generated income reaches the corporate balance");
assert.equal(finance.expensesPerSecond,0);
assert.equal(finance.profitMarginPercent,100);
const legacyEfficiency=Economy.calculateFinancials({grossIncomePerSecond:100,...workforce,operatingCostMultiplier:.7});
assert.equal(legacyEfficiency.expensesPerSecond,0,"Legacy operating-cost multipliers no longer charge recurring costs");
assert.equal(legacyEfficiency.netIncomePerSecond,100);

assert.equal(Economy.employeeCareerLevel(0),1);
assert.equal(Economy.employeeCareerLevel(3600),3);
assert.equal(Economy.employeeCareerProgress({xp:43200}).maxed,true);
assert.equal(Economy.employeeCareerLevel(43200),6);
assert.equal(Economy.employeeCareerProgress({xp:25200}).maxed,false);
assert.equal(Economy.employeeCareerProgress({xp:25200}).nextXp,43200);
assert.ok(Economy.employeeCareerProgress({xp:34000}).progress>0&&Economy.employeeCareerProgress({xp:34000}).progress<1);
assert.ok(html.includes('oldLevel>=window.OfficeEconomy.EMPLOYEE_CAREER_XP.length')&&html.includes('person.careerLevel+"/6'),"Online XP and displayed career limit must use the six-level curve");
const baseDesk=Economy.calculateWorkforceEconomics({objects:[{type:"desk",cost:1000}]});
const experiencedDesk=Economy.calculateWorkforceEconomics({objects:[{type:"desk",cost:1000,employeeCareer:{xp:43200}}]});
assert.equal(baseDesk.deskPayrollPerSecond,0);
assert.equal(experiencedDesk.deskPayrollPerSecond,0,"Career progression no longer changes recurring upkeep");
assert.equal(experiencedDesk.employeeCount,baseDesk.employeeCount);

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
assert.ok(html.includes("calculateWorkforceEconomics?.({")&&html.includes("operatingCostMultiplier:modifiers.operatingCostMultiplier"),"Live company finances still include staff counts, layout bonuses and permanent upgrade modifiers");
assert.ok(!html.includes('id="businessFinanceReadout"'), "Tasks and contracts do not show the income-flow card");
assert.ok(!html.includes("business-policy-block")&&!html.includes("business-reserve-block")&&!html.includes("data-business-policy")&&!html.includes("data-business-reserve"),"Policy and reserve UI removed");
assert.ok(html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(state.treasuryReserve)||0)")&&html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(decoded.treasuryReserve)||0)")&&html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,Number(local.treasuryReserve)||0)"),"Legacy reserve funds migrate to main cash");
assert.ok(html.includes("const flow=Number(cachedGameIncome)||0")&&html.includes("state.balance=Math.max(0,Number(state.balance)||0)+Math.max(0,delta)")&&html.includes("state.workforceArrears=0;"),"Real-time cashflow credits income directly and clears legacy arrears");
assert.ok(html.includes("state.totalEarned=(Number(state.totalEarned)||0)+Math.max(0,cachedGameGrossIncome-cachedGameCityIncome)*incomeDt")&&html.includes("state.totalEarned=(Number(state.totalEarned)||0)+settled.reward"),"Lifetime company turnover counts office sales and separately settled rent exactly once");
assert.ok(html.includes("workforceArrears:0,")&&html.includes("state.workforceArrears=0;"),"Legacy unpaid expenses are reset during save migration and runtime updates");
assert.ok(html.includes("function companyWorkforceArrearsTick(now=Date.now())")&&html.includes("return{updated:hadLegacyArrears,penalty:0};"),"Legacy arrears cannot create new penalties");
assert.ok(html.includes("offlineReward=Math.max(0,offlineGrossReward);offlineOperatingExpense=0;")&&html.includes('if(offlineReward>0)state.balance=Math.max(0,Number(state.balance)||0)+offlineReward'),"Offline rewards credit gross revenue without charging operating expenses");
assert.ok(html.includes('const severance=0;')&&!html.includes("const severance=Math.ceil(currentWage*30)"),"Firing staff has no severance or wage-based deduction");
assert.ok(!Object.keys(Economy).some(key=>/Reserve|Policy|settleCashFlow|StaffPayroll/.test(key)),"Reserve and policy APIs removed");

assert.ok(html.includes('if(!towerBattleCanFightFromFloor()){toast("Битвы откроются после покупки первого этажа офиса.");return;}'));
assert.ok(html.includes('battleNav.setAttribute("aria-disabled",String(!battleAllowed))'));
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
console.log("OfficeEconomy: direct income, zero recurring payroll/upkeep, career progression, productivity, synergies, comfort, demand and capital operations passed");

// A breakdown is accounted for once, in the workstation that actually failed.
assert.doesNotMatch(html, /\bincomeFor\s*=/, "A later income override must not charge the whole floor");
{
 const vm=require("node:vm");
 const broken=new Set(), blockedDesks={};
 const desks=[{id:"a",type:"desk",x:0,y:0},{id:"b",type:"desk",x:2,y:2},{id:"c",type:"desk",x:4,y:2}];
 const studio=[{id:"d",type:"desk",x:2,y:2}];
 const context=vm.createContext({
  window:{
   OfficeEconomy:Economy,
   OfficeEconomyConfig:require("../economy-config.js"),
   OfficeSystems:require("../office-systems.js"),
   OfficeEndgameStore:require("../endgame-store.js"),
   OfficeTowerCustomization:{bonuses:()=>({incomePerSecond:0})}
  },
  OfficeBuildingFloors:require("../building-floors.js"),
  TYPES:{desk:{base:5}}, FLOORS:[{incomeMult:1}], floorTier:0,
  state:{layout:desks}, activeFloorId:0, buildingFloors:[{id:0},{id:1}], floorLayouts:{0:desks,1:studio},
  cyberSecurityState:{activeDebuffs:{blockedDesks}},
  officeGrowthBenefits:()=>({incomeMultiplier:1,demandUnits:0}),
  sysadminIsBroken:desk=>broken.has(desk.id)
 });
 vm.runInContext(html.slice(html.indexOf("function cyberDeskBlocked("),html.indexOf("function activeFloorSynergySummary(")),context);
 vm.runInContext(html.slice(html.indexOf("function endgameModifiers("),html.indexOf("function academyOpenBuild(")),context);
 const income=()=>context.companyFinancialsFor(100).netIncomePerSecond;
 assert.equal(income(),20);
 broken.add("a");
 assert.equal(income(),16.25,"Two healthy workers and the other floor keep their full income");
 assert.equal(context.incomeFor(desks,0,100,.5),11.25,"Low demand cannot cut the base or the manual-work rate");
 const rates=new Map();
 context.incomeFor(desks,0,100,.5,rates);
 assert.equal(rates.get(desks[0]),1.25);
 assert.equal(rates.get(desks[1]),5);
 blockedDesks.a=200;
 assert.equal(income(),15,"A cyber lock suspends the affected workstation only");
 delete blockedDesks.a;
 broken.delete("a");
 assert.equal(income(),20,"Repair restores full income");
 desks.splice(1);
 studio.length=0;
 broken.add("a");
 assert.equal(income(),1.25,"A one-person office still earns from manual work");

 // Use actual catalog rates on a fresh garage with no demand boosters.
 const cfg=context.window.OfficeEconomyConfig;
 context.buildingFloors=[{id:0}];
 context.state.developmentProgress=["root","stage1"];
 context.TYPES=Object.fromEntries(Object.entries(cfg.OBJECT_ECONOMICS).map(([type,c])=>[type,{base:c.baseIncome}]));
 const exhausted={energy:0,hunger:0,thirst:0,mood:0,stress:100};
 broken.clear();
 desks.length=0;
 for(let i=0;i<4;i++){
  desks.push({type:"desk",id:"pc"+i,x:i,y:0,level:1,employeeSim:exhausted});
  assert.equal(income(),5*(i+1));
 }
 assert.ok(context.businessDemandProfile(100).utilization<.5);
 assert.deepEqual([...context.floorObjectRates(desks,100).values()],[5,5,5,5]);
 desks[0].baseBonus=cfg.getUpgradeIncomeDelta("desk");
 assert.equal(income(),21);
 broken.add("pc0");
 assert.equal(income(),16.5);
 blockedDesks.pc1=200;
 assert.equal(income(),11.5);
 broken.clear();
 delete blockedDesks.pc1;
 const catalog=Object.entries(cfg.OBJECT_ECONOMICS);
 for(const [type,def] of catalog){
  if(def.baseIncome){
   const card=html.split('data-type="'+type+'" data-category="')[1]?.split('</button>')[0];
   assert.ok(card?.includes('+$'+def.baseIncome+'/сек'),type+" shop rate");
  }
  desks.splice(0,desks.length,{type,id:type,level:1,x:1,y:1,employeeSim:exhausted});
  const team=context.window.OfficeSystems.floorTeam(desks).total/100;
  const expected=def.baseIncome*(1+team);
  assert.equal(income(),expected,type+" passive rate");
  assert.equal(context.floorObjectRates(desks,100).get(desks[0])||0,expected,type+" card rate");
 }
 // Only the extra production from an adjacent server varies with demand.
 desks.splice(0,desks.length,{type:"desk",x:1,y:1},{type:"server",x:2,y:1});
 assert.equal(context.incomeFor(desks,0,100,0),14);
 assert.equal(context.incomeFor(desks,0,100,.5),14.375);
 assert.equal(context.incomeFor(desks,0,100,1),14.75);
 desks[0].employeeCareer={xp:43200};
 assert.ok(income()>14.75);
 context.cyberSecurityState.activeDebuffs.ddosUntil=200;
 assert.ok(Math.abs(income()-context.companyIncomeFor(201)*.7)<1e-8);
 assert.ok(Math.abs([...context.floorObjectRates(desks,100).values()].reduce((a,b)=>a+b,0)-income())<1e-8);
 console.log("Garage 4 × 5 = 20, checked "+catalog.filter(([,def])=>def.baseIncome>0).length+" income sources and all zero-rate objects");
}
