const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const html = read("index.html");
const js = read("office-tycoon-overhaul.js");
const css = read("office-tycoon-overhaul.css");
const battle = read("tower-battle-three.js");
const ci = read(".github/workflows/ci.yml");
const pkg = JSON.parse(read("package.json"));

assert.match(html, /office-tycoon-overhaul\.css(?:\?v=[^\'"]+)?/, "The compact Tycoon interface stylesheet must be loaded");
assert.match(html, /office-tycoon-overhaul\.js(?:\?v=[^\'"]+)?/, "The Tycoon interface controller must be loaded");
assert.ok(js.includes('root.OfficeBusinessActions.go("tasks")') && js.includes("officeOpenOffers"), "Offers share the tasks page");
assert.ok(js.includes('data-quick-offers') && js.includes("data-offer-count"), "The left quick-action panel must expose offers and a live counter");
assert.ok(js.includes("businessAccept") && js.includes("businessForceRefresh") && js.includes("businessAgencyAssign"), "Offer acceptance, refresh and specialist assignment actions must remain connected");
assert.ok(js.includes("businessBranchStaffHire") && js.includes("businessBranchStaffToggle") && js.includes("businessBranchStartMedia") && js.includes("businessBranchStartTrade") && js.includes("businessBranchStartInvest"), "Specialist hiring, assignment, media, trade and investment operations must remain connected");
assert.ok(html.includes("window.OfficeBusinessActions={")&&html.includes("officeTrainCompanyStaff,officeDismissSpecialist,go,developmentSelectNode"), "The modal and employee panel must expose the game-scope business actions and development navigation");
assert.ok(html.includes("body:not(.office-main-floor-active) #officeQuickActions")&&html.includes("body:not(.office-main-floor-active) #officeRepairCoach"), "Left quick navigation and repair guidance must be hidden whenever another tab is active");
assert.ok(html.includes("top:calc(196px + env(safe-area-inset-top))"), "Repair guidance must sit below the compact top HUD");
assert.ok(html.includes("min-height:130px!important")&&html.includes("grid-template-columns:42px minmax(0,1fr)!important"), "Construction item cards must use flexible text rows and never overflow their cells");
assert.ok(!html.includes('id="businessFinanceReadout"'), "The Tasks and Contracts page no longer shows the income-flow card");
assert.ok(html.includes("function officeDismissSpecialist(kind,id)")&&html.includes("data-staff-dismiss-kind")&&html.includes("const severance=0;"), "Agency and branch specialists can be dismissed without recurring wage compensation");
assert.ok(html.includes("trainingCost")&&html.includes("dismissalCost")&&html.includes("Обучить · '+money(person.trainingCost)")&&html.includes("Уволить · '+money(person.dismissalCost)"), "The employee panel must show exact training and dismissal costs before a transaction");
assert.ok(html.includes("careerXp:career.xp")&&html.includes("careerNextXp:career.nextXp")&&html.includes("employee-quick-career-track")&&css.includes(".employee-quick-career-track"), "Every employee row must show career XP, the next level target and a visual progress track");
assert.ok(html.includes("На клиентском контракте")&&html.includes("На профильной операции")&&html.includes("Свободен · ждёт проект"), "Specialist roster must show real assignment state rather than a generic in-office label");
assert.ok(html.includes("contract.finishAt)>now")&&html.includes("operation.finishAt)>now"), "A specialist cannot be dismissed while their client contract or branch operation is still running");
assert.ok(html.includes('panel.dataset.kind=kind')&&html.includes('quickPanel.dataset.kind==="employee"'), "Background employee level-ups must refresh only the active employee panel");
assert.ok(html.includes('filter(contract=>contract&&Number(contract.finishAt||0)>now)')&&html.includes('filter(operation=>operation&&Number(operation.finishAt||0)>now)'), "Assigned specialists earn career XP only while their project is actively running");
assert.ok(html.includes("expensesPerSecond:0")&&html.includes("payrollPerSecond:0"), "Removing the statement does not reintroduce recurring expenses");
assert.ok(js.includes("root.OfficeSpecializationsDock = Object.freeze") && html.includes('specialties.mount(list)'), "The actual lexical Team renderer must explicitly mount the operations node in its scroll region");
assert.ok(js.includes("parking.appendChild(branchOps)") && html.includes("specialties?.park();") && html.includes("window.OfficeSpecializationsDock?.park();panel.classList.remove"), "The operations node must remain connected and parked on tab replacement/close");
assert.ok(html.includes('officeOpenQuickPanel("employee","specializations")') && html.includes('data-team-category="specializations"'), "Academy and the visible Team tab must reach the same specialization view");
assert.ok(js.includes('oldModePanel.hidden = true') && html.includes('id="tbPvPModeToggle"'), "The office duplicate must be hidden while the native league control remains in the battle lobby");
assert.ok(css.includes("#hudSynergyLine span") && css.includes("#officeQuickActions button:hover"), "Compact HUD indicators and quick-action interaction states must be styled");
assert.ok([1,2,3].every(rank=>css.includes('#leaderboard .player[data-podium="'+rank+'"]{border-color:')), "The top three leaderboard cards keep distinct outlines");
assert.ok(css.includes("#page-business .business-income-top{display:none!important}"), "Legacy gross-income styles stay hidden");
assert.ok(!html.includes('class="panel business-income-card"'), "Duplicate business efficiency, net income and cash cards must be removed");
assert.ok(html.includes('id="page-clan"') && html.includes('data-page="clan"'), "Clan management must live on its own page under the More navigation");
assert.ok(html.includes('id="page-ipo"') && html.includes('data-quick-ipo'), "Rebirth must have its own left-side quick-navigation icon and page");
assert.ok(html.includes('data-agency-hire="') && html.includes('НАЙМ · АГЕНТСТВО'), "Agency hiring must be located in the corporation workers panel");
const teamCss=require("node:fs").readFileSync(__dirname+"/../office-team.css","utf8");
assert.match(teamCss,/\.employee-quick-list\s*\{[^}]*min-height: 0;[^}]*overflow-y: auto !important;[^}]*touch-action: pan-y;/);
assert.match(teamCss,/100dvh/);
assert.match(teamCss,/--tg-content-safe-area-inset-bottom/);
assert.ok(css.includes("#page-tasks #businessOffers>.panel{border-color:rgba(101,121,143,.25)!important;background:linear-gradient(150deg,#151f2b 0%,#0b121b 100%)!important"), "Contract cards must use a dark graphite palette");
assert.ok(html.includes("!needsStage3&&(need>0||missing>0)") && html.includes("К этапу III"));
assert.ok(!html.includes('target:\'.business-nav [data-business-jump="businessOffers"]\''), "The tutorial must point to the new offers launcher");
assert.ok(battle.includes("floorHeight=2.32,floorStep=2.55") && battle.includes("const width=4.5,depth=4.5"), "Battle architecture must use the requested physical dimensions");
assert.ok(battle.includes("decorateRoof(THREE,roofProfile,architectureSkin,4.5,0)"), "Battle architecture must include the same roof decorator as the Tower tab");
assert.ok(pkg.scripts.lint.includes("office-tycoon-overhaul.js"), "The package lint command must parse the new interface module");
assert.ok(ci.includes("node --check office-tycoon-overhaul.js") && ci.includes("node tests/office-tycoon-overhaul.test.js"), "CI must parse and regression-test the new interface module");
console.log("Office Tycoon overhaul: navigation, business windows, employee specializations, progression, medals and shared tower architecture passed");

// Exercise the real one-second branch updater without a browser or wall-clock wait.
{
 const vm=require("node:vm"),prefix="function businessBranchTick(){";
 const tickSource=html.slice(html.indexOf(prefix),html.indexOf("window.OfficeBusinessActions={",html.indexOf(prefix)));
 let now=1000,renders=0,open=true;
 const state={businessBonus:{branchOps:{
  media:{finishAt:3500},trade:{finishAt:5500},invest:{finishAt:7500}
 }}};
 const clocks=Object.fromEntries(["media","trade","invest"].map(k=>[k,{textContent:"initial"}]));
 const claims=Object.fromEntries(Object.keys(clocks).map(k=>[k,{disabled:true}]));
 const panel={closest:()=>open,querySelector(selector){
  const k=Object.keys(clocks).find(k=>selector.includes(k));
  return selector.startsWith("[data-branch-seconds")?clocks[k]:claims[k];
 }};
 const tick=vm.runInNewContext(tickSource+";businessBranchTick",{state,Date:{now:()=>now},$:()=>panel,officeSourceText:el=>el?.textContent,businessBranchRender(){
  renders++;
  for(const k of Object.keys(clocks))claims[k].disabled=state.businessBonus.branchOps[k].finishAt>now;
 }});
 tick();assert.equal(clocks.media.textContent,"3 сек.");assert.equal(clocks.trade.textContent,"5 сек.");
 open=false;now=2800;tick();assert.equal(clocks.media.textContent,"3 сек.");
 open=true;tick();assert.equal(clocks.media.textContent,"1 сек.");
 now=3500;tick();assert.equal(renders,1);assert.equal(claims.media.disabled,false);
 tick();assert.equal(renders,1);assert.equal(clocks.media.textContent,"0 сек.");
 now=5500;tick();assert.equal(renders,2);assert.equal(claims.trade.disabled,false);
 now=7500;tick();assert.equal(renders,3);assert.equal(claims.invest.disabled,false);
 assert.ok(!js.includes('call("officeTrainCompanyStaff"'),"Only the quick-panel delegate may dispatch a training click");
}
