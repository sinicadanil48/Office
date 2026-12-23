(function (root) {
  "use strict";
  const paths = {
    back: 'M20 12H4m7-7-7 7 7 7',
    home: 'M3 20h18M5 20V9l7-5 7 5v11M8 20v-8h8v8m-8-4h8',
    tower: 'M3 21h18M6 21V5l12-3v19M10 8h4m-4 4h4m-4 4h4',
    overview: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m4-3 5-3 5 3-5 3z',
    park: 'M12 21v-8m-5 3a4 4 0 0 1-1-7 6 6 0 0 1 12 0 4 4 0 0 1-1 7zM6 21h12',
    evening: 'M20.5 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
    day: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm-5-10v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1',
    property: 'M3 20h18V9l-5-3v14m0-14-5 3v11m0-11H5v11m3-8h1m4 0h1m4 0h1',
    design: 'm2 8 10-5 10 5-10 5zm1 5 9 4.5 9-4.5M3 17l9 4.5 9-4.5'
  };
  const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[key] + '"/></svg>';
  function create({ close, choose, toggle, design, realEstate, investigation, investigationFloor, atlasEntrance }) {
    const ui = document.createElement('div');
    ui.id = 'towerOverviewUI';
    ui.innerHTML = `
      <header class="city-bar">
        <button id="towerOverviewClose" type="button"></button>
        <div class="city-name"><b id="towerOverviewHeading"></b><span id="towerOverviewStatus"></span></div>
        <div class="city-count"><strong></strong><div></div></div>
      </header>
      <div id="towerOverviewFooter" role="status"></div>
      <button type="button" id="cityPropertiesOpen" hidden>${icon('property')}<span>Недвижимость</span><small class="city-properties-count"></small></button>
      <button type="button" id="cityInvestigationOpen" hidden><span aria-hidden="true">◈</span> Филиал</button>
      <button type="button" id="cityInvestigationFloor" hidden aria-label="Первый этаж филиала"><span aria-hidden="true">◈</span> Этаж 1</button>
      <button type="button" id="cityAtlasEntrance" hidden aria-label="Войти в Атлас"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v16m-7-7 7 7 7-7"/></svg></button>
      <nav class="city-dock" data-tour="city-dock" aria-label="Управление городом">
        <button type="button" data-view="overview">${icon('overview')}Обзор</button>
        <button type="button" data-view="home"></button>
        <button type="button" data-view="park">${icon('park')}Парк</button>
        <button type="button" id="towerCustomizationOpen" data-tour="city-style" aria-label="Архитектура">${icon('design')}Стиль</button>
        <button type="button" id="cityTime"></button>
      </nav>`;
    document.body.appendChild(ui);
    const get = selector => ui.querySelector(selector);
    get('#towerOverviewClose').onclick = close;
    get('#towerCustomizationOpen').onclick = design;
    get('#cityPropertiesOpen').onclick = realEstate;
    get('#cityInvestigationOpen').onclick = investigation;
    const floorButton=get('#cityInvestigationFloor');floorButton.onclick=investigationFloor;
    get('#cityTime').onclick = toggle;
    const atlasButton=get('#cityAtlasEntrance');
    atlasButton.onclick=()=>atlasEntrance?.(atlasButton.dataset.property);
    const entranceLabels={cafe:'Войти в кафе',hotel:'Войти в отель',casino:'Войти в Атлас'};
    const views = ui.querySelectorAll('[data-view]');
    views.forEach(button => button.onclick = () => choose(button.dataset.view));
    function focus(view) {
      views.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    }
    function light(evening) {
      get('#cityTime').innerHTML = evening ? icon('day') + 'День' : icon('evening') + 'Вечер';
    }
    function update(progress, guest, prestige, garageName) {
      const { built, max } = progress;
      get('#towerOverviewClose').innerHTML = icon('back') + (guest ? 'К себе' : 'В офис');
      get('#towerOverviewHeading').textContent = guest ? guest.nick : built ? 'Деловой квартал' : 'Стартовый район';
      get('#towerOverviewStatus').textContent = guest ? 'Гость · Престиж ' + prestige + ' ★' : built ? 'Небоскрёб · 14×14' : garageName + ' · 10×10';
      get('#towerOverviewFooter').textContent = '';
      get('[data-view="home"]').innerHTML = built ? icon('tower') + 'Башня' : icon('home') + 'Гараж';
      get('#towerCustomizationOpen').hidden = !!guest || !built;
      get('#cityPropertiesOpen').hidden = !!guest || typeof realEstate !== 'function';
      get('.city-count strong').innerHTML = icon('tower') + built + '<small>/' + max + '</small>';
      get('.city-count').setAttribute('aria-label', 'Этажей башни ' + built + ' из ' + max);
      get('.city-count div').innerHTML = '<i class="built"></i>'.repeat(built) + '<i></i>'.repeat(Math.max(0, max - built));
    }
    function properties(count, total) {
      get(".city-properties-count").textContent=String(count)+" / "+String(total);
    }
    function placeInvestigationFloor(x,y) {
      const hidden=!Number.isFinite(x)||!Number.isFinite(y)||typeof investigationFloor!=="function";
      if(floorButton.hidden!==hidden)floorButton.hidden=hidden;
      if(hidden)return;
      const left=x.toFixed(2)+"%",top=y.toFixed(2)+"%";
      if(floorButton.style.left!==left)floorButton.style.left=left;
      if(floorButton.style.top!==top)floorButton.style.top=top;
    }
    function placeAtlasEntrance(x,y,id="casino") {
      atlasButton.hidden=!Number.isFinite(x)||!Number.isFinite(y)||typeof atlasEntrance!=="function"||!entranceLabels[id];
      if(atlasButton.hidden){atlasButton.removeAttribute('data-property');return;}
      if(atlasButton.dataset.property!==id){atlasButton.dataset.property=id;atlasButton.setAttribute('aria-label',entranceLabels[id]);atlasButton.title=entranceLabels[id];}
      atlasButton.style.left=x.toFixed(2)+"%";atlasButton.style.top=y.toFixed(2)+"%";
      // Guard the click target against HUD/previous-next/property-strip overlap.
      const rect=atlasButton.getBoundingClientRect();
      for(const node of ui.querySelectorAll(".city-bar,.city-dock,#cityPropertiesOpen,#cityInvestigationOpen,#cityPropertyPanel:not([hidden]) .city-property-strip,#cityPropertyPanel:not([hidden]) .city-property-prev,#cityPropertyPanel:not([hidden]) .city-property-next")){
        if(node.hidden||!node.getClientRects().length)continue;
        const r=node.getBoundingClientRect();
        if(rect.left<r.right+4&&rect.right>r.left-4&&rect.top<r.bottom+4&&rect.bottom>r.top-4){atlasButton.hidden=true;break;}
      }
    }
    return { ui, focus, light, update, properties, placeInvestigationFloor,placeAtlasEntrance, investigation:visible=>{get("#cityInvestigationOpen").hidden=!visible||typeof investigation!=="function";} };
  }
  root.OfficeCityHUD = { create };
})(globalThis);
