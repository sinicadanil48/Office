import {GameState} from "./gameState.js";
import {OfficeScene} from "./scene3d.js";
import {GameUI} from "./ui.js";
import {AudioEngine} from "./audio.js";

const tg=window.Telegram?.WebApp;
if(tg){try{tg.ready();tg.expand();tg.setHeaderColor?.("#101a2b");tg.setBackgroundColor?.("#0b1422");}catch{}}
const audio=new AudioEngine();
let ui,scene;
const game=new GameState(()=>{});
if(tg?.initDataUnsafe?.user)game.updateUser(tg.initDataUnsafe.user);
scene=new OfficeScene(document.querySelector("#scene"),game,id=>{
  const w=game.data.workers.find(x=>x.id===id);if(!w)return;
  if(w.energy<100){game.boostWorker(id);audio.coin();ui?.toast(`${w.name} получил заряд энергии · +$35`);ui?.render()}
  else ui?.toast(`${w.name} уже полон энергии`);
});
ui=new GameUI(game,audio,scene);
if(tg?.HapticFeedback){const original=ui.toast.bind(ui);ui.toast=(...args)=>{try{tg.HapticFeedback.impactOccurred("light")}catch{};return original(...args)}}
if(game.data.offlineReward>0){
  const reward=game.data.offlineReward,seconds=game.data.offlineSeconds||0;game.data.offlineReward=0;game.save();
  ui.showModal(`<div class="emblem">＄</div><div class="modal-kicker">ПОКА ТЕБЯ НЕ БЫЛО</div><h2>Офис работал!</h2><p>Твоя команда продолжала выполнять задачи. За ${Math.floor(seconds/3600)} ч ${Math.floor(seconds%3600/60)} мин офлайн ты заработал:</p><div class="offline-amount">$${reward.toLocaleString("en-US")}</div><p>Выплата рассчитана с учётом эффективности офлайн-команды.</p><div class="modal-actions"><button class="primary" id="collect-offline">Забрать прибыль</button></div>`);
  document.querySelector("#collect-offline").addEventListener("click",()=>{game.data.money+=reward;game.addXP(Math.floor(reward/40));game.save();audio.coin();ui.closeModal();ui.render()});
}
let last=performance.now(),saveTimer=0,cloudTimer=0,eventTimer=0;
function cloudSave(){
  if(!tg?.CloudStorage?.setItem)return;
  try{tg.CloudStorage.setItem("office-empire-save",JSON.stringify(game.data),()=>{})}catch{}
}
function cloudLoad(){
  if(!tg?.CloudStorage?.getItem)return;
  try{tg.CloudStorage.getItem("office-empire-save",(err,value)=>{
    if(err||!value)return;
    try{const cloud=JSON.parse(value);if((cloud.lastSave||0)>(game.data.lastSave||0)){localStorage.setItem("office-empire-save-v1",value);location.reload()}}catch{}
  })}catch{}
}
cloudLoad();
function loop(now){
  const dt=Math.min(2,(now-last)/1000);last=now;
  game.tick(dt);saveTimer+=dt;cloudTimer+=dt;eventTimer+=dt;
  if(saveTimer>=5){game.save();saveTimer=0;ui.render()}
  if(cloudTimer>=30){cloudSave();cloudTimer=0}
  if(eventTimer>=150){eventTimer=0;if(!game.data.event&&Math.random()<.48){const types=["outage","audit","party"];const type=types[Math.floor(Math.random()*types.length)];game.startEvent(type);ui.toast(type==="party"?"Корпоратив! Доход x2 на 90 секунд":"Новое событие компании",type!=="party");}}
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.addEventListener("pointerdown",()=>audio.unlock(),{once:true});
window.addEventListener("pagehide",()=>{game.save();cloudSave();scene.dispose()});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){last=performance.now();ui.render()}else{game.save();cloudSave()}});
