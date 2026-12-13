const assert=require("node:assert/strict");
const arena=require("../tower-battle-arena.js");
const arenaSource=require("node:fs").readFileSync(require("node:path").join(__dirname,"..","tower-battle-arena.js"),"utf8");
assert.ok(arenaSource.includes("const frameInterval=/Android|iPhone|iPad|iPod/i.test(frameView.navigator?.userAgent||\"\")||Math.min(Number(frameView.innerWidth)||Infinity,Number(frameView.innerHeight)||Infinity)<700?1000/30:1000/60"),"Canvas fallback battles must also cap mobile frame rendering in portrait and landscape");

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
 const selectors=["[data-arena-status]","[data-arena-round]","[data-arena-player]","[data-arena-opponent]",
  "[data-hp-player-bar]","[data-hp-player-value]","[data-hp-player]",
  "[data-hp-opponent-bar]","[data-hp-opponent-value]","[data-hp-opponent]"];
 const nodes=new Map(selectors.map(key=>[key,{textContent:"",style:{},classList:{toggle(){}}}]));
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
  {round:1,attackingSide:"player",winnerSide:"player",attackerScore:120,defenderScore:105,attackerLabel:"Штурм",defenderLabel:"Периметр",playerDamage:22,opponentDamage:17,playerCounterDamage:5,opponentCounterDamage:3},
  {round:2,attackingSide:"opponent",winnerSide:"opponent",attackerScore:118,defenderScore:110,attackerLabel:"Прорыв",defenderLabel:"Бастион",playerDamage:19,opponentDamage:16,playerCounterDamage:0,opponentCounterDamage:4},
  {round:3,attackingSide:"player",winnerSide:"player",attackerScore:125,defenderScore:114,attackerLabel:"Точный удар",defenderLabel:"Адаптивный щит",playerDamage:24,opponentDamage:18,playerCounterDamage:2,opponentCounterDamage:0}
 ]
};
let rounds=[],completedRounds=[],completed=0;
controller.play(result,{onRound:round=>rounds.push(round.round),onRoundComplete:round=>completedRounds.push(round.round),onComplete:()=>completed++});
const start=performance.now();
harness.tick(start+100);
assert.deepEqual(rounds,[1],"The first round callback should fire");
assert.deepEqual(completedRounds,[],"The round score must not commit during preparation");
harness.tick(start+4500);
assert.equal(harness.nodes.get("[data-hp-player-bar]").style.width,"80%","The player HP must take the opponent direct hit plus the opponent counter");
assert.equal(harness.nodes.get("[data-hp-opponent-bar]").style.width,"73%","The opponent HP must take the player direct hit plus the player counter");
harness.tick(start+7300);
assert.deepEqual(rounds,[1,2],"The second round callback should fire after the full first round");
assert.deepEqual(completedRounds,[1],"The first score callback must run only after the full first round animation");
harness.tick(start+11700);
harness.tick(start+14500);
assert.deepEqual(rounds,[1,2,3],"The third round callback should fire after the full second round");
assert.deepEqual(completedRounds,[1,2],"The second score callback must wait for the full second round animation");
harness.tick(start+18900);
harness.tick(start+22000);
assert.deepEqual(completedRounds,[1,2,3],"Every round score must commit only after its complete animation");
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
