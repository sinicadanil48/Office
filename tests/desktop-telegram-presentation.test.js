const test=require('node:test'),assert=require('node:assert/strict'),THREE=require('three'),fs=require('node:fs');
require('../city-camera');require('../empire/city-camera');
const plots=[{path:2,x:0,z:0,width:7.3,depth:7.3,height:15.5},{path:0,x:24,z:0,width:12,depth:10.2,height:15.47},{path:1,x:48,z:0,width:12,depth:10.2,height:15.63}];
function run(browser,fine,empire,path=2){
  const before=globalThis.__officeBrowserMode,old=globalThis.matchMedia;
  globalThis.__officeBrowserMode=browser;globalThis.matchMedia=()=>({matches:fine});
  try{
    const camera=new THREE.PerspectiveCamera(),canvas=new EventTarget();
    canvas.clientWidth=fine?1440:390;canvas.setPointerCapture=()=>{};
    const orbit=(empire?globalThis.OfficeEmpireCityCamera:globalThis.OfficeCityCamera).create(canvas,camera,{roadZ:8},5,{pick(){},onPreset(){},reduced:()=>true,empirePlots:plots,activeEmpirePath:path});
    orbit.update(fine?1440:390,fine?900:844,100);
    const p=orbit.snapshot().position;
    const projected=[new THREE.Vector3(p.x,0,p.z),new THREE.Vector3(p.x,15.5,p.z)].map(q=>q.project(camera).y);
    const result={p,projected,position:camera.position.toArray(),fov:camera.fov};
    orbit.dispose();return result;
  }finally{globalThis.__officeBrowserMode=before;globalThis.matchMedia=old}
}
test('desktop Telegram gives a full tower framing in all three tower presets',()=>{
 for(const path of [2,0,1]){
  const desktop=run(false,true,true,path);
  assert.ok(desktop.projected.every(v=>Number.isFinite(v)&&Math.abs(v)<.88),JSON.stringify(desktop));
  assert.ok(desktop.p.span>20);
 }
});
test('mobile browser and Telegram keep identical original camera presets',()=>{
 for(const empire of [false,true]){
  const browser=run(true,false,empire),telegram=run(false,false,empire);
  assert.deepEqual(browser,telegram);
  // Both desktop entry points use the same accessible framing.
  const legacy=run(false,true,empire),desktop=run(true,true,empire);
  assert.deepEqual(legacy,desktop);
  assert.ok(desktop.p.span>telegram.p.span);
 }
});
test('desktop CSS loaded last for both clients and gated by width and input',()=>{
 const css=fs.readFileSync(require.resolve('../office-desktop.css'),'utf8'),main=fs.readFileSync(require.resolve('../index.html'),'utf8');
 assert.match(css,/@media\s*\(min-width:1024px\) and \(hover:hover\) and \(pointer:fine\)/);
 assert.ok(main.trim().endsWith('<link rel="stylesheet" href="./office-desktop.css?v=desktop-1">'));
 assert.match(css,/body\.development-fullscreen #app #page-development\.active/);
 for(const camera of ['../city-camera','../empire/city-camera'])assert.match(fs.readFileSync(require.resolve(camera),'utf8'),/min-width:1024px.*hover:hover.*pointer:fine/);
});
