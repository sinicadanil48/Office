(function(root,factory){
 const api=factory(root.OfficeEndgameStore);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeClanSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(Store){
 "use strict";
 const LEVEL_XP=[0,0,20000,65000,140000,260000,450000,720000,1100000,1600000,2300000];
 const clean=(v,max=40)=>String(v||"").replace(/[<>]/g,"").trim().slice(0,max);
 const safeColor=v=>/^#[0-9a-f]{6}$/i.test(String(v))?String(v):"#c59a53";
 const rank=x=>Math.max(100,Math.min(5000,Math.floor(Number(x)||1000)));
 function levelFor(xp){let level=1;for(let i=2;i<LEVEL_XP.length;i++)if(xp>=LEVEL_XP[i])level=i;return level;}
 function create(options={}){
  const getEnd=options.getEnd,identity=options.identity||{},getBalance=options.getBalance||(()=>0),spend=options.spend||(()=>false),save=options.save||(()=>{}),onChange=options.onChange||(()=>{}),toast=options.toast||(()=>{});
  const state=()=>getEnd().holdings,holding=()=>Store.myHolding(getEnd()),self=()=>({id:String(identity.id||"guest"),username:String(identity.username||identity.name||"@director"),role:holding()?.members?.find(m=>String(m.id)===String(identity.id))?.role||"shareholder"});
  function event(text,kind="holding"){Store.addEvent(getEnd(),kind,text);onChange();save();}
  function createHolding(data={}){
   if(holding())return {ok:false,reason:"already"};
   const name=clean(data.name,36),tag=clean(data.tag,5).toUpperCase().replace(/[^A-Z0-9]/g,""),minElo=rank(data.minElo);
   if(name.length<3||tag.length<2)return {ok:false,reason:"invalid"};
   if(state().directory.some(h=>h.tag===tag))return {ok:false,reason:"tag"};
   const fee=25000;if(getBalance()<fee)return {ok:false,reason:"funds",required:fee};if(!spend(fee))return {ok:false,reason:"funds",required:fee};
   const now=Date.now(),id="holding_"+String(identity.id||"guest")+"_"+now.toString(36);
   const member={id:String(identity.id||"guest"),username:String(identity.username||identity.name||"Директор"),role:"president",elo:rank(data.elo||1000),weeklyContribution:0,online:true,joinedAt:now};
   const h={id,name,tag,emblem:clean(data.emblem||"◈",4),color:safeColor(data.color),minElo,rating:member.elo,level:1,treasury:0,xp:0,members:[member],isBot:false,createdAt:now,description:"Корпоративный холдинг игрока"};
   state().directory.unshift(h);state().ownId=id;
   event("Создан холдинг ["+tag+"] "+name,"create");toast("Холдинг ["+tag+"] основан");return {ok:true,holding:h};
  }
  function join(id){
   if(holding())return {ok:false,reason:"already"};
   const h=state().directory.find(x=>x.id===id);if(!h)return {ok:false,reason:"missing"};
   const elo=rank(options.getElo?.()||1000);if(elo<h.minElo)return {ok:false,reason:"elo",required:h.minElo};
   if((h.members||[]).length>=30)return {ok:false,reason:"full"};
   const now=Date.now();h.members=h.members||[];h.members.push({id:String(identity.id||"guest"),username:String(identity.username||identity.name||"Директор"),role:"shareholder",elo,weeklyContribution:0,online:true,joinedAt:now});state().ownId=h.id;
   event((identity.username||identity.name||"Директор")+" вступил в холдинг ["+h.tag+"]","join");toast("Вы вступили в "+h.name);return {ok:true,holding:h};
  }
  function leave(){
   const h=holding();if(!h)return false;const me=String(identity.id||"guest"),member=h.members.find(m=>String(m.id)===me);
   if(member?.role==="president"&&h.members.length>1){toast("Передайте президентство перед выходом");return false;}
   h.members=h.members.filter(m=>String(m.id)!==me);if(!h.members.length&&!h.isBot)state().directory=state().directory.filter(x=>x.id!==h.id);
   state().ownId=null;event("Игрок покинул холдинг ["+h.tag+"]","leave");return true;
  }
  function donate(amount){
   const h=holding(),value=Math.floor(Number(amount)||0);if(!h)return {ok:false,reason:"no-holding"};
   if(value<100||value>10000000)return {ok:false,reason:"amount"};
   if(getBalance()<value||!spend(value))return {ok:false,reason:"funds"};
   h.treasury+=value;h.xp+=value;h.level=levelFor(h.xp);const member=h.members.find(m=>String(m.id)===String(identity.id||"guest"));
   if(member)member.weeklyContribution=(Number(member.weeklyContribution)||0)+value;
   state().weeklyContribution+=value;Store.addEvent(getEnd(),"В казну внесено $"+value.toLocaleString("ru-RU")+" · ["+h.tag+"]","treasury");
   save();onChange();toast("Инвестиция в казну: "+value.toLocaleString("ru-RU")+" $ · уровень "+h.level);return {ok:true,level:h.level};
  }
  function sendChat(message){
   const h=holding(),text=clean(message,180);if(!h||!text)return false;
   const list=state().chat;list.push({id:"chat_"+Date.now(),holdingId:h.id,username:String(identity.username||identity.name||"Директор"),text,at:Date.now(),system:false});state().chat=list.slice(-60);save();onChange();return true;
  }
  function getBuffs(){const h=holding();return Object.freeze({income:h&&h.level>=2?.10:0,shield:h&&h.level>=3?.08:0,eloProtection:h&&h.level>=4?.25:0,level:h?.level||0,treasury:h?.treasury||0});}
  function promote(memberId,role){
   const h=holding(),me=String(identity.id||"guest");if(!h||!["vice","shareholder"].includes(role))return false;
   const actor=h.members.find(m=>String(m.id)===me);if(!actor||!["president","vice"].includes(actor.role))return false;
   if(actor.role==="vice"&&role!=="shareholder")return false;
   const target=h.members.find(m=>String(m.id)===String(memberId));if(!target||target.id===me)return false;
   if(target.role==="president")return false;target.role=role;event(target.username+" назначен: "+(role==="vice"?"Вице-президент":"Акционер"),"role");return true;
  }
  function currentWeekStart(now=Date.now()){
   const date=new Date(now),daysSinceMonday=(date.getUTCDay()+6)%7;
   date.setUTCHours(0,0,0,0);date.setUTCDate(date.getUTCDate()-daysSinceMonday);return date.getTime();
  }
  function rotateWeek(){
   const hstate=state(),start=currentWeekStart();
   if((Number(hstate.weekStartedAt)||0)>=start)return false;
   hstate.weekStartedAt=start;hstate.weeklyContribution=0;
   hstate.directory.forEach(company=>(company.members||[]).forEach(member=>{member.weeklyContribution=0;}));
   Store.addEvent(getEnd(),"Началась новая корпоративная неделя · статистика вкладов обновлена","weekly-reset");
   save();onChange();return true;
  }
  function directory(query="",minRating=0){
   rotateWeek();
   const q=String(query||"").toLowerCase(),rating=Math.max(0,Number(minRating)||0);
   return state().directory.filter(h=>!q||h.name.toLowerCase().includes(q)||h.tag.toLowerCase().includes(q)).filter(h=>(Number(h.rating)||1000)>=rating).slice(0,30);
  }
  function currentHolding(){rotateWeek();return holding();}
  function currentState(){rotateWeek();return state();}
  return Object.freeze({createHolding,join,leave,donate,sendChat,getBuffs,promote,directory,getHolding:currentHolding,getState:currentState,getMemberRole:()=>self().role,rotateWeek,currentWeekStart});
 }
 return Object.freeze({LEVEL_XP,levelFor,create});
});