"use strict";
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const en=JSON.parse(fs.readFileSync('office-en.js','utf8').split('window.OfficeEn=')[1].trim().slice(0,-1));
const tr=require('../office-i18n')({},en).english;
test('reviewed property copy translates real price and salary fragments without changing numeric values',()=>{
 const {reviewedSafe}=require('../scripts/office-en.cjs');const review=require('../locales/en.property-core-reviewed.json');
 for(const [k,v] of Object.entries(review)){assert.ok(reviewedSafe(k,v),k);assert.equal(en[k],v,k)}
 assert.equal(tr('Убрать автомат?'),'Remove this slot machine?');assert.equal(tr('Качество · охват ≥65%'),'Quality · service coverage ≥65%');assert.equal(tr('Коснитесь места'),'Tap an empty spot');assert.equal(tr('Коснись клетки для переноса'),'Tap a grid cell to move the item');
 for(const p of ['atlas','atlas-pilot']){const source=fs.readFileSync(`${p}/casino.mjs`,'utf8');assert.ok(source.includes('"Up to "+dollars(MAX_SHIFT_NET)+" net revenue per shift; base expenses "+dollars(BASE_SHIFT_COST)'));}
});
test('cafe and hotel guide localizes dynamic details before concatenation, retaining exact gameplay progress',async()=>{
 const E=await import('../hospitality-pilot/engine.mjs'),G=await import('../hospitality-pilot/guide.mjs');
 for(const h of [false,true]){const b=E.create(h);const before=structuredClone(b),ru=G.guideState(b),ua=G.guideState(b,true),english=G.guideState(b,false,undefined,tr);
  assert.deepEqual(english.steps.map(x=>[x.id,x.value,x.target,x.done,x.action]),ru.steps.map(x=>[x.id,x.value,x.target,x.done,x.action]));
  assert.deepEqual(english.final,ru.final);assert.deepEqual(ua.final,ru.final);const markup=G.guideMarkup(b,false,undefined,tr);assert.doesNotMatch(markup,/\p{Script=Cyrillic}/u);assert.match(markup,/NEXT STEP/);assert.match(markup,/Stock: [\d/ ]+ · Auto-order/);assert.deepEqual(b,before);}
});
test('both Atlas live text writers accept already painted English and Ukrainian labels without rewriting Russian every frame',async()=>{
 globalThis.OfficeEn=en;
 for(const p of ['atlas','atlas-pilot']){const {ukrainian,english}=await import(`../${p}/atlas-locale.mjs`);const source=fs.readFileSync(`${p}/casino.mjs`,'utf8');const fn=source.slice(source.indexOf('const paintedTextCache='),source.indexOf('function usageLabel'));const document={documentElement:{lang:'en'}};const set=vm.runInNewContext(fn+'\nsetStationText',{document,ukrainian,english});let content='Staff in the hall · 3',writes=0;const el={get textContent(){return content},set textContent(v){writes++;content=v;}};for(let i=0;i<60;i++)set(el,'Персонал в зале · 3');assert.equal(writes,0);set(el,'Персонал в зале · 4');assert.equal(writes,1);content=english(content);set(el,'Персонал в зале · 4');assert.equal(writes,1);document.documentElement.lang='uk';content=ukrainian('Персонал в зале · 4');set(el,'Персонал в зале · 4');assert.equal(writes,1);document.documentElement.lang='ru';set(el,'Персонал в зале · 4');assert.equal(writes,2);}
 delete globalThis.OfficeEn;
});
