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

const systems=require("../office-systems");
function visit(roll,manager=true,busy=false){
 const layout=[{type:"reception",id:"r"}];
 if(manager)layout.push({type:"manager",id:"m",busyUntil:busy?Infinity:0});
 const visitor={phase:"toReception",receptionId:"r",nav:{},target:{},reward:100};
 const runtime={visitor,mesh:{userData:{},position:{x:0,z:0}},completed:0};
 const receipts=[],noop=()=>{};
 const tick=inline("officeMoveVisitor",{
  window:{OfficeSystems:systems,OfficeEconomy:{employeeCareerLevel:()=>1}},officeNpcRuntime:runtime,
  state:{layout},threeFurnitureGroup:null,activeFloorWorldOffset:()=>0,officeActorWorldPos:noop,
  OfficeCharacterController:{prototype:{move:()=>true}},activeFloorSynergySummary:()=>({comfort:{score:0}}),
  Math:Object.assign(Object.create(Math),{random:()=>roll}),officeVisitorWorldTarget:()=>true,
  officeVisitorSetTarget(v,kind){v.phase=kind==="exit"?"toExit":"toManager";v.travel=0;return true;},
  markOffice:noop,toast:noop,money:String,officeClearVisitorMesh:noop,save:noop,syncPlayer:noop,updateUI:noop,
  companyRecordReceipt:n=>receipts.push(n)
 });
 for(let i=0;i<80;i++)tick(.5);
 assert.equal(runtime.visitor,null);
 return receipts;
}
assert.deepEqual(visit(.1,false),[20]);
assert.deepEqual(visit(.65),[100]);
assert.deepEqual(visit(.96),[]);
assert.deepEqual(visit(.65,true,true),[]);
assert.deepEqual(visit(.65,false),[]);

const income=inline("incomeFor",{window:{OfficeSystems:systems},state:{viewing:true},incomeDeskUnavailable:()=>false,
 TYPES:{meeting:{base:48},itservice:{base:24},itdev:{base:42},itinfra:{base:62},itsec:{base:82}},
 FLOORS:[{incomeMult:1}]});
for(const [type,base,rate] of [["meeting",48,4],["itservice",24,1],["itdev",42,2],["itinfra",62,3],["itsec",82,4]]){
 assert.equal(income([{type}],0),base*(1+rate/100));
 assert.equal(systems.floorTeam(Array(4).fill({type})).total,type==="meeting"?8:rate);
}
for(const role of ["creative","account","analyst","producer"]){
 const bonuses=inline("businessAgencyBonuses",{businessAgencyStaff:()=>[{role,id:1}],window:{OfficeSystems:systems,OfficeEconomy:{employeeCareerLevel:()=>1}}})({},[1]);
 assert.ok(bonuses.speed>.05||bonuses.reward>.03);
}
assert.equal(systems.specialty([{role:"media_strategist"}]).audience,.06);
assert.equal(systems.specialty([{role:"content_producer"}]).reward,.05);
const economy=require("../office-economy");
for(const [kind,role] of [["trade","trader"],["trade","riskAnalyst"],["invest","investmentAnalyst"],["invest","portfolioManager"]]){
 assert.ok(economy.capitalOperationProfile(kind,{[role]:1}).successChance>economy.capitalOperationProfile(kind).successChance);
}
