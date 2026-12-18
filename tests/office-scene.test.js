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
