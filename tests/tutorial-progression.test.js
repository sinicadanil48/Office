const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

const required = [
  "Забирай ежедневные награды",
  "Следуй кампании от старта до эндгейма",
  "Зарабатывай на контрактах",
  "Открывай развитие и специализации",
  "Работай с фондовым рынком",
  "Освой арену и рейтинговую лигу",
  "Расширяй башню через лифт",
  "Проведи IPO и перероди корпорацию",
  "Вступи в клан и развивай общую казну",
  "Борись за районы и удерживай их",
];
for (const title of required) assert.ok(html.includes(title), "missing tutorial stage: " + title);
assert.ok(html.includes('count.textContent="ШАГ "+(index+1)+" / "+stageCount'), "tutorial counter must reflect all 20 stages");
assert.ok(html.includes('id="officeTutorialProgress"') && html.includes('progressFill.style.width=progressPercent+"%"') && html.includes('aria-valuetext'), "tutorial must expose accessible visual progress across all stages");
assert.ok(html.includes('if(index===6)document.getElementById("upgradeCard")?.classList.remove("show")') && html.includes('target:".bottom-nav"'), "step seven must close the employee card and highlight the bottom navigation");
assert.ok(html.includes('next.textContent=item.button||((item.waitForPlacement||item.waitForEmployee)?"":"Дальше")'), "every actionable tutorial step must have a visible next-step label");
assert.ok(html.includes('#officeTutorial .tutorial-progress i{display:block!important'), "tutorial progress must use a visible compact progress bar");
assert.ok(html.includes("if(step>=5&&step<stageCount-1){render(step+1);return;}"), "advanced tutorial stages must remain reachable");
assert.ok(html.includes('openMore:"business"') && html.includes('openMore:"exchange"') && html.includes(".nav-more-link[data-page=\"'+item.openMore+'\"]"), "tutorial steps must route through their exact More submenu entries");
const tutorialStages = html.slice(html.indexOf("const stages=["), html.indexOf("stageCount=stages.length"));
assert.equal((tutorialStages.match(/route:\{/g)||[]).length, 20, "all 20 tutorial stages must declare an explicit section and destination");
assert.ok(html.includes('id="officeTutorialRoute"') && html.includes("function navigateTutorialStep(item)") && html.includes("route.endgameTab") && html.includes("route.category"), "tutorial stages must show their route and open the correct page, category, or Endgame tab");
assert.ok(tutorialStages.includes('route:{"page":"floor","closeShop":true'), "Tutorial step four must close the Build catalog and leave the placement preview active");
assert.ok(tutorialStages.includes('route:{"highlightOnly":true,"section":"БОЙ"') && tutorialStages.includes('target:".battle-nav-btn"') && !tutorialStages.includes('route:{"page":"battle"'), "Tutorial step sixteen must only highlight Battle and must not navigate into AI training");
assert.ok(tutorialStages.includes('route:{"page":"clan","endgameTab":"clan"') && tutorialStages.includes('route:{"page":"clan","endgameTab":"districts"'), "Clan and district tutorial steps must open their new Clan destinations");
assert.ok(tutorialStages.includes('route:{"page":"clan","endgameTab":"ipo"') && tutorialStages.includes('section":"ЕЩЁ → КЛАН","subsection":"IPO · ПЕРЕРОЖДЕНИЕ"'), "IPO tutorial step must open the IPO tab under the dedicated Clan destination");
assert.ok(html.includes('if(route.closeShop)$("shop")?.classList.remove("open");') && html.includes('if(route.closeShop)$("shop")?.classList.remove("open");') && html.includes('target:"#previewAccept"'), "Tutorial step four must close only the Build catalog and leave the placement confirmation available");
assert.ok(html.includes("Награда за минуту:"), "business offers must expose reward relative to completion time");
assert.ok(html.includes('button:"Дальше"') && html.includes('button:"Завершить обучение"'), "course completion must remain reserved for the final stage");
assert.ok(html.includes("window.__officeTutorialReplay=function(){render(0);}"), "the completed tutorial must be replayable");
assert.ok(html.includes("garageFixedAccessExclusionZones(size)"), "waste and cabinet access zones must both be registered");
assert.ok(html.includes("fitGarageObjectInsideRoom(root)"), "stored garage models must fit within the floor");
assert.ok(html.includes("garagePreviewCorrection=fitGarageObjectInsideRoom(p.ghost)"), "the placement preview must use the same garage bounds");
console.log("Tutorial progression and garage boundary safeguards passed");
