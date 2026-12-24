const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const s=fs.readFileSync('index.html','utf8');
test('next development button opens exactly the displayed stage without spending',()=>{
 const nodes=[{id:'stage1'},{id:'stage2'},{id:'stage6'},{id:'invest'}];let state={stage2:'available',stage6:'available',invest:'available'};
 const source=s.slice(s.indexOf('function developmentNextTarget('),s.indexOf('function developmentRenderMap(){'));
 const f=vm.runInNewContext(source+';developmentNextTarget',{DEVELOPMENT_NODES:nodes,developmentNodeState:n=>state[n.id]||'unlocked'});
 assert.equal(f(['stage1'],3).id,'stage2');state={stage2:'locked',stage6:'locked',invest:'locked'};assert.equal(f(['stage1'],0).id,'stage2');state={};assert.equal(f(['stage1','stage2','stage6'],3),undefined);
 assert.match(s,/<button id="devMapNextStage" type="button" disabled><small id="devMapProgressTitle">/);
 assert.match(s,/nextButton\.dataset\.nextNode=nextNode\?\.id\|\|""/);
 const event=s.split('\n').find(x=>x.includes('devMapNextStage")?.addEventListener'));assert.match(event,/developmentSelectNode\(id\)/);assert.doesNotMatch(event,/developmentUnlock|balance|save\(/);
 assert.match(s,/if\(growthFilter!=="all"\)growthFilter=growthBranch\(id\)/);
 assert.match(fs.readFileSync('empire/ui.js','utf8'),/nextStage\.replaceWith\(get\('devMapProgressTitle'\)\)/);
});
