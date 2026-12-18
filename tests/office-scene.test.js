const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
function load(name, api) {
  return vm.runInNewContext(fs.readFileSync("office-scene-" + name + ".js","utf8") + "\n" + api);
}
const light = load("light","OfficeLight");
for (let floor=1; floor<=5; floor++) {
  assert.ok(light.atmosphere(floor,false).keyI > light.atmosphere(floor,true).keyI);
}
const shader = { uniforms:{}, vertexShader:"#include <uv_vertex>" };
light.windowUV(7)(shader);
assert.equal(shader.uniforms.officeSpan.value,7);
assert.match(shader.vertexShader,/instanceMatrix/);
const interior = load("interior","OfficeInterior");
const skins = require("../tower-customization.js").SKINS;
const colors = new Set();
for (const {id} of skins) {
  const ordinary=interior.profile(id,1);
  colors.add(ordinary.base);
  for(let f=1;f<=5;f++){
    const p=interior.profile(id,f);
    assert.equal(p.id,id);
    assert.equal(p.premium,f===5);
    assert.equal(p.cacheKey===ordinary.cacheKey,f<5);
  }
}
assert.equal(colors.size,skins.length);
assert.equal(interior.profile("missing",1).id,"standard");
const life=load("life","OfficeLife");
assert.equal(life.approaches({x:1,y:2,w:2,h:1}).length,12);
assert.equal(life.spring(1),1);
assert.ok(life.spring(.6)>1);
assert.equal(life.variant("employee-id"),life.variant("employee-id"));
const planning=load("planning","OfficePlanning");
const economy=require("../office-economy.js");
const desks=[{type:"desk",x:0,y:0},{type:"desk",x:3,y:0}];
const coffee={type:"coffee",x:1,y:0,level:2};
const objects=[...desks,coffee];
const plan=planning.preview(objects,{...coffee,x:2},coffee,economy);
assert.equal(plan.gain,1);
assert.equal(plan.loss,1);
assert.equal(plan.before.score,plan.comfort.score);
assert.equal(coffee.x,1);
const greenery=planning.preview(objects,{type:"plant_palm",x:3,y:1},null,economy);
assert.equal(greenery.comfort.setCount,1);
assert.equal(greenery.comfort.setBonus,.12);
assert.ok(planning.next(greenery.comfort).includes("ресепшен"));
assert.equal(planning.relation(-1),"Конфликт");
assert.equal(planning.relation(28),"Дружба");
