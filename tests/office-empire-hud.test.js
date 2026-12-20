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
 assert.match(html,/go\("office"\);\s*\$\("directorAcademy"\)\?\.scrollIntoView/);
 assert.match(html,/office-main-floor-active:not\(\.office-guest-readonly\):not\(\.tower-overview-active\)/);
});
