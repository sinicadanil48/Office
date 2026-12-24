(function(root){
 "use strict";
 // Controls are part of the City HUD: the main canvas remains interactive and renders every flight.
 function create({host,properties,getPortfolio,getBalance,canAccess,canBuy,buy,focus,cash,hasBoardPass=()=>false,canEnter=()=>false,canRecover=()=>false,enter=()=>false}){
  const hud=document.createElement("section");
  hud.id="cityPropertyPanel";
  hud.hidden=true;
  hud.setAttribute("aria-label","Городская недвижимость");
  hud.innerHTML=`
   <button type="button" class="city-property-prev" aria-label="Предыдущий объект">‹</button>
   <button type="button" class="city-property-next" aria-label="Следующий объект">›</button>
   <div class="city-property-strip">
    <div class="city-property-heading" aria-live="polite">
     <small class="city-property-status"></small>
     <h2></h2>
    </div>
    <div class="city-property-yield" title="Аренда начисляется и вне игры"><span>Аренда за сутки:</span> <b class="city-property-rent"></b> · <span>Окупаемость:</span> <b class="city-property-payback"></b></div>
    <div class="city-property-perk"></div>
    <small class="city-property-offline"><span>Лимит офлайн-аренды:</span> <b class="city-property-offline-hours"></b></small>
    <button type="button" class="city-property-buy"></button>
    <span class="city-property-message" role="status" hidden></span>
   </div>`;
  host.appendChild(hud);
  const el=sel=>hud.querySelector(sel);
  const purchase=el(".city-property-buy"),message=el(".city-property-message"),count=properties.CATALOG.length;
  const put=(sel,value)=>{const node=el(sel);if((root.OfficeI18n?.sourceText(node)??node.textContent)!==value)node.textContent=value;};
  const launcher=host.querySelector("#cityPropertiesOpen");
  function launchState(active){
   launcher.setAttribute("aria-pressed",String(active));
   launcher.querySelector("span").textContent=active?"К обзору":"Недвижимость";
  }
  let index=0,busy=false;
  const item=()=>properties.CATALOG[index];
  function say(text){message.textContent=text;message.hidden=!text;}
  function close(){
   hud.hidden=true;say("");launchState(false);
  }
  function refresh(){
   if(hud.hidden)return;
   if(!canAccess()){close();return;}
   const entry=item(),portfolio=properties.normalizeState(getPortfolio()),owned=portfolio.owned.some(x=>x.id===entry.id);
   const balance=Math.max(0,Number(getBalance())||0);
   const ready=canBuy(entry.id),shortage=Math.ceil(entry.price-balance);
   put("h2",entry.name);
   put(".city-property-rent","+"+cash(entry.incomePerSecond*86400));
   const lang=root.OfficeI18n?.getLanguage?.();
   put(".city-property-payback",entry.paybackDays.toLocaleString("ru-RU")+(lang==="en"?" d":" д."));
   put(".city-property-offline-hours",properties.offlineRentHours(hasBoardPass())+(lang==="en"?" h":lang==="uk"?" год.":" ч."));
   put(".city-property-perk","+"+Math.round(entry.perkRate*100)+"% "+entry.perkLabel);
   put(".city-property-status",owned?"В портфеле · "+(index+1)+"/"+count:"Недвижимость · "+(index+1)+"/"+count+" · "+cash(entry.price));
   const recovering=owned&&canRecover(entry.id),enterable=owned&&(canEnter(entry.id)||recovering);purchase.disabled=busy||!enterable&&(owned||shortage>0||!ready);
   put(".city-property-buy",recovering?"Переподключиться":enterable?(entry.id==="casino"?"Войти в Атлас":entry.id==="cafe"?"Войти в кафе":"Войти в отель"):owned?"✓ Куплено":!ready?"Загрузка…":shortage>0?"Не хватает "+cash(shortage):"Купить · "+cash(entry.price));
   purchase.title=recovering?"Обновить защищённое соединение с Атласом":owned?"Этот объект твой":!ready?"Загружается сохранение":shortage>0?"Не хватает "+cash(shortage):"Купить за "+cash(entry.price);
  }
  function select(next){
   if(!canAccess())return false;
   const candidate=((next%count)+count)%count;
   if(!focus(properties.CATALOG[candidate].id))return false;
   index=candidate;hud.hidden=false;say("");refresh();launchState(true);
   return true;
  }
  el(".city-property-prev").onclick=()=>select(index-1);
  el(".city-property-next").onclick=()=>select(index+1);
  purchase.onclick=async()=>{
   if(!canAccess()||purchase.disabled||hud.hidden)return;
   const entry=item();if((canEnter(entry.id)||canRecover(entry.id))&&properties.normalizeState(getPortfolio()).owned.some(x=>x.id===entry.id)){enter(entry.id);return;}
   busy=true;refresh();let result;try{result=await buy(entry.id);}catch{result={ok:false};}finally{busy=false;refresh();}
   if(result?.ok)say("Объект куплен. Доход и бонус активны.");
   else say(result?.reason==="insufficient-funds"?"На покупку не хватает средств.":"Не удалось купить объект.");
  };
  host.addEventListener("keydown",event=>{
   if(hud.hidden||(event.key!=="ArrowLeft"&&event.key!=="ArrowRight"))return;
   event.preventDefault();select(index+(event.key==="ArrowLeft"?-1:1));
  });
  return {open(id){
   const selected=properties.CATALOG.findIndex(entry=>entry.id===id);
   if(selected<0)return false;
   return select(selected);
  },close,refresh,isOpen:()=>!hud.hidden};
 }
 root.OfficeCityPropertyPanel={create};
})(globalThis);
