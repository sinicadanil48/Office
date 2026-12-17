(function(root,factory){
 const api=factory(root);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.OfficeEndgameUI=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
 "use strict";
 const SHAPES=[
  {id:"city-center",x:92,y:67},{id:"technopark",x:225,y:42},{id:"industrial-port",x:355,y:70},{id:"financial-quarter",x:158,y:142},
  {id:"government-sector",x:292,y:145},{id:"starter-suburb",x:82,y:220},{id:"harbor-docks",x:220,y:226},{id:"innovation-campus",x:370,y:214}
 ];
 const ROLES={president:"Президент",vice:"Вице-президент",shareholder:"Акционер"};
 const LEAGUES={bronze:"Бронза",silver:"Серебро",gold:"Золото",diamond:"Алмаз"};
 const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
 const money=value=>"$"+Math.floor(Number(value)||0).toLocaleString("ru-RU");
 const stars=value=>Math.max(0,Math.floor(Number(value)||0)).toLocaleString("ru-RU")+" ★";
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const shortTime=ms=>{
  const seconds=Math.max(0,Math.ceil(Number(ms||0)/1000));
  const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),rest=seconds%60;
  if(hours)return hours+" ч "+minutes+" мин";
  if(minutes)return minutes+" мин "+rest+" сек";
  return rest+" сек";
 };
 const dateTime=at=>at?new Date(at).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}):"сейчас";
 const leagueFor=rating=>Number(rating)>=1500?"diamond":Number(rating)>=1300?"gold":Number(rating)>=1100?"silver":"bronze";
 function create(options){
  const settings=options||{},rootNode=settings.root,ipo=settings.ipo,clans=settings.clans,map=settings.map,services=settings.services||{};
  const mode=settings.mode==="ipo"||settings.mode==="clan"?settings.mode:"all";
  let activeTab=mode==="clan"?"clan":"ipo",clanSubTab="overview",searchQuery="",searchLeague="all",destroyed=false;
  const getEnd=()=>services.getEnd?.()||{};
  const getHolding=()=>clans?.getHolding?.()||null;
  const getData=()=>getEnd().holdings||{events:[],chat:[],directory:[]};
  const getBalance=()=>Math.max(0,Number(services.getBalance?.())||0);
  const notify=message=>{try{services.toast?.(message);}catch(error){}};
  function ensureGoalStyles(){
   if(!root.document?.head||root.document.getElementById("officeEndgameGoalStyles"))return;
   const style=root.document.createElement("style");style.id="officeEndgameGoalStyles";
   style.textContent=".eg-goal-card{position:relative;overflow:hidden;margin:0 0 12px;padding:14px 15px;border:1px solid rgba(94,194,181,.24);border-radius:16px;background:linear-gradient(115deg,rgba(17,48,57,.97),rgba(14,32,49,.98) 66%,rgba(22,39,57,.98));box-shadow:inset 0 1px rgba(255,255,255,.035)}.eg-goal-top{display:flex;align-items:center;justify-content:space-between;gap:12px;color:#8eabb7;font-size:9px;font-weight:900;letter-spacing:.15em}.eg-goal-percent{color:#8ce0cd;font-size:11px;letter-spacing:0}.eg-goal-title{display:block;margin:7px 0 4px;color:#edf7f6;font-size:14px;font-weight:900;line-height:1.25}.eg-goal-copy{display:block;color:#a6bbc5;font-size:10px;line-height:1.45}.eg-goal-track{height:6px;margin-top:11px;overflow:hidden;border-radius:8px;background:rgba(143,177,190,.15)}.eg-goal-track i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#348e91,#71d4b7);transition:width .25s ease}.eg-goal-meta{display:flex;justify-content:space-between;gap:10px;margin-top:8px;color:#7998a8;font-size:9px}.eg-goal-meta b{color:#d2e3e8;font-weight:800}.eg-goal-card.complete{border-color:rgba(93,201,159,.38)}.eg-goal-card.complete .eg-goal-percent{color:#82e8b7}.eg-goal-card.complete .eg-goal-track i{background:linear-gradient(90deg,#339b7d,#82e8b7)}";
   root.document.head.appendChild(style);
  }
  function goalPanel({kicker,title,description,percent=0,meta="",complete=false}={}){
   ensureGoalStyles();
   const progress=clamp(Math.round(Number(percent)||0),0,100);
   return '<section class="eg-goal-card'+(complete?' complete':'')+'" aria-label="'+escapeHtml(kicker||"Цель")+'">'+
    '<div class="eg-goal-top"><span>'+escapeHtml(kicker||"ЦЕЛЬ")+'</span><b class="eg-goal-percent">'+(complete?"ВЫПОЛНЕНО":progress+"%")+'</b></div>'+
    '<b class="eg-goal-title">'+escapeHtml(title||"Следующая цель")+'</b>'+
    '<span class="eg-goal-copy">'+escapeHtml(description||"Продолжайте развитие компании.")+'</span>'+
    '<div class="eg-goal-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+progress+'"><i style="width:'+progress+'%"></i></div>'+
    '<div class="eg-goal-meta"><span>ПРОГРЕСС</span><b>'+escapeHtml(meta||progress+"%")+'</b></div></section>';
  }
  function renderIpo(){
   const status=ipo.getStatus(),offer=status.preview,eligible=status.ready;
   const eligibility=status.reasons.length?status.reasons.map(reason=>'<div class="eg-warning">'+escapeHtml(reason)+'</div>').join(""):'<div class="eg-status"><i class="ready"></i><b>Корпорация готова к IPO</b><small>Пентхаус построен, минимальный капитал достигнут.</small></div>';
   const perks=ipo.getPerks().map(perk=>{
    const buttonText=perk.maxed?"МАКСИМУМ":"Купить · "+perk.cost+" ★";
    return '<div class="eg-perk"><div><b>'+escapeHtml(perk.name)+'</b><small>'+escapeHtml(perk.description)+'</small><span>Уровень '+perk.level+' / '+perk.max+'</span></div><button type="button" data-eg-perk="'+perk.id+'" '+(perk.maxed||status.availableStars<perk.cost?'disabled':'')+'>'+buttonText+'</button></div>';
   }).join("");
   const lastDeal=getEnd().ipo?.lastDeal;
   const built=Number(services.getProgress?.()?.built)||0,maxFloors=Number(services.getProgress?.()?.max)||5;
   const capitalTarget=Number(ipo.MIN_CAPITAL)||250000,balance=getBalance();
   const goalPercent=Math.round((Math.min(1,built/Math.max(1,maxFloors))+Math.min(1,balance/capitalTarget))*50);
   const goal=goalPanel({kicker:"ЦЕЛЬ ПЕРЕРОЖДЕНИЯ",title:"Подготовить корпорацию к IPO",description:status.ready?"Условия выполнены. Можно провести IPO и начать новый корпоративный цикл.":"Постройте физический этаж 05 · Пентхаус и накопите установленный капитал.",percent:goalPercent,meta:"Этажи "+built+"/"+maxFloors+" · капитал "+money(balance)+"/"+money(capitalTarget),complete:status.ready});
   const ipoPurpose='<div class="eg-card"><div class="eg-card-title">ЗАЧЕМ НУЖНО ПЕРЕРОЖДЕНИЕ</div><div class="eg-muted">IPO — обмен развитой компании на постоянный престиж. Оценка учитывает капитал, мебель и её уровень, победы лиги и ELO; за неё начисляются ★ Престижа и новые акции. За ★ покупаются вечные бонусы к доходу, строительству, мебели, атаке, защите и числу контрактов. После IPO текущий баланс, мебель и этажи сбрасываются, но ★, акции, перки, открытые архитектуры, клан и контроль районов сохраняются. Каждый следующий цикл повышает стартовый капитал.</div></div>';
   return goal+ipoPurpose+'<div class="eg-card"><div class="eg-card-title">ФОНДОВЫЙ РЫНОК · ПЕРЕРОЖДЕНИЕ</div><div class="eg-ipo-hero"><div><small>ПОЖИЗНЕННЫЕ ЗВЁЗДЫ ПРЕСТИЖА</small><strong>'+stars(status.lifetimeStars)+'</strong><span>Цикл корпорации №'+(status.cycles+1)+' · Этажи '+built+' / '+maxFloors+'</span></div><div class="eg-orbit"><b>'+status.cycles+'</b> IPO</div></div>'+
    '<div class="eg-kpis"><div><small>СВОБОДНЫЕ ★ ДЛЯ ПЕРКОВ</small><b>'+status.availableStars.toLocaleString("ru-RU")+'</b></div><div><small>НАКОПЛЕНО АКЦИЙ</small><b>'+status.shares.toLocaleString("ru-RU")+'</b></div><div><small>ГЛОБАЛЬНЫЙ МНОЖИТЕЛЬ</small><b>×'+(1+status.lifetimeStars*.15).toFixed(2)+'</b></div><div><small>СТАРТОВЫЙ КАПИТАЛ</small><b>'+money(getEnd().ipo?.startupCapital||2500)+'</b></div></div>'+
    '<div class="eg-card-title">ПРЕДПРОСМОТР СДЕЛКИ</div><div class="eg-deal"><div><small>ВЫ ПОЛУЧИТЕ</small><strong>+'+offer.stars+' ★</strong><span>Новые акции после листинга</span></div><div><small>ВЫПУСК АКЦИЙ</small><b>+'+offer.shares.toLocaleString("ru-RU")+'</b><span>Стартовый капитал '+money(offer.startCapital)+'</span></div></div>'+
    '<div class="eg-breakdown"><span>Капитал всего <b>'+money(offer.balance)+'</b></span><span>Свободные средства <b>'+money(offer.freeCash)+'</b></span><span>Резерв ликвидности <b>'+money(offer.liquidityReserve)+'</b></span><span>Мебель <b>'+money(offer.furnitureValue)+'</b></span><span>Победы лиги <b>'+offer.rankedWins+'</b></span><span>ELO <b>'+offer.elo+'</b></span><span>Средний уровень мебели <b>'+offer.averageLevel.toFixed(1)+'</b></span></div>'+
    eligibility+'<div class="eg-form-row"><label for="egIpoStart">Новый стартовый объект</label><select id="egIpoStart"><option value="garage">Гараж · чистый лист</option><option value="floor1">Этаж 01 · офис</option></select></div>'+
    (eligible?'<button type="button" class="eg-primary" data-eg-ipo>ПРОВЕСТИ IPO · ПЕРЕРОДИТЬ КОРПОРАЦИЮ</button>':'<div class="eg-membership-empty">Кнопка IPO откроется после постройки физического этажа 05 · Пентхаус и накопления капитала не менее '+money(ipo.MIN_CAPITAL||250000)+'.</div>')+
    '<div class="eg-warning">IPO обнуляет баланс, этажи и текущую компанию. Пожизненные ★, акции, перки клана и архитектурные стили сохраняются. Перед подтверждением проверьте стартовый вариант.</div>'+
    (lastDeal?'<div class="eg-list-row"><span>Последнее IPO · '+dateTime(lastDeal.at)+'</span><b>Цикл '+lastDeal.cycle+' · +'+lastDeal.stars+' ★</b></div>':"")+
   '</div><div class="eg-card"><div class="eg-card-title">ДРЕВО АКЦИОНЕРОВ · ВЕЧНЫЕ ПЕРКИ</div><div class="eg-perk-balance"><b>Свободно '+status.availableStars+' ★</b><span>Потрачено '+status.spentStars+' ★ · заработано '+status.lifetimeStars+' ★</span></div><div class="eg-perk-list">'+perks+'</div></div>'+
   '<div class="eg-card eg-architecture-note"><div class="eg-card-title">АРХИТЕКТУРА КОРПОРАЦИИ</div><div class="eg-muted">Внешний вид небоскрёба и архитектурные стили настраиваются отдельно во вкладке «Башня» → «Архитектура». Выбранный стиль применяется к 3D-башне и PvP-арене.</div></div>';
  }
  function renderHolding(){
   const holding=getHolding(),data=getData(),directory=data.directory||[];
   const holdingPurpose='<div class="eg-card"><div class="eg-card-title">КАК РАБОТАЕТ КЛАН</div><div class="eg-muted">КАЗНА — общий бюджет союза: её пополняют взносы участников и ежедневный доход районов. Только из казны оплачивается укрепление захваченных районов: $5 000 дают +18 защиты. ОПЫТ — развитие организации: за каждые $2 взноса начисляется 1 XP, победа в районном бою даёт 75 XP, участие в обороне — 20 XP, захват территории — ещё 400 XP. Уровни 2–10 открывают постоянные бонусы всему клану. Личный баланс директора на укрепление не тратится.</div></div>';
   let holdingGoal;
   if(!holding){
    holdingGoal=goalPanel({kicker:"ЦЕЛЬ КЛАНА",title:"Создать или выбрать клан",description:"Создайте собственный клан или вступите в действующий, чтобы открыть общую казну и территориальные бонусы.",percent:0,meta:"0 / 1 клан",complete:false});
   }else{
    const level=Math.max(1,Math.min(10,Number(holding.level)||1)),atMaxLevel=level>=10;
    const treasuryTarget=5000,xpStart=Number(clans.LEVEL_XP?.[level-1])||0,xpTarget=Number(clans.LEVEL_XP?.[level])||0;
    const goalPercent=atMaxLevel?Math.min(100,Math.round((Number(holding.treasury)||0)/treasuryTarget*100)):Math.min(100,Math.round((Number(holding.xp||0)-xpStart)/Math.max(1,xpTarget-xpStart)*100));
    holdingGoal=goalPanel({kicker:"ЦЕЛЬ КЛАНА",title:atMaxLevel?"Подготовить казну к укреплению района":"Достичь "+(level+1)+" уровня клана",description:atMaxLevel?"Максимальный уровень достигнут. Поддерживайте запас казны: укрепление одного района стоит $5 000.":"Опыт дают взносы, победы и захват районов. Следующий уровень откроет новый постоянный бонус всему клану.",percent:goalPercent,meta:atMaxLevel?money(holding.treasury)+"/"+money(treasuryTarget):Number(holding.xp||0).toLocaleString("ru-RU")+"/"+xpTarget.toLocaleString("ru-RU")+" XP",complete:atMaxLevel&&Number(holding.treasury)>=treasuryTarget});
   }
   if(!holding){
    const listings=clans.getListings(searchQuery,searchLeague).map(h=>{
     const rating=Number(h.rating)||1000,league=leagueFor(rating),count=(h.members||[]).length;
     return '<div class="eg-holding-row" style="--hold-color:'+escapeHtml(h.color)+'"><i>'+escapeHtml(h.emblem)+'</i><div><b>'+escapeHtml(h.name)+' <span>['+escapeHtml(h.tag)+']</span></b><small>'+escapeHtml(LEAGUES[league])+' · ELO '+rating+' · Ур. '+h.level+' · '+count+'/'+30+' участников · вход: ELO '+Number(h.minElo||0)+' + престиж '+Number(h.minPrestige||0)+'</small></div><button type="button" data-eg-join="'+escapeHtml(h.id)+'" '+(Number(services.getElo?.()||1000)<Number(h.minElo)||Number(services.getPrestige?.()||0)<Number(h.minPrestige)||count>=30?'disabled':'')+'>ВСТУПИТЬ</button></div>';
    }).join("");
    return holdingGoal+holdingPurpose+'<div class="eg-card"><div class="eg-card-title">КОРПОРАТИВНЫЙ ХОЛДИНГ · ОСНОВАТЬ КОМПАНИЮ</div><div class="eg-muted">Создайте союз акционеров, соберите казну и откройте общие баффы. В мире уже работают ИИ-клани — можно вступить в них для тестирования без ожидания других игроков.</div>'+
     '<form id="egCreateHoldingForm" class="eg-form" style="margin-top:13px"><label>Название клана<input name="name" maxlength="36" minlength="3" placeholder="Например, Aurora Group" required></label><div class="eg-grid2"><label>Тег · 2–5 символов<input name="tag" maxlength="5" minlength="2" placeholder="AURA" required></label><label>Эмблема<select name="emblem"><option>◈</option><option>✦</option><option>⬢</option><option>♜</option><option>⚡</option><option>◆</option></select></label></div><div class="eg-grid2"><label>Цвет флага<input type="color" name="color" value="#c69b58"></label><label>Минимальный ELO<input type="number" name="minElo" min="0" max="5000" value="1000"></label></div><label class="eg-field">Минимальный престиж<input type="number" name="minPrestige" min="0" max="1000000000" value="0"></label><button class="eg-primary" type="submit">ОСНОВАТЬ ХОЛДИНГ · '+money(clans.CREATE_COST||25000)+'</button></form></div>'+
     '<div class="eg-card"><div class="eg-card-title">ДЕЙСТВУЮЩИЕ ХОЛДИНГИ · '+listings.length+'</div><form id="egSearchForm" class="eg-search-row"><input name="query" value="'+escapeHtml(searchQuery)+'" placeholder="Поиск по названию или тегу"><select name="league"><option value="all" '+(searchLeague==="all"?"selected":"")+'>Все лиги</option><option value="bronze" '+(searchLeague==="bronze"?"selected":"")+'>Бронза</option><option value="silver" '+(searchLeague==="silver"?"selected":"")+'>Серебро</option><option value="gold" '+(searchLeague==="gold"?"selected":"")+'>Золото</option><option value="diamond" '+(searchLeague==="diamond"?"selected":"")+'>Алмаз</option></select></form><div class="eg-holding-list">'+(listings||"")+'</div><div class="eg-week-note">Вступление бесплатно. Требование по ELO указано в карточке. В списке присутствуют тестовые ИИ-клани с симулируемой активностью.</div></div>';
   }
   const members=(holding.members||[]).map(member=>{
    const role=ROLES[member.role]||"Акционер",online=!!member.online,canPromote=clans.getMember?.(holding)?.role==="president"&&!member.isAI&&member.role!=="president";
    return '<div class="eg-member"><span class="eg-avatar">'+escapeHtml(String(member.username||"@").replace("@","").slice(0,1).toUpperCase())+'</span><div><b>'+escapeHtml(member.username)+'</b><small>'+role+' · ELO '+(Number(member.elo)||1000)+' · казна '+money(member.weeklyContribution)+'/нед. · бой '+Number(member.weeklyBattleScore||0)+' очк.</small></div><i class="'+(online?"online":"")+'">'+(online?"● ONLINE":"○ OFFLINE")+'</i>'+(String(member.id)!==String(clans.getMember?.(holding)?.id)?'<button type="button" data-visit-player="'+escapeHtml(member.id)+'" style="border:1px solid #527481;border-radius:9px;padding:7px 9px;background:#183345;color:#eaf7fa;font-size:10px;font-weight:800">ОФИС</button>':'')+(canPromote?'<button type="button" data-eg-promote="'+escapeHtml(member.id)+'">В ОФИЦЕРЫ</button>':'')+'</div>';
   }).join("");
   const buffs=clans.getBuffs(holding).map(buff=>'<div><b>'+escapeHtml(buff.name)+'</b><span>'+(buff.unlocked?escapeHtml(buff.description):"Закрыто · "+escapeHtml(buff.value))+'</span></div>').join("");
   const messages=(data.chat||[]).filter(m=>!m.holdingId||m.holdingId===holding.id).slice(-12).map(m=>'<div class="eg-chat-row"><b>'+escapeHtml(m.username)+'</b><span>'+escapeHtml(m.text)+'</span><small>'+dateTime(m.at)+'</small>'+(m.userId&&String(m.userId)!==String(clans.getMember?.(holding)?.id)?'<button type="button" data-visit-player="'+escapeHtml(m.userId)+'" style="border:1px solid #527481;border-radius:9px;padding:6px 8px;background:#183345;color:#eaf7fa;font-size:9px;font-weight:800">ОФИС</button>':'')+'</div>').join("");
   const events=(data.events||[]).filter(e=>!e.holdingId||e.holdingId===holding.id).slice(-8).reverse().map(e=>'<div class="eg-feed-row"><small>'+dateTime(e.at)+'</small><span>'+escapeHtml(e.text)+'</span></div>').join("");
   const self=clans.getMember?.(holding);
   const requirementsPanel=self?.role==="president"
    ?'<div class="eg-card"><div class="eg-card-title">ТРЕБОВАНИЯ ДЛЯ ВСТУПЛЕНИЯ</div><div class="eg-muted">Меняйте минимальный рейтинг и престиж для новых участников. Действующие участники сохраняют доступ к клану.</div><form id="egRequirementsForm" class="eg-form" style="margin-top:12px"><div class="eg-grid2"><label>Минимальный ELO<input type="number" name="minElo" min="0" max="5000" value="'+Number(holding.minElo||0)+'" required></label><label>Минимальный престиж<input type="number" name="minPrestige" min="0" max="1000000000" value="'+Number(holding.minPrestige||0)+'" required></label></div><button class="eg-primary" type="submit">СОХРАНИТЬ ТРЕБОВАНИЯ</button></form></div>'
    :'<div class="eg-card"><div class="eg-card-title">УСЛОВИЯ ВСТУПЛЕНИЯ</div><div class="eg-muted">ELO от <b>'+Number(holding.minElo||0)+'</b> · престиж от <b>'+Number(holding.minPrestige||0)+'</b>. Новые требования устанавливает президент клана.</div></div>';
   return holdingGoal+holdingPurpose+'<div class="eg-card"><div class="eg-card-title">КОРПОРАТИВНЫЙ ХОЛДИНГ · ЛИЧНЫЙ КАБИНЕТ</div><div class="eg-holding-hero" style="--hold-color:'+escapeHtml(holding.color)+'"><i>'+escapeHtml(holding.emblem)+'</i><div><small>['+escapeHtml(holding.tag)+'] · '+escapeHtml(holding.name)+'</small><b>Уровень '+holding.level+' · '+escapeHtml(ROLES[self?.role]||"Акционер")+'</b><span>ELO клана '+holding.rating+' · '+(holding.members||[]).length+' участников</span></div><strong>'+money(holding.treasury)+'</strong></div>'+
    '<div class="eg-kpis"><div><small>КАЗНА ХОЛДИНГА</small><b>'+money(holding.treasury)+'</b></div><div><small>ОПЫТ ХОЛДИНГА</small><b>'+Number(holding.xp||0).toLocaleString("ru-RU")+' XP</b></div></div>'+
    '<div class="eg-card-title">ОБЩИЕ ПАССИВНЫЕ УЛУЧШЕНИЯ</div><div class="eg-buff-list">'+buffs+'</div>'+
    '<form id="egDonateForm" class="eg-donate-row"><input type="number" name="amount" min="100" step="100" placeholder="Сумма инвестиции · от $100" required><button type="submit">ВЛОЖИТЬ В КАЗНУ</button></form>'+
    '<div class="eg-week-note">Ваш вклад в казну: '+money(self?.weeklyContribution)+' · боевой вклад за неделю: '+Number(self?.weeklyBattleScore||0)+' очков. Активность в районных боях повышает влияние клана; взносы в казну дают XP.</div></div>'+
    requirementsPanel+'<div class="eg-card"><div class="eg-card-title">АКЦИОНЕРЫ · '+(holding.members||[]).length+'/'+30+'</div><div class="eg-members">'+members+'</div><button type="button" class="eg-text-button" data-eg-leave>ПОКИНУТЬ ХОЛДИНГ</button></div>'+
    '<div class="eg-card"><div class="eg-card-title">КОРПОРАТИВНЫЙ ЧАТ</div><div class="eg-chat">'+(messages||'<div class="eg-muted">Сообщений пока нет. Оставьте первое сообщение.</div>')+'</div><form id="egChatForm" class="eg-chat-send"><input name="message" maxlength="180" placeholder="Сообщение участникам…" required><button type="submit">ОТПРАВИТЬ</button></form></div>'+
    '<div class="eg-card"><div class="eg-card-title">ЛЕНТА СОБЫТИЙ</div><div class="eg-feed">'+(events||'<div class="eg-muted">Событий пока нет.</div>')+'</div></div>';
  }
  function renderMap(){
   const districts=map.getDistricts(),holding=getHolding(),data=getData(),directory=data.directory||[];
   const selected=map.getSelected()||districts[0],districtOwner=selected?directory.find(h=>h.id===selected.ownerId):null;
   const myProgress=selected&&holding?map.getProgress(selected.id,holding.id):{points:0,target:100,percent:0};
   const attackGate=selected?map.canAttack(selected.id):{ok:false,reason:"not_found"};
   const now=Date.now(),aiNextAt=Number(data.map?.nextAiAt)||now+6*60*1000;
   const svgShapes=SHAPES.map(shape=>{
    const d=districts.find(item=>item.id===shape.id);if(!d)return "";
    const owner=directory.find(h=>h.id===d.ownerId),color=owner?.color||"#586c83",chosen=selected?.id===d.id;
    return '<g class="eg-map-region '+(chosen?"selected":"")+'" data-eg-district="'+d.id+'" tabindex="0" role="button" aria-label="'+escapeHtml(d.name)+'" aria-pressed="'+(chosen?"true":"false")+'"><polygon points="'+shape.x+','+(shape.y-38)+' '+(shape.x+72)+','+shape.y+' '+shape.x+','+(shape.y+38)+' '+(shape.x-72)+','+shape.y+'" fill="'+escapeHtml(color)+'" fill-opacity="'+(owner?.id===holding?.id?".34":owner?".23":".11")+'" stroke="'+escapeHtml(color)+'" stroke-width="'+(chosen?3:1.6)+'"/><text x="'+shape.x+'" y="'+(shape.y-4)+'" text-anchor="middle" class="eg-map-icon">'+escapeHtml(d.icon)+'</text><text x="'+shape.x+'" y="'+(shape.y+12)+'" text-anchor="middle" class="eg-map-label">'+escapeHtml(d.short)+'</text></g>';
   }).join("");
   const roads='<path class="eg-road" d="M92 67 L225 42 L355 70 L292 145 L220 226 L82 220 L158 142 L92 67 M225 42 L158 142 M355 70 L292 145 M158 142 L82 220 M292 145 L370 214 M158 142 L220 226"/>';
   const regionRows=districts.map(d=>{
    const owner=directory.find(h=>h.id===d.ownerId),mine=!!(holding&&d.ownerId===holding.id);
    return '<div class="eg-list-row"><span>'+escapeHtml(d.icon)+' '+escapeHtml(d.short)+'</span><b style="color:'+escapeHtml(owner?.color||"#718096")+'">'+(mine?"ВАШ ФЛАГ":owner?"["+escapeHtml(owner.tag)+"]":"НЕЙТРАЛЬНО")+'</b></div>';
   }).join("");
   const ownerColor=districtOwner?.color||"#75869b",ownerName=districtOwner?districtOwner.name:"Нейтральный гарнизон";
   const ownDistrict=!!(holding&&selected?.ownerId===holding.id);
   const fortificationActive=Number(selected?.fortifiedUntil)>now,fortificationRemaining=fortificationActive?shortTime(Number(selected.fortifiedUntil)-now):"Не активно";
   const dailyTreasury=Number(selected?.bonus?.treasuryDaily??selected?.bonus?.dividends)||0;
   const districtGoal=!holding
    ?goalPanel({kicker:"ЦЕЛЬ РАЙОНА",title:"Вступить в корпоративный клан",description:"Для участия в борьбе за мегаполис сначала создайте клан или присоединитесь к действующему.",percent:0,meta:"Клан не выбран",complete:false})
    :ownDistrict
     ?goalPanel({kicker:"ЦЕЛЬ РАЙОНА",title:"Укрепить район «"+selected.short+"»",description:"Вкладывайте средства клана в укрепление: +18 защиты на 6 часов. Повторный взнос продлевает срок и может усилить защиту.",percent:selected.defensePoints,meta:"Оборона "+selected.defensePoints+"/100",complete:Number(selected.defensePoints)>=100})
     :goalPanel({kicker:"ЦЕЛЬ РАЙОНА",title:"Захватить район «"+selected.short+"»",description:"Побеждайте в 3D-штурмах выбранного сектора. Победы увеличивают влияние вашего клана.",percent:myProgress.percent,meta:"Влияние "+myProgress.points+"/"+myProgress.target,complete:myProgress.percent>=100});
   const button=ownDistrict?'<button type="button" class="eg-primary" data-eg-fortify="'+selected.id+'" '+(Number(selected.baseDefensePoints??selected.defensePoints)+Number(selected.fortificationBonus||0)>=100?"disabled":"") +'>'+(fortificationActive?"УСИЛИТЬ УКРЕПЛЕНИЕ":"УКРЕПИТЬ ОБОРОНУ")+' · '+money(map.FORTIFY_COST||5000)+'</button>':
    '<button type="button" class="eg-primary" data-eg-attack="'+selected.id+'" '+(!attackGate.ok?'disabled':'')+'>ШТУРМОВАТЬ РАЙОН · 3D-БОЙ</button>';
   const reason=!holding?"Вступите в клан, чтобы участвовать в битве за мегаполис.":attackGate.reason==="office_required"?"Битвы за районы откроются после покупки первого этажа офиса.":attackGate.reason==="cooldown"?"Следующий штурм доступен через "+shortTime(attackGate.remainingMs):"Победа в 3D-бою добавляет очки влияния. При достижении 100% флаг клана сменит владельца.";
   const mapPurpose='<div class="eg-card"><div class="eg-card-title">ЗАЧЕМ ЗАВОЁВЫВАТЬ РАЙОНЫ И КОГДА ОНИ ОБНОВЛЯЮТСЯ</div><div class="eg-muted">Захват не сбрасывает район: он меняет владельца. Клан получает указанный пассивный бонус и ежедневный доход в общую казну. ИИ-клани делают очередной ход каждые 6 минут: накапливают влияние и могут отобрать сектор. Победы дают влияние и XP; при 100% влияния район переходит к победителю. Поддерживайте казну и укрепляйте свои сектора.</div><div class="eg-list-row"><span>Следующий ход городских кланов</span><b>'+shortTime(aiNextAt-now)+'</b></div><div class="eg-list-row"><span>Частота районных выплат</span><b>Каждые 24 часа</b></div></div>';
   return districtGoal+mapPurpose+'<div class="eg-card"><div class="eg-card-title">БИТВА ЗА МЕГАПОЛИС · КАРТА ВЛАДЕНИЯ</div><div class="eg-muted">Восемь районов. Выберите сектор, чтобы увидеть владельца, оборону, пассивный бонус и ежедневное поступление в казну.</div><svg class="eg-city-svg" viewBox="0 0 460 275" role="group" aria-label="Интерактивная карта районов мегаполиса">'+roads+svgShapes+'</svg><div class="eg-map-legend"><span><i class="mine"></i>Ваш клан</span><span><i class="rival"></i>Соперник</span><span><i></i>Нейтральный сектор</span></div><div class="eg-map-council">'+regionRows+'</div></div>'+
    '<div class="eg-card"><div class="eg-card-title">СЕКТОР · '+escapeHtml(selected?.name||"Район")+'</div><div class="eg-district-owner" style="--hold-color:'+escapeHtml(ownerColor)+'"><span class="eg-flag">'+escapeHtml(districtOwner?.emblem||"⚑")+'</span><div><small>ТЕКУЩИЙ КОНТРОЛЬ</small><b>'+escapeHtml(ownerName)+'</b></div><strong>'+(selected?.defensePoints||0)+'/100</strong></div>'+
    '<div class="eg-district-bonus"><small>БОНУС РАЙОНА</small><b>'+escapeHtml(selected?.bonusTitle||"Нет бонуса")+'</b><p>'+escapeHtml(selected?.description||"")+'</p></div>'+
    '<div class="eg-progress-copy"><span>Ваше влияние</span><b>'+Math.round(myProgress.percent)+'% · '+myProgress.points+'/'+myProgress.target+'</b></div><div class="eg-track teal"><i style="width:'+myProgress.percent+'%"></i></div>'+
    '<div class="eg-map-meta"><span>Базовая защита</span><b>'+Math.round(Number(selected?.baseDefensePoints??selected?.defensePoints)||0)+'/100</b></div><div class="eg-map-meta"><span>Временное укрепление</span><b>'+(fortificationActive?"+"+Math.round(Number(selected?.fortificationBonus)||0)+" · "+fortificationRemaining:"Не активно")+'</b></div><div class="eg-map-meta"><span>Общая защита</span><b>'+Math.round(Number(selected?.defensePoints)||0)+'/100</b></div><div class="eg-map-meta"><span>Доход района за 24 часа</span><b>'+money(dailyTreasury)+'</b></div><div class="eg-map-meta"><span>Следующая выплата</span><b>'+shortTime((Number(selected?.nextRewardAt)||now+86400000)-now)+'</b></div>'+
    '<div class="eg-warning">'+escapeHtml(reason)+'</div>'+button+'</div>';
  }
  function render(){
   if(destroyed||!rootNode)return;
   if(mode==="ipo"){
    rootNode.innerHTML='<div class="eg-shell"><div class="eg-heading"><div><small>АКЦИОНЕРНЫЙ КАПИТАЛ · НОВЫЙ ЦИКЛ</small><h2>Перерождение · IPO</h2><p>Обменивайте развитую корпорацию на пожизненный престиж и постоянные преимущества.</p></div></div>'+renderIpo()+'</div>';
    return;
   }
   if(mode==="clan"){
    const clanTabs=[["overview","Обзор"],["districts","Районы"]];
    const clanBar=clanTabs.map(([id,label])=>'<button type="button" data-eg-clan-tab="'+id+'" class="'+(clanSubTab===id?"active":"")+'">'+label+'</button>').join("");
    const clanContent=clanSubTab==="districts"?renderMap():renderHolding();
    const progress=services.getProgress?.()||{},built=Number(progress.built)||0;
    rootNode.innerHTML='<div class="eg-shell"><div class="eg-heading"><div><small>КОРПОРАТИВНЫЕ СОЮЗЫ · МЕГАПОЛИС</small><h2>Клан</h2><p>Создавайте корпоративные союзы, развивайте общую казну и боритесь за контроль над районами.</p></div><span class="eg-season">'+built+'/5 ЭТАЖЕЙ</span></div><div class="eg-tabbar eg-clan-subtabs">'+clanBar+'</div>'+clanContent+'</div>';
    return;
   }
   const tabs=[["ipo","IPO · Перерождение"],["clan","Клан"]];
   const tabBar=tabs.map(([id,label])=>'<button type="button" data-eg-tab="'+id+'" class="'+(activeTab===id?"active":"")+'">'+label+'</button>').join("");
   const clanTabs=[["overview","Обзор"],["districts","Районы"]];
   const clanBar=clanTabs.map(([id,label])=>'<button type="button" data-eg-clan-tab="'+id+'" class="'+(clanSubTab===id?"active":"")+'">'+label+'</button>').join("");
   const clanContent=clanSubTab==="districts"?renderMap():renderHolding();
   const content=activeTab==="ipo"?renderIpo():'<div class="eg-tabbar eg-clan-subtabs">'+clanBar+'</div>'+clanContent;
   const holding=getHolding(),progress=services.getProgress?.()||{},built=Number(progress.built)||0;
   rootNode.innerHTML='<div class="eg-shell"><div class="eg-heading"><div><small>ENDGAME · КОРПОРАТИВНАЯ ЭВОЛЮЦИЯ</small><h2>Империя акционеров</h2><p>Проводите IPO отдельно, а клан развивайте вместе с участниками и захватывайте районы.</p></div><span class="eg-season">'+built+'/5 ЭТАЖЕЙ</span></div><div class="eg-tabbar">'+tabBar+'</div>'+content+'</div>';
  }
  function handleClick(event){
   const tab=event.target.closest("[data-eg-tab]");if(tab){activeTab=tab.dataset.egTab;render();return;}
   const clanTab=event.target.closest("[data-eg-clan-tab]");if(clanTab){clanSubTab=clanTab.dataset.egClanTab;activeTab="clan";render();return;}
   const district=event.target.closest("[data-eg-district]");if(district){map.selectDistrict(district.dataset.egDistrict);activeTab="clan";clanSubTab="districts";render();return;}
   const perk=event.target.closest("[data-eg-perk]");if(perk){ipo.buyPerk(perk.dataset.egPerk);render();return;}

   const ipoButton=event.target.closest("[data-eg-ipo]");if(ipoButton){
    const start=rootNode.querySelector("#egIpoStart")?.value||"garage",status=ipo.getStatus();
    if(status.ready&&(!root.confirm||root.confirm("Провести IPO? Баланс и текущие этажи будут сброшены. Пожизненные ★, акции, перки и скины сохранятся."))){ipo.perform("floor1");activeTab="ipo";render();}
    return;
   }
   const join=event.target.closest("[data-eg-join]");if(join){const result=clans.join(join.dataset.egJoin);if(!result.ok)notify(result.reason==="elo"?"Недостаточный ELO для вступления":result.reason==="prestige"?"Недостаточно престижа для вступления":result.reason==="full"?"В клане нет мест":"Не удалось вступить");render();return;}
   const leave=event.target.closest("[data-eg-leave]");if(leave){if(!root.confirm||root.confirm("Покинуть текущий клан?")){clans.leave();render();}return;}
   const promote=event.target.closest("[data-eg-promote]");if(promote){const result=clans.setRole(promote.dataset.egPromote,"vice");if(!result.ok)notify("Не удалось изменить роль участника");render();return;}
   const attack=event.target.closest("[data-eg-attack]");if(attack){const result=services.endgameStartDistrictBattle?.(attack.dataset.egAttack);if(result===false)render();return;}
   const fortify=event.target.closest("[data-eg-fortify]");if(fortify){const result=map.fortify(fortify.dataset.egFortify);if(!result.ok)notify(result.reason==="treasury_funds"?"В казне клана недостаточно средств. Пополните её взносами или районными дивидендами.":"Не удалось укрепить район");render();}
  }
  function handleSubmit(event){
   const form=event.target;if(!(form instanceof root.HTMLFormElement))return;
   event.preventDefault();
   const formData=new root.FormData(form);
   if(form.id==="egCreateHoldingForm"){
    const result=clans.createHolding({name:formData.get("name"),tag:formData.get("tag"),emblem:formData.get("emblem"),color:formData.get("color"),minElo:formData.get("minElo"),minPrestige:formData.get("minPrestige")});
    if(!result.ok)notify(result.reason==="funds"?"Для основания нужно "+money(result.cost):result.reason==="elo"?"Ваш ELO ниже установленного порога":result.reason==="prestige"?"Ваш престиж ниже установленного порога":"Проверьте название и тег клана");
    else activeTab="clan";render();return;
   }
   if(form.id==="egRequirementsForm"){
    const result=clans.updateRequirements({minElo:formData.get("minElo"),minPrestige:formData.get("minPrestige")});
    if(!result.ok)notify("Изменять требования может только президент клана");
    else notify("Новые требования к вступлению сохранены");
    render();return;
   }
   if(form.id==="egSearchForm"){searchQuery=String(formData.get("query")||"");searchLeague=String(formData.get("league")||"all");render();return;}
   if(form.id==="egDonateForm"){
    const result=clans.donate(formData.get("amount"));if(!result.ok)notify(result.reason==="funds"?"Недостаточно средств":"Минимальный взнос — $100");render();return;
   }
   if(form.id==="egChatForm"){
    const result=clans.sendChat(formData.get("message"));if(!result.ok)notify("Не удалось отправить сообщение");render();return;
   }
  }
  rootNode?.addEventListener("click",handleClick);
  rootNode?.addEventListener("submit",handleSubmit);
  return {render,renderIpo,renderHolding,renderMap,setTab(tab){if(mode==="ipo"){activeTab="ipo";}else if(mode==="clan"){activeTab="clan";clanSubTab=tab==="map"||tab==="districts"?"districts":"overview";}else if(tab==="ipo"){activeTab="ipo";}else if(tab==="holding"||tab==="clan"||tab==="overview"){activeTab="clan";clanSubTab="overview";}else if(tab==="map"||tab==="districts"){activeTab="clan";clanSubTab="districts";}render();},destroy(){destroyed=true;rootNode?.removeEventListener("click",handleClick);rootNode?.removeEventListener("submit",handleSubmit);}};
 }
 return {create};
});