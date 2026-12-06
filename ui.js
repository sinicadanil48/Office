import {STAFF_TYPES,EQUIPMENT} from "./gameState.js";
const money=n=>"$"+Math.floor(n).toLocaleString("en-US");
const pct=n=>Math.round(n)+"%";
export class GameUI {
  constructor(game,audio,scene){
    this.game=game;this.audio=audio;this.scene=scene;this.panel=document.querySelector("#panel-backdrop");this.content=document.querySelector("#panel-content");this.modal=document.querySelector("#modal-backdrop");
    this.bind();this.render();
  }
  bind(){
    document.addEventListener("click",e=>{
      const b=e.target.closest("[data-action],[data-tab]");if(!b)return;
      if(b.dataset.tab){this.openTab(b.dataset.tab);return}
      const a=b.dataset.action;if(!a)return;this.audio.click();
      const actions={
        "close-panel":()=>this.closePanel(),"close-modal":()=>this.closeModal(),
        "settings":()=>this.settings(),"floor-up":()=>this.changeFloor(1),"floor-down":()=>this.changeFloor(-1),
        "camera-reset":()=>this.scene.resetCamera(),"quick-upgrade":()=>this.quickUpgrade(),
        "achievements":()=>this.openTab("achievements"),"daily":()=>this.daily()
      };
      actions[a]?.();
      const id=b.dataset.id;
      if(a==="hire")this.hire(b.dataset.type);
      if(a==="buy-equipment")this.buyEquipment(b.dataset.key);
      if(a==="open-floor")this.openFloor(Number(b.dataset.direction));
      if(a==="select-floor")this.selectFloor(Number(id));
      if(a==="boost-worker")this.boostWorker(id,b.dataset.method||"coffee");
      if(a==="start-contract")this.startContract();
      if(a==="claim-contract")this.claimContract();
      if(a==="claim-achievement")this.claimAchievement(id);
      if(a==="event-action")this.eventAction();
      if(a==="share")this.share();
      if(a==="prestige")this.prestige();
      if(a==="toggle-sound"){this.audio.toggle();this.renderModalSettings()}
      if(a==="event-outage")this.startEvent("outage");
      if(a==="event-party")this.startEvent("party");
      if(a==="event-audit")this.startEvent("audit");
    });
    this.panel.addEventListener("click",e=>{if(e.target===this.panel)this.closePanel()});
    this.modal.addEventListener("click",e=>{if(e.target===this.modal)this.closeModal()});
  }
  render(){
    const d=this.game.data;const moneyEl=document.querySelector("#money");moneyEl.textContent=money(d.money);
    document.querySelector("#income").textContent="+"+money(this.game.incomePerSecond())+"/сек";
    document.querySelector("#level").textContent="LVL "+d.level;
    const goal=this.game.xpForNext();document.querySelector("#xp").textContent=Math.floor(d.xp)+" XP";document.querySelector("#xpgoal").textContent=goal+" XP";
    document.querySelector("#xpbar").style.width=Math.min(100,d.xp/goal*100)+"%";
    document.querySelector("#director").textContent=d.user.name;
    const av=document.querySelector("#avatar");if(d.user.photo){av.style.backgroundImage=`url("${d.user.photo}")`;av.textContent=""}else{av.style.backgroundImage="";av.textContent=(d.user.name||"D").slice(0,1).toUpperCase()}
    document.querySelector("#floor-label").textContent=(this.game.floor?.name||"ОФИС")+" · "+this.game.floor.id+" ЭТАЖ";
    this.game.checkAchievements();const ach=d.achievements||[];document.querySelector("#ach-count").textContent=ach.filter(a=>a.claimed).length+"/"+ach.length;
    const dailyReady=Date.now()-d.lastDaily>=86400000;document.querySelector("#daily-state").textContent=dailyReady?"ЗАБРАТЬ":"ПОЛУЧЕНО";
    document.querySelector("#contract-dot").style.display=d.contract?.completed?"block":"none";
    if(this.activeTab&&this.panel.classList.contains("open"))this.renderPanel(this.activeTab);
  }
  openTab(tab){this.activeTab=tab;document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));this.panel.classList.add("open");this.renderPanel(tab)}
  closePanel(){this.panel.classList.remove("open")}
  closeModal(){this.modal.classList.remove("open")}
  showModal(html){document.querySelector("#modal-content").innerHTML=html;this.modal.classList.add("open")}
  toast(message,warn=false){const el=document.createElement("div");el.className="toast"+(warn?" warn":"");el.textContent=message;document.querySelector("#toasts").append(el);setTimeout(()=>el.remove(),2600)}
  renderPanel(tab){
    const titles={floors:"Этажи",staff:"Команда",equipment:"Оборудование",contracts:"Проекты",social:"Компания",achievements:"Достижения"};
    document.querySelector("#panel-title").textContent=titles[tab]||"Управление";
    document.querySelector("#panel-kicker").textContent=tab==="staff"?"ЛЮДИ — ГЛАВНЫЙ АКТИВ":"УПРАВЛЕНИЕ КОМПАНИЕЙ";
    const renderers={floors:()=>this.floors(),staff:()=>this.staff(),equipment:()=>this.equipment(),contracts:()=>this.contracts(),social:()=>this.social(),achievements:()=>this.achievements()};
    this.content.innerHTML=renderers[tab]?.()||"";
  }
  floors(){
    const d=this.game.data;return `<p class="intro">Расширяй небоскрёб, открывай новые отделы и увеличивай рабочие места. Каждый новый этаж повышает потенциал компании.</p>
    <div class="section-label">ТВОИ ЭТАЖИ · ${d.floors.length}</div>${d.floors.slice().sort((a,b)=>b.id-a.id).map(f=>`<div class="card"><div class="symbol">${f.type==="server"?"▤":"▥"}</div><div class="copy"><b>${f.name}</b><small>${d.workers.filter(w=>w.floorId===f.id).length} сотрудников · ${f.id} этаж</small></div><button class="${f.id===d.selectedFloor?"secondary":"primary"}" data-action="select-floor" data-id="${f.id}">${f.id===d.selectedFloor?"Выбран":"Смотреть"}</button></div>`).join("")}
    <div class="section-label">РАСШИРЕНИЕ</div><div class="card"><div class="symbol gold">＋</div><div class="copy"><b>Построить этаж</b><small>Новый офис или расширение серверной</small></div><button class="primary" data-action="open-floor" data-direction="1"> ${money(900*Math.pow(1.75,Math.max(0,d.floors.length-1)))}</button></div>
    <div class="card"><div class="symbol">▤</div><div class="copy"><b>Углубить ЦОД</b><small>Дополнительная серверная инфраструктура</small></div><button class="secondary" data-action="open-floor" data-direction="-1">Открыть</button></div>`;
  }
  staff(){
    const workers=this.game.activeWorkers;return `<p class="intro">Сотрудники генерируют прибыль, но постепенно устают. Нажми на уставшего коллегу, чтобы взбодрить его и получить бонус.</p>
    <div class="section-label">СОТРУДНИКИ · ${this.game.data.workers.length}</div><div class="worker-list">${workers.length?workers.map(w=>{const s=STAFF_TYPES[w.type],lazy=w.energy<24;return `<div class="worker"><div class="face">${s.icon}</div><div class="worker-info"><b>${w.name} · ${s.name}</b><small class="status ${lazy?"lazy":""}">${lazy?"НУЖЕН ПЕРЕРЫВ":"В РАБОТЕ"}</small><div class="barline"><span>Энергия</span><div class="bar"><i class="${w.energy<30?"low":""}" style="width:${w.energy}%"></i></div><strong>${pct(w.energy)}</strong></div></div><button class="tiny" data-action="boost-worker" data-id="${w.id}">☕ +35</button></div>`}).join(""):`<div class="empty">На этом этаже пока нет сотрудников.<br>Найми первого специалиста ниже.</div>`}</div>
    <div class="section-label">НАЙМ ПЕРСОНАЛА</div><div class="option-grid">${Object.entries(STAFF_TYPES).map(([key,s])=>`<div class="option"><div class="option-top"><span>${s.icon}</span><b>${s.name}</b></div><p>${s.desc}<br>Доход: +$${s.base.toFixed(1)}/сек</p><div class="option-bottom"><span class="price">${money(s.cost)}</span><button class="primary" data-action="hire" data-type="${key}">Нанять</button></div></div>`).join("")}</div>`;
  }
  equipment(){
    return `<p class="intro">Инвестируй в инфраструктуру. Компьютеры и серверы увеличивают прибыль, а зоны комфорта помогают команде сохранять энергию.</p><div class="section-label">ОБОРУДОВАНИЕ · ${this.game.floor.name}</div><div class="option-grid">${Object.entries(EQUIPMENT).map(([key,s])=>{const count=this.game.floor.equipment[key]||0,cost=Math.floor(s.cost*Math.pow(1.75,count));return `<div class="option"><div class="option-top"><span>${s.icon}</span><b>${s.name}</b></div><p>${s.desc}</p><div class="option-bottom"><span class="shop-level">Ур. ${count}</span><button class="primary" data-action="buy-equipment" data-key="${key}">${money(cost)}</button></div></div>`}).join("")}</div>`;
  }
  contracts(){
    const c=this.game.data.contract,e=this.game.data.event;return `<p class="intro">Выполняй заказы, закрывай внеплановые задачи и получай крупные выплаты.</p>${e?`<div class="event ${e.kind==="danger"?"danger":""}"><small>СЛУЧАЙНОЕ СОБЫТИЕ</small><h3>${e.title}</h3><p>${e.desc}</p><div class="meta"><span>Прогресс</span><b>${e.progress}/${e.goal}</b></div><button class="primary" data-action="event-action">${e.type==="audit"?"Подготовить отчёт":"Выполнить действие"}</button></div>`:""}
    <div class="section-label">АКТИВНЫЙ КОНТРАКТ</div>${c?`<div class="contract"><div class="contract-head"><strong>${c.title}</strong><span class="reward">+${money(c.reward)}</span></div><p>${c.description}</p><div class="progress"><i style="width:${Math.min(100,c.progress/c.goal*100)}%"></i></div><div class="meta"><span>${Math.floor(c.progress)} / ${c.goal} очков</span><span>${c.completed?"ГОТОВО":"В РАБОТЕ"}</span></div>${c.completed?`<button class="primary" data-action="claim-contract">Забрать награду</button>`:""}</div>`:`<div class="card"><div class="symbol">◈</div><div class="copy"><b>Новый заказ</b><small>Собери очки работы и получи награду</small></div><button class="primary" data-action="start-contract">Начать</button></div>`}
    <div class="section-label">СОБЫТИЯ КОМПАНИИ</div><div class="option-grid"><div class="option"><div class="option-top"><span>⚡</span><b>Сбой серверов</b></div><p>Проверь серверную, награда $280</p><button class="secondary" data-action="event-outage">Запустить</button></div><div class="option"><div class="option-top"><span>🎉</span><b>Корпоратив</b></div><p>Доход x2 на 90 секунд</p><button class="secondary" data-action="event-party">Запустить</button></div><div class="option"><div class="option-top"><span>📋</span><b>Проверка</b></div><p>Подготовь отчёт, награда $220</p><button class="secondary" data-action="event-audit">Запустить</button></div></div>`;
  }
  social(){
    const d=this.game.data;return `<div class="social"><div class="social-logo">♧</div><h3>Твоя компания — твоя история</h3><p>Приглашай коллег и друзей в Office Empire через Telegram. Реферальная ссылка откроет игру в твоём боте, когда ты подключишь Mini App.</p><button class="primary" data-action="share">Пригласить коллегу</button></div><div class="section-label">СТАТИСТИКА КОМПАНИИ</div><div class="stats"><div><b>${d.workers.length}</b><small>СОТРУДНИКИ</small></div><div><b>${d.floors.length}</b><small>ЭТАЖИ</small></div><div><b>${d.contractsDone}</b><small>КОНТРАКТЫ</small></div></div><div class="section-label">ПРЕСТИЖ</div><div class="card"><div class="symbol gold">★</div><div class="copy"><b>Новая эпоха</b><small>Сброс развития ради постоянного бонуса +12% к доходу. Требуется уровень 10.</small></div><button class="primary" data-action="prestige" ${d.level<10?"disabled":""}>${d.level<10?"LVL 10":"Престиж"}</button></div><p class="intro">Глобальный рейтинг между игроками появится после подключения серверной части. Сейчас прогресс хранится на устройстве и в Telegram CloudStorage.</p>`;
  }
  achievements(){
    this.game.checkAchievements();return `<p class="intro">Выполняй условия и забирай награды за развитие компании.</p>${this.game.data.achievements.map(a=>`<div class="achievement ${a.ok?"unlocked":""}"><div class="medal">♛</div><div class="copy"><b>${a.name}</b><small>${a.ok?(a.claimed?"Награда получена":"Достижение открыто"):"Продолжай развивать компанию"}</small></div>${a.ok&&!a.claimed?`<button class="primary" data-action="claim-achievement" data-id="${a.id}">+${money(a.reward)}</button>`:`<span class="status">${a.claimed?"✓":"…"}</span>`}</div>`).join("")}`;
  }
  hire(type){const w=this.game.hire(type);if(!w){this.toast("Недостаточно средств",true);return}this.audio.success();this.scene.refreshFloors();this.toast(`${w.name} принят в команду`);this.render()}
  buyEquipment(key){if(!this.game.upgradeEquipment(key)){this.toast("Недостаточно средств",true);return}this.audio.success();this.toast("Оборудование улучшено");this.render()}
  openFloor(dir){if(!this.game.openFloor(dir)){this.toast("Недостаточно средств",true);return}this.scene.refreshFloors();this.audio.success();this.toast("Новый этаж построен");this.render()}
  selectFloor(id){this.game.selectFloor(id);this.scene.focusFloor(id);this.render()}
  changeFloor(dir){const ids=this.game.data.floors.map(f=>f.id).sort((a,b)=>a-b),i=ids.indexOf(this.game.data.selectedFloor),next=ids[Math.max(0,Math.min(ids.length-1,i+dir))];this.game.selectFloor(next);this.scene.focusFloor(next);this.render()}
  boostWorker(id,method){if(this.game.boostWorker(id,method)){this.audio.coin();this.toast("Коллега взбодрился · +$35");this.render()}}
  quickUpgrade(){const key="pc";if(this.game.upgradeEquipment(key)){this.audio.success();this.toast("Рабочая станция улучшена")}else this.toast("Не хватает денег на улучшение",true);this.render()}
  daily(){const r=this.game.claimDaily();if(!r){this.toast("Ежедневный бонус уже получен",true);return}this.audio.coin();this.toast(`Ежедневный бонус: +${money(r)}`);this.render()}
  startContract(){if(!this.game.startContract()){this.toast("Сначала заверши текущий заказ",true);return}this.audio.success();this.render()}
  claimContract(){if(this.game.claimContract()){this.audio.coin();this.toast("Контракт закрыт! Выплата получена");this.render()}}
  claimAchievement(id){if(this.game.claimAchievement(id)){this.audio.success();this.toast("Награда за достижение получена");this.render()}}
  startEvent(type){this.game.startEvent(type);this.audio.alert();this.toast(type==="party"?"Корпоратив! Доход x2 на 90 секунд":"Событие началось");this.render()}
  eventAction(){const done=this.game.eventAction();this.audio.success();this.toast(done?"Событие завершено!":"Действие выполнено");this.render()}
  share(){const tg=window.Telegram?.WebApp;const url=window.location.href;const text=encodeURIComponent("Построй свою офисную империю вместе со мной!");const link=`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${text}`;if(tg?.openTelegramLink)tg.openTelegramLink(link);else window.open(link,"_blank","noopener")}
  prestige(){if(!this.game.prestige()){this.toast("Нужен 10 уровень компании",true);return}this.scene.refreshFloors();this.toast("Престиж активирован · +12% к доходу");this.render()}
  settings(){this.showModal(`<div class="emblem">⚙</div><div class="modal-kicker">ПАРАМЕТРЫ</div><h2>Настройки игры</h2><div class="settings-row"><span>Звуковые эффекты</span><button class="switch" data-action="toggle-sound">${this.audio.enabled?"ВКЛ":"ВЫКЛ"}</button></div><div class="settings-row"><span>Сохранение</span><b>Автоматически</b></div><div class="settings-row"><span>Платформа</span><b>${window.Telegram?.WebApp?"Telegram":"Браузер"}</b></div><p>Прогресс сохраняется в localStorage. В Telegram он дополнительно синхронизируется с CloudStorage.</p>`)}
  renderModalSettings(){this.settings()}
}
