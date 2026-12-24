const test=require("node:test"),assert=require("node:assert/strict");
const P=require("../office-starter-policy.js"),E=require("../economy-config.js"),fs=require("fs");
const ctx={floorId:0,towerFloors:0,tier:0,viewing:false,desks:1,earned:0};
test("garage starts with 180–240s interval; floors 1–5 use 90–120s; other contexts unchanged",()=>{
 for(const r of [0,.5,1]){
  assert.equal(P.delay(ctx,r),180000+60000*r);
  for(let floorId=1;floorId<=5;floorId++)assert.equal(P.delay({...ctx,floorId,towerFloors:5,tier:4},r),90000+30000*r);
  for(const x of [{floorId:6},{towerFloors:1},{tier:1},{viewing:true},{floorId:3,viewing:true}])assert.equal(P.delay({...ctx,...x},r),45000+45000*r);
 }
});
test("startup and move from garage to floor 1 schedule the correct interval; regular floor switching does not reset the clock",()=>{
 const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
 assert.match(html,/let sysadminNextBreakAt = Infinity/);
 assert.match(html,/window\.__officePlayerReady=true;if\(typeof officeStarterDelay==="function"\)sysadminNextBreakAt=Date\.now\(\)\+officeStarterDelay\(\)/);
 assert.match(html,/state\.layout=floorLayouts\[1\];sysadminNextBreakAt=Date\.now\(\)\+officeStarterDelay\(\)/);
 const switchFn=html.slice(html.indexOf("function switchBuildingFloor("),html.indexOf("function stepBuildingFloor("));
 assert.doesNotMatch(switchFn,/sysadminNextBreakAt/);
});
test("first manual repair is free per garage PC, later ones $25 per level; normal floors remain $150 per level",()=>{
 for(let level=1;level<=4;level++){assert.equal(P.repairPrice(ctx,{level}),0);assert.equal(P.repairPrice(ctx,{level,starterFreeRepairUsed:true}),25*level);assert.equal(P.repairPrice({...ctx,towerFloors:1},{level}),150*level);assert.equal(P.repairPrice({...ctx,floorId:1},{level,starterFreeRepairUsed:true}),150*level);}
});
test("clicker adds bounded starter boost to make initial actions noticeable without increasing later wealth",()=>{
 assert.equal(P.clickBonus({...ctx,desks:0},.65),2.5);
 assert.equal(P.clickBonus(ctx,2.1),1.9);
 assert.equal(P.clickBonus(ctx,10),0);
 assert.equal(P.clickBonus({...ctx,earned:4999.8},0),5000-4999.8);
 for(const x of [{desks:3},{earned:5000},{towerFloors:1},{tier:1},{floorId:1},{viewing:true}])assert.equal(P.clickBonus({...ctx,...x},.65),0);
});
test("native guided goals advance only from actual desk count and three successful clicks",()=>{
 for(const [d,t,i] of [[0,0,0],[0,3,0],[1,0,1],[1,2,1],[1,3,2],[2,2,3],[2,3,3],[2,0,3]])assert.equal(P.starterStep(d,t),i);
 const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
 assert.match(html,/state\.layout\.push\(placed\);if\(p\.type==="desk"&&companyObjectCountByType\("desk"\)===1\)officeStarterRefreshDelay\(\)/);
 assert.match(html,/companyRecordReceipt\(result\.amount\);window\.__officeStarterProgress\?\.\("deal"\)/);
});
test("the normal catalogue unchanged (first 3 desks fit the standard starting $2500 budget)",()=>{
 assert.deepEqual([0,1,2].map(n=>E.getDynamicObjectCost("desk",n)),[550,671,819]);
 assert.ok([0,1,2].reduce((s,n)=>s+E.getDynamicObjectCost("desk",n),0)<2500);
});
test("zero-balance recovery earns a real first desk within 5 minutes without free currency or ads",()=>{
 let balance=0,earned=0,clicker={},clicks=0,firstAfforded=null;const start=1_000_000;
 for(let ms=0;ms<=300000;ms+=250){
  const now=start+ms,d=E.clicker.normalize(clicker,now),q=E.clicker.quote(d,0,[],0,0);
  q.normal+=P.clickBonus({...ctx,desks:0,earned},q.normal);
  const result=E.clicker.tap(clicker,q,now,()=>1);if(!result)continue;
  clicker=result.next;balance+=result.amount;earned+=result.amount;clicks++;
  if(balance>=E.getDynamicObjectCost("desk",0)){firstAfforded=ms;break;}
 }
 assert.ok(firstAfforded!==null&&firstAfforded<=180000);assert.ok(balance>=550);
 console.log("zero-balance deterministic recovery:",firstAfforded/1000,"s,",clicks,"paid clicks,",balance.toFixed(2));
});
