"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const economy=require("../office-economy");
const rest=require("../office-rest");
function fixture(){
 const body=html.slice(html.indexOf("const officeWorkerMeta="),html.indexOf("function canEncourage("));
 const calls=[],panel={dataset:{},setAttribute(){},removeAttribute(){},classList:{add(){},remove(){}}},controls=new Map();
 const ctx={document:{addEventListener(){}},window:{OfficeEconomy:economy},$:(id)=>id==="upgradeCard"?panel:(controls.get(id)||controls.set(id,{}).get(id)),
  state:{layout:[],viewing:false},activeFloorId:2,OfficeRest:rest,escapeHtml:v=>String(v),
  TYPES:Object.fromEntries(Object.keys(economy.EMPLOYEE_SALARIES).map(type=>[type,{prestige:type==='desk'?5:0}])),officeObjectPrestige:(type)=>type==='desk'?5:0,officePrestigeObjectMarkup:()=>'<section class="office-prestige-object">+5 ★</section>',
  actorName:(o,slot)=>o?.name||"Person "+slot,employeeRelations:()=>'<details class="colleagues"></details>',
  threeOfficeControllers:new Map(),officeStationBreakActors:new Map(),sysadminControllers:new Map(),
  threeAgencyStaffModels:[],threeBranchStaffModels:[],threeFurnitureGroup:null,canEncourage:()=>false,
  showUpgradeCard:(index,entry)=>calls.push(["workplace",index,entry]),officeTrainCompanyStaff:(...args)=>calls.push(args),
  companyTrainingCost:(salary,level)=>salary*100, money:v=>"$"+v};
 const api=vm.runInNewContext(body+";({officeWorkerMeta,showPerson,officeSheetActor,officeSheetPeers,officeSheetTrainingTarget,openEmployeeWorkplace})",ctx);
 return {ctx,api,panel,controls,calls};
}
test("every physical role opens a compact personal view, separate from workstation actions",()=>{
 const {api,ctx,panel,controls,calls}=fixture();
 const types=Object.keys(economy.EMPLOYEE_SALARIES);
 assert.equal(types.length,17);
 for(const type of types){
  assert.ok(api.officeWorkerMeta[type],type);
  const object={id:type,type,name:type+" employee"};
  const entry={o:object,slot:0};
  ctx.state.layout=[object];
  api.showPerson(entry);
  assert.equal(panel.dataset.staffSheet,"employee",type);
  assert.match(panel.innerHTML,/Настроение.*Сытость.*Вода.*Стресс/);
  assert.match(panel.innerHTML,/class="colleagues"/);
  if(type==="desk")assert.match(panel.innerHTML,/office-prestige-object/);
  assert.doesNotMatch(panel.innerHTML,/trainWorker|upgradeObject|sellObject/);
  controls.get("officeSheetWorkplace").onclick();
  assert.equal(calls.at(-1)[1],0);
  assert.equal(calls.at(-1)[2],entry);
 }
});
test("second receptionist shows her own saved needs, and roaming hires train without a fabricated desk",()=>{
 const {api,panel,controls,calls}=fixture();
 const o={id:"reception",type:"reception",restStates:{"reception:0":{energy:88},"reception:1":{energy:23,hunger:57}}};
 assert.equal(api.officeSheetActor({o,slot:0}).sim.energy,88);
 assert.equal(api.officeSheetActor({o,slot:1}).sim.energy,23);
 assert.equal(api.officeSheetActor({o,slot:1}).sim.hunger,57);
 const hire={person:{id:"hired",role:"creative"},kind:"agency",o:null};
 api.openEmployeeWorkplace(hire);
 assert.equal(panel.dataset.staffSheet,"workplace");
 assert.match(panel.innerHTML,/Рабочее место не назначено/);
 assert.doesNotMatch(panel.innerHTML,/upgradeObject|sellObject/);
 controls.get("trainWorker").onclick();
 assert.deepEqual(calls.at(-1).slice(0,3),["agency","hired",null]);
});

test("sysadmin workstation forecasts the same repair time used by the game and shows training separately",()=>{
 const a=html.indexOf("const SYSADMIN_WORK_SECONDS="),b=html.indexOf("function showUpgradeCard(",a);
 const api=vm.runInNewContext(html.slice(a,b)+";({sysadminWorkSeconds,officeSysadminUpgradeStats})",{});
 assert.equal(api.sysadminWorkSeconds(4,1,1),4);
 assert.equal(api.sysadminWorkSeconds(4,2,1),3.6);
 assert.ok(Math.abs(api.sysadminWorkSeconds(4,4,1)-3.4)<1e-8);
 assert.equal(api.sysadminWorkSeconds(4,1,6),2.72);
 assert.match(api.officeSysadminUpgradeStats(1,1),/Ремонт ПК<\/span><b>4 с<\/b><b>3,6 с/);
 assert.match(api.officeSysadminUpgradeStats(1,3),/Бонус обучения<\/span>: <b>−16%<\/b>/);
 assert.match(html,/return sysadminWorkSeconds\(baseSeconds,equipment,level\);/);
 assert.match(html,/objectProfile\+sysadminUpgradeStats\+employeeCareerPanel/);
});
