import {pendingCount,atlasPendingVisuals,afterPaint} from "../property-pending-visuals.mjs?v=ultra8-feedback1";
import {actionQueue,atlasKeys,atlasTarget} from "../property-action-queue.mjs?v=1";
import {ukrainian,english} from "./atlas-locale.mjs?v=property-locale1";
import {paintAtlasGuide} from "./guide.mjs?v=ultra8-v9-softsun1";
import {themes,themeId,themeStatus} from "./themes.mjs?v=50";
import {courses,courseStatus,activeTraining} from "./training.mjs";
import {drinkName} from "./bar-menu.mjs?v=ultra8-v9-softsun1";
import {repairPhase} from "./repair-job.mjs?v=ultra8-v9-softsun1";
import {condition,isMaintainable,maintenanceCost,maintenanceStats} from "./maintenance.mjs";
import {stationIncome,STATION_RATES,STATION_RATE_LIMIT} from "./passive-income.mjs?v=ultra8-v9-softsun1";
import {createPractice,paintPractice} from "./practice.mjs?v=ultra8-v9-softsun1";
import {developmentProgress,purchaseGate,waiterPrice,resaleValue,qualityCoverage,MAX_SHIFT_NET,BASE_SHIFT_COST,WAITER_SHIFT_COST,GUARD_SHIFT_COST} from "./economy.mjs";
import {emotionStyle} from "./guest-emotions.mjs";
import {GUARD_PRICE,securitySpots} from "./security.mjs?v=ultra8-v9-softsun1";
import {shiftView,shiftEvents,shiftModes,liveShift,shiftAdvice,choiceForecast,shiftJournalTotals,activeStaff,standardProgress,atlasStandards} from "./shifts.mjs?v=ultra8-v9-softsun1";
import * as T from "./three.module.js";
import {bounds,catalog,cardLabel,entranceTiles,openEntrances,fits,floor,hand,service,slotNames,stakes,isCustomStake} from "./rules.mjs?v=ultra8-v9-softsun1";
import {casinoRoom} from "./room.mjs?v=ultra8-v9-softsun1";
import {suggest,placementImpact} from "./planner.mjs?v=ultra8-v9-softsun1";
import {planCrew} from "./plan-crew.mjs?v=ultra8-v9-softsun1";
import {visitorAccess,managementAccess} from "./company.mjs?v=ultra8-v9-softsun1";
import {describeStation} from "./station-view.mjs";

const q=x=>document.querySelector(x),curr=new Intl.NumberFormat("ru");
const dollars=n=>"$"+curr.format(n),grid=q("#grid"),panel=q("#pane"),canvas=q("#canvas"),status=q("#notice");
const host=document.body.hasAttribute("data-city")&&window.frameElement?.atlas;
if(!host||typeof host.command!=="function")throw Error("Open Atlas through verified Office City");
let s=host.read();
document.body.hidden=false;
let planActors=null;let practice=null;
const liveRoom=()=>renderer??planActors;
let showGrid=false,showEntrance=false,renderer=null,isInside=false,view="",selected=null,objectFromOverview=false,objectOverviewOpen=false,standardOpen=false,flagshipCertified=false,bet=100,customStake="",color="red",numeric=17,draft=null,guestId=null;
const create=(parent,tag,text="",className="")=>{const el=document.createElement(tag);el.className=className;el.textContent=text;parent.append(el);return el;};
function btn(parent,title,fn,{primary=false,disabled=false}={}){
 const b=create(parent,"button",title,primary?"primary":"");b.type="button";b.disabled=disabled;b.addEventListener("click",fn);return b;
}
const msg={entrance:"Освободи проход перед входной дверью.",placement:"Клетка занята, нет места или перекрывается проход.",locked:"Вход доступен владельцу казино.",
 "development-locked":"Сначала развивай зал и закрывай качественные смены.","not-ready":"Смена ещё не закончилась.","purchase-funds":"Не хватает денег на покупку объекта.","hire-funds":"Не хватает денег на найм сотрудника.","repair-funds":"Не хватает на ремонт","repair-busy":"Дождись завершения обслуживания.","admissions-closed":"Открой вход для гостей перед сменой.",busy:"Дождись завершения текущей операции.",network:"Связь с офисом прервалась. Действие не отправлено. Повтори попытку.","stale-hall":"Зал изменился. Проверь объект и повтори действие.","stale-wallet":"Баланс изменился. Перезапусти Office.",unavailable:"Действие сейчас недоступно.",invalid:"Действие недоступно."};
const admissionsOpen=()=>!s.admissionsEnabled||!s.casino.admissionsClosed&&!s.casino.repairJob;
const freePurchases=()=>s.casino.testPurchases===true;
const canAfford=price=>freePurchases()||s.office.balance>=price;
const shortage=price=>"Не хватает "+dollars(Math.max(0,price-s.office.balance));
const priceLabel=price=>freePurchases()?"Бесплатно":dollars(price);
const purchaseLabel=price=>canAfford(price)?priceLabel(price):shortage(price);
const gate=type=>freePurchases()?{allowed:true}:purchaseGate(s.casino,type);
const canBuy=(type,price)=>gate(type).allowed&&canAfford(price);
const buyLabel=(type,price)=>gate(type).allowed?purchaseLabel(price):dollars(price)+" · "+gate(type).reason;
function developmentCard(parent,compact=false){
 const p=developmentProgress(s.casino),card=row("atlas-subpanel","section",parent);
 const head=row("atlas-subhead","div",card);create(head,"h3","Развитие зала · "+p.stage.title);create(head,"span",(p.rank+1)+"/6","atlas-pill");
 if(compact){
  create(card,"p",p.next?"До «"+p.next.title+"»: смены "+Math.min(p.completed,p.next.completed)+"/"+p.next.completed+" · качество "+Math.min(p.quality,p.next.quality)+"/"+p.next.quality:"Все категории открыты.");return;
 }
 if(p.next){
  const stats=row("reception-progress","div",card);
  standardCounter(stats,"Завершено смен",p.completed,p.next.completed);
  standardCounter(stats,"Качественных",p.quality,p.next.quality);
  const unlocks=Object.keys(p.next.limits).filter(k=>p.next.limits[k]>p.stage.limits[k]);
  const line=row("atlas-next","div",card);
  create(line,"strong","↗ "+p.next.title);
  create(line,"small","Осталось смен: "+Math.max(0,p.next.completed-p.completed,p.next.quality-p.quality)+" · из них качественных: "+Math.max(0,p.next.quality-p.quality));
  const chips=row("atlas-unlocks","div",line);
  for(const key of unlocks)create(chips,"span",(labels[key]??(key==="team"?"Официант":"Охрана"))+" +"+(p.next.limits[key]-p.stage.limits[key]));
  create(line,"small","Качество · охват ≥"+qualityCoverage+"%");
 }else create(card,"p","Все категории и дополнительные места открыты. Развивай рабочий зал и получи стандарт качества.");
}
let exiting=false,uiStamp=0;
const deferredPanel=afterPaint(()=>{if(!hostDisposed)render()});
const atlasQueue=actionQueue(runAtlas,{change:()=>updateQueueIndicator()});
function updateQueueIndicator(){
 const entries=atlasQueue.entries(),el=q('#atlasPending');if(el){const n=pendingCount(entries);el.hidden=!n;el.textContent=n?'↻ '+n:'';}
 renderer?.pendingVisuals(atlasPendingVisuals(entries,s.casino.layout));
}
function repaintCurrent(){
 if(hostDisposed)return;const offset=panel.scrollTop;render();panel.scrollTop=offset;
}
function submitAtlas(action){
 if(exiting||hostDisposed||!host)return {accepted:false,promise:Promise.resolve({ok:false,reason:'closed'})};
 const copy=structuredClone(action),keys=atlasKeys(copy,bounds);
 const context={target:JSON.stringify(atlasTarget(s.casino.layout,copy)),stamp:uiStamp};
 return atlasQueue.submit(copy,keys,context);
}
async function runAtlas(item){
 if(hostDisposed||document.hidden){atlasQueue.cancelWaiting();return {ok:false,reason:'cancelled'}}
 const action=item.action,kind=action.kind;
 try{
  s=host.read();
  if(JSON.stringify(atlasTarget(s.casino.layout,action))!==item.context.target){status.textContent=msg['stale-hall'];return {ok:false,reason:'stale-target'}}
  const command=kind==="build"?{kind,type:action.type,x:action.x,y:action.y,turn:action.turn}:kind==="move"?{kind,id:action.id,x:action.x,y:action.y,turn:action.turn}:action;
  // Wait for earlier confirmed revisions; never optimistically debit or place.
  const r=await host.command(command,s.revision);
  if(!r.ok){
   if(r.reason==='reload'||r.reason==='stale-wallet'||r.reason==='stale-hall')atlasQueue.cancelWaiting(r.reason);
   if(r.reason!=='busy'&&r.reason!=='unavailable')status.textContent=r.reason==="reload"?"Операция требует повторного запуска Office. Не повторяй действие.":msg[r.reason]??msg.invalid;
   else if(r.reason==='unavailable')status.textContent=msg.unavailable;
   if(!hostDisposed)repaintCurrent();return r;
  }
  item.confirmed=true;s=r.state;updateQueueIndicator();status.textContent="";
  // If the player changed tabs or started a new placement, refresh the
  // current context only; no stale callbacks may navigate or clear a draft.
  if(uiStamp!==item.context.stamp&&!hostDisposed)repaintCurrent();
  return {...r,sameView:uiStamp===item.context.stamp};
 }catch{
  atlasQueue.cancelWaiting('uncertain');status.textContent="Подтверждение не получено. Перезапусти Office.";return {ok:false,reason:'uncertain'};
 }
}
async function apply(action){
 const task=submitAtlas(action);if(!task.accepted)return false;
 const r=await task.promise;return r.ok&&r.sameView&&!hostDisposed;
}

