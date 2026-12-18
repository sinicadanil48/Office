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
 const teams=[
  ["it","IT",/^IT/],["agency","Агентство",/^Агентство/],["media","Медиа",/^Медиа/],
  ["trade","Торговля",/^Торгов/],["invest","Инвестиции",/^Инвестицион|^Инвестиции/],
  ["operations","Управление и сервис",/Руководство|приёма|Административный|Безопасность/]
 ];
 function teamCategory(person){
  return teams.find(([, , pattern])=>pattern.test(person.department))?.[0]||"other";
 }
 function teamCategories(roster){
  const counts=new Map();
  for(const person of roster){const id=teamCategory(person);counts.set(id,(counts.get(id)||0)+1);}
  return [{id:"all",label:"Все",count:roster.length},
   ...[...teams,["other","Другие"]].filter(([id])=>counts.has(id)).map(([id,label])=>({id,label,count:counts.get(id)}))];
 }
 const byName=new Intl.Collator("ru",{numeric:true,sensitivity:"base"});
 function teamPage(roster,{category,query,sort,page}){
  const terms=query.toLocaleLowerCase("ru").replace(/ё/g,"е").trim().split(/\s+/).filter(Boolean);
  const matching=roster.filter(person=>{
   if(category!=="all"&&teamCategory(person)!==category)return false;
   if(!terms.length)return true;
   const content=[person.name,person.department,person.location,person.effect,person.status].join(" ").toLocaleLowerCase("ru").replace(/ё/g,"е");
   return terms.every(term=>content.includes(term));
  });
  const floor=person=>person.floorId??Infinity;
  matching.sort((a,b)=>{
   if(sort==="floor"&&floor(a)!==floor(b))return floor(a)-floor(b);
   if(sort==="level"&&a.careerXp!==b.careerXp)return b.careerXp-a.careerXp;
   return byName.compare(a.name,b.name);
  });
  const size=20,pages=Math.max(1,Math.ceil(matching.length/size));
  const index=Math.max(0,Math.min(pages-1,page));
  return {people:matching.slice(index*size,(index+1)*size),page:index,pages,total:matching.length};
 }
 const api={teamCategories,teamPage,specialty,floorTeam,floorEffect,visitorOdds,visitorOutcome};
 if(typeof module!=="undefined")module.exports=api;
 else root.OfficeSystems=api;
})(globalThis);
