(function(root,factory){
 const api=factory(root);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeIPOSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
 "use strict";
 const EconomyConfig=(typeof root!=="undefined"&&root&&root.OfficeEconomyConfig)||(typeof require==="function"?require("./economy-config.js"):null);
 const IPO_CFG=(EconomyConfig&&EconomyConfig.IPO_CONFIG)||{minCapital:80000000,cycleCapitalStep:40000000,maxCycleCapital:400000000,baseCycleStars:3,maxCycleBaseStars:7,maxStartCapital:100000,baseStartCapital:2500,starStartCapital:2500,cycleStartCapital:1500,furnitureValNorm:2500000,operatingPerkRate:0.04};
 const MIN_CAPITAL=IPO_CFG.minCapital;
 // Release-wide maintenance switch. Existing stars, shares and perks remain usable.
 const NEW_CYCLES_ENABLED=false;
 const PAUSED_MESSAGE="Перерождение временно закрыто. Текущий прогресс и заработанные бонусы сохранены.";
 function newCycleValue(value){
  if(value==null)return 0;
  if((typeof value!=="string"&&typeof value!=="number")||! /^\d{1,15}(?:[.]\d{1,6})?$/.test(String(value)))return null;
  return Number(value);
 }
 function snapshotIpo(layoutOrEndgame){
  if(Array.isArray(layoutOrEndgame))return layoutOrEndgame.find(item=>item&&item.type==="__meta")?.endgame?.ipo||{};
  return layoutOrEndgame?.ipo||{};
 }
 function snapshotHasNewCycle(previous,next){
  const before=snapshotIpo(previous),after=snapshotIpo(next);
  return ["cycles","lastIpoAt"].some(key=>{
   const a=newCycleValue(before[key]),b=newCycleValue(after[key]);
   return a!==null&&b!==null&&b>a;
  });
 }
 const PERKS={
  construction:{name:"Архитектурный консалтинг",description:"Снижает стоимость возведения этажей на 3,5% за уровень.",costs:[1,2,3,5],max:4},
  furniture:{name:"Оптовые закупки",description:"Снижает стоимость мебели и оборудования на 4% за уровень.",costs:[1,2,3,5],max:4},
  attack:{name:"Атакующий пакет акций",description:"+5% к атаке башни за уровень.",costs:[2,3,4,6,8],max:5},
  defense:{name:"Защитный пакет акций",description:"+5% к броне башни и защита ELO от потерь.",costs:[2,3,4,6,8],max:5},
  contracts:{name:"Диверсифицированный портфель",description:"+1 дополнительный слот контрактов за уровень.",costs:[3,5],max:2},
  operating:{name:"Эффективность корпорации",description:"Увеличивает весь доход компании на 4% за уровень.",costs:[2,3,5,7],max:4}
 };
 const SKINS=[
  {id:"standard",name:"Классический",unlock:0,copy:"Фирменная архитектура корпорации",colors:["#718b96","#d6ae6b"]},
  {id:"cyberpunk",name:"Неоновый Киберпанк",unlock:1,copy:"Тёмный металл, бирюзовые и фиолетовые контуры",colors:["#21d4d8","#8e5cff"]},
  {id:"golden",name:"Золотой Эмират",unlock:2,copy:"Золотые перекрытия, тёплое стекло и шпиль",colors:["#e8c26b","#fff0a8"]}
 ];
 function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
 function whole(n){return Math.max(0,Math.floor(Number(n)||0));}
 function requiredCapital(cycles){return Math.min(IPO_CFG.maxCycleCapital||400000000,MIN_CAPITAL+(IPO_CFG.cycleCapitalStep||40000000)*whole(cycles));}
 function create(options){
  const settings=options||{};
  // The dormant algorithm can be exercised in CommonJS unit tests only; browser callers cannot opt out of maintenance.
  const enabled=NEW_CYCLES_ENABLED||(typeof module!=="undefined"&&module.exports&&settings.newCyclesEnabled===true);
  const getState=typeof settings.getState==="function"?settings.getState:()=>({endgame:{}});
  const getEnd=()=>{const state=getState()||{};if(!state.endgame)state.endgame={};return state.endgame;};
  const getIpo=()=>{const end=getEnd();if(!end.ipo)end.ipo={lifetimeStars:0,availableStars:0,spentStars:0,shares:0,cycles:0,selectedSkin:"standard",unlockedSkins:["standard"],tree:{}};return end.ipo;};
  const metrics=()=>{const value=typeof settings.getMetrics==="function"?settings.getMetrics()||{}:{};const state=getState()||{};return {
   balance:whole(Number(state.balance)+Math.max(0,Number(state.treasuryReserve)||0)),freeCash:whole(state.balance),liquidityReserve:whole(state.treasuryReserve),furnitureValue:whole(value.furnitureValue),averageLevel:Math.max(1,Number(value.averageLevel)||1),
   rankedWins:whole(value.rankedWins),elo:clamp(whole(value.elo),0,5000)
  };};
  const hasPenthouse=()=>typeof settings.hasPenthouse==="function"&&!!settings.hasPenthouse();
  function getPreview(){
   const m=metrics(),ipo=getIpo(),cycles=whole(ipo.cycles),minimumCapital=requiredCapital(cycles);
   const valuationCapital=Math.max(m.balance,minimumCapital),capitalFactor=Math.sqrt(valuationCapital/minimumCapital);
   const furnitureFactor=Math.sqrt((m.furnitureValue/(IPO_CFG.furnitureValNorm||2500000))*Math.max(.5,m.averageLevel));
   const leagueFactor=Math.min(5,Math.log1p(m.rankedWins)*.7+Math.max(0,m.elo)/700);
   const baseStars=Math.min(IPO_CFG.maxCycleBaseStars||7,(IPO_CFG.baseCycleStars||3)+cycles);
   const bonusStars=Math.max(0,Math.floor(.55*capitalFactor+.24*furnitureFactor+.16*leagueFactor)-1);
   const stars=Math.min(20,baseStars+bonusStars);
   const shares=Math.max(100,Math.floor(valuationCapital/5000+m.furnitureValue/2000+m.rankedWins*150+Math.max(0,m.elo)*10));
   const nextLifetime=whole(ipo.lifetimeStars)+stars;
   const nextCycle=whole(ipo.cycles)+1;
   const startCapital=Math.min(IPO_CFG.maxStartCapital||100000,(IPO_CFG.baseStartCapital||2500)+nextLifetime*(IPO_CFG.starStartCapital||2500)+Math.max(0,nextCycle-1)*(IPO_CFG.cycleStartCapital||1500));
   const firstSkin=nextCycle===1?"cyberpunk":nextCycle===2?"golden":null;
   return {balance:m.balance,freeCash:m.freeCash,liquidityReserve:m.liquidityReserve,furnitureValue:m.furnitureValue,averageLevel:m.averageLevel,rankedWins:m.rankedWins,elo:m.elo,stars,shares,minimumCapital,
    sharePrice:Math.max(1,Math.floor(valuationCapital/Math.max(1,shares))),startCapital,nextLifetime,nextCycle,firstSkin,
    estimatedAtTarget:m.balance<minimumCapital,capitalFactor,furnitureFactor,leagueFactor};
  }
  function getEligibility(){
   const m=metrics(),penthouse=hasPenthouse(),minimumCapital=requiredCapital(getIpo().cycles),capital=m.balance>=minimumCapital,reasons=[];
   if(!enabled)reasons.push(PAUSED_MESSAGE);
   if(!penthouse)reasons.push("Сначала постройте физический этаж 05 · Пентхаус.");
   if(!capital)reasons.push("Для IPO цикла №"+(whole(getIpo().cycles)+1)+" требуется не менее $"+minimumCapital.toLocaleString("ru-RU")+".");
   return {ready:enabled&&penthouse&&capital,paused:!enabled,penthouse,capital,balance:m.balance,freeCash:m.freeCash,liquidityReserve:m.liquidityReserve,minimumCapital,reasons};
  }
  function canPerform(){return getEligibility().ready;}
  function persist(){
   try{if(typeof settings.save==="function")settings.save();}catch(error){console.warn("IPO save failed",error);}
   try{if(typeof settings.onChange==="function")settings.onChange();}catch(error){console.warn("IPO refresh failed",error);}
  }
  function perform(){
   if(!enabled){if(typeof settings.toast==="function")settings.toast(PAUSED_MESSAGE);return {ok:false,reason:"ipo-paused",message:PAUSED_MESSAGE};}
   const startAt="floor1";
   const gate=getEligibility();if(!gate.ready){const message=gate.reasons.join(" ");if(typeof settings.toast==="function")settings.toast(message);return {ok:false,reason:"locked",message};}
   const state=getState()||{},ipo=getIpo(),offer=getPreview(),cycle=offer.nextCycle;
   ipo.lifetimeStars=whole(ipo.lifetimeStars)+offer.stars;
   ipo.availableStars=whole(ipo.availableStars)+offer.stars;
   ipo.shares=whole(ipo.shares)+offer.shares;
   ipo.cycles=cycle;ipo.startupCapital=offer.startCapital;ipo.lastIpoAt=Date.now();
   ipo.unlockedSkins=Array.isArray(ipo.unlockedSkins)?ipo.unlockedSkins:["standard"];
   if(offer.firstSkin&&!ipo.unlockedSkins.includes(offer.firstSkin))ipo.unlockedSkins.push(offer.firstSkin);
   ipo.lastDeal={cycle,stars:offer.stars,shares:offer.shares,capital:offer.balance,furnitureValue:offer.furnitureValue,rankedWins:offer.rankedWins,elo:offer.elo,startCapital:offer.startCapital,at:ipo.lastIpoAt,startAt};
   const holdingId=state.endgame?.holdings?.myHoldingId,holding=state.endgame?.holdings?.directory?.find(item=>item.id===holdingId);
   if(holding&&Array.isArray(state.endgame.holdings.events)){
    state.endgame.holdings.events.push({id:"ipo_"+Date.now().toString(36),text:String(state.endgame.identity?.playerName||"Игрок")+" провёл IPO №"+cycle+" · +"+offer.stars+" ★ · "+offer.shares.toLocaleString("ru-RU")+" акций",kind:"ipo",holdingId,at:ipo.lastIpoAt});
    state.endgame.holdings.events=state.endgame.holdings.events.slice(-40);
   }
   if(typeof settings.resetCompany==="function")settings.resetCompany(startAt,offer.startCapital);
   else{state.balance=offer.startCapital;state.prestige=0;state.totalEarned=0;}
   if(typeof settings.toast==="function")settings.toast("IPO завершено: +"+offer.stars+" ★ · "+offer.shares.toLocaleString("ru-RU")+" акций. Новый квартал открыт.");
   persist();
   return {ok:true,offer,cycle,unlockedSkin:offer.firstSkin,startAt};
  }
  function getPerks(){
   const ipo=getIpo(),tree=ipo.tree||{};
   return Object.keys(PERKS).map(id=>{
    const def=PERKS[id],level=whole(tree[id]),cost=level<def.max?def.costs[level]:null;
    return {id,name:def.name,description:def.description,level,max:def.max,cost,available:whole(ipo.availableStars),maxed:level>=def.max};
   });
  }
  function buyPerk(id){
   const def=PERKS[id];if(!def)return {ok:false,reason:"unknown"};
   const ipo=getIpo(),tree=ipo.tree||(ipo.tree={}),level=whole(tree[id]);
   if(level>=def.max)return {ok:false,reason:"maxed"};
   const cost=def.costs[level];if(whole(ipo.availableStars)<cost){if(typeof settings.toast==="function")settings.toast("Недостаточно свободных ★ Престижа");return {ok:false,reason:"stars",cost};}
   ipo.availableStars=whole(ipo.availableStars)-cost;ipo.spentStars=whole(ipo.spentStars)+cost;tree[id]=level+1;
   persist();if(typeof settings.toast==="function")settings.toast("Постоянный перк улучшен: "+def.name);
   return {ok:true,id,level:level+1,cost};
  }
  function setSkin(id){
   const skin=SKINS.find(item=>item.id===id),ipo=getIpo();if(!skin)return false;
   if(!Array.isArray(ipo.unlockedSkins)||!ipo.unlockedSkins.includes(id)){if(typeof settings.toast==="function")settings.toast("Этот архитектурный стиль ещё не открыт");return false;}
   ipo.selectedSkin=id;
   try{settings.applySkin?.(id);}catch(error){console.warn("Tower skin apply failed",error);}
   persist();if(typeof settings.toast==="function")settings.toast("Стиль башни изменён: "+skin.name);
   return true;
  }
  function getStatus(){
   const gate=getEligibility(),p=getPreview(),ipo=getIpo();
   return {...gate,preview:p,lifetimeStars:whole(ipo.lifetimeStars),availableStars:whole(ipo.availableStars),spentStars:whole(ipo.spentStars),shares:whole(ipo.shares),cycles:whole(ipo.cycles),selectedSkin:ipo.selectedSkin,unlockedSkins:[...(ipo.unlockedSkins||["standard"])]};
  }
  return {MIN_CAPITAL,PERKS,SKINS,PAUSED_MESSAGE,getPreview,getEligibility,getStatus,canPerform,perform,getPerks,buyPerk,setSkin};
 }
 return Object.freeze({MIN_CAPITAL,PERKS,SKINS,NEW_CYCLES_ENABLED,PAUSED_MESSAGE,snapshotHasNewCycle,requiredCapital,create});
});