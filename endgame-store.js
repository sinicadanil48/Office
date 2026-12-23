(function(root,factory){
 const api=factory(root);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeEndgameStore=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
 "use strict";
 const EconomyConfig=(typeof root!=="undefined"&&root&&root.OfficeEconomyConfig)||(typeof require==="function"?require("./economy-config.js"):null);
 const VERSION=1,DAY=86400000;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const int=(v,f=0)=>Number.isFinite(Number(v))?Math.floor(Number(v)):f;
 const safeColor=v=>/^#[0-9a-f]{6}$/i.test(String(v||""))?String(v):"#718096";
 const DISTRICTS=[
  {id:"city-center",name:"Деловой центр · Сити",short:"Сити",icon:"🏙",kind:"business",bonusTitle:"+20% к доходу",description:"Главный деловой кластер усиливает базовый доход всех участников холдинга.",bonus:{income:.20,treasuryDaily:2500},defense:34,ownerId:"ai-northstar"},
  {id:"technopark",name:"Технопарк",short:"Технопарк",icon:"⌘",kind:"technology",bonusTitle:"+12% к урону умений",description:"Инженеры и Авангард наносят больше урона активными умениями.",bonus:{classDamage:.12,treasuryDaily:2200},defense:30,ownerId:"ai-vertex"},
  {id:"industrial-port",name:"Промышленный порт",short:"Порт",icon:"⚓",kind:"industry",bonusTitle:"−15% к строительству и мебели",description:"Складские мощности снижают стоимость строительства этажей и мебели.",bonus:{constructionDiscount:.15,furnitureDiscount:.15,treasuryDaily:3000},defense:38,ownerId:"ai-iron"},
  {id:"financial-quarter",name:"Финансовый квартал",short:"Финансы",icon:"₿",kind:"finance",bonusTitle:"Ежедневные дивиденды",description:"Казна холдинга получает ежедневную выплату за контроль финансового центра.",bonus:{dividends:7500,treasuryDaily:7500},defense:42,ownerId:"ai-northstar"},
  {id:"government-sector",name:"Правительственный сектор",short:"Правительство",icon:"⚖",kind:"government",bonusTitle:"+15% к защите и +5% к престижу",description:"Административная инфраструктура усиливает защиту башни и репутацию.",bonus:{defense:.15,prestige:.05,treasuryDaily:2500},defense:48,ownerId:"ai-vertex"},
  {id:"starter-suburb",name:"Стартовый пригород",short:"Пригород",icon:"⌂",kind:"starter",bonusTitle:"Без потери ELO",description:"Учебная зона для новичков. За бои в секторе рейтинг не теряется.",bonus:{eloSafe:true,treasuryDaily:1000},defense:18,ownerId:null},
  {id:"harbor-docks",name:"Доковый район",short:"Доковый",icon:"⚓",kind:"logistics",bonusTitle:"+8% к щитам",description:"Логистический узел укрепляет защитные системы башни.",bonus:{shield:.08,treasuryDaily:2000},defense:28,ownerId:"ai-iron"},
  {id:"innovation-campus",name:"Инновационный кампус",short:"Кампус",icon:"✧",kind:"research",bonusTitle:"+5% к доходу и атаке",description:"Исследовательские центры поддерживают коммерческие и боевые операции.",bonus:{income:.05,attack:.05,treasuryDaily:2800},defense:32,ownerId:null}
 ];
 const BOT_HOLDINGS=[
  {id:"ai-northstar",name:"Northstar Capital",tag:"NSC",color:"#37b9b1",emblem:"✦",rating:1460,level:3,xp:18500,treasury:128000,minElo:900,isAI:true,districtIds:["city-center","financial-quarter"],members:[
   {id:"bot-nsc-01",username:"@northstar_ceo",role:"president",elo:1680,weeklyContribution:18400,online:true,isAI:true},
   {id:"bot-nsc-02",username:"@market_maker",role:"vice",elo:1510,weeklyContribution:12600,online:true,isAI:true},
   {id:"bot-nsc-03",username:"@blue_chip",role:"shareholder",elo:1390,weeklyContribution:7400,online:false,isAI:true},
   {id:"bot-nsc-04",username:"@quant_alpha",role:"shareholder",elo:1280,weeklyContribution:5200,online:true,isAI:true}
  ]},
  {id:"ai-vertex",name:"Vertex Dynamics",tag:"VTX",color:"#9c76ed",emblem:"◈",rating:1320,level:2,xp:7800,treasury:74000,minElo:1000,isAI:true,districtIds:["technopark","government-sector"],members:[
   {id:"bot-vtx-01",username:"@vertex_founder",role:"president",elo:1510,weeklyContribution:14900,online:true,isAI:true},
   {id:"bot-vtx-02",username:"@cyber_fox",role:"vice",elo:1370,weeklyContribution:9000,online:false,isAI:true},
   {id:"bot-vtx-03",username:"@bytepilot",role:"shareholder",elo:1180,weeklyContribution:4200,online:true,isAI:true}
  ]},
  {id:"ai-iron",name:"Iron Harbor Group",tag:"IRON",color:"#d69a4a",emblem:"⬢",rating:1140,level:2,xp:5200,treasury:52000,minElo:850,isAI:true,districtIds:["industrial-port","harbor-docks"],members:[
   {id:"bot-iron-01",username:"@iron_chair",role:"president",elo:1420,weeklyContribution:12100,online:false,isAI:true},
   {id:"bot-iron-02",username:"@dockmaster",role:"vice",elo:1130,weeklyContribution:6800,online:true,isAI:true},
   {id:"bot-iron-03",username:"@steel_ops",role:"shareholder",elo:1050,weeklyContribution:3100,online:true,isAI:true}
  ]}
 ];
 function defaultMap(now){
  return {selectedDistrictId:"city-center",lastTickAt:now,nextAiAt:now+6*60*1000,districts:DISTRICTS.map(d=>({
   id:d.id,name:d.name,short:d.short,icon:d.icon,kind:d.kind,bonusTitle:d.bonusTitle,description:d.description,bonus:Object.assign({},d.bonus),
   ownerId:d.ownerId,defensePoints:d.defense,baseDefensePoints:d.defense,fortificationBonus:0,influenceByHolding:{},lastBattleAt:0,lastAttackAt:0,fortifiedUntil:0,
   nextRewardAt:now+DAY,rewardIntervalMs:DAY,attackCooldownUntil:0
  }))};
 }
 const points=(n,v)=>clamp(int(n)-(Number(v)===2?0:1000),0,5000);
 BOT_HOLDINGS.forEach(h=>{h.rating=points(h.rating,1);h.minElo=points(h.minElo,1);h.members.forEach(m=>m.elo=points(m.elo,1));});
 function createDefault(identity={}){
  const now=Date.now();
  return {
   version:VERSION,
   ipo:{lifetimeStars:0,availableStars:0,spentStars:0,shares:0,cycles:0,selectedSkin:"standard",unlockedSkins:["standard"],tree:{construction:0,furniture:0,attack:0,defense:0,contracts:0,operating:0},startupCapital:2500,lastIpoAt:0,lastDeal:null},
   holdings:{eloVersion:2,myHoldingId:null,directory:BOT_HOLDINGS.map(h=>JSON.parse(JSON.stringify(h))),events:[],chat:[],invitations:[],lastWeeklyReset:now},
   map:defaultMap(now),
   identity:{playerId:String(identity.playerId||""),playerName:String(identity.playerName||"Директор")}
  };
 }
 function normalize(input={},identity={}){
  const base=createDefault(identity),raw=input&&typeof input==="object"?input:{};
  const ipo=raw.ipo&&typeof raw.ipo==="object"?raw.ipo:{};
  const unlocked=Array.isArray(ipo.unlockedSkins)?ipo.unlockedSkins.filter(x=>["standard","cyberpunk","golden"].includes(x)):["standard"];
  if(!unlocked.includes("standard"))unlocked.unshift("standard");
  const lifetimeStars=clamp(int(ipo.lifetimeStars),0,10000000),spentStars=clamp(int(ipo.spentStars),0,lifetimeStars);
  base.ipo={
   lifetimeStars,availableStars:clamp(int(ipo.availableStars,lifetimeStars-spentStars),0,lifetimeStars),spentStars,
   shares:clamp(int(ipo.shares),0,1e12),cycles:clamp(int(ipo.cycles),0,100000),
   selectedSkin:unlocked.includes(ipo.selectedSkin)?ipo.selectedSkin:"standard",unlockedSkins:[...new Set(unlocked)],
   tree:Object.assign({},base.ipo.tree,ipo.tree||{}),startupCapital:clamp(int(ipo.startupCapital,2500),2500,10000000),
   lastIpoAt:Math.max(0,Number(ipo.lastIpoAt)||0),lastDeal:ipo.lastDeal&&typeof ipo.lastDeal==="object"?ipo.lastDeal:null
  };
  Object.keys(base.ipo.tree).forEach(id=>{base.ipo.tree[id]=clamp(int(base.ipo.tree[id]),0,id==="contracts"?2:id==="construction"||id==="furniture"||id==="operating"?4:5);});
  const holdings=raw.holdings&&typeof raw.holdings==="object"?raw.holdings:{};
  const supplied=Array.isArray(holdings.directory)?holdings.directory:[];
  const byId=new Map();
  supplied.forEach(h=>{
   if(!h||typeof h!=="object"||!h.id)return;
   const source=BOT_HOLDINGS.find(bot=>bot.id===String(h.id)),defaultValue=source||{};
   const members=Array.isArray(h.members)?h.members:defaultValue.members||[];
   byId.set(String(h.id),{
    id:String(h.id).slice(0,80),name:String(h.name||defaultValue.name||"Корпоративный холдинг").slice(0,42),
    tag:String(h.tag||defaultValue.tag||"HOLD").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5)||"HOLD",
    color:safeColor(h.color||defaultValue.color),emblem:String(h.emblem||defaultValue.emblem||"◈").slice(0,3),
    description:String(h.description||defaultValue.description||"").slice(0,240),
    entryType:["open","request","closed"].includes(h.entryType)?h.entryType:(defaultValue.entryType||"open"),
    rating:h.rating==null?(defaultValue.rating??0):points(h.rating,holdings.eloVersion),level:clamp(int(h.level,1),1,10),
    xp:clamp(int(h.xp),0,1e9),treasury:clamp(int(h.treasury),0,1e12),power:clamp(int(h.power),0,1e12),
    weeklyBattleScore:clamp(int(h.weeklyBattleScore),0,1e12),totalBattleScore:clamp(int(h.totalBattleScore),0,1e12),
    minElo:h.minElo==null?(defaultValue.minElo??0):points(h.minElo,holdings.eloVersion),minPrestige:clamp(int(h.minPrestige),0,1e9),minLevel:clamp(int(h.minLevel),0,100000),
    applications:Array.isArray(h.applications)?h.applications.slice(-50).map(a=>({id:String(a?.id||""),playerId:String(a?.playerId||""),username:String(a?.username||"@директор").slice(0,40),elo:points(a?.elo,holdings.eloVersion),prestige:clamp(int(a?.prestige),0,1e9),level:clamp(int(a?.level),0,100000),at:Math.max(0,Number(a?.at)||0)})):[],
    isAI:!!h.isAI||!!defaultValue.isAI,districtIds:Array.isArray(h.districtIds)?h.districtIds.map(String).slice(0,8):[],
    upgrades:Object.assign({},h.upgrades||{}),
    members:members.slice(0,30).map((m,index)=>({
     id:String(m?.id||("member-"+index)).slice(0,80),username:String(m?.username||"@акционер").slice(0,40),
     role:["president","vice","veteran","shareholder"].includes(m?.role)?m.role:(m?.role==="officer"?"vice":"shareholder"),
     elo:points(m?.elo,Array.isArray(h.members)?holdings.eloVersion:2),weeklyContribution:clamp(int(m?.weeklyContribution),0,1e10),weeklyBattleScore:clamp(int(m?.weeklyBattleScore),0,1e10),totalBattleScore:clamp(int(m?.totalBattleScore),0,1e12),
     online:!!m?.online,isAI:!!m?.isAI,lastSeen:Math.max(0,Number(m?.lastSeen)||0)
    }))
   });
  });
  BOT_HOLDINGS.forEach(bot=>{if(!byId.has(bot.id))byId.set(bot.id,JSON.parse(JSON.stringify(bot)));});
  base.holdings={eloVersion:2,
   myHoldingId:holdings.myHoldingId&&byId.has(String(holdings.myHoldingId))?String(holdings.myHoldingId):null,
   directory:[...byId.values()].slice(0,80),
   events:Array.isArray(holdings.events)?holdings.events.slice(-40).map(e=>({id:String(e.id||""),text:String(e.text||"").slice(0,180),at:Math.max(0,Number(e.at)||0),kind:String(e.kind||"event"),holdingId:e.holdingId?String(e.holdingId):null})):[],
   chat:Array.isArray(holdings.chat)?holdings.chat.slice(-50).map(m=>({id:String(m.id||""),userId:String(m.userId||""),username:String(m.username||"@акционер").slice(0,40),text:String(m.text||"").slice(0,180),at:Math.max(0,Number(m.at)||0),holdingId:m.holdingId?String(m.holdingId):null})):[],
   invitations:Array.isArray(holdings.invitations)?holdings.invitations.slice(-100).map(inv=>({id:String(inv.id||""),holdingId:String(inv.holdingId||""),playerId:String(inv.playerId||""),username:String(inv.username||"@директор").slice(0,40),invitedBy:String(inv.invitedBy||"").slice(0,40),at:Math.max(0,Number(inv.at)||0)})):[],
   lastWeeklyReset:Math.max(0,Number(holdings.lastWeeklyReset)||Date.now())
  };
  const map=raw.map&&typeof raw.map==="object"?raw.map:{},saved=Array.isArray(map.districts)?map.districts:[];
  const savedById=new Map(saved.filter(d=>d&&typeof d==="object").map(d=>[String(d.id),d]));
  const validOwners=new Set(base.holdings.directory.map(h=>h.id)),now=Date.now();
  base.map={
   selectedDistrictId:String(map.selectedDistrictId||"city-center"),
   lastTickAt:Math.max(0,Number(map.lastTickAt)||now),
   nextAiAt:Math.max(0,Number(map.nextAiAt)||now+6*60*1000),
   districts:DISTRICTS.map(def=>{
    const d=savedById.get(def.id)||{},ownerPresent=Object.prototype.hasOwnProperty.call(d,"ownerId");
    const owner=ownerPresent?(typeof d.ownerId==="string"&&validOwners.has(d.ownerId)?d.ownerId:null):def.ownerId;
    const influence=d.influenceByHolding&&typeof d.influenceByHolding==="object"?d.influenceByHolding:{},safeInfluence={};
    Object.keys(influence).slice(0,20).forEach(id=>{if(validOwners.has(id))safeInfluence[id]=clamp(int(influence[id]),0,200);});
    let fortifiedUntil=Math.max(0,Number(d.fortifiedUntil)||0);
    const rawDefense=clamp(int(d.defensePoints,def.defense),0,100),hasFortificationData=d.baseDefensePoints!==undefined&&d.baseDefensePoints!==null&&d.fortificationBonus!==undefined&&d.fortificationBonus!==null;
    let baseDefensePoints=rawDefense,fortificationBonus=0,defensePoints=rawDefense;
    if(hasFortificationData){
     baseDefensePoints=clamp(int(d.baseDefensePoints,rawDefense),0,100);
     fortificationBonus=clamp(int(d.fortificationBonus),0,100-baseDefensePoints);
     if(fortifiedUntil>now)defensePoints=clamp(baseDefensePoints+fortificationBonus,0,100);
     else{fortificationBonus=0;defensePoints=baseDefensePoints;fortifiedUntil=0;}
    }else if(fortifiedUntil>0){
     const legacyBase=Math.min(rawDefense,Math.max(28,def.defense)),legacyBonus=Math.min(18,Math.max(0,rawDefense-legacyBase));
     baseDefensePoints=legacyBase;
     if(fortifiedUntil>now){fortificationBonus=legacyBonus;defensePoints=legacyBase+legacyBonus;}
     else{fortificationBonus=0;defensePoints=legacyBase;fortifiedUntil=0;}
    }
    return {
     id:def.id,name:def.name,short:def.short,icon:def.icon,kind:def.kind,bonusTitle:def.bonusTitle,description:def.description,bonus:Object.assign({},def.bonus),
     ownerId:owner,defensePoints,baseDefensePoints,fortificationBonus,influenceByHolding:safeInfluence,
     lastBattleAt:Math.max(0,Number(d.lastBattleAt)||0),lastAttackAt:Math.max(0,Number(d.lastAttackAt)||0),
     fortifiedUntil,nextRewardAt:Math.max(0,Number(d.nextRewardAt)||now+DAY),
     rewardIntervalMs:DAY,attackCooldownUntil:Math.max(0,Number(d.attackCooldownUntil)||0)
    };
   })
  };
  if(!base.map.districts.some(d=>d.id===base.map.selectedDistrictId))base.map.selectedDistrictId="city-center";
  base.identity={playerId:String(identity.playerId||raw.identity?.playerId||""),playerName:String(identity.playerName||raw.identity?.playerName||"Директор")};
  return base;
 }
 function modifiers(endgame={}){
  const safe=endgame&&typeof endgame==="object"?endgame:{},ipo=safe.ipo||{},tree=ipo.tree||{};
  const holdings=safe.holdings||{},directory=Array.isArray(holdings.directory)?holdings.directory:[];
  const myId=holdings.myHoldingId,holding=directory.find(h=>h.id===myId)||null,level=holding?Number(holding.level)||1:1;
  let districtIncome=0,classDamage=0,construction=0,furniture=0,defense=0,attack=0,prestige=0,shield=0,eloSafe=false;
  const districts=Array.isArray(safe.map?.districts)?safe.map.districts:[];
  districts.forEach(d=>{
   if(!myId||d.ownerId!==myId)return;
   const b=d.bonus||{};
   districtIncome+=Number(b.income)||0;classDamage+=Number(b.classDamage)||0;
   construction+=Number(b.constructionDiscount)||0;furniture+=Number(b.furnitureDiscount)||0;
   defense+=Number(b.defense)||0;attack+=Number(b.attack)||0;prestige+=Number(b.prestige)||0;
   shield+=Number(b.shield)||0;eloSafe=eloSafe||!!b.eloSafe;
  });
  const clanIncome=(level>=2?.10:0)+(level>=10?.10:0);
  const clanShield=level>=3?.08:0,clanElo=level>=9?.17:level>=4?.12:0;
  const clanConstruction=(level>=5?.05:0)+(level>=10?.05:0);
  const clanAttack=level>=6?.05:0,clanDefense=level>=7?.05:0,clanDistrictDividend=level>=8?.10:0,clanPrestige=level>=9?.05:0;
  const lifetimeStars=clamp(int(ipo.lifetimeStars),0,10000);
  const prestigeIncomeMultiplier=EconomyConfig?.getPrestigeIncomeMultiplier?EconomyConfig.getPrestigeIncomeMultiplier(lifetimeStars):(1+Math.min(lifetimeStars,20)*.06+Math.min(Math.max(0,lifetimeStars-20),30)*.03+Math.min(Math.max(0,lifetimeStars-50),50)*.015+Math.max(0,lifetimeStars-100)*.0075);
  const operatingPerkRate=EconomyConfig?.IPO_CONFIG?.operatingPerkRate??0.04;
  return {
   incomeMultiplier:prestigeIncomeMultiplier*(1+districtIncome+clanIncome+(Number(tree.operating)||0)*operatingPerkRate+(level>=10?.04:0)),prestigeMultiplier:1+prestige+clanPrestige,
   constructionDiscount:clamp(construction+clanConstruction+(Number(tree.construction)||0)*.035,0,.65),
   operatingCostMultiplier:1,
   furnitureDiscount:clamp(furniture+(level>=5?.05:0)+(Number(tree.furniture)||0)*.04,0,.65),
   attackMultiplier:1+attack+clanAttack+(Number(tree.attack)||0)*.05,defenseMultiplier:1+defense+clanDefense+(Number(tree.defense)||0)*.05,
   classDamageMultiplier:1+classDamage+clanAttack,shieldMultiplier:1+shield+clanShield,eloSafe,
   eloLossProtection:clamp(clanElo+(Number(tree.defense)||0)*.015,0,.6),contractSlots:1+(Number(tree.contracts)||0),
   districtDividendMultiplier:1+clanDistrictDividend,districtIncomeBonus:districtIncome,holdingLevel:level
  };
 }
 return {VERSION,DISTRICTS,BOT_HOLDINGS,DAY,createDefault,normalize,modifiers};
});