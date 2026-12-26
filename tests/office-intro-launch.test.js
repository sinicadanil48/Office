const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const intro=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map(m=>m[2]).find(code=>code.includes('window.__officeIntroInit=function()'));
assert.ok(intro,'Actual independent intro script should be present');
function fixture({seen=false,pending=false,blocked=false,ready=true,player='123',progress={},language='ru',url='https://example.test/Office/',persistedStore=null}={}){
 const store=persistedStore||new Map([['corporate_save','existing-save']]);if(seen)store.set('office_intro_seen:2026-12-11-mp4-video-v1:'+player,'1');if(pending)store.set('office_intro_pending','1');
 const storage={getItem(key){if(blocked)throw Object.assign(new Error('localStorage denied'),{name:'SecurityError'});return store.get(key)??null},setItem(key,value){if(blocked)throw Error('denied');store.set(key,String(value))},removeItem(key){if(blocked)throw Error('denied');store.delete(key)}};
 const node=()=>{const classes=new Set(),handlers={};return {classes,handlers,style:{},classList:{add(...items){items.forEach(v=>classes.add(v))},remove(...items){items.forEach(v=>classes.delete(v))},toggle(v,on){if(on)classes.add(v);else classes.delete(v)},contains:v=>classes.has(v)},setAttribute(){},addEventListener(k,v){handlers[k]=v},querySelector(){return null}}};
 const nodes={officeGrowthCinematic:node(),officeGrowthVideo:{...node(),src:'',play(){plays++;return new Promise((resolve,reject)=>pendingPlayRejects.push(reject))},pause(){pauses++},hasAttribute(k){return k==='src'&&!!this.src},removeAttribute(k){if(k==='src')this.src=''},load(){loads++}},officeGrowthSkip:node(),officeGrowthContinue:node(),officeGrowthStart:node(),officeGrowthSound:node(),entranceGate:node()};
 let plays=0,tutorials=0,stops=0,renders=0,pauses=0,loads=0;const pendingPlayRejects=[],frames=[];
 const win={OfficeI18n:{getLanguage:()=>language},__officePlayerReady:ready,__officeIntroBridge:{getPlayerId:()=>player,getProgress:()=>progress,get3D:()=>({stopRender(){stops++},requestRender(){renders++}})},__officeTutorialTryStart(){tutorials++},setInterval(){return 1},addEventListener(){}};
 const context={window:win,document:{getElementById:id=>nodes[id]??null,body:node(),addEventListener(){}},localStorage:storage,location:{href:url},history:{state:null,replaceState(){}},URL,performance:{now:()=>0},requestAnimationFrame:fn=>{frames.push(fn)},clearInterval(){},console:{warn(){}}};
 vm.runInNewContext(intro,context,{filename:'index.html#intro-independent-script'});
 function flush(){while(frames.length)frames.shift()();}
 return {win,nodes,store,flush,get plays(){return plays},get tutorials(){return tutorials},get stops(){return stops},get renders(){return renders},get pauses(){return pauses},get loads(){return loads},pendingPlayRejects};
}
test('Returning player: actual independent intro IIFE initializes from the game-ready frame without a private main-script variable',()=>{
 const f=fixture({seen:true,progress:{hasOfficeFloor:true,activeFloorId:1,hasDoor:true}});
 assert.doesNotThrow(()=>f.flush());assert.equal(f.win.__officeIntroCompleted,true);assert.equal(f.tutorials,1);assert.equal(f.plays,0);assert.equal(f.store.get('corporate_save'),'existing-save');
});
test('New player and pending replay still start the actual cinematic and can continue',()=>{
 for(const opts of [{seen:false},{seen:true,pending:true},{seen:true,url:'https://example.test/Office/?intro=1'}]){
  const f=fixture(opts);f.flush();assert.equal(f.plays,1);assert.equal(f.win.__officeIntroCompleted,false);assert.equal(f.nodes.officeGrowthCinematic.classes.has('active'),true);
  f.nodes.officeGrowthSkip.handlers.click();f.flush();assert.equal(f.win.__officeIntroCompleted,true);assert.equal(f.tutorials,1);assert.equal(f.store.has('office_intro_pending'),false);assert.equal(f.store.get('corporate_save'),'existing-save');
 }
});
test('Denied localStorage does not throw in the intro; verified cloud startup can continue after skip',()=>{
 const f=fixture({blocked:true});assert.doesNotThrow(()=>f.flush());assert.equal(f.plays,1);assert.doesNotThrow(()=>f.nodes.officeGrowthSkip.handlers.click());f.flush();assert.equal(f.win.__officeIntroCompleted,true);assert.equal(f.tutorials,1);assert.equal(f.store.get('corporate_save'),'existing-save');
});
test('Not-ready startup does not enter cinematic or mark intro complete until main explicitly calls it',()=>{
 const f=fixture({ready:false,seen:true});f.flush();assert.equal(f.win.__officeIntroCompleted,undefined);f.win.__officeIntroInit();f.flush();assert.equal(f.win.__officeIntroCompleted,true);assert.equal(f.tutorials,1);
});

