const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const city = require("../city-properties.js");
const deals = require("../economy-config.js").clicker;
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

function harness(state, boostActive=false) {
    const start=html.indexOf("function businessContractReward(");
    const quoteStart=html.indexOf("function dealQuote(");
    const perkStart=html.indexOf("function companyCityPerk(");
    assert.ok(start>=0&&quoteStart>=0&&perkStart>=0);
    const script=[
        html.slice(start,html.indexOf("function businessAccept(",start)),
        html.slice(perkStart,html.indexOf("function companyCityIncomeAt(",perkStart)),
        html.slice(quoteStart,html.indexOf("function dealMoney(",quoteStart)),
        "return { businessContractReward, dealQuote };",
    ].join("\n");
    return new Function("window","state","deals","cachedGameIncome","companyAllObjects","OfficeBuildingFloors","buildingFloors","companyPrestigeFor",script)(
        { OfficeCityProperties:city, OfficeAds:{ left:()=>boostActive } },state,deals,100,()=>[],{towerProgress:()=>({built:0})},[],()=>0
    );
}
const property = (id, purchasedAt=1) => ({cityProperties:{owned:[{id,purchasedAt}]}});
test("Actual manual deal quote and credits use cafe; turbo and critical still multiply once",()=>{
    const d={power:3,crit:2};
    const normal=harness({}).dealQuote(d);
    const cafe=harness(property("cafe")).dealQuote(d);
    assert.equal(cafe.cityRate,.12);
    assert.equal(cafe.normal,normal.normal*1.12);
    const withTurbo=harness(property("cafe"),true).dealQuote(d);
    assert.equal(withTurbo.normal,cafe.normal*2);
    const credit=deals.tap(d,withTurbo,1000,()=>0);
    assert.equal(credit.amount,Math.round(withTurbo.normal*withTurbo.multiplier*100)/100);
    assert.equal(harness({...property("cafe"),viewing:true}).dealQuote(d).normal,normal.normal);
});
test("Live contract quote adds casino only to offers accepted after purchase",()=>{
    const h=harness(property("casino",1000));
    const offer={reward:567};
    assert.deepEqual(h.businessContractReward(offer,1.04,.2,999),{total:708,cityBonus:0});
    assert.deepEqual(h.businessContractReward(offer,1.04,.2,1000),{total:765,cityBonus:57});
    assert.match(html,/reward:quote\.total,cityContractBonus:quote\.cityBonus/);
    assert.equal(Array.from(html.matchAll(/businessContractReward\(/g)).length,3);
});
test("Offline integration subtracts property rent and keeps existing cap and verified ad paths",()=>{
    assert.match(html,/boardActive\(\)\?28800000:Math\.min\(14400000,offCfg\.maxMs\)/);
    assert.match(html,/finance\.grossIncomePerSecond-companyCityIncomeAt\(mid\)/);
    assert.match(html,/offlineOfficeBonus\(state\.cityProperties,officeWithoutRent,a,b,offCfg\.rate\)/);
    assert.match(html,/offlineGrossReward\+=offlineHotelBonus;offlineReward=Math\.max\(0,offlineGrossReward\)/);
    assert.match(html,/await ads\.showRewardedAd\("offline"[\s\S]*?offlineReward\+=request\.reward;offlineGrossReward\+=request\.gross;claimOffline\(\)/);
});
