(() => {
  "use strict";
  const VERSION = "atlas-release-v1", ID = "atlasReleaseNotice";
  const assets = new URL("atlas/build-previews/", document.currentScript.src);
  const copy = {
    ru:{news:"Новости обновления",newsDetail:"Что нового в «Атласе»",label:"ОБНОВЛЕНИЕ · НЕДВИЖИМОСТЬ",title:"Открылся «Атлас»",intro:"Казино, которым управляешь ты, а играют гости.",poker:"Покер",roulette:"Рулетка",slot:"Автомат",bar:"Бар",bj:"Блэкджек",route:"Как попасть внутрь",path:"Город → Недвижимость → «Атлас»",door:"Купи здание за %s и нажми «Войти в Атлас».",inside:"В зале",actions:"Ставь столы и автоматы, найми команду и охрану. В разделе «Бар и команда» запускай смены и забирай выручку.",gallery:"3D-объекты Атласа",wallet:"Расходы и выручка идут в общий игровой баланс.",close:"Понятно",dismiss:"Закрыть"},
    uk:{news:"Новини оновлення",newsDetail:"Що нового в «Атласі»",label:"ОНОВЛЕННЯ · НЕРУХОМІСТЬ",title:"Відкрився «Атлас»",intro:"Казино, яким керуєш ти, а грають гості.",poker:"Покер",roulette:"Рулетка",slot:"Автомат",bar:"Бар",bj:"Блекджек",route:"Як увійти",path:"Місто → Нерухомість → «Атлас»",door:"Купи будівлю за %s і натисни «Увійти в Атлас».",inside:"У залі",actions:"Розміщуй столи й автомати, наймай команду та охорону. У розділі «Бар і команда» запускай зміни й забирай виторг.",gallery:"3D-об’єкти Атласа",wallet:"Витрати й виторг ідуть на спільний ігровий баланс.",close:"Зрозуміло",dismiss:"Закрити"}
  };
  function install({context,isIdle,settings,locale}) {
    let claim=null, inFlight=false, shown=new Set(), dialog=null, prior=null, link=null, ack=null, modalAccount=null, retryAt=0;
    const valid=()=>{const c=context();return c&&c.enabled===true&&typeof c.accountId==="string"&&c.accountId.length&&Number.isSafeInteger(c.price)&&c.price>0?c:null;};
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
      const t=text(), d=document.createElement("dialog");d.id=ID;d.lang=lang();d.setAttribute("translate","no");d.setAttribute("aria-labelledby","atlasReleaseTitle");
      const sheet=el(d,"article","","atlas-release-sheet");
      const x=el(sheet,"button","×","atlas-release-x");x.type="button";x.setAttribute("aria-label",t.dismiss);x.onclick=close;
      el(sheet,"p",t.label,"atlas-release-kicker");el(sheet,"h2",t.title).id="atlasReleaseTitle";
      el(sheet,"p",t.intro,"atlas-release-lede");
      const gallery=el(sheet,"ul","","atlas-release-gallery");gallery.tabIndex=0;gallery.setAttribute("aria-label",t.gallery);
      for(const [type,tag] of [["poker","poker"],["roulette","roulette"],["blackjack","bj"],["slot","slot"],["bar","bar"]]){
        const card=el(gallery,"li"), img=el(card,"img");img.alt="";img.width=420;img.height=270;img.src=new URL(type+".webp",assets).href;img.decoding="async";el(card,"span",t[tag]);
      }
      const entry=el(sheet,"section","","atlas-release-block");
      el(entry,"h3",t.route);el(entry,"p",t.path,"atlas-release-path");
      el(entry,"p",t.door.replace("%s","$"+new Intl.NumberFormat(lang()).format(c.price)));
      const inside=el(sheet,"section","","atlas-release-block");el(inside,"h3",t.inside);el(inside,"p",t.actions);el(inside,"p",t.wallet,"atlas-release-fine");
      const ok=el(sheet,"button",t.close,"atlas-release-ok");ok.type="button";ok.onclick=close;
      d.addEventListener("cancel",e=>{e.preventDefault();close();});
      d.addEventListener("click",e=>{if(e.target===d)close();});
      prior=document.activeElement;document.body.append(d);
      try{d.showModal();dialog=d;modalAccount=c.accountId;ok.focus({preventScroll:true});}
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
      link.hidden=!c;const t=text(),label=t.news+" · "+t.newsDetail;
      if(link.textContent!==label)link.textContent=label;
    }
    async function tick(){
      const c=valid();updateLink(c);
      if(dialog&&modalAccount!==c?.accountId)close();
      if(!c||document.hidden||typeof c.claim!=="function"||typeof c.markSeen!=="function")return;
      if(ack&&ack.accountId!==c.accountId)ack=null;
      if(ack&&!inFlight&&performance.now()>=retryAt){
        inFlight=true;try{if(await c.markSeen(VERSION,ack.token)===true)ack=null;else retryAt=performance.now()+12000;}catch{retryAt=performance.now()+12000;}finally{inFlight=false;}return;
      }
      if(shown.has(c.accountId)||dialog||inFlight||!isIdle(false)||performance.now()<retryAt)return;
      if(claim&&(claim.accountId!==c.accountId||performance.now()>=claim.expires))claim=null;
      if(!claim){
        inFlight=true;
        try{
          const r=await c.claim(VERSION);
          if(valid()?.accountId!==c.accountId)return;
          if(r?.status==="seen"){shown.add(c.accountId);return;}
          if(r?.status==="reserved"&&typeof r.token==="string"&&r.token)claim={accountId:c.accountId,token:r.token,expires:performance.now()+45000};else retryAt=performance.now()+12000;
        }catch{retryAt=performance.now()+12000;}finally{inFlight=false;}
      }
      if(claim&&show(c,false)){
        shown.add(c.accountId);ack=claim;claim=null;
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
