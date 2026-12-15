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
  "Вступи в холдинг и развивай общую казну",
  "Борись за районы и удерживай их",
];
for (const title of required) assert.ok(html.includes(title), "missing tutorial stage: " + title);
assert.ok(html.includes('count.textContent="ШАГ "+(index+1)+" / "+stageCount'), "tutorial counter must reflect all 20 stages");
assert.ok(html.includes("if(step>=5&&step<stageCount-1){render(step+1);return;}"), "advanced tutorial stages must remain reachable");
assert.ok(html.includes('openMore:"business"') && html.includes('openMore:"exchange"') && html.includes('nav-more-link[data-page="business"]') && html.includes('nav-more-link[data-page="exchange"]'), "tutorial steps must open their exact More submenu entries");
assert.ok(html.includes('button:"Дальше"') && html.includes('button:"Завершить обучение"'), "course completion must remain reserved for the final stage");
assert.ok(html.includes("window.__officeTutorialReplay=function(){render(0);}"), "the completed tutorial must be replayable");
assert.ok(html.includes("garageFixedAccessExclusionZones(size)"), "waste and cabinet access zones must both be registered");
assert.ok(html.includes("fitGarageObjectInsideRoom(root)"), "stored garage models must fit within the floor");
assert.ok(html.includes("garagePreviewCorrection=fitGarageObjectInsideRoom(p.ghost)"), "the placement preview must use the same garage bounds");
console.log("Tutorial progression and garage boundary safeguards passed");
