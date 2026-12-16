(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeEconomy=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const roundMoney=value=>Math.round((Number(value)||0)*100)/100;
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
 const SPECIALIST_SALARIES=Object.freeze({branch:Object.freeze({media_strategist:0,content_producer:0,trader:0,risk_analyst:0,investment_analyst:0,portfolio_manager:0})});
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
 function calculatePaybackSeconds(cost,deltaIncomePerSecond){
  const c=Math.max(0,Number(cost)||0),d=Number(deltaIncomePerSecond)||0;
  if(c<=0||d<=1e-6)return null;
  return Math.round(c/d);
 }
 function marketBenefits(input={}){
  const values=input&&typeof input==="object"?input:{};
  const analysts=Math.max(0,Math.floor(Number(values.analysts)||0));
  const managers=Math.max(0,Math.floor(Number(values.managers)||0));
  const portfolioUnlocked=values.portfolioUnlocked===true;
  const feeDiscount=clamp(analysts*.025+managers*.015+(portfolioUnlocked?.025:0),0,.5);
  const dividendMultiplier=clamp(1+analysts*.04+managers*.06+(portfolioUnlocked?.08:0),1,2.5);
  return {feeDiscount,dividendMultiplier};
 }
 function calculateDemand(input={}){
  const v=input&&typeof input==="object"?input:{};
  const workstations=Math.max(0,Number(v.workstations)||0);
  const completedContracts=Math.max(0,Number(v.completedContracts)||0);
  const audience=Math.max(0,Number(v.audience)||0);
  const builtFloors=Math.max(0,Number(v.builtFloors)||0);
  const branches=Math.max(0,Number(v.branches)||0);
  const developmentNodes=Math.max(0,Number(v.developmentNodes)||0);
  const reputation=clamp(Number(v.reputation??50)||0,0,100);
  const comfortScore=clamp(Number(v.comfortScore)||0,0,100);
  const receptionLevel=Math.max(0,Number(v.receptionLevel)||0);
  const demandUnits=Math.max(0,1+builtFloors*1.5+completedContracts*.35+audience/450+branches*1.2+developmentNodes*.18+reputation*.015+comfortScore*.01+receptionLevel*.5);
  const utilization=workstations>0?clamp(demandUnits/workstations,0,1):1;
  return {workstations,demandUnits,utilization,overCapacity:demandUnits>workstations,comfortScore,reputation};
 }
 function calculateClientReputationDelta(input={}){
  const v=input&&typeof input==="object"?input:{};
  const quality=clamp(Number(v.quality)||0,0,1);
  const productivity=clamp(Number(v.workforceProductivity??1)||0,0,1);
  return roundMoney(quality*productivity*4);
 }
 function calculateFinancials(input={}){
  const values=input&&typeof input==="object"?input:{};
  const grossIncomePerSecond=Math.max(0,Number(values.grossIncomePerSecond??values.grossIncome)||0);
  return {grossIncomePerSecond,netIncomePerSecond:grossIncomePerSecond,expensesPerSecond:0,profitMarginPercent:grossIncomePerSecond>0?100:0};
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
 return {SPECIALIST_SALARIES,COMFORT_POINTS,stat,employeeProductivity,teamProductivity,calculateComfortScore,objectCenter,calculateObjectSynergies,calculateDemand,calculateClientReputationDelta,calculatePaybackSeconds,marketBenefits,calculateFinancials,capitalOperationProfile,resolveCapitalOperation};
});
