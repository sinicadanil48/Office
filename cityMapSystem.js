(function(root,factory){
 const api=factory();
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeCityMapSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const DAY=86400000,ATTACK_COOLDOWN=12000,AI_TICK_MS=6*60*1000,FORTIFY_COST=5000;
 const whole=n=>Math.max(0,Math.floor(Number(n)||0));
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function create(options){
  const settings=options||{},getEnd=typeof settings.getEnd==="function"?settings.getEnd:()=>({});
  const getMap=()=>{const end=getEnd()||{};if(!end.map)end.map={districts:[],selectedDistrictId:"city-center",lastTickAt:Date.now(),nextAiAt:Date.now()+AI_TICK_MS};if(!Array.isArray(end.map.districts))end.map.districts=[];return end.map;};
  const getDistrict=id=>getMap().districts.find(d=>d.id===String(id))||null;
  const getMyHolding=()=>settings.clans?.getHolding?.()||null;
  const addEvent=(text,kind="district",holdingId=null)=>{
   const end=getEnd(),events=end.holdings?.events;if(!Array.isArray(events))return;
   events.push({id:"district_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,6),text:String(text).slice(0,180),kind,at:Date.now(),holdingId});end.holdings.events=events.slice(-40);
  };
  const save=()=>{try{settings.save?.();}catch(error){console.warn("City map save failed",error);}try{settings.onChange?.();}catch(error){console.warn("City map render failed",error);}};
  function getProgress(districtId,holdingId){
   const district=getDistrict(districtId);if(!district)return {points:0,target:100,percent:0};
   const holding=holdingId||getMyHolding()?.id,points=whole(district.influenceByHolding?.[holding]);
   const target=100+Math.round(whole(district.defensePoints)*.45);
   return {points,target,percent:clamp(points/target*100,0,100)};
  }
  function canAttack(districtId){
   const district=getDistrict(districtId),holding=getMyHolding();
   if(!holding)return {ok:false,reason:"no_holding",district};
   if(!district)return {ok:false,reason:"not_found",district:null};
   if(typeof settings.canBattle==="function"&&!settings.canBattle())return {ok:false,reason:"office_required",district};
   if(district.ownerId===holding.id)return {ok:false,reason:"owned",district};
   if(Number(district.attackCooldownUntil)>Date.now())return {ok:false,reason:"cooldown",district,remainingMs:Number(district.attackCooldownUntil)-Date.now()};
   return {ok:true,reason:"ready",district,defenderHolding:district.ownerId?getEnd().holdings.directory.find(h=>h.id===district.ownerId)||null:null};
  }
  function selectDistrict(districtId){
   const district=getDistrict(districtId);if(!district)return false;
   getMap().selectedDistrictId=district.id;return true;
  }
  function capture(district,holding,oldOwnerId){
   const end=getEnd(),directory=end.holdings?.directory||[];
   if(oldOwnerId){const old=directory.find(h=>h.id===oldOwnerId);if(old&&Array.isArray(old.districtIds))old.districtIds=old.districtIds.filter(id=>id!==district.id);}
   const permanentDefense=clamp(whole(district.baseDefensePoints??district.defensePoints),0,100);
   district.ownerId=holding.id;district.defensePoints=clamp(Math.max(28,permanentDefense),0,100);
   district.baseDefensePoints=district.defensePoints;district.fortificationBonus=0;
   district.influenceByHolding={};district.fortifiedUntil=0;district.lastAttackAt=Date.now();district.nextRewardAt=Date.now()+DAY;
   if(!Array.isArray(holding.districtIds))holding.districtIds=[];
   if(!holding.districtIds.includes(district.id))holding.districtIds.push(district.id);
   const name=directory.find(h=>h.id===oldOwnerId)?.name||"нейтрального гарнизона";
   settings.clans?.addExperience?.(holding.id,400,"захват района «"+district.short+"»");
   addEvent("Холдинг ["+holding.tag+"] захватил район «"+district.name+"» у "+name,"capture",holding.id);
   try{settings.toast?.("Район захвачен: "+district.short+" · бонус активирован · +400 XP холдингу");}catch(error){}
  }
  function recordBattle(result={}){
   const district=getDistrict(result.districtId),holding=getMyHolding();
   if(!district||!holding)return {ok:false,reason:"no_target"};
   const now=Date.now();district.lastBattleAt=now;district.attackCooldownUntil=now+ATTACK_COOLDOWN;
   const progress=getProgress(district.id,holding.id);
   settings.clans?.addExperience?.(holding.id,result.won?75:20,result.won?"победа в районном штурме":"участие в защите района");
   const contribution=settings.clans?.recordBattleContribution?.(result.score|| (result.won?100:30),"районная битва «"+district.short+"»")||null;
   if(!result.won){
    addEvent("Штурм района «"+district.short+"» отражён. Влияние не увеличено.","defense",holding.id);
    save();return {ok:true,won:false,progress};
   }
   const activityBonus=contribution?.ok?Math.min(10,Math.floor(contribution.weeklyBattleScore/200)*2):0;
   const gain=Math.round(clamp(34+Math.max(0,(Number(holding.rating)||1000)-1000)/180+activityBonus,34,58));
   district.influenceByHolding= district.influenceByHolding||{};
   district.influenceByHolding[holding.id]=whole(district.influenceByHolding[holding.id])+gain;
   const next=getProgress(district.id,holding.id);
   addEvent(holding.name+" получил "+gain+" очков влияния в районе «"+district.short+"» ("+Math.round(next.percent)+"%).","influence",holding.id);
   const resultState={ok:true,won:true,gain,progress:next,captured:false};
   if(next.percent>=100){
    const previous=district.ownerId;capture(district,holding,previous);resultState.captured=true;resultState.previousOwnerId=previous;
   }else{
    try{settings.toast?.("Победа! +"+gain+" очков влияния · "+Math.round(next.percent)+"% контроля");}catch(error){}
   }
   save();return resultState;
  }
  function fortify(districtId,now=Date.now()){
   const district=getDistrict(districtId),holding=getMyHolding();
   if(!district||!holding||district.ownerId!==holding.id)return {ok:false,reason:"not_owned"};
   now=Number.isFinite(Number(now))?Number(now):Date.now();
   const base=clamp(whole(district.baseDefensePoints??district.defensePoints),0,100),active=Number(district.fortifiedUntil)>now;
   const currentBonus=active?clamp(whole(district.fortificationBonus),0,100-base):0;
   const nextBonus=Math.min(72,100-base,currentBonus+18);
   if(nextBonus<=currentBonus)return {ok:false,reason:"maxed"};
   const payment=settings.clans?.spendTreasury?.(FORTIFY_COST,"укрепление района «"+district.short+"»");
   if(!payment?.ok)return {ok:false,reason:payment?.reason==="treasury_funds"?"treasury_funds":"treasury_unavailable",cost:FORTIFY_COST,available:payment?.available||0};
   district.baseDefensePoints=base;district.fortificationBonus=nextBonus;
   district.defensePoints=clamp(base+nextBonus,0,100);
   district.fortifiedUntil=now+6*60*60*1000;
   addEvent("Холдинг ["+holding.tag+"] укрепил район «"+district.short+"». Временная защита: +"+nextBonus+" · всего "+district.defensePoints+"/100 на 6 часов.","fortify",holding.id);
   save();try{settings.toast?.("Оборона укреплена за счёт казны · +18 очков на 6 часов");}catch(error){}
   return {ok:true,defensePoints:district.defensePoints,fortificationBonus:nextBonus,fortifiedUntil:district.fortifiedUntil,treasury:payment.treasury,spent:payment.amount};
  }
  function aiAttack(map,now){
   const end=getEnd(),holdingDirectory=end.holdings?.directory||[];
   const bots=holdingDirectory.filter(h=>h.isAI);if(!bots.length)return false;
   const myId=end.holdings?.myHoldingId;
   const candidates=map.districts.filter(d=>d.ownerId&&d.ownerId!==myId);
   const playerOwned=map.districts.filter(d=>d.ownerId===myId);
   let target=null,attacker=null;
   if(playerOwned.length){
    target=playerOwned[Math.abs(Math.floor(now/480000))%playerOwned.length];
    const current=whole(target.aiPressure);attacker=bots[Math.abs(Math.floor(now/300000))%bots.length];
    target.aiPressure=current;
    const attackStrength=8+Math.floor((Number(attacker.level)||1)*1.5);
    target.influenceByHolding=target.influenceByHolding||{};
    target.influenceByHolding[attacker.id]=whole(target.influenceByHolding[attacker.id])+attackStrength;
    const threshold=100+Math.round(whole(target.defensePoints)*.45);
    addEvent("Холдинг ["+attacker.tag+"] атакует район «"+target.short+"» · "+Math.min(100,Math.round(target.influenceByHolding[attacker.id]/threshold*100))+"% влияния.","ai-attack",attacker.id);
    if(target.influenceByHolding[attacker.id]>=threshold){
     const old=target.ownerId,permanentDefense=clamp(whole(target.baseDefensePoints??target.defensePoints),0,100),capturedDefense=Math.max(28,permanentDefense-5);
     target.ownerId=attacker.id;target.defensePoints=capturedDefense;target.baseDefensePoints=capturedDefense;target.fortificationBonus=0;target.fortifiedUntil=0;target.nextRewardAt=now+DAY;target.influenceByHolding={};
     const previous=holdingDirectory.find(h=>h.id===old);if(previous&&Array.isArray(previous.districtIds))previous.districtIds=previous.districtIds.filter(id=>id!==target.id);
     attacker.districtIds=Array.isArray(attacker.districtIds)?attacker.districtIds:[];if(!attacker.districtIds.includes(target.id))attacker.districtIds.push(target.id);
     settings.clans?.addExperience?.(attacker.id,300,"захват ИИ-холдингом района «"+target.short+"»");
     addEvent("ИИ-холдинг ["+attacker.tag+"] перехватил район «"+target.short+"».","ai-capture",attacker.id);
     try{settings.toast?.("Внимание: противник захватил район «"+target.short+"»");}catch(error){}
    }
   }else{
    const neutral=map.districts.filter(d=>!d.ownerId);
    if(!neutral.length)return false;
    target=neutral[Math.abs(Math.floor(now/480000))%neutral.length];
    attacker=bots[Math.abs(Math.floor(now/600000)+1)%bots.length];
    target.influenceByHolding=target.influenceByHolding||{};
    target.influenceByHolding[attacker.id]=whole(target.influenceByHolding[attacker.id])+10;
    const threshold=100+Math.round(whole(target.defensePoints)*.45);
    if(target.influenceByHolding[attacker.id]>=threshold){
     target.ownerId=attacker.id;target.baseDefensePoints=clamp(whole(target.defensePoints),0,100);target.fortificationBonus=0;target.fortifiedUntil=0;target.nextRewardAt=now+DAY;target.influenceByHolding={};attacker.districtIds=Array.isArray(attacker.districtIds)?attacker.districtIds:[];
     if(!attacker.districtIds.includes(target.id))attacker.districtIds.push(target.id);
     settings.clans?.addExperience?.(attacker.id,300,"захват ИИ-холдингом района «"+target.short+"»");
     addEvent("ИИ-холдинг ["+attacker.tag+"] занял нейтральный район «"+target.short+"».","ai-capture",attacker.id);
    }
   }
   return true;
  }
  function tick(now=Date.now()){
   const map=getMap();let changed=false;
   map.districts.forEach(d=>{
    const fortifiedUntil=Number(d.fortifiedUntil)||0;
    if(fortifiedUntil>0&&fortifiedUntil<=now){
     const base=clamp(whole(d.baseDefensePoints??d.defensePoints),0,100);
     d.baseDefensePoints=base;d.fortificationBonus=0;d.defensePoints=base;d.fortifiedUntil=0;
     addEvent("Временное укрепление района «"+d.short+"» завершилось. Базовая защита восстановлена: "+base+"/100.","fortify-expired",d.ownerId||null);
     changed=true;
    }
    const dueAt=Number(d.nextRewardAt)||now+DAY;
    if(dueAt<=now){
     const periods=Math.max(1,Math.floor((now-dueAt)/DAY)+1),holdingId=d.ownerId;
     const daily=whole(d.bonus?.treasuryDaily??d.bonus?.dividends);
     if(holdingId&&daily>0){
      const owner=(getEnd().holdings?.directory||[]).find(h=>h.id===holdingId);
      if(owner){
       const multiplier=Number(owner.level)>=8?1.10:1;
       settings.clans?.depositTreasury?.(holdingId,Math.floor(daily*periods*multiplier),"ежедневный доход района «"+d.short+"» · "+periods+" дн.");
      }
     }
     d.nextRewardAt=dueAt+periods*DAY;changed=true;
    }
   });
   if(Number(map.nextAiAt)<=now){
    if(aiAttack(map,now))changed=true;
    map.nextAiAt=now+AI_TICK_MS;changed=true;
   }
   map.lastTickAt=now;
   if(changed){settings.save?.();settings.onChange?.();}
   return changed;
  }
  function getDistricts(){return getMap().districts;}
  function getSelected(){return getDistrict(getMap().selectedDistrictId)||getDistricts()[0]||null;}
  return {FORTIFY_COST,AI_TICK_MS,getDistrict,getDistricts,getSelected,getProgress,canAttack,selectDistrict,recordBattle,fortify,tick};
 }
 return {FORTIFY_COST,AI_TICK_MS,create};
});