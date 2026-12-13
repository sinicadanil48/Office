(function(root,factory){
 const api=factory(root.OfficeEndgameStore);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeIPOSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(Store){
 "use strict";
 const MIN_CAPITAL=250000;
 const round=n=>Math.max(0,Math.floor(Number(n)||0));
 function create(options={}){
  const getState=options.getState,save=options.save||(()=>{}),toast=options.toast||(()=>{}),onChange=options.onChange||(()=>{}),hasPenthouse=options.hasPenthouse||(()=>false),getMetrics=options.getMetrics||(()=>({}));
  const end=()=>getState().endgame.ipo;
  function eligible(){
   const state=getState();return {unlocked:!!hasPenthouse(),capitalReady:round(state.balance)>=MIN_CAPITAL,ready:!!hasPenthouse()&&round(state.balance)>=MIN_CAPITAL};
  }
  function preview(){
   const s=getState(),m=getMetrics()||{},cash=round(s.balance),furnitureValue=round(m.furnitureValue),avgLevel=Math.max(1,Number(m.averageLevel)||1),rankedWins=round(m.rankedWins),elo=round(m.elo)||1000;
   const capitalScore=Math.floor(Math.sqrt(Math.max(0,cash)/250000)*2.2);
   const assetScore=Math.floor(Math.log10(1+furnitureValue/5000)*1.25);
   const leagueScore=Math.floor(rankedWins/5)+Math.floor(Math.max(0,elo-1000)/500);
   const stars=Math.max(1,Math.min(8,capitalScore+assetScore+leagueScore));
   const shares=Math.max(100,Math.floor(cash/1000+furnitureValue/180+rankedWins*75+elo*.08));
   const nextCapital=Math.min(250000,2500+Math.max(0,end().lifetimeStars+stars)*1800);
   return Object.freeze({capital:cash,furnitureValue,averageLevel:avgLevel,rankedWins,elo,stars,shares,startingCapital:nextCapital,breakdown:{capital:capitalScore,assets:assetScore,league:leagueScore}});
  }
  function perform(startAt="garage"){
   const gate=eligible();if(!gate.unlocked){toast("Сначала постройте Этаж 05 · Пентхаус");return {ok:false,reason:"penthouse"};}
   if(!gate.capitalReady){toast("Для IPO требуется не менее $250 000 свободного капитала");return {ok:false,reason:"capital"};}
   const deal=preview(),ipo=end(),now=Date.now(),nextCount=ipo.count+1;
   ipo.count=nextCount;ipo.lifetimeStars+=deal.stars;ipo.shares+=deal.shares;ipo.startingCapital=deal.startingCapital;
   if(nextCount>=1&&!ipo.unlockedSkins.includes("cyberpunk"))ipo.unlockedSkins.push("cyberpunk");
   if(nextCount>=2&&!ipo.unlockedSkins.includes("golden"))ipo.unlockedSkins.push("golden");
   const skin=nextCount===1?"cyberpunk":nextCount===2?"golden":ipo.selectedSkin;
   if(skin&&ipo.unlockedSkins.includes(skin))ipo.selectedSkin=skin;
   ipo.history.unshift({id:"ipo_"+now,at:now,stars:deal.stars,shares:deal.shares,capital:deal.capital,furnitureValue:deal.furnitureValue,rankedWins:deal.rankedWins,skin,startingCapital:ipo.startingCapital});
   ipo.history=ipo.history.slice(0,12);
   const result={ok:true,deal,skin,count:nextCount,startAt:startAt==="floor1"?"floor1":"garage"};
   options.resetCompany?.(result.startAt,ipo.startingCapital);
   save();onChange();toast("IPO #"+nextCount+" завершено · +"+deal.stars+" ★ · "+deal.shares.toLocaleString("ru-RU")+" акций");
   return result;
  }
  function buyPerk(id){
   const meta=Store?.PERKS?.[id];if(!meta)return {ok:false,reason:"unknown"};
   const ipo=end(),rank=Number(ipo.perks[id])||0,cost=meta.cost(rank);
   if(rank>=meta.max)return {ok:false,reason:"max"};
   if(ipo.lifetimeStars-ipo.spentStars<cost)return {ok:false,reason:"stars",cost};
   ipo.perks[id]=rank+1;ipo.spentStars+=cost;save();onChange();toast("Постоянный перк улучшен: "+meta.name);return {ok:true,rank:rank+1,cost};
  }
  function selectSkin(id){
   const ipo=end();if(!ipo.unlockedSkins.includes(id))return false;
   ipo.selectedSkin=id;save();onChange();options.applySkin?.(id);return true;
  }
  return Object.freeze({MIN_CAPITAL,eligible,preview,perform,buyPerk,selectSkin});
 }
 return Object.freeze({MIN_CAPITAL,create});
});