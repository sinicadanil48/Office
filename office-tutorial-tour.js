/* Interactive Guided Tour / Spotlight controller for Corporate Skyscraper.
   Single source of truth for tour steps, icon SVGs, real-time action sync,
   legacy save migration, honest locked-tab messaging, and cleanup. */
(function (root) {
  "use strict";

  const ICONS = {
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v2h-5a3 3 0 0 0 0 6h5v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M15 12h6v3h-6a1.5 1.5 0 0 1 0-3Z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
    spark: '<path d="M12 3v3m0 12v3M3 12h3m12 0h3M6.3 6.3l2.1 2.1m7.2 7.2 2.1 2.1m0-11.4-2.1 2.1M8.4 15.6l-2.1 2.1"/><circle cx="12" cy="12" r="3"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
    lift: '<path d="M7 10l3-3 3 3m-3-3v10m7-3-3 3-3-3m3 3V7"/><rect x="3" y="3" width="18" height="18" rx="3"/>',
    build: '<path d="M4 20v-8l8-6 8 6v8H4Z"/><path d="M9 20v-5h6v5"/>',
    move: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3m-6 12 3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>',
    sell: '<path d="M12 3v18M16 7.5c0-1.9-1.8-3-4-3s-4 1.1-4 3 1.4 2.5 4 3 4 1.1 4 3-1.8 3-4 3-4-1.1-4-3"/>',
    deal: '<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8Z"/>',
    team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 2.9-5 6-5s5.4 1.8 6 5"/><circle cx="17.5" cy="9" r="2.4"/><path d="M15.5 14.3c2.5.2 4.3 1.8 5 4.7"/>',
    desk: '<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M8 20h8M12 16v4"/>',
    tasks: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.4-6 7-6s6.2 2 7 6"/>',
    gift: '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v7h14v-7M12 9v11m0-11C10 5 6.5 5 6.5 7.2S10 9 12 9Zm0 0c2-4 5.5-4 5.5-1.8S14 9 12 9Z"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4c0 3 1.5 5 3.5 5M17 6h3c0 3-1.5 5-3.5 5M12 14v4m-4 2h8"/>',
    tower: '<path d="M5 21V9l7-5 7 5v12M3 21h18M9 12h2m2 0h2m-6 4h2m2 0h2"/>',
    map: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6h7M6 8.5v7m12-7v7M8.5 18h7"/>',
    vip: '<path d="M12 3l8 6-8 12L4 9l8-6Z"/><path d="M4 9h16"/>',
    city: '<path d="M3 21h18M5 21V8l5-3v16m4 0V4l5 2v15M7 11h1m8-2h1m-1 4h1m-1 4h1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M6 6l1.4 1.4m9.2 9.2L18 18m0-12-1.4 1.4M7.4 16.6 6 18"/>',
    arch: '<path d="M12 3l9 4.5-9 4.5-9-4.5L12 3Z"/><path d="M3 12l9 4.5 9-4.5M3 16.5L12 21l9-4.5"/>',
    battle: '<path d="M14.5 4l5.5 5.5-9.5 9.5L5 13.5 14.5 4Z"/><path d="M3 21l4-4M14 9l1 1"/>',
    ipo: '<path d="M3 18h18M5 14l5-5 4 3 5-6m-4 0h4v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2m0 14v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M3 12h2m14 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/>'
  };

  function iconMarkup(name) {
    const d = ICONS[name] || ICONS.spark;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  }

  // Single source of truth for the entire interactive guided tour.
  // Covers only active live tabs, HUD parameters, and honest lock states.
  const TOUR_STEPS = [
    {
      id: "hud-balance",
      category: "Верхний HUD",
      title: "Баланс корпорации",
      description: "Текущие деньги на строительство, найм, апгрейды и открытие новых этапов. Зарабатывайте сделками, пассивным доходом офиса и контрактами.",
      icon: "wallet",
      targetSelector: '[data-tour="hud-balance"], #balance',
      openAction: { page: "floor" },
      placement: "bottom"
    },
    {
      id: "hud-income",
      category: "Верхний HUD",
      title: "Прибыль в секунду",
      description: "Чистый пассивный поток от всех рабочих мест, улучшений и бонусов. Чем выше этот показатель, тем быстрее растёт ваш капитал.",
      icon: "trend",
      targetSelector: '[data-tour="hud-income"], #income',
      openAction: { page: "floor" },
      placement: "bottom"
    },
    {
      id: "hud-prestige",
      category: "Верхний HUD",
      title: "Престиж компании",
      description: "Звёзды престижа открывают рейтинг директоров и повышают статус корпорации. Его дают отделы, переговорные, сисадмин и развитие этажей.",
      icon: "star",
      targetSelector: '[data-tour="hud-prestige"], #prestige',
      openAction: { page: "floor" },
      placement: "bottom"
    },
    {
      id: "hud-comfort",
      category: "Верхний HUD",
      title: "Уют, сеты и бонус %",
      description: "Нажмите на эту строку, чтобы увидеть уют этажа, собранные сеты (до 3) и общий бонус дохода от среды и переговорных.",
      icon: "spark",
      targetSelector: '[data-tour="hud-comfort"], #hudSynergyLine',
      openAction: { page: "floor" },
      placement: "bottom"
    },
    {
      id: "office-deal",
      category: "Офис",
      title: "Кликер «КЛИКАЙ!» и улучшения",
      description: "Нажимайте «КЛИКАЙ!», чтобы получать быстрый доход за энергию. Кнопка «↑» рядом открывает прокачку силы, крита и батареи сделок.",
      icon: "deal",
      targetSelector: '[data-tour="office-deal"], #dealTap',
      openAction: { page: "floor" },
      placement: "top"
    },
    {
      id: "office-build",
      category: "Офис",
      title: "Строительство и IT-столы",
      description: "Откройте «Строить», выберите «Персонал» и поставьте IT-стол — сотрудник выйдет на работу автоматически. Следите, чтобы контур был зелёным и оставался проход.",
      icon: "build",
      targetSelector: '[data-tour="office-build"], #openShop',
      openAction: { page: "floor" },
      placement: "top"
    },
    {
      id: "office-move",
      category: "Офис",
      title: "Перемещение мебели",
      description: "Режим «Переместить» позволяет перестроить этаж без продажи. Удобно освобождать проходы к кофемашинам, дверям и столу сисадмина.",
      icon: "move",
      targetSelector: '[data-tour="office-move"], #moveBtn',
      openAction: { page: "floor" },
      placement: "top"
    },
    {
      id: "office-sell",
      category: "Офис",
      title: "Продажа объектов",
      description: "Если предмет мешает или вы меняете планировку, включите «Продать» и нажмите на объект на этаже. Часть стоимости вернётся на баланс.",
      icon: "sell",
      targetSelector: '[data-tour="office-sell"], #quickSell',
      openAction: { page: "floor" },
      placement: "top"
    },
    {
      id: "office-lift",
      category: "Офис",
      title: "Гараж, этажи и лифт",
      description: "Вы начинаете в гараже 5×5. После покупки Этажа 01 используйте лифт, чтобы переключаться между уровнями башни.",
      icon: "lift",
      targetSelector: '[data-tour="office-lift"], #buildingFloorSwitcher, #officeLift',
      openAction: { page: "floor" },
      placement: "bottom",
      fallbackNote: "После покупки Этажа 01 здесь появится кнопка лифта для перехода между этажами."
    },
    {
      id: "team-open",
      category: "Команда",
      title: "Панель «Команда»",
      description: "Здесь собраны все ваши сотрудники по отделам, поиск и сортировка. Обучайте персонал и следите за статусами на каждом этаже.",
      icon: "team",
      targetSelector: '[data-tour="team-controls"], #officeQuickPanel .office-team-controls',
      openAction: { page: "floor", team: true },
      placement: "bottom"
    },
    {
      id: "team-focus",
      category: "Команда",
      title: "Переход «К столу» и роли",
      description: "Кнопка «К столу» откроет нужный этаж и наведёт камеру на работника. Сисадмин чинит ПК, а ресепшен, менеджер и переговорная обслуживают клиентов.",
      icon: "desk",
      targetSelector: '[data-tour="team-list"], #officeQuickPanel .employee-quick-list',
      openAction: { page: "floor", team: true },
      placement: "top"
    },
    {
      id: "tasks-offers",
      category: "Задания и контракты",
      title: "Задания и контракты",
      description: "Принимайте контракты в разделе «Предложения». Когда таймер закончится, забирайте награду в разделе «Мои задания» — это дополнительный доход к офису.",
      icon: "tasks",
      targetSelector: '[data-tour="tasks-offers"], #businessOffers, #page-tasks',
      openAction: { page: "tasks", jump: "businessOffers" },
      placement: "top"
    },
    {
      id: "player-tier",
      category: "Игрок",
      title: "Уровень офиса и статус",
      description: "Повышение уровня офиса даёт постоянный множитель дохода всей корпорации. Физические этажи строятся отдельно в карточке выше.",
      icon: "user",
      targetSelector: '[data-tour="player-tier"], #officeExpansion',
      openAction: { page: "office" },
      placement: "top"
    },
    {
      id: "player-daily",
      category: "Игрок",
      title: "Ежедневная награда и ELO",
      description: "В «Личном деле» видны место в рейтинге, боевой ELO и кнопка ежедневного бонуса. Забирайте награду раз в день, чтобы растить серию.",
      icon: "gift",
      targetSelector: '[data-tour="player-daily"], #playerDailyBonus, #playerOverview',
      openAction: { page: "office" },
      placement: "bottom"
    },
    {
      id: "player-achievements",
      category: "Игрок",
      title: "Достижения и кампания",
      description: "Забирайте награды за достижения и открывайте «Путь к бизнес-империи», чтобы видеть ближайшую цель развития.",
      icon: "trophy",
      targetSelector: '[data-tour="player-achievements"], #playerAchievements, #directorAcademy',
      openAction: { page: "office" },
      placement: "top"
    },
    {
      id: "player-floor-buy",
      category: "Игрок",
      title: "Покупка следующего этажа",
      description: "Когда накопите средства и откроете узел этапа III, покупайте Этаж 01 прямо здесь. Башня вырастет и заменит гараж.",
      icon: "tower",
      targetSelector: '[data-tour="player-floor-buy"], #buildingFloorPurchaseCard',
      openAction: { page: "office" },
      placement: "top"
    },
    {
      id: "dev-stage3",
      category: "Карта развития",
      title: "Этап III · «Маленький офис»",
      description: "Это ключевая цель старта: после открытия этапа II купите узел «Маленький офис», чтобы переехать из гаража на полноценный этаж 01.",
      icon: "map",
      targetSelector: '[data-tour="dev-stage3"], #devMapNodes [data-dev-node="stage3"], #devMapDetail',
      openAction: { page: "development", node: "stage3" },
      placement: "top"
    },
    {
      id: "dev-stage5",
      category: "Карта развития",
      title: "Специализации и VIP-клиенты",
      description: "На этапе V выберите направление: IT, медиа, агентство, торговля или инвестиции. После двух контрактов станет доступен узел VIP-предложений.",
      icon: "vip",
      targetSelector: '[data-tour="dev-stage5"], #devMapNodes [data-dev-node="stage5"], #devMapDetail',
      openAction: { page: "development", node: "stage5" },
      placement: "top"
    },
    {
      id: "city-overview",
      category: "Город",
      title: "Город, парк и время суток",
      description: "В «Городе» осматривайте свой небоскрёб и парк снаружи. Переключатель «День / Вечер» меняет освещение всего делового квартала.",
      icon: "city",
      targetSelector: '[data-tour="city-dock"], #towerOverviewUI .city-dock, #towerOverviewNavButton',
      openAction: { city: true },
      placement: "top"
    },
    {
      id: "city-style",
      category: "Город",
      title: "Архитектура башни",
      description: "После постройки Этажа 01 нажмите «Стиль», чтобы выбрать один из 5 архитектурных образов фасада, короны и внутренней отделки этажей.",
      icon: "arch",
      targetSelector: '[data-tour="city-style"], #towerCustomizationOpen, #towerOverviewUI .city-dock',
      openAction: { city: true },
      placement: "top",
      fallbackNote: "Кнопка «Стиль» появится здесь после постройки Этажа 01."
    },
    {
      id: "battle-arena",
      category: "Бой",
      title: "Битва небоскрёбов и ELO",
      description: "Арена открывает тренировки с ИИ и рейтинговые PvP-матчи с 3D-превью вашей башни. ELO начисляется в лиговых боях.",
      icon: "battle",
      targetSelector: '[data-tour="battle-actions"], #tbBattlePracticeButton, [data-open-battle]',
      openAction: { battle: true },
      placement: "top",
      isLocked: function () {
        return typeof root.towerBattleCanFightFromFloor === "function" ? !root.towerBattleCanFightFromFloor() : false;
      },
      lockedNote: "Честный замок: «Бой» откроется после переезда из гаража на Этаж 01."
    },
    {
      id: "ipo-overview",
      category: "Финал и рост",
      title: "IPO и перерождение",
      description: "На высоком этапе развития можно провести IPO и перезапустить корпорацию с постоянными бонусами. Перед стартом проверьте, что сохранится.",
      icon: "ipo",
      targetSelector: '[data-tour="ipo-panel"], #officeEndgameIpo, #page-ipo',
      openAction: { page: "ipo" },
      placement: "bottom"
    },
    {
      id: "offline-income",
      category: "Финал и рост",
      title: "Офлайн-доход",
      description: "Даже когда игра закрыта, ваш офис продолжает приносить часть прибыли. При возврате откроется окно расчёта, где можно забрать накопленное.",
      icon: "clock",
      targetSelector: '[data-tour="hud-income"], #income',
      openAction: { page: "floor" },
      placement: "bottom"
    },
    {
      id: "top-settings",
      category: "Ещё",
      title: "Рейтинг, настройки и обзор",
      description: "В меню «Ещё» находятся «Рейтинг» и «Настройки» (звук, анимации, облачное сохранение). Там же и в «Игроке» можно в любой момент повторить этот обзор.",
      icon: "settings",
      targetSelector: '[data-tour="nav-more"], #navMoreButton',
      openAction: { page: "floor" },
      placement: "top"
    },
    {
      id: "clan-soon",
      category: "Ещё",
      title: "Кланы · скоро откроется",
      description: "Раздел кланов пока закрыт и находится в разработке. Здесь появятся совместные районы и командные цели корпораций.",
      icon: "lock",
      targetSelector: '[data-tour="nav-clan"], .nav-more-link[data-page="clan"], #navMoreButton',
      openAction: { page: "floor", openMoreMenu: true },
      placement: "top",
      isLocked: function () { return true; },
      lockedNote: "Раздел честно закрыт: «В разработке · скоро»."
    }
  ];

  const STORAGE_PREFIX = "office_tutorial_progress_v2:";
  const LEGACY_PREFIX = "office_tutorial_pending:";

  function safeStorageGet(key) {
    try { return root.localStorage?.getItem(key) ?? null; } catch { return null; }
  }
  function safeStorageSet(key, val) {
    try { root.localStorage?.setItem(key, val); } catch { /* ignore quota */ }
  }
  function safeStorageRemove(key) {
    try { root.localStorage?.removeItem(key); } catch { /* ignore */ }
  }

  function playerKey() {
    return String(root.__officeTutorialPlayerId || root.__officeIntroBridge?.getPlayerId?.() || "");
  }
  function storageKey() {
    return STORAGE_PREFIX + playerKey();
  }
  function legacyKey() {
    return LEGACY_PREFIX + playerKey();
  }

  function loadProgress() {
    const raw = safeStorageGet(storageKey());
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds.filter(x => typeof x === "string") : [],
            lastStepId: typeof parsed.lastStepId === "string" ? parsed.lastStepId : TOUR_STEPS[0].id,
            dismissed: !!parsed.dismissed,
            updatedAt: Number(parsed.updatedAt) || Date.now()
          };
        }
      } catch { /* migrate below */ }
    }
    // Safe migration from legacy office_tutorial_pending:<playerId>
    const legacy = safeStorageGet(legacyKey());
    return {
      completedIds: [],
      lastStepId: TOUR_STEPS[0].id,
      dismissed: legacy === null ? false : false,
      migratedLegacyPending: legacy !== null,
      updatedAt: Date.now()
    };
  }

  function saveProgress(data) {
    state.progress = {
      completedIds: [...new Set(data.completedIds || [])],
      lastStepId: data.lastStepId || TOUR_STEPS[0].id,
      dismissed: !!data.dismissed,
      updatedAt: Date.now()
    };
    safeStorageSet(storageKey(), JSON.stringify(state.progress));
  }

  const state = {
    open: false,
    tocOpen: false,
    index: 0,
    queued: false,
    progress: loadProgress(),
    timers: new Set(),
    rafId: 0,
    resizeObserver: null,
    listenersBound: false,
    rootEl: null,
    els: {},
    activeTarget: null
  };

  function scheduleTimer(fn, delay) {
    const id = root.setTimeout(() => {
      state.timers.delete(id);
      fn();
    }, delay);
    state.timers.add(id);
    return id;
  }

  function clearTimers() {
    for (const id of state.timers) root.clearTimeout(id);
    state.timers.clear();
    if (state.rafId && typeof root.cancelAnimationFrame === "function") {
      root.cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function renderIconElement(container, iconNameOrUrl, altText) {
    container.replaceChildren();
    if (typeof iconNameOrUrl === "string" && /^(\.\/|\/|https?:|data:image\/)/.test(iconNameOrUrl)) {
      const img = document.createElement("img");
      img.src = iconNameOrUrl;
      img.alt = altText || "";
      img.referrerPolicy = "no-referrer";
      img.onerror = function () {
        img.onerror = null;
        container.innerHTML = iconMarkup("spark");
      };
      container.appendChild(img);
      return;
    }
    container.innerHTML = iconMarkup(iconNameOrUrl);
  }

  function ensureDOM() {
    if (state.rootEl && state.rootEl.isConnected) return state.rootEl;
    const doc = root.document;
    const wrap = doc.createElement("div");
    wrap.id = "officeTourRoot";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "false");
    wrap.setAttribute("aria-label", "Интерактивный гид-тур по игре");
    wrap.innerHTML =
      '<div class="tour-scrim" data-tour-scrim="top"></div>' +
      '<div class="tour-scrim" data-tour-scrim="bottom"></div>' +
      '<div class="tour-scrim" data-tour-scrim="left"></div>' +
      '<div class="tour-scrim" data-tour-scrim="right"></div>' +
      '<div class="tour-scrim tour-scrim-full" data-tour-scrim="full"></div>' +
      '<div class="tour-spotlight" id="officeTourSpotlight" aria-hidden="true"></div>' +
      '<section class="tour-card is-centered" id="officeTourCard" aria-live="polite">' +
        '<div class="tour-head">' +
          '<div class="tour-meta">' +
            '<div class="tour-meta-row">' +
              '<span class="tour-section" id="officeTourSection"></span>' +
              '<span class="tour-sep" aria-hidden="true">·</span>' +
              '<span class="tour-counter" id="officeTourCounter">1 / ' + TOUR_STEPS.length + "</span>" +
            "</div>" +
            '<div class="tour-progress" id="officeTourProgress" role="progressbar" aria-valuemin="0" aria-valuemax="' + TOUR_STEPS.length + '" aria-valuenow="1"><i id="officeTourProgressFill"></i></div>' +
          "</div>" +
          '<button type="button" class="tour-close" id="officeTourClose" aria-label="Закрыть обучение">×</button>' +
        "</div>" +
        '<div class="tour-body" id="officeTourBody">' +
          '<div class="tour-icon" id="officeTourIcon" aria-hidden="true"></div>' +
          '<div class="tour-copy">' +
            '<h2 class="tour-title" id="officeTourTitle"></h2>' +
            '<p class="tour-desc" id="officeTourDesc"></p>' +
            '<p class="tour-note" id="officeTourNote" hidden></p>' +
          "</div>" +
        "</div>" +
        '<div class="tour-toc" id="officeTourToc" role="list" aria-label="Оглавление обучения"></div>' +
        '<div class="tour-actions">' +
          '<button type="button" class="tour-btn tour-btn-toc" id="officeTourTocBtn">Оглавление</button>' +
          '<button type="button" class="tour-btn" id="officeTourPrev">Назад</button>' +
          '<button type="button" class="tour-btn tour-btn-next" id="officeTourNext">Далее</button>' +
        "</div>" +
      "</section>";
    doc.body.appendChild(wrap);
    state.rootEl = wrap;
    state.els = {
      scrimTop: wrap.querySelector('[data-tour-scrim="top"]'),
      scrimBottom: wrap.querySelector('[data-tour-scrim="bottom"]'),
      scrimLeft: wrap.querySelector('[data-tour-scrim="left"]'),
      scrimRight: wrap.querySelector('[data-tour-scrim="right"]'),
      scrimFull: wrap.querySelector('[data-tour-scrim="full"]'),
      spotlight: wrap.querySelector("#officeTourSpotlight"),
      card: wrap.querySelector("#officeTourCard"),
      section: wrap.querySelector("#officeTourSection"),
      counter: wrap.querySelector("#officeTourCounter"),
      progress: wrap.querySelector("#officeTourProgress"),
      progressFill: wrap.querySelector("#officeTourProgressFill"),
      close: wrap.querySelector("#officeTourClose"),
      body: wrap.querySelector("#officeTourBody"),
      icon: wrap.querySelector("#officeTourIcon"),
      title: wrap.querySelector("#officeTourTitle"),
      desc: wrap.querySelector("#officeTourDesc"),
      note: wrap.querySelector("#officeTourNote"),
      toc: wrap.querySelector("#officeTourToc"),
      tocBtn: wrap.querySelector("#officeTourTocBtn"),
      prev: wrap.querySelector("#officeTourPrev"),
      next: wrap.querySelector("#officeTourNext")
    };

    state.els.close.addEventListener("click", () => closeTour(true));
    state.els.prev.addEventListener("click", prevStep);
    state.els.next.addEventListener("click", nextStep);
    state.els.tocBtn.addEventListener("click", toggleToc);
    state.els.toc.addEventListener("click", e => {
      const btn = e.target.closest("[data-tour-jump]");
      if (!btn) return;
      const idx = Number(btn.dataset.tourJump);
      if (Number.isInteger(idx) && idx >= 0 && idx < TOUR_STEPS.length) {
        state.tocOpen = false;
        showStep(idx);
      }
    });
    for (const key of ["scrimTop", "scrimBottom", "scrimLeft", "scrimRight", "scrimFull"]) {
      state.els[key].addEventListener("click", () => {
        if (state.tocOpen) {
          state.tocOpen = false;
          renderCardOnly();
        }
      });
    }
    return wrap;
  }

  function isVisible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return false;
    const cs = root.getComputedStyle ? root.getComputedStyle(el) : null;
    if (cs && (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0)) return false;
    return true;
  }

  function resolveTarget(step) {
    if (!step || !step.targetSelector) return null;
    const parts = step.targetSelector.split(",").map(s => s.trim()).filter(Boolean);
    for (const sel of parts) {
      let el = null;
      try { el = root.document.querySelector(sel); } catch { continue; }
      if (el && isVisible(el)) return el;
    }
    return null;
  }

  function isStepLocked(step) {
    return typeof step?.isLocked === "function" ? !!step.isLocked() : false;
  }

  function runOpenAction(step) {
    const action = step?.openAction || {};
    const doc = root.document;

    // Always close temporary drawers/menus from previous step first
    const moreMenu = doc.getElementById("navMoreMenu");
    const moreBtn = doc.getElementById("navMoreButton");
    if (!action.openMoreMenu && moreMenu?.classList.contains("show")) {
      moreMenu.classList.remove("show");
      moreBtn?.setAttribute("aria-expanded", "false");
    }
    const quickPanel = doc.getElementById("officeQuickPanel");
    if (!action.team && quickPanel?.classList.contains("show")) {
      quickPanel.classList.remove("show");
    }
    doc.getElementById("upgradeCard")?.classList.remove("show");
    doc.getElementById("shop")?.classList.remove("open");
    doc.getElementById("dealPanel")?.close?.();

    const battleRoot = doc.getElementById("towerBattleMode");
    if (action.battle) {
      const unlocked = !isStepLocked(step);
      if (unlocked && !battleRoot?.classList.contains("show")) {
        root.__officeTutorialNavigate?.({ page: "battle" });
      } else if (!unlocked && battleRoot?.classList.contains("show")) {
        root.closeTowerBattleMode?.();
      } else if (!unlocked) {
        root.__officeTutorialNavigate?.({ page: "floor" });
      }
      return;
    }

    if (battleRoot?.classList.contains("show")) {
      root.closeTowerBattleMode?.();
    }

    if (action.city) {
      if (typeof root.openTowerOverview === "function") {
        root.openTowerOverview();
      } else {
        root.__officeTutorialNavigate?.({ page: "floor", city: true });
      }
      return;
    }

    if (typeof root.__officeTutorialNavigate === "function") {
      const route = { page: action.page || "floor" };
      if (action.team) route.team = true;
      if (action.node) route.node = action.node;
      if (action.category) route.category = action.category;
      if (action.openShop) route.openShop = true;
      root.__officeTutorialNavigate(route);
    } else if (typeof root.go === "function" && action.page) {
      root.go(action.page);
    }

    if (action.openMoreMenu && moreMenu) {
      moreMenu.classList.add("show");
      moreBtn?.setAttribute("aria-expanded", "true");
    }
  }

  function applySpotlightAndPosition(step) {
    if (!state.open || !state.els.card) return;
    const vw = root.innerWidth || 390;
    const vh = root.innerHeight || 844;
    const target = resolveTarget(step);
    state.activeTarget = target;

    const { scrimTop, scrimBottom, scrimLeft, scrimRight, scrimFull, spotlight, card } = state.els;
    const locked = isStepLocked(step);
    const noteEl = state.els.note;
    if (locked && step.lockedNote) {
      noteEl.textContent = step.lockedNote;
      noteEl.hidden = false;
    } else if (!target && step.fallbackNote) {
      noteEl.textContent = step.fallbackNote;
      noteEl.hidden = false;
    } else {
      noteEl.textContent = "";
      noteEl.hidden = true;
    }

    if (!target || state.tocOpen) {
      scrimFull.style.display = "block";
      scrimTop.style.display = scrimBottom.style.display = scrimLeft.style.display = scrimRight.style.display = "none";
      spotlight.classList.remove("is-visible");
      card.classList.remove("is-top", "is-bottom");
      card.classList.add("is-centered");
      return;
    }

    const cs = root.getComputedStyle ? root.getComputedStyle(target) : null;
    const isFixed = cs?.position === "fixed" || !!target.closest("#topHud,#floorActions,.bottom-nav,#navMoreMenu,#towerOverviewUI .city-dock");
    if (!isFixed && typeof target.scrollIntoView === "function") {
      try { target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" }); } catch { /* ignore */ }
    }

    const raw = target.getBoundingClientRect();
    const pad = 6;
    const left = Math.max(2, Math.round(raw.left - pad));
    const top = Math.max(2, Math.round(raw.top - pad));
    const right = Math.min(vw - 2, Math.round(raw.right + pad));
    const bottom = Math.min(vh - 2, Math.round(raw.bottom + pad));
    const width = Math.max(0, right - left);
    const height = Math.max(0, bottom - top);

    if (width < 8 || height < 8) {
      scrimFull.style.display = "block";
      scrimTop.style.display = scrimBottom.style.display = scrimLeft.style.display = scrimRight.style.display = "none";
      spotlight.classList.remove("is-visible");
      card.classList.remove("is-top", "is-bottom");
      card.classList.add("is-centered");
      return;
    }

    scrimFull.style.display = "none";
    scrimTop.style.display = scrimBottom.style.display = scrimLeft.style.display = scrimRight.style.display = "block";
    scrimTop.style.cssText = `display:block;top:0;left:0;right:0;height:${top}px`;
    scrimBottom.style.cssText = `display:block;top:${bottom}px;left:0;right:0;bottom:0`;
    scrimLeft.style.cssText = `display:block;top:${top}px;left:0;width:${left}px;height:${height}px`;
    scrimRight.style.cssText = `display:block;top:${top}px;left:${right}px;right:0;height:${height}px`;

    spotlight.style.transform = `translate3d(${left}px,${top}px,0)`;
    spotlight.style.width = width + "px";
    spotlight.style.height = height + "px";
    spotlight.classList.add("is-visible");

    // Pick placement avoiding overlap with the highlighted rectangle
    const targetMidY = top + height / 2;
    let placement = step.placement || (targetMidY > vh * 0.48 ? "top" : "bottom");
    if (placement === "top" && top < 210 && vh - bottom > top) placement = "bottom";
    if (placement === "bottom" && vh - bottom < 210 && top > vh - bottom) placement = "top";
    card.classList.remove("is-centered", "is-top", "is-bottom");
    card.classList.add(placement === "top" ? "is-top" : "is-bottom");
  }

  function renderToc() {
    const done = new Set(state.progress.completedIds);
    const groups = new Map();
    TOUR_STEPS.forEach((step, idx) => {
      if (!groups.has(step.category)) groups.set(step.category, []);
      groups.get(step.category).push({ step, idx });
    });
    const parts = [];
    for (const [cat, items] of groups.entries()) {
      parts.push('<div class="tour-toc-group">' + escapeText(cat) + "</div>");
      for (const { step, idx } of items) {
        const locked = isStepLocked(step);
        const cls = ["tour-toc-item"];
        if (idx === state.index) cls.push("is-active");
        if (locked) cls.push("is-locked");
        const badge = done.has(step.id) ? "✓" : locked ? "🔒" : String(idx + 1);
        parts.push(
          '<button type="button" role="listitem" class="' + cls.join(" ") + '" data-tour-jump="' + idx + '">' +
            "<span>" + escapeText(step.title) + "</span>" +
            '<span class="tour-toc-status">' + badge + "</span>" +
          "</button>"
        );
      }
    }
    state.els.toc.innerHTML = parts.join("");
  }

  function escapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function renderCardOnly() {
    const step = TOUR_STEPS[state.index];
    if (!step) return;
    const total = TOUR_STEPS.length;
    const num = state.index + 1;
    const pct = Math.max(0, Math.min(100, (num / total) * 100));

    state.els.section.textContent = step.category;
    state.els.counter.textContent = num + " / " + total;
    state.els.progress.setAttribute("aria-valuemax", String(total));
    state.els.progress.setAttribute("aria-valuenow", String(num));
    state.els.progress.setAttribute("aria-valuetext", "Шаг " + num + " из " + total);
    state.els.progressFill.style.width = pct + "%";

    renderIconElement(state.els.icon, step.icon, step.title);
    state.els.title.textContent = step.title;
    state.els.desc.textContent = step.description;

    state.els.body.classList.toggle("is-hidden", state.tocOpen);
    state.els.toc.classList.toggle("is-open", state.tocOpen);
    state.els.tocBtn.textContent = state.tocOpen ? "К шагу" : "Оглавление";
    if (state.tocOpen) renderToc();

    state.els.prev.disabled = state.index === 0;
    state.els.next.textContent = state.index >= total - 1 ? "Готово" : "Далее";

    applySpotlightAndPosition(step);
  }

  function scheduleReposition() {
    if (!state.open || state.rafId) return;
    if (typeof root.requestAnimationFrame === "function") {
      state.rafId = root.requestAnimationFrame(() => {
        state.rafId = 0;
        if (state.open) applySpotlightAndPosition(TOUR_STEPS[state.index]);
      });
    } else {
      applySpotlightAndPosition(TOUR_STEPS[state.index]);
    }
  }

  function bindGlobalListeners() {
    if (state.listenersBound) return;
    state.listenersBound = true;
    root.addEventListener("resize", scheduleReposition, { passive: true });
    root.addEventListener("scroll", scheduleReposition, true);
    root.document.addEventListener("keydown", onKeyDown);
    if (typeof root.ResizeObserver === "function") {
      state.resizeObserver = new root.ResizeObserver(scheduleReposition);
      state.resizeObserver.observe(root.document.documentElement);
    }
  }

  function unbindGlobalListeners() {
    if (!state.listenersBound) return;
    state.listenersBound = false;
    root.removeEventListener("resize", scheduleReposition);
    root.removeEventListener("scroll", scheduleReposition, true);
    root.document.removeEventListener("keydown", onKeyDown);
    state.resizeObserver?.disconnect();
    state.resizeObserver = null;
  }

  function onKeyDown(e) {
    if (!state.open) return;
    if (e.key === "Escape") closeTour(true);
    else if (e.key === "ArrowRight") nextStep();
    else if (e.key === "ArrowLeft") prevStep();
  }

  function markCompleted(stepId) {
    if (!stepId || !TOUR_STEPS.some(s => s.id === stepId)) return false;
    if (!state.progress.completedIds.includes(stepId)) {
      saveProgress({
        ...state.progress,
        completedIds: [...state.progress.completedIds, stepId]
      });
      if (state.open && state.tocOpen) renderToc();
    }
    return true;
  }

  function showStep(index) {
    const safeIdx = Math.max(0, Math.min(TOUR_STEPS.length - 1, Number(index) || 0));
    state.index = safeIdx;
    state.open = true;
    ensureDOM();
    state.rootEl.classList.add("is-open");
    root.document.body.classList.add("office-tutorial-active");
    bindGlobalListeners();

    const step = TOUR_STEPS[safeIdx];
    saveProgress({
      ...state.progress,
      lastStepId: step.id
    });

    runOpenAction(step);
    renderCardOnly();
    // Re-measure after layout / panel transitions finish
    scheduleTimer(() => { if (state.open && state.index === safeIdx) applySpotlightAndPosition(step); }, 120);
    scheduleTimer(() => { if (state.open && state.index === safeIdx) applySpotlightAndPosition(step); }, 320);
  }

  function nextStep() {
    const current = TOUR_STEPS[state.index];
    if (current) markCompleted(current.id);
    if (state.index >= TOUR_STEPS.length - 1) {
      closeTour(true);
    } else {
      state.tocOpen = false;
      showStep(state.index + 1);
    }
  }

  function prevStep() {
    if (state.index > 0) {
      state.tocOpen = false;
      showStep(state.index - 1);
    }
  }

  function toggleToc() {
    state.tocOpen = !state.tocOpen;
    renderCardOnly();
  }

  function closeTour(markDismissed) {
    state.open = false;
    state.tocOpen = false;
    state.activeTarget = null;
    clearTimers();
    unbindGlobalListeners();
    if (state.rootEl) state.rootEl.classList.remove("is-open");
    root.document.body.classList.remove("office-tutorial-active");
    root.document.querySelectorAll(".office-tutorial-focus").forEach(el => el.classList.remove("office-tutorial-focus"));
    if (markDismissed) {
      saveProgress({ ...state.progress, dismissed: true });
      safeStorageRemove(legacyKey());
    }
  }

  function startTour(options) {
    options = options || {};
    if(starter.active)finishStarter(true);
    state.progress = loadProgress();
    state.tocOpen = !!options.openToc;
    let idx = 0;
    if (typeof options.stepId === "string") {
      const found = TOUR_STEPS.findIndex(s => s.id === options.stepId);
      if (found >= 0) idx = found;
    } else if (Number.isInteger(options.index)) {
      idx = options.index;
    } else if (options.resume && state.progress.lastStepId) {
      const found = TOUR_STEPS.findIndex(s => s.id === state.progress.lastStepId);
      if (found >= 0) idx = found;
    }
    showStep(idx);
  }

  // Real-time action sync: clicking real game controls marks matching tour steps complete
  function bindActionSync() {
    const doc = root.document;
    doc.addEventListener("click", event => {
      if(starter.active)queueStarter();
      const t = event.target;
      if (!t || !t.closest) return;
      if (t.closest("#dealTap")) markCompleted("office-deal");
      if (t.closest("#openShop")) markCompleted("office-build");
      if (t.closest("#previewAccept")) markCompleted("office-build");
      if (t.closest("#moveBtn")) markCompleted("office-move");
      if (t.closest("#quickSell")) markCompleted("office-sell");
      if (t.closest("#hudSynergyLine")) markCompleted("hud-comfort");
      if (t.closest("[data-quick-employee]")) markCompleted("team-open");
      if (t.closest("[data-focus-staff]")) markCompleted("team-focus");
      if (t.closest('[data-page="tasks"], #businessOffers [data-business-accept]')) markCompleted("tasks-offers");
      if (t.closest("#expandOfficeBtn")) markCompleted("player-tier");
      if (t.closest("#playerDailyBonus, [data-quick-daily]")) markCompleted("player-daily");
      if (t.closest("#playerAchievements, [data-quick-achievements]")) markCompleted("player-achievements");
      if (t.closest("#buildingFloorPurchase")) markCompleted("player-floor-buy");
      if (t.closest('[data-dev-node="stage3"]')) markCompleted("dev-stage3");
      if (t.closest('[data-dev-node="stage5"], [data-dev-node="vip_deals"]')) markCompleted("dev-stage5");
      if (t.closest("#towerOverviewNavButton")) markCompleted("city-overview");
      if (t.closest("#towerCustomizationOpen")) markCompleted("city-style");
      if (t.closest("#tbBattlePracticeButton, #tbBattleFindButton")) markCompleted("battle-arena");
      if (t.closest("[data-quick-ipo]")) markCompleted("ipo-overview");
      if (t.closest("#claimOffline")) markCompleted("offline-income");
      if (t.closest('[data-page="top"], [data-page="settings"]')) markCompleted("top-settings");
    }, true);

    root.addEventListener("office:tour-sync", event => {
      const id = event?.detail?.stepId;
      if (id) markCompleted(id);
    });
  }

  // First launch is action-led, not a 26-card tour. The full tour remains available on demand.
  const STARTER_COPY = { label:"БЫСТРЫЙ СТАРТ", skip:"Пропустить", build:"Строить", play:"Играть", goal:"К целям", steps:[
      ["Первое рабочее место","Открой строительство, выбери IT-стол и подтверди зелёный контур."],
      ["Заработай первые деньги","Нажми «КЛИКАЙ!» три раза. Стол приносит доход сам."],
      ["Расширь команду","Поставь ещё один IT-стол. В гараже первый ремонт каждого ПК бесплатный."],
      ["Офис уже работает!","Дальше выполняй цели развития. Остальные подсказки появятся, когда понадобятся."]
  ]};
  const starter={active:false,el:null,taps:0,phase:"practice",timer:0,focus:null};
  const starterKey=()=> "office_starter_intro_v1:"+playerKey();
  function starterCopy(){return STARTER_COPY;}
  const starterText=value=>root.OfficeI18n?.text?.(value)??value;
  function starterClearFocus(){if(starter.focus){starter.focus.classList.remove("office-starter-focus");starter.focus=null;}}
  function persistStarter(){safeStorageSet(starterKey(),JSON.stringify({taps:starter.taps,phase:starter.phase}));}
  function finishStarter(dismiss=true){
    starter.active=false;root.clearTimeout(starter.timer);starter.timer=0;starterClearFocus();
    if(starter.el)starter.el.hidden=true;
    if(dismiss){saveProgress({...state.progress,dismissed:true});safeStorageRemove(legacyKey());}
  }
  function handoffStarter(resume=false){
    // Confirmed second desk closes the practical coach and opens the original 25-step guide.
    starter.phase="full";persistStarter();finishStarter(false);
    startTour(resume?{resume:true}:{index:0});
  }
  function ensureStarter(){
    if(starter.el?.isConnected)return starter.el;
    const doc=root.document,el=doc.createElement("section");el.id="officeStarterCoach";el.hidden=true;el.setAttribute("role","region");el.setAttribute("translate","no");
    el.innerHTML='<header><span id="officeStarterLabel"></span><span id="officeStarterCounter"></span><button id="officeStarterSkip" type="button"></button></header><div class="starter-progress"><i id="officeStarterProgress"></i></div><h2 id="officeStarterTitle"></h2><p id="officeStarterBody" aria-live="polite"></p><footer><button id="officeStarterMain" type="button"></button><button id="officeStarterGoal" type="button" hidden></button></footer>';
    doc.body.appendChild(el);starter.el=el;
    el.querySelector("#officeStarterSkip").addEventListener("click",()=>finishStarter(true));
    el.querySelector("#officeStarterMain").addEventListener("click",()=>{
      const c=root.__officeStarterContext?.();if(!c||!starter.active)return;
      const i=root.OfficeStarterPolicy.starterStep(c.desks,starter.taps);
      if(i===3){finishStarter(true);return;}
      if(i===0||i===2){root.__officeTutorialNavigate?.({page:"floor",openShop:true,category:"personnel"});queueStarter();}
    });
    el.querySelector("#officeStarterGoal").addEventListener("click",()=>{finishStarter(true);root.__officeTutorialNavigate?.({page:"development"});});
    return el;
  }
  function renderStarter(){
    if(!starter.active)return;
    const ctx=root.__officeStarterContext?.(),policy=root.OfficeStarterPolicy,doc=root.document;
    if(!ctx||!policy||!ctx.ready){if(starter.el)starter.el.hidden=true;return;}
    if(ctx.viewing){starterClearFocus();if(starter.el)starter.el.hidden=true;return;}
    if(ctx.towerFloors>0||ctx.tier>0){finishStarter(true);return;}
    if(ctx.desks>=2){handoffStarter();return;}
    const idx=policy.starterStep(ctx.desks,starter.taps),copy=starterCopy(),el=ensureStarter();
    const shop=doc.getElementById("shop")?.classList.contains("open"),preview=doc.getElementById("buildPreviewBar")?.classList.contains("show");
    const modal=!!doc.querySelector("dialog[open], #offlineModal.show, #entranceGate.show, #upgradeCard.show, #officeQuickPanel.show, #devModal.show, #navMoreMenu.show");
    starterClearFocus();
    // Never force a different page or obscure the catalogue, green placement preview, or dialogs.
    el.hidden=!ctx.floorActive||ctx.viewing||!!shop||!!preview||modal||doc.hidden||doc.body.classList.contains("office-intro-playing");
    if(ctx.floorActive&&!ctx.viewing&&!modal&&!doc.hidden){
      const target=shop&&[0,2].includes(idx)?doc.querySelector('#shop .item[data-type="desk"]:not(.category-hidden)'):
        preview&&[0,2].includes(idx)?doc.getElementById("previewAccept"):
        !el.hidden&&idx===1?doc.getElementById("dealTap"):!el.hidden&&[0,2].includes(idx)?doc.getElementById("openShop"):null;
      if(target&&isVisible(target)){starter.focus=target;target.classList.add("office-starter-focus");}
    }
    const [title,desc]=copy.steps[idx],n=idx+1;
    el.querySelector("#officeStarterLabel").textContent=starterText(copy.label);
    el.querySelector("#officeStarterCounter").textContent=n+"/4";
    el.querySelector("#officeStarterProgress").style.width=(n*25)+"%";
    el.querySelector("#officeStarterSkip").textContent=starterText(copy.skip);
    el.querySelector("#officeStarterSkip").hidden=idx===3;
    el.querySelector("#officeStarterTitle").textContent=starterText(title);
    el.querySelector("#officeStarterBody").textContent=starterText(desc)+(idx===1?" ("+starter.taps+"/3)":"");
    const main=el.querySelector("#officeStarterMain"),goal=el.querySelector("#officeStarterGoal");
    main.hidden=idx===1;main.textContent=starterText(idx===3?copy.play:copy.build);goal.hidden=idx!==3;goal.textContent=starterText(copy.goal);
  }
  function queueStarter(){
    if(!starter.active)return;
    root.clearTimeout(starter.timer);starter.timer=root.setTimeout(()=>{starter.timer=0;renderStarter();},80);
  }
  function startStarter(){
    const ctx=root.__officeStarterContext?.();
    if(!ctx||!root.OfficeStarterPolicy){startTour({index:0});return;}
    if(ctx.tier>0||ctx.towerFloors>0){finishStarter(true);return;}
    if(starter.active){queueStarter();return;}
    state.progress=loadProgress();
    try{const saved=JSON.parse(safeStorageGet(starterKey())||"{}");starter.taps=Math.max(0,Math.min(3,Number(saved.taps)||0));starter.phase=saved.phase==="full"?"full":"practice";}catch{starter.taps=0;starter.phase="practice";}
    if(starter.phase==="full"){handoffStarter(true);return;}
    starter.active=true;renderStarter();
  }
  root.__officeStarterProgress=function(kind){
    if(!starter.active)return;
    if(kind==="deal"){starter.taps=Math.min(3,starter.taps+1);persistStarter();}
    if(kind==="desk"&&Number(root.__officeStarterContext?.()?.desks)>=2){handoffStarter();return;}
    queueStarter();
  };
  function tryAutoStart() {
    if (state.queued || state.open || starter.active || root.__officeIntroCompleted !== true || root.__officePlayerReady !== true) return;
    if (!playerKey() || root.document.body.classList.contains("office-intro-playing") || root.document.hidden) return;
    if (!safeStorageGet(legacyKey())) return;
    state.queued = true;
    const goStart = () => {
      state.queued = false;
      if (state.open || starter.active || root.__officeIntroCompleted !== true || root.__officePlayerReady !== true) return;
      if (!safeStorageGet(legacyKey()) || root.document.hidden) return;
      startStarter();
    };
    if (typeof root.requestAnimationFrame === "function") {
      root.requestAnimationFrame(() => root.requestAnimationFrame(goStart));
    } else {
      scheduleTimer(goStart, 16);
    }
  }

  function destroy() {
    finishStarter(false);
    closeTour(false);
    if (state.rootEl?.parentNode) state.rootEl.parentNode.removeChild(state.rootEl);
    state.rootEl = null;
    state.els = {};
  }

  // Wire backwards-compatible globals used across index.html
  root.__officeTutorialTour = {
    steps: TOUR_STEPS,
    icons: ICONS,
    renderIcon: iconMarkup,
    start: startTour,
    replay: () => startTour({ index: 0 }),
    openToc: () => startTour({ openToc: true, resume: true }),
    goTo: idxOrId => {
      const idx = typeof idxOrId === "string" ? TOUR_STEPS.findIndex(s => s.id === idxOrId) : Number(idxOrId);
      if (idx >= 0 && idx < TOUR_STEPS.length) showStep(idx);
    },
    next: nextStep,
    prev: prevStep,
    skip: () => closeTour(true),
    destroy,
    markCompleted,
    getState: () => ({
      open: state.open,
      tocOpen: state.tocOpen,
      index: state.index,
      step: TOUR_STEPS[state.index] || null,
      progress: { ...state.progress, completedIds: [...state.progress.completedIds] }
    })
  };

  root.__officeTutorialReplay = function () { startTour({ index: 0 }); };
  root.__officeTutorialOpenToc = function () { startTour({ openToc: true, resume: true }); };
  root.__officeTutorialTryStart = tryAutoStart;
  root.__officeTutorialStart = tryAutoStart;
  root.__officeTutorialReset = function () { finishStarter(false);safeStorageRemove(starterKey());closeTour(false); };
  root.__officeTutorialOnEmployeeOpen = function () { markCompleted("team-open"); };
  root.__officeTutorialHasDesk = function () { return !!(root.__officeTutorialLayout?.() || false); };
  root.__officeTutorialSetContext = function (player, hasDesk) {
    root.__officeTutorialPlayerId = String(player || "");
    root.__officeTutorialLayout = () => !!hasDesk();
    finishStarter(false);state.progress = loadProgress();
    tryAutoStart();
  };

  const pageCoachCopy = {
    floor: ["ТВОЙ ОФИС", "Стройте мебель по зелёному контуру, собирайте доход и используйте «Сделку»."],
    office: ["ИГРОК", "Здесь уровень офиса, достижения, ежедневный бонус, покупка этажей и повтор обзора."],
    development: ["КАРТА РАЗВИТИЯ", "Открывайте этапы по порядку. Этап III откроет «Маленький офис», этап V — специализации."],
    tasks: ["ЗАДАНИЯ И КОНТРАКТЫ", "Принимайте предложения и забирайте готовые награды в разделе «Мои задания»."],
    top: ["РЕЙТИНГ", "Сравнивайте компании по престижу, боевому ELO и перерождениям."],
    settings: ["НАСТРОЙКИ", "Звук, анимации, диагностика и синхронизация сохранения."],
    battle: ["БИТВА НЕБОСКРЁБОВ", "Тренируйтесь с ИИ или участвуйте в рейтинговых PvP-боях на ELO."]
  };
  let pageCoachTimer = 0;
  root.__officeShowPageCoach = function (page) {
    if(starter.active){queueStarter();return;}
    if (state.open) return;
    const item = pageCoachCopy[page];
    if (!item) return;
    const key = "office_page_intro:" + (playerKey() || "local") + ":" + page;
    if (safeStorageGet(key) === "1") return;
    safeStorageSet(key, "1");
    let coach = root.document.getElementById("officePageCoach");
    if (!coach) {
      coach = root.document.createElement("div");
      coach.id = "officePageCoach";
      coach.innerHTML = '<div class="page-coach-copy"><b></b><span></span></div><button type="button">Понятно</button>';
      root.document.body.appendChild(coach);
      coach.querySelector("button").addEventListener("click", () => coach.classList.remove("show"));
    }
    coach.querySelector(".page-coach-copy b").textContent = item[0];
    coach.querySelector(".page-coach-copy span").textContent = item[1];
    coach.classList.add("show");
    root.clearTimeout(pageCoachTimer);
    pageCoachTimer = root.setTimeout(() => coach.classList.remove("show"), 5500);
  };

  if (root.document && root.document.readyState !== "loading") {
    bindActionSync();
  } else if (root.document) {
    root.document.addEventListener("DOMContentLoaded", bindActionSync, { once: true });
  }
  root.addEventListener("office:language",()=>{if(starter.active)queueStarter();});
  root.document?.addEventListener("visibilitychange", () => {
    if (!root.document.hidden){if(starter.active)queueStarter();else tryAutoStart();}
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
