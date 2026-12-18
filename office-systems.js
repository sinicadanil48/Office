"use strict";
(function(root){
 function visitorOdds(rec,manager,comfort,skill){
  const sim=rec.employeeSim||{};
  const bonus=Math.round((rec.level||1)+skill*2+Math.min(10,comfort/5)+((sim.energy??100)-(sim.stress||0))/10);
  const tip=Math.max(15,Math.min(55,30+bonus));
  const deal=manager?Math.min(90-tip,Math.max(20,25+Math.round(bonus/2)+(manager.level||1))):0;
  return {tip,deal,decline:100-tip-deal};
 }
 function visitorOutcome(odds,roll){
  return roll*100<odds.tip?"tip":roll*100<odds.tip+odds.deal?"deal":"decline";
 }
 const itRates={itservice:1,itdev:2,itinfra:3,itsec:4};
 function floorTeam(layout){
  const roles=new Set();
  let meeting=0,it=0;
  for(const {type} of layout){
   if(type==="meeting")meeting=Math.min(8,meeting+4);
   if(itRates[type]&&!roles.has(type)){roles.add(type);it+=itRates[type];}
  }
  return {meeting,it,total:meeting+it};
 }
 function floorEffect(type){
  if(itRates[type])return "+"+itRates[type]+"% к доходу этажа один раз за профиль";
  return ({
   meeting:"+4% к доходу этажа за стол, до 8%",
   reception:"Приём гостей · чаевые $20 или направление к менеджеру",
   manager:"Сделки $75–400 · усиливает IT-столы",
   sysadmin:"Ремонт рабочих мест",security:"Защита офиса",
   agency_studio:"Производство агентства",agency_project:"Проекты агентства",
   agency_contract_hub:"Крупные контракты",media_ads:"Рекламные кампании",
   media_studio:"Производство контента",trade_terminal:"Торговые сделки",invest_terminal:"Инвестиции"
  })[type]||"";
 }
 const extra={
  creative:{reward:4},account:{speed:4},analyst:{reward:2,speed:1},producer:{speed:3,reward:2},
  media_strategist:{audience:6},content_producer:{reward:5}
 };
 function specialty(team){
  const result={speed:0,reward:0,audience:0};
  for(const {role} of team)for(const key of Object.keys(result))result[key]+=(extra[role]?.[key]||0)/100;
  return result;
 }
 const api={specialty,floorTeam,floorEffect,visitorOdds,visitorOutcome};
 if(typeof module!=="undefined")module.exports=api;
 else root.OfficeSystems=api;
})(globalThis);
