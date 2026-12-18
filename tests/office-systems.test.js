const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const html=fs.readFileSync(__dirname+"/../index.html","utf8");
function inline(name,ctx){
 const start=html.indexOf("function "+name+"(");
 assert.ok(start>=0);
 return vm.runInNewContext("("+html.slice(start,html.indexOf("\n}",start)+2)+")",ctx);
}
const ctx={window:{},state:{layout:[]},threeOfficeControllers:new Map(),sysadminControllers:new Map(),officeNpcRuntime:{}};
vm.runInNewContext(fs.readFileSync(__dirname+"/../GridSystem.js","utf8"),ctx);
const grid=new ctx.window.OfficeSubGridSystem(7),bounds=o=>({...o,w:2,h:1});
ctx.window.__officeSubGridInvalidate=()=>grid.rebuild(ctx.state.layout,bounds,7);
const placed={type:"agency_project",id:"a",x:1,y:1,rot:0};
ctx.state.layout.push(placed);
ctx.window.__officeSubGridInvalidate();
let released=false;
ctx.threeOfficeControllers.set({}, { _navGoalObject:placed,forceDock(){released=true;} });
ctx.layoutOwner=inline("layoutOwner",ctx);
ctx.pickEntityAtPointer=()=>ctx.layoutOwner({...placed});
const target=inline("moveTarget",ctx)({});
assert.equal(target,placed);
assert.equal(grid.canPlace(placed.type,bounds(placed),0).valid,false);
assert.ok(inline("commitOfficeMove",ctx)({movingObject:target,x:4,y:3,rot:0}));
assert.ok(released);
assert.equal(grid.canPlace("server",{x:1,y:1,w:1,h:1},0).valid,true);
assert.equal(grid.canPlace("server",{x:5,y:3,w:1,h:1},0).valid,false);
