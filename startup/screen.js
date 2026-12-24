/* The screen describes real startup stages; it never opens or changes a save. */
(function(root){
 'use strict';
 const copy={
  ru:{brand:'КОРПОРАТИВНЫЙ НЕБОСКРЁБ',tag:'ТВОЯ БИЗНЕС-ИМПЕРИЯ',boot:['Подготавливаем мир','Загружаем здания и графику'],restore:['Восстанавливаем офис','Синхронизируем сохранение и баланс'],calculate:['Рассчитываем доход','Учитываем время вне игры'],slow:['Загрузка занимает больше времени','Проверяем соединение. Можно повторить запуск.'],error:['Не удалось завершить запуск','Твой игровой прогресс защищён.'],retry:'Повторить запуск',footer:'OFFICE CORPORATION'},
  uk:{brand:'КОРПОРАТИВНИЙ ХМАРОЧОС',tag:'ТВОЯ БІЗНЕС-ІМПЕРІЯ',boot:['Готуємо світ','Завантажуємо будівлі та графіку'],restore:['Відновлюємо офіс','Синхронізуємо збереження та баланс'],calculate:['Розраховуємо дохід','Враховуємо час поза грою'],slow:['Завантаження триває довше','Перевіряємо з’єднання. Можна повторити запуск.'],error:['Не вдалося завершити запуск','Твій ігровий прогрес захищено.'],retry:'Повторити запуск',footer:'OFFICE CORPORATION'},
  en:{brand:'CORPORATE SKYSCRAPER',tag:'YOUR BUSINESS EMPIRE',boot:['Preparing the world','Loading buildings and graphics'],restore:['Restoring your office','Syncing your save and balance'],calculate:['Calculating income','Checking time away from the game'],slow:['Loading is taking longer','Checking the connection. You can try again.'],error:['Could not finish startup','Your game progress is protected.'],retry:'Retry startup',footer:'OFFICE CORPORATION'}
 };
 let mounted=new WeakMap();
 function language(){try{const l=String(root.OfficeI18n?.getLanguage?.()||root.Telegram?.WebApp?.initDataUnsafe?.user?.language_code||root.navigator?.language||'ru').toLowerCase();return l.startsWith('uk')?'uk':l.startsWith('ru')?'ru':'en';}catch{return 'en';}}
 const text=(tag,cls,value)=>{const e=root.document.createElement(tag);e.className=cls;if(value)e.textContent=value;return e;};
 function stop(node){const ui=mounted.get(node);if(ui?.timer){root.clearTimeout(ui.timer);ui.timer=null;}}
 function setPhase(node,phase,message=''){const ui=mounted.get(node);if(!ui)return null;const t=copy[ui.language],p=t[phase]||t.restore;node.dataset.phase=phase;node.setAttribute('aria-busy',phase==='error'?'false':'true');if(phase==='error'&&node.tagName!=='DIALOG')node.setAttribute('role','alert');ui.title.textContent=p[0];ui.detail.textContent=message||p[1];return ui;}
 function retry(node,ui){if(!ui||ui.actions.querySelector('#officeStartupRetry'))return;const b=text('button','office-startup-retry',copy[ui.language].retry);b.type='button';b.id='officeStartupRetry';b.onclick=()=>root.location.reload();ui.actions.appendChild(b);}
 function mount(node,phase='boot',message=''){
  if(!node)return null;stop(node);const l=language(),t=copy[l];node.lang=l;node.setAttribute('translate','no');node.classList.add('office-startup-screen');
  const panel=text('section','office-startup-panel'),hero=text('div','office-startup-hero');hero.setAttribute('aria-hidden','true');const brand=text('div','office-startup-brand');brand.append(text('span','office-startup-emblem','▥'),text('p','office-startup-tag',t.tag),text('h1','office-startup-name',t.brand));
  const content=text('div','office-startup-content'),line=text('div','office-startup-line');line.setAttribute('aria-hidden','true');line.appendChild(text('i','office-startup-runner'));const title=text('h2','office-startup-title'),detail=text('p','office-startup-detail'),actions=text('div','office-startup-actions');content.append(title,detail,line,actions,text('div','office-startup-footer',t.footer));panel.append(hero,brand,content);node.replaceChildren(panel);
  const ui={language:l,title,detail,actions,timer:null};mounted.set(node,ui);setPhase(node,phase,message);
  if(phase!=='error')ui.timer=root.setTimeout(()=>{if(!node.isConnected)return;setPhase(node,'slow');retry(node,ui);},25000);
  return ui;
 }
 function clearBoot(){const el=root.document.getElementById('officeStartupCover');if(el){stop(el);el.remove();}}
 function fail(node,message){stop(node);return mounted.has(node)?setPhase(node,'error',message):mount(node,'error',message);}
 root.OfficeStartupScreen=Object.freeze({mount,phase:setPhase,fail,stop,clearBoot});
})(window);
