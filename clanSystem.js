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
  const getData=()=>{const end=getEnd()||{};if(!end.holdings)end.holdings={myHoldingId:null,directory:[],events:[],chat:[]};if(!Array.isArray(end.holdings.directory))end.holdings.directory=[];if(!Array.isArray(end.holdings.events))end.holdings.events=[];if(!Array.isArray(end.holdings.chat))end.holdings.chat=[];return end.holdings;};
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
   const minElo=clamp(whole(input.minElo),0,5000),elo=typeof settings.getElo==="function"?whole(settings.getElo()):1000;
   if(name.length<3||name.length>36)return {ok:false,reason:"name"};
   if(tag.length<2||tag.length>5)return {ok:false,reason:"tag"};
   if(elo<minElo)return {ok:false,reason:"elo",minElo,elo};
   if(typeof settings.spend==="function"&&!settings.spend(CREATE_COST))return {ok:false,reason:"funds",cost:CREATE_COST};
   const data=getData(),id="holding_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8);
   const holding={id,name,tag,color:validColor(input.color),emblem:String(input.emblem||"◈").slice(0,3),rating:elo,level:1,xp:0,treasury:0,minElo,isAI:false,districtIds:[],upgrades:{},createdAt:Date.now(),
    members:[{id:playerId,username,role:"president",elo,weeklyContribution:0,online:true,isAI:false,lastSeen:Date.now()}]};
   data.directory.unshift(holding);data.myHoldingId=id;event(username+" основал холдинг ["+tag+"] "+name,"create",holding);changed();
   notify("Холдинг ["+tag+"] зарегистрирован");return {ok:true,holding};
  }
  function join(id){
   const data=getData();if(getHolding())return {ok:false,reason:"already_member"};
   const holding=data.directory.find(h=>h.id===String(id));if(!holding)return {ok:false,reason:"not_found"};
   const elo=typeof settings.getElo==="function"?whole(settings.getElo()):1000;
   if(elo<whole(holding.minElo))return {ok:false,reason:"elo",minElo:whole(holding.minElo),elo};
   if((holding.members||[]).length>=MAX_MEMBERS)return {ok:false,reason:"full"};
   if(memberIndex(holding)>=0)return {ok:false,reason:"already_member"};
   holding.members=Array.isArray(holding.members)?holding.members:[];
   holding.members.push({id:playerId,username,role:"shareholder",elo,weeklyContribution:0,online:true,isAI:false,lastSeen:Date.now()});
   data.myHoldingId=holding.id;event(username+" вступил в холдинг ["+holding.tag+"]","join",holding);changed();notify("Вы вступили в холдинг ["+holding.tag+"]");return {ok:true,holding};
  }
  function leave(){
   const data=getData(),holding=getHolding();if(!holding)return {ok:false,reason:"not_member"};
   const index=memberIndex(holding),wasPresident=index>=0&&holding.members[index].role==="president";
   if(index>=0)holding.members.splice(index,1);
   if(wasPresident&&holding.members.length){
    const successor=holding.members.find(m=>m.role==="vice")||holding.members.slice().sort((a,b)=>(Number(b.weeklyContribution)||0)-(Number(a.weeklyContribution)||0))[0];
    if(successor)successor.role="president";
   }
   data.myHoldingId=null;event(username+" покинул холдинг ["+holding.tag+"]","leave",holding);changed();notify("Вы вышли из холдинга");return {ok:true};
  }
  function donate(amount){
   const holding=getHolding(),member=getMember(holding),value=whole(amount);
   if(!holding||!member)return {ok:false,reason:"not_member"};
   if(value<100)return {ok:false,reason:"minimum",minimum:100};
   if(value>100000000)return {ok:false,reason:"maximum"};
   if(typeof settings.spend==="function"&&!settings.spend(value))return {ok:false,reason:"funds"};
   holding.treasury=whole(holding.treasury)+value;holding.xp=whole(holding.xp)+Math.floor(value/2);
   member.weeklyContribution=whole(member.weeklyContribution)+value;
   holding.rating=clamp(Math.round((Number(holding.rating)||1000)+Math.min(3,value/500000)),100,5000);
   const oldLevel=whole(holding.level)||1;
   while(holding.level<10&&holding.xp>=LEVEL_XP[holding.level])holding.level++;
   event(username+" инвестировал "+value.toLocaleString("ru-RU")+" $ в казну","treasury",holding);
   if(holding.level>oldLevel)event("Холдинг ["+holding.tag+"] достиг "+holding.level+" уровня. Открыты общие пассивные баффы.","level",holding);
   changed();notify("В казну внесено $"+value.toLocaleString("ru-RU"));return {ok:true,amount:value,treasury:holding.treasury,level:holding.level};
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
    {id:"logistics",name:"Логистический хаб",description:"+10% к доходу офиса",unlocked:level>=2,value:level>=2?"+10%":"Уровень 2"},
    {id:"military",name:"Военный подряд",description:"+8% к прочности щитов в бою",unlocked:level>=3,value:level>=3?"+8%":"Уровень 3"},
    {id:"legal",name:"Юридический отдел",description:"Снижает потерю ELO на 12% при поражении",unlocked:level>=4,value:level>=4?"−12%":"Уровень 4"}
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
    data.directory.forEach(h=>(h.members||[]).forEach(m=>{m.weeklyContribution=0;}));data.lastWeeklyReset=now;changedState=true;
   }
   if(changedState)settings.save?.();return changedState;
  }
  return {CREATE_COST,LEVEL_XP,getData,getHolding,getMember,getListings,createHolding,join,leave,donate,sendChat,setRole,getBuffs,depositTreasury,canManage,tick};
 }
 return {CREATE_COST,LEVEL_XP,create};
});