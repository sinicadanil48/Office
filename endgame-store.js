(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeEndgameStore=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const DISTRICTS=[
  {id:"city",name:"Деловой центр · Сити",short:"Сити",icon:"🏙",description:"Главный финансовый кластер мегаполиса.",bonusLabel:"+20% к доходу участников",bonus:{income:.20},defense:55},
  {id:"tech",name:"Технопарк",short:"Технопарк",icon:"⚙",description:"Исследовательские лаборатории и высокотехнологичные корпорации.",bonusLabel:"+12% к урону умений инженера и авангарда",bonus:{classDamage:.12},defense:48},
  {id:"port",name:"Промышленный порт",short:"Порт",icon:"⚓",description:"Логистика, склады, промышленность и грузовые терминалы.",bonusLabel:"−15% к стоимости стройки и мебели",bonus:{constructionDiscount:.15,furnitureDiscount:.15},defense:62},
  {id:"finance",name:"Финансовый квартал",short:"Финансы",icon:"🏦",description:"Банки и расчётные центры распределяют дивиденды в казну.",bonusLabel:"Ежедневные дивиденды в казну",bonus:{dailyTreasury:1},defense:58},
  {id:"government",name:"Правительственный сектор",short:"Сектор",icon:"🏛",description:"Административный центр и стратегические объекты.",bonusLabel:"+15% к защите башни и престижу",bonus:{defense:.15,prestige:.15},defense:72},
  {id:"suburb",name:"Стартовый пригород",short:"Пригород",icon:"🏘",description:"Защищённая учебная зона для начинающих корпораций.",bonusLabel:"Без потери ELO в этой зоне",bonus:{eloSafe:true},defense:30}
 ];
 const PERKS={
  buildSpeed:{name:"Инженерный штат",description:"Снижение цены строительства этажей на 3% за уровень.",max:5,cost:rank=>rank+1},
  furnitureDiscount:{name:"Оптовые закупки",description:"Снижение стоимости мебели и улучшений на 5% за уровень.",max:5,cost:rank=>rank+1},
  pvpPower:{name:"Боевой синдикат",description:"+5% к атаке и защите башни за уровень.",max:5,cost:rank=>rank+2},
  contractSlots:{name:"Диверсифицированный портфель",description:"+1 дополнительный активный слот контрактов за уровень.",max:2,cost:rank=>rank+3}
 };
 const BOT_HOLDINGS=[
  {id:"bot-helix",name:"Helix Dynamics",tag:"HLX",emblem:"◈",color:"#40c8c0",minElo:900,rating:1840,level:4,treasury:184000,xp:184000,online:3,description:"Технологический холдинг"},
  {id:"bot-atlas",name:"Atlas Capital",tag:"ATL",emblem:"♜",color:"#d5a84e",minElo:1200,rating:2210,level:5,treasury:326000,xp:326000,online:4,description:"Инвестиционная группа"},
  {id:"bot-forge",name:"Forge Industries",tag:"FRG",emblem:"⬡",color:"#e27a53",minElo:700,rating:1620,level:3,treasury:92000,xp:92000,online:2,description:"Промышленный оператор"},
  {id:"bot-nova",name:"Nova Consortium",tag:"NVA",emblem:"✦",color:"#9c7bea",minElo:1500,rating:2480,level:5,treasury:410000,xp:410000,online:5,description:"Элитный корпоративный союз"}
 ];
 const BOT_NAMES=["@helix_ceo","@atlas_prime","@forge_ops","@nova_director","@quantum_exec","@urban_titan"];
 const clone=value=>JSON.parse(JSON.stringify(value));
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
 function createInitial(identity={}){
  const now=Date.now();
  const directory=BOT_HOLDINGS.map((h,index)=>({...clone(h),isBot:true,createdAt:now-index*86400000,members:Array.from({length:Math.min(5,h.level+1)},(_,i)=>({id:h.id+"-m"+i,username:BOT_NAMES[(index+i)%BOT_NAMES.length],role:i===0?"president":i===1?"vice":"shareholder",elo:h.rating-100+i*35,weeklyContribution:(index+2)*(i+1)*1250,online:i<(h.online||0),joinedAt:now-i*86400000}))}));
  const owners={city:"bot-atlas",tech:"bot-helix",techport:"bot-forge",port:"bot-forge",finance:"bot-atlas",government:"bot-nova",suburb:null};
  const items=DISTRICTS.map((d,i)=>({ ...clone(d),ownerId:owners[d.id]??(i===1?"bot-helix":null),influence:100,defensePoints:d.defense,challengeProgress:{},lastBattleAt:0,roundEndsAt:now+86400000,lastRewardAt:0,garrisonName:"Городской гарнизон"}));
  return {version:1,ipo:{count:0,lifetimeStars:0,shares:0,startingCapital:2500,spentStars:0,perks:{buildSpeed:0,furnitureDiscount:0,pvpPower:0,contractSlots:0},unlockedSkins:["standard"],selectedSkin:"standard",history:[]},holdings:{ownId:null,directory,chat:[],events:[],weeklyContribution:0,weekStartedAt:now},districts:{selectedId:"city",nextRewardAt:now+86400000,nextAiActionAt:now+90000,items}};
 }
 function normalize(value,identity={}){
  const seed=createInitial(identity),s=value&&typeof value==="object"?value:{};
  const ipo=s.ipo&&typeof s.ipo==="object"?s.ipo:{};
  const perks={...seed.ipo.perks,...(ipo.perks||{})};
  Object.keys(PERKS).forEach(id=>perks[id]=clamp(Math.floor(perks[id]),0,PERKS[id].max));
  const unlocked=Array.isArray(ipo.unlockedSkins)?ipo.unlockedSkins.filter(x=>["standard","cyberpunk","golden"].includes(x)):["standard"];
  if(!unlocked.includes("standard"))unlocked.unshift("standard");
  const selected=unlocked.includes(ipo.selectedSkin)?ipo.selectedSkin:"standard";
  const holdings=s.holdings&&typeof s.holdings==="object"?s.holdings:{};
  const directory=Array.isArray(holdings.directory)?holdings.directory.filter(h=>h&&typeof h==="object").map(h=>({...h,id:String(h.id||""),name:String(h.name||"Холдинг").slice(0,40),tag:String(h.tag||"HLD").slice(0,5).toUpperCase(),color:/^#[0-9a-f]{6}$/i.test(h.color)?h.color:"#b58b4b",emblem:String(h.emblem||"◈").slice(0,4),minElo:clamp(h.minElo,0,5000),rating:clamp(h.rating,100,5000),level:clamp(Math.floor(h.level),1,10),treasury:Math.max(0,Number(h.treasury)||0),xp:Math.max(0,Number(h.xp)||0),members:Array.isArray(h.members)?h.members.slice(0,30):[],isBot:!!h.isBot})):seed.holdings.directory;
  seed.holdings.directory.forEach(bot=>{if(!directory.some(h=>h.id===bot.id))directory.push(bot);});
  const districts=s.districts&&typeof s.districts==="object"?s.districts:{};
  const rawItems=Array.isArray(districts.items)?districts.items:[];
  const items=seed.districts.items.map(base=>{
   const raw=rawItems.find(x=>x&&x.id===base.id)||{};
   return {...base,...raw,ownerId:raw.ownerId===null?null:(raw.ownerId||base.ownerId),influence:clamp(raw.influence??100,0,100),defensePoints:clamp(raw.defensePoints??base.defensePoints,0,100),challengeProgress:raw.challengeProgress&&typeof raw.challengeProgress==="object"?raw.challengeProgress:{},roundEndsAt:Math.max(0,Number(raw.roundEndsAt)||base.roundEndsAt)};
  });
  return {version:1,ipo:{count:clamp(Math.floor(ipo.count),0,1000),lifetimeStars:clamp(Math.floor(ipo.lifetimeStars),0,100000),shares:Math.max(0,Math.floor(Number(ipo.shares)||0)),startingCapital:clamp(ipo.startingCapital??2500,2500,250000),spentStars:clamp(Math.floor(ipo.spentStars),0,100000),perks,unlockedSkins:unlocked,selectedSkin:selected,history:Array.isArray(ipo.history)?ipo.history.slice(-12):[]},holdings:{ownId:holdings.ownId&&directory.some(h=>h.id===holdings.ownId)?String(holdings.ownId):null,directory,chat:Array.isArray(holdings.chat)?holdings.chat.slice(-60):[],events:Array.isArray(holdings.events)?holdings.events.slice(-80):[],weeklyContribution:Math.max(0,Number(holdings.weeklyContribution)||0),weekStartedAt:Math.max(0,Number(holdings.weekStartedAt)||Date.now())},districts:{selectedId:items.some(d=>d.id===districts.selectedId)?districts.selectedId:"city",nextRewardAt:Math.max(0,Number(districts.nextRewardAt)||Date.now()+86400000),nextAiActionAt:Math.max(0,Number(districts.nextAiActionAt)||Date.now()+90000),items}};
 }
 function myHolding(endgame){return endgame?.holdings?.directory?.find(h=>h.id===endgame?.holdings?.ownId)||null;}
 function ownedDistricts(endgame){const id=endgame?.holdings?.ownId;return id?(endgame?.districts?.items||[]).filter(d=>d.ownerId===id):[];}
 function modifiers(endgame){
  const state=endgame&&typeof endgame==="object"?endgame:{},ipo=state.ipo||{},holdings=state.holdings||{},districts=state.districts||{};
  const holding=(holdings.directory||[]).find(h=>h.id===holdings.ownId)||null,items=districts.items||[];
  const has=id=>items.some(d=>d.id===id&&d.ownerId===holdings.ownId&&!!holdings.ownId);
  const perk=ipo.perks||{},stars=clamp(ipo.lifetimeStars,0,100000);
  return Object.freeze({
   incomeMultiplier:(1+.15*stars)*(holding&&holding.level>=2?1.10:1)*(has("city")?1.20:1),
   prestigeMultiplier:has("government")?1.15:1,
   constructionDiscount:Math.min(.38,(Number(perk.buildSpeed)||0)*.03+(has("port")?.15:0)),
   furnitureDiscount:Math.min(.38,(Number(perk.furnitureDiscount)||0)*.05+(has("port")?.15:0)),
   attackMultiplier:(1+(Number(perk.pvpPower)||0)*.05)*(holding&&holding.level>=3?1.03:1),
   defenseMultiplier:(1+(Number(perk.pvpPower)||0)*.05)*(has("government")?1.15:1)*(holding&&holding.level>=3?1.08:1),
   classDamageMultiplier:has("tech")?1.12:1,
   eloSafe:has("suburb"),
   eloLossProtection:holding&&holding.level>=4?.25:0,
   contractSlots:1+(Number(perk.contractSlots)||0),
   holdingIncomeBonus:holding&&holding.level>=2?.10:0
  });
 }
 function addEvent(endgame,kind,text,at=Date.now()){
  const h=endgame.holdings;h.events=Array.isArray(h.events)?h.events:[];h.events.unshift({id:"evt_"+at.toString(36)+"_"+Math.random().toString(36).slice(2,7),kind:String(kind||"update"),text:String(text||"Событие").slice(0,220),at});h.events=h.events.slice(0,80);
 }
 return Object.freeze({version:1,DISTRICTS,PERKS,BOT_HOLDINGS,createInitial,normalize,myHolding,ownedDistricts,modifiers,addEvent});
});