const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'index.html'),'utf8'),backup=fs.readFileSync(path.join(root,'telegram-cloud-backup.js'),'utf8');
const begin=source.indexOf('// Establish the actual renderer before opening or mutating any player save.'),end=source.indexOf('// Время последнего визита используется',begin);
assert.ok(begin>0&&end>begin);
const snippet=source.slice(begin,end);
function boot(failures){
 const calls=[],writes=[],body={classList:{add(x){writes.push(x)}},insertBefore(x){writes.push(x.id)}},title={},explanation={},out={},foot={},box={querySelector(x){return x==='h2'?title:explanation},lastElementChild:foot,append(x){writes.push(x.textContent)},setAttribute(){},classList:{add(x){writes.push(x)}}};
 let sequence=0;
 const document={body,createElement(tag){return {tag,id:++sequence,addEventListener(){},focus(){}}},getElementById(id){return id==='officeFatalDiagnostic'?box:out}};
 const window={},navigator={userAgent:'Mozilla Desktop'};
 const THREE={WebGLRenderer:function(options){calls.push(options);if(calls.length<=failures)throw new Error('test unavailable')}};
 const context={window,navigator,document,THREE,console:{warn(){}},location:{reload(){}},get continueBoot(){return false}};
 vm.runInNewContext('(function(){const $=id=>document.getElementById(id);'+snippet+'window.continued=true;})();',context);
 return {window,calls,writes,title,explanation,out,foot};
}
test('normal WebGL parameters stay unchanged and startup continues',()=>{
 const r=boot(0);assert.equal(r.calls.length,1);assert.equal(r.calls[0].antialias,true);assert.equal(r.calls[0].powerPreference,'high-performance');assert.equal(r.window.continued,true);assert.deepEqual(r.writes,['sceneBackdrop','threeRoom']);
});
test('failed primary context retries once with a fresh conservative canvas',()=>{
 const r=boot(1);assert.equal(r.calls.length,2);assert.notEqual(r.calls[0].canvas,r.calls[1].canvas);assert.equal(r.calls[1].antialias,false);assert.equal(r.calls[1].powerPreference,'default');assert.equal(r.window.continued,true);
});
test('no WebGL exits before loading a save and never starts Telegram backup',()=>{
 const r=boot(2);assert.equal(r.calls.length,2);assert.equal(r.window.__officeWebGLUnavailable,true);assert.equal(r.window.continued,undefined);assert.ok(r.explanation.textContent.includes('не изменено'));assert.ok(r.writes.includes('Повторить запуск'));assert.ok(r.writes.includes('show'));
 let accessed=0;const window={__officeWebGLUnavailable:true,get Telegram(){accessed++;throw Error('must not inspect Telegram')}};vm.runInNewContext(backup,{window});assert.equal(accessed,0);
 const saveLoad=source.indexOf('let previousVisit=Date.now();',end);assert.ok(saveLoad>begin);
 assert.ok(source.includes('img.onload=()=>{if(officeVisualReady)draw();}'));
 assert.ok(source.includes('if(officeVisualReady){renderAllFurniturePreviews();draw();}'));
});
