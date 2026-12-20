const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
test("office summary always guides the next incomplete step from the full campaign",()=>{
 const a=html.indexOf("let officeEmpireNextTask"),b=html.indexOf('if(!window.__officeAcademyClickBound)',a);
 const widgets={directorAcademy:{dataset:{},get innerHTML(){throw Error("Summary must not rebuild the full guide");}},officeEmpireStep:{},officeEmpireCount:{}};
 const objects=[],state={viewing:false,businessBonus:{},developmentProgress:["root","stage1"]};
 const r=vm.runInNewContext(html.slice(a,b)+";({render:renderAcademy,current:()=>officeEmpireNextTask})",{
  window:{},officeSourceText:el=>el?.textContent,state,buildingFloors:[],floorTier:0,$:id=>widgets[id],companyAllObjects:()=>objects,save(){},
  normalizeTowerBattleState:()=>({wins:0}),OfficeBuildingFloors:{towerProgress:()=>({built:0,ids:[]})}
 });
 r.render(true);
 assert.equal(r.current().id,"firstDesk");assert.equal(widgets.officeEmpireCount.textContent,"0 / 17");
 objects.push({type:"desk"});r.render(true);
 assert.equal(r.current().id,"contractsUnlocked");assert.equal(widgets.officeEmpireCount.textContent,"1 / 17");
 state.developmentProgress.push("stage2");r.render(true);
 assert.equal(r.current().subsection,"offers");assert.equal(widgets.officeEmpireStep.textContent,"Выполни первый контракт");
 assert.match(html,/<button id="officeEmpireNext"[^>]*>[^\n]*id="officeEmpireCount"/);
 assert.doesNotMatch(html,/id="officeEmpireMap"/);
 assert.match(html,/office-main-floor-active:not\(\.office-guest-readonly\):not\(\.tower-overview-active\)/);
});

test("the entire HUD opens the live next step, not the campaign list",()=>{
 const a=html.indexOf("function academyGoTo("),b=html.indexOf("let officeEmpireNextTask",a);
 const start=html.indexOf("if(!window.__officeAcademyClickBound)"),end=html.indexOf("function updateBuildingFloorUI()",start);
 const calls=[],state={viewing:false,developmentProgress:[]};let tap,next;
 const widgets={
  officeEmpireNext:{addEventListener:(event,fn)=>{assert.equal(event,"click");tap=fn;}},
  buildingFloorPurchaseCard:{scrollIntoView:()=>calls.push("floor-card")},
  officeExpansion:{scrollIntoView:()=>calls.push("office-tier")},
  officeEndgameIpo:{scrollIntoView:()=>calls.push("ipo-card")}
 };
 const context={
  state,playerLoading:false,window:{officeOpenOffers:()=>calls.push("offers")},
  $:id=>widgets[id],go:page=>calls.push(page),developmentSelectNode:id=>calls.push(id),
  officeSettings:{reduceMotion:true},setTimeout:f=>f(),gridSize:5,floorTier:0,buildingFloors:[],
  officeEndgameUI:{setTab:()=>{}},
  OfficeBuildingFloors:{nextPlan:()=>({id:1})},needsSmallOffice:()=>!state.developmentProgress.includes("stage3"),
  academyOpenBuild:type=>calls.push(type),renderAcademy:()=>{context.officeEmpireNextTask=next;}
 };
 vm.runInNewContext(html.slice(a,b)+html.slice(start,end),context);
 function route(task,expected){next=task;calls.length=0;tap();assert.deepEqual(calls,expected);}
 route({action:"build",type:"desk"},["desk"]);
 route({action:"development",node:"stage2"},["development","stage2"]);
 route({action:"tasks",subsection:"offers"},["tasks","offers"]);
 route({action:"tasks",subsection:"growth"},["growth"]);
 route({action:"buyFloor"},["development","stage3"]);
 route({action:"expand"},["development","stage3"]);
 state.developmentProgress.push("stage3");
 route({action:"buyFloor"},["office","floor-card"]);
 route({action:"expand"},["office","office-tier"]);
 route(null,["ipo","ipo-card"]);
 state.viewing=true;
 route({action:"build",type:"desk"},[]);
});
