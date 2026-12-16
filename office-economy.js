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
 const OPERATING_RATES=Object.freeze({
  payroll:.12,
  utilities:.035,
  maintenance:.025,
  assetMaintenancePerSecond:.00000012
 });
 const DEFAULT_POLICY_ID="balanced";
 const POLICY_PROFILES=Object.freeze({
  balanced:Object.freeze({id:"balanced",name:"Сбалансированная",description:"Базовый режим: стабильные расходы и обычная производительность.",productivityMultiplier:1,payrollMultiplier:1,utilitiesMultiplier:1,maintenanceMultiplier:1}),
  lean:Object.freeze({id:"lean",name:"Экономия",description:"−8% выпуск · −28% ФОТ · −18% коммунальные · +30% обслуживание. Подходит офисам с большим количеством пассивных активов.",productivityMultiplier:.92,payrollMultiplier:.72,utilitiesMultiplier:.82,maintenanceMultiplier:1.30}),
  growth:Object.freeze({id:"growth",name:"Экспансия",description:"+16% выпуск · +38% ФОТ · +22% коммунальные · +15% обслуживание. Выгоднее при высокой загрузке рабочих мест.",productivityMultiplier:1.16,payrollMultiplier:1.38,utilitiesMultiplier:1.22,maintenanceMultiplier:1.15}),
  premium:Object.freeze({id:"premium",name:"Премиум-сервис",description:"+8% выпуск · +22% ФОТ · +12% коммунальные · −38% обслуживание. Снижает нагрузку на обслуживание дорогих активов.",productivityMultiplier:1.08,payrollMultiplier:1.22,utilitiesMultiplier:1.12,maintenanceMultiplier:.62})
 });
 function normalizePolicyId(value){
  const id=String(value||DEFAULT_POLICY_ID);
  return Object.prototype.hasOwnProperty.call(POLICY_PROFILES,id)?id:DEFAULT_POLICY_ID;
 }
 function policyProfile(value){return POLICY_PROFILES[normalizePolicyId(value)];}
 function calculateFinancials(input={}){
  const values=input&&typeof input==="object"?input:{};
  const grossIncomePerSecond=Math.max(0,Number(values.grossIncomePerSecond??values.grossIncome)||0);
  const assetValue=Math.max(0,Number(values.assetValue)||0);
  const policy=policyProfile(values.policyId??values.policy);
  const roundRate=value=>Math.round((value+Number.EPSILON)*1e8)/1e8;
  const payrollPerSecond=roundRate(grossIncomePerSecond*OPERATING_RATES.payroll*policy.payrollMultiplier);
  const utilitiesPerSecond=roundRate(grossIncomePerSecond*OPERATING_RATES.utilities*policy.utilitiesMultiplier);
  const maintenancePerSecond=roundRate((grossIncomePerSecond*OPERATING_RATES.maintenance+assetValue*OPERATING_RATES.assetMaintenancePerSecond)*policy.maintenanceMultiplier);
  const expensesPerSecond=roundRate(payrollPerSecond+utilitiesPerSecond+maintenancePerSecond);
  const netIncomePerSecond=roundRate(grossIncomePerSecond-expensesPerSecond);
  return {
   policyId:policy.id,assetValue,grossIncomePerSecond,payrollPerSecond,utilitiesPerSecond,maintenancePerSecond,
   expensesPerSecond,netIncomePerSecond,
   profitMarginPercent:grossIncomePerSecond>0?roundRate(netIncomePerSecond/grossIncomePerSecond*100):0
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
 return {OPERATING_RATES,DEFAULT_POLICY_ID,POLICY_PROFILES,normalizePolicyId,policyProfile,employeeProductivity,teamProductivity,calculateFinancials,settleCashFlow,transferReserve,estimateRunway,capitalOperationProfile,resolveCapitalOperation};
});
