(() => {
  "use strict";
  const VERSION = "atlas-release-v1", ID = "atlasReleaseNotice";
  const assets = new URL("atlas/build-previews/", document.currentScript.src);
  // This announcement deliberately describes the current release snapshot,
  // not a second source of economic rules; actual gameplay remains server-owned.
  const stations = [
    ["slot","slot",350000,145], ["blackjack","bj",1500000,625],
    ["roulette","roulette",1800000,750], ["poker","poker",2400000,1000]
  ];
  const copy = {
    ru:{news:"Новости обновления",newsDetail:"Что нового в «Атласе»",label:"НОВОЕ · ГОРОДСКАЯ НЕДВИЖИМОСТЬ",title:"Казино «Атлас»",intro:"Построй собственный зал и управляй его командой. За столами играют NPC, а не реальные пользователи.",poker:"Покер",roulette:"Рулетка",slot:"Автомат",bar:"Бар и команда",bj:"Блэкджек",gallery:"Модели из игры",models:"Столы и автоматы",unlock:"Открываются по мере развития зала",cost:"Стоимость",perSecond:"/с",incomeNote:"Доход указанных оплаченных и работающих объектов начисляется только пока Office открыт. Офлайн дохода от этих объектов нет.",property:"Здание в городе",shift:"Чистыми за смену · до",shiftNote:"Дилеры и бармены обслуживают объекты. Нанимай официантов и охрану, запускай смены.",practice:"Тренировка без ставок и наград",practiceNote:"Попробуй четыре игры бесплатно — игровой баланс не изменится.",route:"Как попасть внутрь",path:"Город → Недвижимость → «Атлас»",door:"Купи здание за %s и нажми «Войти в Атлас».",wallet:"Все расходы и выручка идут в общий игровой баланс Office.",close:"Понятно, продолжить",dismiss:"Закрыть"},
    uk:{news:"Новини оновлення",newsDetail:"Що нового в «Атласі»",label:"НОВЕ · МІСЬКА НЕРУХОМІСТЬ",title:"Казино «Атлас»",intro:"Побудуй власний зал і керуй його командою. За столами грають NPC, а не реальні користувачі.",poker:"Покер",roulette:"Рулетка",slot:"Автомат",bar:"Бар і команда",bj:"Блекджек",gallery:"Моделі з гри",models:"Столи й автомати",unlock:"Відкриваються в міру розвитку залу",cost:"Вартість",perSecond:"/с",incomeNote:"Дохід зазначених оплачених і працюючих об’єктів нараховується лише поки Office відкрито. Офлайн доходу від цих об’єктів немає.",property:"Будівля в місті",shift:"Чистими за зміну · до",shiftNote:"Дилери й бармени обслуговують об’єкти. Наймай офіціантів та охорону, запускай зміни.",practice:"Тренування без ставок і нагород",practiceNote:"Спробуй чотири ігри безкоштовно — ігровий баланс не зміниться.",route:"Як увійти",path:"Місто → Нерухомість → «Атлас»",door:"Купи будівлю за %s і натисни «Увійти в Атлас».",wallet:"Усі витрати й виторг ідуть на спільний ігровий баланс Office.",close:"Зрозуміло, продовжити",dismiss:"Закрити"}
  };
  function install({context,isIdle,settings,locale,release=null}) {
    const version=release?.version??VERSION, id=release?.id??ID;
    let claim=null, inFlight=false, shown=new Set(), dialog=null, prior=null, link=null, ack=null, modalAccount=null, retryAt=0;
    const receiptKey=account=>version+":"+account;
    function savedReceipt(account){
      if(!release?.persist)return null;
      try{const r=JSON.parse(localStorage.getItem(receiptKey(account))||"null");return r?.shown===true?r:null;}catch{return null;}
    }
    function rememberReceipt(account,token){
      if(!release?.persist)return;
      try{localStorage.setItem(receiptKey(account),JSON.stringify({shown:true,token:token||null,at:Date.now()}));}catch{}
    }
    const valid=()=>{const c=context();return c&&c.enabled===true&&typeof c.accountId==="string"&&c.accountId.length&&(release?release.validate(c):Number.isSafeInteger(c.price)&&c.price>0)?c:null;};
    const lang=()=>String(locale()).toLowerCase().startsWith("uk")?"uk":"ru";
    const text=()=>copy[lang()];
    function el(parent,tag,content,cls){
      const n=document.createElement(tag); if (cls)n.className=cls; if(content)n.textContent=content; parent.append(n); return n;
    }
    function close(){
      if(!dialog)return;
      const d=dialog;dialog=null;modalAccount=null;d.close();d.remove();
      prior?.focus?.({preventScroll:true});prior=null;
    }
    function show(c,manual){
      if(dialog||document.hidden||!isIdle(manual)||valid()?.accountId!==c.accountId)return false;
      const t=text(), d=document.createElement("dialog");d.id=id;d.lang=lang();d.setAttribute("translate","no");d.setAttribute("aria-labelledby",release?.titleId??"atlasReleaseTitle");
      let firstButton;
      if(release){firstButton=release.build({dialog:d,el,close,lang:lang(),context:c});}else{
      const sheet=el(d,"article","","atlas-release-sheet");
      const x=el(sheet,"button","×","atlas-release-x");firstButton=x;x.type="button";x.setAttribute("aria-label",t.dismiss);x.onclick=close;
      const cash=n=>"$"+new Intl.NumberFormat(lang()).format(n);
      const hero=el(sheet,"header","","atlas-release-hero");
      el(hero,"p",t.label,"atlas-release-kicker");
      el(hero,"h2",t.title).id="atlasReleaseTitle";
      el(hero,"p",t.intro,"atlas-release-lede");
      const stats=el(hero,"div","","atlas-release-stats");
      for(const [amount,label] of [[cash(c.price),t.property],[cash(40000),t.shift]]){
        const stat=el(stats,"div");el(stat,"small",label);el(stat,"strong",amount);
      }
      const models=el(sheet,"section","","atlas-release-models");
      const heading=el(models,"div","","atlas-release-heading");
      el(heading,"h3",t.models);el(heading,"p",t.unlock);
      const gallery=el(models,"ul","","atlas-release-gallery");gallery.setAttribute("aria-label",t.gallery);
      for(const [type,tag,price,rate] of stations){
        const card=el(gallery,"li"),img=el(card,"img");img.alt="";img.width=420;img.height=270;img.src=new URL(type+".webp",assets).href;img.decoding="async";
        const detail=el(card,"div","","atlas-release-model-detail");
        el(detail,"strong",t[tag]);el(detail,"span","+"+cash(rate)+t.perSecond,"atlas-release-rate");el(detail,"small",cash(price));
      }
      el(models,"p",t.incomeNote,"atlas-release-fine");
      const inside=el(sheet,"section","","atlas-release-team");
      const bar=el(inside,"img");bar.alt="";bar.width=420;bar.height=270;bar.src=new URL("bar.webp",assets).href;bar.decoding="async";
      const crew=el(inside,"div");
      el(crew,"h3",t.bar);el(crew,"p",t.shiftNote);
      const practice=el(sheet,"section","","atlas-release-practice");
      el(practice,"span","✓","atlas-release-check").setAttribute("aria-hidden","true");
      const free=el(practice,"div");el(free,"h3",t.practice);el(free,"p",t.practiceNote);
      const entry=el(sheet,"section","","atlas-release-entry");
      el(entry,"h3",t.route);el(entry,"p",t.path,"atlas-release-path");
      el(entry,"p",t.door.replace("%s",cash(c.price)));el(entry,"p",t.wallet,"atlas-release-fine");
      const actions=el(sheet,"footer","","atlas-release-actions");
      const ok=el(actions,"button",t.close,"atlas-release-ok");ok.type="button";ok.onclick=close;
      }
      d.addEventListener("cancel",e=>{e.preventDefault();close();});
      d.addEventListener("click",e=>{if(e.target===d)close();});
      prior=document.activeElement;document.body.append(d);
      try{d.showModal();dialog=d;modalAccount=c.accountId;d.scrollTop=0;firstButton?.focus({preventScroll:true});}
      catch{d.remove();prior=null;return false;}
      return true;
    }
    function updateLink(c){
      const mount=settings();
      if(!mount){return;}
      if(!link||!link.isConnected){
        link=el(mount,"button","","atlas-release-reopen");link.type="button";link.setAttribute("translate","no");
        link.addEventListener("click",()=>{const current=valid();if(current)show(current,true);});
      }
      link.hidden=!c;const t=text(),label=release?release.linkText(lang()):t.news+" · "+t.newsDetail;
      if(link.textContent!==label)link.textContent=label;
    }
    async function tick(){
      const c=valid();updateLink(c);
      if(dialog&&modalAccount!==c?.accountId)close();
      if(!c||document.hidden||typeof c.claim!=="function"||typeof c.markSeen!=="function")return;
      if(ack&&ack.accountId!==c.accountId)ack=null;
      const saved=shown.has(c.accountId)?null:savedReceipt(c.accountId);
      if(saved){
        shown.add(c.accountId);
        if(!ack&&typeof saved.token==="string"&&Date.now()-saved.at<86400000)ack={accountId:c.accountId,token:saved.token};
      }
      if(ack&&!inFlight&&performance.now()>=retryAt){
        inFlight=true;try{if(await c.markSeen(version,ack.token)===true){rememberReceipt(c.accountId,null);ack=null;}else retryAt=performance.now()+(release?.retryMs??12000);}catch{retryAt=performance.now()+(release?.retryMs??12000);}finally{inFlight=false;}return;
      }
      if(shown.has(c.accountId)||dialog||inFlight||!isIdle(false)||performance.now()<retryAt)return;
      if(claim&&(claim.accountId!==c.accountId||performance.now()>=claim.expires))claim=null;
      if(!claim){
        inFlight=true;
        try{
          const r=await c.claim(version);
          if(valid()?.accountId!==c.accountId)return;
          if(r?.status==="seen"||r?.status==="ineligible"){shown.add(c.accountId);return;}
          if(r?.status==="reserved"&&typeof r.token==="string"&&r.token)claim={accountId:c.accountId,token:r.token,expires:performance.now()+45000};else retryAt=performance.now()+(r?.status==="busy"?12000:release?.retryMs??12000);
        }catch{retryAt=performance.now()+(release?.retryMs??12000);}finally{inFlight=false;}
      }
      if(claim&&show(c,false)){
        shown.add(c.accountId);ack=claim;rememberReceipt(c.accountId,claim.token);claim=null;
        // Acknowledge only after the actual modal was displayed.
        void tick();
      }
    }
    const timer=setInterval(()=>void tick(),1250);
    document.addEventListener("visibilitychange",tick);
    void tick();
    return {wake:tick,destroy(){clearInterval(timer);document.removeEventListener("visibilitychange",tick);close();link?.remove();}};
  }
  window.OfficeAtlasReleaseNotice={install};
})();
