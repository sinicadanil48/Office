const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(require.resolve('../'+p),'utf8'),code=read('office-shader-art.js');
function setup({v9=true,parent,ua='iPhone',old='economy'}={}){
 let t=1,events=0;const storage=new Map([['office_shader_quality_v1',old]]),listeners={};
 const c={Event,performance:{now:()=>t},navigator:{userAgent:ua},document:{documentElement:{dataset:{officeGraphics:'ultra8',...(v9?{officeShaderVersion:'9'}:{})}}},parent,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},dispatchEvent:()=>events++,addEventListener:(k,fn)=>listeners[k]=fn};
 vm.runInNewContext(code.replace('return Object.freeze({v9,v9Stats','return Object.freeze({budget,v9,v9Stats'),c);return {a:c.OfficeShaderArt,advance(ms,n,state){for(let i=0;i<n;i++)c.OfficeShaderArt.budget(state,t+=ms)},events:()=>events,storage,listeners};
}
test('all production render entry points use V9; old cached document and laboratory remain compatible',()=>{
 for(const name of ['index.html','atlas/index.html','atlas-pilot/index.html','hospitality-pilot/index.html']){const html=read(name);A.match(html,/<html[^>]+data-office-graphics="ultra8"[^>]+data-office-shader-version="9"/);}
 const n=setup(),old=setup({v9:false});A.equal(n.a.v9,true);A.equal(n.a.stats().mode,'ultra');A.equal(n.a.isUltra(),true);A.equal(old.a.v9,false);A.equal(old.a.stats().mode,'ultra');A.equal(n.a.pixelRatio(2),1.56);n.a.setMode('ultra',false);A.equal(n.a.pixelRatio(2),1.56);
 n.a.setMode('balanced',false);A.equal(n.a.isUltra(),false);A.equal(n.storage.get('office_shader_quality_v1'),'economy');A.equal(setup({parent:{OfficeShaderArt:n.a}}).a.isUltra(),false);
 n.a.setMode('ultra',false);A.equal(setup({parent:{OfficeShaderArt:n.a}}).a.isUltra(),true);
 A.match(read('index.html'),/office-shader-art\.js\?v=ultra8-v9-softsun1/);A.match(read('index.html'),/office-update-history\.js\?v=ultra8-v9-softsun1-news2-empire-v50-1/);
 for(const dir of ['atlas','atlas-pilot']){const room=read(dir+'/room.mjs');A.match(room,/property-ultra\.mjs\?v=ultra8-v9-softsun1/);A.match(room,/office:v9-budget",budgetFit/);A.match(room,/if\(budgetFrame\)cancelAnimationFrame\(budgetFrame\)/);A.match(read(dir+'/atelier.mjs'),/office-shader-art\.js\?v=ultra8-v9-softsun1/);}
 A.match(read('hospitality-pilot/render.mjs'),/office-shader-art\.js\?v=ultra8-v9-softsun1/);
});
test('V9 forward animation stays at the 30fps target without input, including GPU pressure',()=>{
 const n=setup(),state={previousFrame:1},target=1000/30;n.a.setMode('ultra',false);
 A.equal(n.a.frameInterval(16),target);
 n.advance(80,14,state);A.equal(n.a.pixelRatio(3),1.42);A.equal(n.a.frameInterval(16),target);
 n.advance(80,14,state);A.equal(n.a.pixelRatio(3),1.28);A.equal(n.events(),2);
 n.advance(4300,1,state);A.equal(n.a.v9Stats().busy,false);A.equal(n.a.frameInterval(16),target);
 n.advance(33,180,state);A.equal(n.a.pixelRatio(3),1.42);A.equal(n.a.frameInterval(16),target);
 n.advance(33,180,state);A.equal(n.a.pixelRatio(3),1.56);A.equal(n.events(),4);
});
test('idle animated scenes still adapt to sustained frame delays; desktop keeps native base',()=>{
 const n=setup(),state={previousFrame:1};n.a.setMode('ultra',false);n.advance(5000,1,state);
 n.advance(51,14,state);A.equal(n.a.v9Stats().busy,false);A.equal(n.a.pixelRatio(3),1.42);A.equal(n.a.frameInterval(16),1000/30);
 n.advance(300,25,state);A.equal(n.a.pixelRatio(3),1.42);
 const desktop=setup({ua:'Macintosh'});A.equal(desktop.a.isUltra(),true);A.equal(desktop.a.frameInterval(1000/60),1000/60);
 desktop.advance(5000,1,{previousFrame:1});A.equal(desktop.a.frameInterval(1000/60),1000/60);
});

test('loading shader again as an ES module in the existing browser realm preserves the registered controller and owner preference',()=>{
 const c={Event,performance:{now:()=>1},navigator:{userAgent:'iPhone'},document:{documentElement:{dataset:{officeGraphics:'ultra8',officeShaderVersion:'9'}}}};vm.createContext(c);vm.runInContext(code,c);const api=c.OfficeShaderArt;api.setMode('balanced',false);vm.runInContext(code,c);A.equal(c.OfficeShaderArt,api);A.equal(c.OfficeShaderArt.stats().mode,'balanced');A.equal(c.OfficeShaderArt.v9,true);
});

test('owner Ultra uses full original V9 renderer with no postprocessing cuts',()=>{
 A.doesNotMatch(code,/const fast=v9&&mobileDevice&&pressure>0/);
 A.match(code,/draw\(s.extract,s.bloomA\)/);
 A.match(code,/draw\(s.composite,null\)/);
 const n=setup();A.equal(n.a.isUltra(),true);
 n.a.setMode('ultra',false);
 n.advance(80,28,{previousFrame:1});
 A.equal(n.a.stats().quality,2.55);
 A.equal(n.a.isUltra(),true);
 A.equal(n.a.frameInterval(16),1000/30);
});
