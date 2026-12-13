(function(root,factory){
 const api=factory(root.OfficeEndgameStore);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeEndgameUI=api;
})(typeof window!=="undefined"?window:globalThis,function(Store){
 "use strict";
 const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const money=n=>"$"+Math.floor(Number(n)||0).toLocaleString("ru-RU");
 const dateLeft=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return s>=3600?Math.floor(s/3600)+"ч "+Math.floor(s%3600/60)+"м":Math.floor(s/60)+"м "+s%60+"с";};
 function create(options={}){
  const root=options.root||document.getElementById("officeEndgame"),ipo=options.ipo,clans=options.clans,map=options.map,services=options.services||{};
  if(!root)return Object.freeze({render(){},destroy(){}});
  let tab="ipo",query="",filterRating=0,selectedDistrict="city",bound=false;
  const state=()=>services.getEnd(),balance=()=>Number(services.getBalance?.())||0;
  function tabBar(){return '<div class="eg-tabbar"><button data-eg-tab="ipo" class="'+(tab==="ipo"?"active":"")+'">IPO · Перерождение</button><button data-eg-tab="holdings" class="'+(tab==="holdings"?"active":"")+'">Холдинг</button><button data-eg-tab="map" class="'+(tab==="map"?"active":"")+'">Карта районов</button></div>';}
  function card(title,body,extra=""){return '<section class="eg-card '+extra+'"><div class="eg-card-title">'+title+'</div>'+body+'</section>';}
  function bar(value,colorClass=""){const v=Math.max(0,Math.min(100,Number(value)||0));return '<div class="eg-track '+colorClass+'"><i style="width:'+v+'%"></i></div>';}
  function renderIpo(){
   const s=state().ipo,gate=ipo.eligible(),deal=ipo.preview(),available=s.lifetimeStars-s.spentStars;
   const built=services.getProgress?.()||{built:0,max:5},penthouse=!!gate.unlocked;
   const status=penthouse?(gate.capitalReady?"Корпорация готова выйти на биржу":"Пентхаус построен · накопите капитал"):"Требуется Этаж 05 · Пентхаус";
   const progress=Math.min(100,balance()/ipo.MIN_CAPITAL*100);
   const preview='<div class="eg-kpis"><div><small>ТЕКУЩИЙ КАПИТАЛ</small><b>'+money(deal.capital)+'</b></div><div><small>АКТИВЫ И МЕБЕЛЬ</small><b>'+money(deal.furnitureValue)+'</b></div><div><small>ПОБЕДЫ В ЛИГЕ</small><b>'+deal.rankedWins+'</b></div><div><small>ELO</small><b>'+deal.elo+'</b></div></div>'+
    '<div class="eg-deal"><div><small>ПРЕДПРОСМОТР IPO #'+(s.count+1)+'</small><strong>+'+deal.stars+' ★</strong><span>Акции: '+deal.shares.toLocaleString("ru-RU")+'</span></div><div><small>СТАРТОВЫЙ КАПИТАЛ</small><b>'+money(deal.startingCapital)+'</b></div></div>'+
    '<div class="eg-breakdown"><span>Капитал <b>+'+deal.breakdown.capital+'</b></span><span>Активы <b>+'+deal.breakdown.assets+'</b></span><span>Лига <b>+'+deal.breakdown.league+'</b></span></div>';
   const action=penthouse?'<div class="eg-progress-copy"><span>'+money(balance())+' / '+money(ipo.MIN_CAPITAL)+'</span><b>'+Math.round(progress)+'%</b></div>'+bar(progress,"gold")+
    '<div class="eg-form-row"><label>Новая корпорация начнёт с</label><select id="egIpoStart"><option value="garage">Гаража · $'+Number(s.startingCapital).toLocaleString("ru-RU")+'</option><option value="floor1">Этажа 01 · быстрая перестройка</option></select></div>'+
    '<button class="eg-primary" data-eg-action="ipo" '+(!gate.ready?"disabled":"")+'>ПРОВЕСТИ IPO · СБРОСИТЬ ЦИКЛ</button>':'<button class="eg-primary" data-eg-action="open-floors">ПЕРЕЙТИ К СТРОИТЕЛЬСТВУ ЭТАЖЕЙ</button>';
   const warning='<div class="eg-warning">IPO сбрасывает деньги текущего цикла, мебель, инвестиции и этажи. Вечные ★, акции, перки, скины, PvP-история, Холдинг и контроль районов сохраняются. Перед сделкой проверьте предпросмотр.</div>';
   const perks=Object.entries(Store.PERKS).map(([id,p])=>{const rank=Number(s.perks[id])||0,cost=p.cost(rank),disabled=rank>=p.max||available<cost;return '<div class="eg-perk"><div><b>'+esc(p.name)+'</b><small>'+esc(p.description)+'</small><span>Уровень '+rank+' / '+p.max+' · следующая цена: '+cost+' ★</span></div><button data-eg-perk="'+id+'" '+(disabled?"disabled":"")+'>'+(rank>=p.max?"МАКС":"УЛУЧШИТЬ")+'</button></div>';}).join("");
   const skinNames={standard:"Классический",cyberpunk:"Неоновый Киберпанк",golden:"Золотой Эмират"};
   const skins=s.unlockedSkins.map(id=>'<button class="eg-skin '+(s.selectedSkin===id?"active":"")+'" data-eg-skin="'+id+'"><i style="--skin-color:'+(id==="cyberpunk"?"#32dce1":id==="golden"?"#e8c66d":"#aebac6")+'"></i><span>'+skinNames[id]+'</span><small>'+(id==="standard"?"Изначальный стиль":id==="cyberpunk"?"Открывается после IPO #1":"Открывается после IPO #2")+'</small>'+(s.selectedSkin===id?'<b>АКТИВЕН</b>':"")+'</button>').join("");
   const history=s.history.slice(0,4).map(x=>'<div class="eg-list-row"><span>IPO #'+(s.count-s.history.indexOf(x))+' · '+new Date(x.at).toLocaleDateString("ru-RU")+'</span><b>+'+x.stars+' ★ · '+Number(x.shares).toLocaleString("ru-RU")+' акций</b></div>').join("")||'<div class="eg-muted">История размещений пока пуста.</div>';
   return card("ФОНДОВЫЙ РЫНОК · ПЕРЕРОЖДЕНИЕ",'<div class="eg-ipo-hero"><div><small>ПОЖИЗНЕННЫЕ АКТИВЫ</small><strong>'+s.lifetimeStars+' ★</strong><span>'+money(s.startingCapital)+' стартового капитала · '+s.shares.toLocaleString("ru-RU")+' акций</span></div><div class="eg-orbit">IPO<br><b>#'+s.count+'</b></div></div><div class="eg-status"><i class="'+(gate.ready?"ready":"")+'"></i><b>'+status+'</b><small>Минимальный капитал для размещения: '+money(ipo.MIN_CAPITAL)+'</small></div>'+preview+action+warning, "eg-ipo-card")+
    card("ДРЕВО АКЦИОНЕРОВ · ПОСТОЯННЫЕ ПЕРКИ",'<div class="eg-perk-balance">Доступно для инвестиций: <b>'+available+' ★</b> <span>Потрачено: '+s.spentStars+' ★</span></div><div class="eg-perk-list">'+perks+'</div>')+
    card("АРХИТЕКТУРНЫЙ БРЕНД",'<p class="eg-muted">Оформление меняет металлический каркас, стекло, подсветку и палитру вашей башни в обзоре и на боевой арене.</p><div class="eg-skins">'+skins+'</div>')+
    card("ИСТОРИЯ РАЗМЕЩЕНИЙ",history);
  }
  function renderDirectory(){
   const list=clans.directory(query,filterRating),own=clans.getHolding();
   const entries=list.map(h=>{
    const buttonLabel=own?"ВЫ УЖЕ В ХОЛДИНГЕ":"ВСТУПИТЬ";
    return `<article class="eg-holding-row">
      <i style="--hold-color:${esc(h.color)}">${esc(h.emblem)}</i>
      <div><b>${esc(h.name)} <span>[${esc(h.tag)}]</span></b>
      <small>Ур. ${h.level} · ELO ${h.rating} · вход от ${h.minElo} · ${h.members?.length||0} участников</small></div>
      <button data-eg-join="${esc(h.id)}" ${own?"disabled":""}>${buttonLabel}</button>
    </article>`;
   }).join("")||'<div class="eg-muted">По вашему фильтру холдингов не найдено.</div>';
   return card("КАТАЛОГ ХОЛДИНГОВ · ИИ И ИГРОКИ",`<div class="eg-search-row">
    <input id="egClanSearch" value="${esc(query)}" placeholder="Поиск по названию или тегу">
    <select id="egClanFilter">
      <option value="0" ${filterRating===0?"selected":""}>Все лиги</option>
      <option value="1100" ${filterRating===1100?"selected":""}>Серебро · 1100+ ELO</option>
      <option value="1500" ${filterRating===1500?"selected":""}>Золото · 1500+ ELO</option>
      <option value="2000" ${filterRating===2000?"selected":""}>Элита · 2000+ ELO</option>
    </select></div><div class="eg-holding-list">${entries}</div>`);
  }
  function renderOwnHolding(){
   const h=clans.getHolding();if(!h)return card("ОСНОВАТЬ КОРПОРАТИВНЫЙ ХОЛДИНГ",'<p class="eg-muted">Создайте собственный союз или вступите в один из холдингов каталога. Основание стоит $25 000. Холдинг сохраняет уровень, казну и участников после IPO.</p><form id="egCreateClan" class="eg-form"><label>Название холдинга<input name="name" maxlength="36" placeholder="Например, Northstar Group" required minlength="3"></label><div class="eg-grid2"><label>Тег<input name="tag" maxlength="5" placeholder="NSTAR" required minlength="2"></label><label>Эмблема<select name="emblem"><option>◈</option><option>♜</option><option>⬡</option><option>✦</option><option>⚙</option><option>♛</option></select></label><label>Цвет флага<input name="color" type="color" value="#c59a53"></label><label>Минимальный ELO<input name="minElo" type="number" min="100" max="5000" step="100" value="1000"></label></div><button class="eg-primary" type="submit">ОСНОВАТЬ ХОЛДИНГ · $25 000</button></form>')+
    '<div class="eg-membership-empty">Вы пока не состоите в холдинге. После создания или вступления откроются казна, чат и командные бонусы.</div>';
   const buffs=clans.getBuffs(),members=(h.members||[]).map(m=>'<div class="eg-member"><span class="eg-avatar">'+(m.role==="president"?"♛":m.role==="vice"?"◆":"●")+'</span><div><b>'+esc(m.username||"Акционер")+'</b><small>'+({president:"Президент",vice:"Вице-президент",shareholder:"Акционер"}[m.role]||"Акционер")+' · ELO '+m.elo+' · вклад '+money(m.weeklyContribution)+'</small></div><i class="'+(m.online?"online":"")+'">'+(m.online?"ONLINE":"OFFLINE")+'</i>'+((clans.getMemberRole()==="president"||clans.getMemberRole()==="vice")&&m.role==="shareholder"?'<button data-eg-promote="'+esc(m.id)+'">В ОФИЦЕРЫ</button>':"")+'</div>').join("");
   const events=state().holdings.events.filter(e=>!e.holdingId||e.holdingId===h.id).slice(0,6).map(e=>'<div class="eg-feed-row"><small>'+new Date(e.at).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})+'</small><span>'+esc(e.text)+'</span></div>').join("");
   const chat=state().holdings.chat.filter(m=>m.holdingId===h.id).slice(-12).map(m=>'<div class="eg-chat-row"><b>'+esc(m.username)+'</b><span>'+esc(m.text)+'</span><small>'+new Date(m.at).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})+'</small></div>').join("")||'<div class="eg-muted">Начните корпоративное обсуждение.</div>';
   const buffRows=[["Логистический хаб",h.level>=2?"+10% к доходу":"Открывается на уровне 2"],["Военный подряд",h.level>=3?"+8% к щиту PvP":"Открывается на уровне 3"],["Юридический отдел",h.level>=4?"Защита 25% потери ELO":"Открывается на уровне 4"]];
   return card("КОРПОРАТИВНЫЙ ХОЛДИНГ",'<div class="eg-holding-hero"><i style="--hold-color:'+esc(h.color)+'">'+esc(h.emblem)+'</i><div><small>['+esc(h.tag)+'] · '+esc(h.name)+'</small><b>УРОВЕНЬ '+h.level+'</b><span>'+h.members.length+' участников · ELO '+h.rating+'</span></div><strong>'+money(h.treasury)+'</strong></div><div class="eg-progress-copy"><span>Прогресс до следующего уровня</span><b>'+money(h.xp)+' XP</b></div>'+bar(h.level>=10?100:(h.xp-(Store.PERKS?0:0))/(h.level<10?Math.max(1,[0,0,20000,65000,140000,260000,450000,720000,1100000,1600000,2300000][h.level+1]||2300000):1)*100,"gold")+'<div class="eg-muted">Казна холдинга: '+money(h.treasury)+' · Уровневые преимущества для всех участников</div><div class="eg-buff-list">'+buffRows.map(x=>'<div><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join("")+'</div><div class="eg-donate-row"><input id="egDonateAmount" type="number" min="100" max="10000000" step="100" value="5000" aria-label="Сумма инвестиций"><button data-eg-action="donate">ИНВЕСТИРОВАТЬ</button></div><small class="eg-muted">Вклад пополняет казну и опыт холдинга. Ваш баланс: '+money(balance())+'</small>')+
    card("АКЦИОНЕРЫ · СТАТУС И ВКЛАД",'<div class="eg-members">'+members+'</div><div class="eg-week-note">Ваша недельная инвестиция: '+money(state().holdings.weeklyContribution)+'</div>')+
    card("КОРПОРАТИВНАЯ ЛЕНТА",'<div class="eg-feed">'+(events||'<div class="eg-muted">Событий пока нет.</div>')+'</div>')+
    card("ЗАКРЫТЫЙ ЧАТ ХОЛДИНГА",'<div class="eg-chat">'+chat+'</div><form id="egChatForm" class="eg-chat-send"><input name="message" maxlength="180" placeholder="Сообщение акционерам…" required><button type="submit">ОТПРАВИТЬ</button></form><button class="eg-text-button" data-eg-action="leave">ПОКИНУТЬ ХОЛДИНГ</button>');
  }
  function renderHoldings(){
   const h=clans.getHolding();
   return (h?renderOwnHolding():renderOwnHolding())+renderDirectory();
  }
  function renderMap(){
   const end=state(),holding=clans.getHolding(),items=end.districts.items,selected=items.find(d=>d.id===selectedDistrict)||items[0],owner=id=>end.holdings.directory.find(h=>h.id===id)||null;
   const positions=[[105,65],[220,58],[280,145],[216,226],[100,218],[44,139]],size=56;
   const mapSvg='<svg class="eg-city-svg" viewBox="0 0 330 285" role="img" aria-label="Карта шести районов мегаполиса"><path d="M0 142 L330 142 M157 0 L157 285 M48 24 L282 260 M282 24 L48 260" class="eg-road"/>'+items.map((d,i)=>{const [cx,cy]=positions[i],pts=Array.from({length:6},(_,n)=>{const a=Math.PI/3*n-Math.PI/6;return (cx+Math.cos(a)*size)+","+(cy+Math.sin(a)*size);}).join(" "),h=owner(d.ownerId),color=h?.color||"#6b7b8d",active=d.id===selected.id;return '<g data-eg-district="'+d.id+'" class="eg-map-region '+(active?"selected":"")+'" tabindex="0" role="button" aria-label="'+esc(d.name)+'"><polygon points="'+pts+'" fill="'+color+'" fill-opacity="'+(h?".24":".1")+'" stroke="'+color+'" stroke-width="'+(active?3:1.6)+'"/><text x="'+cx+'" y="'+(cy-3)+'" text-anchor="middle" class="eg-map-icon">'+d.icon+'</text><text x="'+cx+'" y="'+(cy+17)+'" text-anchor="middle" class="eg-map-label">'+esc(d.short)+'</text><circle cx="'+(cx+39)+'" cy="'+(cy-42)+'" r="8" fill="'+color+'" stroke="#0c1726" stroke-width="2"/></g>';}).join("")+'</svg>';
   const h=owner(selected.ownerId),progress=holding?map.progressFor(selected,holding.id):0;
   const actions=!holding?'<div class="eg-warning">Для участия в территориальной войне сначала создайте холдинг или вступите в существующий.</div>':selected.ownerId===holding.id?'<button class="eg-primary" data-eg-action="fortify">УКРЕПИТЬ ОБОРОНУ · $6 000</button>':'<button class="eg-primary" data-eg-action="attack" '+(balance()<0?"disabled":"")+'>⚔ ШТУРМОВАТЬ РАЙОН</button>';
   const districtCard=card(esc(selected.name),'<div class="eg-district-owner"><span class="eg-flag" style="--hold-color:'+(h?.color||"#728398")+'">'+esc(h?.emblem||"⚑")+'</span><div><small>ТЕКУЩИЙ КОНТРОЛЬ</small><b>'+(h?"["+esc(h.tag)+"] "+esc(h.name):"НЕЙТРАЛЬНЫЙ · ГОРОДСКОЙ ГАРНИЗОН")+'</b></div><strong>'+selected.defensePoints+'/100</strong></div><div class="eg-progress-copy"><span>Влияние вашего холдинга</span><b>'+Math.round(progress)+'%</b></div>'+bar(progress,"teal")+'<div class="eg-progress-copy"><span>Защита района</span><b>'+selected.defensePoints+' / 100</b></div>'+bar(selected.defensePoints,"gold")+'<div class="eg-district-bonus"><small>БОНУС ВЛАДЕЛЬЦА</small><b>'+esc(selected.bonusLabel)+'</b><p>'+esc(selected.description)+'</p></div><div class="eg-map-meta"><span>До наградного цикла</span><b>'+dateLeft(end.districts.nextRewardAt-Date.now())+'</b></div>'+actions,'eg-district-card');
   const ranks=items.map(d=>{const h=owner(d.ownerId);return '<div class="eg-list-row"><span>'+d.icon+' '+esc(d.short)+'</span><b style="color:'+(h?.color||"#8293a8")+'">'+(h?"["+esc(h.tag)+"]":"Нейтрально")+'</b></div>';}).join("");
   return card("БИТВА ЗА МЕГАПОЛИС · ТЕРРИТОРИАЛЬНЫЙ КОНТРОЛЬ",'<div class="eg-map-head"><span>МЕГАПОЛИС · СЕЗОН 01</span><b>6 РАЙОНОВ</b></div>'+mapSvg+'<div class="eg-map-legend"><span><i class="neutral"></i>Нейтрально</span><span><i class="mine"></i>Ваш холдинг</span><span><i class="rival"></i>Соперники</span></div><div class="eg-map-council">'+ranks+'</div><div class="eg-map-identity">'+(holding?'<span>ВАШ ФЛАГ</span><b style="color:'+esc(holding.color)+'">'+esc(holding.emblem)+' ['+esc(holding.tag)+'] '+esc(holding.name)+'</b>':'<span>ВЫ НЕ СОСТОИТЕ В ХОЛДИНГЕ</span>')+'</div>')+districtCard+
    card("ПРАВИЛА ТЕРРИТОРИАЛЬНОЙ ВОЙНЫ",'<div class="eg-rule"><b>01 · Штурм</b><span>Победа в 3D-бою добавляет 34–42 очка влияния. Наберите 100%, чтобы перехватить район.</span></div><div class="eg-rule"><b>02 · Оборона</b><span>Владелец укрепляет сектор, повышая очки защиты за счёт личного капитала.</span></div><div class="eg-rule"><b>03 · ИИ-соперники</b><span>Ботовые холдинги проводят атаки и разведку, а награды перераспределяются по суточному циклу.</span></div>');
  }
  function render(){
   const body=tab==="ipo"?renderIpo():tab==="holdings"?renderHoldings():renderMap();
   root.innerHTML='<div class="eg-shell"><div class="eg-heading"><div><small>ENDGAME PROTOCOL · CORPORATE EMPIRE</small><h2>Эндгейм корпорации</h2><p>Перерождение · холдинги · контроль мегаполиса</p></div><span class="eg-season">СЕЗОН 01</span></div>'+tabBar()+body+'</div>';
   if(!bound){bind();bound=true;}
  }
  function bind(){
   root.addEventListener("click",event=>{
    const t=event.target.closest("[data-eg-tab]");if(t){tab=t.dataset.egTab;render();return;}
    const region=event.target.closest("[data-eg-district]");if(region){selectedDistrict=region.dataset.egDistrict;map.select(selectedDistrict);render();return;}
    const skin=event.target.closest("[data-eg-skin]");if(skin){ipo.selectSkin(skin.dataset.egSkin);render();return;}
    const perk=event.target.closest("[data-eg-perk]");if(perk){const r=ipo.buyPerk(perk.dataset.egPerk);if(!r.ok)services.toast?.(r.reason==="stars"?"Недостаточно свободных ★":"Достигнут максимальный уровень");render();return;}
    const join=event.target.closest("[data-eg-join]");if(join){const r=clans.join(join.dataset.egJoin);if(!r.ok)services.toast?.(r.reason==="elo"?"Требуется ELO "+r.required:r.reason==="already"?"Вы уже состоите в холдинге":"Не удалось вступить");render();return;}
    const promote=event.target.closest("[data-eg-promote]");if(promote){clans.promote(promote.dataset.egPromote,"vice");services.save?.();render();return;}
    const action=event.target.closest("[data-eg-action]");if(!action)return;
    const cmd=action.dataset.egAction;
    if(cmd==="ipo"){const start=root.querySelector("#egIpoStart")?.value||"garage";if(!window.confirm("Провести IPO? Текущие этажи, мебель, инвестиции и баланс цикла будут сброшены. Вечная прогрессия сохранится."))return;const r=ipo.perform(start);if(r.ok){tab="ipo";render();}}
    else if(cmd==="open-floors"){services.go?.("floor");}
    else if(cmd==="donate"){const amount=root.querySelector("#egDonateAmount")?.value||0;const r=clans.donate(amount);if(!r.ok)services.toast?.(r.reason==="funds"?"Недостаточно средств":"Минимальный взнос $100");render();}
    else if(cmd==="leave"){if(window.confirm("Покинуть текущий холдинг?")){clans.leave();services.save?.();render();}}
    else if(cmd==="attack"){const gate=map.canAttack(selectedDistrict);if(!gate.ok){services.toast?.(gate.reason==="holding"?"Сначала вступите в холдинг":"Этот район нельзя штурмовать");return;}services.startDistrictBattle?.(selectedDistrict);}
    else if(cmd==="fortify"){const r=map.fortify(selectedDistrict,6000);if(!r.ok)services.toast?.(r.reason==="funds"?"Недостаточно средств для укрепления":"Укрепление недоступно");render();}
   });
   root.addEventListener("submit",event=>{
    if(event.target.id==="egCreateClan"){
     event.preventDefault();const f=new FormData(event.target),data=Object.fromEntries(f.entries());data.elo=services.getElo?.()||1000;
     const r=clans.createHolding(data);if(!r.ok)services.toast?.(r.reason==="funds"?"Для основания требуется $25 000":r.reason==="tag"?"Этот тег уже занят":"Проверьте название и тег");render();
    }else if(event.target.id==="egChatForm"){
     event.preventDefault();const message=new FormData(event.target).get("message");clans.sendChat(message);render();
    }
   });
   root.addEventListener("change",event=>{
    if(event.target.id==="egClanFilter"){filterRating=Number(event.target.value)||0;renderDirectoryOnly();}
    if(event.target.id==="egIpoStart")return;
   });
   root.addEventListener("keydown",event=>{
    if(event.target.id==="egClanSearch"&&event.key==="Enter"){event.preventDefault();query=event.target.value;renderDirectoryOnly();}
    if(event.target.matches("[data-eg-district]")&&(event.key==="Enter"||event.key===" ")){event.preventDefault();selectedDistrict=event.target.dataset.egDistrict;map.select(selectedDistrict);render();}
   });
  }
  function renderDirectoryOnly(){const marker=root.querySelector(".eg-tabbar");if(!marker)return;const next=renderHoldings();const old=root.querySelector(".eg-holding-list")?.closest(".eg-card");if(old)old.outerHTML=renderDirectory();else render();}
  function destroy(){root.innerHTML="";bound=false;}
  render();
  return Object.freeze({render,setTab(value){if(["ipo","holdings","map"].includes(value)){tab=value;render();}},getTab:()=>tab,destroy});
 }
 return Object.freeze({create});
});