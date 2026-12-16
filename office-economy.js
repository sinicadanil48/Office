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
 const OPERATING_RATES=Object.freeze({payroll:0,deskSalaryPerSecond:0,utilities:0,maintenance:0,assetMaintenancePerSecond:0});
 const SPECIALIST_SALARIES=Object.freeze({
  agency:Object.freeze({creative:0,account:0,analyst:0,producer:0}),
  branch:Object.freeze({media_strategist:0,content_producer:0,trader:0,risk_analyst:0,investment_analyst:0,portfolio_manager:0})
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
  const comfortScore=clamp(Number(values.comfortScore)||0,0,100);
  const receptionLevel=clamp(Number(values.receptionLevel)||0,0,20);
  const reputationMultiplier=roundMoney(.75+reputation*.005+comfortScore*.0015+receptionLevel*.06);
  const baseDemand=2.5+builtFloors*1.2+Math.min(6,completedContracts*.35)+Math.min(8,audience/800)+branches*.45+Math.min(2.4,developmentNodes*.12)+receptionLevel*.65;
  const demandUnits=roundMoney(baseDemand*reputationMultiplier);
  const utilization=workstations?clamp(demandUnits/workstations,.35,1.18):1;
  const servedWorkstations=roundMoney(Math.min(workstations,demandUnits));
  const idleWorkstations=roundMoney(Math.max(0,workstations-servedWorkstations));
  return {workstations,reputation,comfortScore,receptionLevel,reputationMultiplier,baseDemand:roundMoney(baseDemand),demandUnits,utilization,servedWorkstations,idleWorkstations,overCapacity:idleWorkstations>0};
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
  balanced:Object.freeze({id:"balanced",name:"Сбалансированная",description:"Стабильная производительность, стандартная усталость команды и базовый доход по резерву.",productivityMultiplier:1,payrollMultiplier:1,utilitiesMultiplier:1,maintenanceMultiplier:1,fatigueMultiplier:1,reputationMultiplier:1,contractRewardMultiplier:1,contractSpeedBonus:0,reserveApyMultiplier:1}),
  lean:Object.freeze({id:"lean",name:"Режим резерва",description:"−8% выручка офиса, но +50% доходность резерва ликвидности и −25% усталость персонала.",productivityMultiplier:.92,payrollMultiplier:.72,utilitiesMultiplier:.82,maintenanceMultiplier:1.30,fatigueMultiplier:.75,reputationMultiplier:1,contractRewardMultiplier:1,contractSpeedBonus:0,reserveApyMultiplier:1.5}),
  growth:Object.freeze({id:"growth",name:"Экспансия",description:"+16% выручка офиса и +10% скорость контрактов, но +25% усталость команды.",productivityMultiplier:1.16,payrollMultiplier:1.38,utilitiesMultiplier:1.22,maintenanceMultiplier:1.15,fatigueMultiplier:1.25,reputationMultiplier:.9,contractRewardMultiplier:1,contractSpeedBonus:.10,reserveApyMultiplier:.75}),
  premium:Object.freeze({id:"premium",name:"Премиум-сервис",description:"+8% выручка, +15% к наградам контрактов, +25% к росту репутации и −15% усталость.",productivityMultiplier:1.08,payrollMultiplier:1.22,utilitiesMultiplier:1.12,maintenanceMultiplier:.62,fatigueMultiplier:.85,reputationMultiplier:1.25,contractRewardMultiplier:1.15,contractSpeedBonus:.05,reserveApyMultiplier:1.15})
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
 const COMFORT_POINTS=Object.freeze({
  plant_cactus:4,plant_monstera:6,plant_palm:8,
  painting_1:4,painting_2:6,painting_3:9,
  bookshelf:7,watercooler:4,coffee:4,foodmachine:5,
  glass_partition_1:3,glass_partition_2:5,glass_wall_door:5,
  reception:5,manager:4
 });
 function calculateComfortScore(layout){
  const list=Array.isArray(layout)?layout.filter(o=>o&&typeof o.type==="string"):[];
  let points=0,greenery=0,art=0,amenities=0,hasDesk=false,hasCare=false,hasComfort=false,hasLead=false,hasSec=false;
  list.forEach(o=>{
   const t=o.type,lvl=Math.max(1,Number(o.level)||1);
   const base=COMFORT_POINTS[t]||0;
   if(base>0)points+=base+(lvl-1)*1.5;
   if(t.startsWith("plant_")){greenery++;hasComfort=true;}
   else if(t.startsWith("painting_")||t==="bookshelf"||t.startsWith("glass_")){art++;hasComfort=true;}
   else if(t==="coffee"||t==="watercooler"||t==="foodmachine"){amenities++;hasCare=true;}
   if(t==="desk")hasDesk=true;
   if(t==="manager"||t==="ceo"||t==="reception")hasLead=true;
   if(t==="security"||t==="itsec"||t==="sysadmin")hasSec=true;
  });
  const score=clamp(Math.round(points),0,100);
  const tierLabel=score>=80?"Флагманский комфорт":score>=50?"Уютный офис":score>=20?"Базовая среда":"Стартовый минимум";
  let setCount=0;
  if(hasDesk&&hasCare&&hasComfort)setCount=1;
  if(setCount&&hasLead)setCount=2;
  if(setCount&&hasSec)setCount=3;
  const setBonus=setCount===3?.24:setCount===2?.18:setCount===1?.12:0;
  const comfortIncomeBonus=roundMoney(score*.0018);
  const stressReliefBonus=roundMoney(score*.0035);
  return {points:roundMoney(points),score,tierLabel,greenery,art,amenities,hasDesk,hasCare,hasComfort,hasLead,hasSec,setCount,setBonus,comfortIncomeBonus,stressReliefBonus};
 }
 function objectCenter(o){
  if(!o)return {x:0,y:0};
  const wide=o.type==="reception"||o.type==="meeting"||o.type==="agency_studio"||o.type==="agency_project"||o.type==="agency_contract_hub";
  const rot=((Number(o.rot)||0)%2)!==0;
  const w=o.type==="watercooler"||o.type?.startsWith("plant_")?.5:wide?(rot?1:2):1;
  const h=o.type==="watercooler"||o.type?.startsWith("plant_")||o.type==="foodmachine"||o.type==="bookshelf"?.5:wide?(rot?2:1):1;
  return {x:(Number(o.x)||0)+w/2,y:(Number(o.y)||0)+h/2};
 }
 function calculateObjectSynergies(layout,target){
  const list=Array.isArray(layout)?layout.filter(o=>o&&typeof o.type==="string"):[];
  const comfort=calculateComfortScore(list);
  const managerCount=list.filter(o=>o.type==="manager").length;
  const receptionLevel=list.filter(o=>o.type==="reception").reduce((s,o)=>s+Math.max(1,Number(o.level)||1),0);
  const floorAuraPct=Math.min(25,managerCount*10)+Math.round((comfort.comfortIncomeBonus+comfort.setBonus)*100);
  if(!target)return {receivedBonus:0,auraPercentGiven:0,affectedDesks:0,links:[],comfort,managerCount,receptionLevel,floorAuraPct};
  const tc=objectCenter(target),links=[];
  let coffeeBonus=0,serverBonus=0,decorBonus=0,affectedDesks=0;
  const isComfortProvider=target.type?.startsWith("plant_")||target.type?.startsWith("painting_")||target.type==="bookshelf"||target.type==="watercooler"||target.type==="foodmachine";
  const isTechProvider=target.type==="coffee"||target.type==="server";
  list.forEach(o=>{
   if(o===target)return;
   const oc=objectCenter(o);
   const dist=Math.abs(oc.x-tc.x)+Math.abs(oc.y-tc.y);
   if(target.type==="desk"){
    if(dist<=1.55){
     if(o.type==="coffee"){const v=.25*(1+Math.min(3,(Number(o.level)||1)-1)*.2);coffeeBonus+=v;links.push({object:o,kind:"coffee",bonus:v});}
     else if(o.type==="server"){const v=.15*(1+Math.max(0,(Number(o.level)||1)-1)*.1);serverBonus+=v;links.push({object:o,kind:"server",bonus:v});}
     else if(o.type?.startsWith("plant_")||o.type?.startsWith("painting_")||o.type==="bookshelf"){const v=o.type==="plant_palm"||o.type==="painting_3"||o.type==="bookshelf"?.08:.06;decorBonus+=v;links.push({object:o,kind:"comfort",bonus:v});}
     else if(o.type==="watercooler"||o.type==="foodmachine"){const v=.06;decorBonus+=v;links.push({object:o,kind:"care",bonus:v});}
    }
   }else if((isTechProvider||isComfortProvider)&&o.type==="desk"&&dist<=1.55){
    affectedDesks++;
    const v=target.type==="coffee"?.25*(1+Math.min(3,(Number(target.level)||1)-1)*.2):target.type==="server"?.15*(1+Math.max(0,(Number(target.level)||1)-1)*.1):(target.type==="plant_palm"||target.type==="painting_3"||target.type==="bookshelf"?.08:.06);
    links.push({object:o,kind:target.type==="coffee"?"coffee":target.type==="server"?"server":"comfort",bonus:v});
   }else if((target.type==="manager"||target.type==="reception")&&(o.type==="desk"||o.type==="ceo"||o.type?.startsWith("it"))){
    affectedDesks++;
   }
  });
  decorBonus=Math.min(.32,decorBonus);
  const managerBonus=target.type==="desk"||target.type?.startsWith("it")?Math.min(.25,managerCount*.10):0;
  const receivedBonus=roundMoney(coffeeBonus+serverBonus+decorBonus+managerBonus);
  return {receivedBonus,coffeeBonus:roundMoney(coffeeBonus),serverBonus:roundMoney(serverBonus),decorBonus:roundMoney(decorBonus),managerBonus:roundMoney(managerBonus),affectedDesks,links,comfort,managerCount,receptionLevel,floorAuraPct};
 }
 function calculateReserveYieldPerSecond(reserve,policyId){
  const buffer=Math.max(0,Number(reserve)||0);
  if(buffer<=0)return 0;
  const profile=policyProfile(policyId);
  // 0.036% per minute base compound rate (~$0.6/sec per $100k reserve), boosted up to 1.5x by "lean" reserve policy
  const ratePerSec=(0.00036/60)*Math.max(.5,Number(profile.reserveApyMultiplier)||1);
  return roundMoney(buffer*ratePerSec);
 }
 function calculatePaybackSeconds(cost,deltaIncomePerSecond){
  const c=Math.max(0,Number(cost)||0),d=Number(deltaIncomePerSecond)||0;
  if(c<=0||d<=1e-6)return null;
  return Math.round(c/d);
 }
 function calculateFinancials(input={}){
  const values=input&&typeof input==="object"?input:{};
  const grossIncomePerSecond=Math.max(0,Number(values.grossIncomePerSecond??values.grossIncome)||0);
  const policy=policyProfile(values.policyId??values.policy),staff=calculateStaffPayroll(values);
  // Office is a growth Tycoon: employee headcount and infrastructure never trigger recurring cash deductions.
  // Staff condition, demand and workstation uptime affect production; capital is spent only on player-chosen purchases.
  const zero=0,netIncomePerSecond=roundMoney(grossIncomePerSecond);
  return {
   policyId:policy.id,assetValue:Math.max(0,Number(values.assetValue)||0),grossIncomePerSecond,
   payrollPerSecond:zero,basePayrollPerSecond:zero,deskPayrollPerSecond:zero,specialistPayrollPerSecond:zero,
   employeeCount:staff.employeeCount,agencyCount:staff.agencyCount,branchCount:staff.branchCount,
   utilitiesPerSecond:zero,maintenancePerSecond:zero,expensesPerSecond:zero,netIncomePerSecond,
   profitMarginPercent:grossIncomePerSecond>0?100:0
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
 return {OPERATING_RATES,SPECIALIST_SALARIES,DEFAULT_POLICY_ID,POLICY_PROFILES,COMFORT_POINTS,normalizePolicyId,policyProfile,calculatePolicyOutput,employeeProductivity,teamProductivity,calculateStaffPayroll,calculateDemand,calculateClientReputationDelta,calculateComfortScore,calculateObjectSynergies,calculateReserveYieldPerSecond,calculatePaybackSeconds,marketBenefits,calculateFinancials,settleCashFlow,transferReserve,estimateRunway,capitalOperationProfile,resolveCapitalOperation};
});