test('The independent intro selects three locale-specific video assets and preserves skip/seen behavior',()=>{
 for(const language of ['ru','uk','en']){
  const f=fixture({language});f.flush();assert.equal(f.nodes.officeGrowthVideo.src,'https://example.test/Office/office-intro-'+language+'.mp4?v=20261223-promo-locale1');
  f.nodes.officeGrowthSkip.handlers.click();f.flush();assert.equal(f.win.__officeIntroCompleted,true);assert.equal(f.store.get('office_intro_seen:2026-12-11-mp4-video-v1:123'),'1');
  assert.equal(f.store.get('corporate_save'),'existing-save');
 }
});

test('Full-screen video stops the hidden 3D room and resumes it on skip or close',()=>{
 const f=fixture();f.flush();assert.equal(f.stops,1);assert.equal(f.renders,0);
 f.nodes.officeGrowthSkip.handlers.click();f.flush();assert.equal(f.renders,1);
 const replay=fixture();replay.flush();replay.win.__officeIntroClose();assert.equal(replay.renders,1);
});

// Release network media only after real overlay exit, not at launch or a sound toggle.
test('Skip and completed intro release media, preserve seen markers, and replay reloads the same localized asset',async()=>{
 for(const language of ['ru','uk','en']){const f=fixture({language});f.flush();const v=f.nodes.officeGrowthVideo,asset=v.src;assert.match(asset,new RegExp('office-intro-'+language+'\\.mp4'));assert.equal(f.loads,0);
  f.nodes.officeGrowthSound.handlers.click();assert.equal(f.loads,0);f.nodes.officeGrowthSkip.handlers.click();f.flush();assert.equal(v.src,'');assert.equal(f.loads,1);assert.equal(f.win.__officeIntroCompleted,true);assert.equal(f.store.get('office_intro_seen:2026-12-11-mp4-video-v1:123'),'1');
  f.win.__officeIntroOpen({replay:true});assert.equal(v.src,asset);assert.equal(f.plays,2);assert.equal(f.loads,1);assert.equal(f.win.__officeIntroCompleted,false);
  f.pendingPlayRejects[0](Object.assign(new Error('old resource aborted'),{name:'AbortError'}));await Promise.resolve();assert.equal(f.nodes.officeGrowthCinematic.classes.has('video-error'),false);
  v.handlers.ended();f.flush();assert.equal(v.src,'');assert.equal(f.loads,2);assert.equal(f.win.__officeIntroCompleted,true);assert.equal(f.store.get('corporate_save'),'existing-save');
 }
});
test('Programmatic close releases media without changing seen or pending flags',()=>{
 const f=fixture();f.flush();const v=f.nodes.officeGrowthVideo;assert.ok(v.src);f.win.__officeIntroClose();assert.equal(v.src,'');assert.equal(f.loads,1);assert.equal(f.store.has('office_intro_seen:2026-12-11-mp4-video-v1:123'),false);assert.equal(f.store.get('office_intro_pending'),'1');assert.equal(f.store.get('corporate_save'),'existing-save');
});
test('Video error: Continue enters game once, preserves progress and does not replay on reload in all locales',()=>{
 for(const language of ['ru','uk','en']){
  const first=fixture({language});first.flush();assert.equal(first.plays,1);
  first.nodes.officeGrowthVideo.error={code:4};
  first.nodes.officeGrowthVideo.handlers.error();
  assert.ok(first.nodes.officeGrowthCinematic.classes.has('video-error'));
  first.nodes.officeGrowthContinue.handlers.click();first.flush();
  assert.equal(first.win.__officeIntroCompleted,true);assert.equal(first.tutorials,1);
  assert.equal(first.store.has('office_intro_pending'),false);assert.equal(first.nodes.officeGrowthVideo.src,'');assert.equal(first.loads,1);
  assert.equal(first.store.get('office_intro_seen:2026-12-11-mp4-video-v1:123'),'1');
  assert.equal(first.store.get('corporate_save'),'existing-save');
  const reload=fixture({language,persistedStore:first.store});reload.flush();
  assert.equal(reload.plays,0);assert.equal(reload.tutorials,1);
  reload.win.__officeIntroOpen({replay:true});
  assert.equal(reload.plays,1);
  assert.equal(reload.store.get('corporate_save'),'existing-save');
 }
});
