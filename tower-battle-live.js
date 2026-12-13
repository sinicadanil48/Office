(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeLiveTowerBattles=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 function makeError(message){return new Error(String(message||"Live PvP request failed"));}
 function create(options){
  const settings=options||{},db=settings.db,endpoint=String(settings.endpoint||"").replace(/\/$/,""),anonKey=String(settings.anonKey||""),initData=String(settings.initData||"");
  let channel=null,closed=false;
  async function request(action,payload){
   if(closed)throw makeError("Live PvP connection is closed");
   if(!endpoint||!anonKey||!initData)throw makeError("Open the game inside Telegram to use live PvP");
   const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","apikey":anonKey,"Authorization":"Bearer "+anonKey},body:JSON.stringify(Object.assign({action,initData},payload||{}))});
   let data={};try{data=await response.json();}catch(_error){data={};}
   if(!response.ok)throw makeError(data.error||("Live PvP server returned "+response.status));
   return data;
  }
  function watch(matchId,onState,onStatus){
   if(!db||!matchId)return()=>{};
   if(channel){db.removeChannel(channel).catch(()=>{});channel=null;}
   channel=db.channel("tower-battle:"+String(matchId));
   channel.on("broadcast",{event:"state"},event=>{
    if(typeof onState==="function")onState(event?.payload||{});
   });
   channel.subscribe(status=>{if(typeof onStatus==="function")onStatus(status);});
   return ()=>{
    if(channel){const current=channel;channel=null;db.removeChannel(current).catch(()=>{});}
   };
  }
  function close(){closed=true;if(channel){db?.removeChannel(channel).catch(()=>{});channel=null;}}
  return Object.freeze({
   profile:()=>request("profile"),
   leaderboard:()=>request("leaderboard"),
   join:()=>request("join"),
   queueStatus:()=>request("queue_status"),
   cancel:()=>request("cancel"),
   state:matchId=>request("state",{matchId}),
   ability:(matchId,ability)=>request("ability",{matchId,ability}),
   submit:(matchId,round,attack,defense,ability="none")=>request("submit",{matchId,round,attack,defense,ability}),
   watch,close
  });
 }
 return Object.freeze({create});
});
