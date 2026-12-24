(() => {
  "use strict";
  const copy = {
    ru:{label:"ЛИЧНОЕ СООБЩЕНИЕ",title:"Спасибо, что дошли до Пентхауса!",intro:"Вы прошли перерождение перед выходом нового продолжения игры. Сейчас эта возможность временно приостановлена.",sorry:"Точная расстановка рабочих мест до перерождения не сохранилась. Приносим извинения за неудобство.",credited:"КОМПЕНСАЦИЯ НАЧИСЛЕНА",refund:"Возвращены подтверждённый капитал и стоимость мебели. Доступ к этажам Пентхауса восстановлен: %s из 5.",property:"Кафе, отель и казино остаются вашими.",thanks:"Спасибо, что остаётесь с нами!",ok:"Понятно",wait:"Подтверждаем…",retry:"Не удалось подтвердить прочтение. Попробуйте ещё раз."},
    uk:{label:"ОСОБИСТЕ ПОВІДОМЛЕННЯ",title:"Дякуємо, що дійшли до Пентхауса!",intro:"Ви пройшли переродження перед виходом нового продовження гри. Наразі цю можливість тимчасово призупинено.",sorry:"Точне розташування робочих місць до переродження не збереглося. Перепрошуємо за незручності.",credited:"КОМПЕНСАЦІЮ НАРАХОВАНО",refund:"Повернуто підтверджений капітал і вартість меблів. Доступ до поверхів Пентхауса відновлено: %s із 5.",property:"Кафе, готель і казино залишаються вашими.",thanks:"Дякуємо, що залишаєтеся з нами!",ok:"Зрозуміло",wait:"Підтверджуємо…",retry:"Не вдалося підтвердити прочитання. Спробуйте ще раз."},
    en:{label:"PERSONAL MESSAGE",title:"Thank you for reaching the Penthouse!",intro:"You completed a rebirth before the game's new expansion. Rebirth is temporarily paused.",sorry:"The exact layout of your workstations before the rebirth was not retained. We apologize for the inconvenience.",credited:"COMPENSATION CREDITED",refund:"Your confirmed capital and furniture value have been returned. Penthouse floors restored: %s out of 5.",property:"Your café, hotel and casino remain yours.",thanks:"Thank you for staying with us!",ok:"Got it",wait:"Confirming…",retry:"Could not confirm receipt. Please try again."}
  };
  const lang = locale => String(locale).toLowerCase().startsWith("uk")?"uk":String(locale).toLowerCase().startsWith("en")?"en":"ru";
  const validNotice=n=>n?.kind==="ipo-restoration-v1"&&typeof n.id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(n.id)&&Number.isSafeInteger(n.amount)&&n.amount>0&&n.amount<=9000000000000000&&Number.isSafeInteger(n.floors)&&n.floors>=1&&n.floors<=5&&typeof n.propertiesRetained==="boolean";
  function install({context,isIdle,locale}) {
    let account=null,pending=null,finished=false,inFlight=false,dialog=null,previousFocus=null,retryAt=0;
    function close(){if(!dialog)return;const d=dialog;dialog=null;d.close();d.remove();previousFocus?.isConnected&&previousFocus.focus({preventScroll:true});previousFocus=null;}
    function el(parent,tag,content,cls){const node=document.createElement(tag);if(cls)node.className=cls;if(content!==null&&content!==undefined)node.textContent=content;parent.append(node);return node;}
    function show(c){
      if(dialog||!pending||!isIdle()||document.hidden||context()?.account!==c.account)return;
      const n=pending,l=lang(locale()),t=copy[l],d=document.createElement("dialog");d.id="officeSupportNotice";d.lang=l;d.setAttribute("translate","no");d.setAttribute("aria-labelledby","officeSupportTitle");
      const card=el(d,"article",null,"support-receipt-card"),hero=el(card,"header",null,"support-receipt-hero");
      el(hero,"span","▥  CORPORATE SKYSCRAPER","support-receipt-brand");el(hero,"p",t.label,"support-receipt-kicker");
      const body=el(card,"div",null,"support-receipt-body");el(body,"h2",t.title).id="officeSupportTitle";
      el(body,"p",t.intro);el(body,"p",t.sorry);
      const award=el(body,"section",null,"support-receipt-award");el(award,"div",t.credited,"support-receipt-award-title");
      el(award,"strong","$"+new Intl.NumberFormat(l,{maximumFractionDigits:0}).format(n.amount),"support-receipt-amount");
      el(award,"div",t.refund.replace("%s",String(n.floors)),"support-receipt-award-note");
      if(n.propertiesRetained){const fact=el(body,"div",null,"support-receipt-fact");el(fact,"span","✓","support-receipt-check").setAttribute("aria-hidden","true");el(fact,"span",t.property);}
      el(body,"p",t.thanks,"support-receipt-thanks");
      const error=el(body,"div",null,"support-receipt-error");error.hidden=true;error.setAttribute("role","status");
      const ok=el(body,"button",t.ok,"support-receipt-ok");ok.type="button";
      ok.onclick=async()=>{
        const a=context();if(!a||a.account!==c.account||inFlight||dialog!==d)return;
        inFlight=true;ok.disabled=true;ok.textContent=t.wait;error.hidden=true;
        try{
          const response=await a.seen(n.id);
          if(context()?.account!==c.account||dialog!==d)return;
          if(response?.ok!==true)throw new Error("Unconfirmed receipt");
          finished=true;pending=null;close();
        }catch{
          if(dialog===d){ok.disabled=false;ok.textContent=t.ok;error.textContent=t.retry;error.hidden=false;}
        }finally{inFlight=false;}
      };
      // Do not mark as seen on ESC, navigation or page shutdown. Only the
      // explicit acknowledgement button requests the authoritative receipt.
      d.addEventListener("cancel",e=>e.preventDefault());
      previousFocus=document.activeElement;document.body.append(d);
      try{d.showModal();dialog=d;ok.focus({preventScroll:true});}catch{d.remove();previousFocus=null;}
    }
    async function tick(){
      const c=context();
      if(!c||typeof c.account!=="string"||!c.account||typeof c.claim!=="function"||typeof c.seen!=="function"){
        if(dialog)close();return;
      }
      if(account!==c.account){close();account=c.account;pending=null;finished=false;retryAt=0;}
      if(finished||document.hidden||inFlight||!isIdle()||Date.now()<retryAt)return;
      if(!pending){
        inFlight=true;
        try{
          const result=await c.claim();if(context()?.account!==c.account)return;
          if(result?.notice===null){finished=true;return;}
          if(!validNotice(result?.notice))throw new Error("Invalid receipt");
          pending=result.notice;
        }catch{retryAt=Date.now()+30000;return;}finally{inFlight=false;}
      }
      show(c);
    }
    const timer=setInterval(()=>void tick(),1250);void tick();
    return {dispose(){clearInterval(timer);close();pending=null;finished=true;}};
  }
  window.OfficeSupportNotice={install};
})();
