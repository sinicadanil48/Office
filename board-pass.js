/* Membership is read only. The invoice callback only triggers a fresh server lookup. */
window.OfficeBoard = (() => {
 const byId=id=>document.getElementById(id);
 const date=value=>new Date(value).toLocaleDateString("ru-RU",{day:"2-digit",month:"short",year:"numeric"});
 const crown='<svg viewBox="0 0 40 32" width="32" height="26" aria-hidden="true"><path fill="currentColor" d="M2 5l10 9L20 1l8 13 10-9-5 20H7zm6 23h24v3H8z"/></svg>';
 function attach({ads,tg,player,playerId,active,onChange}){
  const button=byId("boardOpen"),card=byId("boardCard");
  button.innerHTML=crown+"<span>BOARD</span>";
  card.innerHTML=`
   <header><span>СОВЕТ ДИРЕКТОРОВ</span><button aria-label="Закрыть" id="boardClose">×</button></header>
   <div class="bp-face">
    <div class="bp-line"><strong>Board Pass</strong>${crown}</div>
    <div class="bp-line bp-user"><i class="bp-avatar"></i><b></b><em>BOARD</em></div>
    <div id="bpSerial"></div><small id="bpJoined"></small>
   </div>
   <p id="bpExpiry"></p>
   <ul><li><b>Бонусы в один клик</b><span>Без роликов. Общий лимит — 8 за 24 часа.</span></li>
    <li><b>8 часов офлайн вместо 4</b><span>Тот же доход за час, больше времени на сбор.</span></li>
    <li><b>−10% на декор и стили башни</b><span>Скидка видна сразу в магазине.</span></li>
    <li><b>Фирменный стиль</b><span>Золотая эмблема, форма команды, личный вертолёт и знак BOARD в рейтинге.</span></li></ul>
   <button id="bpPay" disabled>Проверяем доступность…</button>
   <small id="bpMessage" role="status"></small>`;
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
  let stars=null,paying=false;
  function paint(){
   const member=ads.member;
   byId("bpSerial").textContent=member?"№ "+String(member.number).padStart(8,"0"):"ПРЕВЬЮ УЧАСТНИКА";
   byId("bpJoined").textContent=member?"В совете с "+date(member.joined):"Личная карта директора";
   byId("bpExpiry").textContent=member?"До "+date(member.until)+" · осталось дней: "+Math.ceil((member.deadline-performance.now())/86400000):"30 дней · без автоматического продления";
   pay.disabled=paying||!stars||!tg?.openInvoice;
   pay.textContent=paying?"Проверяем оплату…":stars?(member?"Продлить":"Вступить")+" на 30 дней · "+stars+" ⭐":"Продажи пока закрыты";
  }
  byId("boardClose").onclick=()=>card.close();
  button.onclick=async()=>{
   message.textContent="";paint();card.showModal();
   if(!tg?.initData){message.textContent="Для покупки откройте игру в Telegram.";return;}
   try{
    const [price]=await Promise.all([ads.board("price"),ads.refresh()]);
    stars=price.stars;
   }catch{message.textContent="Не удалось загрузить данные. Попробуйте позже.";}
   paint();
  };
  pay.onclick=async()=>{
   if(pay.disabled)return;
   paying=true;paint();
   try{
    const result=await ads.purchase((url,callback)=>tg.openInvoice(url,callback));
    message.textContent=result==="active"?"Статус подтверждён":result==="pending"?"Ожидаем подтверждения Telegram. Откройте карту позже.":"Оплата не завершена";
   }catch{message.textContent="Не удалось открыть счёт. Проверьте соединение.";}
   finally{paying=false;paint();}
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
  function sync(){
   const enabled=active();
   if(document.body.classList.contains("bp-active")!==enabled){
    document.body.classList.toggle("bp-active",enabled);onChange();
   }
   if(card.open)paint();
   badges();
  }
  window.addEventListener("board-status",sync);
  window.addEventListener("office-ads",sync);
  setInterval(()=>{if(!document.hidden){sync();if(tg?.initData&&!ads.busy)ads.refresh();}},60000);
  sync();
 }
 return {attach};
})();
