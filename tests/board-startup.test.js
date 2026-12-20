const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "board-pass.js"), "utf8");
const initData = id => new URLSearchParams({user:JSON.stringify({id}), hash:"fixture"}).toString();

function fixture({id=100, saved, timestamp=10000}={}) {
 const classes=new Set(), storage=new Map(), listeners=new Map(), timers=new Map();
 const key="office_board_appearance_v1", cover={hidden:true};
 if(saved)storage.set(key,JSON.stringify(saved));
 const window={addEventListener:(event,fn)=>listeners.set(event,fn)};
 const document={body:{classList:{toggle:(key,flag)=>flag?classes.add(key):classes.delete(key)}},getElementById:()=>cover};
 const tg={initData:initData(id)};
 let resolve,monotonic=50,timerId=0;
 const ads={member:null,refresh(data){
  assert.equal(data,tg.initData);
  return new Promise(done=>{resolve=done;});
 }};
 const context={window,document,URLSearchParams,Date:{now:()=>timestamp,parse:Date.parse},performance:{now:()=>monotonic},
  localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},
  setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,due:timestamp+delay});return timerId;},clearTimeout:id=>timers.delete(id)};
 vm.runInNewContext(source,context);
 const board=window.OfficeBoard;
 board.start(tg,ads);board.firstPaint();
 return {board,classes,ads,tg,cover,stored:()=>JSON.parse(storage.get(key)||"null"),
  advance(ms){timestamp+=ms;monotonic+=ms;for(const [id,timer] of timers)if(timer.due<=timestamp){timers.delete(id);timer.fn();}},
  event(name,value){listeners.get(name)?.(value);},
  async answer(active,remaining=5000){
   if(active)ads.member={until:new Date(timestamp+remaining).toISOString(),deadline:monotonic+remaining};
   resolve();await board.startupReady;
  }
 };
}
test("a same-account verified appearance is painted first; membership stays false until the live reply",async()=>{
 const app=fixture({saved:{id:"100",until:18000}});
 assert.ok(app.classes.has("bp-active"));
 assert.equal(app.cover.hidden,true);
 assert.equal(app.ads.member,null);
 app.advance(3300);
 assert.ok(app.classes.has("bp-active"));
 await app.answer(true);
 assert.ok(app.classes.has("bp-active"));
 assert.equal(app.cover.hidden,true);
 assert.deepEqual(app.stored(),{id:"100",until:18300});
});
test("a live revocation removes the cached palette and its record",async()=>{
 const app=fixture({saved:{id:"100",until:18000}});
 await app.answer(false);
 assert.equal(app.classes.has("bp-active"),false);
 assert.equal(app.stored(),null);
});
test("a cold, expired, or different-account start never paints a premium palette; startup reveal is bounded",async()=>{
 for(const saved of [undefined,{id:"100",until:9999},{id:"200",until:20000}]){
  const app=fixture({saved});
  assert.equal(app.classes.has("bp-active"),false);
  assert.equal(app.cover.hidden,false);
  assert.equal(app.stored(),null);
  app.advance(1800);
  assert.equal(app.cover.hidden,true);
  await app.answer(false);
  assert.equal(app.classes.has("bp-active"),false);
 }
});
test("cold verification can reveal either palette directly before the startup deadline",async()=>{
 for(const active of [true,false]){
  const app=fixture();
  app.advance(1000);
  assert.equal(app.cover.hidden,false);
  assert.equal(app.ads.member,null);
  await app.answer(active);
  assert.equal(app.cover.hidden,true);
  assert.equal(app.classes.has("bp-active"),active);
 }
});
test("cached appearance expires even while the live reply is delayed; switching accounts drops it immediately",()=>{
 let app=fixture({saved:{id:"100",until:10400}});
 app.advance(400);assert.equal(app.classes.has("bp-active"),false);assert.equal(app.cover.hidden,true);assert.equal(app.stored(),null);
 app=fixture({saved:{id:"100",until:16000}});
 app.tg.initData=initData(200);app.event("focus");
 assert.equal(app.classes.has("bp-active"),false);
 assert.equal(app.stored(),null);
});
test("a cached appearance has a bounded fallback even if the request never finishes",()=>{
 const app=fixture({saved:{id:"100",until:90000}});
 app.advance(8000);
 assert.ok(app.classes.has("bp-active"));
 assert.equal(app.ads.member,null);
 app.advance(500);
 assert.equal(app.classes.has("bp-active"),false);
 assert.equal(app.cover.hidden,true);
});
