(() => {
 "use strict";
 const ROOT=new URL(".",document.currentScript.src),KEY="office_release_history_v1:";
 // Append a release record with an immutable unique id and ISO date; the newest
 // items sort first. Copy and pictures describe shipped features, never previews.
 const releases=[
  {id:"20261223-ultra-v9",date:"2026-12-23",order:2,theme:"office",images:[{src:"assets/update-ultra-v9-20261223.webp",ru:"Офис, город, кафе, отель и казино с графикой Ultra V9",uk:"Офіс, місто, кафе, готель і казино з графікою Ultra V9",en:"Office, city, café, hotel and casino with Ultra V9 graphics"}],
   ru:{title:"Ultra V9: обновлённая графика",tag:"ГРАФИКА",lines:["Улучшены мягкие тени, солнечный свет, блики на стекле и сатиновые отражения пола.","Новая графика в офисе, городе, кафе, отеле и казино «Атлас».","Ultra V9 доступна на телефонах и компьютерах. Солнечные лучи и пятна света учитывают тени объектов."]},
   uk:{title:"Ultra V9: оновлена графіка",tag:"ГРАФІКА",lines:["Покращено м’які тіні, сонячне світло, відблиски на склі й сатинові віддзеркалення підлоги.","Нова графіка в офісі, місті, кафе, готелі та казино «Атлас».","Ultra V9 доступна на телефонах і комп’ютерах. Сонячні промені й плями світла враховують тіні об’єктів."]},
   en:{title:"Ultra V9: refreshed graphics",tag:"GRAPHICS",lines:["Improved soft shadows, sunlight, glass highlights and satin floor reflections.","New graphics across the office, city, café, hotel and Atlas casino.","Ultra V9 is available on phones and computers. Sunbeams and patches of sunlight respond to object shadows."]}},
  {id:"20261223-arena-waterfront",date:"2026-12-23",order:1,theme:"office",images:[{src:"assets/update-arena-20261223.png",ru:"Новая трёхмерная арена битвы небоскрёбов",uk:"Нова тривимірна арена битви хмарочосів",en:"New three-dimensional skyscraper battle arena"}],
   ru:{title:"Битва небоскрёбов: новая арена",tag:"СРАЖЕНИЯ",lines:["Полностью обновлённая 3D-арена: набережная, городские башни, мост и живое освещение.","Новый интерфейс лобби и боя, обновлённые эффекты трёх боевых умений и история матчей."]},
   uk:{title:"Битва хмарочосів: нова арена",tag:"БИТВИ",lines:["Повністю оновлена 3D-арена: набережна, міські вежі, міст і живе освітлення.","Новий інтерфейс лобі й бою, оновлені ефекти трьох бойових умінь та історія матчів."]},
   en:{title:"Skyscraper battles: new arena",tag:"BATTLES",lines:["A fully redesigned 3D arena: waterfront, city towers, a bridge and dynamic lighting.","New lobby and battle screens, refreshed effects for the three combat abilities, and match history."]}},
  {id:"20261222-hospitality-v2",date:"2026-12-22",order:3,theme:"hospitality",images:[{src:"hospitality-pilot/hall-previews/cafe-release.webp",ru:"Интерьер кафе",uk:"Інтер’єр кафе",en:"Café interior"},{src:"hospitality-pilot/hall-previews/hotel-release.webp",ru:"Интерьер отеля",uk:"Інтер’єр готелю",en:"Hotel interior"}],route:"properties",
   ru:{title:"Кафе и отель: новый интерьер",tag:"НЕДВИЖИМОСТЬ",lines:["Построй своё кафе: расставляй столики, управляй меню и командой.","Развивай отель: строй номера, принимай гостей и следи за сервисом.","Работающие заведения пополняют общий доход, пока игра открыта, независимо от того, в каком здании ты находишься."]},
   uk:{title:"Кафе й готель: новий інтер’єр",tag:"НЕРУХОМІСТЬ",lines:["Побудуй власне кафе: розставляй столики, керуй меню та командою.","Розвивай готель: будуй номери, приймай гостей і стеж за сервісом.","Працюючі заклади поповнюють спільний дохід, поки гру відкрито, незалежно від того, у якій будівлі ти перебуваєш."]},
   en:{title:"Café and hotel: new interiors",tag:"PROPERTY",lines:["Build your own café: arrange tables, manage the menu and your team.","Develop your hotel: build rooms, welcome guests and manage service.","Operating businesses add to your total income while the game is open, regardless of which building you are in."]}},
  {id:"20261222-atlas",date:"2026-12-22",order:2,theme:"atlas",images:[{src:"atlas-pilot/build-previews/theme-classic.webp",ru:"Зал «Атлас»",uk:"Зала «Атлас»",en:"Atlas hall"}],route:"casino",
   ru:{title:"Казино «Атлас»",tag:"НОВЫЙ БИЗНЕС",lines:["Собственный зал: игровые автоматы, столы, бар, дилеры и охрана.","Развивай обслуживание, управляй сменами и командой. Все механики используют только игровой баланс."]},
   uk:{title:"Казино «Атлас»",tag:"НОВИЙ БІЗНЕС",lines:["Власна зала: ігрові автомати, столи, бар, дилери й охорона.","Розвивай обслуговування, керуй змінами та командою. Усі механіки використовують лише ігровий баланс."]},
   en:{title:"Atlas casino",tag:"NEW BUSINESS",lines:["Your own hall: slot machines, tables, bar, dealers and security.","Improve service and manage shifts and your team. All mechanics use the in-game balance only."]}},
  {id:"20261222-office-polish",date:"2026-12-22",order:1,theme:"office",images:[{src:"assets/update-office-20261222.webp",ru:"Комната отдыха сотрудников в офисе",uk:"Кімната відпочинку працівників в офісі",en:"Employee lounge in the office"}],
   ru:{title:"Плавнее и удобнее",tag:"ИГРОВОЙ ПРОЦЕСС",lines:["Оптимизированы 3D-сцены недвижимости и обновление интерфейса.","Быстрые действия открываются отдельной кнопкой. Исправлена работа сотрудников и взаимодействие с зоной отдыха."]},
   uk:{title:"Плавніше й зручніше",tag:"ІГРОВИЙ ПРОЦЕС",lines:["Оптимізовано 3D-сцени нерухомості й оновлення інтерфейсу.","Швидкі дії відкриваються окремою кнопкою. Виправлено роботу працівників і взаємодію із зоною відпочинку."]},
   en:{title:"Smoother and easier",tag:"GAMEPLAY",lines:["Optimized property 3D scenes and interface updates.","Quick actions now have a dedicated button. Improved employee behaviour and interaction with the lounge."]}}
 ].sort((a,b)=>b.date.localeCompare(a.date)||b.order-a.order);
 const empireRelease=window.OfficeEmpireReleaseData?.release||null,empireCopy=window.OfficeEmpireReleaseData?.copy||null;
 const channels=[
  ["EN · English","https://t.me/chatofficegame"],
  ["UA · Українська","https://t.me/chatofficegame_ua"]
 ];
 const copy={
  ru:{community:"Официальные каналы",chat:"💬 Чат игроков",label:"Обновления",title:"Что нового",subtitle:"История развития твоего города",latest:"ПОСЛЕДНЕЕ",close:"Закрыть",unread:n=>n+" непрочитанных обновлений",properties:"Открыть недвижимость",casino:"Открыть Атлас"},
  uk:{community:"Офіційні канали",chat:"💬 Чат гравців",label:"Оновлення",title:"Що нового",subtitle:"Історія розвитку твого міста",latest:"ОСТАННЄ",close:"Закрити",unread:n=>n+" непрочитаних оновлень",properties:"Відкрити нерухомість",casino:"Відкрити Атлас"},
  en:{community:"Official channels",chat:"💬 Players’ chat",label:"Updates",title:"What’s new",subtitle:"The history of your growing city",latest:"LATEST",close:"Close",unread:n=>n+" unread updates",properties:"Open properties",casino:"Open Atlas"}
 };
 function install({button,account,locale,isIdle,openProperty,empireEnabled=()=>false}){
  const btn=button();if(!btn)return null;
  let dialog=null,prior=null,current=null,renderedLang=null,accountId=null,renderedEmpire=false,notice=null;
  const noticeMemory=new Set(),available=()=>empireRelease&&empireEnabled()===true?[empireRelease,...releases]:releases;
  const memory=new Map(),types=new Set([empireRelease,...releases].filter(Boolean).map(x=>x.id));
  const lang=()=>{const l=String(locale()).toLowerCase();return l.startsWith("en")?"en":l.startsWith("uk")?"uk":"ru";};
  const user=()=>{try{const id=account();return typeof id==="string"&&/^[1-9][0-9]{0,20}$/.test(id)?id:null;}catch{return null;}};
  function known(id,force=false){
   if(!id)return new Set();
   if(!force&&memory.has(id))return memory.get(id);
   const seen=new Set(memory.get(id)??[]);
   try{const r=JSON.parse(localStorage.getItem(KEY+id)||"[]");if(Array.isArray(r))for(const item of r)if(types.has(item))seen.add(item);}catch{}
   memory.set(id,seen);return seen;
  }
  function mark(id){
   if(!id)return;
   const seen=known(id);for(const r of available())seen.add(r.id);
   try{localStorage.setItem(KEY+id,JSON.stringify([...seen]));}catch{}
  }
  const label=btn.querySelector("[data-updates-label]"),badge=btn.querySelector("[data-updates-badge]");
  function refresh(force=false){
   const id=user(),l=lang(),t=copy[l];
   if(dialog&&accountId!==id)close();
   const unlocked=empireEnabled()===true;if(!force&&id===current&&l===renderedLang&&renderedEmpire===unlocked)return;
   current=id;renderedLang=l;renderedEmpire=unlocked;
   const seen=id?known(id,force):new Set();
   const count=id?available().filter(r=>!seen.has(r.id)).length:0;
   if(label)label.textContent=t.label;
   if(badge){badge.hidden=count===0;badge.textContent=count?String(count):"";}
   btn.setAttribute("aria-label",t.label+(count?": "+t.unread(count):""));btn.title=t.label;
  }
  function el(parent,tag,content,cls){
   const n=document.createElement(tag);if(cls)n.className=cls;if(content)n.textContent=content;parent.append(n);return n;
  }
  function close(){
   if(!dialog)return;
   const d=dialog;dialog=null;accountId=null;d.close();d.remove();
   prior?.focus?.({preventScroll:true});prior=null;refresh(true);
  }
  function open(){
   refresh();if(dialog||document.hidden||!isIdle(true))return false;
   const id=user(),l=lang(),t=copy[l],d=document.createElement("dialog");d.id="officeUpdateHistory";d.lang=l;d.setAttribute("translate","no");d.setAttribute("aria-labelledby","officeUpdateHistoryTitle");
   const sheet=el(d,"article","","update-history-sheet");
   const header=el(sheet,"header","","update-history-hero");
   const lead=el(header,"div");el(lead,"p",t.label,"update-history-kicker");el(lead,"h2",t.title).id="officeUpdateHistoryTitle";el(lead,"p",t.subtitle,"update-history-subtitle");
   const x=el(header,"button","×","update-history-close");x.type="button";x.setAttribute("aria-label",t.close);x.onclick=close;
   const list=el(sheet,"section","","update-history-feed");
   const community=el(list,"section","","update-history-community");
   el(community,"h3",t.community);
   const links=el(community,"div","","update-history-community-links");
   for(const [name,url] of [...channels,[t.chat,"https://t.me/chatgameoffice"]]){
    const link=el(links,"a",name);link.href=url;link.target="_blank";link.rel="noopener noreferrer";
    link.onclick=e=>{const app=window.Telegram?.WebApp;if(app?.openTelegramLink){try{app.openTelegramLink(url);e.preventDefault();}catch{}}};
   }
   for(const [index,r] of available().entries()){
    const data=r[l],card=el(list,"article","","update-history-card "+r.theme);
    const meta=el(card,"div","","update-history-meta");
    const date=el(meta,"time",r.date.split("-").reverse().join("."));date.dateTime=r.date;
    el(meta,"span",index===0?t.latest:data.tag,"update-history-tag");
    const art=el(card,"div","","update-history-art"+(r.images.length>1?" multi":""));
    for(const a of r.images){const img=el(art,"img");img.src=new URL(a.src,ROOT).href;img.alt=a[l];img.decoding="async";img.loading=index===0?"eager":"lazy";}
    const body=el(card,"div","","update-history-detail");el(body,"h3",data.title);
    const bullets=el(body,"ul");for(const line of data.lines)el(bullets,"li",line);
    if(r.route){const route=el(body,"button",t[r.route]+"  ›","update-history-cta");route.type="button";route.onclick=()=>{close();openProperty?.(r.route==="casino"?"casino":null);};}
   }
   d.addEventListener("cancel",e=>{e.preventDefault();close();});
   d.addEventListener("click",e=>{if(e.target===d)close();});
   prior=document.activeElement;document.body.append(d);
   try{d.showModal();dialog=d;accountId=id;d.scrollTop=0;x.focus({preventScroll:true});}
   catch{d.remove();prior=null;return false;}
   // Only clear unread after an actual successful display, per verified player.
   mark(id);refresh(true);return true;
  }
  function showEmpireNotice(){const id=user();if(!empireRelease||!id||empireEnabled()!==true||dialog||notice||document.hidden||!isIdle()||noticeMemory.has(id))return;const key='office_empire_release_seen_v50:'+id;try{if(localStorage.getItem(key)==='1'){noticeMemory.add(id);return}}catch{}const l=lang(),t=empireCopy[l],d=document.createElement('dialog');d.id='officeEmpireReleaseNotice';d.lang=l;d.setAttribute('translate','no');const panel=el(d,'article','','empire-release-panel'),head=el(panel,'header');el(head,'small',t.news);const x=el(head,'button','×');x.type='button';x.setAttribute('aria-label',copy[l].close);el(panel,'h2',t.modalhead);el(panel,'strong',t.route,'empire-release-route');el(panel,'p',t.short);const img=el(panel,'img');img.src=new URL(empireRelease.images[0].src,ROOT).href;img.alt=empireRelease.images[0][l];el(panel,'p',t.intro.join(' '));const cards=el(panel,'section','','empire-release-cards');for(const [title,desc,cls] of [[t.c1,t.modaldesc1,'cia'],[t.c2,t.modaldesc2,'hacker']]){const card=el(cards,'div','',cls);el(card,'strong',title);el(card,'p',desc)}el(panel,'p',t.foot.join(' '),'empire-release-foot');const cta=el(panel,'button',t.cta,'empire-release-cta');cta.type='button';const done=()=>{noticeMemory.add(id);try{localStorage.setItem(key,'1')}catch{}d.close();d.remove();notice=null;};x.onclick=cta.onclick=done;d.addEventListener('cancel',e=>{e.preventDefault();done()});document.body.append(d);try{d.showModal();notice=d;cta.focus({preventScroll:true})}catch{d.remove()}}
  const onStorage=e=>{if(e.key===KEY+user())refresh(true);};
  const onLanguage=()=>{if(dialog)close();refresh(true);};
  const onVisibility=()=>{if(!document.hidden)refresh(true);};
  btn.addEventListener("click",open);window.addEventListener("office:language",onLanguage);window.addEventListener("storage",onStorage);document.addEventListener("visibilitychange",onVisibility);
  // One cheap account/locale comparison; storage and DOM only change when needed.
  // This catches late cloud verification without tying news to per-frame game UI.
  const timer=setInterval(()=>{if(!document.hidden){refresh();showEmpireNotice();}},2000);
  refresh(true);btn.hidden=false;showEmpireNotice();
  return {open,close,refresh,destroy(){clearInterval(timer);close();if(notice){notice.close();notice.remove();notice=null}btn.hidden=true;btn.removeEventListener("click",open);window.removeEventListener("office:language",onLanguage);window.removeEventListener("storage",onStorage);document.removeEventListener("visibilitychange",onVisibility);}};
 }
 window.OfficeUpdateHistory={install,releases};
})();
