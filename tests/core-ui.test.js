const assert = require("node:assert/strict");
const vm = require("node:vm");
const source = require("node:fs").readFileSync(require.resolve("../index.html"),"utf8");
const section=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
const desk={type:"desk",id:"a"};
const calls=[];
vm.runInNewContext(section("function showPerson(","function canEncourage")+"\nshowPerson({o:state.layout[0],slot:0})",{
 state:{layout:[desk]},showUpgradeCard:(index)=>calls.push(index)
});
assert.deepEqual(calls,[0]);
assert.match(source,/if\(i>=0\).*showUpgradeCard\(i\)/);
assert.match(section('$("sellObject").onclick','function objectPlacementBounds'),/!confirm\([\s\S]*return;[\s\S]*state.layout.splice/);
