/* Membership is read only. The invoice callback only triggers a fresh server lookup. */
window.OfficeBoard = (() => {
 const byId=id=>document.getElementById(id);
 const date=value=>new Date(value).toLocaleDateString("ru-RU",{day:"2-digit",month:"short",year:"numeric"});
 const crown='<svg viewBox="0 0 40 32" width="32" height="26" aria-hidden="true"><path fill="currentColor" d="M2 5l10 9L20 1l8 13 10-9-5 20H7zm6 23h24v3H8z"/></svg>';
 // A previous verification may paint the palette early, but never fills ads.member.
 const appearanceKey="office_board_appearance_v1",appearanceWait=1800,cachedAppearanceWait=8500;
 let boot=null;
 function account(tg){
  try{
   const user=JSON.parse(new URLSearchParams(tg?.initData||"").get("user")||"null");
   return Number.isSafeInteger(user?.id)&&user.id>0?String(user.id):"";
  }catch{return "";}
 }
 function cache(record){
  try{
   if(record)localStorage.setItem(appearanceKey,JSON.stringify(record));
   else localStorage.removeItem(appearanceKey);
  }catch{}
 }
 function priorAppearance(id){
  if(!id)return 0;
  try{
   const saved=JSON.parse(localStorage.getItem(appearanceKey)||"null");
   if(saved?.id===id&&Number.isFinite(saved.until)&&saved.until>Date.now())return saved.until;
   if(saved)cache(null);
  }catch{cache(null);}
  return 0;
 }
 function firstPaint(){
  if(!boot||!document.body)return;
  const {id,tg,ads}=boot,current=account(tg)===id;
  const pending=current&&boot.preview&&!!id&&boot.canPreview();
  const cached=pending&&boot.until>Date.now();
  const verified=current&&(boot.attached?boot.applied:!!ads.member);
  document.body.classList.toggle("bp-active",verified||cached);
  const cover=byId("boardStartupCover");if(cover)cover.hidden=!pending||!!cached||verified;
 }
 function remember(){
  if(!boot?.settled||!boot.id)return;
  if(account(boot.tg)!==boot.id){cache(null);return;}
  const member=boot.ads.member;
  const until=member?Math.min(Date.parse(member.until),Date.now()+member.deadline-performance.now()):0;
  cache(until>Date.now()?{id:boot.id,until}:null);
 }
 function endPreview(){
  if(!boot)return;
  boot.preview=false;clearTimeout(boot.timer);firstPaint();
 }
 function start(tg,ads){
  if(boot||!tg?.initData||!ads)return;
  const id=account(tg),until=priorAppearance(id);
  boot={id,until,tg,ads,preview:true,settled:false,attached:false,applied:false,canPreview:()=>true};
  boot.timer=setTimeout(()=>{
   if(boot.until&&boot.until<=Date.now())cache(null);
   endPreview();
  },until?Math.min(cachedAppearanceWait,Math.max(0,until-Date.now())):appearanceWait);
  boot.ready=ads.refresh(tg.initData).finally(()=>{
   boot.settled=true;remember();
   // An attached view updates its visual state and VIP models from the verified value.
   if(boot.attached)boot.sync();
   endPreview();
  });
  const recheck=()=>{
   if(account(tg)!==id){if(id)cache(null);endPreview();}
   else if(boot.preview&&boot.until&&boot.until<=Date.now()){cache(null);endPreview();}
  };
  window.addEventListener("pageshow",recheck);
  window.addEventListener("focus",recheck);
  window.addEventListener("storage",event=>{if(event.key===appearanceKey||event.key===null)endPreview();});
  window.addEventListener("office-ads",remember);
 }
 function attach({ads,tg,player,playerId,ownerHint=false,active,canPreview=()=>true,onChange}){
  const button=byId("boardOpen"),card=byId("boardCard");
  button.innerHTML=crown+"<span>BOARD</span>";
  card.innerHTML=`
   <header><span>СОВЕТ ДИРЕКТОРОВ</span><button aria-label="Закрыть" id="boardClose">×</button></header>
   <div id="bpContent"><div class="bp-face">
    <div class="bp-line"><strong>Board Pass</strong>${crown}</div>
    <div class="bp-line bp-user"><i class="bp-avatar"></i><b></b><em>BOARD</em></div>
    <div id="bpSerial"></div><small id="bpJoined"></small>
   </div>
   <p id="bpExpiry"></p>
   <ul><li><b>Бонусы в один клик</b><span>Забирайте доступные бонусы без просмотра роликов.</span></li>
    <li><b>8 часов офлайн вместо 4</b><span>Тот же доход за час, больше времени на сбор.</span></li>
    <li><b>−10% на декор и стили башни</b><span>Скидка видна сразу в магазине.</span></li>
    <li><b>Фирменный стиль</b><span>Золотая эмблема, форма сотрудников с золотой надписью VIP на спине, личный вертолёт и знак BOARD в рейтинге.</span></li></ul></div>
   <div id="bpActions"><button id="bpPay" disabled>Проверяем доступность…</button>
   <small id="bpMessage" role="status"></small></div>`;
  const initials=player.replace(/^@/,"").slice(0,1).toUpperCase()||"B";
  card.querySelector(".bp-user b").textContent=player;
  card.querySelector(".bp-avatar").textContent=initials;
  const avatar=byId("boardAvatar");
  avatar.textContent=initials;
  if(tg?.initDataUnsafe?.user?.photo_url?.startsWith("https://")){
   const picture=new Image();picture.alt="";
   picture.onload=()=>{avatar.replaceChildren(picture);card.querySelector(".bp-avatar").replaceChildren(picture.cloneNode());};
   picture.src=tg.initDataUnsafe.user.photo_url;
  }
  const pay=byId("bpPay"),message=byId("bpMessage");
  const trial=document.createElement("button");
  trial.id="bpTrial";trial.type="button";
  let stars=250,available=false,canTest=ownerHint,trialState=null,paying=false,pendingUntil=null;
  function paint(){
   const member=ads.member;
   byId("bpSerial").textContent=member?"№ "+String(member.number).padStart(8,"0"):"ПРЕВЬЮ УЧАСТНИКА";
   byId("bpJoined").textContent=member?"В совете с "+date(member.joined):"Личная карта директора";
   byId("bpExpiry").textContent=member?"До "+date(member.until)+" · осталось дней: "+Math.ceil((member.deadline-performance.now())/86400000):"30 дней · без автоматического продления";
   pay.disabled=paying||!available||!tg?.openInvoice;
   pay.textContent=paying?"Проверяем статус…":(member?"Продлить":"Купить")+" на 30 дней · "+stars+" ⭐";
   if(canTest){
    trial.disabled=paying||ads.busy||!tg?.initData||trialState===null||trialState==="member";
    trial.textContent=trialState==="trial"?"Выключить тестовый Board Pass":
     trialState==="member"?"Обычный Board Pass активен":trialState==="off"?"Включить тестовый Board Pass":"Проверяем тестовый доступ…";
    if(pay.nextElementSibling!==trial)pay.after(trial);
   }else trial.remove();
  }
  byId("boardClose").onclick=()=>card.close();
  button.onclick=async()=>{
   message.textContent="";trialState=null;paint();card.showModal();byId("bpContent").scrollTop=0;
   if(!tg?.initData){message.textContent="Для покупки откройте игру в Telegram.";return;}
   try{
    // Visibility is independent of the status request. Only the authenticated RPC grants access.
    const refresh=ads.refresh(tg.initData);
    const price=await ads.board("price");
    stars=price.stars||250;available=price.available===true;canTest=price.canTest===true;
    trialState=price.trialState??null;
    if(!available)message.textContent="Покупка за Stars пока недоступна.";
    paint();await refresh;
   }catch{message.textContent="Не удалось загрузить данные. Попробуйте позже.";}
   paint();
  };
  async function reveal(){
   const curtain=document.createElement("dialog");
   curtain.id="bpReveal";curtain.setAttribute("aria-label","Board Pass активирован");
   curtain.innerHTML='<div>'+crown+'<strong>Board Pass</strong><span>ДОБРО ПОЖАЛОВАТЬ В СОВЕТ</span></div>';
   document.body.append(curtain);
   curtain.oncancel=e=>e.preventDefault();
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   try{
    curtain.showModal();
    if(!reduced&&curtain.animate)await curtain.animate([{opacity:0},{opacity:1}],{duration:320,easing:"ease-in",fill:"forwards"}).finished;
    byId("bpContent").scrollTop=0;message.textContent="Board Pass активен";
    paying=false;sync();
    if(!reduced&&curtain.animate)await curtain.animate([{opacity:1},{opacity:0}],{delay:520,duration:480,easing:"ease-out",fill:"forwards"}).finished;
   }finally{curtain.remove();}
  }
  async function activate(){
   if(paying||pay.disabled)return;
   paying=true;pendingUntil=null;message.textContent="";paint();
   const before=ads.member?.until||"";
   try{
    const result=await ads.purchase((url,callback)=>tg.openInvoice(url,callback));
    if(result==="active"&&ads.member){if(canTest)trialState="member";await reveal();}
    else if(result==="pending"){
     pendingUntil=before;message.textContent="Ожидаем подтверждения Telegram.";
    }else message.textContent="Оплата не завершена";
   }catch(error){message.textContent=error instanceof Error&&/[а-я]/i.test(error.message)?error.message:"Не удалось подтвердить активацию. Попробуйте ещё раз.";}
   finally{paying=false;sync();}
  }
  pay.onclick=activate;
  trial.onclick=async()=>{
   if(!canTest||trial.disabled||(trialState!=="trial"&&trialState!=="off"))return;
   const enabled=trialState==="off";
   paying=true;pendingUntil=null;message.textContent="";paint();
   try{
    trialState=await ads.setTrial(enabled);
    if(trialState==="trial"&&enabled&&ads.member)await reveal();
    else message.textContent=trialState==="off"?"Тестовый Board Pass выключен":"Обычный Board Pass не изменён";
   }catch(error){
    trialState=null;
    message.textContent=error instanceof Error?error.message:"Не удалось переключить тестовый режим.";
    try{const price=await ads.board("price");canTest=price.canTest===true;trialState=price.trialState??null;}catch{}
   }finally{paying=false;sync();}
  };
  const deadlines=new Map();
  let fetching=false;
  async function badges(){
   const rows=[...document.querySelectorAll("[data-board-user]")];
   const missing=new Set();
   for(const row of rows){
    const id=row.dataset.boardUser,own=id===String(playerId),entry=deadlines.get(id);
    row.classList.toggle("bp-member",own?!!ads.member:!!entry&&entry.end>performance.now());
    if(!own&&/^\d+$/.test(id)&&(!entry||entry.refresh<performance.now()))missing.add(id);
   }
   if(!tg?.initData||fetching||!missing.size)return;
   fetching=true;
   const ids=[...missing].slice(0,100);
   try{
    const {members,now}=await ads.board("badges",ids);
    for(const id of ids)deadlines.set(id,{end:performance.now()+(Date.parse(members[id])||0)-now,refresh:performance.now()+60000});
   }catch{for(const id of ids)deadlines.set(id,{end:0,refresh:performance.now()+30000});}
   finally{fetching=false;badges();}
  }
  const observer=new MutationObserver(badges);
  for(const id of ["leaderboard","officeEndgameClan"])if(byId(id))observer.observe(byId(id),{childList:true,subtree:true});
  let applied=false,expiryTimer;
  function sync(){
   if(paying)return;
   if(pendingUntil!==null&&ads.member&&pendingUntil!==ads.member.until){
    pendingUntil=null;paying=true;if(canTest)trialState="member";
    reveal().finally(()=>{paying=false;sync();});return;
   }
   const enabled=active();
   if(boot){boot.applied=enabled;firstPaint();}
   else document.body.classList.toggle("bp-active",enabled);
   if(applied!==enabled){applied=enabled;onChange();}
   clearTimeout(expiryTimer);
   if(enabled&&ads.member)expiryTimer=setTimeout(()=>{remember();sync();},Math.min(2147483647,Math.max(1,ads.member.deadline-performance.now()+1)));
   if(card.open)paint();
   badges();
  }
  if(boot){boot.attached=true;boot.sync=sync;boot.canPreview=canPreview;}
  window.addEventListener("board-status",sync);
  window.addEventListener("office-ads",sync);
  setInterval(()=>{if(!document.hidden){sync();if(tg?.initData&&!ads.busy)ads.refresh();}},60000);
  sync();
 }
 return {attach,start,firstPaint,get startupReady(){return boot?.ready;}};
})();
