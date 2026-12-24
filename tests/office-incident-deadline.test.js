'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
const start=html.indexOf('function officeIncidentSysadminRepairComplete('),end=html.indexOf('// 3D event presentation:',start);
assert(start>=0&&end>start);
const source=html.slice(start,end);
function fixture(event,now=1000,{staff=false}={}){
 let time=now;const state={balance:1000,viewing:false,layout:[{id:'desk-1',type:'desk'}]},e={active:{targetFloorId:1,deadline:1000,...event},history:[],stats:{resolved:0,missed:0,rewards:0,costs:0},nextAt:1200},reputation=[],debuffs={blockedDesks:{}};
 const noop=()=>{},c={Date:{now:()=>time},Math,state,activeFloorId:1,officeIncidentState:()=>e,officeIncidentEligible:()=>[{id:event.id}],officeIncidentRender:noop,officeIncident3DClear:noop,officeIncidentHasStaffSupport:()=>staff,officeIncidentDiscount:()=>staff?.85:1,officeIncidentOpen:noop,sysadminControllers:[],toast:noop,save:noop,syncPlayer:noop,updateUI:noop,showNotice:noop,money:String,markOffice:noop,officeIncident3DTarget:noop,companyRecordReceipt:r=>{state.balance+=r},businessAdjustReputation:delta=>reputation.push(delta),window:{OfficeEconomy:{calculateClientReputationDelta:()=>.1}},companyWorkforceProductivity:()=>1,businessAgencyStaff:()=>[],businessBranchTeam:()=>[],cyberSecurityState:{activeDebuffs:debuffs},$:()=>({classList:{contains:()=>true}})};
 vm.createContext(c);vm.runInContext(source,c);
 return {c,e,state,reputation,debuffs,clock:t=>time=t};
}
const client={id:'client_order',kind:'opportunity',actions:[{id:'accept',reward:450,bonusRole:'account'}]};
test('real action boundary honors deadline minus 1ms, but at/after deadline expires once',()=>{
 for(const t of [999,1000,1001]){
  const f=fixture(client,t);f.c.officeIncidentResolve('accept');f.c.officeIncidentResolve('accept');f.c.officeIncidentTick();
  assert.equal(f.e.active,null);assert.equal(f.e.stats.resolved,Number(t<1000));assert.equal(f.e.stats.missed,Number(t>=1000));assert.equal(f.e.stats.rewards,t<1000?450:0);assert.equal(f.state.balance,t<1000?1450:1000);assert.equal(f.reputation.length,1);assert.equal(f.e.history.length,1);assert.equal(f.e.history[0].choice,t<1000?'accept':'expired');
 }
});
test('automatic audit expiry differs from explicit, timely wait action',()=>{
 const audit={id:'security_audit',kind:'audit',actions:[{id:'audit',cost:220,reward:180},{id:'wait',reward:0}]};
 const timely=fixture(audit,999);timely.c.officeIncidentResolve('wait');assert.equal(timely.e.stats.resolved,1);assert.equal(timely.e.history[0].choice,'wait');
 const expired=fixture(audit,1000);expired.c.officeIncidentTick();expired.c.officeIncidentTick();expired.c.officeIncidentResolve('audit');assert.equal(expired.e.stats.missed,1);assert.equal(expired.e.stats.resolved,0);assert.equal(expired.e.history[0].choice,'expired');assert.deepEqual(expired.reputation,[-.6]);assert.equal(expired.state.balance,1000);
});
test('expired ordinary fault applies the existing debuff and penalty exactly once',()=>{
 const f=fixture({id:'desk',kind:'desk',cost:110},1000);f.c.officeIncidentResolve('resolve');f.c.officeIncidentTick();f.c.officeIncidentResolve('resolve');
 assert.equal(f.e.stats.missed,1);assert.equal(f.e.stats.costs,0);assert.equal(f.state.balance,1000);assert.equal(f.debuffs.blockedDesks['desk-1'],91000);assert.deepEqual(f.reputation,[-1.6]);
});
test('a sysadmin repair selected before the deadline retains completion semantics',()=>{
 const f=fixture({id:'desk',kind:'desk',cost:110,staffSupport:'sysadmin'},999,{staff:true});
 f.c.officeIncidentResolve('resolve');assert.equal(f.e.active.sysadminRepairRequested,true);assert.equal(f.state.balance,1000);assert.equal(f.e.active.deadline,90999);
 f.clock(91000);f.c.officeIncidentTick();assert.equal(f.e.active.deadline,106000);assert.equal(f.e.stats.missed,0);
 const incident=f.e.active;f.clock(106001);f.c.officeIncidentSysadminRepairComplete(incident);f.c.officeIncidentSysadminRepairComplete(incident);assert.equal(f.e.active,null);assert.equal(f.e.stats.resolved,1);assert.equal(f.e.stats.costs,94);assert.equal(f.state.balance,906);
 const late=fixture({id:'desk',kind:'desk',cost:110,staffSupport:'sysadmin'},1000,{staff:true});late.c.officeIncidentResolve('resolve');assert.equal(late.e.active,null);assert.equal(late.e.stats.missed,1);
});
