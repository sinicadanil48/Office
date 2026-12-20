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