const object=()=>s.casino.layout.find(o=>o.id===selected);
const labels={slot:"Автомат",roulette:"Рулетка",blackjack:"Блэкджек",poker:"Покер",bar:"Бар",seat:"Диван",desk:"Стойка"};
function itemAt(x,y){return s.casino.layout.find(o=>{const {w,h}=bounds(o);return x>=o.x&&x<o.x+w&&y>=o.y&&y<o.y+h;});}
function pick(id){
 if(draft||atlasQueue.blocked(["object:"+id]))return;
 const o=s.casino.layout.find(o=>o.id===id);
 if(!o)return;
 guestId=null;objectFromOverview=false;
 selected=id;view=view==="build"||["seat","desk"].includes(o.type)?"furniture":o.type==="bar"?"service":"game";if(view==="service")serviceSection="bar";render();
}
function row(name,tag="div",parent=panel){return create(parent,tag,"",name);}
function setView(next,defer=false){objectFromOverview=false;if(renderer&&draft)showGrid=false;guestId=null;view=next;draft=null;showEntrance=false;status.textContent="";if(defer){uiStamp++;panel.setAttribute("aria-busy","true");renderer?.preview(null,false);deferredPanel.schedule();}else render();}
function gridRender(){
 const guide=showEntrance&&view==="build"&&!draft&&!!accessProblem(currentAccess(s.casino.layout));
 grid.hidden=!guide&&!showGrid&&!!renderer&&(!draft||!!host);
 const plan=q("#plan");plan.hidden=grid.hidden;plan.classList.toggle("editing",!!draft);plan.classList.toggle("entrance-guide",guide);
 if(grid.hidden)return;
 grid.replaceChildren();
 const hiddenItem=draft?.kind==="move"?draft.id:null;
 const waiting=atlasPendingVisuals(atlasQueue.entries(),s.casino.layout);
 const piece=draft&&draft.x!==null&&{...draft,id:draft.id??s.casino.serial+1};
 const test=piece&&validDraft();
 for(let y=0;y<floor.h;y++)for(let x=0;x<floor.w;x++){
  const entrance=entranceTiles.some(([i,j])=>i===x&&j===y);
  const item=itemAt(x,y),chosen=piece&&piece.x===x&&piece.y===y,info=piece?bounds(piece):null;
  const preview=piece&&x>=piece.x&&x<piece.x+info.w&&y>=piece.y&&y<piece.y+info.h;
  const label=draft?`Клетка ${x+1} на ${y+1}`:item?labels[item.type]+` №${item.id}`:null;
  const short=item&&item.id!==hiddenItem&&item.x===x&&item.y===y?{slot:"А",roulette:"Р",blackjack:"БД",poker:"П",bar:"Бар",desk:"С",seat:"Д"}[item.type]:"";
  let e;
  if(label){
   e=btn(grid,short,()=>{if(draft)chooseCell(x,y);else pick(item.id);});
   e.setAttribute("aria-label",label);if(draft)e.setAttribute("aria-pressed",String(!!chosen));
  }else e=create(grid,"span",entrance?"↓":"");
  if(item&&item.id!==hiddenItem)e.classList.add("occupied");
  if(entrance){e.classList.add("exit-cell");if(guide||draft)e.textContent="↓";}
  if(preview){
   e.classList.add(test?"valid":"invalid");
   if(chosen)e.textContent=["↓","→","↑","←"][piece.turn];
  }
  if(chosen)e.classList.add("chosen");
  const pendingCell=waiting.find(o=>{const b=bounds(o);return x>=o.x&&x<o.x+b.w&&y>=o.y&&y<o.y+b.h;});
  if(pendingCell){e.classList.add(pendingCell.kind==="sell"?"pending-sale":"pending-placement");if(!e.textContent)e.textContent="↻";}
  if(item&&item.id!==hiddenItem)e.dataset.type=item.type;
  if(draft&&label){
   const description=preview?(test?"Можно поставить":"Занято или нет прохода"):item&&item.id!==hiddenItem?labels[item.type]:"";
   if(description)e.setAttribute("aria-description",description);
  }
 }
}
function stationList(){
 create(panel,"h2","Игровой зал");
 if(!s.casino.layout.some(o=>["slot","roulette","blackjack","poker"].includes(o.type))){
  create(panel,"p","Установи первый автомат или игровой стол.");
  btn(panel,"Строить",()=>setView("build"),{primary:true});return;
 }
 create(panel,"p","Выбери стол или автомат для бесплатной игры или наблюдения за гостями.");
 const list=row("items");for(const o of s.casino.layout.filter(x=>["slot","roulette","blackjack","poker"].includes(x.type)))
  btn(list,labels[o.type]+" №"+o.id,()=>pick(o.id));
 if(s.casino.open)btn(panel,"Вернуться к партии",()=>pick(s.casino.open.station),{primary:true});
}
function cardLine(parent,label,cards,hide=false){
 create(parent,"p",label+(hide?"":" · "+hand(cards)));
 const row=create(parent,"div","","cards");
 cards.forEach((card,i)=>{const text=hide&&i>0?"♦":cardLabel(card);create(row,"span",text,"card "+(hide&&i>0?"back":/[♥♦]/.test(text)?"red":""));});
}
const resultNames={win:"Выигрыш",loss:"Ставка не сыграла",push:"Ничья",bust:"Перебор",blackjack:"Блэкджек"};
function receipt(r){
 const net=r.credit-r.stake;
 create(panel,"h3",resultNames[r.result]);
 if(r.kind==="slot"){const items=row("reels");for(const v of r.reels)create(items,"span",slotNames[v],"token");}
 if(r.kind==="roulette"){const items=row("reels");const t=create(items,"span",String(r.number),"token roulette "+r.color);t.setAttribute("aria-label",r.number+" · "+{red:"красное",black:"чёрное",green:"зеро"}[r.color]);}
 if(r.kind==="blackjack"){cardLine(panel,"Твоя рука",r.player);cardLine(panel,"Дилер",r.dealer);}
 create(panel,"p",net===0?"Ставка возвращена.":net>0?"На общий баланс: +"+dollars(net)+" с учётом ставки.":"С общего баланса: −"+dollars(-net)+".");
}
function stopPractice(){
 if(!practice)return;
 clearTimeout(practice.timer);liveRoom()?.practiceRelease?.();practice=null;
}
function showPractice(item){
 if(s.casino.repairJob){status.textContent=msg["repair-busy"];return;}
 if(practice&&practice.id!==item.id)stopPractice();
 if(!liveRoom()?.practiceRequest?.(item.id)){
  status.textContent="Нет свободного рабочего места. Проверь проход к объекту.";return;
 }
 practice={id:item.id,session:createPractice(item.type),waiting:!liveRoom()?.practiceReady?.(item.id),busy:false,timer:null};
 render();
}
function updatePracticeStatus(){
 if(!practice)return;
 const room=liveRoom();
 if(!room?.practiceActive?.(practice.id)){stopPractice();if(view==="game")render();return;}
 if(practice.waiting&&room.practiceReady(practice.id)){practice.waiting=false;render();}
}
function drawPractice(){
 const root=panel.querySelector("[data-practice]");
 if(!practice||!root)return;
 root.replaceChildren();
 const head=row("atlas-subhead","div",root);create(head,"h3","Свободная игра");btn(head,"Выйти",()=>{stopPractice();render();});
 create(root,"p","Без ставок и наград. Баланс Office не меняется.","practice-note");
 if(practice.waiting){create(root,"p","Гости завершают свою игру. Место забронировано, подожди немного.","practice-progress");return;}
 const body=row("practice-body","div",root);
 paintPractice(body,practice.session,(kind,value)=>{
  if(!practice||practice.waiting||practice.busy||!liveRoom()?.practiceReady?.(practice.id))return;
  const result=practice.session.action(kind,value);if(!result.ok)return;
  if(result.animation){
   const {id,session}=practice,task=practice;
   liveRoom()?.practiceAction?.(id,session.state.type,result.animation,session.state);
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   const duration=reduced?0:result.animation==="spin"?1350:result.animation==="deal"?2950:result.animation==="reveal"?1850:700;
   if(duration){task.busy=true;task.timer=setTimeout(()=>{if(practice===task){task.busy=false;drawPractice();}},duration);}
  }
  drawPractice();
 },practice.busy);
}
function game(){
 const o=object();if(!o)return stationList();
 create(panel,"h2",labels[o.type]+" №"+o.id);
 if(practice?.id===o.id){
  const box=row("atlas-subpanel practice-panel");box.dataset.practice="";drawPractice();if(!practice.waiting)return;
 }
 if(!practice){const intro=row("atlas-subpanel practice-panel");const head=row("atlas-subhead","div",intro);
 create(head,"h3","Свободная игра");create(head,"span","Бесплатно","atlas-pill");
 create(intro,"p","Играй сам без ставок и наград. Баланс Office не меняется.");
 btn(intro,"Играть",()=>showPractice(o),{primary:true,disabled:!!s.casino.repairJob});}
 if(o.type==="poker"){
  const status=row("atlas-subpanel");status.dataset.pokerStatus="";
  const head=row("atlas-subhead","div",status);create(head,"h3","Раздача сейчас");create(head,"span","—","atlas-pill").dataset.pokerSeats="";
  create(status,"p","—").dataset.pokerPhase="";
  updatePoker();if(!practice)maintenanceCard(o);return;
 }
 objectStatusCard(o);
}
function beginBuild(type,id=null){
 if(id&&atlasQueue.blocked(["object:"+id]))return;
 if(s.casino.repairJob){status.textContent=msg["repair-busy"];return;}
 if(!id&&!gate(type).allowed){status.textContent=gate(type).reason;return;}
 const old=id?s.casino.layout.find(o=>o.id===id):null;
 draft={kind:old?"move":"build",type,x:old?.x??null,y:old?.y??null,turn:old?.turn??0,...(id?{id}:{})};
 if(!old)locateDraft();
 view="build";render();
}
function planningLayout(){
 const pending=atlasQueue.entries().filter(e=>!e.confirmed&&['build','move'].includes(e.action.kind));
 const moved=new Set(pending.filter(e=>e.action.kind==='move').map(e=>e.action.id));
 return [...s.casino.layout.filter(o=>!moved.has(o.id)),...pending.map((e,i)=>({...e.action,id:e.action.id??-(i+1)}))];
}
function locateDraft(){
 const spot=suggest(planningLayout(),{...draft,id:draft.id??s.casino.serial+1},{team:s.casino.team,guard:Boolean(s.casino.guard)});
 if(spot){Object.assign(draft,spot);draft.autoUnavailable=false;}
 else draft.autoUnavailable=true;
}
function chooseCell(x,y){
 if(!draft)return;
 draft={...draft,x,y,autoUnavailable:false};render();
}
function validDraft(){
 return !!draft&&draft.x!==null&&!atlasQueue.blocked(atlasKeys(draft,bounds))&&fits(planningLayout(),{...draft,id:draft.id??s.casino.serial+1});
}
const accessCache=new WeakMap(),managementCache=new WeakMap();
function currentManagement(layout){let access=managementCache.get(layout);if(!access){access=managementAccess(layout);managementCache.set(layout,access);}return access;}
function currentAccess(layout){
 let access=accessCache.get(layout);
 if(!access){access=visitorAccess(layout);accessCache.set(layout,access);}
 return access;
}
function accessProblem({listed,reachable}){
 if(!listed.length||listed.length===reachable.length)return "";
 if(listed.some(o=>o.type==="bar"&&!reachable.includes(o)))return "Нет прохода к лицевой стороне бара. Поверни стойку или выбери другое место.";
 if(!reachable.length)return "Гости не могут пройти от входа. Освободи проход к автомату, столу или бару.";
 return "От входа доступны "+reachable.length+" из "+listed.length+" игровых объектов и баров.";
}
const buildDetails={slot:"Игровое место",roulette:"Игровой стол",blackjack:"Игровой стол",poker:"Дилер · 3 места",bar:"Заказы гостей",desk:"Встреча гостей",seat:"Места для ожидания"};
let buildSection="catalog",serviceSection="bar",themeOpen=false;
const offsets={catalog:0,placed:0};
function switchSection(key,choose){
 choose(key);render();panel.querySelector('[data-section="'+key+'"]')?.focus({preventScroll:true});
}
function sectionButtons(parent,label,selected,options,choose){
 const nav=row("atlas-segments","div",parent);nav.setAttribute("role","group");nav.setAttribute("aria-label",label);
 for(const [key,text] of options){
  const button=btn(nav,text,()=>switchSection(key,choose));button.dataset.section=key;button.setAttribute("aria-pressed",String(key===selected));
 }
 return nav;
}
function itemCard(rail,type,title,detail,amount,action,disabled=false){
 const button=btn(rail,"",action,{disabled});button.className="build-card";
 const art=create(button,"span","","build-art"),img=create(art,"img");img.alt="";img.width=420;img.height=270;img.decoding="async";img.draggable=false;
 img.src=new URL("./build-previews/"+type+".webp",import.meta.url).href;
 create(button,"strong",title);create(button,"span",detail,"build-detail");
 create(button,"span",amount,"build-price");return button;
}
function themePanel(){
 if(!s.themeEnabled)return;
 const card=row("atlas-subpanel theme-panel","details");card.open=themeOpen;
 create(card,"summary","Оформление зала · "+themes[themeId(s.casino)].title);
 card.addEventListener("toggle",()=>{themeOpen=card.open});
 create(card,"p","Меняется только дизайн стен и ковра. План зала, гости и доход остаются прежними.");
 const list=row("theme-grid","div",card);
 for(const id of Object.keys(themes)){
  const t=themeStatus(s.casino,id),b=btn(list,"",async()=>{if(await apply({kind:"theme",theme:id}))render();},{disabled:!t.allowed||t.selected,primary:t.selected});
  b.className="theme-option"+(t.selected?" selected":"");b.dataset.themeId=id;
  const img=create(b,"img","","theme-art");img.alt="";img.width=640;img.height=360;img.loading="lazy";img.decoding="async";img.draggable=false;img.src=new URL("./build-previews/theme-"+id+".webp?v=guide1",import.meta.url).href;
  const swatch=create(b,"span","","theme-swatch");swatch.style.setProperty("--wall",t.colors[0]);swatch.style.setProperty("--carpet",t.colors[1]);swatch.style.setProperty("--trim",t.colors[2]);
  create(b,"strong",t.title);create(b,"small",t.selected?"✓ Выбрано":t.allowed?"Доступно":"Этап "+(t.rank+1));
 }
}
function buildingRail(){
 const catalogView=buildSection==="catalog",items=s.casino.layout;
 sectionButtons(panel,"Предметы",buildSection,[["catalog","Каталог"],["placed","В зале · "+items.length]],key=>{buildSection=key;});
 if(catalogView)themePanel();
 if(!catalogView&&!items.length){create(panel,"p","В зале пока пусто. Выбери первый предмет в каталоге.");return;}
 const top=row("build-rail-head");create(top,"span",catalogView&&items.length>=38?"Лимит · 38 предметов":catalogView?"Выбери предмет · листай вбок":"Перенос и продажа");
 const paging=row("build-paging","span",top);
 const rail=row("build-rail");rail.setAttribute("aria-label",catalogView?"Каталог предметов":"Предметы в зале");
 const scroll=delta=>rail.scrollBy({left:delta*(rail.firstElementChild?.offsetWidth+8||132),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 const prev=btn(paging,"‹",()=>scroll(-1)),next=btn(paging,"›",()=>scroll(1));
 prev.setAttribute("aria-label","Предыдущие предметы");next.setAttribute("aria-label","Следующие предметы");
 if(catalogView){
  for(const [type,info] of Object.entries(catalog)){
   const card=itemCard(rail,type,info.title,buildDetails[type]+" · "+info.w+"×"+info.h,buyLabel(type,info.cost),()=>beginBuild(type),!canBuy(type,info.cost)||items.length>=38);
   card.dataset.itemType=type;
   if(s.passiveEnabled&&Object.hasOwn(STATION_RATES,type))create(card,"span",rateLabel(STATION_RATES[type]),"atlas-passive-item");
   if(items.some(o=>o.type===type))create(card.querySelector(".build-art"),"span","×"+items.filter(o=>o.type===type).length,"placed-count");
  }
 }else for(const item of items){
  const card=itemCard(rail,item.type,labels[item.type]+" №"+item.id,buildDetails[item.type],"Управление",()=>{selected=item.id;view="furniture";render();});
  card.dataset.placedId=item.id;
  if(s.passiveEnabled&&Object.hasOwn(STATION_RATES,item.type))create(card,"span",rateLabel(stationIncome(s.casino).byId[item.id]??0),"atlas-passive-item");
 }
 const current=buildSection,update=()=>{
  offsets[current]=rail.scrollLeft;
  prev.disabled=rail.scrollLeft<2;next.disabled=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-2;
 };
 rail.scrollLeft=offsets[current];update();rail.addEventListener("scroll",update,{passive:true});
 requestAnimationFrame(()=>{if(rail.isConnected)update();});
}
function construction(){
 create(panel,"h2",draft?"Поставь на сетке":"Строить");
 if(draft){
  const valid=validDraft(),item=catalog[draft.type],b=bounds(draft);
  const info=row("placement");
  create(info,"strong",item.title+" · "+b.w+"×"+b.h+" · "+draft.turn*90+"°");
  const candidate=valid&&{...draft,id:draft.id??s.casino.serial+1};
  const impact=candidate&&placementImpact(planningLayout(),candidate,undefined,{team:s.casino.team,guard:Boolean(s.casino.guard)}),draftAccess=impact&&visitorAccess(impact.layout);
  const notices=[];
  if(impact){
   if(impact.lost.length){
    const labels=impact.lost.slice(0,2).map(o=>catalog[o.type].title+" №"+o.id+(o.type==="seat"?" ("+o.has+" из "+o.had+" мест)":""));
    notices.push("Потеряют доступ: "+labels.join(", ")+(impact.lost.length>2?" и ещё "+(impact.lost.length-2):"")+".");
   }
   if(impact.guardLost)notices.push("Пост охраны станет недоступен.");
   if(impact.staffLost)notices.push("Рабочих позиций официантов станет меньше: "+impact.staffLost.had+" → "+impact.staffLost.has+".");
   if(impact.issue)notices.push(impact.issue.reason);
   if(!notices.length){const generic=accessProblem(draftAccess);if(generic)notices.push(generic);}
   if(!notices.length&&s.casino.guard&&!impact.after.guardPost)notices.push("У входа не осталось места для охраны.");
  }
  const problem=notices.join(" ");
  create(info,"span",draft.x===null?"Выбери клетку":!valid?"Занято / проход":problem?"Проверь проход":"Свободно");
  const help=row("placement-help");
  create(help,"span","Коснись клетки для переноса");
  btn(help,"Другое место",()=>{locateDraft();render();});
  if(host&&renderer)btn(info,showGrid?"3D":"План",()=>{showGrid=!showGrid;render();});
  const c=row("controls");
  btn(c,"Повернуть",()=>{draft.turn=(draft.turn+1)%4;render();});
  btn(c,draft.kind==="move"?"Подтвердить перенос":!gate(draft.type).allowed?gate(draft.type).reason:!canAfford(item.cost)?shortage(item.cost)+" на покупку":freePurchases()?"Поставить бесплатно":"Поставить за "+dollars(item.cost),async()=>{
   if(!validDraft())return;
   const submitted={...draft},placed=submitted.kind==="build",task=submitAtlas(submitted);if(!task.accepted)return;
   if(document.activeElement?.closest?.(".controls"))document.activeElement.disabled=true;
   // Clear the local placement controls immediately, reserve cells in the
   // queue, and let the next catalog selection work while the server responds.
   selected=null;setView("build",true);
   const result=await task.promise;if(result.ok&&!hostDisposed){status.textContent=(placed?"Установлено · ":"Перенесено · ")+item.title;}

  },{primary:true,disabled:!valid||(draft.kind==="build"&&!canBuy(draft.type,item.cost))});
  btn(c,"Отмена",()=>setView("build"));
  if(draft.autoUnavailable)create(panel,"p","Нет безопасного автоматического места. Поверни предмет или выбери клетку вручную.","access-note");
  if(problem)create(panel,"p",problem+" Можно подтвердить вручную.","access-note");
  return;
 }
 const problem=accessProblem(currentAccess(s.casino.layout));
 if(problem)create(panel,"p",problem,"access-note");
 if(problem){
  const entrance=btn(panel,showEntrance?"Скрыть план входа":"Показать вход на плане",()=>{showEntrance=!showEntrance;render();q('[data-entrance-guide]')?.focus({preventScroll:true});});
  entrance.dataset.entranceGuide="";entrance.setAttribute("aria-expanded",String(showEntrance));entrance.setAttribute("aria-controls","plan");
  if(showEntrance){
   create(panel,"p","Жёлтые стрелки — клетки сразу за дверью. Оставь проход к автомату, столу или стойке. Нажми предмет на плане, чтобы перенести его.","access-note");
   return;
  }
 }
 buildingRail();
}
function readStation(item,access=currentManagement(s.casino.layout)){
 return describeStation(item,access,liveRoom()?.stationStatus?.(item.id)??null);
}
const paintedTextCache=new WeakMap();
function setStationText(el,text){
 if(!el)return;
 const painted=el.textContent;if(painted===text)return;
 // atlas-locale records source text and paints it asynchronously. Comparing
 // an already translated label to Russian alone forced endless DOM mutations.
 const lang=document.documentElement.lang;
 if(lang==="uk"||lang==="en"){
  let entry=paintedTextCache.get(el);
  if(entry?.text!==text||entry?.lang!==lang){entry={text,lang,localized:(lang==="uk"?ukrainian:english)(text)};paintedTextCache.set(el,entry);}
  if(painted===entry.localized)return;
 }
 el.textContent=text;
}
function usageLabel(id){
 const m=liveRoom()?.stationUsage?.(id);if(!m)return "";
 if(m.samples<10)return "Загрузка: сбор данных";
 return "Загрузка: "+m.percent+"% · "+m.samples+" наблюдений";
}
function paintStation(card,info){
 const status=card.querySelector("[data-object-status]");
 setStationText(status,info.status);if(status&&status.dataset.tone!==info.tone)status.dataset.tone=info.tone;
 const usage=card.querySelector("[data-object-usage]");if(usage){const label=usageLabel(info.id);usage.hidden=!label;setStationText(usage,label);}
 const issue=card.querySelector("[data-object-issue]");
 setStationText(card.querySelector("[data-object-detail]"),info.detail+(!issue&&info.issue&&info.issue!==info.detail?" · "+info.issue:""));
 if(issue){
  issue.hidden=!info.issue||info.issue===info.detail;setStationText(issue,info.issue);
 }
}
function maintenanceCard(item){
 if(!s.maintenanceEnabled||!isMaintainable(item))return;
 const value=condition(item),cost=maintenanceCost(item),card=row("atlas-subpanel maintenance-card");
 const job=s.casino.repairJob;
 const head=row("atlas-subhead","div",card);create(head,"h3","Техобслуживание");
 create(head,"span",value+"%","atlas-pill");
 const meter=create(card,"progress","");meter.max=100;meter.value=value;meter.setAttribute("aria-label","Состояние оборудования");
 create(card,"p",value<55?"Нужна профилактика: меньше гостей удаётся обслужить за смену.":"Износ растёт только после завершённой смены.");
 create(card,"small","Пассивный доход аппаратов не меняется.");
 if(job){
  if(job.id===item.id)repairProgressCard(card,job);
  else create(card,"p","Техник обслуживает другой объект.");
 }else if(cost){
  if(s.office.balance<cost)create(card,"p","Не хватает на ремонт","access-note");
  else btn(card,"Обслужить · "+dollars(cost),async()=>{if(await apply({kind:"repair",id:item.id}))render();},{disabled:!!s.casino.operatingShift||!!practice,primary:value<55});
  if(s.casino.operatingShift)create(card,"small","Профилактика доступна между сменами.");
 }else create(card,"p","Оборудование в порядке.");
}
function repairProgressCard(card,job){
 const progress=create(card,"progress","");progress.dataset.repairMeter="";progress.max=100;
 const detail=create(card,"p","");detail.dataset.repairDetail="";
 create(card,"small","Стоимость уже оплачена. Можно выйти из казино; обслуживание завершится автоматически.");
 refreshRepairProgress();
}
function refreshRepairProgress(){
 const job=s.casino.repairJob,phase=repairPhase(job,Date.now());if(!phase)return;
 const desc=({arrival:"Техник идёт к объекту",service:"Техник обслуживает оборудование",depart:"Техник завершил работу и выходит",done:"Обслуживание завершено"})[phase.phase]+" · "+Math.ceil(phase.remaining/1000)+" сек.";
 for(const el of panel.querySelectorAll("[data-repair-meter]"))el.value=phase.percent;
 for(const el of document.querySelectorAll("[data-repair-detail]"))setStationText(el,desc);
}
function maintenanceOverview(){
 if(!s.maintenanceEnabled)return;
 const m=maintenanceStats(s.casino.layout);if(!m.total)return;
 const section=row("atlas-subpanel maintenance-overview");
 const head=row("atlas-subhead","div",section);create(head,"h3","Состояние зала");create(head,"span",m.average+"%","atlas-pill");
 create(section,"p","Требует обслуживания: "+m.needs+" · Критический износ: "+m.worn);
 if(s.casino.repairJob)repairProgressCard(section,s.casino.repairJob);
 if(m.worst)btn(section,"Проверить · "+labels[m.worst.type]+" №"+m.worst.id,()=>{selected=m.worst.id;guestId=null;objectFromOverview=true;view="furniture";render();});
 else create(section,"small","Все рабочие объекты обслужены.");
}
function objectStatusCard(item){
 const card=row("atlas-subpanel object-inspection");card.dataset.objectInspection=item.id;
 const head=row("atlas-subhead","div",card);create(head,"h3","Работа объекта");
 create(head,"span","","object-state").dataset.objectStatus="";
 create(card,"p","").dataset.objectDetail="";
 create(card,"p","","access-note").dataset.objectIssue="";
 create(card,"small","","object-usage").dataset.objectUsage="";
 paintStation(card,readStation(item));
 maintenanceCard(item);
}
function objectOverview(){
 if(!s.casino.layout.length)return;
 const card=row("atlas-subpanel object-overview","details");card.dataset.objectOverview="";
 const summary=create(card,"summary","Объекты в зале");summary.dataset.objectSummary="";
 card.open=objectOverviewOpen;
 create(card,"p","Нажми объект, чтобы проверить его работу или перенести.");
 create(card,"small","Загрузка: доля занятых или зарезервированных мест / заказов за текущий вход. Наблюдение не включает паузы и личную игру.");
 row("object-live-list","div",card).dataset.objectList="";
 card.addEventListener("toggle",()=>{objectOverviewOpen=card.open;if(card.open)updateObjectPanels();});
 updateObjectPanels();
}
function updateObjectPanels(){
 const single=panel.querySelector("[data-object-inspection]");
 if(single){const item=s.casino.layout.find(o=>String(o.id)===single.dataset.objectInspection);if(item)paintStation(single,readStation(item));}
 const overview=panel.querySelector("[data-object-overview]");if(!overview)return;
 const access=currentManagement(s.casino.layout),list=overview.querySelector("[data-object-list]"),items=s.casino.layout;
 const count=items.filter(o=>(access.availability[o.id]??0)>0).length;
 setStationText(overview.querySelector("[data-object-summary]"),"Объекты в зале · "+count+"/"+items.length+" работают");
 if(!overview.open)return;
 for(const node of [...list.children])if(!items.some(o=>String(o.id)===node.dataset.objectId))node.remove();
 for(const item of items){
  let card=[...list.children].find(n=>n.dataset.objectId===String(item.id));
  const info=readStation(item,access);
  if(!card){
   card=btn(list,"",()=>{selected=item.id;guestId=null;objectFromOverview=true;view="furniture";render();});
   card.className="object-live-row";card.dataset.objectId=item.id;
   const body=row("object-live-meta","span",card);create(body,"strong",info.title);
   create(body,"small","").dataset.objectDetail="";
   create(body,"small","","object-usage").dataset.objectUsage="";
   create(card,"span","","object-state").dataset.objectStatus="";
  }
  paintStation(card,info);
 }
}
const passiveBadge=create(q("#balance").parentElement,"small","","atlas-passive-badge");
function renderBalance(){
 const el=q("#balance"),value=dollars(s.office.balance);
 setStationText(el,value);
 const size=value.length>18?"long":value.length>12?"medium":"regular";
 if(el.dataset.amountSize!==size)el.dataset.amountSize=size;
}
function rateLabel(rate){return (rate>0?"+":"")+dollars(rate)+"/с";}
function showStationIncome(){
 const total=s.office.totalRate;
 if(Number.isFinite(total)){
  if(passiveBadge.hidden)passiveBadge.hidden=false;
  const rate=String(Math.round(total))+":"+Boolean(s.office.totalRateEstimated);
  if(passiveBadge.dataset.rate!==rate){passiveBadge.dataset.rate=rate;setStationText(passiveBadge,"Общий доход: "+(s.office.totalRateEstimated?"≈":"")+rateLabel(Math.round(total)));}
  if(!passiveBadge.dataset.totalTitle){passiveBadge.dataset.totalTitle="1";passiveBadge.title="Доход офиса, аренда и аппараты уже входят в общий счётчик.";}return;
 }
 const rate=s.passiveEnabled?stationIncome(s.casino).rate:null;
 passiveBadge.hidden=rate===null;
 if(rate===null||passiveBadge.dataset.rate===String(rate))return;
 passiveBadge.dataset.rate=String(rate);
 delete passiveBadge.dataset.totalTitle;
 setStationText(passiveBadge,"Аппараты: "+rateLabel(rate));
 passiveBadge.title="Доход аппаратов поступает на баланс примерно каждые 15 секунд, пока Office открыт. Офлайн не начисляется. Общий предел: "+dollars(STATION_RATE_LIMIT)+"/с.";
}
function furniture(){
 const item=object();if(!item)return construction();
 create(panel,"h2",labels[item.type]+" №"+item.id);
 const {w,h}=bounds(item);
 create(panel,"p",catalog[item.type].title+" · "+w+"×"+h+" · "+item.turn*90+"°");
 objectStatusCard(item);
 if(s.passiveEnabled&&Object.hasOwn(STATION_RATES,item.type)){
  const rate=stationIncome(s.casino).byId[item.id]??0;
  create(panel,"p",rate>0?"Доход объекта: "+rateLabel(rate)+" пока Office открыт.":"Доход аппарата: $0/с. Нужен работающий проход и, для стола, место дилера.","atlas-passive-detail");
  if(rate>0&&item.paidCost>0)create(panel,"small","Окупаемость покупки только доходом объекта: "+Math.ceil(item.paidCost/rate/60)+" мин. активного Office.","atlas-passive-detail");
 }
 const c=row("controls");
 btn(c,"Перенести",()=>beginBuild(item.type,item.id),{primary:true,disabled:!!s.casino.repairJob});
 btn(c,"Продать",()=>{view="sale";render();},{disabled:!!s.casino.repairJob||item.id===s.casino.open?.station});
 if(objectFromOverview)btn(panel,"К объектам зала",()=>{selected=null;serviceSection="bar";objectOverviewOpen=true;setView("service");});
}
function sale(){
 const item=object();if(!item)return construction();
 create(panel,"h2","Убрать "+catalog[item.type].title.toLowerCase()+"?");
 create(panel,"p",item.paid?"Вернётся "+dollars(resaleValue(item))+".":item.testGranted?"Предмет получен бесплатно в тестовом режиме. Возврата денег нет.":"Это стартовый предмет. Возврата денег за него нет.");
 const c=row("controls");btn(c,"Подтвердить продажу",async()=>{const task=submitAtlas({kind:"sell",id:item.id});if(!task.accepted)return;if(document.activeElement?.closest?.(".controls"))document.activeElement.disabled=true;selected=null;setView("build",true);await task.promise;},{primary:true,disabled:atlasQueue.blocked(["object:"+item.id])});
 btn(c,"Отмена",()=>setView("furniture"));
}
const decisionHelp={
 space:"Свободные автоматы и столы примут больше гостей. Стойка встречи усилит эффект.",
 lounge:"Диваны дают место тем, кто не попал к бару или столам.",
 counter:"Помощь у стойки добавит до двух заказов.",
 floor:"Официанты позаботятся об ожидающих, если есть диваны.",
 welcome:"Стойка встречи направит гостей на свободные места.",
 drinks:"Если бар и официанты свободны, они примут больше заказов."
};
async function shiftHire(){
 if(await apply({kind:"team"}))render();
}
function shiftTips(k,modes){
 const mode=modes.find(m=>m.id===s.casino.operatingShift?.mode)??modes.find(m=>m.id==="regular");
 const advice=shiftAdvice(k,mode);
 if(!advice.length)return false;
 const card=row("shift-advice");
 create(card,"h3",s.casino.operatingShift?"Для следующей смены":"Как разгрузить зал");
 for(const tip of advice){
  const pair=row("shift-action","div",card);create(pair,"p",tip.text);
  if(tip.target==="hire"){
   btn(pair,"Нанять · "+buyLabel("team",waiterPrice(k.staff)),shiftHire,{disabled:!canBuy("team",waiterPrice(k.staff))});
  }else{
   const item=catalog[tip.target];
   btn(pair,item.title+" · "+buyLabel(tip.target,item.cost),()=>beginBuild(tip.target),{disabled:!canBuy(tip.target,item.cost)});
  }
 }
 return advice.some(tip=>tip.target==="hire");
}
const shiftHud=q("#shift-live");
shiftHud.addEventListener("click",()=>{serviceSection="shift";selected=null;setView("service");});
let visibleFlow="",trainingKey="",visibleTraining={};
function liveTrainingState(){
 if(!s.trainingEnabled||s.casino.trainingVersion!==1)return {};
 const sig=JSON.stringify([s.casino.layout.map(({id,type,x,y,turn})=>[id,type,x,y,turn]),s.casino.team,s.casino.guard,s.casino.training]);
 if(sig!==trainingKey){trainingKey=sig;visibleTraining=activeTraining(s.casino,shiftView(s.casino).usable);}
 return visibleTraining;
}
function refreshLive(force=false){
 const flow=liveShift(s.casino,Date.now());
 const badge=panel.querySelector("[data-atlas-shift]");
 if(badge&&flow){
  const next={decision:"Нужно решение",service:"Смена идёт",ready:"Забрать выручку"}[flow.phase];
  setStationText(badge,next);
 }
 const trained=liveTrainingState(),theme=s.themeEnabled?themeId(s.casino):"classic";
 const app=q("#app");if(app.dataset.theme!==theme)app.dataset.theme=theme;
 const key=JSON.stringify(flow)+":"+flagshipCertified+":"+(s.casino.repairJob?.started??"")+":"+admissionsOpen()+":"+JSON.stringify(trained)+":"+theme;
 if(force||key!==visibleFlow){liveRoom()?.update(s.casino.layout,s.casino.team,flow,Boolean(s.casino.guard),flagshipCertified,s.casino.repairJob??null,admissionsOpen(),trained,theme);visibleFlow=key;}
 shiftHud.hidden=!isInside||!!view||!flow;
 if(shiftHud.hidden)return;
 const phase={decision:"Нужно решение",service:"Смена идёт",ready:"Готова к закрытию"}[flow.phase];
 const detail=flow.phase==="ready"?"Забери выручку в «Бар и команда»":
  `Спрос: ${flow.demand} · План: игра ${flow.played}, бар ${flow.drinks}, очередь ${flow.missed}`;
 const content=`${shiftModes[flow.mode]} · ${phase}`;
 if(shiftHud.dataset.label!==content||shiftHud.dataset.detail!==detail){
  shiftHud.replaceChildren();create(shiftHud,"strong",content);create(shiftHud,"span",detail);
  shiftHud.dataset.label=content;shiftHud.dataset.detail=detail;
 }
}
function updatePoker(){
 const card=panel.querySelector("[data-poker-status]"),item=object();
 if(!card||item?.type!=="poker")return;
 const v=liveRoom()?.pokerStatus?.(item.id);
 const phase=({waiting:"Ожидает игроков",deal:"Дилер раздаёт карты",chips:"Игроки кладут фишки",raise:"Гость удваивает фишки",fold:"Гость сбрасывает карты",reveal:"Дилер открывает общие карты",showdown:"Вскрытие карт",result:"Итог раздачи"})[v?.phase];
 const current=liveRoom()?.stationStatus?.(item.id),places=current?.seats??0;
 const label=v?(v.seats?.length??0)+" / "+places+" места":"Нет прохода к дилеру";
 const text=v?(v.phase==="waiting"?(v.groupPhase==="gather"?"Группа из "+v.groupSize+" гостей подходит к столу":v.groupPhase==="lower"?"Группа из "+v.groupSize+" гостей садится вместе":v.seats.length>=2?"Группа заняла места · дилер готовит раздачу":"Ожидает группу от двух гостей"):phase+" · раздача "+v.number):"Оставь свободными проходы к столу.";
 for(const [sel,value] of [["[data-poker-seats]",label],["[data-poker-phase]",text]]){
  const node=card.querySelector(sel);setStationText(node,value);
 }
}
function updateBarLive(){
 const team=panel.querySelector("[data-helpers]");
 if(team){
  const active=liveRoom()?.barStatus()?.assisted??0;
  const label="Помогли подать за визит · "+active;
  setStationText(team,label);
 }
 const note=panel.querySelector("[data-bar-live]");if(!note)return;
 const info=liveRoom()?.barStatus();
 const list=panel.querySelector("[data-lines]");
 if(list&&info?.counters){
  const signature=JSON.stringify(info.counters);
  if(list.dataset.signature!==signature){
   list.dataset.signature=signature;list.replaceChildren();
   for(const c of info.counters){
    const line=row("counter-line","div",list);
    create(line,"strong","№"+c.id);
    const slots=row("counter-slots","div",line);
    for(let i=0;i<c.capacity;i++)create(slots,"i","","").dataset.busy=String(i>=c.ready);
    create(line,"span",c.waiting?"Ждут подачи":c.mixing?"Готовим":c.drinking?"Заказ у гостя":c.ready?"Свободно":"Занято");
    create(line,"small",c.helper?"С официантом":"Бармен");
    if(c.orders?.length)create(line,"small",c.orders.filter(o=>o.state!=="done").map(o=>drinkName(o.drink)).join(" · "),"counter-drinks");
   }
  }
 }
 for(const node of panel.querySelectorAll("[data-bar-menu]"))setStationText(node,String(info?.menu?.[node.dataset.barMenu]??0));
 for(const node of panel.querySelectorAll("[data-order-metric]")){
  const value=String(info?.[node.dataset.orderMetric]??"—");
  setStationText(node,value);
 }
 const access=currentAccess(s.casino.layout);
 const total=s.casino.layout.filter(o=>o.type==="bar").length;
 const inaccessible=total-access.reachable.filter(o=>o.type==="bar").length;
 const badge=panel.querySelector("[data-bar-count]");
 const label=info?"Работает "+info.bars+" из "+total:total===1?"1 стойка":total+" стоек";
 setStationText(badge,label);
 const message=!info?"Счётчики доступны в 3D-зале.":inaccessible?
  (inaccessible===total?"Гости не могут подойти к стойке. ":"До части стоек гости не доходят. ")+"Проверь проход перед стойкой.":
  info.bars<total?"В 3D-зале одновременно обслуживают до двух стоек.":
  info.walked?"Ушли без заказа или выбрали другое: "+info.walked+".":
  "За текущий визит. Бар работает и между сменами.";
 setStationText(note,message);
 const lost=panel.querySelector("[data-bar-walked]");
 if(lost){
  const show=!!info?.walked&&(!!inaccessible||info.bars<total);
  lost.hidden=!show;
  if(show)setStationText(lost,"Ушли без заказа или выбрали другое: "+info.walked+".");
 }
}

let guestReturn=false;
function openGuest(id,focus=false){
 if(!isInside||draft||view&&view!=="guest"&&view!=="service"||!liveRoom()?.guests().some(g=>g.id===id))return false;
 guestReturn=view==="service";selected=null;guestId=id;view="guest";render();
 if(focus)panel.querySelector('[aria-label="Закрыть"],[aria-label="Закрити"]')?.focus({preventScroll:true});
 return true;
}
function updateGuests(){
 if(view!=="guest"&&(view!=="service"||!panel.querySelector("[data-live-guests]")))return;
 const guests=liveRoom()?.guests()??[];
 if(view==="guest"){
  const info=guests.find(g=>g.id===guestId);
  if(!info){closeGuest();return;}
  for(const key of ["activity","detail","preference"]){
   const el=panel.querySelector("[data-guest-"+key+"]");
   setStationText(el,info[key]);
  }
  updateGuestMood(panel.querySelector("[data-guest-mood]"),info);
 }else{
  const list=panel.querySelector("[data-live-guests]");if(!list)return;
  const interests=panel.querySelector("[data-visitor-interests]");
  if(interests){
   const counts={table:0,slot:0,social:0,explore:0};
   for(const g of guests)counts[g.profile]!==undefined&&counts[g.profile]++;
   const signature=JSON.stringify(counts);
   if(interests.dataset.signature!==signature){
    interests.dataset.signature=signature;interests.replaceChildren();
    for(const [role,label] of [["table","Столы"],["slot","Автоматы"],["social","Бар и отдых"],["explore","Разные занятия"]]){
     if(counts[role]){const chip=create(interests,"span","", "visitor-interest");create(chip,"small",label);create(chip,"strong",String(counts[role]));}
    }
   }
   interests.hidden=!guests.length;
  }
  const ids=guests.map(g=>g.id).join(",");
  for(const b of list.children){
   const g=guests.find(g=>String(g.id)===b.dataset.id),info=b.querySelector("small");
   if(g)setStationText(info,g.activity);
   if(g)updateGuestMood(b.querySelector("[data-guest-tone]"),g);
  }
  if(list.dataset.ids===ids)return;
  // Leave existing buttons mounted so keyboard focus survives other guests arriving.
  for(const old of [...list.children])if(!guests.some(g=>String(g.id)===old.dataset.id))old.remove();
  for(const g of guests)if(![...list.children].some(b=>b.dataset.id===String(g.id))){
   const b=btn(list,g.title,()=>openGuest(g.id,true));b.dataset.id=g.id;
   create(b,"small",g.activity);const mood=create(b,"span","","guest-mood-mini");mood.dataset.guestTone="";updateGuestMood(mood,g);
  }
  const empty=list.parentElement.querySelector("[data-guests-empty]");
  empty.hidden=guests.length>0;
  list.dataset.ids=ids;
 }
}
function updateGuestMood(el,g){
 if(!el)return;
 const tone=g.tone??"calm",icon=emotionStyle(tone);
 const text=icon.glyph+" "+g.mood;
 setStationText(el,text);
 if(el.dataset.tone!==tone){el.dataset.tone=tone;el.style.setProperty("--mood-color",icon.color);}
}
function closeGuest(){
 const restore=panel.contains(document.activeElement);
 const id=guestId;
 setView(guestReturn?"service":"");
 if(restore)(panel.querySelector('[data-id="'+id+'"]')??q('[data-pane="service"]'))?.focus({preventScroll:true});
}
function guestCard(){
 const info=liveRoom()?.guests().find(g=>g.id===guestId);
 create(panel,"h2",info?.title??"Гость");
 const headline=row("guest-headline");
 create(headline,"strong",info?.activity??"").dataset.guestActivity="";
 const mood=create(headline,"span",info?.mood??"");mood.dataset.guestMood="";if(info)updateGuestMood(mood,info);
 const preference=row("guest-preference","div",panel);
 create(preference,"small","Цель визита");
 create(preference,"strong",info?.preference??"").dataset.guestPreference="";
 create(panel,"p",info?.detail??"").dataset.guestDetail="";
}
function atlasStats(parent,items){
 const grid=row("atlas-stats","dl",parent);
 for(const [label,value,metric] of items){
  const cell=row("atlas-stat","div",grid);create(cell,"dt",label);
  const number=create(cell,"dd",String(value));if(metric)number.dataset.orderMetric=metric;
 }
 return grid;
}
function admissionCard(parent=panel){
 if(!s.admissionsEnabled)return;
 const card=row("atlas-subpanel admission-card","section",parent),head=row("atlas-subhead","div",card);create(head,"h3","Вход для гостей");
 create(head,"span",admissionsOpen()?"Открыт":"Закрыт","atlas-pill");
 create(card,"p",s.casino.repairJob?"Временно закрыт на обслуживание. Уже вошедшие гости остаются до конца визита.":admissionsOpen()?"Новые гости приходят самостоятельно.":"Новые гости не входят. Остальные заканчивают визит и уходят самостоятельно.");
 const controls=row("admission-controls","div",card),active=create(controls,"small","");active.dataset.admissionCount="";
 btn(controls,s.casino.admissionsClosed?"Открыть вход":"Закрыть вход",async()=>{if(await apply({kind:"admissions",open:!!s.casino.admissionsClosed}))render();},{primary:!!s.casino.admissionsClosed,disabled:!!s.casino.operatingShift||!!s.casino.repairJob||!!practice});
 if(!admissionsOpen())create(card,"small","Пассивный доход аппаратов не меняется. Для новой смены вход должен быть открыт.");
 updateAdmission();
}
function updateAdmission(){const nodes=panel.querySelectorAll("[data-admission-count]");if(!nodes.length)return;const count=liveRoom()?.guests?.().length??0,label="Посетителей внутри: "+count;for(const el of nodes)setStationText(el,label);}
function barNow(k){
 admissionCard();
 const orders=row("atlas-subpanel");
 const head=row("atlas-subhead","div",orders);
 create(head,"h3","Заказы сейчас");
 const count=create(head,"span",k.bar?"Стоек: "+k.bar:"Нет стойки","atlas-pill");
 if(k.bar){
  count.dataset.barCount="";
  atlasStats(orders,[["В очереди","—","waiting"],["Готовится","—","mixing"],["Подано","—","served"]]);
  row("counter-list","div",orders).dataset.lines="";
  const menu=row("bar-menu-summary","div",orders);create(menu,"small","Напитки за визит");const drinks=row("bar-menu-grid","div",menu);for(const [id,title] of [["water","Вода"],["citrus","Лимонад"],["coffee","Кофе"]]){const cell=row("bar-menu-cell","div",drinks);create(cell,"span",title);create(cell,"strong","0").dataset.barMenu=id;}
  create(orders,"p","").dataset.barLive="";
  const walked=create(orders,"p","");walked.dataset.barWalked="";walked.hidden=true;
 }else{
  create(orders,"p","Бармен начнёт принимать заказы сразу после установки.");
  btn(orders,"Поставить стойку · "+buyLabel("bar",catalog.bar.cost),()=>beginBuild("bar"),{primary:true,disabled:!canBuy("bar",catalog.bar.cost)});
 }
 if(object()?.type==="bar")objectStatusCard(object());
 objectOverview();
 maintenanceOverview();
 if(!currentAccess(s.casino.layout).reachable.length)return;
 const visitors=row("atlas-subpanel atlas-visitors");
 create(visitors,"h3","Гости в зале");
 row("visitor-interests","div",visitors).dataset.visitorInterests="";
 create(visitors,"p","Гости приходят сами. Сейчас зал пуст.").dataset.guestsEmpty="";
 row("guest-list","div",visitors).dataset.liveGuests="";
 updateBarLive();updateGuests();
}
function liveStaff(){
 const card=panel.querySelector("[data-staff-card]");if(!card)return;
 const list=card.querySelector("[data-staff-list]"),staff=liveRoom()?.staff?.()??[];
 const count=card.querySelector("[data-staff-summary]");
 const title="Персонал в зале · "+staff.length;
 setStationText(count,title);
 const waiting=card.querySelector("[data-staff-empty]");
 waiting.hidden=staff.length>0;
 const unavailable=card.querySelector("[data-staff-unavailable]"),expected=shiftView(s.casino).k;
 const waiterCount=staff.filter(a=>a.tone==="waiter").length,barCount=staff.filter(a=>a.tone==="bar").length,dealerCount=staff.filter(a=>a.tone==="dealer").length;
 const notes=[];
 if(barCount<expected.bar)notes.push("Бармены: "+barCount+" из "+expected.bar+" стоек. Проверь проход к стойкам; в 3D-зале действует до двух баров.");
 if(dealerCount<expected.tables)notes.push("Дилеры: "+dealerCount+" из "+expected.tables+" столов. Проверь подходы и свободные места у столов.");
 if(waiterCount<expected.staff)notes.push("Официанты в зале: "+waiterCount+" из "+expected.staff+". Нужны свободная стойка и проходы.");
 if(expected.staff&&!barCount)notes.push("Заказы сейчас не принимаются: нет действующей стойки.");
 if(!staff.some(a=>a.tone==="guard")&&expected.guard)notes.push("Для охраны освободи пост возле входа.");
 unavailable.hidden=notes.length===0;setStationText(unavailable,notes.join(" "));
 const ids=new Set(staff.map(a=>a.id));
 for(const item of [...list.children])if(!ids.has(item.dataset.staffId))item.remove();
 for(const actor of staff){
  let item=[...list.children].find(n=>n.dataset.staffId===actor.id);
  if(!item){item=row("staff-live-row","div",list);item.dataset.staffId=actor.id;
   const icon=create(item,"span",actor.icon,"staff-live-icon");icon.dataset.role=actor.tone;
   const meta=row("staff-live-meta","div",item);
   create(meta,"strong",actor.title);create(meta,"small",actor.location);
   create(item,"span","","staff-live-state");
  }
  const state=item.querySelector(".staff-live-state");setStationText(state,actor.status);
  state.dataset.busy=String(actor.busy);
  const title=item.querySelector(".staff-live-meta strong"),loc=item.querySelector(".staff-live-meta small");
  setStationText(title,actor.title);setStationText(loc,actor.location);
 }
}
function staffPanel(){
 const card=row("atlas-subpanel staff-live","details");card.dataset.staffCard="";
 create(card,"summary","Персонал в зале").dataset.staffSummary="";
 create(card,"p","Пока нет персонала. Построй стойку или игровой стол, найми команду.").dataset.staffEmpty="";
 row("staff-live-list","div",card).dataset.staffList="";
 create(card,"p","","access-note").dataset.staffUnavailable="";
 liveStaff();
}
function staffingWarning(parent,k,usable,withButton=true){
 if(activeStaff(usable)>=k.staff)return false;
 create(parent,"p","Свободных рабочих позиций: "+activeStaff(usable)+" из "+k.staff+". Оплачивается вся нанятая команда. "+(usable.bar?"Освободи соседние клетки и место для обхода, не перекрывая подходы к стойкам и столам.":"Освободи проход к барной стойке."),"access-note");
 if(withButton)btn(parent,"К расстановке",()=>{selected=null;buildSection="placed";showGrid=true;setView("build");});
 return true;
}
function trainingPanel(k,current){
 if(!s.trainingEnabled)return;const card=row("atlas-subpanel training-panel");create(card,"h3","Обучение команды");create(card,"p","Разовые курсы действуют только на работающие позиции. Пассивный доход и результаты игр не меняются.");
 for(const key of Object.keys(courses)){
  const t=courseStatus(s.casino,k,key),line=row("training-course","div",card),head=row("atlas-subhead","div",line);create(head,"strong",t.title);create(head,"span",t.trained?(t.active?"✓ Действует":"✓ Нет рабочего места"):dollars(t.price),"atlas-pill");create(line,"p",t.effect);
  if(!t.trained){let reason=t.trailing?"До открытия: "+t.trailing+" смен":"";if(!t.work)reason+=(reason?" · ":"")+t.required;if(s.office.balance<t.price)reason+=(reason?" · ":"")+"Не хватает "+dollars(t.price-s.office.balance);if(reason)create(line,"small",reason);
   btn(line,"Обучить · "+dollars(t.price),async()=>{if(await apply({kind:"train",course:key}))render();},{disabled:!t.allowed||!!current||!!s.casino.repairJob||s.office.balance<t.price,primary:t.allowed&&s.office.balance>=t.price});
  }
 }
}
function teamNow(k,current,usable){
 staffPanel();trainingPanel(usable,current);
 const waiters=row("atlas-subpanel");
  if(current)create(panel,"p","Изменения команды учтутся со следующей смены.","access-note");
 const head=row("atlas-subhead","div",waiters);create(head,"h3","Официанты");create(head,"span",k.staff+" / 3","atlas-pill");
 create(waiters,"p",usable.bar?"Каждая работающая позиция даёт до двух заказов за смену. Оплата "+dollars(WAITER_SHIFT_COST)+" за нанятого сотрудника за смену.":k.bar?"Стойка установлена, но проход закрыт. Официанты не могут принимать заказы.":"Для найма официанта нужна барная стойка.");
 if(!k.bar)btn(waiters,"К барной стойке · "+buyLabel("bar",catalog.bar.cost),()=>beginBuild("bar"),{disabled:!canBuy("bar",catalog.bar.cost)});
 if(k.bar&&k.staff){create(waiters,"p","Рабочие позиции: у стойки "+(usable.staffAtCounter??0)+" · в зале "+(usable.staffInHall??0));create(waiters,"p","").dataset.helpers="";staffingWarning(waiters,k,usable);}
 if(!k.bar&&k.staff)staffingWarning(waiters,k,usable);
 if(k.bar&&k.staff<3){
  if((usable.nextStaffOnDuty??k.staff+1)<=activeStaff(usable))create(waiters,"p","Дополнительный найм сейчас не добавит рабочую позицию. Освободи проходы.","access-note");
  const price=waiterPrice(k.staff);
  btn(waiters,"Нанять официанта · "+buyLabel("team",price),shiftHire,{disabled:!canBuy("team",price)});
 }
 const security=row("atlas-subpanel");
 const guard=row("atlas-subhead","div",security);create(guard,"h3","Охрана");create(guard,"span",k.guard?"Нанят":"Не нанят","atlas-pill");
 create(security,"p","Разнимает споры и сохраняет репутацию. Оплата "+dollars(GUARD_SHIFT_COST)+" за смену.");
 if(k.guard){
  if(!securitySpots(s.casino.layout)){
    create(security,"p","Для поста освободи две соседние клетки у входа.","access-note");
    btn(security,"К расстановке",()=>{selected=null;buildSection="placed";setView("build");});
   }
 }else{
  if(current)create(security,"p","Найм доступен после закрытия смены.");
  btn(security,"Нанять охранника · "+buyLabel("guard",GUARD_PRICE),async()=>{
   if(await apply({kind:"guard"}))render();
  },{disabled:!!current||k.bar+k.tables+k.slot===0||!canBuy("guard",GUARD_PRICE)});
 }
}
function shiftRecord(parent,record){
 const info=record.operations,item=row("shift-record","article",parent);
 const top=row("shift-record-head","div",item);
 create(top,"strong",(record.ordinal?"№ "+record.ordinal+" · ":"")+shiftModes[info.mode]);
 create(top,"span","+"+dollars(record.amount),"shift-net");
 const handled=info.played+info.drinks+info.cared;
 const stats=row("shift-record-stats","div",item);
 create(stats,"span",handled+" из "+info.demand+" гостей приняли");
 create(stats,"span","Бар · "+info.drinks);
 create(stats,"span","Репутация "+(info.delta>=0?"+":"")+info.delta);
 const bar=row("shift-track","div",item);bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Гости получили обслуживание или место ожидания");bar.setAttribute("aria-valuemax",String(info.demand||1));bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuenow",String(handled));
 create(bar,"span").style.width=Math.min(100,Math.round(100*handled/Math.max(1,info.demand)))+"%";
 const details=row("shift-record-detail","details",item);
 create(details,"summary","Расходы и обслуживание");
 const uncapped=info.gross-info.expense,net=Math.min(MAX_SHIFT_NET,uncapped);
 create(details,"p",`Выручка ${dollars(info.gross)} − расходы зала ${dollars(info.expense)} = ${dollars(uncapped)}. На общий баланс: +${dollars(record.amount)}.`);
 if(uncapped>MAX_SHIFT_NET&&record.amount<=MAX_SHIFT_NET)create(details,"p","Лимит чистой выручки за смену: "+dollars(MAX_SHIFT_NET)+".");
 if(record.amount<net)create(details,"p","Часть выручки не зачислена: достигнут лимит игрового баланса.");
 create(details,"p",`Играли: ${info.played}. Заказы: ${info.drinks}. Устроили ждать: ${info.cared}. Не обслужили: ${Math.max(0,info.missed-info.cared)}.`);
 if(info.incident)create(details,"p",info.incident==="escorted"?"Охранник погасил спор и проводил гостя к выходу.":"Гость ушёл после спора. Без охраны потеряно 1 очко репутации.");
}
function journal(parent){
 const data=shiftJournalTotals(s.casino),card=row("atlas-subpanel shift-journal","section",parent);
 const head=row("atlas-subhead","div",card);create(head,"h3","Журнал смен");create(head,"span",data.count?"Последние "+data.count:"0 смен","atlas-pill");
 if(!data.count){create(card,"p","После первой завершённой смены здесь появится отчёт.");return;}
 atlasStats(card,[["На баланс",dollars(data.amount)],["Приняли гостей",data.handled+"/"+data.demand],["Охват",data.satisfaction+"%"]]);
 shiftRecord(card,data.entries[0]);
 if(data.count>1){const older=row("shift-older","details",card);create(older,"summary","Предыдущие смены · "+(data.count-1));for(const record of data.entries.slice(1))shiftRecord(older,record);}
}
function operationalWarning(parent,k,usable,unavailable,current){
 if(!unavailable.length&&(!k.guard||usable.guardOnDuty)&&activeStaff(usable)>=k.staff)return false;
 const card=row("shift-access-card","div",parent);
 create(card,"h3",current?"Для следующей смены":"Работающие места");
 const summary=[["стойки","bar"],["столы","tables"],["автоматы","slot"]].filter(([,key])=>k[key]>0).map(([label,key])=>label+" "+usable[key]+"/"+k[key]);
 if(summary.length)create(card,"p","Работают: "+summary.join(" · ")+".");
 if(current)create(card,"p","Уже начатая смена не меняется. Новый план учтёт расстановку.");
 for(const item of unavailable.slice(0,3)){
  const line=row("shift-access-row","div",card);
  const meta=row("shift-access-meta","div",line);
  create(meta,"strong",catalog[item.type].title+" №"+item.id);create(meta,"small",item.reason);
  if(!item.limit){const move=btn(line,"Перенести",()=>beginBuild(item.type,item.id),{disabled:!!s.casino.repairJob});move.setAttribute("aria-label","Перенести "+catalog[item.type].title+" №"+item.id);}
 }
 if(unavailable.length>3)create(card,"p","Ещё предметов без полного доступа: "+(unavailable.length-3)+".");
 if(k.guard&&!usable.guardOnDuty)create(card,"p","Охрана нанята, но пост возле входа занят.");
 staffingWarning(card,k,usable,false);
 if(unavailable.length!==1||unavailable[0]?.limit||k.guard&&!usable.guardOnDuty||activeStaff(usable)<k.staff)btn(card,"Посмотреть расстановку",()=>{selected=null;buildSection="placed";showEntrance=false;setView("build");});
 return true;
}
function receptionCard(parent,mode,progress,usable){
 const card=row("atlas-subpanel reception-card","section",parent);
 const head=row("atlas-subhead","div",card);create(head,"h3","Приём гостей");create(head,"span",progress.unlocked?"Открыт":"Новый формат","atlas-pill");
 create(card,"p","Напитки, встреча и отдых. Новые гости приёма идут к бару и диванам. Выручка только от обслуживания.");
 if(!progress.unlocked){
  const progressGrid=row("reception-progress","div",card);
  for(const [label,value,target] of [["Репутация",progress.reputation,progress.target],["Удачные смены",progress.count,progress.qualityTarget]]){
   const tile=row("reception-progress-tile","div",progressGrid),line=row("reception-progress-line","div",tile);
   create(line,"span",label);create(line,"strong",Math.min(target,value)+"/"+target);
   const track=row("shift-track","div",tile);track.setAttribute("role","progressbar");track.setAttribute("aria-label",label);track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax",String(target));track.setAttribute("aria-valuenow",String(Math.min(target,value)));
   create(track,"span").style.width=Math.min(100,Math.round(value*100/target))+"%";
  }
  create(card,"p","Удачная смена: обслуживание или места ожидания получили не менее "+progress.coverage+"% гостей. После открытия формат остаётся доступен.");
 }
 const ready=[
  ["Бар",usable.bar>=1],["2 работающих официанта",activeStaff(usable)>=2],["Стойка встречи",usable.desks>=1],["2 места отдыха",usable.seats>=2]
 ];
 const list=row("reception-checks","div",card);
 for(const [label,ok] of ready){const chip=create(list,"span",(ok?"✓ ":"○ ")+label);chip.dataset.ready=String(ok);}
 if(progress.unlocked&&!mode.allowed)create(card,"p","Оснасти рабочие места и команду, чтобы принять гостей.","access-note");
 if(mode.allowed)create(card,"p",Math.round(mode.duration/60000)+" мин · "+mode.demand+" гостей · "+mode.wait+" в ожидании до решения команды.");
 btn(card,mode.allowed?"Начать приём гостей":"Приём гостей",async()=>{if(await apply({kind:"operate-start",mode:"reception"}))render();},{disabled:!mode.allowed||!admissionsOpen(),primary:mode.allowed});
}
function standardCounter(parent,label,value,target){
 const tile=row("reception-progress-tile","div",parent),line=row("reception-progress-line","div",tile);
 create(line,"span",label);create(line,"strong",Math.min(target,value)+"/"+target);
 const track=row("shift-track","div",tile);track.setAttribute("role","progressbar");track.setAttribute("aria-label",label);track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax",String(target));track.setAttribute("aria-valuenow",String(Math.min(target,value)));
 create(track,"span").style.width=Math.min(100,Math.round(value*100/target))+"%";
}
function standardCard(proof,reception){
 const card=row("atlas-subpanel standard-card","details");card.dataset.standardCard="";card.dataset.rank=String(proof.rank);
 card.open=standardOpen;card.addEventListener("toggle",()=>{standardOpen=card.open;});
 create(card,"summary",proof.rank===3?"✦ Флагман Атлас · 3/3":"Стандарт Атласа · "+proof.rank+"/3");
 const stages=row("standard-stages","div",card);
 for(const [i,title] of ["Открытие","Сервис","Флагман"].entries()){
  const chip=create(stages,"span",(proof.rank>i?"✓ ":i===proof.rank?"• ":"")+title);chip.dataset.done=String(proof.rank>i);chip.dataset.current=String(i===proof.rank);
 }
 if(proof.rank===3){
  create(card,"h3","Флагман Атлас");create(card,"p","Ты подтвердил стандарт качества обслуживания. Звание сохраняется, даже если изменится репутация или план зала. В 3D-зале появилась памятная табличка.");
  create(card,"p","Это знак мастерства управления, а не надбавка к выручке.");
  return;
 }
 const next=proof.rank===0?atlasStandards.basic:proof.rank===1?atlasStandards.service:atlasStandards.flagship;
 create(card,"h3",next.title);
 const metrics=row("reception-progress standard-progress","div",card);
 standardCounter(metrics,"Репутация",proof.reputation,next.reputation);
 if(proof.rank===0){
  standardCounter(metrics,"Удачные смены",reception.count,next.quality);
  create(card,"p","Охват не менее "+next.coverage+"% в каждой удачной смене. Это откроет формат «Приём гостей».");
 }else{
  standardCounter(metrics,"Форматы ≥80%",proof.qualityModes.length,next.modes);
  standardCounter(metrics,proof.rank===1?"Приёмы ≥80%":"Приёмы ≥90%",proof.rank===1?proof.receptionQuality:proof.receptionExcellent,next.receptions);
  const modes=row("reception-checks","div",card);
  for(const [id,title] of Object.entries(shiftModes)){
   const ok=proof.qualityModes.includes(id),chip=create(modes,"span",(ok?"✓ ":"○ ")+title);chip.dataset.ready=String(ok);
  }
  if(proof.rank===1){
   create(card,"p","Выполни смены разных форматов и два качественных Приёма гостей. "+(proof.serviceMet?"Условия выполнены: закрой смену с охватом не ниже 80%, чтобы подтвердить уровень.":"Учитываются только завершённые смены."));
  }else{
   const ready=row("standard-ready","div",card);
   create(ready,"h4","Рабочий зал для флагмана");
   const checklist=row("reception-checks","div",ready);
   for(const [key,label] of [["bar","Бар"],["desk","Стойка встречи"],["seats","2 места отдыха"],["table","Доступный игровой стол"],["staff","2+ официанта, все на местах"],["guard","Охрана на посту"]]){
    const ok=proof.readiness[key],chip=create(checklist,"span",(ok?"✓ ":"○ ")+label);chip.dataset.ready=String(ok);
   }
   create(card,"p",(proof.flagshipMet?"Все условия готовы. ":"")+"Для подтверждения закрой Приём с охватом ≥90%. Рабочие позиции и охрана должны быть доступны и в начале, и при закрытии.");
  }
 }
 if(!s.casino.atlasStandard&&s.casino.shift?.operations)create(card,"p","Из старого сохранения учтены только доступные записи журнала.","standard-note");
 create(card,"p","Охват — доля гостей, получивших обслуживание или место ожидания.","standard-note");
}
function shiftNow(k,usable,unavailable,modes,progress,current,last){
 const block=row("atlas-subpanel");
 if(current){
  const ev=shiftEvents[current.event];
  create(block,"h3",shiftModes[current.mode]+" · "+ev.title);
  const plan=liveShift(s.casino,Date.now());
  if(current.mode==="reception")create(block,"p","Новые гости идут к бару и диванам. Уже пришедшие завершают свой визит.");
  const changed=["bar","slot","tables","seats","desks","staff","guard"].some(key=>current.k[key]!==usable[key])||(current.k.guardOnDuty??current.k.guard)!==usable.guardOnDuty||activeStaff(current.k)!==activeStaff(usable);
  if(changed)create(block,"p","Расстановка или команда изменилась. План этой смены сохранён; новые места заработают в следующей.","access-note");
  atlasStats(block,[["Гостей",plan.demand],["Играют",plan.played],["Заказов",plan.drinks],["Без услуг",Math.max(0,plan.missed-plan.cared)]]);
  if(plan.cared)create(block,"p","Гости на диванах · "+plan.cared);
  create(block,"p","","shift-text");
  if(!current.choice){
   create(block,"p","Сравни прогноз обслуживания (не количество 3D-гостей). Чистая выручка до "+dollars(MAX_SHIFT_NET)+" за смену.","shift-forecast-note");
   const comparison=row("shift-compare","div",block);
   for(const option of choiceForecast(s.casino)){
    const {choice,handled,demand,drinks,cared,unattended,net}=option,title=ev.choices[choice];
    const card=row("atlas-action shift-choice","div",comparison);
    create(card,"small","Репутация "+(s.casino.reputation??0)+" → "+option.reputation,"forecast-rep");card.dataset.shiftOption=choice;
    const choose=btn(card,title,async()=>{if(await apply({kind:"operate-choice",choice}))render();});choose.setAttribute("aria-description",decisionHelp[choice]);
    const result=row("shift-forecast","div",card);
    create(result,"strong",handled+" / "+demand+" гостей");
    const quality=handled*100>=qualityCoverage*demand;
    const grade=create(result,"span",(quality?"✓ Охват ":"Охват ")+Math.floor(100*handled/Math.max(demand,1))+"% · "+(quality?"Зачёт":"Нужно ещё " + (Math.ceil(demand*qualityCoverage/100)-handled)));
    grade.className=quality?"on-target":"below-target";
    create(result,"span","Не обслужим: "+unattended);
    const line=row("shift-forecast-secondary","div",card);
    create(line,"span","Заказы "+drinks+" · места ожидания "+cared);

    create(card,"p","Чистая выручка: "+dollars(Math.max(0,Math.min(net,9_000_000_000_000_000-s.office.balance)))+" (по текущему бюджету)");
   }
   const explanation=row("shift-choice-help","details",block);
   create(explanation,"summary","Что меняют решения?");
   for(const [choice,title] of Object.entries(ev.choices))create(explanation,"p",title+" — "+decisionHelp[choice]);
  }else create(block,"p","Решение: "+ev.choices[current.choice]+".");
  const controls=row("controls","div",block),claim=btn(controls,"Закрыть смену и забрать выручку",async()=>{
   const before=standardProgress(s.casino).rank;
   if(await apply({kind:"operate-finish"})){
    const after=standardProgress(s.casino).rank;
    if(after>before){standardOpen=true;}
    render();status.textContent=after===3&&before<3?"Стандарт подтверждён: Флагман Атлас!":after===2&&before<2?"Подтверждён уровень «Стабильный сервис».":"На баланс небоскрёба: +"+dollars(s.casino.shift.amount)+".";
   }
  },{primary:true});
  claim.dataset.shiftClaim="";
  const accessWarning=operationalWarning(block,k,usable,unavailable,true);
  if(current.q.wait&&!accessWarning)shiftTips(usable,modes);
 }else{
  create(block,"h3","Начать смену");
  if(s.casino.repairJob){create(block,"p","После обслуживания можно начать смену.");repairProgressCard(block,s.casino.repairJob);}
  else if(s.admissionsEnabled&&s.casino.admissionsClosed)admissionCard(block);
  create(block,"p",document.documentElement.lang==="en"?"Up to "+dollars(MAX_SHIFT_NET)+" net revenue per shift; base expenses "+dollars(BASE_SHIFT_COST)+" plus team wages.":"До "+dollars(MAX_SHIFT_NET)+" чистой выручки за смену; базовые расходы "+dollars(BASE_SHIFT_COST)+" плюс зарплата команды.");
  const access=currentAccess(s.casino.layout),blocked=!openEntrances(s.casino.layout).length;
  const accessWarning=operationalWarning(block,k,usable,unavailable,false);
  if(blocked){create(block,"p","Освободи входные двери.","access-note");btn(block,"Проверить вход",()=>{selected=null;view="build";showEntrance=true;render();});}
  const installed=k.bar+k.tables+k.slot>0,canStart=usable.bar+usable.tables+usable.slot>0;
  if(!installed){
   create(block,"p","Для первой смены поставь автомат, игровой стол или барную стойку.");
   btn(block,"Открыть каталог",()=>{buildSection="catalog";setView("build");},{primary:true});
  }
  else if(!canStart)create(block,"p","Нет рабочих объектов для смены. Переставь хотя бы один предмет с доступным проходом.","access-note");
  else for(const mode of modes){
   if(mode.id==="reception")continue;
   const card=row("atlas-action","div",block);
   btn(card,mode.title,async()=>{if(await apply({kind:"operate-start",mode:mode.id}))render();},{disabled:blocked||!mode.allowed||!admissionsOpen(),primary:mode.id==="regular"});
   create(card,"p",mode.allowed?Math.round(mode.duration/60000)+" мин · "+mode.demand+" гостей · "+mode.wait+" в ожидании":
    mode.id==="tables"?"Нужен доступный игровой стол (рулетка, блэкджек или покер).":"Нужны работающая барная стойка и свободная позиция официанта.");
  }
  const reception=modes.find(m=>m.id==="reception");if(reception)receptionCard(panel,reception,progress,usable);
  if(last){
   const quick=row("atlas-subpanel shift-last-quick");
   const line=row("atlas-subhead","div",quick);
   create(line,"h3","Прошлая смена");create(line,"span","+"+dollars(last.amount),"shift-net");
   btn(quick,"Открыть журнал смен",()=>switchSection("journal",key=>{serviceSection=key;}));
  }
  if(canStart&&!accessWarning)shiftTips(usable,modes);
 }
 updateShift();
}
function bar(){
 const {k,usable,unavailable,rep,modes,progress,current,last}=shiftView(s.casino),standard=standardProgress(s.casino);
 create(panel,"h2","Бар и команда");
 const meta=row("atlas-service-meta");
 create(meta,"span","Репутация "+rep+"/100","atlas-pill");
 const standardLink=btn(meta,standard.rank===3?"✦ Флагман":"Стандарт "+standard.rank+"/3",()=>{
  standardOpen=true;switchSection("shift",key=>{serviceSection=key;});panel.querySelector("[data-standard-card] summary")?.focus({preventScroll:true});
 });standardLink.className="atlas-pill standard-link";standardLink.dataset.rank=String(standard.rank);
 if(!current)create(meta,"span",host?.local?"Автосохранение":"В этой вкладке","atlas-pill");
 if(current){
  const link=btn(meta,"Смена идёт",()=>switchSection("shift",key=>{serviceSection=key;}));
  link.className="atlas-pill atlas-live";link.dataset.atlasShift="";
  const flow=liveShift(s.casino,Date.now());
  link.textContent={decision:"Нужно решение",service:"Смена идёт",ready:"Забрать выручку"}[flow.phase];
 }
 sectionButtons(panel,"Управление залом",serviceSection,[["bar","Бар"],["team","Команда"],["shift","Смены"],["journal","Журнал"]],key=>{serviceSection=key;});
 if(serviceSection==="shift"&&!current)developmentCard(panel);
 ({bar:()=>barNow(k),team:()=>teamNow(k,current,usable),shift:()=>shiftNow(k,usable,unavailable,modes,progress,current,last),journal:()=>journal(panel)}[serviceSection])();
 if(serviceSection==="shift"){if(current)developmentCard(panel);standardCard(standard,progress);}
}

function updateShift(){
 const el=panel.querySelector(".shift-text"),claim=panel.querySelector("[data-shift-claim]"),current=s.casino.operatingShift;
 if(!el||!claim||!current)return;
 const remaining=Math.max(0,Math.ceil((current.availableAt-Date.now())/1000));
 const next=!current.choice?"Выбери, как команда отреагирует.":remaining?"Смена: ещё "+remaining+" с.":"Смена завершена. Закрой её, чтобы получить выручку.";
 setStationText(el,next);
 claim.disabled=!current.choice||remaining>0;
}
function inspect(){
 const target=isInside&&grid.hidden&&["service","game","furniture"].includes(view)&&object();
 renderer?.inspect(target?.id,q(".mast").getBoundingClientRect().bottom,panel.getBoundingClientRect().top);
}
const hint=q("#hint");
const sheetObserver=new ResizeObserver(inspect);
sheetObserver.observe(panel);sheetObserver.observe(q(".mast"));
function hallGuide(access){
 if(s.casino.repairJob&&!view&&!draft&&isInside){
  hint.hidden=false;hint.replaceChildren();const copy=row("guide-copy","div",hint);create(copy,"strong","Техобслуживание");create(copy,"span","").dataset.repairDetail="";
  btn(hint,"Проверить",()=>{selected=s.casino.repairJob?.id??null;view=selected?"furniture":"";render();});refreshRepairProgress();return;
 }
 if(s.admissionsEnabled&&s.casino.admissionsClosed&&!view&&!draft&&isInside){
  hint.hidden=false;hint.replaceChildren();const copy=row("guide-copy","div",hint);create(copy,"strong","Вход закрыт");create(copy,"span","Гости завершают визиты");btn(hint,"Открыть вход",async()=>{if(await apply({kind:"admissions",open:true}))render();},{primary:true});return;
 }
 const k=shiftView(s.casino).k,stages=[
  [access.reachable.length>0,"Открой зал","Начни с автомата","Каталог","build"],
  [!!s.casino.shift?.operations,"Первая смена","Выбери формат и помоги команде","Смены","shift"],
  [k.desks>0,"Встречай гостей","Стойка приёма пропускает ещё троих","Стойка","desk"],
  [k.seats>0,"Зона отдыха","Диван добавит два места ожидания","Диван","seat"],
  [k.bar>0,"Пора открыть бар","Стойка откроет заказы гостей","Бар","bar"],
  [k.staff>0,"Собери команду","Официант откроет барный вечер","Команда","team"],
  [k.tables>0,"Вечер столов","Поставь стол, чтобы открыть третий формат","Каталог","build"]
 ];
 const complete=stages.filter(v=>v[0]).length;
 q("#app").classList.toggle("established",complete===stages.length&&access.reachable.length===access.listed.length);
 let next=stages.find(v=>!v[0]);
 if(access.reachable.length<access.listed.length)next=[false,"Проверь проходы","Часть объектов недоступна гостям","Строить","build"];
 if(!next||s.casino.operatingShift||view||draft||!isInside){hint.hidden=true;return;}
 let [,title,desc,action,dest]=next;
 if((["seat","desk","bar"].includes(dest)&&!canBuy(dest,catalog[dest].cost)||
   dest==="team"&&!canBuy("team",waiterPrice(k.staff)))&&access.reachable.length){
  title="Пополняй бюджет";desc="Выручку можно вложить в обстановку";action="Смены";dest="shift";
 }
 hint.hidden=false;hint.replaceChildren();
 const line=row("guide-copy","div",hint);
 create(line,"strong",title+" · "+complete+"/"+stages.length);create(line,"span",desc);
 btn(hint,action,()=>{
  if(dest==="build"){buildSection="catalog";setView("build");}
  else if(dest==="seat"||dest==="desk"){
   if(canBuy(dest,catalog[dest].cost))beginBuild(dest);
   else{serviceSection="shift";setView("service");}
  }else{serviceSection=dest;setView("service");}
 });
}
function guide(){
 paintAtlasGuide(panel,s,dest=>{
  selected=null;
  if(dest==="build"||dest==="placed"){buildSection=dest==="placed"?"placed":"catalog";setView("build");}
  else if(dest==="stations")setView("stations");
  else{serviceSection=dest;setView("service");}
 },dollars);
}
function render(){
 deferredPanel.clear();panel.removeAttribute("aria-busy");uiStamp++;
 if(practice&&(view!=="game"||object()?.id!==practice.id||!isInside))stopPractice();
 renderBalance();showStationIncome();
 q("#interior").hidden=!isInside;if(!host)q("#entry").hidden=isInside;q("#back").hidden=!isInside;
 flagshipCertified=standardProgress(s.casino).rank===3;
 q("#place").textContent=isInside?(flagshipCertified?"АТЛАС · ФЛАГМАН":"КАЗИНО · УПРАВЛЕНИЕ"):"OFFICE · ГОРОД";
 canvas.setAttribute("aria-label",isInside?"Трёхмерный интерьер казино":"Фасад казино");
 q("#app").classList.toggle("hall",isInside);
 q("#app").classList.toggle("placing",!!draft);
 if(!host)q("#arrow").hidden=!renderer||isInside;
 if(!isInside){renderer?.display(false,false);return;}
 gridRender();refreshLive(true);
 renderer?.display(true,!grid.hidden);
 renderer?.preview(draft,validDraft());
 const empty=!s.casino.layout.length;
 q("#app").classList.toggle("empty",empty);
 const access=currentAccess(s.casino.layout);
 hallGuide(access);
 panel.hidden=!view;panel.classList.toggle("guest-sheet",view==="guest");panel.classList.toggle("atlas-service",view==="service");panel.classList.toggle("atlas-catalog",view==="build"&&!draft&&!showEntrance);panel.classList.toggle("atlas-guide",view==="guide");panel.replaceChildren();
 for(const button of document.querySelectorAll("[data-pane]")){
  const shown=button.dataset.pane===(view==="game"?"stations":["furniture","sale"].includes(view)?"build":view);
  button.classList.toggle("active",shown);button.setAttribute("aria-expanded",String(shown));
 }
 if(!view){inspect();return;}
 if(!draft){const close=btn(panel,"×",()=>view==="guest"?closeGuest():setView(""));close.dataset.paneClose="";close.setAttribute("aria-label","Закрыть");}
 ({stations:stationList,game,build:construction,furniture,sale,service:bar,guest:guestCard,guide}[view]??stationList)();
 if(view==="game"&&!practice||view==="service"&&object()){
  const item=object();
  const manage=row("controls");
  btn(manage,"Перенести",()=>beginBuild(item.type,item.id),{disabled:!!s.casino.repairJob}).className="move-item";
  btn(manage,"Продать",()=>setView("sale"),{disabled:!!s.casino.repairJob||item.id===s.casino.open?.station});
 }
 panel.scrollTop=0;inspect();
}
function enter(){
 if(!s.office.casinoOwned){status.textContent=msg.locked;return;}
 isInside=true;view="";selected=null;guestId=null;
 if(s.casino.open){selected=s.casino.open.station;view="game";}
 render();
}
async function exit(){
 if(exiting)return;exiting=true;stopPractice();
 if(host){await atlasQueue.idle();return host.exit();}
 exiting=false;
 draft=null;isInside=false;showGrid=!renderer;status.textContent="";view="";render();
}
function fallback(){
 stopPractice();
 renderer?.dispose();renderer=null;canvas.hidden=true;showGrid=true;
 planActors??=planCrew(T,q("#plan"),id=>openGuest(id));
 if(view==="guest"){view="";guestId=null;}
 q("#app").classList.add("fallback");render();
}
q("#back").addEventListener("click",exit);
q("#enter")?.addEventListener("click",enter);
q("#arrow")?.addEventListener("click",enter);
for(const button of document.querySelectorAll("[data-pane]"))button.addEventListener("click",()=>{
 selected=null;setView(button.classList.contains("active")?"":button.dataset.pane);
});
document.addEventListener("keydown",event=>{
 if(event.key==="Escape"&&isInside){if(view==="guest")closeGuest();else if(view)setView("");else if(showGrid&&renderer){showGrid=false;render();}else exit();}
});
let hostDisposed=false;const onContextLost=e=>{e.preventDefault();if(!hostDisposed)fallback()};canvas.addEventListener("webglcontextlost",onContextLost);
if(host)isInside=true;
if(host?.plan)fallback();else try{renderer=casinoRoom(T,canvas,pick,enter,q("#arrow"),chooseCell,exit,kind=>{
 if(!view&&isInside)status.textContent=kind==="escort"?"Охрана провожает гостя к выходу.":"Гость рассердился после серии проигрышей.";
},id=>openGuest(id));}catch(error){console.warn(error);fallback();}
let noticeTimer;
const noticeObserver=new MutationObserver(()=>{
 clearTimeout(noticeTimer);
 if(status.textContent)noticeTimer=setTimeout(()=>status.textContent="",3500);
});noticeObserver.observe(status,{childList:true});
const timer=setInterval(()=>{
 if(document.hidden||!isInside)return;
 if(host){
  const wasRepair=!!s.casino.repairJob,previousRevision=s.revision;
  try{s=host.read();}catch{clearInterval(timer);sheetObserver.disconnect();liveRoom()?.dispose();return;}
  renderBalance();showStationIncome();
  if(wasRepair&&!s.casino.repairJob){render();status.textContent="Обслуживание завершено";}
  else if(view==="guide"&&previousRevision!==s.revision){
   // A concurrent acknowledged operation can change progress. Keep the
   // player's expanded guide sections and scroll position when refreshing.
   const offset=panel.scrollTop,opened=new Set([...panel.querySelectorAll("[data-stage][open]")].map(node=>node.dataset.stage));
   render();
   for(const node of panel.querySelectorAll("[data-stage]"))node.open=opened.has(node.dataset.stage);
   panel.scrollTop=offset;
  }
 }
 refreshRepairProgress();refreshLive();planActors?.step(!!draft);updateAdmission();
 if(view==="service"){updateBarLive();updateShift();if(serviceSection==="team")liveStaff();if(serviceSection==="bar")updateObjectPanels();}
 if(view==="furniture")updateObjectPanels();
 if(view==="game"){updatePoker();if(practice?.waiting)updateObjectPanels();updatePracticeStatus();}
 updateGuests();
},500);
if(host){
 host.dispose=()=>{if(hostDisposed)return;hostDisposed=true;deferredPanel.clear();atlasQueue.cancelWaiting();stopPractice();clearInterval(timer);clearTimeout(noticeTimer);noticeObserver.disconnect();sheetObserver.disconnect();canvas.removeEventListener("webglcontextlost",onContextLost);const r=liveRoom();renderer=null;planActors=null;r?.dispose(true);};
 enter();q("#back").focus({preventScroll:true});
}else render();
