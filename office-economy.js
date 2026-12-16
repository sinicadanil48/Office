(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeEconomy=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 function stat(value,fallback=100){
  const number=Number(value);
  return Number.isFinite(number)?clamp(number,0,100):fallback;
 }
 function employeeProductivity(input={}){
  const worker=input&&typeof input==="object"?input:{};
  if(worker.available===false||worker.isBroken===true)return 0;
  const energy=stat(worker.energy),mood=stat(worker.mood),hunger=stat(worker.hunger),thirst=stat(worker.thirst),stress=stat(worker.stress,0);
  const energyFactor=.45+energy*.0055;
  const moodFactor=1-Math.max(0,60-mood)*.0015;
  const hungerFactor=.9+hunger*.001;
  const thirstFactor=.88+thirst*.0012;
  const stressFactor=1-Math.min(.05,Math.max(0,stress-50)*.001);
  return clamp(energyFactor*moodFactor*hungerFactor*thirstFactor*stressFactor,.25,1);
 }
 function teamProductivity(workers){
  const list=Array.isArray(workers)?workers.filter(worker=>worker&&typeof worker==="object"):[];
  if(!list.length)return 1;
  return clamp(list.reduce((sum,worker)=>sum+employeeProductivity(worker),0)/list.length,0,1);
 }
 const OPERATING_RATES=Object.freeze({payroll:0.45,deskSalaryPerSecond:0.45,utilities:0.15,maintenance:0.000002,assetMaintenancePerSecond:0.000002});
 const SPECIALIST_SALARIES=Object.freeze({
  agency:Object.freeze({creative:0.7,account:0.8,analyst:1,producer:1.2}),
  branch:Object.freeze({media_strategist:0.9,content_producer:0.8,trader:1.1,risk_analyst:1.2,investment_analyst:1.2,portfolio_manager:1.5})
 });
 function calculateStaffPayroll(input={}){
  const values=input&&typeof input==="object"?input:{};
  const employeeCount=clamp(Math.floor(Number(values.employeeCount)||0),0,10000);
  const sumStaff=(list,table)=>{
   const rows=Array.isArray(list)?list:[],seen=new Set();let total=0,count=0;
   rows.forEach(person=>{
    if(!person||typeof person!=="object"||person.hired===false)return;
    const role=String(person.role||""),salary=Number(table[role]);
    if(!Number.isFinite(salary)||salary<0)return;
    const key=String(person.id||role);
    if(seen.has(key))return;
    seen.add(key);total+=salary;count++;
   });
   return {count,total};
  };
  const agency=sumStaff(values.agencyStaff,SPECIALIST_SALARIES.agency);
  const branch=sumStaff(values.branchStaff,SPECIALIST_SALARIES.branch);
  const deskPayrollPerSecond=roundMoney(employeeCount*OPERATING_RATES.deskSalaryPerSecond);
  const specialistPayrollPerSecond=roundMoney(agency.total+branch.total);
  return {employeeCount,agencyCount:agency.count,branchCount:branch.count,deskPayrollPerSecond,specialistPayrollPerSecond,totalPayrollPerSecond:roundMoney(deskPayrollPerSecond+specialistPayrollPerSecond)};
 }
 function roundMoney(value){return Math.round((Number(value)||0)*1e8)/1e8;}
 function calculateClientReputationDelta(input={}){
  const values=input&&typeof input==="object"?input:{};
  const productivity=clamp(Number(values.workforceProductivity??1),0,1);
  const quality=clamp(Number(values.quality)||0,0,.75);
  const serviceAdjustment=productivity>=.95?.8:productivity>=.8?.3:productivity>=.65?-.4:productivity>=.45?-1:-1.6;
  return roundMoney(clamp(1+quality*4+serviceAdjustment,-1.5,4.5));
 }
 function calculateDemand(input={}){
  const values=input&&typeof input==="object"?input:{};
  const workstations=clamp(Math.floor(Number(values.workstations??values.employeeCount)||0),0,10000);
  const completedContracts=clamp(Number(values.completedContracts)||0,0,100000);
  const audience=clamp(Number(values.audience)||0,0,100000000);
  const builtFloors=clamp(Number(values.builtFloors)||0,0,5);
  const branches=clamp(Number(values.branches)||0,0,5);
  const developmentNodes=clamp(Number(values.developmentNodes)||0,0,100);
  const reputation=clamp(Number(values.reputation??50),0,100);
  const reputationMultiplier=roundMoney(.75+reputation*.005);
  const baseDemand=2.5+builtFloors*1.2+Math.min(6,completedContracts*.35)+Math.min(8,audience/800)+branches*.45+Math.min(2.4,developmentNodes*.12);
  const demandUnits=roundMoney(baseDemand*reputationMultiplier);
  const utilization=workstations?clamp(demandUnits/workstations,.35,1.12):1;
  const servedWorkstations=roundMoney(Math.min(workstations,demandUnits));
  const idleWorkstations=roundMoney(Math.max(0,workstations-servedWorkstations));
  return {workstations,reputation,reputationMultiplier,baseDemand:roundMoney(baseDemand),demandUnits,utilization,servedWorkstations,idleWorkstations,overCapacity:idleWorkstations>0};
 }
 function marketBenefits(input={}){
  const values=input&&typeof input==="object"?input:{};
  const analysts=clamp(Math.floor(Number(values.analysts)||0),0,6);
  const managers=clamp(Math.floor(Number(values.managers)||0),0,6);
  const portfolioUnlocked=values.portfolioUnlocked===true;
  return {feeDiscount:roundMoney(clamp(analysts*.05+managers*.12+(portfolioUnlocked?.05:0),0,.5)),dividendMultiplier:roundMoney(1+analysts*.08+managers*.15+(portfolioUnlocked?.05:0))};
 }
 const DEFAULT_POLICY_ID="balanced";
 const POLICY_PROFILES=Object.freeze({
  balanced:Object.freeze({id:"balanced",name:"Сбалансированная",description:"Базовый режим с умеренными зарплатами, коммунальными и сервисными расходами.",productivityMultiplier:1,payrollMultiplier:1,utilitiesMultiplier:1,maintenanceMultiplier:1}),
  lean:Object.freeze({id:"lean",name:"Экономия",description:"−8% производительность. Подходит для накопления капитала и осторожного расширения.",productivityMultiplier:.92,payrollMultiplier:.72,utilitiesMultiplier:.82,maintenanceMultiplier:1.30}),
  growth:Object.freeze({id:"growth",name:"Экспансия",description:"+16% производительность. Подходит для быстрого масштабирования при высоком спросе.",productivityMultiplier:1.16,payrollMultiplier:1.38,utilitiesMultiplier:1.22,maintenanceMultiplier:1.15}),
  premium:Object.freeze({id:"premium",name:"Премиум-сервис",description:"+8% производительность. Универсальный режим для развитой корпорации.",productivityMultiplier:1.08,payrollMultiplier:1.22,utilitiesMultiplier:1.12,maintenanceMultiplier:.62})
 });
 function normalizePolicyId(value){
  const id=String(value||DEFAULT_POLICY_ID);
  return Object.prototype.hasOwnProperty.call(POLICY_PROFILES,id)?id:DEFAULT_POLICY_ID;
 }
 function policyProfile(value){return POLICY_PROFILES[normalizePolicyId(value)];}
 function calculatePolicyOutput(baseValue,policyId){
  const base=Math.max(0,Number(baseValue)||0);
  return roundMoney(base*policyProfile(policyId).productivityMultiplier);
 }
 function calculateFinancials(input={}){
  const values=input&&typeof input==="object"?input:{};
  const grossIncomePerSecond=Math.max(0,Number(values.grossIncomePerSecond??values.grossIncome)||0);
  const policy=policyProfile(values.policyId??values.policy),staff=calculateStaffPayroll(values);
  const baseGrossIncomePerSecond=grossIncomePerSecond;
  const gross=calculatePolicyOutput(baseGrossIncomePerSecond,policy.id);
  const basePayrollPerSecond=staff.totalPayrollPerSecond;
  const deskPayrollPerSecond=roundMoney(staff.deskPayrollPerSecond*policy.payrollMultiplier);
  const specialistPayrollPerSecond=roundMoney(staff.specialistPayrollPerSecond*policy.payrollMultiplier);
  const payrollPerSecond=roundMoney(deskPayrollPerSecond+specialistPayrollPerSecond);
  const utilitiesPerSecond=roundMoney(staff.employeeCount*OPERATING_RATES.utilities*policy.utilitiesMultiplier);
  const assetValue=Math.max(0,Number(values.assetValue)||0);
  const maintenancePerSecond=roundMoney(assetValue*OPERATING_RATES.assetMaintenancePerSecond*policy.maintenanceMultiplier);
  const expensesPerSecond=roundMoney(payrollPerSecond+utilitiesPerSecond+maintenancePerSecond);
  const netIncomePerSecond=roundMoney(gross-expensesPerSecond);
  return {
   policyId:policy.id,assetValue,baseGrossIncomePerSecond,grossIncomePerSecond:gross,
   payrollPerSecond,basePayrollPerSecond,deskPayrollPerSecond,specialistPayrollPerSecond,
   employeeCount:staff.employeeCount,agencyCount:staff.agencyCount,branchCount:staff.branchCount,
   utilitiesPerSecond,maintenancePerSecond,expensesPerSecond,netIncomePerSecond,
   profitMarginPercent:gross>0?roundMoney(netIncomePerSecond/gross*100):0
  };
 }
 function settleCashFlow(balance,reserve,delta){
  const roundRate=value=>Math.round((value+Number.EPSILON)*1e8)/1e8;
  let cash=Math.max(0,Number(balance)||0),buffer=Math.max(0,Number(reserve)||0),flow=Number(delta);
  if(!Number.isFinite(flow))flow=0;
  if(flow>=0)cash=roundRate(cash+flow);
  else{
   let loss=-flow;
   const cashUsed=Math.min(cash,loss);cash=roundRate(cash-cashUsed);loss=roundRate(loss-cashUsed);
   const reserveUsed=Math.min(buffer,loss);buffer=roundRate(buffer-reserveUsed);loss=roundRate(loss-reserveUsed);
   return {balance:cash,reserve:buffer,cashUsed,reserveUsed,unfunded:Math.max(0,loss)};
  }
  return {balance:cash,reserve:buffer,cashUsed:0,reserveUsed:0,unfunded:0};
 }
 function transferReserve(balance,reserve,amount,direction){
  const cash=Math.max(0,Number(balance)||0),buffer=Math.max(0,Number(reserve)||0),value=Math.max(0,Math.floor(Number(amount)||0));
  if(!value)return {ok:false,reason:"amount",balance:cash,reserve:buffer,transferred:0};
  if(direction==="deposit"){
   const transferred=Math.min(cash,value);
   if(!transferred)return {ok:false,reason:"cash",balance:cash,reserve:buffer,transferred:0};
   return {ok:true,reason:null,balance:cash-transferred,reserve:buffer+transferred,transferred};
  }
  if(direction==="withdraw"){
   const transferred=Math.min(buffer,value);
   if(!transferred)return {ok:false,reason:"reserve",balance:cash,reserve:buffer,transferred:0};
   return {ok:true,reason:null,balance:cash+transferred,reserve:buffer-transferred,transferred};
  }
  return {ok:false,reason:"direction",balance:cash,reserve:buffer,transferred:0};
 }
 function estimateRunway(balance,reserve,netIncomePerSecond){
  const burn=Math.max(0,-(Number(netIncomePerSecond)||0)),liquidity=Math.max(0,Number(balance)||0)+Math.max(0,Number(reserve)||0);
  return burn>1e-8?liquidity/burn:null;
 }
 function capitalOperationProfile(kind,team={}){
  const roles=team&&typeof team==="object"?team:{};
  const count=id=>clamp(Math.floor(Number(roles[id])||0),0,6);
  if(kind==="trade"){
   const profile={
    durationMs:90000,
    successChance:clamp(.68+count("trader")*.07+count("riskAnalyst")*.04,.68,.90),
    riskReduction:clamp(count("riskAnalyst")*.18,0,.35),
    winMin:.07,winMax:.20,lossMin:.08,lossMax:.25
   };
   profile.expectedReturn=profile.successChance*(profile.winMin+profile.winMax)/2-(1-profile.successChance)*(profile.lossMin+(profile.lossMax-profile.lossMin)/2*(1-profile.riskReduction));
   return profile;
  }
  if(kind==="invest"){
   const profile={
    durationMs:240000,
    successChance:clamp(.68+count("investmentAnalyst")*.06+count("portfolioManager")*.04,.68,.90),
    riskReduction:clamp(count("portfolioManager")*.18,0,.36),
    winMin:.08,winMax:.22,lossMin:.10,lossMax:.28
   };
   profile.expectedReturn=profile.successChance*(profile.winMin+profile.winMax)/2-(1-profile.successChance)*(profile.lossMin+(profile.lossMax-profile.lossMin)/2*(1-profile.riskReduction));
   return profile;
  }
  return null;
 }
 function resolveCapitalOperation(kind,stake,team={},successRoll=Math.random(),returnRoll=Math.random()){
  const profile=capitalOperationProfile(kind,team),amount=Math.max(0,Math.floor(Number(stake)||0));
  if(!profile||!amount)return {ok:false,reason:"invalid"};
  const success=clamp(Number(successRoll)||0,0,1)<profile.successChance,roll=clamp(Number(returnRoll)||0,0,1);
  const change=success
   ?profile.winMin+roll*(profile.winMax-profile.winMin)
   :-(profile.lossMin+roll*(profile.lossMax-profile.lossMin)*(1-profile.riskReduction));
  return {
   ok:true,success,stake:amount,payout:Math.max(0,Math.round(amount*(1+change))),
   change,successChance:profile.successChance,riskReduction:profile.riskReduction,durationMs:profile.durationMs
  };
 }
 return {OPERATING_RATES,SPECIALIST_SALARIES,DEFAULT_POLICY_ID,POLICY_PROFILES,normalizePolicyId,policyProfile,calculatePolicyOutput,employeeProductivity,teamProductivity,calculateStaffPayroll,calculateDemand,calculateClientReputationDelta,marketBenefits,calculateFinancials,settleCashFlow,transferReserve,estimateRunway,capitalOperationProfile,resolveCapitalOperation};
});
