"use strict";
const api=require("../office-investigation");
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const gate={penthouse:true,fullIT:true,qualifiedStaff:2,mainBalance:1000000000};
const restore=x=>JSON.parse(JSON.stringify(x));
function finish(state,id,now,quality=0){
 state=api.startCase(state,id,now).state;
 for(let i=0;i<2;i++){
  const view=api.currentCase(state,now);
  assert.equal(view.phase,"choose");
  const option=view.options[quality];
  state=api.assignTask(state,option.id,now).state;
  assert.equal(api.currentCase(state,now).phase,"running");
  assert.equal(api.collectCase(state,now).ok,false);
  assert.equal(api.assignTask(state,option.id,now).ok,false);
  state=restore(state);now+=option.durationMs;
 }
 return {now,...api.collectCase(state,now)};
}
test("Application is a one-time main-cash expense and grants no branch currency",()=>{
 for(const bad of [{penthouse:false},{fullIT:false},{qualifiedStaff:1},{mainBalance:39999999}])assert.equal(api.unlock({},{...gate,...bad},100).ok,false);
 const first=api.unlock({},gate,100);
 assert.equal(first.mainBalance,960000000);
 assert.equal(first.state.balance,0);
 assert.equal(api.unlock(first.state,gate,100).reason,"already-unlocked");
 assert.equal(api.normalizeState({...first.state,balance:999999999,reputation:99}).balance,0);
 assert.equal(api.purchaseUpgrade(first.state,"terminal").ok,false);
});
test("Choices trade duration against quality, and reload does not pay twice",()=>{
 const branch=api.unlock({},gate,100).state;
 const quick=finish(branch,"cargo",100);
 const thorough=finish(branch,"cargo",100,1);
 assert.equal(quick.state.balance,1200);
 assert.equal(thorough.state.balance,1800);
 assert.equal(quick.state.reputation,2);
 assert.equal(thorough.state.reputation,4);
 assert.ok(thorough.now>quick.now);
 assert.equal(api.collectCase(restore(thorough.state),thorough.now).ok,false);
 assert.equal("mainBalance" in thorough,false);
});
test("Case sequence, terminal upgrade and malformed snapshots are safe",()=>{
 let state=api.unlock({},gate,100).state;
 assert.equal(api.startCase(state,"archive",100).ok,false);
 const one=finish(state,"cargo",100);
 state=api.purchaseUpgrade(one.state,"terminal").state;
 assert.equal(state.balance,300);
 assert.equal(api.purchaseUpgrade(state,"terminal").ok,false);
 const run=api.startCase(state,"archive",one.now);
 assert.equal(api.purchaseUpgrade(run.state,"terminal").ok,false);
 assert.equal(api.currentCase(run.state,one.now).options[0].durationMs,13600);
 const two=finish(state,"archive",one.now);
 const three=finish(two.state,"exhibit",two.now);
 assert.equal(three.state.balance,5800);
 assert.equal(api.startCase(three.state,undefined,three.now).ok,false);
 assert.equal(api.normalizeState({...three.state,active:{startedAt:1}}).active,null);
});
test("Real Office adapter gates opening, isolates payouts and keeps the branch on IPO",()=>{
 const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
 const clip=(a,b)=>{const u=html.indexOf(a),v=html.indexOf(b,u);assert.ok(u>=0&&v>u);return html.slice(u,v);};
 const state={balance:1000000000,developmentProgress:["it","itservice","itdev","itinfra","itsec"],investigationBranch:null};
 const staff=[
  {floorId:1,object:{id:"a",type:"itservice",employeeCareer:{xp:4000}}},
  {floorId:2,object:{id:"b",type:"itinfra",employeeCareer:{xp:7000}}},
  {floorId:2,object:{id:"a",type:"itservice",employeeCareer:{xp:4000}}},
  {floorId:2,object:{id:"starter",type:"desk",employeeCareer:{xp:7000}}},
  {floorId:3,object:{id:"not-built",type:"itdev",employeeCareer:{xp:7000}}},
  {floorId:1,object:{id:"trainee",type:"itsec",employeeCareer:{xp:3599}}}
 ];
 let ctx={state,window:{OfficeInvestigation:api,OfficeEconomy:{employeeCareerLevel:xp=>xp>=3600?3:1}},tg:null,buildingFloors:[{id:1},{id:2},{id:5}],companyPlacedEntries:()=>staff,playerLoading:false,unverifiedSince:null,towerOverviewActive:true,updateLiveBalanceDisplay(){},save(){},haptic(){}};
 const adapter=clip("let investigationCloudReady","function normalizedCityProperties");
 assert.doesNotMatch(html,/<(?:script|link)\b[^>]+office-investigation-(?:models|panel)\.js[?"]/);
 vm.runInNewContext(adapter,ctx);
 assert.equal(ctx.officeInvestigationVisible(),false);
 assert.equal(ctx.officeInvestigationAction("unlock").ok,false);
 assert.equal(state.balance,1000000000);
 ctx={...ctx};
 vm.runInNewContext(adapter.replace("OFFICE_INVESTIGATION_RELEASED=false","OFFICE_INVESTIGATION_RELEASED=true"),ctx);
 assert.equal(ctx.officeInvestigationRequirements().qualifiedStaff,2);
 ctx.tg={initData:"production-session"};
 assert.equal(ctx.officeInvestigationVisible(),false);
 assert.equal(ctx.officeInvestigationAction("unlock").ok,false);
 ctx.tg=null;
 ctx.window.__officeCloudRestorePending=true;
 assert.equal(ctx.officeInvestigationAction("unlock").ok,false);
 ctx.window.__officeCloudRestorePending=false;
 state.developmentProgress.pop();
 assert.equal(ctx.officeInvestigationAction("unlock").ok,false);
 state.developmentProgress.push("itsec");
 assert.equal(ctx.officeInvestigationAction("unlock").ok,true);
 assert.equal(state.balance,960000000);
 assert.equal(state.investigationBranch.balance,0);
 assert.equal(ctx.officeInvestigationAction("unlock").ok,false);
 state.investigationBranch=finish(state.investigationBranch,"cargo",100).state;
 assert.equal(ctx.officeInvestigationAction("upgrade","terminal").ok,true);
 assert.equal(state.balance,960000000);
 assert.match(html,/function localSave\(\).*investigationBranch:state.investigationBranch/);
 assert.doesNotMatch(clip("function cloudLayout","window.__officeCloudRestorePending=true;"),/investigationBranch:/);
 assert.match(html,/officeCloudRequest\"?\("investigation"/);
 assert.match(html,/saveEpoch:officeSaveEpoch/);
 assert.match(clip("function endgameResetCompany","function endgameStartDistrictBattle"),/resetCorporateProgressState\(\)[\s\S]*state\.investigationBranch=investigationBranch/);
});
test("Branch HUD shows earned case coins separately from the spendable balance",()=>{
 const panel=require("../office-investigation-panel");
 const locked=api.normalizeState(null);
 assert.deepEqual(panel.floorMetrics(locked),{balance:0,earnings:0,reputation:0});
 const balance=api.unlock({},gate,100).state;
 const first=finish(balance,"cargo",100);
 const upgraded=api.purchaseUpgrade(first.state,"terminal").state;
 assert.deepEqual(panel.floorMetrics(upgraded),{balance:300,earnings:1200,reputation:2});
});
