(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeClanCloud=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const DAY=86400000;
 const ENTRY_TYPES=["open","request","closed"];
 const ROLE_MAP={president:"president",vice:"vice",veteran:"veteran",member:"shareholder"};
 const safeInt=value=>Math.max(0,Math.floor(Number(value)||0));
 const safeText=(value,max=240)=>String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
 const dateValue=value=>{const time=Date.parse(value||"");return Number.isFinite(time)?time:Date.now();};
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

 function create(options={}){
  const settings=options||{};
  const getEnd=typeof settings.getEnd==="function"?settings.getEnd:()=>({});
  const getInitData=typeof settings.getInitData==="function"?settings.getInitData:()=>settings.initData||"";
  const getPlayerId=typeof settings.getPlayerId==="function"?settings.getPlayerId:()=>settings.playerId||"";
  const canRequest=typeof settings.canRequest==="function"?settings.canRequest:()=>true;
  const getBalance=typeof settings.getBalance==="function"?settings.getBalance:()=>0;
  const setBalance=typeof settings.setBalance==="function"?settings.setBalance:()=>{};
  const onChange=typeof settings.onChange==="function"?settings.onChange:()=>{};
  const toast=typeof settings.toast==="function"?settings.toast:()=>{};
  const endpoint=String(settings.endpoint||"");
  const apiKey=String(settings.apiKey||"");
  let snapshot=null,loading=false,lastRefreshAt=0,refreshPromise=null,connected=false,lastError="";
  let revision=0;

  function isAvailable(){
   const initData=String(getInitData()||"");
   const id=String(getPlayerId()||"");
   return !!(endpoint&&apiKey&&initData&&/^\d{5,20}$/.test(id));
  }
  function isConnected(){return connected;}
  function isLoading(){return loading;}
  function getSnapshot(){return snapshot;}
  function getError(){return lastError;}

  async function request(action,payload={}){
   if(!isAvailable())throw new Error("Telegram authentication is not available");
   if(!canRequest())throw new Error("Не удалось сохранить баланс. Повторите после синхронизации.");
   const startedAt=revision;
   const response=await fetch(endpoint,{signal:AbortSignal.timeout(12000),
    method:"POST",
    headers:{
     "Content-Type":"application/json",
     "apikey":apiKey,
     "Authorization":"Bearer "+apiKey
    },
    body:JSON.stringify(Object.assign({action,initData:String(getInitData()),clientEloVersion:2},payload||{}))
   });
   let data={};
   try{data=await response.json();}catch(error){}
   if(!canRequest())throw new Error("Не удалось сохранить баланс. Повторите после синхронизации.");
   if(!response.ok)throw new Error(String(data.error||("Clan service returned "+response.status)));
   if(!data||data.ok!==true)throw new Error(String(data?.error||"Invalid clan service response"));
   if(action==="overview"&&startedAt!==revision)return {ok:true};
   applySnapshot(data,action==="create"||action==="donate");
   return data.result||{ok:true};
  }

  function mapClan(row,currentMember,memberRows,applicationRows,version){
   const points=x=>clamp(safeInt(x)-(Number(version)===2?0:1000),0,5000);
   const sourceMembers=Array.isArray(memberRows)&&memberRows.length?memberRows:(Array.isArray(row.members)?row.members:[]);
   const members=sourceMembers.map(member=>({
    id:String(member.player_id||member.id||""),
    username:String(member.username||"@акционер"),
    role:ROLE_MAP[member.role]||"shareholder",
    elo:points(member.elo),
    weeklyContribution:safeInt(member.weekly_treasury_contribution),
    weeklyBattleScore:safeInt(member.contribution_points),
    totalBattleScore:safeInt(member.contribution_points),
    online:!!member.last_seen_at&&dateValue(member.last_seen_at)>Date.now()-120000,
    lastSeen:dateValue(member.last_seen_at),
    isAI:false
   }));

   const memberCount=safeInt(row.member_count??members.length);
   const rating=points(row.rating);
   return {
    id:String(row.id),name:safeText(row.name,42),tag:safeText(row.tag,4).toUpperCase(),
    color:/^#[0-9a-f]{6}$/i.test(String(row.color||""))?row.color:"#4ec5c1",
    emblem:safeText(row.emblem||"◈",3),description:safeText(row.description,240),
    entryType:ENTRY_TYPES.includes(row.entry_type)?row.entry_type:"open",
    minElo:points(row.min_elo),minPrestige:safeInt(row.min_prestige),minLevel:safeInt(row.min_level),
    rating,level:clamp(safeInt(row.level)||1,1,10),xp:safeInt(row.xp),
    treasury:safeInt(row.treasury),power:safeInt(row.power),memberCount,
    isAI:false,createdAt:dateValue(row.created_at),
    members,applications:(applicationRows||[]).map(app=>({
     id:String(app.id),playerId:String(app.player_id),username:String(app.username||"@директор"),
     elo:points(app.elo),prestige:safeInt(app.prestige),level:safeInt(app.level),at:dateValue(app.created_at)
    })),
    districtIds:[]
   };
  }
  function applySnapshot(data,updateBalance=false){
   const end=getEnd()||{};
   if(!end.holdings)end.holdings={directory:[],events:[],chat:[],invitations:[]};
   if(!end.map)end.map={districts:[]};
   const holdings=end.holdings;
   const localDirectory=Array.isArray(holdings.directory)?holdings.directory:[];
   const botClans=isAvailable()?[]:localDirectory.filter(clan=>clan?.isAI);
   const remoteRows=Array.isArray(data.clans)?data.clans:[];
   const remoteById=new Map(remoteRows.map(row=>[String(row.id),row]));
   const currentRow=data.clan&&typeof data.clan==="object"?data.clan:null;
   if(currentRow&&!remoteById.has(String(currentRow.id)))remoteRows.unshift(currentRow);
   const apps=Array.isArray(data.applications)?data.applications:[];
   const memberRows=Array.isArray(data.members)?data.members:[];
   const directory=remoteRows.map(row=>{
    const current=currentRow&&String(row.id)===String(currentRow.id);
    const applications=current?apps:[];
    const rows=current?memberRows:[];
    return mapClan(row,current,rows,applications,data.eloVersion);
   });
   // Keep the existing NPC opponents in the catalog; real Telegram clans are server-owned.
   const seen=new Set(directory.map(row=>row.id));
   botClans.forEach(bot=>{if(!seen.has(String(bot.id)))directory.push(bot);});
   holdings.directory=directory.slice(0,80);holdings.eloVersion=2;
   holdings.myHoldingId=data.member?.clan_id?String(data.member.clan_id):null;
   holdings.events=(Array.isArray(data.events)?data.events:[]).map(evt=>({
    id:String(evt.id),text:safeText(evt.message,180),
    at:dateValue(evt.created_at),kind:String(evt.kind||"event"),
    holdingId:evt.clan_id?String(evt.clan_id):null
   })).slice(-60);
   holdings.chat=(Array.isArray(data.messages)?data.messages:[]).map(message=>({
    id:String(message.id),userId:String(message.player_id||""),
    username:String(message.username||"@акционер"),
    text:safeText(message.message,180),at:dateValue(message.created_at),
    holdingId:currentRow?.id?String(currentRow.id):null
   })).slice(-60);
   holdings.invitations=(Array.isArray(data.invitations)?data.invitations:[]).map(invite=>({
    id:String(invite.id),holdingId:String(invite.clan_id),playerId:String(getPlayerId()),
    invitedBy:String(invite.invited_by||"Руководство"),at:dateValue(invite.created_at)
   }));
   holdings.applications=apps;
   holdings.lastWeeklyReset=holdings.lastWeeklyReset||Date.now();

   const sourceDistricts=Array.isArray(end.map.districts)?end.map.districts:[];
   const remoteDistricts=Array.isArray(data.territories)?data.territories:[];
   const remoteByDistrict=new Map(remoteDistricts.map(d=>[String(d.id),d]));
   end.map.districts=sourceDistricts.map(local=>{
    const remote=remoteByDistrict.get(String(local.id));
    if(!remote)return local;
    const owner=remote.owner_clan_id?String(remote.owner_clan_id):null;
    const challenger=remote.challenger_clan_id?String(remote.challenger_clan_id):null;
    const influence={};
    if(challenger&&safeInt(remote.attack_score)>0)influence[challenger]=safeInt(remote.attack_score);
    if(owner&&safeInt(remote.defense_score)>0)influence[owner]=safeInt(remote.defense_score);
    const baseDefense=clamp(safeInt(remote.base_defense),0,100);
    const fortificationBonus=Date.parse(remote.fortified_until)>Date.now()?clamp(safeInt(remote.fortification_bonus),0,72):0;
    return Object.assign({},local,{
     ownerId:owner,
     challengerClanId:challenger,
     attackScore:safeInt(remote.attack_score),
     defenseScore:safeInt(remote.defense_score),
     defensePoints:clamp(baseDefense+fortificationBonus,0,100),
     baseDefensePoints:baseDefense,
     fortificationBonus,
     fortifiedUntil:fortificationBonus?dateValue(remote.fortified_until):0,
     warTarget:100+(baseDefense+fortificationBonus)*2,
     influenceByHolding:influence,
     warStartedAt:remote.war_started_at?dateValue(remote.war_started_at):0,
     warEndsAt:remote.war_ends_at?dateValue(remote.war_ends_at):0,
     bonusTitle:String(remote.bonus_title||local.bonusTitle||""),
     description:String(remote.bonus_description||local.description||""),
     bonus:Object.assign({},local.bonus||{},remote.bonus||{})
    });
   });
   if(updateBalance&&data.balance!=null&&Number.isFinite(Number(data.balance)))setBalance(Math.max(0,Number(data.balance)));
   snapshot={
    unlocked:!!data.unlocked,player:data.player||null,activity:data.activity||{},
    member:data.member||null,clan:currentRow,members:memberRows,clans:remoteRows,
    territories:remoteDistricts,applications:apps,invitations:data.invitations||[],
    events:data.events||[],messages:data.messages||[],balance:Number(data.balance)||0
   };
   connected=true;lastError="";lastRefreshAt=Date.now();revision++;
   try{onChange(snapshot);}catch(error){console.warn("Clan cloud render callback failed",error);}
  }

  async function refresh(force=false){
   if(!isAvailable())return null;
   if(refreshPromise)return refreshPromise;
   if(!force&&Date.now()-lastRefreshAt<3500)return snapshot;
   loading=true;
   refreshPromise=request("overview").then(()=>snapshot).catch(error=>{
    connected=false;lastError=error?.message||String(error);
    throw error;
   }).finally(()=>{loading=false;refreshPromise=null;});
   return refreshPromise;
  }
  async function action(name,payload={}){
   const result=await request(name,payload);
   return result;
  }
  async function contribute(territoryId){
   return action("contribute",{territoryId:String(territoryId||"")});
  }
  async function createClan(payload={}){
   return action("create",payload);
  }
  async function join(clanId){return action("join",{clanId:String(clanId)});}
  async function requestJoin(clanId){return action("request_join",{clanId:String(clanId)});}
  async function invite(targetPlayerId){return action("invite",{targetPlayerId:String(targetPlayerId)});}
  async function respondInvitation(invitationId,accept){
   return action("respond_invitation",{invitationId:String(invitationId),accept:!!accept});
  }
  async function reviewApplication(applicationId,decision){
   return action("review_application",{applicationId:String(applicationId),decision});
  }
  async function donate(amount){return action("donate",{amount:safeInt(amount)});}
  async function setRole(targetPlayerId,role){return action("set_role",{targetPlayerId:String(targetPlayerId),role});}
  async function transferLeadership(targetPlayerId){return action("transfer_leadership",{targetPlayerId:String(targetPlayerId)});}
  async function removeMember(targetPlayerId){return action("remove_member",{targetPlayerId:String(targetPlayerId)});}
  async function updateSettings(payload={}){return action("update_settings",payload);}
  async function leave(){return action("leave");}
  async function sendChat(message){return action("chat",{message:safeText(message,180)});}

  return {
   isAvailable,isConnected,isLoading,getSnapshot,getError,
   request,refresh,applySnapshot,createClan,join,requestJoin,invite,
   respondInvitation,reviewApplication,donate,setRole,transferLeadership,
   removeMember,updateSettings,leave,sendChat,contribute,fortify:async territoryId=>action("fortify",{territoryId:String(territoryId||"")})
  };
 }
 return {create};
});