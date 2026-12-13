(function(root,factory){
 const api=factory(root.OfficeEndgameStore);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeCityMapSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(Store){
 "use strict";
 const MAX=100,clamp=(n,min,max)=>Math.max(min,Math.min(max,Number(n)||0));
 function create(options={}){
  const getEnd=options.getEnd,clans=options.clans,save=options.save||(()=>{}),onChange=options.onChange||(()=>{}),toast=options.toast||(()=>{}),getBalance=options.getBalance||(()=>0),spend=options.spend||(()=>false);
  const city=()=>getEnd().districts,me=()=>clans?.getHolding?.()||null,ownId=()=>me()?.id||null;
  function select(id){if(!Store.DISTRICTS.some(d=>d.id===id))return false;city().selectedId=id;onChange();return true;}
  function getDistrict(id=city().selectedId){return city().items.find(d=>d.id===id)||city().items[0];}
  function progressFor(d,id=ownId()){return id?clamp(d.challengeProgress?.[id],0,MAX):0;}
  function canAttack(id){
   const h=me(),d=getDistrict(id);if(!h)return {ok:false,reason:"holding"};
   if(h.level<1)return {ok:false,reason:"level"};
   if(d.ownerId===h.id)return {ok:false,reason:"owned"};
   return {ok:true,district:d,progress:progressFor(d,h.id)};
  }
  function recordBattle({districtId,won,opponentName=""}={}){
   const gate=canAttack(districtId);if(!gate.ok)return {ok:false,reason:gate.reason};
   const d=gate.district,h=me(),current=progressFor(d,h.id),now=Date.now();
   d.challengeProgress=d.challengeProgress||{};
   if(won){
    const base=34,contribution=Math.min(8,Math.floor((Number(h.level)||1)/2));
    const next=Math.min(MAX,current+base+contribution);d.challengeProgress[h.id]=next;d.lastBattleAt=now;
    Store.addEvent(getEnd(),"["+h.tag+"] одержал победу в районе «"+d.short+"» · влияние "+next+"%","district-win");
    if(next>=MAX){
     const old=city().items.find(x=>x.id===d.id)?.ownerId,previous= h;
     d.ownerId=h.id;d.influence=100;d.defensePoints=Math.max(d.defensePoints,45);d.challengeProgress={};
     Store.addEvent(getEnd(),"["+h.tag+"] захватил район «"+d.name+"»"+(old?" у соперника":"")+". Бонус района активирован.","district-capture");
     toast("Район захвачен: "+d.name+" · бонус включён");
     save();onChange();return {ok:true,captured:true,progress:100,owner:h.id};
    }
    toast("Победа в районе · влияние +"+(base+contribution)+"%");
   }else{
    d.challengeProgress[h.id]=Math.max(0,current-8);d.defensePoints=Math.min(100,d.defensePoints+2);d.lastBattleAt=now;
    Store.addEvent(getEnd(),"Штурм района «"+d.short+"» отбит защитником "+(opponentName||"гарнизоном"),"district-defence");
    toast("Гарнизон удержал район · атака отбита");
   }
   save();onChange();return {ok:true,captured:false,progress:d.challengeProgress[h.id]||0};
  }
  function fortify(id,amount=6000){
   const h=me(),d=getDistrict(id);if(!h)return {ok:false,reason:"holding"};
   if(d.ownerId!==h.id)return {ok:false,reason:"not-owner"};
   const cost=Math.max(1000,Math.floor(Number(amount)||6000));if(getBalance()<cost||!spend(cost))return {ok:false,reason:"funds",required:cost};
   const gain=Math.max(5,Math.min(18,Math.round(cost/1500)));d.defensePoints=clamp(d.defensePoints+gain,0,100);d.influence=clamp(d.influence+Math.ceil(gain/2),0,100);
   h.treasury+=Math.floor(cost*.1);Store.addEvent(getEnd(),"["+h.tag+"] укрепил оборону района «"+d.short+"» · защита +"+gain,"district-fortify");
   save();onChange();toast("Оборона укреплена · +"+gain+" очков защиты");return {ok:true,gain};
  }
  function nextRewardAt(){return Number(city().nextRewardAt)||Date.now()+86400000;}
  function tick(now=Date.now()){
   const c=city();let changed=false;
   if(now>=c.nextRewardAt){
    const finance=c.items.find(d=>d.id==="finance");
    if(finance?.ownerId){
     const h=getEnd().holdings.directory.find(x=>x.id===finance.ownerId);
     if(h){const payout=Math.max(2500,Math.floor((Number(h.level)||1)*4500+finance.defensePoints*100));h.treasury+=payout;Store.addEvent(getEnd(),"Финансовый квартал перечислил $"+payout.toLocaleString("ru-RU")+" в казну ["+h.tag+"]","dividend");changed=true;}
    }
    c.nextRewardAt=now+86400000;changed=true;
   }
   if(now>=c.nextAiActionAt){
    const bots=getEnd().holdings.directory.filter(h=>h.isBot&&h.id!==ownId()),targets=c.items.filter(d=>d.ownerId&&d.ownerId!==null&&d.ownerId!==ownId());
    if(bots.length&&targets.length){
     const bot=bots[Math.floor((now/60000)%bots.length)],target=targets[Math.floor((now/90000)%targets.length)];
     if(target.ownerId!==bot.id){
      target.defensePoints=Math.max(10,target.defensePoints-2);target.challengeProgress[bot.id]=clamp((Number(target.challengeProgress[bot.id])||0)+8,0,100);
      Store.addEvent(getEnd(),"ИИ-холдинг ["+bot.tag+"] проводит разведку района «"+target.short+"»","ai-attack");changed=true;
      if(target.challengeProgress[bot.id]>=100){
       target.ownerId=bot.id;target.influence=100;target.challengeProgress={};Store.addEvent(getEnd(),"ИИ-холдинг ["+bot.tag+"] перехватил контроль над районом «"+target.short+"»","ai-capture");
      }
     }
    }
    c.nextAiActionAt=now+120000+Math.floor((now%7)*15000);changed=true;
   }
   if(changed){save();onChange();}
   return changed;
  }
  function snapshot(){return {districts:city().items,selected:getDistrict(),ownHolding:me(),nextRewardAt:nextRewardAt()};}
  return Object.freeze({select,getDistrict,progressFor,canAttack,recordBattle,fortify,tick,snapshot,nextRewardAt});
 }
 return Object.freeze({MAX,create});
});