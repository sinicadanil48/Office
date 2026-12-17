(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeClanSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const CREATE_COST=25000,MAX_MEMBERS=30;
 const LEVEL_XP=[0,4000,16000,44000,100000,190000,320000,500000,750000,1100000];
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const whole=n=>Math.max(0,Math.floor(Number(n)||0));
 const validColor=v=>/^#[0-9a-f]{6}$/i.test(String(v||""))?String(v):"#c69b58";
 function create(options){
  const settings=options||{},getEnd=typeof settings.getEnd==="function"?settings.getEnd:()=>({});
  const identity=settings.identity||{},playerId=String(identity.id||"local-player"),username=String(identity.username||"@директор");
  const getPrestige=typeof settings.getPrestige==="function"?settings.getPrestige:()=>0;
  const getData=()=>{const end=getEnd()||{};if(!end.holdings)end.holdings={myHoldingId:null,directory:[],events:[],chat:[]};if(!Array.isArray(end.holdings.directory))end.holdings.directory=[];if(!Array.isArray(end.holdings.events))end.holdings.events=[];if(!Array.isArray(end.holdings.chat))end.holdings.chat=[];end.holdings.directory.forEach(h=>{if(!h||typeof h!=="object")return;h.minElo=clamp(whole(h.minElo),0,5000);h.minPrestige=clamp(whole(h.minPrestige),0,1000000000);});return end.holdings;};
  const getHolding=()=>{const data=getData();return data.directory.find(h=>h.id===data.myHoldingId)||null;};
  const memberIndex=holding=>Array.isArray(holding?.members)?holding.members.findIndex(m=>String(m.id)===playerId):-1;
  const getMember=holding=>{const h=holding||getHolding(),index=h?memberIndex(h):-1;return index>=0?h.members[index]:null;};
  function event(text,kind="event",holding=getHolding()){
   const data=getData();data.events.push({id:"evt_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,7),text:String(text).slice(0,180),kind,at:Date.now(),holdingId:holding?.id||null});
   data.events=data.events.slice(-40);
  }
  function changed(){
   try{settings.save?.();}catch(error){console.warn("Holding save failed",error);}
   try{settings.onChange?.();}catch(error){console.warn("Holding render failed",error);}
  }
  function notify(message){try{settings.toast?.(message);}catch(error){}}
  function getListings(query="",league="all"){
   const q=String(query||"").trim().toLowerCase();
   return getData().directory.filter(h=>{
    if(h.id===getData().myHoldingId)return false;
    const rating=Number(h.rating)||1000,leagueKey=rating>=1500?"diamond":rating>=1300?"gold":rating>=1100?"silver":"bronze";
    return (!q||String(h.name).toLowerCase().includes(q)||String(h.tag).toLowerCase().includes(q))&&(league==="all"||league===leagueKey);
   }).sort((a,b)=>(Number(b.rating)||0)-(Number(a.rating)||0));
  }
  function createHolding(input={}){
   if(getHolding())return {ok:false,reason:"already_member"};
   const name=String(input.name||"").trim().replace(/\s+/g," "),tag=String(input.tag||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,5);
   const minElo=clamp(whole(input.minElo),0,5000),minPrestige=clamp(whole(input.minPrestige),0,1000000000),elo=typeof settings.getElo==="function"?whole(settings.getElo()):1000,prestige=whole(getPrestige());
   if(name.length<3||name.length>36)return {ok:false,reason:"name"};
   if(tag.length<2||tag.length>5)return {ok:false,reason:"tag"};
   if(elo<minElo)return {ok:false,reason:"elo",minElo,elo};
   if(prestige<minPrestige)return {ok:false,reason:"prestige",minPrestige,prestige};
   if(typeof settings.spend==="function"&&!settings.spend(CREATE_COST))return {ok:false,reason:"funds",cost:CREATE_COST};
   const data=getData(),id="holding_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8);
   const holding={id,name,tag,color:validColor(input.color),emblem:String(input.emblem||"◈").slice(0,3),rating:elo,level:1,xp:0,treasury:0,weeklyBattleScore:0,totalBattleScore:0,minElo,minPrestige,isAI:false,districtIds:[],upgrades:{},createdAt:Date.now(),
    members:[{id:playerId,username,role:"president",elo,weeklyContribution:0,weeklyBattleScore:0,totalBattleScore:0,online:true,isAI:false,lastSeen:Date.now()}]};
   data.directory.unshift(holding);data.myHoldingId=id;event(username+" основал клан ["+tag+"] "+name,"create",holding);changed();
   notify("Клан ["+tag+"] зарегистрирован");return {ok:true,holding};
  }
  function join(id){
   const data=getData();if(getHolding())return {ok:false,reason:"already_member"};
   const holding=data.directory.find(h=>h.id===String(id));if(!holding)return {ok:false,reason:"not_found"};
   const elo=typeof settings.getElo==="function"?whole(settings.getElo()):1000,prestige=whole(getPrestige()),minElo=whole(holding.minElo),minPrestige=whole(holding.minPrestige);
   if(elo<minElo)return {ok:false,reason:"elo",minElo,elo};
   if(prestige<minPrestige)return {ok:false,reason:"prestige",minPrestige,prestige};
   if((holding.members||[]).length>=MAX_MEMBERS)return {ok:false,reason:"full"};
   if(memberIndex(holding)>=0)return {ok:false,reason:"already_member"};
   holding.members=Array.isArray(holding.members)?holding.members:[];
   holding.members.push({id:playerId,username,role:"shareholder",elo,weeklyContribution:0,weeklyBattleScore:0,totalBattleScore:0,online:true,isAI:false,lastSeen:Date.now()});
   data.myHoldingId=holding.id;event(username+" вступил в клан ["+holding.tag+"]","join",holding);changed();notify("Вы вступили в клан ["+holding.tag+"]");return {ok:true,holding};
  }
  function updateRequirements(input={}){
   const holding=getHolding(),member=getMember(holding);
   if(!holding||member?.role!=="president")return {ok:false,reason:"permission"};
   const minElo=clamp(whole(input.minElo),0,5000),minPrestige=clamp(whole(input.minPrestige),0,1000000000);
   holding.minElo=minElo;holding.minPrestige=minPrestige;
   event(username+" изменил требования к вступлению: "+minElo+" ELO · "+minPrestige+" престижа","requirements",holding);
   changed();notify("Требования клана обновлены");
   return {ok:true,holding,minElo,minPrestige};
  }
  function leave(){
   const data=getData(),holding=getHolding();if(!holding)return {ok:false,reason:"not_member"};
   const index=memberIndex(holding),wasPresident=index>=0&&holding.members[index].role==="president";
   if(index>=0)holding.members.splice(index,1);
   if(wasPresident&&holding.members.length){
    const successor=holding.members.find(m=>m.role==="vice")||holding.members.slice().sort((a,b)=>(Number(b.weeklyContribution)||0)-(Number(a.weeklyContribution)||0))[0];
    if(successor)successor.role="president";
   }
   data.myHoldingId=null;event(username+" покинул клан ["+holding.tag+"]","leave",holding);changed();notify("Вы вышли из клана");return {ok:true};
  }
  function applyExperience(holding,amount,reason="активность холдинга"){
   const value=whole(amount);if(!holding||!value)return {ok:false,reason:"invalid"};
   const oldLevel=whole(holding.level)||1;
   holding.xp=whole(holding.xp)+value;
   while(holding.level<10&&holding.xp>=LEVEL_XP[holding.level])holding.level++;
   event(reason+" · +"+value.toLocaleString("ru-RU")+" XP","experience",holding);
   if(holding.level>oldLevel)event("Холдинг ["+holding.tag+"] достиг "+holding.level+" уровня. Открыто новое постоянное преимущество.","level",holding);
   return {ok:true,amount:value,xp:holding.xp,level:holding.level,levelsGained:holding.level-oldLevel};
  }
  function donate(amount){
   const holding=getHolding(),member=getMember(holding),value=whole(amount);
   if(!holding||!member)return {ok:false,reason:"not_member"};
   if(value<100)return {ok:false,reason:"minimum",minimum:100};
   if(value>100000000)return {ok:false,reason:"maximum"};
   if(typeof settings.spend==="function"&&!settings.spend(value))return {ok:false,reason:"funds"};
   holding.treasury=whole(holding.treasury)+value;
   const experience=applyExperience(holding,Math.floor(value/2),"взнос участника");
   member.weeklyContribution=whole(member.weeklyContribution)+value;
   event(username+" пополнил общую казну на "+value.toLocaleString("ru-RU")+" $","treasury",holding);
   changed();notify("В общую казну внесено $"+value.toLocaleString("ru-RU")+" · +"+experience.amount+" XP");
   return {ok:true,amount:value,treasury:holding.treasury,xp:holding.xp,level:holding.level};
  }
  function recordBattleContribution(points,reason="участие в районной битве"){
   const holding=getHolding(),member=getMember(holding),value=clamp(whole(points),0,100000);
   if(!holding||!member)return {ok:false,reason:"not_member"};
   if(!value)return {ok:false,reason:"invalid"};
   member.weeklyBattleScore=whole(member.weeklyBattleScore)+value;
   member.totalBattleScore=whole(member.totalBattleScore)+value;
   holding.weeklyBattleScore=whole(holding.weeklyBattleScore)+value;
   holding.totalBattleScore=whole(holding.totalBattleScore)+value;
   const experience=Math.max(1,Math.floor(value/25));
   applyExperience(holding,experience,reason+" · боевой вклад "+value);
   event(username+" добавил "+value+" очков командного боевого вклада","battle-contribution",holding);
   changed();
   return {ok:true,points:value,weeklyBattleScore:member.weeklyBattleScore,totalBattleScore:member.totalBattleScore,holdingWeeklyBattleScore:holding.weeklyBattleScore,xp:experience};
  }
  function addExperience(holdingId,amount,reason="активность холдинга"){
   const holding=getData().directory.find(item=>item.id===String(holdingId))||(!holdingId?getHolding():null);
   if(!holding)return {ok:false,reason:"not_found"};
   const result=applyExperience(holding,amount,reason);
   if(!result.ok)return result;
   changed();return result;
  }
  function spendTreasury(amount,reason="укрепление районов"){
   const holding=getHolding(),value=whole(amount);
   if(!holding||!getMember(holding))return {ok:false,reason:"not_member"};
   if(value<1)return {ok:false,reason:"minimum"};
   const available=whole(holding.treasury);
   if(available<value)return {ok:false,reason:"treasury_funds",cost:value,available};
   holding.treasury=available-value;
   event("Из общей казны списано "+value.toLocaleString("ru-RU")+" $ · "+reason,"treasury-spend",holding);
   changed();return {ok:true,amount:value,treasury:holding.treasury};
  }
  function sendChat(text){
   const holding=getHolding();if(!holding||!getMember(holding))return {ok:false,reason:"not_member"};
   const message=String(text||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,180);
   if(message.length<1)return {ok:false,reason:"empty"};
   const data=getData();data.chat.push({id:"chat_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,6),userId:playerId,username,text:message,at:Date.now(),holdingId:holding.id});
   data.chat=data.chat.slice(-50);event(username+": "+message,"chat",holding);changed();return {ok:true};
  }
  function setRole(memberId,role){
   const holding=getHolding(),self=getMember(holding);if(!holding||self?.role!=="president")return {ok:false,reason:"permission"};
   if(!["vice","shareholder"].includes(role))return {ok:false,reason:"role"};
   const member=holding.members.find(m=>String(m.id)===String(memberId));if(!member||member.isAI)return {ok:false,reason:"not_found"};
   if(member.role==="president")return {ok:false,reason:"president"};
   const viceCount=holding.members.filter(m=>m.role==="vice").length;if(role==="vice"&&member.role!=="vice"&&viceCount>=2)return {ok:false,reason:"vice_limit"};
   member.role=role;event(username+" изменил роль участника "+member.username+": "+(role==="vice"?"Вице-президент":"Акционер"),"role",holding);changed();return {ok:true,role};
  }
  function getBuffs(holding=getHolding()){
   const level=whole(holding?.level)||1;
   return [
    {id:"logistics",level:2,name:"Логистический хаб",description:"+10% к доходу офиса",unlocked:level>=2,value:"+10% · уровень 2"},
    {id:"military",level:3,name:"Военный подряд",description:"+8% к прочности щитов в бою",unlocked:level>=3,value:"+8% · уровень 3"},
    {id:"legal",level:4,name:"Юридический отдел",description:"На 12% меньше потеря ELO при поражении",unlocked:level>=4,value:"−12% · уровень 4"},
    {id:"construction",level:5,name:"Строительный консорциум",description:"−5% к стоимости этажей и мебели",unlocked:level>=5,value:"−5% · уровень 5"},
    {id:"tactics",level:6,name:"Тактическая академия",description:"+5% к атаке башни и урону боевых умений",unlocked:level>=6,value:"+5% · уровень 6"},
    {id:"security",level:7,name:"Центр безопасности",description:"+5% к защите башни",unlocked:level>=7,value:"+5% · уровень 7"},
    {id:"districtFinance",level:8,name:"Финансовый резерв",description:"+10% к ежедневным выплатам захваченных районов",unlocked:level>=8,value:"+10% · уровень 8"},
    {id:"prestige",level:9,name:"Инвестиционный фонд",description:"+5% к престижу и ещё −5% потери ELO",unlocked:level>=9,value:"+5% · уровень 9"},
    {id:"corporateNetwork",level:10,name:"Глобальная корпорация",description:"Ещё +10% к доходу, −5% к стоимости этажей и −4% к операционным расходам",unlocked:level>=10,value:"Премиальный пакет · уровень 10"}
   ];
  }
  function depositTreasury(holdingId,amount,reason="дивиденды"){
   const holding=getData().directory.find(h=>h.id===String(holdingId));if(!holding)return false;
   const value=whole(amount);if(!value)return false;holding.treasury=whole(holding.treasury)+value;
   event("Казна получила "+value.toLocaleString("ru-RU")+" $ · "+reason,"dividend",holding);changed();return true;
  }
  function canManage(){const member=getMember();return !!member&&(member.role==="president"||member.role==="vice");}
  function tick(now=Date.now()){
   const data=getData();let changedState=false;
   data.directory.filter(h=>h.isAI).forEach(h=>(h.members||[]).forEach((m,index)=>{
    const wave=Math.floor(now/90000)+index*7+(h.id.length*3),online=(wave%5)!==0;
    if(!!m.online!==online){m.online=online;m.lastSeen=online?now:m.lastSeen;changedState=true;}
   }));
   if(now-(Number(data.lastWeeklyReset)||now)>=7*86400000){
    data.directory.forEach(h=>{h.weeklyBattleScore=0;(h.members||[]).forEach(m=>{m.weeklyContribution=0;m.weeklyBattleScore=0;});});data.lastWeeklyReset=now;changedState=true;
   }
   if(changedState)settings.save?.();return changedState;
  }
  return {CREATE_COST,LEVEL_XP,getData,getHolding,getMember,getListings,createHolding,join,updateRequirements,leave,donate,recordBattleContribution,addExperience,spendTreasury,sendChat,setRole,getBuffs,depositTreasury,canManage,tick};
 }
 return {CREATE_COST,LEVEL_XP,create};
});