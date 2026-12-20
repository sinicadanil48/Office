const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const html = read("index.html");

test("growth is a standalone page reached via More and academy", () => {
    const tasks = html.match(/<section class="page modal-page business-desk" id="page-tasks"[\s\S]*?(?=<section class="page modal-page business-desk" id="page-growth")/)?.[0];
    const growth = html.match(/<section class="page modal-page business-desk" id="page-growth"[\s\S]*?(?=<section class="page modal-page" id="page-ipo")/)?.[0];
    assert.ok(tasks && growth);
    assert.ok(!tasks.includes('id="officeGrowthPrograms"') && growth.includes('id="officeGrowthPrograms"'));
    assert.match(html, /id="navMoreMenu"[\s\S]*?class="nav-more-link" type="button" data-page="growth"/);
    assert.match(html, /if\(subsection==="growth"\)\{go\("growth"\);return;\}/);
    assert.match(html, /if\(\$\("page-growth"\)\.classList\.contains\("active"\)\)officeGrowthRender\(\);/);
});

test("offer routes display the offers tab and preserved contract claims remain bound", () => {
    assert.match(html, /aria-controls="businessWorkView" aria-current="location"/);
    assert.match(html, /aria-controls="businessOfferView"/);
    assert.match(html, /\$\("businessWorkView"\)\.hidden=offers;\s*\$\("businessOfferView"\)\.hidden=!offers/);
    assert.match(read("office-tycoon-overhaul.js"), /businessSelectView\("businessOffers"\)/);
    assert.match(read("office-tutorial-tour.js"), /jump: "businessOffers"/);
    assert.match(html, /\["active",businessClaim\],\["extraActive",businessClaimExtra\],\["extraActive2",businessClaimExtra2\]/);
});
