(() => {
 "use strict";
 const ROOT=new URL(".",document.currentScript.src),KEY="office_release_history_v1:";
 // Append a release record with an immutable unique id and ISO date; the newest
 // items sort first. Copy and pictures describe shipped features, never previews.
 const releases=[
  {id:"20261223-arena-waterfront",date:"2026-12-23",order:1,theme:"office",images:[{src:"assets/update-arena-20261223.png",ru:"Новая трёхмерная арена битвы небоскрёбов",uk:"Нова тривимірна арена битви хмарочосів"}],
   ru:{title:"Битва небоскрёбов: новая арена",tag:"СРАЖЕНИЯ",lines:["Полностью обновлённая 3D-арена: набережная, городские башни, мост и живое освещение.","Новый интерфейс лобби и боя, обновлённые эффекты трёх боевых умений и история матчей."]},
   uk:{title:"Битва хмарочосів: нова арена",tag:"БИТВИ",lines:["Повністю оновлена 3D-арена: набережна, міські вежі, міст і живе освітлення.","Новий інтерфейс лобі й бою, оновлені ефекти трьох бойових умінь та історія матчів."]}},
  {id:"20261222-hospitality-v2",date:"2026-12-22",order:3,theme:"hospitality",images:[{src:"hospitality-pilot/hall-previews/cafe-release.webp",ru:"Интерьер кафе",uk:"Інтер’єр кафе"},{src:"hospitality-pilot/hall-previews/hotel-release.webp",ru:"Интерьер отеля",uk:"Інтер’єр готелю"}],route:"properties",
   ru:{title:"Кафе и отель: новый интерьер",tag:"НЕДВИЖИМОСТЬ",lines:["Построй своё кафе: расставляй столики, управляй меню и командой.","Развивай отель: строй номера, принимай гостей и следи за сервисом.","Работающие заведения пополняют общий доход, пока игра открыта, независимо от того, в каком здании ты находишься."]},
   uk:{title:"Кафе й готель: новий інтер’єр",tag:"НЕРУХОМІСТЬ",lines:["Побудуй власне кафе: розставляй столики, керуй меню та командою.","Розвивай готель: будуй номери, приймай гостей і стеж за сервісом.","Працюючі заклади поповнюють спільний дохід, поки гру відкрито, незалежно від того, у якій будівлі ти перебуваєш."]}},
  {id:"20261222-atlas",date:"2026-12-22",order:2,theme:"atlas",images:[{src:"atlas-pilot/build-previews/theme-classic.webp",ru:"Зал «Атлас»",uk:"Зала «Атлас»"}],route:"casino",
   ru:{title:"Казино «Атлас»",tag:"НОВЫЙ БИЗНЕС",lines:["Собственный зал: игровые автоматы, столы, бар, дилеры и охрана.","Развивай обслуживание, управляй сменами и командой. Все механики используют только игровой баланс."]},
   uk:{title:"Казино «Атлас»",tag:"НОВИЙ БІЗНЕС",lines:["Власна зала: ігрові автомати, столи, бар, дилери й охорона.","Розвивай обслуговування, керуй змінами та командою. Усі механіки використовують лише ігровий баланс."]}},
  {id:"20261222-office-polish",date:"2026-12-22",order:1,theme:"office",images:[{src:"assets/update-office-20261222.webp",ru:"Комната отдыха сотрудников в офисе",uk:"Кімната відпочинку працівників в офісі"}],
   ru:{title:"Плавнее и удобнее",tag:"ИГРОВОЙ ПРОЦЕСС",lines:["Оптимизированы 3D-сцены недвижимости и обновление интерфейса.","Быстрые действия открываются отдельной кнопкой. Исправлена работа сотрудников и взаимодействие с зоной отдыха."]},
   uk:{title:"Плавніше й зручніше",tag:"ІГРОВИЙ ПРОЦЕС",lines:["Оптимізовано 3D-сцени нерухомості й оновлення інтерфейсу.","Швидкі дії відкриваються окремою кнопкою. Виправлено роботу працівників і взаємодію із зоною відпочинку."]}}
 ].sort((a,b)=>b.date.localeCompare(a.date)||b.order-a.order);
 const copy={
  ru:{label:"Обновления",title:"Что нового",subtitle:"История развития твоего города",latest:"ПОСЛЕДНЕЕ",close:"Закрыть",unread:n=>n+" непрочитанных обновлений",properties:"Открыть недвижимость",casino:"Открыть Атлас"},
  uk:{label:"Оновлення",title:"Що нового",subtitle:"Історія розвитку твого міста",latest:"ОСТАННЄ",close:"Закрити",unread:n=>n+" непрочитаних оновлень",properties:"Відкрити нерухомість",casino:"Відкрити Атлас"}
 };
 function install({button,account,locale,isIdle,openProperty}){
  const btn=button();if(!btn)return null;
  let dialog=null,prior=null,current=null,renderedLang=null,accountId=null;
  const memory=new Map(),types=new Set(releases.map(x=>x.id));
  const lang=()=>String(locale()).toLowerCase().startsWith("uk")?"uk":"ru";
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
   const seen=known(id);for(const r of releases)seen.add(r.id);
   try{localStorage.setItem(KEY+id,JSON.stringify([...seen]));}catch{}
  }
  const label=btn.querySelector("[data-updates-label]"),badge=btn.querySelector("[data-updates-badge]");
  function refresh(force=false){
   const id=user(),l=lang(),t=copy[l];
   if(dialog&&accountId!==id)close();
   if(!force&&id===current&&l===renderedLang)return;
   current=id;renderedLang=l;
   const seen=id?known(id,force):new Set();
   const count=id?releases.filter(r=>!seen.has(r.id)).length:0;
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
   refresh();if(dialog||document.hidden||!isIdle())return false;
   const id=user(),l=lang(),t=copy[l],d=document.createElement("dialog");d.id="officeUpdateHistory";d.lang=l;d.setAttribute("translate","no");d.setAttribute("aria-labelledby","officeUpdateHistoryTitle");
   const sheet=el(d,"article","","update-history-sheet");
   const header=el(sheet,"header","","update-history-hero");
   const lead=el(header,"div");el(lead,"p",t.label,"update-history-kicker");el(lead,"h2",t.title).id="officeUpdateHistoryTitle";el(lead,"p",t.subtitle,"update-history-subtitle");
   const x=el(header,"button","×","update-history-close");x.type="button";x.setAttribute("aria-label",t.close);x.onclick=close;
   const list=el(sheet,"section","","update-history-feed");
   for(const [index,r] of releases.entries()){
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
  const onStorage=e=>{if(e.key===KEY+user())refresh(true);};
  const onLanguage=()=>{if(dialog)close();refresh(true);};
  const onVisibility=()=>{if(!document.hidden)refresh(true);};
  btn.addEventListener("click",open);window.addEventListener("office:language",onLanguage);window.addEventListener("storage",onStorage);document.addEventListener("visibilitychange",onVisibility);
  // One cheap account/locale comparison; storage and DOM only change when needed.
  // This catches late cloud verification without tying news to per-frame game UI.
  const timer=setInterval(()=>{if(!document.hidden)refresh();},2000);
  refresh(true);btn.hidden=false;
  return {open,close,refresh,destroy(){clearInterval(timer);close();btn.hidden=true;btn.removeEventListener("click",open);window.removeEventListener("office:language",onLanguage);window.removeEventListener("storage",onStorage);document.removeEventListener("visibilitychange",onVisibility);}};
 }
 window.OfficeUpdateHistory={install,releases};
})();
