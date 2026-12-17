(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeClanSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";

 const CREATE_COST=25000,MAX_MEMBERS=30;
 const LEVEL_XP=[0,4000,16000,44000,100000,190000,320000,500000,750000,1100000];
 const ENTRY_TYPES=["open","request","closed"];
 const ROLES=["president","vice","veteran","shareholder"];
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const whole=n=>Math.max(0,Math.floor(Number(n)||0));
 const validColor=v=>/^#[0-9a-f]{6}$/i.test(String(v||""))?String(v):"#c69b58";
 const safeEntry=v=>ENTRY_TYPES.includes(String(v))?String(v):"open";
 const safeText=(v,max=240)=>String(v||"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
 const id=prefix=>prefix+"_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8);

 function create(options){
  const settings=options||{},getEnd=typeof settings.getEnd==="function"?settings.getEnd:()=>({});
  const identity=settings.identity||{},playerId=String(identity.id||"local-player"),username=String(identity.username||"@директор");
  const getPrestige=typeof settings.getPrestige==="function"?settings.getPrestige:()=>0;
  const getElo=()=>whole(typeof settings.getElo==="function"?settings.getElo():1000)||1000;
  const getCurrentLevel=()=>whole(typeof settings.getLevel==="function"?settings.getLevel():0);

  function getData(){
   const end=getEnd()||{};
   if(!end.holdings)end.holdings={myHoldingId:null,directory:[],events:[],chat:[],invitations:[]};
   const data=end.holdings;
   if(!Array.isArray(data.directory))data.directory=[];
   if(!Array.isArray(data.events))data.events=[];
   if(!Array.isArray(data.chat))data.chat=[];
   if(!Array.isArray(data.invitations))data.invitations=[];
   data.directory.forEach(h=>{
    if(!h||typeof h!=="object")return;
    h.minElo=clamp(whole(h.minElo),0,5000);
    h.minPrestige=clamp(whole(h.minPrestige),0,1000000000);
    h.minLevel=clamp(whole(h.minLevel),0,100000);
    h.entryType=safeEntry(h.entryType);
    h.description=safeText(h.description,240);
    if(!Array.isArray(h.members))h.members=[];
    if(!Array.isArray(h.applications))h.applications=[];
    if(!Array.isArray(h.districtIds))h.districtIds=[];
   });
   return data;
  }
  const getHolding=()=>{const data=getData();return data.directory.find(h=>h.id===data.myHoldingId)||null;};
  const memberIndex=holding=>Array.isArray(holding?.members)?holding.members.findIndex(m=>String(m.id)===playerId):-1;
  const getMember=(holding)=>{const h=holding||getHolding(),index=h?memberIndex(h):-1;return index>=0?h.members[index]:null;};
  const roleOf=member=>ROLES.includes(member?.role)?member.role:"shareholder";
  const canManageMember=member=>!!member&&(member.role==="president"||member.role==="vice");

  function getPower(holding){
   if(!holding)return 0;
   const stored=whole(holding.power);
   if(stored>0)return stored;
   const members=Array.isArray(holding.members)?holding.members:[];
   const level=whole(holding.level)||1;
   const memberPower=members.reduce((sum,m)=>sum+whole(m?.elo)*20+Math.floor(whole(m?.weeklyBattleScore)*2),0);
   return memberPower+level*2500+Math.floor(whole(holding.treasury)/40);
  }
  function getRank(holding=getHolding()){
   if(!holding)return null;
   const sorted=getData().directory.slice().sort((a,b)=>(whole(b.rating)||1000)-(whole(a.rating)||1000)||getPower(b)-getPower(a));
   return sorted.findIndex(item=>item.id===holding.id)+1;
  }
  function getRankedHoldings(){
   return getData().directory.slice().sort((a,b)=>(whole(b.rating)||1000)-(whole(a.rating)||1000)||getPower(b)-getPower(a));
  }
  function event(text,kind="event",holding=getHolding()){
   const data=getData();
   data.events.push({id:id("evt"),text:String(text).slice(0,180),kind,at:Date.now(),holdingId:holding?.id||null});
   data.events=data.events.slice(-60);
  }
  function changed(){
   try{settings.save?.();}catch(error){console.warn("Holding save failed",error);}
   try{settings.onChange?.();}catch(error){console.warn("Holding render failed",error);}
  }
  function notify(message){try{settings.toast?.(message);}catch(error){}}
  function eligibility(holding,elo=getElo(),prestige=whole(getPrestige()),level=getCurrentLevel()){
   if(elo<whole(holding?.minElo))return {ok:false,reason:"elo",minElo:whole(holding?.minElo),elo};
   if(prestige<whole(holding?.minPrestige))return {ok:false,reason:"prestige",minPrestige:whole(holding?.minPrestige),prestige};
   if(whole(holding?.minLevel)>0&&level<whole(holding.minLevel))return {ok:false,reason:"level",minLevel:whole(holding.minLevel),level};
   if((holding?.members||[]).length>=MAX_MEMBERS)return {ok:false,reason:"full"};
   return {ok:true};
  }
  function getListings(query="",filter="all"){
   const q=String(query||"").trim().toLowerCase(),data=getData();
   let listings=data.directory.filter(h=>{
    if(!h||h.id===data.myHoldingId)return false;
    const matches=!q||String(h.name||"").toLowerCase().includes(q)||String(h.tag||"").toLowerCase().includes(q);
    if(!matches)return false;
    if(filter==="open")return safeEntry(h.entryType)==="open";
    if(filter==="request")return safeEntry(h.entryType)==="request";
    if(filter==="spaces")return (h.members||[]).length<MAX_MEMBERS;
    return true;
   });
   if(filter==="power")listings.sort((a,b)=>getPower(b)-getPower(a));
   else if(filter==="level")listings.sort((a,b)=>(whole(b.level)||1)-(whole(a.level)||1)||getPower(b)-getPower(a));
   else if(filter==="spaces")listings.sort((a,b)=>((a.members||[]).length/MAX_MEMBERS)-((b.members||[]).length/MAX_MEMBERS)||getPower(b)-getPower(a));
   else listings.sort((a,b)=>(whole(b.rating)||1000)-(whole(a.rating)||1000)||getPower(b)-getPower(a));
   return listings;
  }
  function createHolding(input={}){
   if(getHolding())return {ok:false,reason:"already_member"};
   const name=safeText(input.name,36),tag=String(input.tag||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,"");
   const minElo=clamp(whole(input.minElo),0,5000),minPrestige=clamp(whole(input.minPrestige),0,1000000000),minLevel=clamp(whole(input.minLevel),0,100000);
   const elo=getElo(),prestige=whole(getPrestige()),level=getCurrentLevel(),entryType=safeEntry(input.entryType);
   if(name.length<3||name.length>36)return {ok:false,reason:"name"};
   if(!/^[A-Z0-9]{3,4}$/.test(tag))return {ok:false,reason:"tag"};
   if(!ENTRY_TYPES.includes(String(input.entryType||"open")))return {ok:false,reason:"entry_type"};
   const data=getData();
   if(data.directory.some(h=>String(h.tag||"").toUpperCase()===tag))return {ok:false,reason:"tag_taken"};
   if(elo<minElo)return {ok:false,reason:"elo",minElo,elo};
   if(prestige<minPrestige)return {ok:false,reason:"prestige",minPrestige,prestige};
   if(level<minLevel)return {ok:false,reason:"level",minLevel,level};
   if(typeof settings.getBalance==="function"&&whole(settings.getBalance())<CREATE_COST)return {ok:false,reason:"funds",cost:CREATE_COST};
   if(typeof settings.spend==="function"&&!settings.spend(CREATE_COST))return {ok:false,reason:"funds",cost:CREATE_COST};

   const holding={
    id:id("holding"),name,tag,color:validColor(input.color),emblem:String(input.emblem||"◈").slice(0,3),
    description:safeText(input.description||"Новый корпоративный союз. Вместе развиваем офисы и боремся за районы.",240),
    entryType,minElo,minPrestige,minLevel,rating:elo,power:elo*20+2500,level:1,xp:0,treasury:0,
    weeklyBattleScore:0,totalBattleScore:0,districtIds:[],upgrades:{},applications:[],createdAt:Date.now(),isAI:false,
    members:[{id:playerId,username,role:"president",elo,weeklyContribution:0,weeklyBattleScore:0,totalBattleScore:0,online:true,isAI:false,lastSeen:Date.now()}]
   };
   data.directory.unshift(holding);data.myHoldingId=holding.id;
   event(username+" основал клан ["+tag+"] "+name,"create",holding);changed();
   notify("Клан ["+tag+"] зарегистрирован");
   return {ok:true,holding};
  }
  function addMember(holding,memberData={}){
   holding.members=Array.isArray(holding.members)?holding.members:[];
   if(holding.members.length>=MAX_MEMBERS)return {ok:false,reason:"full"};
   const memberId=String(memberData.id||playerId);
   if(holding.members.some(m=>String(m.id)===memberId))return {ok:false,reason:"already_member"};
   const member={
    id:memberId,username:String(memberData.username||username).slice(0,40),role:"shareholder",
    elo:whole(memberData.elo||getElo()),weeklyContribution:0,weeklyBattleScore:0,totalBattleScore:0,
    online:memberId===playerId,isAI:false,lastSeen:Date.now()
   };
   holding.members.push(member);
   return {ok:true,member};
  }
  function join(idValue){
   const data=getData();
   if(getHolding())return {ok:false,reason:"already_member"};
   const holding=data.directory.find(h=>h.id===String(idValue));
   if(!holding)return {ok:false,reason:"not_found"};
   const check=eligibility(holding);if(!check.ok)return check;
   if(safeEntry(holding.entryType)==="closed")return {ok:false,reason:"closed"};
   if(safeEntry(holding.entryType)==="request")return requestJoin(holding.id);
   const result=addMember(holding);
   if(!result.ok)return result;
   data.myHoldingId=holding.id;
   event(username+" вступил в клан ["+holding.tag+"]","join",holding);changed();
   notify("Вы вступили в клан ["+holding.tag+"]");
   return {ok:true,holding,member:result.member};
  }
  function requestJoin(idValue){
   const data=getData();
   if(getHolding())return {ok:false,reason:"already_member"};
   const holding=data.directory.find(h=>h.id===String(idValue));
   if(!holding)return {ok:false,reason:"not_found"};
   if(safeEntry(holding.entryType)!=="request")return {ok:false,reason:safeEntry(holding.entryType)==="closed"?"closed":"open"};
   const check=eligibility(holding);if(!check.ok)return check;
   holding.applications=Array.isArray(holding.applications)?holding.applications:[];
   if(holding.applications.some(a=>String(a.playerId)===playerId))return {ok:false,reason:"pending"};
   const application={id:id("application"),playerId,username,elo:getElo(),prestige:whole(getPrestige()),level:getCurrentLevel(),at:Date.now()};
   holding.applications.push(application);
   event(username+" подал заявку в клан ["+holding.tag+"]","application",holding);
   changed();notify("Заявка отправлена руководству клана");
   return {ok:true,requested:true,holding,application};
  }
  function approveApplication(applicationId){
   const holding=getHolding(),self=getMember(holding);
   if(!holding||!canManageMember(self))return {ok:false,reason:"permission"};
   const applications=Array.isArray(holding.applications)?holding.applications:[];
   const index=applications.findIndex(a=>String(a.id)===String(applicationId)||String(a.playerId)===String(applicationId));
   if(index<0)return {ok:false,reason:"not_found"};
   const application=applications[index];
   const check=eligibility(holding,application.elo,application.prestige,application.level);
   if(!check.ok)return check;
   const result=addMember(holding,{id:application.playerId,username:application.username,elo:application.elo});
   if(!result.ok)return result;
   applications.splice(index,1);
   event(self.username+" одобрил заявку "+application.username+" в клан ["+holding.tag+"]","application-approved",holding);
   changed();notify("Заявка участника одобрена");
   return {ok:true,member:result.member};
  }
  function rejectApplication(applicationId){
   const holding=getHolding(),self=getMember(holding);
   if(!holding||!canManageMember(self))return {ok:false,reason:"permission"};
   const applications=Array.isArray(holding.applications)?holding.applications:[];
   const index=applications.findIndex(a=>String(a.id)===String(applicationId)||String(a.playerId)===String(applicationId));
   if(index<0)return {ok:false,reason:"not_found"};
   const [application]=applications.splice(index,1);
   event(self.username+" отклонил заявку "+application.username+" в клан ["+holding.tag+"]","application-rejected",holding);
   changed();return {ok:true};
  }
  function getInvitations(){
   const data=getData();
   return data.invitations.filter(inv=>String(inv.playerId)===playerId).map(inv=>{
    const holding=data.directory.find(h=>h.id===String(inv.holdingId));
    return {...inv,holding:holding||null};
   }).filter(inv=>!!inv.holding);
  }
  function acceptInvitation(invitationId){
   const data=getData();
   if(getHolding())return {ok:false,reason:"already_member"};
   const index=data.invitations.findIndex(inv=>(String(inv.id)===String(invitationId)||String(inv.holdingId)===String(invitationId))&&String(inv.playerId)===playerId);
   if(index<0)return {ok:false,reason:"not_found"};
   const invitation=data.invitations[index],holding=data.directory.find(h=>h.id===String(invitation.holdingId));
   if(!holding){data.invitations.splice(index,1);changed();return {ok:false,reason:"not_found"};}
   const check=eligibility(holding);if(!check.ok)return check;
   const result=addMember(holding);
   if(!result.ok)return result;
   data.myHoldingId=holding.id;data.invitations.splice(index,1);
   event(username+" принял приглашение и вступил в клан ["+holding.tag+"]","invite-accepted",holding);
   changed();notify("Приглашение принято");
   return {ok:true,holding};
  }
  function declineInvitation(invitationId){
   const data=getData(),index=data.invitations.findIndex(inv=>(String(inv.id)===String(invitationId)||String(inv.holdingId)===String(invitationId))&&String(inv.playerId)===playerId);
   if(index<0)return {ok:false,reason:"not_found"};
   data.invitations.splice(index,1);changed();return {ok:true};
  }
  function updateRequirements(input={}){
   const holding=getHolding(),member=getMember(holding);
   if(!holding||member?.role!=="president")return {ok:false,reason:"permission"};
   const minElo=clamp(whole(input.minElo),0,5000),minPrestige=clamp(whole(input.minPrestige),0,1000000000),minLevel=clamp(whole(input.minLevel),0,100000);
   holding.minElo=minElo;holding.minPrestige=minPrestige;holding.minLevel=minLevel;
   event(username+" изменил требования к вступлению: "+minElo+" ELO · "+minPrestige+" престижа · ур. "+minLevel,"requirements",holding);
   changed();notify("Требования клана обновлены");
   return {ok:true,holding,minElo,minPrestige,minLevel};
  }
  function updateSettings(input={}){
   const holding=getHolding(),self=getMember(holding);
   if(!holding||!canManageMember(self))return {ok:false,reason:"permission"};
   if(input.description!==undefined)holding.description=safeText(input.description,240);
   if(input.entryType!==undefined)holding.entryType=safeEntry(input.entryType);
   if(input.minElo!==undefined)holding.minElo=clamp(whole(input.minElo),0,5000);
   if(input.minPrestige!==undefined)holding.minPrestige=clamp(whole(input.minPrestige),0,1000000000);
   if(input.minLevel!==undefined)holding.minLevel=clamp(whole(input.minLevel),0,100000);
   if(input.emblem!==undefined)holding.emblem=String(input.emblem||"◈").slice(0,3);
   if(input.color!==undefined)holding.color=validColor(input.color);
   event(self.username+" обновил настройки клана ["+holding.tag+"]","settings",holding);
   changed();notify("Настройки клана сохранены");
   return {ok:true,holding};
  }
  function setRole(memberId,role){
   const holding=getHolding(),self=getMember(holding);
   if(!holding||!self||!["vice","veteran","shareholder"].includes(role))return {ok:false,reason:"permission"};
   const member=holding.members.find(m=>String(m.id)===String(memberId));
   if(!member||member.isAI)return {ok:false,reason:"not_found"};
   if(member.role==="president"||String(member.id)===playerId)return {ok:false,reason:"president"};
   if(self.role!=="president"){
    if(self.role!=="vice"||role==="vice"||member.role==="vice"||member.role==="veteran"&&role==="shareholder")return {ok:false,reason:"permission"};
   }
   const viceCount=holding.members.filter(m=>m.role==="vice").length;
   if(role==="vice"&&member.role!=="vice"&&viceCount>=2)return {ok:false,reason:"vice_limit"};
   member.role=role;
   const labels={vice:"Офицер",veteran:"Ветеран",shareholder:"Участник"};
   event(self.username+" изменил роль участника "+member.username+": "+labels[role],"role",holding);
   changed();return {ok:true,role};
  }
  function transferLeadership(memberId){
   const holding=getHolding(),self=getMember(holding);
   if(!holding||self?.role!=="president")return {ok:false,reason:"permission"};
   const target=holding.members.find(m=>String(m.id)===String(memberId));
   if(!target||target.isAI||target.role==="president")return {ok:false,reason:"not_found"};
   const existingOfficer=holding.members.find(m=>m!==target&&m.role==="vice");
   if(existingOfficer)existingOfficer.role="veteran";
   self.role="vice";target.role="president";
   event(self.username+" передал главенство участнику "+target.username,"leadership",holding);
   changed();notify("Руководство кланом передано");
   return {ok:true,leader:target};
  }
  function removeMember(memberId){
   const holding=getHolding(),self=getMember(holding);
   if(!holding||!canManageMember(self))return {ok:false,reason:"permission"};
   const index=holding.members.findIndex(m=>String(m.id)===String(memberId));
   if(index<0)return {ok:false,reason:"not_found"};
   const target=holding.members[index];
   if(target.role==="president"||String(target.id)===playerId)return {ok:false,reason:"protected"};
   if(self.role==="vice"&&["vice","veteran"].includes(target.role))return {ok:false,reason:"permission"};
   holding.members.splice(index,1);
   event(self.username+" исключил из клана "+target.username,"member-removed",holding);
   changed();notify("Участник исключён из клана");
   return {ok:true,member:target};
  }
  function leave(){
   const data=getData(),holding=getHolding();
   if(!holding)return {ok:false,reason:"not_member"};
   const index=memberIndex(holding),wasPresident=index>=0&&holding.members[index].role==="president";
   if(index>=0)holding.members.splice(index,1);
   if(wasPresident&&holding.members.length){
    const successor=holding.members.find(m=>m.role==="vice")||holding.members.slice().sort((a,b)=>(Number(b.weeklyContribution)||0)-(Number(a.weeklyContribution)||0))[0];
    if(successor)successor.role="president";
   }
   data.myHoldingId=null;
   if(!holding.members.length){
    data.directory=data.directory.filter(item=>item.id!==holding.id);
    const map=getEnd().map;
    if(Array.isArray(map?.districts))map.districts.forEach(d=>{if(d.ownerId===holding.id){d.ownerId=null;d.influenceByHolding={};}});
    data.invitations=data.invitations.filter(inv=>inv.holdingId!==holding.id);
   }
   event(username+" покинул клан ["+holding.tag+"]","leave",holding);changed();notify("Вы вышли из клана");
   return {ok:true};
  }
  function applyExperience(holding,amount,reason="активность холдинга"){
   const value=whole(amount);if(!holding||!value)return {ok:false,reason:"invalid"};
   const oldLevel=whole(holding.level)||1;
   holding.xp=whole(holding.xp)+value;
   while(holding.level<10&&holding.xp>=LEVEL_XP[holding.level])holding.level++;
   event(reason+" · +"+value.toLocaleString("ru-RU")+" XP","experience",holding);
   if(holding.level>oldLevel)event("Клан ["+holding.tag+"] достиг "+holding.level+" уровня. Открыто новое постоянное преимущество.","level",holding);
   return {ok:true,amount:value,xp:holding.xp,level:holding.level,levelsGained:holding.level-oldLevel};
  }
  function donate(amount){
   const holding=getHolding(),member=getMember(holding),value=whole(amount);
   if(!holding||!member)return {ok:false,reason:"not_member"};
   if(value<100)return {ok:false,reason:"minimum",minimum:100};
   if(value>100000000)return {ok:false,reason:"maximum"};
   if(typeof settings.getBalance==="function"&&whole(settings.getBalance())<value)return {ok:false,reason:"funds"};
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
   const data=getData();data.chat.push({id:id("chat"),userId:playerId,username,text:message,at:Date.now(),holdingId:holding.id});
   data.chat=data.chat.slice(-60);event(username+": "+message,"chat",holding);changed();return {ok:true};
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
   const value=whole(amount);if(!value)return false;
   holding.treasury=whole(holding.treasury)+value;
   event("Казна получила "+value.toLocaleString("ru-RU")+" $ · "+reason,"dividend",holding);
   changed();return true;
  }
  function canManage(){return canManageMember(getMember());}
  function tick(now=Date.now()){
   const data=getData();let changedState=false;
   data.directory.filter(h=>h.isAI).forEach(h=>(h.members||[]).forEach((m,index)=>{
    const wave=Math.floor(now/90000)+index*7+(h.id.length*3),online=(wave%5)!==0;
    if(!!m.online!==online){m.online=online;m.lastSeen=online?now:m.lastSeen;changedState=true;}
   }));
   if(now-(Number(data.lastWeeklyReset)||now)>=7*86400000){
    data.directory.forEach(h=>{h.weeklyBattleScore=0;(h.members||[]).forEach(m=>{m.weeklyContribution=0;m.weeklyBattleScore=0;});});
    data.lastWeeklyReset=now;changedState=true;
   }
   if(changedState)settings.save?.();
   return changedState;
  }

  return {
   CREATE_COST,MAX_MEMBERS,LEVEL_XP,ENTRY_TYPES,ROLES,
   getData,getHolding,getMember,getListings,getPower,getRank,getRankedHoldings,
   createHolding,join,requestJoin,approveApplication,rejectApplication,getInvitations,acceptInvitation,declineInvitation,
   updateRequirements,updateSettings,leave,setRole,transferLeadership,removeMember,
   donate,recordBattleContribution,addExperience,spendTreasury,sendChat,getBuffs,depositTreasury,canManage,tick
  };
 }
 return {CREATE_COST,MAX_MEMBERS,LEVEL_XP,ENTRY_TYPES,ROLES,create};
});