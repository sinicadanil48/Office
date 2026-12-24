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
 const ROLES={president:"Глава",vice:"Офицер",veteran:"Ветеран",shareholder:"Участник"};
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
 const leagueFor=rating=>Number(rating)>=500?"diamond":Number(rating)>=300?"gold":Number(rating)>=100?"silver":"bronze";
 function create(options){
  const settings=options||{},rootNode=settings.root,ipo=settings.ipo,clans=settings.clans,map=settings.map,services=settings.services||{};
  const mode=settings.mode==="ipo"||settings.mode==="clan"?settings.mode:"all";
  let activeTab=mode==="clan"?"clan":"ipo",clanSubTab="overview",visitorTab="catalog",searchQuery="",searchFilter="all",pendingModal=null,destroyed=false;
  const getEnd=()=>services.getEnd?.()||{};
  const getHolding=()=>clans?.getHolding?.()||null;
  const getData=()=>getEnd().holdings||{events:[],chat:[],directory:[],invitations:[]};
  const getBalance=()=>Math.max(0,Number(services.getBalance?.())||0);
  let busy=false;
  const editing=()=>!!pendingModal||busy||!!rootNode?.querySelector("form:focus-within,form[data-dirty]");
  const markDraft=e=>{const form=e.target.closest("form");if(form)form.dataset.dirty="true";};
  const notify=message=>{try{services.toast?.(message);}catch(error){}};
  const clanCloud=services.clanCloud||null;
  const cloudMode=()=>!!clanCloud?.isAvailable?.();
  const cloudSnapshot=()=>clanCloud?.getSnapshot?.()||null;
  async function cloudAction(action,payload={},fallback){
   if(cloudMode()){
    if(busy)return {ok:false,reason:"busy"};
    busy=true;rootNode.inert=true;
    try{
     if(["create","donate"].includes(action)&&services.syncPlayer&&!await services.syncPlayer(false))throw Error("Не удалось сохранить баланс. Повторите после синхронизации.");
     return await clanCloud.request(action,payload);
    }finally{busy=false;rootNode.inert=false;}
   }
   if(typeof fallback==="function")return fallback();
   throw new Error("Серверный клан недоступен. Откройте игру через Telegram.");
  }
  const cloudError=error=>{
   const message=String(error?.message||error||"Ошибка кланового сервера");
   notify(message.includes("first_floor_required")?"Для клановых операций сначала постройте первый этаж офиса":message.includes("insufficient_funds")?"Недостаточно средств на балансе":message.includes("elo_requirement")?"Недостаточный ELO":message.includes("prestige_requirement")?"Недостаточно престижа":message.includes("already_member")?"Вы уже состоите в клане":message.includes("application_required")?"В этот клан можно вступить только по заявке":message.includes("clan_full")?"В клане нет свободных мест":message.includes("permission_denied")||message.includes("not_president")?"Недостаточно прав для этого действия":message.includes("play_ranked_battle_first")||message.includes("no_new_battle_activity")?"Сначала завершите новый рейтинговый PvP-бой":message.slice(0,160));
  };
  const resultMessage=(result,fallback="Действие не выполнено")=>{
   const messages={elo:"Ваш ELO ниже требования клана",prestige:"Недостаточно престижа",level:"Не достигнут минимальный уровень",full:"В клане нет свободных мест",closed:"Клан закрыт для новых участников",pending:"Заявка уже отправлена",tag_taken:"Этот тег уже занят",funds:"Недостаточно средств",permission:"Недостаточно прав",vice_limit:"В клане может быть не более двух офицеров",protected:"Это действие запрещено для выбранного участника"};
   notify(messages[result?.reason]||fallback);
  };
  const confirmAction=(title,description,action,label="Подтвердить",danger=false)=>{
   pendingModal={title,description,action,label,danger};
   render();
  };
  const renderModal=()=>pendingModal?
   '<div class="eg-modal-backdrop" data-eg-modal-backdrop><section class="eg-modal" role="dialog" aria-modal="true" aria-labelledby="egModalTitle"><span class="eg-modal-mark">'+(pendingModal.danger?"!":"✓")+'</span><h3 id="egModalTitle">'+escapeHtml(pendingModal.title)+'</h3><p>'+escapeHtml(pendingModal.description)+'</p><div class="eg-modal-actions"><button type="button" class="eg-secondary" data-eg-cancel>Отмена</button><button type="button" class="'+(pendingModal.danger?"eg-danger":"eg-primary")+'" data-eg-confirm>'+escapeHtml(pendingModal.label)+'</button></div></section></div>':"";
  const getDisplayDistricts=()=>map?.getDistricts?.()||[];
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
   const built=Number(services.getProgress?.()?.built)||0,maxFloors=Number(services.getProgress?.()?.max)||5;
   const target=status.minimumCapital||ipo.MIN_CAPITAL,missing=Math.max(0,target-offer.balance);
   const ratio=(n,total)=>Math.round(clamp(n/Math.max(1,total),0,1)*100);
   const meter=(label,progress,detail)=>'<div class="eg-ipo-meter"><span>'+label+'</span><b>'+detail+'</b><progress aria-label="'+label+'" max="100" value="'+progress+'"></progress></div>';
   const available=ipo.getPerks(),next=available.filter(perk=>!perk.maxed).sort((a,b)=>a.cost-b.cost)[0];
   const needed=next?Math.max(0,next.cost-status.availableStars):0;
   const perkMarkup=available.map(perk=>{
    const buttonText=perk.maxed?"МАКСИМУМ":"Купить · "+stars(perk.cost);
    return '<div class="eg-perk"><div><b>'+escapeHtml(perk.name)+'</b><small>'+escapeHtml(perk.description)+'</small><span>Уровень '+perk.level+' / '+perk.max+'</span></div><button type="button" data-eg-perk="'+perk.id+'" '+(perk.maxed||status.availableStars<perk.cost?'disabled':'')+'>'+buttonText+'</button></div>';
   }).join("");
   const multiplier=count=>root.OfficeEndgameStore.modifiers({ipo:{lifetimeStars:count}}).incomeMultiplier.toFixed(2);
   const skin=offer.firstSkin?ipo.SKINS.find(skin=>skin.id===offer.firstSkin):null;
   const number=n=>Number(n||0).toLocaleString("ru-RU");
   const detailsOpen=rootNode?.querySelector("details.eg-ipo-details")?.open===true;
   const forecastLabel=offer.estimatedAtTarget?"Прогноз при минимальном капитале":"Награда при текущем капитале";
   const pauseOverview='<section class="eg-card eg-ipo-overview" role="status"><h3>Перерождение временно закрыто</h3><p class="eg-muted">Текущий прогресс и заработанные бонусы сохранены. Вы можете продолжать развитие офиса и использовать заработанные звёзды.</p></section>';
   return (status.paused?pauseOverview:'<section class="eg-card eg-ipo-overview"><header><div><small>'+forecastLabel+'</small><h3>Цикл <span>№'+offer.nextCycle+'</span></h3></div><b>'+ (eligible?"Готово":"В процессе")+'</b></header>'+
    '<div class="eg-ipo-rewards"><div><small>Пожизненные звёзды</small><strong>+'+stars(offer.stars)+'</strong><span>Доход от звёзд</span><b>×'+multiplier(status.lifetimeStars)+' → ×'+multiplier(offer.nextLifetime)+'</b></div>'+
    '<div><small>Акции компании</small><strong>+'+number(offer.shares)+'</strong><span>Не биржевые акции</span></div></div>'+
    '<div class="eg-ipo-requirements">'+meter("Этажи до пентхауса",ratio(built,maxFloors),built+' / '+maxFloors)+meter("Капитал для IPO",ratio(offer.balance,target),money(offer.balance)+' / '+money(target))+'</div>'+
    (missing?'<div class="eg-ipo-shortfall"><span>Не хватает</span> <b>'+money(missing)+'</b></div>':"")+
    '<div class="eg-ipo-start"><span>Новый старт: этаж 01</span><b>'+money(offer.startCapital)+'</b></div>'+
    (skin?'<div class="eg-ipo-skin"><span>Новый стиль</span> <b>'+escapeHtml(skin.name)+'</b></div>':"")+
    (eligible?'<button type="button" class="eg-primary" data-eg-ipo>Переродить корпорацию</button>':'<small class="eg-muted">Кнопка IPO откроется после постройки пентхауса и накопления капитала.</small>')+
    '<details class="eg-ipo-details"'+(detailsOpen?" open":"")+'><summary>Что сбросится и что останется</summary><p><b>Сброс:</b> деньги и резерв, этажи и мебель, команда, контракты, карта развития и награды текущего цикла.</p><p><b>Останутся:</b> акции, звёзды, купленные бонусы, стили, недвижимость, кампания, рейтинг боёв и членство в клане.</p><p>Акции IPO не торгуются на бирже, не расходуются и сами по себе не дают дохода. Постоянные бонусы покупаются за свободные звёзды.</p></details></section>')+
    '<section class="eg-card eg-ipo-tree"><div class="eg-card-title">Древо акционеров</div><div class="eg-perk-balance"><div><span>Свободные звёзды</span> <b>'+stars(status.availableStars)+'</b></div><div><span>Заработано всего</span> <b>'+stars(status.lifetimeStars)+'</b></div></div>'+
    '<p class="eg-muted">Трата звёзд на бонусы не уменьшает пожизненную прибавку к доходу.</p>'+
    (next?'<div class="eg-ipo-next"><small>Ближайший бонус</small><b>'+escapeHtml(next.name)+'</b><span>'+(needed?'Не хватает':'Можно купить')+'</span> <strong>'+stars(needed||next.cost)+'</strong></div>':"")+
    '<div class="eg-perk-list">'+perkMarkup+'</div><p class="eg-muted"><span>Акций всего</span> <b>'+number(status.shares)+'</b></p></section>';
  }
  function renderHolding(){
   const holding=getHolding();
   if(!holding)return renderVisitor();
   const data=getData(),self=clans.getMember?.(holding);
   const level=Math.max(1,Math.min(10,Number(holding.level)||1)),max=level>=10,incomeBonus=(level>=2?.10:0)+(level>=10?.14:0);
   const xpStart=Number(clans.LEVEL_XP?.[level-1])||0,xpTarget=Number(clans.LEVEL_XP?.[level])||0;
   const xpPercent=max?100:clamp((Number(holding.xp||0)-xpStart)/Math.max(1,xpTarget-xpStart)*100,0,100);
   const membersCount=Number(holding.memberCount)||(holding.members||[]).length;
   const rating=Number(holding.rating)||0,rank=(clans.getRank?.(holding)||"—");
   const power=clans.getPower?.(holding)||Number(holding.power)||0;
   const buffs=(clans.getBuffs(holding)||[]).filter(b=>b.unlocked);
   const owned=(getDisplayDistricts(holding)||[]).filter(d=>d.ownerId===holding.id);
   const buffCards=buffs.map(b=>'<article class="eg-buff-card"><span class="eg-buff-icon">✧</span><div><b>'+escapeHtml(b.name)+'</b><small>'+escapeHtml(b.description)+'</small></div><i>Ур. '+b.level+'</i></article>').join("");
   const districtBuffs=owned.map(d=>'<article class="eg-buff-card district"><span class="eg-buff-icon">'+escapeHtml(d.icon)+'</span><div><b>'+escapeHtml(d.name)+'</b><small>'+escapeHtml(d.bonusTitle)+'</small></div><i>РАЙОН</i></article>').join("");
   const levelGoal=max?"Поддерживать казну и защищать районы":"Достичь "+(level+1)+" уровня клана";
   const goal=goalPanel({kicker:"ЦЕЛЬ КЛАНА",title:levelGoal,description:max?"Клан достиг предельного уровня. Дальнейший прогресс зависит от территорий, вклада участников и рейтинга.":"Взносы и активность в районных боях повышают XP. Каждый уровень открывает постоянный бонус всему клану.",percent:xpPercent,meta:max?"Максимальный уровень":Number(holding.xp||0).toLocaleString("ru-RU")+" / "+xpTarget.toLocaleString("ru-RU")+" XP",complete:max});
   const actions='<div class="eg-clan-actions"><form id="egDonateForm" class="eg-donate-row"><input type="number" name="amount" min="100" step="100" placeholder="Сумма взноса · от $100" required><button type="submit">Внести</button></form><button type="button" class="eg-secondary" data-eg-quick-donate="10000">+$10 000</button>'+(cloudMode()?'<button type="button" class="eg-secondary" data-eg-copy-invite>Скопировать ссылку</button>':'')+'<button type="button" class="eg-danger ghost" data-eg-leave>Покинуть клан</button></div>';
   return goal+
    '<section class="eg-clan-hero" style="--hold-color:'+escapeHtml(holding.color)+'"><div class="eg-clan-crest">'+escapeHtml(holding.emblem)+'</div><div class="eg-clan-heading"><div class="eg-eyebrow">['+escapeHtml(holding.tag)+'] · '+escapeHtml(holding.name)+'</div><h3>'+escapeHtml(holding.name)+'</h3><p>'+escapeHtml(holding.description||"Описание клана не заполнено.")+'</p><div class="eg-clan-meta"><span>Лига '+escapeHtml(LEAGUES[leagueFor(rating)])+'</span><span>Топ #'+escapeHtml(rank)+'</span><span>'+escapeHtml(ROLES[self?.role]||"Участник")+'</span></div></div></section>'+
    '<section class="eg-card eg-level-card"><div class="eg-card-head"><div><small>УРОВЕНЬ КЛАНА</small><b>Уровень '+level+' <span>/ 10</span></b></div><strong>+'+Math.round(incomeBonus*100)+'% <small>к прибыли офиса</small></strong></div><div class="eg-xp-track"><i style="width:'+xpPercent+'%"></i></div><div class="eg-xp-foot"><span>'+Number(holding.xp||0).toLocaleString("ru-RU")+' XP</span><span>'+(max?"Максимум":Math.max(0,xpTarget-holding.xp).toLocaleString("ru-RU")+" XP до уровня "+(level+1))+'</span></div></section>'+
    '<section class="eg-metric-grid"><article class="eg-metric"><small>МОЩЬ КЛАНА</small><b>'+power.toLocaleString("ru-RU")+'</b><span>Суммарный потенциал</span></article><article class="eg-metric"><small>ОБЩАЯ КАЗНА</small><b>'+money(holding.treasury)+'</b><span>Доступно на операции</span></article><article class="eg-metric"><small>УЧАСТНИКИ</small><b>'+membersCount+' / 30</b><span>'+((holding.members||[]).filter(m=>m.online).length)+' сейчас онлайн</span></article><article class="eg-metric"><small>РЕЙТИНГ ELO</small><b>'+rating+'</b><span>'+escapeHtml(LEAGUES[leagueFor(rating)])+' лига</span></article></section>'+
    '<section class="eg-card"><div class="eg-card-title">ВКЛАД В КАЗНУ</div><p class="eg-muted">Каждые $100 дают 50 XP. На уровне 2 все участники получают +10% к доходу офиса.</p>'+actions+'</section>'+
    '<section class="eg-card"><div class="eg-card-title">КАК РАБОТАЕТ КЛАН</div><div class="eg-muted">Казна пополняется взносами участников и ежедневными территориальными выплатами. Взносы дают опыт клана, победы в PvP и контроль районов развивают организацию. Уровни открывают общие постоянные бонусы, а защитные операции оплачиваются только из казны.</div></section>'+
    '<section class="eg-card"><div class="eg-card-title">АКТИВНЫЕ БОНУСЫ КЛАНА</div><div class="eg-buff-list eg-buff-grid">'+(buffCards||'<div class="eg-muted">Открывайте уровни клана, чтобы получать постоянные преимущества.</div>')+(districtBuffs||"")+'</div><div class="eg-week-note">Территориальные бонусы действуют, пока район находится под контролем вашего клана. Доход с районов поступает в общую казну по игровому циклу.</div></section>';
  }
  function renderVisitor(){
   const balance=getBalance(),cost=Number(clans.CREATE_COST)||25000,accountUnlocked=!cloudMode()||cloudSnapshot()?.unlocked!==false;
   let inviteTarget=null;
   try{const inviteId=new URL(root.location?.href||"https://t.me/").searchParams.get("clan");inviteTarget=(getData().directory||[]).find(h=>h.id===inviteId)||null;}catch(error){}
   const inviteBanner=inviteTarget?'<section class="eg-card eg-invite-banner"><div class="eg-card-title">ВАС ПРИГЛАШАЮТ В КЛАН</div><div class="eg-invite-row"><span class="eg-clan-emblem" style="--hold-color:'+escapeHtml(inviteTarget.color)+'">'+escapeHtml(inviteTarget.emblem)+'</span><div><b>'+escapeHtml(inviteTarget.name)+' <i>['+escapeHtml(inviteTarget.tag)+']</i></b><small>Уровень '+inviteTarget.level+' · ELO '+inviteTarget.rating+' · '+((inviteTarget.members||[]).length)+'/30 участников</small></div><div class="eg-invite-actions">'+(inviteTarget.entryType==="request"?'<button type="button" class="eg-primary" data-eg-apply="'+escapeHtml(inviteTarget.id)+'">Подать заявку</button>':inviteTarget.entryType==="closed"?'<button type="button" disabled>Закрытый клан</button>':'<button type="button" class="eg-primary" data-eg-join="'+escapeHtml(inviteTarget.id)+'">Вступить</button>')+'</div></div></section>':"";
   const tabs=[["catalog","Каталог"],["create","Создать"],["invitations","Приглашения"]];
   const bar='<div class="eg-visitor-tabs">'+tabs.map(([id,label])=>'<button type="button" data-eg-visitor-tab="'+id+'" class="'+(visitorTab===id?"active":"")+'">'+label+(id==="invitations"&&clans.getInvitations?.().length?' <i>'+clans.getInvitations().length+'</i>':"")+'</button>').join("")+'</div>';
   if(visitorTab==="create"){
    const enough=balance>=cost&&accountUnlocked;
    return inviteBanner+bar+'<section class="eg-card"><div class="eg-card-title">ОСНОВАТЬ КОРПОРАТИВНЫЙ СОЮЗ</div><p class="eg-muted">Создайте собственную организацию, задайте требования к участникам и начните борьбу за районы.</p><div class="eg-cost-line"><span>Стоимость регистрации</span><b>'+money(cost)+'</b></div><div class="eg-cost-line"><span>Ваш баланс</span><b class="'+(balance>=cost?"eg-good":"eg-bad")+'">'+money(balance)+'</b></div>'+
     '<form id="egCreateHoldingForm" class="eg-form eg-create-form"><label>Название клана<input name="name" maxlength="36" minlength="3" placeholder="Например, Aurora Corporation" required></label><div class="eg-grid2"><label>Тег · 3–4 символа<input name="tag" maxlength="4" minlength="3" pattern="[A-Za-z0-9]{3,4}" placeholder="AURA" required></label><label>Эмблема<select name="emblem"><option>✦</option><option>◈</option><option>⬢</option><option>♜</option><option>⚡</option><option>◆</option><option>✧</option></select></label></div><label>Описание<textarea name="description" rows="3" maxlength="240" placeholder="Цели, стратегия и требования вашей организации"></textarea></label><div class="eg-grid2"><label>Цвет эмблемы<input type="color" name="color" value="#4ec5c1"></label><label>Тип вступления<select name="entryType"><option value="open">Открытый</option><option value="request">По заявке</option><option value="closed">Закрытый</option></select></label></div><div class="eg-grid2"><label>Минимальный ELO<input type="number" name="minElo" min="0" max="5000" value="0"></label><label>Минимальный престиж<input type="number" name="minPrestige" min="0" max="1000000000" value="0"></label></div><label>Минимум этажей офиса<input type="number" name="minLevel" min="0" max="5" value="0"></label><button class="eg-primary" type="submit" '+(enough?"":"disabled")+'>'+(balance<cost?"НЕДОСТАТОЧНО СРЕДСТВ":!accountUnlocked?"НУЖЕН ПЕРВЫЙ ЭТАЖ ОФИСА":"ОСНОВАТЬ КЛАН · "+money(cost))+'</button></form></section>';
   }
   if(visitorTab==="invitations"){
    const invitations=(clans.getInvitations?.()||[]);
    const rows=invitations.map(inv=>{
     const h=inv.holding||{};
     return '<article class="eg-invite-row"><span class="eg-clan-emblem" style="--hold-color:'+escapeHtml(h.color||"#4ec5c1")+'">'+escapeHtml(h.emblem||"◈")+'</span><div><b>'+escapeHtml(h.name||"Корпоративный клан")+' <i>['+escapeHtml(h.tag||"CLAN")+']</i></b><small>Ур. '+(Number(h.level)||1)+' · ELO '+(Number(h.rating)||0)+' · приглашение от '+escapeHtml(inv.invitedBy||"главы клана")+'</small></div><div class="eg-invite-actions"><button type="button" class="eg-primary" data-eg-accept-invite="'+escapeHtml(inv.id)+'">Принять</button><button type="button" class="eg-secondary" data-eg-decline-invite="'+escapeHtml(inv.id)+'">Отклонить</button></div></article>';
    }).join("");
    return inviteBanner+bar+'<section class="eg-card"><div class="eg-card-title">ВХОДЯЩИЕ ПРИГЛАШЕНИЯ</div>'+(rows||'<div class="eg-empty-state"><b>Новых приглашений нет</b><span>Когда глава другого клана пригласит вас, предложение появится здесь.</span></div>')+'</section>';
   }
   const listings=clans.getListings(searchQuery,searchFilter).map(h=>{
    const rating=Number(h.rating)||0,count=h.memberCount??(h.members||[]).length,joinType=h.entryType||"open";
    const admissionLocked=cloudMode()&&cloudSnapshot()?.unlocked===false;
    const action=count>=30?'<button disabled>Нет мест</button>':joinType==="closed"?'<button type="button" disabled>ЗАКРЫТ</button>':admissionLocked?'<button type="button" disabled>НУЖЕН ПЕРВЫЙ ЭТАЖ</button>':joinType==="request"?'<button type="button" data-eg-apply="'+escapeHtml(h.id)+'">ПОДАТЬ ЗАЯВКУ</button>':'<button type="button" data-eg-join="'+escapeHtml(h.id)+'">ВСТУПИТЬ</button>';
    const bonus=(clans.getBuffs(h)||[]).find(b=>b.unlocked);
    return '<article class="eg-catalog-row" style="--hold-color:'+escapeHtml(h.color)+'"><span class="eg-clan-emblem">'+escapeHtml(h.emblem)+'</span><div class="eg-catalog-main"><b>'+escapeHtml(h.name)+' <i>['+escapeHtml(h.tag)+']</i></b><small>'+escapeHtml(h.description||'')+'</small><small>Уровень '+h.level+' · '+count+'/30 · ELO '+rating+' · '+escapeHtml(LEAGUES[leagueFor(rating)])+'</small><small>Мощь '+(clans.getPower?.(h)||0).toLocaleString("ru-RU")+' · '+(bonus?escapeHtml(bonus.name):"Базовый союз")+'</small></div><div class="eg-catalog-action">'+action+'</div></article>';
   }).join("");
   const filterOptions=[["all","Все"],["open","Открытые"],["request","По заявке"],["power","Топ по мощи"],["level","Топ по уровню"],["spaces","Есть места"]];
   return inviteBanner+bar+'<section class="eg-card"><div class="eg-card-title">ПОИСК КОРПОРАТИВНЫХ СОЮЗОВ</div><form id="egSearchForm" class="eg-search-row"><input name="query" value="'+escapeHtml(searchQuery)+'" placeholder="Название или тег [TAG]"><button type="submit" class="eg-secondary">Найти</button></form><div class="eg-filter-strip">'+filterOptions.map(([id,label])=>'<button type="button" data-eg-filter="'+id+'" class="'+(searchFilter===id?"active":"")+'">'+label+'</button>').join("")+'</div><div class="eg-holding-list">'+(listings||'<div class="eg-empty-state"><b>Подходящих кланов пока нет</b><span>Измените фильтр или создайте собственный союз.</span></div>')+'</div></section>'+
    '<section class="eg-card eg-clan-pitch"><div><small>СТРАТЕГИЧЕСКОЕ ПРЕИМУЩЕСТВО</small><b>Клан — это больше, чем список игроков</b><p>Общая казна финансирует укрепления, уровни открывают постоянные бонусы, а контроль районов усиливает всю корпорацию.</p></div><button type="button" class="eg-secondary" data-eg-visitor-tab="create">Создать клан</button></section>';
  }
  function renderMembers(){
   const holding=getHolding(),members=holding?.members||[],self=clans.getMember?.(holding),manager=clans.canManage?.();
   const memberRows=members.map(member=>{
    const role=ROLES[member.role]||"Участник",isSelf=String(member.id)===String(self?.id),isProtected=member.role==="president"||isSelf;
    const actions=manager&&!isProtected&&!member.isAI?
     '<div class="eg-member-actions"><select aria-label="Роль участника" data-eg-role-select="'+escapeHtml(member.id)+'"><option value="shareholder" '+(member.role==="shareholder"?"selected":"")+'>Участник</option><option value="veteran" '+(member.role==="veteran"?"selected":"")+'>Ветеран</option><option value="vice" '+(member.role==="vice"?"selected":"")+'>Офицер</option></select><button type="button" data-eg-role-save="'+escapeHtml(member.id)+'">Сохранить</button><button type="button" class="eg-secondary" data-eg-transfer="'+escapeHtml(member.id)+'">Передать главу</button><button type="button" class="eg-danger ghost" data-eg-kick="'+escapeHtml(member.id)+'">Исключить</button></div>':"";
    return '<article class="eg-member-card" data-board-user="'+escapeHtml(member.id)+'"><span class="eg-avatar">'+escapeHtml(String(member.username||"@").replace("@","").slice(0,1).toUpperCase())+'</span><div class="eg-member-main"><b>'+escapeHtml(member.username)+(isSelf?' <i>Вы</i>':"")+'</b><small>'+role+' · ELO '+(Number(member.elo)||0)+' · вклад '+money(member.weeklyContribution)+'/нед.</small><small>Личная мощь '+((Number(member.elo||0)+1000)*20+Number(member.weeklyBattleScore||0)*2).toLocaleString("ru-RU")+' · бой '+Number(member.weeklyBattleScore||0)+' очк.</small></div><span class="eg-online '+(member.online?"on":"")+'">'+(member.online?"ONLINE":"OFFLINE")+'</span>'+actions+'</article>';
   }).join("");
   const apps=(holding.applications||[]);
   const appRows=apps.map(app=>'<article class="eg-application-row"><div><b>'+escapeHtml(app.username)+'</b><small>ELO '+app.elo+' · Престиж '+app.prestige+' · Уровень '+app.level+' · '+dateTime(app.at)+'</small></div><div><button type="button" class="eg-primary" data-eg-approve="'+escapeHtml(app.id)+'" '+(manager?"":"disabled")+'>Принять</button><button type="button" class="eg-secondary" data-eg-reject="'+escapeHtml(app.id)+'" '+(manager?"":"disabled")+'>Отклонить</button></div></article>').join("");
   const isPresident=self?.role==="president";
   const settingsPanel=manager?'<section class="eg-card"><div class="eg-card-title">НАСТРОЙКИ КЛАНА</div><form id="egClanSettingsForm" class="eg-form"><label>Описание<textarea name="description" rows="3" maxlength="240">'+escapeHtml(holding.description||"")+'</textarea></label><div class="eg-grid2"><label>Тип вступления<select name="entryType" '+(isPresident?"":"disabled")+'><option value="open" '+(holding.entryType==="open"?"selected":"")+'>Открытый</option><option value="request" '+(holding.entryType==="request"?"selected":"")+'>По заявке</option><option value="closed" '+(holding.entryType==="closed"?"selected":"")+'>Закрытый</option></select></label><label>Эмблема<select name="emblem">'+["✦","◈","⬢","♜","⚡","◆","✧"].map(v=>'<option '+(holding.emblem===v?"selected":"")+'>'+v+'</option>').join("")+'</select></label></div><div class="eg-grid2"><label>Цвет эмблемы<input type="color" name="color" value="'+escapeHtml(holding.color||"#4ec5c1")+'"></label><label>Минимальный ELO<input name="minElo" type="number" min="0" max="5000" '+(isPresident?"":"disabled")+' value="'+Number(holding.minElo||0)+'"></label></div><div class="eg-grid2"><label>Минимальный престиж<input name="minPrestige" type="number" min="0" '+(isPresident?"":"disabled")+' value="'+Number(holding.minPrestige||0)+'"></label><label>Минимум этажей офиса<input name="minLevel" type="number" min="0" '+(isPresident?"":"disabled")+' value="'+Number(holding.minLevel||0)+'"></label></div><button class="eg-primary" type="submit">СОХРАНИТЬ НАСТРОЙКИ</button></form></section>':"";
   const invitePanel=manager&&cloudMode()?'<section class="eg-card"><div class="eg-card-title">ПРИГЛАСИТЬ ИГРОКА TELEGRAM</div><p class="eg-muted">Введите числовой Telegram ID игрока. Приглашение появится в его вкладке «Клан».</p><form id="egClanInviteForm" class="eg-chat-send"><input name="targetPlayerId" inputmode="numeric" pattern="[0-9]{5,20}" maxlength="20" placeholder="Telegram ID игрока" required><button type="submit">ПРИГЛАСИТЬ</button></form></section>':"";
   const memberGoal=goalPanel({kicker:"ЦЕЛЬ КЛАНА",title:manager?"Собрать полный стратегический состав":"Усилить вклад в команду",description:manager?"Принимайте подходящих участников, распределяйте роли и удерживайте активное ядро команды.":"Регулярные взносы и PvP-вклад повышают общий уровень клана и помогают удерживать территории.",percent:Math.min(100,members.length/30*100),meta:members.length+" / 30 мест",complete:members.length>=30});
   return memberGoal+'<section class="eg-card"><div class="eg-card-title">СОСТАВ КЛАНА · '+members.length+'/'+30+'</div><div class="eg-members-list">'+memberRows+'</div></section>'+
    '<section class="eg-card"><div class="eg-card-title">ЗАЯВКИ НА ВСТУПЛЕНИЕ · '+apps.length+'</div>'+(appRows||'<div class="eg-empty-state"><b>Новых заявок нет</b><span>Заявки от игроков, выбравших вступление по заявке, появятся в этом списке.</span></div>')+'</section>'+settingsPanel+invitePanel;
  }
  function renderActivity(){
   const holding=getHolding(),data=getData(),directory=data.directory||[],ranked=clans.getRankedHoldings?.()||directory.slice().sort((a,b)=>(Number(b.rating)||0)-(Number(a.rating)||0));
   const leaderboard=ranked.slice(0,10).map((h,i)=>'<div class="eg-leader-row '+(h.id===holding?.id?"mine":"")+'"><span class="eg-leader-rank">'+(i+1)+'</span><span class="eg-leader-crest" style="--hold-color:'+escapeHtml(h.color)+'">'+escapeHtml(h.emblem)+'</span><div><b>'+escapeHtml(h.name)+' <i>['+escapeHtml(h.tag)+']</i></b><small>'+escapeHtml(h.description||'')+'</small><small>Уровень '+h.level+' · '+(h.members||[]).length+'/30 участников</small></div><strong>'+Number(h.rating||0)+' ELO</strong></div>').join("");
   const events=(data.events||[]).filter(e=>!e.holdingId||e.holdingId===holding?.id).slice(-16).reverse().map(e=>'<div class="eg-timeline-row"><i></i><div><small>'+dateTime(e.at)+'</small><span>'+escapeHtml(e.text)+'</span></div></div>').join("");
   const messages=(data.chat||[]).filter(m=>!m.holdingId||m.holdingId===holding?.id).slice(-20).map(m=>'<div class="eg-chat-row"><b>'+escapeHtml(m.username)+'</b><span>'+escapeHtml(m.text)+'</span><small>'+dateTime(m.at)+'</small></div>').join("");
   const chatForm='<form id="egChatForm" class="eg-chat-send"><input name="message" maxlength="180" placeholder="Сообщение участникам…" required><button type="submit">Отправить</button></form>';
   const activityGoal=goalPanel({kicker:"ЦЕЛЬ КЛАНА",title:"Поднять рейтинг корпоративного союза",description:"Рейтинг растёт за счёт побед, активности и развития состава. Сравнивайте позиции и следите за обновлением недели.",percent:Math.min(100,Math.max(0,Number(holding?.rating||0)/10)),meta:(Number(holding?.rating)||0)+" ELO",complete:Number(holding?.rating||0)>=1000});
   return activityGoal+'<div class="eg-activity-grid"><section class="eg-card"><div class="eg-card-title">РЕЙТИНГ КЛАНОВ · ЛИГА</div><div class="eg-leaderboard">'+(leaderboard||'<div class="eg-muted">Рейтинг пока формируется.</div>')+'</div></section><section class="eg-card"><div class="eg-card-title">АКТИВНОСТЬ КЛАНА</div><div class="eg-timeline">'+(events||'<div class="eg-empty-state">Событий пока нет.</div>')+'</div></section></div>'+
    '<section class="eg-card"><div class="eg-card-title">КЛАНОВЫЙ ЧАТ</div><div class="eg-chat">'+(messages||'<div class="eg-empty-state"><b>Чат пока пуст</b><span>Напишите первое сообщение участникам.</span></div>')+'</div>'+chatForm+'</section>';
  }
    function renderMap(){
   const holding=getHolding(),data=getData(),directory=data.directory||[],displayDirectory=directory;
   const sourceDistricts=getDisplayDistricts(holding),selectedId=map.getSelected()?.id||sourceDistricts[0]?.id;
   const districts=sourceDistricts,selected=districts.find(d=>d.id===selectedId)||districts[0];
   const districtOwner=selected?displayDirectory.find(h=>h.id===selected.ownerId):null;
   const remoteTerritories=cloudMode(),remoteActivity=cloudSnapshot()?.activity||{},remoteCanContribute=!!remoteActivity.canContribute;
   const target=selected?(remoteTerritories?Number(selected.warTarget)||100+Math.round((Number(selected.baseDefensePoints)||0)*2):100+Math.round((Number(selected.defensePoints)||0)*.45)):100;
   const ownDistrict=!!(holding&&selected?.ownerId===holding.id);
   const remotePoints=selected?(ownDistrict?Number(selected.defenseScore)||0:Number(selected.attackScore)||0):0;
   const myProgress=selected&&holding?(remoteTerritories?{points:remotePoints,target,percent:clamp(remotePoints/target*100,0,100)}:map.getProgress(selected.id,holding.id)):{points:0,target,percent:0};
   const attackGate=selected&&holding?map.canAttack(selected.id):{ok:false,reason:holding?"not_available":"no_holding"};
   const now=Date.now(),aiNextAt=Number(getEnd().map?.nextAiAt)||now+6*60*1000,weeklyResetAt=(Number(data.lastWeeklyReset)||now)+7*86400000;
   const statusOf=d=>Number(d?.warEndsAt)>now?"ИДЁТ БИТВА":d.ownerId===holding?.id?"ВАШ КЛАН":d.ownerId?"ЗАНЯТ СОПЕРНИКОМ":Object.values(d.influenceByHolding||{}).some(v=>Number(v)>0)?"ИДЁТ БОРЬБА":"СВОБОДЕН";
   const svgShapes=SHAPES.map(shape=>{
    const d=districts.find(item=>item.id===shape.id);if(!d)return "";
    const owner=displayDirectory.find(h=>h.id===d.ownerId),color=owner?.color||"#586c83",chosen=selected?.id===d.id;
    return '<g class="eg-map-region '+(chosen?"selected":"")+'" data-eg-district="'+d.id+'" tabindex="0" role="button" aria-label="'+escapeHtml(d.name)+'" aria-pressed="'+(chosen?"true":"false")+'"><polygon points="'+shape.x+','+(shape.y-38)+' '+(shape.x+72)+','+shape.y+' '+shape.x+','+(shape.y+38)+' '+(shape.x-72)+','+shape.y+'" fill="'+escapeHtml(color)+'" fill-opacity="'+(owner?.id===holding?.id?".34":owner?".23":".11")+'" stroke="'+escapeHtml(color)+'" stroke-width="'+(chosen?3:1.6)+'"/><text x="'+shape.x+'" y="'+(shape.y-4)+'" text-anchor="middle" class="eg-map-icon">'+escapeHtml(d.icon)+'</text><text x="'+shape.x+'" y="'+(shape.y+12)+'" text-anchor="middle" class="eg-map-label">'+escapeHtml(d.short)+'</text></g>';
   }).join("");
   const roads='<path class="eg-road" d="M92 67 L225 42 L355 70 L292 145 L220 226 L82 220 L158 142 L92 67 M225 42 L158 142 M355 70 L292 145 M158 142 L82 220 M292 145 L370 214 M158 142 L220 226"/>';
   const regionRows=districts.map(d=>{
    const owner=displayDirectory.find(h=>h.id===d.ownerId),mine=!!(holding&&d.ownerId===holding.id),contested=Object.values(d.influenceByHolding||{}).some(v=>Number(v)>0);
    return '<div class="eg-region-row '+(mine?"mine":"")+'"><span>'+escapeHtml(d.icon)+' '+escapeHtml(d.name)+'</span><b style="color:'+escapeHtml(owner?.color||"#718096")+'">'+(mine?"ВАШ ФЛАГ":owner?"["+escapeHtml(owner.tag)+"]":contested?"СПОРНЫЙ":"СВОБОДЕН")+'</b><small>'+escapeHtml(d.bonusTitle)+'</small></div>';
   }).join("");
   const ownerColor=districtOwner?.color||"#75869b",ownerName=districtOwner?districtOwner.name:"Нейтральный гарнизон";
   const fortificationActive=Number(selected?.fortifiedUntil)>now,fortificationRemaining=fortificationActive?shortTime(Number(selected.fortifiedUntil)-now):"Не активно";
   const dailyTreasury=Number(selected?.bonus?.treasuryDaily??selected?.bonus?.dividends)||0;
   const attackers=Object.entries(selected?.influenceByHolding||{}).filter(([,v])=>Number(v)>0).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,4);
   const influenceRows=attackers.map(([idValue,value])=>{
    const group=displayDirectory.find(h=>h.id===idValue),percent=clamp(Number(value)/target*100,0,100);
    return '<div class="eg-influence-row"><div><b>'+escapeHtml(group?.name||"Неизвестный клан")+'</b><span>'+Number(value)+' / '+target+'</span></div><i><em style="width:'+percent+'%;background:'+(group?.color||"#4ec5c1")+'"></em></i></div>';
   }).join("");
   const districtGoal=!holding
    ?goalPanel({kicker:"ЦЕЛЬ РАЙОНА",title:"Вступить в корпоративный клан",description:"Для участия в борьбе за мегаполис сначала создайте клан или присоединитесь к действующему.",percent:0,meta:"Клан не выбран",complete:false})
    :ownDistrict
     ?goalPanel({kicker:"ЦЕЛЬ РАЙОНА",title:"Укрепить район «"+selected.short+"»",description:"Казна оплачивает оборонительные укрепления. Повторный взнос добавляет защиту и продлевает шестичасовой срок.",percent:selected.defensePoints,meta:"Оборона "+selected.defensePoints+"/100",complete:Number(selected.defensePoints)>=100})
     :goalPanel({kicker:"ЦЕЛЬ РАЙОНА",title:"Захватить район «"+selected.short+"»",description:"Побеждайте в 3D-штурмах выбранного сектора. Победы увеличивают влияние вашего клана.",percent:myProgress.percent,meta:"Влияние "+myProgress.points+"/"+myProgress.target,complete:myProgress.percent>=100});
   const disabled=!holding;
   const button=remoteTerritories
    ?(ownDistrict
      ?'<div class="eg-clan-actions"><button type="button" class="eg-primary" data-eg-contribute="'+escapeHtml(selected?.id||"")+'" '+(!remoteCanContribute?"disabled":"")+'>ПОДДЕРЖАТЬ ЗАЩИТУ · PvP</button><button type="button" class="eg-secondary" data-eg-fortify="'+escapeHtml(selected?.id||"")+'" '+(Number(selected?.baseDefensePoints||0)+Number(selected?.fortificationBonus||0)>=100||Number(holding?.treasury||0)<5000?"disabled":"")+'>'+(fortificationActive?"УСИЛИТЬ УКРЕПЛЕНИЕ":"УКРЕПИТЬ ОБОРОНУ")+' · $5 000</button></div>'
      :'<button type="button" class="eg-primary" data-eg-contribute="'+escapeHtml(selected?.id||"")+'" '+(!remoteCanContribute?"disabled":"")+'>АТАКОВАТЬ РАЙОН · РЕЙТИНГОВЫЙ PvP</button>')
    :ownDistrict
     ?'<button type="button" class="eg-primary" data-eg-fortify="'+selected.id+'" '+(disabled||Number(selected.baseDefensePoints??selected.defensePoints)+Number(selected.fortificationBonus||0)>=100?"disabled":"") +'>'+(fortificationActive?"УСИЛИТЬ УКРЕПЛЕНИЕ":"УКРЕПИТЬ ОБОРОНУ")+' · '+money(map.FORTIFY_COST||5000)+'</button>'
     :'<button type="button" class="eg-primary" data-eg-attack="'+selected.id+'" '+(!attackGate.ok?'disabled':'')+'>АТАКОВАТЬ РАЙОН · 3D-БОЙ</button>';
   const reason=!holding?"Вступите в клан, чтобы участвовать в битве за мегаполис.":remoteTerritories?(remoteCanContribute?"Новый рейтинговый PvP-бой доступен для зачёта в войну за район.":"Сыграйте новый рейтинговый PvP-бой. Сервер засчитает только подтверждённый результат матча, а не локальный тренировочный бой."):attackGate.reason==="office_required"?"Битвы за районы откроются после покупки первого этажа офиса.":attackGate.reason==="cooldown"?"Следующий штурм доступен через "+shortTime(attackGate.remainingMs):"Победа в 3D-бою добавляет очки влияния. При достижении 100% флаг клана сменит владельца.";
   const districtPurpose='<section class="eg-card"><div class="eg-card-title">ЗАЧЕМ ЗАВОЁВЫВАТЬ РАЙОНЫ · СЕЗОН И ПРАВИЛА</div><div class="eg-muted">'+(remoteTerritories?"Районная война длится 24 часа. Влияние и защита начисляются сервером по новым рейтинговым PvP-матчам. Тренировочные и локальные бои не могут изменить общий счёт.":"Территория не сбрасывается между циклами: меняется её владелец. Клан получает пассивный бонус и ежедневный доход в казну. ИИ-кланы обновляют стратегию каждые 6 минут, выплаты по территориям приходят раз в 24 часа. Захват требует накопить влияние в победах, защита оплачивается из казны.")+'</div><div class="eg-map-meta"><span>'+(remoteTerritories?"До завершения текущей войны":"Следующее обновление ИИ")+'</span><b>'+(remoteTerritories&&Number(selected?.warEndsAt)>now?shortTime(Number(selected.warEndsAt)-now):shortTime(aiNextAt-now))+'</b></div><div class="eg-map-meta"><span>До обновления недельной лиги</span><b>'+shortTime(weeklyResetAt-now)+'</b></div><div class="eg-map-meta"><span>До следующей выплаты района</span><b>'+shortTime((Number(selected?.nextRewardAt)||now+86400000)-now)+'</b></div></section>';
   const attackersPanel='<section class="eg-card"><div class="eg-card-title">'+(remoteTerritories?"СЧЁТ ТЕРРИТОРИАЛЬНОЙ ВОЙНЫ":"АТАКУЮЩИЕ И ВЛИЯНИЕ")+'</div>'+(influenceRows||'<div class="eg-empty-state"><b>Активных атак нет</b><span>Здесь появятся кланы, набирающие влияние на этот район.</span></div>')+'</section>';
   const defenderRows=(districtOwner?.members||[]).slice().sort((a,b)=>(Number(b.weeklyBattleScore)||0)-(Number(a.weeklyBattleScore)||0)).slice(0,5).map(m=>'<div class="eg-defender-row"><span class="eg-online '+(m.online?"on":"")+'">●</span><b>'+escapeHtml(m.username)+'</b><small>'+escapeHtml(ROLES[m.role]||"Участник")+' · '+Number(m.weeklyBattleScore||0)+' очк.</small></div>').join("");
   const defendersPanel='<section class="eg-card"><div class="eg-card-title">ЗАЩИТНИКИ РАЙОНА</div>'+(defenderRows||'<div class="eg-empty-state"><b>Гарнизон не назначен</b><span>Состав владельца района появится здесь.</span></div>')+'</section>';
   return districtGoal+districtPurpose+
    '<section class="eg-card"><div class="eg-card-title">КАРТА МЕГАПОЛИСА · 8 РАЙОНОВ</div><div class="eg-muted">Выберите сектор на карте или в списке ниже. Цвет отмечает текущего владельца, контур — выбранный район.</div><svg class="eg-city-svg" viewBox="0 0 460 275" role="group" aria-label="Интерактивная карта районов мегаполиса">'+roads+svgShapes+'</svg><div class="eg-map-legend"><span><i class="mine"></i>Ваш клан</span><span><i class="rival"></i>Соперник</span><span><i></i>Свободно</span></div><div class="eg-region-grid">'+regionRows+'</div></section>'+
    '<section class="eg-card"><div class="eg-card-title">РАЙОН · '+escapeHtml(selected?.name||"Сектор")+'</div><div class="eg-district-owner" data-board-user="'+escapeHtml(districtOwner?.members?.find(m=>m.role==="president")?.id||"")+'" style="--hold-color:'+escapeHtml(ownerColor)+'"><span class="eg-flag">'+escapeHtml(districtOwner?.emblem||"⚑")+'</span><div><small>ТЕКУЩИЙ КОНТРОЛЬ · '+escapeHtml(statusOf(selected))+'</small><b>'+escapeHtml(ownerName)+'</b></div><strong>'+(selected?.defensePoints||0)+'/100</strong></div>'+
    '<div class="eg-district-bonus"><small>ПАССИВНЫЙ БОНУС РАЙОНА</small><b>'+escapeHtml(selected?.bonusTitle||"Нет бонуса")+'</b><p>'+escapeHtml(selected?.description||"")+'</p></div>'+
    '<div class="eg-progress-copy"><span>Ваше влияние</span><b>'+Math.round(myProgress.percent)+'% · '+myProgress.points+'/'+myProgress.target+'</b></div><div class="eg-track teal"><i style="width:'+myProgress.percent+'%"></i></div>'+
    '<div class="eg-map-meta"><span>Базовая защита</span><b>'+Math.round(Number(selected?.baseDefensePoints??selected?.defensePoints)||0)+'/100</b></div><div class="eg-map-meta"><span>Временное укрепление</span><b>'+(fortificationActive?"+"+Math.round(Number(selected?.fortificationBonus)||0)+" · "+fortificationRemaining:"Не активно")+'</b></div><div class="eg-map-meta"><span>Общая защита</span><b>'+Math.round(Number(selected?.defensePoints)||0)+'/100</b></div><div class="eg-map-meta"><span>Доход района за 24 часа</span><b>'+money(dailyTreasury)+'</b></div><div class="eg-warning">'+escapeHtml(reason)+'</div>'+button+'</section>'+attackersPanel+defendersPanel;
  }
  function render(){
   if(destroyed||!rootNode)return;
   if(mode==="ipo"){
    rootNode.innerHTML='<div class="eg-shell"><div class="eg-heading"><div><small>АКЦИИ И БОНУСЫ</small><h2>Перерождение · IPO</h2><p>Постоянные бонусы и акции корпорации.</p></div></div>'+renderIpo()+renderModal()+'</div>';
    return;
   }
   if(cloudMode()&&!cloudSnapshot()){
    rootNode.innerHTML='<section class="eg-card"><h3>Кланы Telegram</h3>'+(clanCloud.getError()?
     '<p>Сервер кланов недоступен. Данные не загружены.</p><button data-clan-retry>Повторить</button>':'<p role="status">Загружаем кланы…</p>')+'</section>';
    return;
   }
   const connection='<div class="clanConnection">'+(!cloudMode()?"Локальная игра · кланы с ИИ, без сетевого обмена":!clanCloud.isConnected()?'Нет связи · сохранённые данные <button data-clan-retry>Обновить</button>':cloudSnapshot().unlocked?"Telegram · общий сервер":"Для вступления и создания постройте первый этаж")+'</div>';
   const progress=services.getProgress?.()||{},built=Number(progress.built)||0;
   const holding=getHolding(),isMember=!!holding;
   if(mode==="clan"){
    const clanTabs=isMember?[["overview","Обзор"],["members","Участники"],["districts","Территории"],["activity","Лига и активность"]]:[];
    const clanBar=isMember?'<div class="eg-tabbar eg-clan-subtabs">'+clanTabs.map(([id,label])=>'<button type="button" data-eg-clan-tab="'+id+'" class="'+(clanSubTab===id?"active":"")+'">'+label+'</button>').join("")+'</div>':"";
    const overviewOrMap=!isMember?"":clanSubTab==="districts"?renderMap():clanSubTab==="overview"?renderHolding():"";
    const clanContent=!isMember?renderVisitor():clanSubTab==="members"?renderMembers():clanSubTab==="activity"?renderActivity():overviewOrMap;
    rootNode.innerHTML='<div class="eg-shell eg-clan-shell"><div class="eg-heading"><div><small>КОРПОРАТИВНЫЕ СОЮЗЫ · МЕГАПОЛИС</small><h2>Клан</h2><p>Развивайте общую экономику, усиливайте команду и контролируйте районы города.</p></div><span class="eg-season">'+built+'/5 ЭТАЖЕЙ</span></div>'+connection+clanBar+clanContent+renderModal()+'</div>';
    return;
   }
   const tabs=[["ipo","IPO · Перерождение"],["clan","Клан"]];
   const tabBar=tabs.map(([id,label])=>'<button type="button" data-eg-tab="'+id+'" class="'+(activeTab===id?"active":"")+'">'+label+'</button>').join("");
   const clanTabs=isMember?[["overview","Обзор"],["members","Участники"],["districts","Территории"],["activity","Лига и активность"]]:[];
   const clanBar=isMember?'<div class="eg-tabbar eg-clan-subtabs">'+clanTabs.map(([id,label])=>'<button type="button" data-eg-clan-tab="'+id+'" class="'+(clanSubTab===id?"active":"")+'">'+label+'</button>').join("")+'</div>':"";
   const overviewOrMap=!isMember?"":clanSubTab==="districts"?renderMap():clanSubTab==="overview"?renderHolding():"";
   const clanContent=!isMember?renderVisitor():clanSubTab==="members"?renderMembers():clanSubTab==="activity"?renderActivity():overviewOrMap;
   const content=activeTab==="ipo"?renderIpo():clanBar+clanContent;
   rootNode.innerHTML='<div class="eg-shell"><div class="eg-heading"><div><small>ENDGAME · КОРПОРАТИВНАЯ ЭВОЛЮЦИЯ</small><h2>Империя акционеров</h2><p>Проводите IPO отдельно, а клан развивайте вместе с участниками и захватывайте районы.</p></div><span class="eg-season">'+built+'/5 ЭТАЖЕЙ</span></div><div class="eg-tabbar">'+tabBar+'</div>'+connection+content+renderModal()+'</div>';
  }
  async function handleClick(event){
   const target=event.target;
   if(target.closest("[data-clan-retry]")){
    try{await clanCloud.refresh(true);}catch(error){cloudError(error);}
    render();return;
   }
   const visitor=target.closest("[data-eg-visitor-tab]");if(visitor){visitorTab=visitor.dataset.egVisitorTab;render();return;}
   const filter=target.closest("[data-eg-filter]");if(filter){searchFilter=filter.dataset.egFilter;render();return;}
   const cancel=target.closest("[data-eg-cancel]");if(cancel){pendingModal=null;render();return;}
   const confirm=target.closest("[data-eg-confirm]");if(confirm&&pendingModal){
    const action=pendingModal.action;pendingModal=null;render();
    try{await action?.();}catch(error){console.error("Clan action failed",error);cloudError(error);}
    render();return;
   }
   const backdrop=target.matches?.("[data-eg-modal-backdrop]")?target:null;if(backdrop){pendingModal=null;render();return;}
   const tab=target.closest("[data-eg-tab]");if(tab){activeTab=tab.dataset.egTab;render();return;}
   const clanTab=target.closest("[data-eg-clan-tab]");if(clanTab){clanSubTab=clanTab.dataset.egClanTab;activeTab="clan";render();return;}
   const district=target.closest("[data-eg-district]");if(district){map.selectDistrict(district.dataset.egDistrict);activeTab="clan";clanSubTab="districts";render();return;}
   const perk=target.closest("[data-eg-perk]");if(perk){ipo.buyPerk(perk.dataset.egPerk);render();return;}
   const ipoButton=target.closest("[data-eg-ipo]");if(ipoButton){
    const status=ipo.getStatus();
    if(status.paused){notify(ipo.PAUSED_MESSAGE);render();return;}
    if(status.ready)confirmAction("Провести IPO?","Начать цикл с "+money(status.preview.startCapital)+" на этаже 01 и получить +"+stars(status.preview.stars)+"? Текущие этажи, мебель, деньги, команда и развитие будут сброшены. Отменить IPO нельзя.",()=>{ipo.perform();activeTab="ipo";},"Провести IPO",true);
    return;
   }
   const join=target.closest("[data-eg-join]");if(join){
    try{
     const result=await cloudAction("join",{clanId:join.dataset.egJoin},()=>clans.join(join.dataset.egJoin));
     if(result?.ok===false)resultMessage(result,"Не удалось вступить в клан");
     else{clanSubTab="overview";}
    }catch(error){cloudError(error);}
    render();return;
   }
   const apply=target.closest("[data-eg-apply]");if(apply){
    try{
     const result=await cloudAction("request_join",{clanId:apply.dataset.egApply},()=>clans.requestJoin(apply.dataset.egApply));
     if(result?.ok===false)resultMessage(result,"Не удалось отправить заявку");
     else notify("Заявка на вступление отправлена");
    }catch(error){cloudError(error);}
    render();return;
   }
   const leave=target.closest("[data-eg-leave]");if(leave){
    confirmAction("Покинуть клан?",getHolding()?.members?.length===1?"Вы последний участник. Клан будет расформирован, казна и владения утрачены.":"После выхода вы потеряете доступ к общей казне, клановым бонусам и участию в территориальных операциях.",async()=>{
     const result=await cloudAction("leave",{},()=>clans.leave());
     if(result?.ok===false)resultMessage(result);else{clanSubTab="overview";notify("Вы покинули клан");}
    },"Покинуть клан",true);return;
   }
   const quickDonate=target.closest("[data-eg-quick-donate]");if(quickDonate){
    const value=Number(quickDonate.dataset.egQuickDonate)||10000;
    confirmAction("Внести "+money(value)+" в казну?","Сумма будет списана с личного баланса и зачислена в общую казну клана.",async()=>{
     const result=await cloudAction("donate",{amount:value},()=>clans.donate(value));
     if(result?.ok===false)resultMessage(result,"Не удалось внести средства");
     else notify("Взнос зачислен в общую казну");
    },"Внести средства");return;
   }
   const copy=target.closest("[data-eg-copy-invite]");if(copy){
    const holding=getHolding();if(!holding)return;
    const url=new URL(root.location?.href||"https://t.me/");
    url.searchParams.set("clan",holding.id);
    const text=url.toString();
    const copied=()=>notify("Ссылка на клан скопирована");
    if(root.navigator?.clipboard?.writeText)root.navigator.clipboard.writeText(text).then(copied).catch(()=>notify("Не удалось скопировать ссылку"));
    else{
     const input=root.document.createElement("textarea");input.value=text;root.document.body.appendChild(input);input.select();
     const success=root.document.execCommand?.("copy");input.remove();notify(success?"Ссылка на клан скопирована":"Копирование недоступно в этом браузере");
    }
    return;
   }
   const acceptInvite=target.closest("[data-eg-accept-invite]");if(acceptInvite){
    try{
     const result=await cloudAction("respond_invitation",{invitationId:acceptInvite.dataset.egAcceptInvite,accept:true},()=>clans.acceptInvitation(acceptInvite.dataset.egAcceptInvite));
     if(result?.ok===false)resultMessage(result,"Приглашение не удалось принять");
     else{visitorTab="catalog";clanSubTab="overview";notify("Приглашение принято");}
    }catch(error){cloudError(error);}
    render();return;
   }
   const declineInvite=target.closest("[data-eg-decline-invite]");if(declineInvite){
    try{
     const result=await cloudAction("respond_invitation",{invitationId:declineInvite.dataset.egDeclineInvite,accept:false},()=>clans.declineInvitation(declineInvite.dataset.egDeclineInvite));
     if(result?.ok===false)resultMessage(result,"Не удалось отклонить приглашение");
    }catch(error){cloudError(error);}
    render();return;
   }
   const approve=target.closest("[data-eg-approve]");if(approve){
    try{
     const result=await cloudAction("review_application",{applicationId:approve.dataset.egApprove,decision:"approve"},()=>clans.approveApplication(approve.dataset.egApprove));
     if(result?.ok===false)resultMessage(result,"Не удалось одобрить заявку");else notify("Игрок принят в клан");
    }catch(error){cloudError(error);}
    render();return;
   }
   const reject=target.closest("[data-eg-reject]");if(reject){
    try{
     const result=await cloudAction("review_application",{applicationId:reject.dataset.egReject,decision:"reject"},()=>clans.rejectApplication(reject.dataset.egReject));
     if(result?.ok===false)resultMessage(result,"Не удалось отклонить заявку");else notify("Заявка отклонена");
    }catch(error){cloudError(error);}
    render();return;
   }
   const roleSave=target.closest("[data-eg-role-save]");if(roleSave){
    const memberId=roleSave.dataset.egRoleSave,select=rootNode.querySelector('[data-eg-role-select="'+memberId+'"]');
    try{
     const result=await cloudAction("set_role",{targetPlayerId:memberId,role:select?.value||"shareholder"},()=>clans.setRole(memberId,select?.value||"shareholder"));
     if(result?.ok===false)resultMessage(result,"Не удалось изменить роль участника");else notify("Роль участника обновлена");
    }catch(error){cloudError(error);}
    render();return;
   }
   const inviteForm=target.closest("[data-eg-invite-player]");
   if(inviteForm)return;
   const transfer=target.closest("[data-eg-transfer]");if(transfer){
    const member=(getHolding()?.members||[]).find(m=>String(m.id)===String(transfer.dataset.egTransfer));
    confirmAction("Передать главенство?","Участник "+(member?.username||"перейдёт")+" станет главой клана. Вы получите роль офицера.",async()=>{
     const result=await cloudAction("transfer_leadership",{targetPlayerId:transfer.dataset.egTransfer},()=>clans.transferLeadership(transfer.dataset.egTransfer));
     if(result?.ok===false)resultMessage(result);else notify("Руководство кланом передано");
    },"Передать руководство",true);return;
   }
   const kick=target.closest("[data-eg-kick]");if(kick){
    const member=(getHolding()?.members||[]).find(m=>String(m.id)===String(kick.dataset.egKick));
    confirmAction("Исключить участника?","Участник "+(member?.username||"будет")+" удалён из состава клана.",async()=>{
     const result=await cloudAction("remove_member",{targetPlayerId:kick.dataset.egKick},()=>clans.removeMember(kick.dataset.egKick));
     if(result?.ok===false)resultMessage(result);else notify("Участник исключён из клана");
    },"Исключить",true);return;
   }
   const promote=target.closest("[data-eg-promote]");if(promote){
    try{
     const result=await cloudAction("set_role",{targetPlayerId:promote.dataset.egPromote,role:"vice"},()=>clans.setRole(promote.dataset.egPromote,"vice"));
     if(result?.ok===false)resultMessage(result);
    }catch(error){cloudError(error);}
    render();return;
   }
   const contribute=target.closest("[data-eg-contribute]");if(contribute){
    try{
     const result=await cloudAction("contribute",{territoryId:contribute.dataset.egContribute});
     if(result?.captured)notify("Район захвачен! Казна получила $3 500 и клан получил +500 XP.");
     else notify("Вклад принят сервером: +"+(result?.points||0)+" очков влияния/защиты.");
    }catch(error){cloudError(error);}
    render();return;
   }
   const attack=target.closest("[data-eg-attack]");if(attack){
    const result=services.endgameStartDistrictBattle?.(attack.dataset.egAttack);if(result===false)render();return;
   }
   const fortify=target.closest("[data-eg-fortify]");if(fortify){
    try{
     const result=await cloudAction("fortify",{territoryId:fortify.dataset.egFortify},()=>map.fortify(fortify.dataset.egFortify));
     if(result?.ok===false)resultMessage(result,"Не удалось укрепить район");
     else notify("Оборона укреплена за счёт общей казны");
    }catch(error){cloudError(error);}
    render();return;
   }
  }
  async function handleSubmit(event){
   const form=event.target;if(!(form instanceof root.HTMLFormElement))return;
   event.preventDefault();
   const formData=new root.FormData(form);
   if(form.id==="egCreateHoldingForm"){
    const payload={
     name:formData.get("name"),tag:formData.get("tag"),description:formData.get("description"),
     emblem:formData.get("emblem"),color:formData.get("color"),entryType:formData.get("entryType"),
     minElo:formData.get("minElo"),minPrestige:formData.get("minPrestige"),minLevel:formData.get("minLevel")
    };
    try{
     const result=await cloudAction("create",payload,()=>clans.createHolding(payload));
     if(result?.ok===false)resultMessage(result,"Проверьте название, тег и параметры регистрации");
     else{clanSubTab="overview";visitorTab="catalog";notify("Клан основан");}
    }catch(error){cloudError(error);}
    render();return;
   }
   if(form.id==="egClanSettingsForm"){
    const isPresident=clans.getMember?.(getHolding())?.role==="president";
    const payload={
     description:formData.get("description"),entryType:isPresident?formData.get("entryType"):undefined,
     minElo:isPresident?formData.get("minElo"):undefined,
     minPrestige:isPresident?formData.get("minPrestige"):undefined,
     minLevel:isPresident?formData.get("minLevel"):undefined,
     emblem:formData.get("emblem"),color:formData.get("color")
    };
    try{
     const result=await cloudAction("update_settings",payload,()=>clans.updateSettings(payload));
     if(result?.ok===false)resultMessage(result,"Не удалось сохранить настройки");else notify("Настройки клана сохранены");
    }catch(error){cloudError(error);}
    render();return;
   }
   if(form.id==="egRequirementsForm"){
    const payload={minElo:formData.get("minElo"),minPrestige:formData.get("minPrestige")};
    try{
     const result=await cloudAction("update_settings",payload,()=>clans.updateRequirements(payload));
     if(result?.ok===false)notify("Изменять требования может только глава клана");else notify("Требования к вступлению сохранены");
    }catch(error){cloudError(error);}
    render();return;
   }
   if(form.id==="egSearchForm"){searchQuery=String(formData.get("query")||"");render();return;}
   if(form.id==="egDonateForm"){
    try{
     const result=await cloudAction("donate",{amount:formData.get("amount")},()=>clans.donate(formData.get("amount")));
     if(result?.ok===false)resultMessage(result,"Минимальный взнос — $100");else notify("Взнос зачислен в общую казну");
    }catch(error){cloudError(error);}
    render();return;
   }
   if(form.id==="egChatForm"){
    try{
     const result=await cloudAction("chat",{message:formData.get("message")},()=>clans.sendChat(formData.get("message")));
     if(result?.ok===false)notify("Не удалось отправить сообщение");
    }catch(error){cloudError(error);}
    render();return;
   }
   if(form.id==="egClanInviteForm"){
    try{
     const result=await cloudAction("invite",{targetPlayerId:formData.get("targetPlayerId")});
     if(result?.ok===false)resultMessage(result,"Не удалось отправить приглашение");
     else notify("Приглашение отправлено");
    }catch(error){cloudError(error);}
    render();return;
   }
  }
  rootNode?.addEventListener("click",handleClick);
  rootNode?.addEventListener("submit",handleSubmit);
  rootNode?.addEventListener("input",markDraft);
  return {editing,dismissModal(){pendingModal=null;},render,renderIpo,renderHolding,renderMap,renderMembers,renderActivity,setTab(tab){if(mode==="ipo"){activeTab="ipo";}else if(mode==="clan"){activeTab="clan";clanSubTab=["members","districts","activity"].includes(tab)?tab:"overview";}else if(tab==="ipo"){activeTab="ipo";}else if(["holding","clan","overview"].includes(tab)){activeTab="clan";clanSubTab="overview";}else if(["members","activity","map","districts"].includes(tab)){activeTab="clan";clanSubTab=tab==="map"?"districts":tab;}render();},destroy(){destroyed=true;rootNode?.removeEventListener("input",markDraft);rootNode?.removeEventListener("click",handleClick);rootNode?.removeEventListener("submit",handleSubmit);}};
 }
 return {create};
});