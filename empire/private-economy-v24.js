/* V34 private continuation only. Money policy remains V27; branch point pacing fixed by stage. Fixed era/floor prices, calibrated against aggregate empire income. No network or writes. */
(function(root){
 "use strict";
 const schemes=Object.freeze({
  0:Object.freeze({unlock:200000000,floorCash:[0,0,18000000,55000000,120000000,240000000],floorRep:[0,0,55,105,170,270],output:[1,4.5,7,10,14,20],referenceRate:Object.freeze([0,6000,10000,16000,25000,39000]),workSecondsPerPoint:300,dailyWorkCap:150,productiveMinutes:[0,0,20,35,50,70],types:[0,0,4,6,8,10]}),
  1:Object.freeze({unlock:850000000,floorCash:[0,0,80000000,170000000,340000000,600000000],floorRep:[0,0,70,140,220,350],output:[1,19,28,40,58,80],referenceRate:Object.freeze([0,55000,75000,105000,145000,200000]),workSecondsPerPoint:360,dailyWorkCap:170,productiveMinutes:[0,0,25,40,60,90],types:[0,0,4,6,8,10]})
 });
 const ciaGate=Object.freeze({prestige:2500,types:3}),hackerGate=Object.freeze({earned:850,workEarned:650,types:10,operations:5,floor5Minutes:45});
 const unit=180,missionReward=12;
 const config=p=>schemes[p]||null,unitFor=p=>config(p)?.workSecondsPerPoint||unit,nonnegative=n=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;
 // Reference rates never read a live wallet, payroll, temporary boost or owned count.
 // The number attached to each item is the fixed price in minutes of its era's
 // expected aggregate flow, not an individual payback promise. Early small
 // workspaces take ~8–15 minutes at $5k/s; premium stations ~15–30+.
 const objectMinutes=Object.freeze({desk:8,reception:9,sysadmin:10,media_ads:11,itservice:11,manager:12,security:12,agency_project:13,server:14,agency_studio:14,trade_terminal:15,meeting:16,itdev:17,ceo:19,media_studio:18,agency_contract_hub:21,invest_terminal:22,itinfra:24,itsec:26,
 // Non-earning infrastructure stays accessible, without $2k token prices.
 coffee:2.5,watercooler:2,foodmachine:3,bookshelf:2,lounge_sofa:2.5,lounge_tv:3.5,plant_monstera:1,wall_partition:1.5,wall_partition_small:1,wall_door:1.5,glass_partition_1:1.5,glass_partition_2:2,glass_wall_door:2});
 const programMinutes=Object.freeze({analysis:20,coordination:22,infrastructure:32,advanced_team:28,media:30,resources:42});
 const floorIndex=f=>Math.max(1,Math.min(5,Math.floor(Number(f)||1)));
 function referenceRate(path,f){return config(path)?.referenceRate[floorIndex(f)]||0;}
 // Preserve earned discounts, but branch pacing is never erased by stacked old-tree
 // promotions. No selling or disabling a station can lower a catalogue price.
 function discounted(raw,discount){const d=Math.min(.20,Math.max(0,Number(discount)||0));return Math.max(10000,Math.round(raw*(1-d)/10000)*10000);}
 function objectPrice(path,f,type,discount=0){const rate=referenceRate(path,f);return rate?discounted(rate*60*(objectMinutes[type]??1.5),discount):null;}
 function upgradePrice(path,f,type,level,discount=0){const base=objectPrice(path,f,type);if(base===null)return null;return discounted(base*.30*Math.pow(1.65,Math.max(0,Math.floor(Number(level)||1)-1)),discount);}
 function programPrice(path,program){const rate=referenceRate(path,program.floor);return rate?discounted(rate*60*(programMinutes[program.id]||25),0):null;}
 function savingSeconds(cost,totalRate){return Number(totalRate)>0&&Number(cost)>0?Number(cost)/Number(totalRate):null;}

 const calendarDay=now=>Math.floor(now/86400000);
 function dayStatus(account,path,now=Date.now()){
  const cap=config(path)?.dailyWorkCap||Infinity,previous=account?.dailyWork||{},today=calendarDay(now);
  // A clock rollback does not replenish today's quota. Production should
  // use the authoritative server date if these private rules are migrated.
  const day=Math.max(today,Number.isInteger(previous.day)?previous.day:today);
  // Retain the actual accrued history even when an existing quota was larger.
  const used=day===previous.day?nonnegative(previous.points):0;
  return {day,cap,used,left:Math.max(0,cap-used)};
 }
 function creditWork(account,path,seconds,now=Date.now()){
  // Fixed branch tier; neither the wallet nor any reversible income toggle changes the unit.
  const workUnit=unitFor(path),earned=Math.max(0,nonnegative(account.repCarry)+nonnegative(seconds)),gained=Math.floor(earned/workUnit),carry=earned-gained*workUnit;
  const daily=dayStatus(account,path,now),award=Math.min(gained,daily.left);
  return {award,carry,daily:{day:daily.day,points:daily.used+award},workEarned:nonnegative(account.workEarned)+award};
 }
 function floorRequirement(account,path,id,types){
  const c=config(path),f=id-1;
  if(!c)return {types,neededTypes:[0,0,4,6,8,10][id]||0,seconds:0,neededSeconds:0,operation:true,ready:types>=([0,0,4,6,8,10][id]||0)};
  const seconds=nonnegative(account?.floorActiveSeconds?.[f]),neededSeconds=(c.productiveMinutes[id]||0)*60,operation=Object.keys(account?.operationClaims||{}).some(k=>k.startsWith(f+":")&&account.operationClaims[k]);
  const neededTypes=c.types[id]||0;
  return {types,neededTypes,seconds,neededSeconds,operation,ready:types>=neededTypes&&seconds>=neededSeconds&&operation};
 }
 function nextMission(account,f,projectCount){
  for(let i=0;i<projectCount;i++)if(!account?.operationClaims?.[f+":"+i])return i;
  return -1;
 }
 const api={schemes,ciaGate,hackerGate,unit,unitFor,missionReward,config,dayStatus,creditWork,floorRequirement,nextMission,objectMinutes,referenceRate,objectPrice,upgradePrice,programPrice,savingSeconds};
 if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PrivateEconomyV24=api;
})(globalThis);
