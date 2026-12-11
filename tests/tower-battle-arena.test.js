const assert=require("node:assert/strict");
const arena=require("../tower-battle-arena.js");

function makeContext(){
 const gradient={addColorStop(){}};
 const noop=()=>{};
 return {
  setTransform:noop,createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,fill:noop,
  closePath:noop,save:noop,restore:noop,rect:noop,clip:noop,arc:noop,
  ellipse:noop,translate:noop,scale:noop,quadraticCurveTo:noop
 };
}
function createHarness(){
 const frames=new Map();let nextFrameId=1;
 const view={
  devicePixelRatio:1,
  requestAnimationFrame(callback){const id=nextFrameId++;frames.set(id,callback);return id;},
  cancelAnimationFrame(id){frames.delete(id);},
  addEventListener(){},removeEventListener(){},
  ResizeObserver:class{observe(){}disconnect(){}}
 };
 const selectors=["[data-arena-status]","[data-arena-round]","[data-arena-player]","[data-arena-opponent]"];
 const nodes=new Map(selectors.map(key=>[key,{textContent:""}]));
 const canvas={width:0,height:0,style:{},getContext:()=>makeContext()};
 const root={
  ownerDocument:{defaultView:view},
  getBoundingClientRect:()=>({width:360,height:280}),
  querySelector(selector){return selector==="canvas"?canvas:(nodes.get(selector)||null);}
 };
 return {
  root,canvas,nodes,frames,
  tick(time){const entry=frames.entries().next().value;assert.ok(entry,"Expected one scheduled animation frame");const [id,callback]=entry;frames.delete(id);callback(time);}
 };
}
const harness=createHarness();
const controller=arena.mount(harness.root,{ownPower:{attack:110,defense:105,overall:108},rivalPower:{attack:106,defense:112,overall:109},active:false});
assert.ok(controller,"Arena should mount with a canvas context");
assert.equal(harness.frames.size,0,"A hidden arena must not consume animation frames");
controller.setActive(true);
assert.equal(harness.frames.size,1,"Opening the arena must start its animation loop");

const result={
 winner:"attacker",attackerWins:2,defenderWins:1,
 rounds:[
  {round:1,attackingSide:"player",winnerSide:"player",attackerScore:120,defenderScore:105,attackerLabel:"Штурм",defenderLabel:"Периметр"},
  {round:2,attackingSide:"opponent",winnerSide:"opponent",attackerScore:118,defenderScore:110,attackerLabel:"Прорыв",defenderLabel:"Бастион"},
  {round:3,attackingSide:"player",winnerSide:"player",attackerScore:125,defenderScore:114,attackerLabel:"Точный удар",defenderLabel:"Адаптивный щит"}
 ]
};
let rounds=[],completed=0;
controller.play(result,{onRound:round=>rounds.push(round.round),onComplete:()=>completed++});
const start=performance.now();
harness.tick(start+100);
assert.deepEqual(rounds,[1],"The first round callback should fire");
harness.tick(start+7300);
assert.deepEqual(rounds,[1,2],"The second round callback should fire after the full first round");
harness.tick(start+14500);
assert.deepEqual(rounds,[1,2,3],"The third round callback should fire after the full second round");
harness.tick(start+22000);
assert.equal(completed,0,"The arena must remain in combat through the third round");
harness.tick(start+24000);
assert.equal(completed,0,"The final destruction animation must remain visible before the result screen");
harness.tick(start+25900);
assert.equal(completed,1,"The arena must complete once after the final hit and destruction hold");
assert.match(harness.nodes.get("[data-arena-round]").textContent,/МАТЧ ЗАВЕРШЁН/);

controller.setActive(false);
assert.equal(harness.frames.size,0,"Leaving the arena must stop the animation loop");
controller.setActive(true);
assert.equal(harness.frames.size,1,"Returning to the arena must resume rendering");
controller.destroy();
assert.equal(harness.frames.size,0,"Destroying the arena must cancel the animation loop");
console.log("Tower battle animation: visibility lifecycle, three rounds and completion callback passed");
