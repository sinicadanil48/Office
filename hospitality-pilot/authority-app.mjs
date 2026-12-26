import {pendingCount,hospitalityPendingVisuals,afterPaint} from "../property-pending-visuals.mjs?v=ultra8-feedback1";
import {actionQueue,hospitalityKeys,hospitalityTarget} from "../property-action-queue.mjs?v=1";
import {hospitalityClient} from "./client.mjs";
import {intentFor,viewActions} from "./ui-intents.mjs";
import {reconcileHall} from "./ui-reconcile.mjs";
import {serviceAdvice} from "./advisor.mjs?v=44";
import {hallThemes,hallThemeStatus,changeHallTheme} from "./hall-themes.mjs?v=art4";
import {staffPerformance} from "./staff-performance.mjs?v=43";
import {objectPerformance} from "./object-performance.mjs?v=43";
import {diagnosticView} from "./diagnostics.mjs?v=43";
import {contractCatalog,contractView,takeContract,cancelContract,claimContract} from "./contracts.mjs?v=43";
import * as E from './engine.mjs?v=44'
import {sharedState,validSharedAtlas,atlasSnapshot,atlasCommit,ensureLedger,sharedFinance,creditSharedPassive} from './shared-wallet.mjs?v=43'
import {view,card,disposePreview} from './view.mjs?v=ultra8-v9-softsun1'
import {createFramePump} from "./frame-pump.mjs?v=perf83";
import {guideMarkup} from './guide.mjs?v=property-locale1'
const $=s=>document.getElementById(s),host=$('towerOverviewUI'),sheet=$('sheet'),launcher=$('cityPropertiesOpen'),P=OfficeCityProperties
const restore=location.hash==='#inside'
const params=new URLSearchParams(location.search),key='office.hospitality.v1',shared=false
const {stationIncome,PASSIVE_INTERVAL_MS}=shared?await import('./atlas/passive-income.mjs?v=54'):{stationIncome:()=>({rate:0}),PASSIVE_INTERVAL_MS:15000}
let atlasDialog=null,snapshotRaw=null,atlasLeaving=false,sharedAnchor=Date.now(),bodyMarkup=''
let lang=0,mode=false,id=shared&&params.get('place')==='casino'?'casino':params.get('place')==='hotel'?'hotel':'cafe',s,b,h,panel,v,tab='',detail=-1,placing=null,fitSelected=-1,bookingWindow=20,bookingParty=1,cafeEventPackage=0,paused=false,speed=1,timer,conflict=false,badSave=false
const locale=()=>window.OfficeI18n?.getLanguage?.()??(lang?"uk":"ru");
const tr=(r,u)=>locale()==="en"?window.OfficeI18n.text(r):lang?u:r,L=a=>tr(a[0],a[1]),money=n=>(n<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString('ru-RU')
const names={cafe:['Кафе','Кафе'],hotel:['Отель','Готель'],casino:['Казино','Казино']}
const initialState=()=>shared?sharedState(E.fresh):E.fresh(mode)
document.body.classList.toggle('shared-city',shared)
if(shared)window.OfficeI18n??={getLanguage:()=>lang?'uk':'ru',sourceText:node=>node.textContent}
function notify(txt){$('notice').textContent=txt;$('notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,2600)}
const storageKey=()=>key+(shared?'.shared':mode?'.test':'.play')
const embeddedAuthority=window.frameElement?.authorityHost??null;
if(!embeddedAuthority||!embeddedAuthority.status||!embeddedAuthority.command)throw Error('Open the verified owner pilot through Office City');
function constructionDebit(action){
 if(!action)return null;
 const kind=action.kind;
 if(["open","tick","close","move","sell","moveEquipment","sellEquipment","moveLobby","sellLobby","moveDecor","sellDecor","unfit"].includes(kind))return 0;
 if(!b)return null;
 // Quote only known capex; server still determines exact amount and checks funds.
 if(kind==='build')return E.items[b.h?'hotel':'cafe'][action.type]?.[2]??null;
 if(kind==='equipment')return E.equipment[action.type]?.[2]??null;
 if(kind==='lobby')return E.hotelLobbyCatalog[action.type]?.[2]??null;
 if(kind==='decor')return E.decorPrice(b,action.type)||null;
 return null;
}
// Only the boot-time, authenticated status already used to prepare this exact
// iframe's hall may be consumed once by its explicit initial authority.open.
// Subsequent reopens/resumes/recovery always read fresh status; the command
// still uses the original revision and is independently validated by the server.
let entryAuthorityStatus=null;
const transport={status:property=>{
 const entry=entryAuthorityStatus;entryAuthorityStatus=null;
 return entry?.property===property?Promise.resolve(entry.status):embeddedAuthority.status(property);
},command:request=>embeddedAuthority.command(request,constructionDebit(request.action))};
const authority=hospitalityClient(transport);
let authorityBusy=false,predictionWallet=0,suspended=false,closingHidden=Promise.resolve(),authorityTimer=0,tickTask=null,leaving=false,settleTask=null;
function load(){lang=Number(locale()==='uk');const value=E.fresh(false);value.owned=['cafe','hotel'].map(id=>({id,purchasedAt:1}));return value}
function save(){return true}
function persist(){throw Error('No local authority persistence')}
function adopt(){
 const a=authority.view().state,k=authority.view().property;if(!a||!k)return;
 s.wallet=a.balance;predictionWallet=a.balance;s[k]=reconcileHall(s[k],a.hall);
 if(b&&id===k)b=s[k];dt=0;v?.refresh();embeddedAuthority?.confirmed?.()
}
function reason(r){return r?.reason==='reload'?tr('Перезапусти игру для новой экономики.','Перезапусти гру для нової економіки.'):r?.reason==='uncertain'?tr('Связь потеряна. Проверь подтверждение, не повторяй покупку.','Зв’язок втрачено. Перевір підтвердження, не повторюй покупку.'):r?.reason==='stale-frame'?tr('Зал открыт в другой вкладке.','Зал відкрито в іншій вкладці.'):r?.reason==='stale-wallet'?tr('Баланс изменился. Обнови подтверждение.','Баланс змінився. Онови підтвердження.'):tr('Действие не подтверждено сервером.','Дію не підтверджено сервером.')}
const deferredRefresh=afterPaint(()=>{if(b&&!terminated)refresh()});
const pendingActions=actionQueue(runIntent,{change:()=>{updatePending();if(b&&!terminated)deferredRefresh.schedule()}});
function updatePending(){
 const entries=pendingActions.entries(),n=pendingCount(entries),el=$('ownerPending');
 if(el){el.hidden=!n;el.textContent=n?'· '+n+' ↻':''}
 v?.pendingVisuals(hospitalityPendingVisuals(entries,b));
}
async function syncAuthority(){
 if(authorityBusy||pendingActions.entries().length||leaving||!b||suspended||document.hidden||authority.view().fenced)return;
 authorityBusy=true;
 const task=(async()=>{try{const r=await authority.tick();if(r.ok||authority.view().fenced){adopt();if(authority.view().fenced)header();refresh()}if(!r.ok&&authority.view().fenced)notify(reason(r))}finally{authorityBusy=false;updatePending()}})();
 tickTask=task;try{await task}finally{if(tickTask===task)tickTask=null}
}
async function recoverAuthority(){
 if(authorityBusy||pendingActions.entries().length)return;const hadPending=!!authority.view().pending;authorityBusy=true;header();
 try{const r=await authority.recover();adopt();if(!r.ok){notify(reason(r));if(b&&authority.view().state?.session!==authority.view().frame)leave()}else{if(b&&hadPending){placing=null;v.plan(null);closeSheet()}notify(tr('Состояние подтверждено','Стан підтверджено'))}}
 finally{authorityBusy=false;header();if(b){if(tab)show(tab,detail);refresh()}}
}
function settleAuthority(cancel=false){
 leaving=true;if(cancel)pendingActions.cancelWaiting();
 if(!settleTask)settleTask=(async()=>{await pendingActions.idle();if(tickTask)await tickTask;return authority.close()})();
 return settleTask;
}
async function authorityLeave(){
 if(leaving)return;leaving=true;
 if(embeddedAuthority){await embeddedAuthority.exit();return}
 if(!b)return;const r=await settleAuthority();adopt();if(!r.ok&&r.reason!=='deferred')notify(reason(r));leave();leaving=false;history.replaceState(null,'',url())
}
async function runIntent(item){
 const {action:intent,context}=item;
 if(tickTask)await tickTask;
 if(terminated||suspended||document.hidden||!b||id!==context.hall||authority.view().frame!==context.frame||!authority.view().visible||authority.view().fenced){pendingActions.cancelWaiting();return {ok:false,reason:'cancelled'}}
 // The immutable click-time target must still identify the same confirmed
 // object. Server remains authoritative for funds, occupancy and eligibility.
 const current=authority.view().state?.hall;
 if(JSON.stringify(hospitalityTarget(current,item.keys))!==context.target){notify(tr('Объект изменился. Выберите его снова.','Об’єкт змінився. Виберіть його знову.'));return {ok:false,reason:'stale-target'}}
 authorityBusy=true;updatePending();
 try{
  const result=await authority.action(intent);if(result.ok){item.confirmed=true;updatePending()}adopt();
  if(!result.ok){notify(reason(result));if(authority.view().fenced)pendingActions.cancelWaiting('uncertain');return result}
  if(context.ui==='contractclaim')notify(tr('Контракт оплачен','Контракт сплачено'));
  return result;
 }finally{
  authorityBusy=false;if(authority.view().fenced)header();else{updateOwnerWallet();updatePending();const title=$('head').querySelector('.owner-hall-title b');if(title&&b){const next=L(names[id])+' · '+b.level;if(title.textContent!==next)title.textContent=next}}
  if(!terminated&&b){
   // Never reopen a sheet, replace a new placement, or use a changed detail
   // index after an earlier request finishes.
   if(tab&&tab===context.tab&&detail===context.detail&&!placing&&$('content')){const html=body();if(bodyMarkup!==html){bodyMarkup=html;$('content').innerHTML=html;paintCards()}}
   refresh();
  }
 }
}
async function sendIntent(a,i,intent){
 if(leaving||suspended||terminated||document.hidden)return;
 if(authority.view().fenced){notify(reason({reason:'uncertain'}));return}
 const keys=hospitalityKeys(intent),context={hall:id,frame:authority.view().frame,target:JSON.stringify(hospitalityTarget(authority.view().state?.hall,keys)),tab,detail,ui:a};
 const submission=pendingActions.submit(intent,keys,context);
 if(!submission.accepted)return; // same or conflicting tap: the visible pending marker stays
 if(document.activeElement?.matches?.('button[data-act]')){document.activeElement.dataset.awaiting='1';document.activeElement.disabled=true;document.activeElement.setAttribute('aria-busy','true');}
 if(a==='place'){placing=null;v.plan(null);}
 else if(['sell','fitconfirm','decorplace','decorsell','decormove','lobbyplace','lobbysell','lobbymove','eqplace','eqsell','eqmove'].includes(a))closeSheet();
 deferredRefresh.schedule();await submission.promise;
}
function sharedPassive(){
 if(!shared||!s||conflict||badSave)return
 const now=Date.now();if(document.hidden){sharedAnchor=now;return}
 if(now-sharedAnchor<PASSIVE_INTERVAL_MS)return
 sharedAnchor=now
 const delta=s.atlas?stationIncome(s.atlas).rate*PASSIVE_INTERVAL_MS/1000:0
 if(!delta)return
 const next=creditSharedPassive(s,delta);if(next&&persist(next)){s.wallet=next.wallet;s.ledger=next.ledger;const el=$('balance');if(el)el.textContent=money(s.wallet);if(tab==='portfolio'&&$('content')){bodyMarkup=body();$('content').innerHTML=bodyMarkup}}
}
if(shared){setInterval(sharedPassive,500);document.addEventListener('visibilitychange',()=>{sharedAnchor=Date.now()})}
addEventListener('storage',e=>{if(e.key===storageKey()){conflict=true;paused=true;header()}})
const icons={
 casino:'M4 4h16v16H4zM8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1',
 city:'M3 21V8h6v13m0-18h7v18m0-10h5v10H2M12 7h1m-1 4h1m-1 4h1',
 cafe:'M4 6h13v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 8h2a3 3 0 0 1 0 6h-2M2 22h18M7 2v1m4-1v1',
 hotel:'M3 5v15m0-4h18v4m-18-8h18v4M8 12V8h10q3 0 3 4M3 7h3v4H3',
 guests:'M16 21v-2a6 6 0 0 0-12 0v2M6 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M17 4q6 4 0 7m1 3q4 1 4 7',
 crew:'M3 8l9-5 9 5v10l-9 4-9-4zM3 8l9 5 9-5M12 13v9M8 6l9 5',
 shop:'M3 10l2-7h14l2 7q-2 4-6 0-3 4-6 0-4 4-6 0M5 13v8h14v-8M10 21v-6h4v6',
 stats:'M3 20h18M6 16v-5m6 5V4m6 12V8',guide:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',test:'M9 3h6m-5 0v7l-6 9q0 2 2 2h12q2 0 2-2l-6-9V3M8 14h8'
}
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const button=(a,label,c='',dis=false)=>'<button data-act="'+a+'" class="'+c+'" '+(dis?'disabled':'')+'>'+label+'</button>'
const row=(label,sub='',right='')=>'<div class="row"><div><b>'+label+'</b><small>'+sub+'</small></div>'+right+'</div>'
const tools=(...a)=>'<div class="tools">'+a.join('')+'</div>'
const note=t=>'<p>'+t+'</p>'
function translate(t){
 if(locale()==='en')return window.OfficeI18n.text(t);
 if(!lang)return t
 const dict=window.OfficeUk
 return ({'Войти в «Атлас»':'Увійти в «Атлас»','Игровой зал, сервис и смены':'Ігрова зала, сервіс і зміни'}[t]??dict[t])??t.replace('Недвижимость','Нерухомість').replace('В портфеле','У портфелі').replace('Купить','Купити').replace('Не хватает','Бракує')
}
const own=k=>s.owned.some(o=>o.id===k)
function url(){let q=new URLSearchParams({place:id});if(mode)q.set('mode','test');if(shared)q.set('shared','1');return '?'+q}
function launch(){
 $('cityPropertyPanel')?.remove()
 document.documentElement.lang=locale();document.title=shared?tr('Office · Три недвижимости','Office · Три об’єкти нерухомості'):translate('Office · Кафе и отель')
 panel=OfficeCityPropertyPanel.create({host,properties:{...P,CATALOG:shared?P.CATALOG:P.CATALOG.slice(0,2)},getPortfolio:()=>s,getBalance:()=>mode?99999999:liveOffice().balance,canAccess:()=>!b&&!atlasDialog,canBuy:()=>false,focus:k=>{
 id=k;v.focus(k);history.replaceState(null,'',url());nav();return true
 },cash:money,canEnter:own,enter,buy:k=>{
  let r=P.purchase(s,k,mode?99999999:s.wallet)
  if(r.ok){
   if(shared){const next={...s,owned:r.state.owned,wallet:r.balance};if(!persist(next))return {ok:false,reason:'storage'};s=next}
   else{s.owned=r.state.owned;if(!mode)s.wallet=r.balance;save()}
   header()
  }
  return r
 },tr:translate})
 launcher.onclick=()=>panel.isOpen()?overview():panel.open(id)
 launcher.hidden=false;panel.open(id);header();nav()
}
function overview(){panel.close();v.focus('all');nav()}
function liveOffice(){const q=embeddedAuthority.liveWallet?.();return {balance:Number.isFinite(q?.balance)?q.balance:s.wallet,rate:Number.isFinite(q?.rate)?q.rate:null,estimated:!!q?.estimated,breakdown:q?.breakdown??null};}
function officeRateText(q){
 if(!Number.isFinite(q.rate))return '—';
 return (q.estimated?'≈':'')+(q.rate<-.00001?'−':'')+'$'+Math.abs(q.rate).toLocaleString('ru-RU',{maximumFractionDigits:2})+(locale()==='en'?'/s':'/с');
}
function updateOwnerWallet(){
 const q=liveOffice(),bal=$('balance'),rate=$('ownerIncome');
 if(bal){const txt=money(q.balance);if(bal.textContent!==txt)bal.textContent=txt;}
 if(rate){const hidden=q.rate===null;if(rate.hidden!==hidden)rate.hidden=hidden;if(!hidden){const txt=officeRateText(q);if(rate.textContent!==txt)rate.textContent=txt;}}
 // The read-only budget sheet and header must paint the SAME sample, even
 // when the sheet or its close button retains keyboard/touch focus.
 if(embeddedAuthority&&tab==="portfolio"){
  const content=$("content");if(content){const html=portfolio(q);if(bodyMarkup!==html){bodyMarkup=html;content.innerHTML=html;}}
 }
}
function header(){
 const av=authority.view(),fenced=av.fenced;
 $('head').innerHTML=(b?button('exit',tr('Город','Місто')):'')+'<div class="owner-hall-title"><b>'+(b?L(names[id])+' · '+b.level:tr('Деловой квартал','Діловий квартал'))+'</b></div><button type="button" class="owner-balance" data-act="portfolio" aria-label="'+tr('Общий баланс и доход: подробнее','Спільний баланс і дохід: докладніше')+'"><small class="wallet-label">'+tr('Общий баланс','Спільний баланс')+' ›</small><strong id="balance"></strong><small id="ownerIncome"></small><small id="ownerPending" class="owner-pending" hidden role="status" aria-live="polite" aria-label="'+tr('Ожидающие действия','Дії в черзі')+'"></small></button>'+(fenced?button('authorityrecover',tr('Проверить связь','Перевірити зв’язок'),'warn'):b?button('authoritytick','↻','',authorityBusy):button('lang',lang?'UA':'RU'));
 $('head').querySelector('[data-act="authoritytick"]')?.setAttribute('aria-label',tr('Синхронизация','Синхронізація'));
 updateOwnerWallet();updatePending();launcher.querySelector('small').textContent=s.owned.length+' / 2'
}

function labels(){return {city:tr('Обзор','Огляд'),cafe:'Кафе',hotel:tr('Отель','Готель'),casino:'Казино',guests:tr('Гости','Гості'),prices:h?tr('Тарифы','Тарифи'):tr('Кухня','Кухня'),crew:tr('Команда','Команда'),shop:tr('Магазин','Крамниця'),stats:tr('Итоги','Підсумки'),guide:tr('Путь','Шлях'),test:tr('Тест','Тест'),portfolio:tr('Общий бюджет','Спільний бюджет'),slot:h?tr('Номер','Номер'):tr('Столик','Столик'),sale:tr('Продажа','Продаж'),equipment:tr('Оборудование','Обладнання'),equipselect:tr('Место установки','Місце встановлення'),equipsale:tr('Продажа','Продаж'),fitSale:tr('Снять оснащение','Зняти оснащення'),lobby:tr('Зона ожидания','Зона очікування'),lobbyselect:tr('Место установки','Місце встановлення'),lobbysale:tr('Продажа','Продаж'),decor:tr('Декор','Декор'),decorselect:tr('Место установки','Місце встановлення'),decorsale:tr('Продажа','Продаж')}}
function nav(){
 const list=b?['guests','prices','crew','shop','stats','guide']:['city','cafe','hotel']
 $('nav').innerHTML=list.map(k=>button(k,svg(k==='prices'?id:k)+labels()[k],(b?tab===k:tab?tab===k:panel?.isOpen()?k===id:k==='city')?'active':'')).join('')
}
function openAtlas(){
 if(!shared||atlasDialog||atlasLeaving||b||!own('casino')||conflict||badSave)return false
 if(!save())return false
 panel.close();id='casino';const d=atlasDialog=document.createElement('dialog'),f=document.createElement('iframe');d.id='sharedAtlas';d.setAttribute('aria-label',tr('Атлас · тестовый зал','Атлас · тестова зала'));f.title='Атлас';
 const active=()=>atlasDialog===d&&!conflict&&!badSave&&own('casino')
 f.atlas={centralPassive:true,read(initial){if(!active())throw Error('Inactive hall');return atlasSnapshot(s,initial)},commit(before,next,reason){
  if(!active())return false;const candidate=atlasCommit(s,before,next,reason);if(!candidate||!persist(candidate))return false;const previousRate=s.atlas?stationIncome(s.atlas).rate:0;if(stationIncome(candidate.atlas).rate!==previousRate)sharedAnchor=Date.now();s=candidate;header();return true;
 },exit:()=>closeAtlas()};f.src='./atlas/index.html?v=54-shared41';d.append(f);d.addEventListener('cancel',e=>{e.preventDefault();closeAtlas()});document.body.append(d);history.pushState({atlas:true},'',url()+'#atlas');d.showModal();return true
}
function closeAtlas(pop=false){
 if(!atlasDialog)return;const d=atlasDialog;atlasDialog=null;d.firstChild.atlas.dispose?.();d.close();d.remove();if(!pop&&history.state?.atlas){atlasLeaving=true;history.back();return}panel.open('casino');header();nav()
}
async function enter(k){
 if(k==='casino'||b||!own(k)||conflict||authorityBusy)return false
 authorityBusy=true;try{const result=await authority.open(k);if(!result.ok){notify(reason(result));return false}adopt()}finally{authorityBusy=false;header()}
 panel.close();launcher.hidden=true;id=k;b=s[id];h=b.h;paused=false;speed=1;host.className='inside '+id
 if(!embeddedAuthority)history.pushState({hall:id},'',url()+'#inside')
 v.open(b,h?tr('О Т Е Л Ь','Г О Т Е Л Ь'):'К А Ф Е');v.pause(false)
 $('camera').innerHTML=button('center','◎')
 $('status').hidden=false;closeSheet();header();refresh();save()
}
function leave(){
 if(!b)return
 save();b=null;speed=1;paused=false;placing=null;host.className=''
 v.open(null);v.pause(false);$('camera').innerHTML=$('pins').innerHTML=$('moods').innerHTML=$('summary').innerHTML='';$('status').hidden=true
 closeSheet();launcher.hidden=false;panel.open(id);header();nav()
}
addEventListener('popstate',e=>{if(atlasLeaving){atlasLeaving=false;panel.open('casino');header();nav();return}if(atlasDialog&&!e.state?.atlas)closeAtlas(true);else if(b)void authorityLeave();else if(e.state?.hall&&own(e.state.hall))void enter(e.state.hall)})
function closeSheet(){cancelCardPaint();tab='';sheet.hidden=true;sheet.innerHTML='';nav()}
const stages={line:['Очередь','Черга'],order:['Заказ','Замовлення'],check:['Заселение','Заселення'],walk:['Идёт к месту','Іде до місця'],ticket:['Ждёт кухню','Чекає на кухню'],cook:['Готовится','Готується'],ready:['К выдаче','До видачі'],pickup:['Сбор заказа','Збір замовлення'],deliver:['Подача','Подача'],eat:['За столом','За столом'],pay:['Оплата','Оплата'],bags:['Ждёт багаж','Чекає на багаж'],carry:['Багаж','Багаж'],stay:['В номере','У номері'],'breakfast-wait':['Ждёт завтрак','Чекає сніданок'],'breakfast-deliver':['Несут завтрак','Несуть сніданок'],'breakfast-eat':['Завтракает','Снідає'],request:['Вызов','Виклик'],service:['Сервис','Сервіс'],leave:['На ресепшен','До рецепції'],out:['Расчёт','Розрахунок'],exit:['Выход','Вихід']}
const offerName=(g,o)=>h?(g.id%2?tr('Поздний выезд','Пізній виїзд'):tr('Завтрак в номер','Сніданок у номер')):L(E.products[o.dish])
function special(g){
 const o=E.offer(b,g)
 if(!o)return g.extra&&g.k!=='exit'?note(g.extra.failed?tr('Завтрак не доставлен · не в счёте','Сніданок не доставлено · не в рахунку'):g.extra.pending?tr('◷ Завтрак заказан · платёж после доставки','◷ Сніданок замовлено · оплата після доставки'):'✓ '+offerName(g,g.extra)+' · +'+money(g.extra.amount)):''
 return row(offerName(g,o),tr('К чеку','До чека')+' +'+money(o.amount)+' · +'+o.delay+' с'+(o.cost?' · −'+money(o.cost):h?'':' · '+E.recipe(o.dish).map(k=>L(stockNames[k])).join(', ')),button('extra:'+g.id,tr('Принять','Прийняти'),'gold'))
}
const profileLabel=g=>h?(!g.booking?L(E.hotelProfiles[E.hotelProfile(g)]):''):L(E.cafeProfiles[E.cafeGuestProfile(g)])
function cafePrep(g){if(h||g.k!=='cook')return '';const tasks=E.prepStatus(b,g);return tasks.length?note(tasks.map(t=>L(E.jobs.cafe[t.role])+' · '+(t.done?'✓':t.working?t.seconds+' с':tr('В очереди','У черзі'))).join(' · ')):''}
const guest=g=>row((g.booking?tr('Бронь · ','Бронь · '):g.cafeEvent?tr('Встреча · ','Зустріч · '):g.special?'★ ':'')+'№'+g.id+(g.partner?' · 2 '+tr('гостя','гості'):'')+' · '+L(stages[g.k])+(g.t?' · '+Math.ceil(g.t)+' с':''),(profileLabel(g)?profileLabel(g)+' · ':'')+(g.i===-1?'':L((h?E.items.hotel:E.products)[g.product])+(g.secondProduct!=null?' + '+L(E.products[g.secondProduct]):'')+' · '+money(g.bill)+' · ')+tr('Настроение ','Настрій ')+Math.round(g.mood)+'%',g.helped||g.k==='exit'?'':button('help:'+g.id,tr('Помочь','Допомогти')))+(h&&g.requestType!=null?note((g.requestFailed?'! ':g.amenityDelivered?'✓ ':'◷ ')+(g.selfService?tr('Мини-бар · вода','Мінібар · вода'):L(E.amenities[g.requestType]))):'')+(h&&g.lounge&&g.k==='line'?note(g.lounge.phase==='sit'?tr('Сидит в зоне ожидания','Сидить у зоні очікування'):g.lounge.phase==='walk'?tr('Идёт к месту ожидания','Іде до місця очікування'):tr('Возвращается к стойке','Повертається до стійки')):'')+cafePrep(g)+special(g)
const stockNames=[['Зёрна','Зерна'],['Молоко','Молоко'],['Мука','Борошно'],['Яйца','Яйця']]
const reviews={
 full:['Не дождался свободного места','Не дочекався вільного місця'],
 stock:['В меню ничего не осталось','У меню нічого не залишилось'],
 slow:['Слишком долго ждал','Надто довго чекав'],
 extra:['Спасибо за дополнительный сервис!','Дякую за додатковий сервіс!'],
 booking:['Номер ждал меня к заезду','Номер чекав на мене до заїзду'],
 cafeEvent:['Стол и заказ были готовы к встрече','Стіл і замовлення були готові до зустрічі'],
 help:['Спасибо за внимание!','Дякую за увагу!'],
 excellent:['Отличный сервис, вернусь!','Чудовий сервіс, повернуся!'],
 amenity:['Быстро привезли принадлежности в номер','Швидко принесли приладдя в номер'],
 minibar:['Вода была сразу в мини-баре','Вода була одразу в мінібарі'],
 amenityMissing:['Не дождался обслуживания номера','Не дочекався обслуговування номера'],
 breakfastMissing:['Не дождался завтрака','Не дочекався сніданку'],
 normal:['Всё прошло хорошо','Усе пройшло добре']
}
function cafeEventPanel(){
 const event=b.cafeEvent,pkg=E.eventPackages[cafeEventPackage];
 let out='<section class="feature cafe-event"><b>'+tr('Деловые встречи','Ділові зустрічі')+'</b>';
 if(b.level<2)return out+note(tr('Откроется на втором уровне кафе.','Відкриється на другому рівні кафе.'))+'</section>';
 out+=note(tr('Два гостя, конкретный стол, фиксированный счёт +12%. Ингредиенты резервируются; оплата только после обслуживания.','Двоє гостей, конкретний стіл, фіксований рахунок +12%. Інгредієнти резервуються; оплата лише після обслуговування.'));
 if(event){const type=E.eventPackages[event.package];return out+row(L(type.label)+' · №'+(event.slot+1),event.arrived?tr('Гости пришли','Гості прийшли'):tr('До встречи','До зустрічі')+' '+Math.ceil(Math.max(0,event.at-b.time))+' с','<strong>'+money(event.quote)+'</strong>')+note(type.dishes.map(d=>L(E.products[d])).join(' + '))+button('eventcancel',tr('Отменить встречу','Скасувати зустріч'),'warn',event.arrived)+'</section>'}
 out+=tools(...E.eventPackages.map((a,i)=>button('eventpackage:'+i,L(a.label),cafeEventPackage===i?'gold':'',b.level<a.level)));
 out+=note(pkg.dishes.map(d=>L(E.products[d])).join(' + ')+' · '+pkg.seconds+' с');
 out+=b.rooms.filter(Boolean).length<2?note(tr('Построй хотя бы два столика: одно место для обычных гостей.','Побудуй хоча б два столики: одне місце для звичайних гостей.')):!b.rooms.some(r=>r?.t>=1)?note(tr('Нужен столик «Бистро» или диван.','Потрібен столик «Бістро» або диван.')):tools(...b.rooms.map((r,i)=>r?.t>=1?button('eventbook:'+i,'№'+(i+1)+' · '+money(E.cafeEventQuote(b,i,cafeEventPackage).quote),'',!E.canCafeEvent(b,i,cafeEventPackage)):''));return out+'</section>'
}
function feature(){
 if(h){
  const list=E.bookings(b),limit=E.bookingLimit(b),choices=E.bookingWindows.filter(w=>b.level>=w.level)
  if(!choices.some(w=>w.seconds===bookingWindow))bookingWindow=20
  const pairAllowed=b.level>=2&&b.rooms.some(r=>r?.t>=1);if(!pairAllowed)bookingParty=1
  return '<section class="feature booking-calendar"><b>'+tr('Расписание заездов','Розклад заїздів')+' · '+list.length+'/'+limit+'</b>'+
   note(tr('Удерживай свободные номера к заезду. Цена фиксируется при брони; гости с бронью проходят первыми.','Утримуй вільні номери до заїзду. Ціна фіксується при бронюванні; гості з бронюванням проходять першими.'))+
   (list.length?list.map(book=>row('№'+(book.i+1)+(book.party===2?' · 2 '+tr('гостя','гості'):'')+' · '+money(book.quote),book.arrived?tr('На ресепшене','На рецепції'):tr('До заезда ','До заїзду ')+Math.ceil(Math.max(0,book.at-b.time))+' с',button('cancelbook:'+book.i,tr('Отмена','Скасувати'),'warn',book.arrived))).join(''):note(tr('Запланированных заездов нет.','Запланованих заїздів немає.')))+
   tools(button('bookingparty:1',tr('1 гость','1 гість'),bookingParty===1?'gold':''),button('bookingparty:2',tr('2 гостя · +18%','2 гості · +18%'),bookingParty===2?'gold':'',!pairAllowed))+
   (bookingParty===2?note(tr('Двухместное размещение: комфорт или люкс, один общий счёт.','Двомісне розміщення: комфорт або люкс, один спільний рахунок.')):'')+
   tools(...choices.map(w=>button('bookwindow:'+w.seconds,w.seconds+' с · +'+w.bonus+'%',bookingWindow===w.seconds?'gold':'')))+
   (list.length>=limit?note(tr('Лимит бронирований достигнут. Оставь место обычным гостям.','Ліміт бронювань досягнуто. Залиш місце звичайним гостям.')):tools(...b.rooms.map((r,i)=>r&&!r.reservation?button('reserve:'+i,'№'+(i+1)+' · '+money(E.bookingQuote(b,r,bookingWindow,bookingParty)),'',!E.canReserve(b,i,bookingWindow,bookingParty)):'')))+'</section>'
 }
 const pack=E.wholesale(b)
 return '<section class="feature"><b>'+tr('Предложение дня','Пропозиція дня')+' · +12%</b>'+
 note(tr('Каждый второй гость закажет выбранную позицию, пока есть ингредиенты.','Кожен другий гість замовить обрану позицію, поки є інгредієнти.'))+
 tools(...E.products.map((p,i)=>E.menuOK(b,i)?button('special:'+i,L(p),b.special===i?'gold':'') :''))+
 (b.delivery?row(({road:tr('Поставка в пути','Постачання в дорозі'),arrive:tr('Курьер несёт коробку','Кур’єр несе коробку'),waiting:tr('Проверяет накладную','Перевіряє накладну'),unloading:tr('Разгружает коробку','Розвантажує коробку')})[E.supplierStatus(b)]||tr('Поставка в пути','Постачання в дорозі'),tr('До пополнения','До поповнення')+' · '+b.delivery.count.join(' / '),Math.ceil(Math.max(0,(b.supplier?.readyAt??b.delivery.at)-b.time))+' с'):
 row(tr('Опт · скидка 20%','Гурт · знижка 20%'),pack.count.join(' / ')+' · 35 с',button('wholesale',money(pack.cost),'',!pack.cost||!b.rooms.some(Boolean))))+'</section>'+cafeEventPanel()
}
function masteryPanel(){
 const {tier,next,goals,done,nextAction}=E.businessMastery(b)
 const tiers=[tr('Первый визит','Перший візит'),h?tr('Городской отель','Міський готель'):tr('Популярное кафе','Популярне кафе'),tr('Флагман','Флагман')]
 const labels={rooms:h?tr('Номера','Номери'):tr('Столы','Столи'),served:tr('Оплаты','Оплати'),
  level:tr('Уровень здания','Рівень будівлі'),trained:tr('Обученные профессии','Навчені професії'),rep:tr('Репутация','Репутація'),
  roomsUpgraded:tr('Номера с улучшенной отделкой','Номери з покращеним оздобленням'),equipment:tr('Модули кухни','Модулі кухні'),
  types:h?tr('Типы номеров','Типи номерів'):tr('Типы столиков','Типи столиків'),requests:tr('Запросы выполнены','Запити виконано'),people:tr('Обслужено гостей','Обслуговано гостей')}
 const title=tier===3?(h?tr('Флагманский отель','Флагманський готель'):tr('Флагманское кафе','Флагманське кафе')):tr('Путь развития','Шлях розвитку')+' · '+tier+'/3'
 if(tier===3)return '<section class="feature mastery complete"><b>🏆 '+title+'</b>'+note(tr('Высший статус достигнут и сохранён. Продолжайте управлять бизнесом.','Найвищий статус досягнуто та збережено. Продовжуйте керувати бізнесом.'))+'</section>'
 const actionName={shop:tr('Строить и улучшать','Будувати й покращувати'),crew:tr('Управлять командой','Керувати командою'),prices:h?tr('Тарифы и склад','Тарифи та склад'):tr('Кухня и склад','Кухня та склад'),guests:tr('Управлять гостями','Керувати гостями')}
 return '<section class="feature mastery"><b>'+title+'</b><small>'+tiers[next-1]+' · '+done+'/'+goals.length+'</small><progress max="'+goals.length+'" value="'+done+'"></progress>'+
 '<div class="mastery-list">'+goals.map(g=>'<div class="mastery-goal'+(g.done?' done':'')+'"><span>'+(g.done?'✓ ':'◷ ')+labels[g.key]+'</span><strong>'+Math.min(g.value,g.target)+'/'+g.target+'</strong></div>').join('')+'</div>'+
 (nextAction&&nextAction!==tab?button(nextAction,actionName[nextAction],'gold'):'')+
 '</section>'
}
const delayLabels={
 queue:['Очередь','Черга','Проверь загрузку зала и штат.','Перевір завантаження залу та штат.'],
 seats:['Нет свободных столов','Немає вільних столів','Добавь ещё один стол, если есть место.','Додай ще один стіл, якщо є місце.'],
 rooms:['Нет свободных номеров','Немає вільних номерів','Увеличь предложение номеров или следи за уборкой.','Збільш пропозицію номерів або стеж за прибиранням.'],
 cleaning:['Ожидание уборки','Очікування прибирання','Обучи горничную или найми вторую.','Навчи покоївку або найми другу.'],
 renovation:['Номера в ремонте','Номери в ремонті','Не закрывай все номера одновременно.','Не закривай усі номери одночасно.'],
 booking:['Номера забронированы','Номери заброньовано','Оставь часть номеров для обычных гостей.','Залиш частину номерів для звичайних гостей.'],
 double:['Нет номера для пары','Немає номера для пари','Парам нужен комфорт или люкс.','Парам потрібен комфорт або люкс.'],
 menu:['Нет доступных позиций меню','Немає доступних позицій меню','Включи позицию меню и проверь персонал.','Увімкни позицію меню та перевір персонал.'],
 stock:['Не хватает ингредиентов','Не вистачає інгредієнтів','Пополнить запасы можно во вкладке кухни.','Поповнити запаси можна у вкладці кухні.'],
 reception:['Занят администратор','Зайнятий адміністратор','Найми ещё одного или обучи текущего.','Найми ще одного або навчи поточного.'],
 waiter:['Нет свободного официанта','Немає вільного офіціанта','Проверь загрузку официантов.','Перевір завантаження офіціантів.'],
 barista:['Занят бариста','Зайнятий бариста','Помогут обучение, станция или второй бариста.','Допоможуть навчання, станція або другий бариста.'],
 cook:['Занят повар','Зайнятий кухар','Помогут кухонный модуль или второй повар.','Допоможуть кухонний модуль або другий кухар.'],
 porter:['Занят портье','Зайнятий портьє','Проверь нагрузку на портье.','Перевір навантаження на портьє.'],
 maid:['Занята горничная','Зайнята покоївка','Проверь очередь запросов и уборки.','Перевір чергу запитів та прибирання.'],
 amenityStock:['Нет принадлежностей','Немає приладдя','Включи автопополнение или пополни запас.','Увімкни автопоповнення або поповни запас.']
}
const reviewText=k=>k?.startsWith('delay:')&&delayLabels[k.slice(6)]?L(delayLabels[k.slice(6)]):L(reviews[k]??reviews.normal)
function diagnosticsPanel(){
 const d=diagnosticView(b)
 return '<section class="feature service-diagnostic"><b>'+tr('Где теряется время','Де втрачається час')+'</b>'+note(tr('Последние 20 завершённых визитов. Секунды ожидания — только когда обслуживание реально остановилось, не время еды или сна.','Останні 20 завершених візитів. Секунди очікування — лише коли обслуговування справді зупинилося, не час їжі чи сну.'))+
 (d.sample?row(tr('Выборка','Вибірка'),tr('Ушли без оплаты','Пішли без оплати')+' '+d.missed,d.sample+'/20')+row(tr('Средняя задержка','Середня затримка'),tr('На один визит','На один візит'),Math.round(d.mean)+' с')+
 (d.top.length?d.top.map(([k,n])=>row(L(delayLabels[k]),tr(delayLabels[k][2],delayLabels[k][3]),'<strong>'+Math.round(n)+' с</strong>')).join(''):note(tr('Серьёзных задержек в этой выборке нет.','Суттєвих затримок у цій вибірці немає.'))):note(tr('Данные появятся после первых визитов. Старые визиты не пересчитываются.','Дані з’являться після перших візитів. Старі візити не перераховуються.'))) +'</section>'
}
function advisorPanel(){
 const a=serviceAdvice(b);if(!a)return '';
 const msgs={
  first:[tr('Начни с первого объекта','Почни з першого об’єкта'),tr('Первые два базовых объекта уже включены в стоимость недвижимости. Выбирай место сам.','Перші два базові об’єкти вже включено у вартість нерухомості. Обирай місце самостійно.')],
  stock:[tr('Пополнить ингредиенты','Поповнити інгредієнти'),tr('Заказы ждут запасы. Включи автозакупку или закажи поставку со скидкой.','Замовлення чекають на запаси. Увімкни автозакупівлю або замов постачання зі знижкою.')],
  menu:[tr('Открыть доступное блюдо','Відкрити доступну страву'),tr('Гостям нужно хотя бы одно доступное блюдо с персоналом и запасом.','Гостям потрібна хоча б одна доступна страва з персоналом та запасом.')],
  amenityStock:[tr('Пополнить принадлежности','Поповнити приладдя'),tr('Гости ждут принадлежности. Проверь склад и автопополнение.','Гості чекають на приладдя. Перевір склад та автопоповнення.')],
  booking:[tr('Оставить свободные номера','Залишити вільні номери'),tr('Не бронируй каждый доступный номер. Оставь место новым гостям.','Не бронюй кожен доступний номер. Залиш місце новим гостям.')],
  renovation:[tr('Дождаться завершения ремонта','Дочекатися завершення ремонту'),tr('Ремонт временно закрывает номера. Не ремонтируй все сразу.','Ремонт тимчасово закриває номери. Не ремонтуй усі одночасно.')],
  double:[tr('Открыть двухместный номер','Відкрити двомісний номер'),tr('Пара может заселиться только в комфорт или люкс.','Пара може заселитися лише у комфорт або люкс.')],
  capacity:[tr('Добавить место','Додати місце'),tr('Есть доступная позиция для дополнительного объекта.','Є доступна позиція для додаткового об’єкта.')],
  hire:[tr('Усилить команду','Посилити команду'),a.role==null?'':L(E.jobs[id][a.role])+': '+tr('нанять дополнительного сотрудника, если бюджет позволяет.','найняти додаткового працівника, якщо бюджет дозволяє.')],
  training:[tr('Обучить команду','Навчити команду'),a.role==null?'':L(E.jobs[id][a.role])+': '+tr('доступен следующий курс, который сокращает время работы.','доступний наступний курс, що скорочує час роботи.')],
  equipment:[tr('Установить оборудование','Встановити обладнання'),tr('Специальный модуль ускоряет фактическое приготовление заказов.','Спеціальний модуль прискорює фактичне приготування замовлень.')],
  price:[tr('Снизить нагрузку через тариф','Зменшити навантаження через тариф'),tr('Попробуй поднять цены на 10%. Поток станет реже; следи за отзывами и прибылью.','Спробуй підняти ціни на 10%. Потік зменшиться; стеж за відгуками та прибутком.')],
  clean:[tr('Освободить готовый номер','Звільнити готовий номер'),tr('Срочная уборка помогает, пока команда готовит остальные номера.','Термінове прибирання допомагає, поки команда готує інші номери.')],
  decor:[tr('Поднять качество оформления','Покращити оформлення'),tr('Декор поднимает настроение входящих гостей до +8. Это помогает репутации.','Декор підвищує настрій гостей до +8. Це допомагає репутації.')],
  renovate:[tr('Улучшить отделку номеров','Покращити оздоблення номерів'),tr('Отделка повышает настроение и тариф. Обновляй номера по очереди.','Оздоблення підвищує настрій та тариф. Оновлюй номери по черзі.')],
  priceRep:[tr('Проверить спрос и цены','Перевірити попит та ціни'),tr('Если репутация не растёт, попробуй поднять цены на 10%. Более редкие визиты уменьшают нагрузку.','Якщо репутація не зростає, спробуй підняти ціни на 10%. Рідші візити зменшують навантаження.')],
  assist:[tr('Обслужить гостей внимательнее','Обслуговувати гостей уважніше'),tr('Раз за визит можно помочь гостю: быстрее обслуживание и лучше настроение.','Раз за візит можна допомогти гостю: швидше обслуговування та кращий настрій.')],
  fine:[tr('Серьёзных задержек нет','Суттєвих затримок немає'),tr('По последним визитам сервис работает стабильно.','За останніми візитами сервіс працює стабільно.')]
 };
 const [name,body]=msgs[a.key],action={shop:tr('В магазин','До крамниці'),crew:tr('К команде','До команди'),prices:h?tr('К тарифам','До тарифів'):tr('На кухню','До кухні'),guests:tr('К гостям','До гостей')};
 return '<section class="feature service-advisor" data-advice="'+a.key+'"><b>'+tr('Совет по управлению','Порада з управління')+'</b><strong>'+name+'</strong>'+note(body)+(a.why?note(L(delayLabels[a.why])+' · '+Math.round(a.seconds)+' с / '+a.sample+' '+tr('визитов','візитів')):'')+(a.action&&tab!==a.action?button(a.action,action[a.action],'gold'):'')+'</section>'
}
function goals(){
 const l=b.level,target=E.expansionTarget(b),m=b.log[0]
 return masteryPanel()+advisorPanel()+'<section class="feature"><b>'+tr('Сервис','Сервіс')+' · ★ '+Math.floor(b.rep)+' / 100</b>'+
 (l<3?'<progress max="'+target+'" value="'+b.served+'"></progress><small>'+tr('Следующий уровень','Наступний рівень')+' · '+b.served+'/'+target+' · ★ '+(60+l*6)+' · '+money(E.expansionCost(b))+'</small>':'')+
 (m?.reason?note('№'+m.id+' · «'+reviewText(m.reason)+'»'):'')+'</section>'
}
function prices(){
 return feature()+note(tr('Дорогие позиции снижают спрос. Цена фиксируется при заказе или заселении.','Високі ціни знижують попит. Вартість фіксується під час замовлення чи заселення.'))+(!h?note(tr('Гости выбирают меню по вкусу и цене; люди с кофе на ходу менее терпеливы.','Гості обирають меню за смаком і ціною; ті, хто зайшов по швидку каву, менш терплячі.')):'')+
 (h?E.items.hotel:E.products).map((a,i)=>{
  let missing=!h&&i>=2&&!b.crew.some(w=>w.j===1),lock=!h&&i===3&&b.level<2,stat=!h?E.cafeMenuStats(b).items[i]:null
  return row(L(a)+' · '+money((h?E.rates[i]:a[2])*b.prices[i]),h?tr('За проживание','За проживання'):lock?tr('С уровня 2','З рівня 2'):missing?tr('Нужен повар','Потрібен кухар'):E.recipe(i).map(k=>L(stockNames[k])).join(', ')+' · '+tr('Продано','Продано')+' '+stat.quantity,
  (h?'':button('menu:'+i,b.enabled[i]?'✓':'○',b.enabled[i]?'gold':'',missing||lock))+button('less:'+i,'−','',b.prices[i]<=.8)+button('more:'+i,'+','',b.prices[i]>=1.5))
 }).join('')+(h?'<section class="feature"><b>'+tr('Сервис номеров · принадлежности','Сервіс номерів · приладдя')+'</b>'+row(tr('Доставлено','Доставлено')+' '+(b.roomServiceServed||0),tr('Не выполнено','Не виконано')+' '+(b.roomServiceMissed||0),button('roomauto',tr('Автозаказ','Автозакупівля')+(b.roomAuto!==false?' ✓':' ○'),b.roomAuto!==false?'gold':''))+E.amenities.map((a,i)=>row(L(a)+' · '+E.hotelStock(b)[i],money(a[2])+tr(' / ед.',' / од.'),button('roomstock:'+i,'+8 · '+money(8*a[2]),'',E.hotelStock(b)[i]>16))).join('')+'</section>':row(tr('Склад','Склад'),tr('При остатке меньше 3 ед.','Якщо залишиться менше 3 од.'),button('auto',tr('Автозаказ','Автозакупівля')+(b.auto?' ✓':' ○'),b.auto?'gold':''))+
 stockNames.map((a,i)=>row(L(a)+' · '+b.stock[i]+(b.cafeEvent?.reserved?.[i]?' · '+tr('резерв','резерв')+' '+b.cafeEvent.reserved[i]:''),money(E.supply[i])+tr(' / ед.',' / од.'),button('stock:'+i,'+'+E.restockAmount(b,i)+' · '+money(E.restockAmount(b,i)*E.supply[i]),'',!E.restockAmount(b,i)))).join(''))
}
const equipmentEffect=i=>[tr('Кофе готовится на 25% быстрее','Кава готується на 25% швидше'),tr('Кухня готовит на 35% быстрее','Кухня готує на 35% швидше'),tr('+5 настроения при подаче','+5 настрою під час подачі')][i]
const equipSpotName=i=>i===0?tr('А · середина','А · середина'):tr('Б · правый край','Б · правий край')
function equipmentShop(){
 const list=E.cafeEquipment(b)
 return '<section class="feature"><b>'+tr('Оборудование кухни','Обладнання кухні')+' · '+list.filter(Boolean).length+'/2</b>'+
 note(tr('Отдельные модули у задней стены. Касса не меняется. Персонал работает у купленного оборудования.','Окремі модулі біля задньої стіни. Каса не змінюється. Персонал працює біля придбаного обладнання.'))+
 '<div class="cards">'+E.equipment.map((item,i)=>button('eqselect:'+i,'<canvas data-equipcard="'+i+'"></canvas>'+L(item)+'<small>'+equipmentEffect(i)+'</small><strong>'+money(item[2])+'</strong>','',list.every(Boolean)||list.some(e=>e?.t===i))).join('')+'</div>'+
 list.map((o,i)=>o?row(equipSpotName(i)+' · '+L(E.equipment[o.t]),equipmentEffect(o.t),button('eqmanage:'+i,tr('Открыть','Відкрити'))):'').join('')+'</section>'
}
function equipmentManage(){
 const item=E.cafeEquipment(b)[detail]
 if(!item)return equipmentShop()
 const busy=E.equipmentBusy(b,detail),other=1-detail
 return row(L(E.equipment[item.t]),equipSpotName(detail),'<strong>'+money(item.paid)+'</strong>')+
 note(equipmentEffect(item.t))+tools(button('eqmove',tr('Перенести','Перенести')+' · '+equipSpotName(other),'',busy||!!b.equipment[other]),button('eqsale',tr('Продать','Продати'),'warn',busy))+
 note(busy?tr('Подождите завершения работы сотрудника.','Дочекайтеся завершення роботи працівника.'):tr('Продажа возвращает 55% затрат.','Продаж повертає 55% витрат.'))
}
const lobbyEffect=t=>{const a=E.hotelLobbyCatalog[t];return tr('2 места · +','2 місця · +')+a[4]+tr(' с ожидания · +',' с очікування · +')+a[5]+tr(' настроения',' настрою')}
function lobbyShop(){const list=E.hotelLobby(b),q=E.lobbyOccupancy(b);return '<section class="feature"><b>'+tr('Зона ожидания','Зона очікування')+' · '+q.occupied+'/'+q.capacity+'</b>'+note(tr('Гости ждут свою очередь сидя. Места не заменяют номера и не перекрывают проходы.','Гості чекають на свою чергу сидячи. Місця не замінюють номери та не перекривають проходи.'))+
 '<div class="cards lobby-cards">'+E.hotelLobbyCatalog.map((a,i)=>button('lobbyselect:'+i,'<canvas data-lobbycard="'+i+'"></canvas>'+L(a)+'<small>'+lobbyEffect(i)+'</small><strong>'+(b.level<a[3]?tr('Ур. ','Рів. ')+a[3]:money(a[2]))+'</strong>','',b.level<a[3]||list.every(Boolean))).join('')+'</div>'+
 list.map((o,i)=>o?row(equipSpotName(i)+' · '+L(E.hotelLobbyCatalog[o.t]),E.lobbyBusy(b,i)?tr('Есть ожидающие гости','Є гості в очікуванні'):tr('Свободно','Вільно'),button('lobbymanage:'+i,tr('Открыть','Відкрити'))):'').join('')+'</section>'}
function lobbyManage(){const o=E.hotelLobby(b)[detail];if(!o)return lobbyShop();const busy=E.lobbyBusy(b,detail),other=1-detail;return row(L(E.hotelLobbyCatalog[o.t]),equipSpotName(detail),money(o.paid))+note(lobbyEffect(o.t))+tools(button('lobbymove',tr('Перенести','Перенести')+' · '+equipSpotName(other),'',busy||!!E.hotelLobby(b)[other]),button('lobbysale',tr('Продать','Продати'),'warn',busy))+note(busy?tr('Подождите, пока гости освободят место.','Дочекайтеся, поки гості звільнять місце.'):tr('Продажа возвращает 55% затрат.','Продаж повертає 55% витрат.'))}
function lobbyStats(){const q=E.lobbyOccupancy(b);return '<section class="feature"><b>'+tr('Зона ожидания','Зона очікування')+'</b>'+row(tr('Мест зарезервировано','Місць зарезервовано'),tr('Гостей воспользовались','Гостей скористалися')+' '+q.used,q.occupied+'/'+q.capacity)+row(tr('Сидят в ожидании','Сидять в очікуванні'),' ',String(q.seated))+'</section>'}
const decorPlace=i=>i===0?tr('А · задняя стена','А · задня стіна'):tr('Б · правый край','Б · правий край')
const decorEffect=t=>tr('Настроение гостей','Настрій гостей')+' +'+E.decorCatalog[t][5]
function decorShop(){
 const slots=E.decor(b)
 return '<section class="feature"><b>'+tr('Атмосфера зала','Атмосфера зали')+' · +'+E.decorMood(b)+'</b>'+note(tr('Два места на стене. Декор повышает настроение новых гостей, не занимая проходы. Общий бонус не выше +8.','Два місця на стіні. Декор покращує настрій нових гостей, не займаючи проходи. Загальний бонус не вище +8.'))+
 '<div class="cards">'+E.decorCatalog.map((d,i)=>button('decorselect:'+i,'<canvas data-decorcard="'+i+'"></canvas>'+L(d)+'<small>+'+d[5]+' '+tr('настроения','настрою')+'</small><strong>'+(b.level<d[4]?tr('Ур. ','Рів. ')+d[4]:money(E.decorPrice(b,i)))+'</strong>','',b.level<d[4]||slots.every(Boolean))).join('')+'</div>'+
 '<div class="tools">'+slots.map((o,i)=>o?button('decormanage:'+i,decorPlace(i)+' · '+L(E.decorCatalog[o.t])):'').join('')+'</div></section>'
}
function decorManage(){
 const item=E.decor(b)[detail];if(!item)return decorShop();const other=1-detail
 return row(L(E.decorCatalog[item.t]),decorPlace(detail),money(item.paid))+note(decorEffect(item.t))+tools(button('decormove',tr('Перенести','Перенести')+' · '+decorPlace(other),'',!!E.decor(b)[other]),button('decorsale',tr('Продать','Продати'),'warn'))+note(tr('Продажа возвращает 55% затрат. Эффект уже обслуживаемых гостей не меняется.','Продаж повертає 55% витрат. Ефект гостей, що вже обслуговуються, не змінюється.'))
}
function hallThemePanel(){
 const options=hallThemes[id];
 return '<section class="feature hall-themes"><b>'+tr('Оформление зала','Оформлення зали')+'</b>'+
 note(tr('Меняются стены, пол и отделка, без перестановки мебели и изменений дохода.','Змінюються стіни, підлога та оздоблення, без перестановки меблів і змін доходу.'))+
 '<div class="hall-theme-grid">'+options.map((_,i)=>{const a=hallThemeStatus(b,i),art='<img width="640" height="360" decoding="async" loading="lazy" alt="" src="./hall-previews/'+id+'-'+i+'.webp?v=interiors2">';
  return button('halltheme:'+i,art+'<strong>'+L(a.name)+'</strong><small>'+(a.selected?'✓ '+tr('Выбрано','Обрано'):a.allowed?tr('Бесплатно','Безкоштовно'):tr('Уровень','Рівень')+' '+a.level)+'</small>',a.selected?'gold':'',a.selected||!a.allowed);
 }).join('')+'</div></section>'
}
function shop(){
 let l=b.level
 return row(tr('Установлено','Встановлено')+' '+b.rooms.filter(Boolean).length+' / '+E.capacity(b),tr('Доступны любые свободные места','Доступні всі вільні місця'))+'<div class="cards">'+E.items[id].map((a,i)=>button('buy:'+i,'<canvas data-card="'+i+'"></canvas>'+L(a)+'<small>'+(h?money(E.rates[i]):'+'+i*18+'%')+'</small><strong>'+(l<a[3]?tr('Ур. ','Рів. ')+a[3]:E.price(b,i)?money(a[2]):tr('Включено','Включено')+' ×'+b.credit)+'</strong>','',l<a[3])).join('')+'</div>'+
 note(tr('Выберите модель и коснитесь места на полу. Проверьте расположение и подтвердите установку.','Оберіть модель і торкніться місця на підлозі. Перевірте розташування та підтвердьте встановлення.'))+
 '<div class="slots">'+b.rooms.map((r,i)=>r?button('slot:'+i,(i+1)+' · '+L(E.items[id][r.t])):'').join('')+'</div>'+
 (l<3?row(tr('Расширить зал','Розширити зал')+' · '+(l+1),tr('Оплат ','Оплат ')+b.served+'/'+E.expansionTarget(b)+' · ★ '+Math.floor(b.rep)+'/'+(60+l*6),button('expand',money(E.expansionCost(b)),'gold')):note(tr('Все места открыты','Усі місця відкрито')))+(h?lobbyShop():equipmentShop())+decorShop()+hallThemePanel()
}
function fittingEffect(t){return [tr('Экран включается при заселении','Екран вмикається під час заселення'),tr('Вода из запасов без ожидания','Вода із запасів без очікування'),tr('Деловым гостям +6 настроения','Діловим гостям +6 настрою')][t]}
function roomFittingPanel(r,busy){
 const slots=E.roomFittings(r),list=E.roomFittingsCatalog
 const occupied=slots.filter(Boolean).length
 return '<section class="feature"><b>'+tr('Оснащение номера','Оснащення номера')+' · '+occupied+'/2</b>'+note(tr('Два места: телевизор на стене и мини-бар либо рабочее место. Надбавка включена в тариф номера.','Два місця: телевізор на стіні та мінібар або робоче місце. Надбавку включено до тарифу номера.'))+
 (occupied?slots.map((o,i)=>o?row(L(list[o.t])+' · +'+money(list[o.t][4]),fittingEffect(o.t),button('fitremove:'+i,tr('Снять','Зняти'),'warn',busy)):'').join(''):'')+
 (busy?note(tr('Оснащение можно менять только в свободном номере.','Оснащення можна змінювати лише у вільному номері.')):'<div class="cards">'+list.map((a,i)=>button('fit:'+i,'<canvas data-fitcard="'+i+'"></canvas>'+L(a)+'<small>+'+money(a[4])+'/'+tr('визит','візит')+'</small><small>'+fittingEffect(i)+'</small><strong>'+money(a[2])+'</strong>','',!!slots[a[3]])).join('')+'</div>')+'</section>'
}
const cleanLabel=r=>L(({waiting:['Ждёт горничную','Чекає покоївку'],travel:['Горничная идёт','Покоївка йде'],linen:['Смена белья','Заміна білизни'],floor:['Уборка пола','Прибирання підлоги'],inspect:['Проверка номера','Перевірка номера'],ready:['Готов','Готовий']})[E.cleanPhase(r)])
function housekeepingPanel(){const q=b.rooms.filter(r=>r?.dirty).length,k=E.housekeepingStats(b);return '<section class="feature"><b>'+tr('Уборка номеров','Прибирання номерів')+'</b>'+row(tr('В очереди','У черзі'),tr('Завершено','Завершено')+' '+k.completed,String(q))+row(tr('Срочных уборок','Термінових прибирань'),tr('Среднее ожидание','Середнє очікування')+' '+(k.completed?Math.round(k.queueSeconds/k.completed):0)+' с',String(k.express))+row(tr('Средняя работа горничной','Середня робота покоївки'),tr('От прибытия до проверки','Від прибуття до перевірки'),(k.completed?(k.workSeconds/k.completed).toFixed(1):'—')+' с')+note(tr('Сначала обслуживание гостей, которые долго ждут, но старые грязные номера получают приоритет.','Спочатку обслуговування гостей, які довго чекають, але старі неприбрані номери отримують пріоритет.'))+'</section>'}
const timeLabel=n=>n>=60?Math.round(n/60)+' '+tr('мин','хв'):Math.round(n)+' с'
function objectStatsPanel(r){
 const f=objectPerformance(r),sample=f.observed>0||f.paid>0;
 return '<section class="feature object-performance"><b>'+tr('Работа этого объекта','Робота цього об’єкта')+'</b>'+
 (sample?row(tr('Занятость','Зайнятість'),timeLabel(f.observed)+' '+tr('учёта','обліку'),'<strong>'+f.occupancy+'%</strong>')+
 '<progress max="100" value="'+f.occupancy+'"></progress>'+
 row(tr('Оплачено визитов','Оплачено візитів'),tr('Гостей','Гостей')+' '+f.people+' · '+tr('средний счёт','середній рахунок')+' '+(f.averageBill==null?'—':money(f.averageBill)),String(f.paid))+
 row(tr('Выручка объекта','Виторг об’єкта'),tr('Чаевые','Чайові')+' '+money(f.tips),'<strong>'+money(f.gross)+'</strong>')+
 row(tr('Средняя длительность','Середня тривалість'),tr('От занятия до оплаты','Від зайняття до оплати'),f.averageTime==null?'—':timeLabel(f.averageTime))+
 (f.reserved||f.unavailable?row(tr('Бронь / обслуживание','Бронювання / обслуговування'),tr('Время недоступности','Час недоступності'),timeLabel(f.reserved)+' / '+timeLabel(f.unavailable)):'')+
 (f.grossPerHour==null?'':row(tr('Темп выручки','Темп виторгу'),tr('По времени наблюдения','За часом спостереження'),money(f.grossPerHour)+tr('/ч','/год'))):note(tr('Данные появятся во время работы зала. Старые визиты не пересчитываются.','Дані з’являться під час роботи залу. Старі візити не перераховуються.')))+
 note(tr('Выручка по фактическим счетам, без вычета затрат. Пассивная аренда и бонусы контрактов не включены.','Виторг за фактичними рахунками, без вирахування витрат. Пасивна оренда та бонуси контрактів не включені.'))+'</section>'
}
function compareObjects(){
 const list=b.rooms.map((r,i)=>r?{i,r,f:objectPerformance(r)}:null).filter(Boolean);
 if(!list.length)return '';
 return '<section class="feature"><b>'+tr('Показатели объектов','Показники об’єктів')+'</b>'+list.map(({i,r,f})=>row(L(E.items[id][r.t])+' №'+(i+1),tr('Загрузка','Завантаження')+' '+f.occupancy+'% · '+tr('Оплат','Оплат')+' '+f.paid,money(f.gross))).join('')+note(tr('Нажми на объект в зале для подробностей.','Натисни на об’єкт у залі для подробиць.'))+'</section>'
}
function slot(){
 let r=b.rooms[detail]
 if(!r)return shop()
 let g=b.guests.find(g=>g.id===r.busy),busy=E.blocked(b,detail)
 return row(L(E.items[id][r.t])+' №'+(detail+1),r.renovation?tr('Ремонт','Ремонт'):(r.reservation||r.cafeReserved)?tr('Забронировано','Заброньовано'):r.dirty?cleanLabel(r)+(r.clean>0?' · '+Math.ceil(r.clean)+' с':''):g?tr('Занято','Зайнято'):tr('Свободно','Вільно'))+
 objectStatsPanel(r)+
 (h?'<section class="feature"><b>'+tr('Уровень отделки','Рівень оздоблення')+' '+(E.roomUpgradeLevel(r)+1)+'/3</b>'+
 row(tr('Тариф номера','Тариф номера'),tr('Цена с учётом отделки и оснащения','Ціна з урахуванням оздоблення та оснащення'),'<strong>'+money(E.roomRate(b,r))+'</strong>')+
 (r.t>=1?row(tr('Два гостя','Двоє гостей'),tr('Один номер · общий счёт','Один номер · спільний рахунок'),'<strong>'+money(Math.round(E.roomRate(b,r)*1.18))+'</strong>'):'')+
 (r.renovation?note((r.renovation.phase==='arrive'?tr('Мастер идёт к номеру','Майстер іде до номера'):r.renovation.phase==='leave'?tr('Мастер покидает номер','Майстер залишає номер'):tr('Продолжается ремонт','Триває ремонт')+' · '+Math.ceil(r.renovation.remaining)+' с')):E.roomUpgradeLevel(r)<2?row(tr('Улучшить отделку','Покращити оздоблення'),tr('+10% тариф и +3 настроения гостя','+10% тариф та +3 настрою гостя'),button('renovate:'+detail,money(E.renovationCost(r)),'gold',busy||b.rooms.some(o=>o?.renovation))):note(tr('Максимальный уровень отделки','Максимальний рівень оздоблення')))+
 note(tr('Во время ремонта номер закрыт для заселения и брони.','Під час ремонту номер закритий для заселення та бронювання.'))+'</section>'+roomFittingPanel(r,busy):'')+
 (g?guest(g):'')+(r.dirty&&!r.express?row(tr('Срочная уборка','Термінове прибирання'),tr('2 с после прибытия горничной','2 с після прибуття покоївки'),button('express:'+detail,money(E.expressCost),'gold')):'')+tools(button('move',tr('Переставить','Переставити'),'',busy),button('sale',tr('Продать','Продати')+' · '+money(r.paid*.55),'warn',busy||b.rooms.filter(Boolean).length<2))+
 note(tr('Продажа возвращает 55% затрат. Стартовая мебель бесплатна. Для перестановки нужно пустое место.','Продаж повертає 55% витрат. Початкові меблі безкоштовні. Для переміщення потрібне вільне місце.'))
}
function cafeStatsPanel(){
 const d=E.cafeMenuStats(b),total=d.items.reduce((acc,v)=>acc+v.quantity,0)
 return '<section class="feature"><b>'+tr('Деловые встречи','Ділові зустрічі')+'</b>'+row(tr('Обслужено','Обслуговано'),tr('Не дождались','Не дочекалися')+' '+(b.cafeEventsMissed||0),String(b.cafeEventsServed||0))+'</section><section class="feature"><b>'+tr('Продажи по меню','Продажі за меню')+' · '+total+'</b>'+note(tr('С обновления. Выручка без чаевых; вклад в маржу по стандартной стоимости ингредиентов, до зарплат и оптовых скидок.','З оновлення. Виторг без чайових; внесок у маржу за стандартною вартістю інгредієнтів, до зарплат і гуртових знижок.'))+E.products.map((p,i)=>{const a=d.items[i];return row(L(p)+' · '+a.quantity,tr('Выручка','Виторг')+' '+money(a.revenue),'<strong>'+tr('Маржа','Маржа')+' '+money(a.revenue-a.ingredients)+'</strong>')}).join('')+'</section><section class="feature"><b>'+tr('Кто приходит','Хто приходить')+'</b>'+E.cafeProfiles.map((p,i)=>row(L(p),tr('Оплатили','Оплатили')+' '+d.profiles[i].served+' · '+tr('Ушли','Пішли')+' '+d.profiles[i].lost,tr('Ожидание','Очікування')+' '+p[2]+' с')).join('')+'</section>'
}
function profileStats(){
 const d=E.hotelDemand(b)
 return '<section class="feature"><b>'+tr('Завтрак в номер','Сніданок у номер')+'</b>'+row(tr('Доставлено','Доставлено'),tr('Не выполнено','Не виконано')+' '+(b.breakfastMissed||0),String(b.breakfastServed||0))+'</section><section class="feature"><b>'+tr('Группы гостей','Групи гостей')+'</b>'+row(tr('Размещение вдвоём','Розміщення вдвох'),tr('Комфорт и люкс · тариф +18%','Комфорт і люкс · тариф +18%'),b.pairStays||0)+note(tr('Два гостя занимают один номер и оплачивают один общий счёт.','Двоє гостей займають один номер і сплачують один спільний рахунок.'))+'</section><section class="feature"><b>'+tr('Спрос по категориям гостей','Попит за категоріями гостей')+'</b>'+note(tr('Гости предпочитают конкретный класс, но принимают альтернативу. При высокой репутации чаще приезжают ценители комфорта. Статистика с обновления, без бронирований.','Гості надають перевагу конкретному класу, але приймають альтернативу. За високої репутації частіше приїжджають поціновувачі комфорту. Статистика з оновлення, без бронювань.'))+E.hotelProfiles.map((p,i)=>row(L(p)+' · '+L(E.items.hotel[p[2]]),tr('Заселено','Заселено')+' '+d.visits[i]+' · '+tr('Ушло','Пішло')+' '+d.missed[i],d.visits[i]?Math.round(100*d.matched[i]/d.visits[i])+'% '+tr('в нужном классе','у бажаному класі'):'—')).join('')+'</section>'
}
function contractPanel(){
 const c=contractView(b),a=c.active,format=t=>Math.ceil(t/60)+' '+tr('мин','хв')
 let out='<section class="feature contracts"><b>'+tr('Контракты обслуживания','Контракти обслуговування')+'</b>'+note(tr('Дополнительная выплата только за реально выполненные заказы. Время идёт внутри зала.','Додаткова виплата лише за реально виконані замовлення. Час іде в залі.'))
 if(a){
  out+=row(L(a.type.label),a.status==='ready'?tr('Готов к получению','Готовий до отримання'):tr('Осталось','Залишилося')+' '+format(a.remaining),'<strong>'+money(a.type.reward)+'</strong>')
  for(const g of a.goals){out+='<div class="mastery-goal '+(g.value>=g.target?'done':'')+'"><span>'+L(g.label)+'</span><strong>'+Math.min(g.value,g.target)+'/'+g.target+'</strong></div><progress max="'+g.target+'" value="'+Math.min(g.value,g.target)+'"></progress>'}
  out+=a.status==='ready'?button('contractclaim',tr('Забрать','Отримати')+' '+money(a.type.reward),'gold'):button('contractcancel',tr('Отказаться','Відмовитися'),'warn')
 }else{
  for(const [i,t] of c.options.entries()){
   out+=row(L(t.label),tr('Уровень','Рівень')+' '+t.level+' · '+format(t.seconds),button('contracttake:'+i,t.wait?tr('Через','Через')+' '+format(t.wait):t.allowed?tr('Принять','Прийняти')+' +'+money(t.reward):'+'+money(t.reward),t.allowed?'gold':'',!t.allowed))
   out+=note(t.goals.map(g=>L(g[2])+': '+g[1]).join(' · '))
  }
 }
 if(c.last){const state={paid:tr('Оплачен','Сплачено'),expired:tr('Срок истёк','Строк минув'),cancelled:tr('Отменён','Скасовано')}[c.last.status];out+=note(tr('Последний контракт','Останній контракт')+': '+state)}
 return out+row(tr('Выполнено','Виконано')+' '+c.completed,tr('Получено дополнительно','Отримано додатково'),money(c.bonuses))+'</section>'
}
function stats(){
 let p=b.rev-b.expenses,c=(h?900000:250000)+b.costs
 return contractPanel()+goals()+diagnosticsPanel()+row(tr('Прибыль заведения за всё время','Прибуток закладу за весь час'),tr('Выручка за вычетом закупок и смен','Виторг за вирахуванням закупівель і змін'),'<strong>'+money(p)+'</strong>')+
 row(tr('Выручка','Виторг'),tr('Чаевые','Чайові')+' '+money(b.tips),money(b.rev))+row(tr('Расходы','Витрати'),tr('Вложения','Вкладення')+' '+money(c),money(b.expenses))+
 row(tr('Окупаемость','Окупність'),tr('При текущем темпе, часы игры','За поточного темпу, години гри'),p>0?(c*b.time/p/3600).toFixed(1):'—')+
 row(tr('Оплат','Оплат')+' '+b.served,tr('Гостей обслужено','Гостей обслуговано')+' '+(b.peopleServed??b.served)+' · '+tr('Ушли без оплаты','Пішли без оплати')+' '+b.lost,Math.floor(b.time/60)+' '+tr('мин','хв'))+
 compareObjects()+(h?lobbyStats()+housekeepingPanel()+profileStats():cafeStatsPanel())+b.log.map(g=>row('№'+g.id+' · '+(g.amount?L((h?E.items.hotel:E.products)[g.product]):tr('Ушёл','Пішов')),'★ '+g.m+(g.reason?' · '+reviewText(g.reason)+' · '+g.wait+' с':'')+(g.delaySeconds?' · '+tr('задержка','затримка')+' '+g.delaySeconds+' с':''),money(g.amount))).join('')
}
function portfolio(q=liveOffice()){
 if(embeddedAuthority){
  const details=q.breakdown;
  const detailRate=(label,n)=>Number.isFinite(n)?row(label,'','<strong>'+officeRateText({rate:n})+'</strong>'):'';
  const hallRate=(label,hall)=>{
   if(!hall||hall.owned===false)return '';
   const subtitle=hall.ready?tr('Средний чистый доход за ','Середній чистий дохід за ')+Math.round(hall.observed||0)+' '+tr('с','с'):tr('Собирается статистика','Збирається статистика');
   return row(label,subtitle,'<strong>'+(hall.ready?officeRateText({rate:hall.rate,estimated:true}):'—')+'</strong>');
  };
  const separate=details?.cafe&&details?.hotel&&Number.isFinite(details.cafe.rate)&&Number.isFinite(details.hotel.rate)&&(!Number.isFinite(details.serviceTotal)||Math.abs(details.serviceTotal-details.cafe.rate-details.hotel.rate)<.00001);
  const serviceDetails=separate?hallRate(L(names.cafe),details.cafe)+hallRate(L(names.hotel),details.hotel):Number.isFinite(details?.serviceTotal)?row(tr('Кафе и отель · вместе','Кафе й готель · разом'),tr('Средний чистый доход','Середній чистий дохід'),'<strong>'+officeRateText({rate:details.serviceTotal,estimated:!!details.estimated})+'</strong>'):'';
  return '<section class="feature owner-wallet-details"><b>'+tr('Единый виртуальный кошелёк','Єдиний віртуальний гаманець')+'</b>'+
   row(tr('Общий баланс','Спільний баланс'),tr('Все недвижимости и офис','Усі об’єкти нерухомості й офіс'),'<strong>'+money(q.balance)+'</strong>')+
   row(tr('Общий доход в секунду','Спільний дохід за секунду'),tr('Оценка на текущий момент','Оцінка на поточний момент'),'<strong>'+officeRateText(q)+'</strong>')+
   (details?detailRate(tr('Небоскрёб + аренда','Хмарочос + оренда'),details.office)+detailRate(tr('Казино · аппараты','Казино · автомати'),details.casino)+serviceDetails:'')+
   (b?row(tr('Прибыль этого заведения за всё время','Прибуток цього закладу за весь час'),tr('Накопленная статистика, не отдельный кошелёк','Накопичена статистика, не окремий гаманець'),'<strong>'+money(b.rev-b.expenses)+'</strong>'):'')+
   note(tr('Кафе и отель приносят деньги после оплаты гостями. Общий баланс учитывает все подтверждённые операции.','Кафе й готель приносять гроші після оплати гостями. Спільний баланс враховує всі підтверджені операції.'))+'</section>';
 }
 const f=sharedFinance(s),l=f.ledger,rate=s.atlas?stationIncome(s.atlas).rate:0
 return '<section class="feature"><b>'+tr('Единый виртуальный кошелёк','Єдиний віртуальний гаманець')+'</b>'+row(tr('Баланс','Баланс'),tr('Начальный тестовый бюджет $12 млн','Початковий тестовий бюджет $12 млн'),'<strong>'+money(s.wallet)+'</strong>')+row(tr('Приобретённые здания','Придбані будівлі'),s.owned.length+'/3','−'+money(f.propertyCost))+'</section>'+
 [['cafe',f.cafe],['hotel',f.hotel]].map(([key,v])=>'<section class="feature"><b>'+L(names[key])+'</b>'+row(tr('Выручка','Виторг'),tr('Расходы','Витрати')+' '+money(v.expenses),'<strong>'+money(v.revenue)+'</strong>')+row(tr('Операционная прибыль','Операційний прибуток'),tr('Вложения в мебель и команду','Вкладення в меблі й команду')+' '+money(v.capital),money(v.net))+'</section>').join('')+
 '<section class="feature"><b>'+tr('Казино · Атлас','Казино · Атлас')+'</b>'+row(tr('Пассивный доход аппаратов','Пасивний дохід автоматів'),tr('Работает во всём тестовом городе','Працює в усьому тестовому місті'),'<strong>+'+money(rate)+'/с</strong>')+
 row(tr('Доход аппаратов','Дохід автоматів'),tr('Поступило за смены','Надійшло за зміни')+' '+money(l.shift),money(l.passive))+row(tr('Покупки и персонал','Покупки та персонал'),tr('Ремонт','Ремонт')+' '+money(l.repairs),'−'+money(l.capital))+row(tr('Продано объектов','Продано об’єктів'),' ',money(l.sales))+
 (l.opening?row(tr('Ранее учтённое изменение бюджета','Раніше врахована зміна бюджету'),tr('До подробного отчёта казино','До докладного звіту казино'),money(l.opening)):'')+(l.other?row(tr('Другие операции','Інші операції'),' ',money(l.other)):'')+'</section>'+
 '<section class="feature"><b>'+tr('Сверка кошелька','Звірка гаманця')+'</b>'+row(tr('Ожидаемый баланс','Очікуваний баланс'),tr('Начальные деньги − здания − вложения + доходы','Початкові гроші − будівлі − вкладення + доходи'),money(f.expected))+note(Math.abs(f.discrepancy)<.01?'✓ '+tr('Баланс сходится.','Баланс збігається.'):tr('Расхождение','Розбіжність')+' '+money(f.discrepancy))+'</section>'
}
function staffPerformancePanel(){
 return '<section class="feature staff-panel"><b>'+tr('Загрузка команды','Завантаженість команди')+'</b>'+
 note(tr('Фактическое время в открытом зале: работа, перемещение и свободное время. Отсчёт с обновления.','Фактичний час у відкритій залі: робота, переміщення та вільний час. Відлік з оновлення.'))+
 E.jobs[id].map((job,j)=>{const a=staffPerformance(b,j),ready=a.observed>=60,role=L(job),workers=b.crew.filter(w=>w.j===j),n=workers.length;
  const title=!a.count?tr('Нет сотрудников','Немає працівників'):tr('Заняты сейчас','Зайняті зараз')+' '+a.engaged+'/'+a.count;
  const summary=ready?'<strong>'+a.utilization+'%</strong>':a.count?tr('Сбор данных','Збір даних'):'—';
  const workerText=workers.map(w=>w.id<0?(h?cleanLabel(b.rooms[-1-w.id]):tr('Уборка','Прибирання')):w.id?'№'+w.id+(!h&&w.j===2&&b.guests.some(g=>g.id===w.id&&g.k==='pickup')?' · '+tr('Забирает заказ','Забирає замовлення'):'')+(!h&&w.j<2&&b.guests.some(g=>g.id===w.id&&g.k==='cook')?' · '+(w.j===0?tr('Кофе','Кава'):tr('Готовит блюдо','Готує страву')):''):w.path?.length?tr('В пути','У дорозі'):tr('Свободен','Вільний')).join(' · ');
  const hire=n<2?button('hire:'+j,tr('Нанять','Найняти')+' '+money(job[2]*(1+n)),'gold'):'✓';
  const meter=ready?'<div class="staff-meter" role="img" aria-label="'+tr('Работа','Робота')+' '+a.serviceShare+'%, '+tr('Перемещение','Переміщення')+' '+a.walkShare+'%"><i style="width:'+a.serviceShare+'%"></i><i style="width:'+a.walkShare+'%"></i></div><div class="staff-legend"><span>● '+tr('Работа','Робота')+' '+a.serviceShare+'%</span><span>● '+tr('Путь','Шлях')+' '+a.walkShare+'%</span><span>● '+tr('Свободны','Вільні')+' '+(100-a.utilization)+'%</span></div>':'';
  return '<div class="staff-role" data-role="'+j+'">'+row(role+' · '+n+'/2',workerText||title,hire)+(n?'<div class="staff-live"><span>'+title+'</span><span>'+summary+'</span></div>':'')+meter+'</div>';
 }).join('')+'</section>'
}
function trainingPanel(){
 return '<section class="feature training-panel"><b>'+tr('Подготовка персонала','Підготовка персоналу')+'</b>'+note(tr('Три уровня: +35%, +50%, +65% к скорости работы всей профессии.','Три рівні: +35%, +50%, +65% до швидкості роботи всієї професії.'))+
 E.jobs[id].map((job,j)=>{const a=E.trainingStatus(b,j,mode),sub=a.level?tr('Скорость','Швидкість')+' +'+Math.round((a.speed-1)*100)+'%':tr('Базовый уровень','Базовий рівень');
  const next=a.next,reason=!a.staff?tr('Сначала найми сотрудника','Спочатку найми працівника'):!next?tr('Максимальный уровень','Максимальний рівень'):a.allowed?tr('Следующий уровень','Наступний рівень')+' +'+Math.round((next.speed-1)*100)+'%':tr('Нужен уровень','Потрібен рівень')+' '+next.level+' · '+tr('оплат','оплат')+' '+Math.min(b.served,next.visits)+'/'+next.visits;
  return row(L(job)+' · '+a.level+'/3',sub+' · '+reason,next?button('train:'+j,money(a.price),a.allowed?'gold':'',!a.allowed):'<strong>✓</strong>')
 }).join('')+'</section>'
}
function body(){
 switch(tab){
  case 'guide':return guideMarkup(b,!!lang,money,locale()==="en"?window.OfficeI18n.text:undefined)
  case 'portfolio':return portfolio()
  case 'test':return (shared?note(tr('Три бизнеса используют один виртуальный бюджет. Доход аппаратов начисляется и в других объектах, пока открыт тестовый город. Основная игра не затрагивается.','Три бізнеси використовують один віртуальний бюджет. Дохід автоматів нараховується й в інших об’єктах, поки відкрито тестове місто. Основна гра не змінюється.')):'')+(mode&&b?tools(button('swap',s.backups?.[id]?tr('Вернуть другой зал','Повернути іншу залу'):tr('Новый зал','Нова зала'),'gold'))+note(tr('Два зала можно менять местами. Покупки, гости и обстановка каждого сохраняются отдельно.','Можна перемикатися між двома залами. Покупки, гості та облаштування кожної зберігаються окремо.')):'')+note((shared?tr('Отдельное локальное сохранение; ускорение доступно здесь для проверки. ','Окреме локальне збереження; прискорення доступне тут для перевірки. '):tr('Два отдельных сохранения на устройстве. Безлимит и ускорение действуют только в тесте. ','Два окремі збереження на пристрої. Безліміт і прискорення діють лише в тесті. '))+(v.software?'CPU':'WebGL')+(b?' · '+v.fps()+' FPS':''))+
  tools(shared?'':button('mode',mode?tr('Вернуться к балансу','Повернутися до балансу'):tr('Включить безлимит','Увімкнути безліміт'),'gold'),button('lang',({ru:'UA',uk:'EN',en:'RU'})[locale()]||'UA'))+
  ((mode||shared)&&b?tools(...[1,5,20].map(n=>button('speed:'+n,'×'+n,speed===n?'gold':'')),button('rush',tr('Наплыв гостей','Наплив гостей')),button('skip',tr('+5 минут','+5 хвилин'))):'')+
  note(tr('Время идёт, пока открыт интерьер. Ведите одним пальцем в любую сторону, двумя меняйте масштаб. Пауза позволяет обставить зал.','Час іде, поки відкритий інтер’єр. Пересувайте залу одним пальцем, двома змінюйте масштаб. Пауза дозволяє облаштувати зал.'))+button('reset',tr('Сбросить этот режим','Скинути цей режим'),'warn')
  case 'reset':return note(shared?tr('Сбросить три тестовых бизнеса и общий бюджет? Другие сохранения не затрагиваются.','Скинути три тестові бізнеси та спільний бюджет? Інші збереження не змінюються.'):tr('Сбросить оба объекта только в текущем режиме?','Скинути обидва об’єкти лише в поточному режимі?'))+button('confirmreset',tr('Сбросить','Скинути'),'warn')
  case 'guests':return goals()+tools(button('open',b.open?tr('Закрыть вход','Закрити вхід'):tr('Открыть вход','Відкрити вхід'),b.open?'':'gold'))+note(tr('Помощь улучшает настроение и вдвое сокращает текущий таймер. Один раз за визит.','Допомога покращує настрій та вдвічі скорочує поточний таймер. Один раз за візит.'))+(b.guests.length?[...b.guests].sort((a,c)=>(c.id===detail)-(a.id===detail)).map(guest).join(''):tr('В зале пока пусто','У залі поки порожньо'))
  case 'crew':return staffPerformancePanel()+trainingPanel()+note(h?tr('Администратор оформляет заезд и выезд. Портье доставляет багаж. Горничная выполняет просьбы и готовит номер.','Адміністратор оформлює заїзд та виїзд. Портьє доставляє багаж. Покоївка виконує прохання й готує номер.'):tr('Бариста отвечает за кофе. Повар открывает горячие блюда. Официанты берут заказы и подают еду.','Бариста відповідає за каву. Кухар відкриває гарячі страви. Офіціанти приймають замовлення та подають їжу.'))+note(tr('Оплата команды списывается с каждого чека.','Оплата команди списується з кожного чека.'))
  case 'prices':return prices()
  case 'shop':return shop()
  case 'equipselect':return row(L(E.equipment[detail]),equipmentEffect(detail),money(E.equipment[detail][2]))+note(tr('Выберите свободное место для установки.','Оберіть вільне місце для встановлення.'))+tools(...E.cafeEquipment(b).map((o,i)=>button('eqplace:'+i,equipSpotName(i),'gold',!!o)))
  case 'equipment':return equipmentManage()
  case 'decorselect':return row(L(E.decorCatalog[detail]),decorEffect(detail),money(E.decorPrice(b,detail)))+note(tr('Выберите свободное место на задней стене.','Оберіть вільне місце на задній стіні.'))+tools(...E.decor(b).map((o,i)=>button('decorplace:'+i,decorPlace(i),'gold',!!o)))
  case 'decor':return decorManage()
  case 'decorsale':return note(tr('Продать декор?','Продати декор?')+' '+money((E.decor(b)[detail]?.paid||0)*.55))+button('decorsell',tr('Подтвердить','Підтвердити'),'warn')
  case 'lobbyselect':return row(L(E.hotelLobbyCatalog[detail]),lobbyEffect(detail),money(E.hotelLobbyCatalog[detail][2]))+note(tr('Выберите свободное место в холле.','Оберіть вільне місце в холі.'))+tools(...E.hotelLobby(b).map((o,i)=>button('lobbyplace:'+i,equipSpotName(i),'gold',!!o)))
  case 'lobby':return lobbyManage()
  case 'lobbysale':return note(tr('Продать мебель ожидания?','Продати меблі очікування?')+' '+money((E.hotelLobby(b)[detail]?.paid||0)*.55))+button('lobbysell',tr('Подтвердить','Підтвердити'),'warn')
  case 'equipsale':return note(tr('Продать оборудование?','Продати обладнання?')+' '+money((E.cafeEquipment(b)[detail]?.paid||0)*.55))+button('eqsell',tr('Подтвердить','Підтвердити'),'warn')
  case 'slot':return slot()
  case 'fitSale':{const fit=E.roomFittings(b.rooms[detail])[fitSelected];return fit?note(tr('Снять оснащение?','Зняти оснащення?')+' '+L(E.roomFittingsCatalog[fit.t])+' · +'+money((fit.paid||0)*.55))+button('fitconfirm',tr('Подтвердить','Підтвердити'),'warn'):slot()}
  case 'sale':return note(tr('Продать объект','Продати об’єкт')+' №'+(detail+1)+'?')+button('sell',tr('Подтвердить','Підтвердити'),'warn')
  case 'stats':return stats()
 }
}
let cardPaintFrame=0,cardPaintVersion=0;
function cancelCardPaint(){cardPaintVersion++;if(cardPaintFrame)cancelAnimationFrame(cardPaintFrame);cardPaintFrame=0;}
function paintCards(){
 cancelCardPaint();const version=cardPaintVersion,jobs=[];
 for(const [selector,hotel,kind] of [['data-card',h,false],['data-equipcard',false,true],['data-fitcard',true,'hotel'],['data-lobbycard',true,'lobby'],['data-decorcard',h,'decor']]){
  for(const element of sheet.querySelectorAll('['+selector+']'))jobs.push([element,hotel,Number(element.getAttribute(selector)),kind]);
 }
 const next=()=>{cardPaintFrame=0;if(version!==cardPaintVersion||sheet.hidden||terminated)return;const job=jobs.shift();if(job?.[0].isConnected)card(...job);if(jobs.length)cardPaintFrame=requestAnimationFrame(next);};
 // Text, purchase controls and panel appear before expensive first-use GPU cards.
 if(jobs.length)cardPaintFrame=requestAnimationFrame(()=>{if(version===cardPaintVersion)cardPaintFrame=requestAnimationFrame(next);});
}
function show(t,i=-1){
 let old=tab===t?sheet.scrollTop:0
 tab=t;detail=i;placing=null;v.plan(null);sheet.hidden=false
 bodyMarkup=body();sheet.innerHTML='<h2>'+(t==='guide'?tr('Путь от А до Я','Шлях від А до Я'):(labels()[t]||labels().test))+button('close','×')+'</h2><div id="content">'+bodyMarkup+'</div>'
 paintCards()
 sheet.scrollTop=old;nav();refresh()
}
function begin(t,from=-1){
 const full=b.rooms.filter(Boolean).length>=(from>=0?6:E.capacity(b))
 if(full){notify(tr('Нет места. Расширьте зал или продайте предмет.','Немає місця. Розширте зал або продайте предмет.'));return}
 if(from<0&&!mode&&liveOffice().balance<E.price(b,t)){notify(tr('Недостаточно средств','Недостатньо коштів'));return}
 closeSheet();placing={t,from,i:null};refresh()
}
function pick(action,i){
 if(action==='city'){if(panel.isOpen()&&i===id&&own(i))enter(i);else panel.open(i);return}
 if(!b)return
 if(action==='pin'){apply('pin',i);return true}
 if(action==='floor'){
  if(!placing)return false
  if(pendingActions.blocked(['room:'+i]))return true;
  if(!b.rooms[i])apply('pin',i)
  else notify(tr('Это место занято','Це місце зайняте'))
  return true
 }
 if(!placing)show(action==='guest'?'guests':action,i)
}
const statusMarkupCache=new WeakMap();
function refresh(){
 if(!b)return
 let queue=b.guests.filter(g=>g.k==='line').reduce((n,g)=>n+(g.partner?2:1),0),used=b.rooms.filter(r=>r?.busy).length,total=b.rooms.filter(Boolean).length
 updateOwnerWallet()
 const summaryMarkup='<b>★ '+Math.floor(b.rep)+'</b><span>'+tr('Очередь','Черга')+' '+queue+'</span><span>'+(h?tr('Загрузка','Зайнято'):tr('Столы','Столи'))+' '+(h?Math.round(used/(total||1)*100)+'%':total+'/'+E.capacity(b))+'</span><span class="hall-profit"><small>'+tr('Прибыль зала','Прибуток зали')+'</small><strong>'+money(b.rev-b.expenses)+'</strong></span>'
 if($('summary').innerHTML!==summaryMarkup)$('summary').innerHTML=summaryMarkup
 let g=b.guests.find(g=>g.k!=='exit'),blocked=!h&&!E.products.some((_,i)=>E.validDish(b,i))
 const status=$('status'),statusActive=status.matches(':active');let statusMarkup=null;
 if(placing){
  const markup='<span>'+(placing.i==null?tr('Коснитесь места','Торкніться місця'):'№'+(placing.i+1)+' · '+money(placing.from>=0?0:E.price(b,placing.t)))+'</span>'+
   (placing.i!=null?button('place',placing.from>=0?tr('Перенести','Перенести'):tr('Установить','Встановити'),'gold'):'')+button('cancel',tr('Отмена','Скасувати'))
  statusMarkup=markup
 }else if(!total){
  const markup='<span>'+tr('Зал пуст','Зала порожня')+'</span>'+button('shop',h?tr('Построить номер','Збудувати номер'):tr('Поставить столик','Поставити столик'),'gold')
  statusMarkup=markup
 }else if(!statusActive)statusMarkup='<b>'+(paused?tr('Пауза','Пауза'):blocked?tr('Проверьте кухню','Перевірте кухню'):!b.open?tr('Вход закрыт','Вхід закрито'):g?'№'+g.id+' · '+L(stages[g.k])+(g.t?' '+Math.ceil(g.t)+' с':''):tr('Ждём гостей','Чекаємо на гостей'))+'</b><strong>'+(b.log.length?(b.log[0].amount?'+'+money(b.log[0].amount):tr('Гость ушёл','Гість пішов')):tr('Оплат','Оплат')+' '+b.served)+'</strong>'
 let task=b.guests.find(x=>E.offer(b,x))
 if(!placing&&task&&!tab&&!statusActive){
  statusMarkup='<span>№'+task.id+' · '+offerName(task,E.offer(b,task))+'</span>'+button('slot:'+task.i,'+'+money(E.offer(b,task).amount),'gold')
 }
 let pins=$('pins')
 for(let i=0;i<6;i++){
  let r=b.rooms[i],g=b.guests.find(g=>g.id===r?.busy),p=$('pin'+i)
  const pending=pendingActions.entries().some(e=>!e.confirmed&&e.keys.includes('room:'+i));
  if(!pending&&(placing?!!r:!r)){p?.remove();continue}
  if(!p){p=document.createElement('button');p.id='pin'+i;p.dataset.act='pin:'+i;pins.append(p)}
  const cls=pending?'pending':g||r?.reservation||r?.cafeReserved||r?.dirty||r?.renovation?'busy':!r?(placing.i===i?'selected':'empty'):'';if(p.className!==cls)p.className=cls;p.disabled=pending;
  const label=pending?'↻ '+(i+1):!r?(placing.i===i?'✓ ':'')+(i+1):r.renovation?'⚒ '+(Math.ceil(r.renovation.remaining)||'…'):(r.reservation||r.cafeReserved)?'◷ '+(i+1):r.dirty?'✦ '+(Math.ceil(r.clean)||'…'):g?(host.clientWidth<580?String(i+1)+(h&&g.partner?' · 2👥':'')+' · '+(g.mood<45?'!':g.t?Math.ceil(g.t)+'с':'…'):'№'+(i+1)+(g.partner?' · 2👥':'')+' · '+L(stages[g.k])):(host.clientWidth<580?String(i+1):'№'+(i+1)+' ✓');if(p.textContent!==label)p.textContent=label;
 }
 if(!tab&&!placing&&total&&!task&&!statusActive&&!paused){
  let warning=!h&&b.stock.some((n,i)=>n<=3&&E.products.some((p,j)=>E.menuOK(b,j)&&E.recipe(j).includes(i)))
  if(warning||h&&b.rooms.some(r=>r?.reservation))statusMarkup='<span>'+ (h?tr('Ожидаем заезд','Очікуємо на заїзд'):tr('Мало ингредиентов','Мало інгредієнтів'))+'</span>'+button('prices',h?tr('Бронь','Бронь'):tr('Склад','Склад'),'gold')
 }
 if(statusMarkup!==null&&statusMarkupCache.get(status)!==statusMarkup){statusMarkupCache.set(status,statusMarkup);status.innerHTML=statusMarkup}
 for(const el of host.querySelectorAll('#sheet button[data-act],#status button[data-act]')){
  const [a,index]=el.dataset.act.split(':'),intent=intentFor(a,Number(index),{b,h,tab,detail,placing,fitSelected,bookingWindow,bookingParty,cafeEventPackage});
  const busy=intent&&pendingActions.blocked(hospitalityKeys(intent));
  if(busy&&!el.disabled){el.dataset.awaiting="1";el.disabled=true;el.setAttribute('aria-busy','true')}
  else if(!busy&&el.dataset.awaiting){delete el.dataset.awaiting;el.disabled=false;el.removeAttribute('aria-busy')}
 }
 position()
}
const reactionLabels={
 impatient:['◷','Долго','Довго','warn'],help:['♥','Спасибо','Дякую','good'],
 served:['✓','Подано','Подано','good'],amenity:['✓','Спасибо','Дякую','good'],
 missed:['!','Не дождался','Не дочекався','warn'],delighted:['★','Доволен','Задоволений','good'],
 paid:['✓','Оплачено','Сплачено','good'],lost:['!','Уходит','Іде','warn']
}
function reactionBadges(){
 const layer=$('moods')
 if(placing){if(layer.childElementCount)layer.replaceChildren();return}
 const visible=E.visibleReactions(b),ids=new Set(),boxes=[]
 if(!visible.length){if(layer.childElementCount)layer.replaceChildren();return}
 const layerWidth=layer.clientWidth,layerHeight=layer.clientHeight;
 // Reserve the existing tappable room labels; lift reactions just enough
 // to keep both pieces readable, even during hotel service at the bed.
 for(const pin of $('pins').children)boxes.push({x:pin.offsetLeft-pin.offsetWidth/2,y:pin.offsetTop-pin.offsetHeight/2,w:pin.offsetWidth,h:pin.offsetHeight})
 for(const g of visible){
  const pos=v.actorScreen(g);if(!pos)continue
  let [x,y]=pos;y-=8
  const [icon,ru,uk,tone]=reactionLabels[g.reaction.kind],txt=icon+' '+tr(ru,uk),w=16+txt.length*6
  if(x<w/2||y<28||x>layerWidth-w/2||y>layerHeight-12)continue
  const overlaps=box=>x+w/2>box.x-3&&x-w/2<box.x+box.w+3&&y>box.y-3&&y-24<box.y+box.h+3
  for(let i=0;i<5;i++){const blocked=boxes.filter(overlaps);if(!blocked.length)break;y=Math.min(...blocked.map(t=>t.y-5))}
  if(y<28||boxes.some(overlaps))continue
  boxes.push({x:x-w/2,y:y-24,w,h:24})
  const id='mood'+g.id;ids.add(id);let el=$(id)
  if(!el){el=document.createElement('span');el.id=id;layer.append(el)}
  if(el.dataset.kind!==g.reaction.kind)el.dataset.kind=g.reaction.kind;const cls='reaction '+tone;if(el.className!==cls)el.className=cls;if(el.textContent!==txt)el.textContent=txt
  const xpx=Math.round(x)+'px',ypx=Math.round(y)+'px'
  if(el.style.left!==xpx)el.style.left=xpx;if(el.style.top!==ypx)el.style.top=ypx
 }
 for(const el of [...layer.children])if(!ids.has(el.id))el.remove()
}
function position(){
 for(let el of $('pins').children){
  let i=+el.id.slice(3),[x,z]=E.spot(i),[left,top]=v.screen(x,placing?.i===i?2.24:!b.rooms[i] ? .35 : h?1.8:1.65,z-(placing?.i===i?1.05:.48))
  const l=left+'px',t=top+'px'
  if(el.dataset.pinLeft!==l){el.dataset.pinLeft=l;el.style.left=l}
  if(el.dataset.pinTop!==t){el.dataset.pinTop=t;el.style.top=t}
 }
 reactionBadges()
}
function resetScene(){
 if(b)leave()
 closeSheet();history.replaceState(null,'',url());launch()
}
async function apply(a,i){
 if(a==='authorityrecover'){await recoverAuthority();return}
 if(a==='authoritytick'){await syncAuthority();return}
 if(['test','mode','confirmreset','reset','swap','speed','rush','skip','pause'].includes(a))return;
 if(conflict){location.reload();return}
 if(['guests','crew','shop','stats','test','prices','portfolio','guide'].includes(a)){if(a===tab)closeSheet();else{if(a==='portfolio'&&!b)panel.close();show(a)}return}
 if(a==='exit'){await authorityLeave();return}
 if(['cafe','hotel','casino','city'].includes(a)){closeSheet();a==='city'?overview():panel.open(a);return}
 if(a==='close'){closeSheet();refresh();return}
 if(a==='lang'){
  const next=({ru:'uk',uk:'en',en:'ru'})[locale()]||'ru';
  try{if(window.parent!==window&&window.parent.OfficeI18n)window.parent.OfficeI18n.setLanguage(next);else window.OfficeI18n?.setLanguage(next);}catch{window.OfficeI18n?.setLanguage(next);}
  lang=Number(next==='uk');save();document.documentElement.lang=locale();document.title=shared?tr('Office · Три недвижимости','Office · Три об’єкти нерухомості'):translate('Office · Кафе и отель')
  if(b){v.open(b,h?tr('О Т Е Л Ь','Г О Т Е Л Ь'):'К А Ф Е');header();show('test')}else{closeSheet();launch()}
  return
 }
 if(a==='mode'||a==='confirmreset'){
  if(b)leave()
  if(a==='mode'){if(shared)return;save();mode=!mode;s=load()}else{badSave=false;s=initialState();save()}
  resetScene();return
 }
 if(a==='reset'){show('reset');return}
 if(!b)return
 const intent=intentFor(a,i,{b,h,tab,detail,placing,fitSelected,bookingWindow,bookingParty,cafeEventPackage});
 if(intent){await sendIntent(a,i,intent);return}
 if(!viewActions.has(a))return;
 let ok=true
 switch(a){
  case 'swap':
   if(mode&&E.swapTestHall(s,id)){
    b=s[id];paused=false;speed=1;dt=0
    v.open(b,h?tr('О Т Е Л Ь','Г О Т Е Л Ь'):'К А Ф Е');v.pause(false);closeSheet()
   }
   break
  case 'center':v.reset();break
  case 'pause':paused=!paused;v.pause(paused);break
  case 'open':b.open=!b.open;break
  case 'contracttake':ok=takeContract(b,contractCatalog(b)[i]?.id);break
  case 'contractcancel':ok=cancelContract(b);break
  case 'contractclaim':ok=claimContract(s,b);if(ok)notify(tr('Контракт оплачен','Контракт сплачено'));break
  case 'bookingparty':if(h&&[1,2].includes(i)&&(i===1||b.level>=2&&b.rooms.some(r=>r?.t>=1))){bookingParty=i;show('prices')}return
  case 'bookwindow':if(h&&E.bookingWindows.some(w=>w.seconds===i&&b.level>=w.level)){bookingWindow=i;show('prices')}return
  case 'eventpackage':if(!h&&E.eventPackages[i]&&b.level>=E.eventPackages[i].level){cafeEventPackage=i;show('prices')}return
  case 'eventbook':ok=E.scheduleCafeEvent(b,i,cafeEventPackage);break
  case 'eventcancel':ok=E.cancelCafeEvent(b);break
  case 'reserve':ok=E.reserve(b,i,bookingWindow,bookingParty);break
  case 'renovate':ok=E.startRenovation(s,b,i);break
  case 'fit':ok=tab==='slot'&&E.installRoomFitting(s,b,detail,i);break
  case 'fitremove':if(tab==='slot'){fitSelected=i;show('fitSale',detail)}return
  case 'fitconfirm':ok=tab==='fitSale'&&E.removeRoomFitting(s,b,detail,fitSelected);if(ok)show('slot',detail);break
  case 'cancelbook':ok=E.cancel(b,i);break
  case 'special':b.special=b.special===i?null:i;break
  case 'wholesale':ok=E.order(s,b);break
  case 'train':ok=E.train(s,b,i);break
  case 'halltheme':ok=changeHallTheme(b,i);break
  case 'express':ok=E.express(s,b,i);break
  case 'extra':ok=E.extra(s,b,i);if(ok)notify(b.guests.find(g=>g.id===i)?.extra?.pending?tr('Заказ передан портье','Замовлення передано портьє'):tr('Добавлено в счёт','Додано до рахунку'));break
  case 'help':ok=E.boost(b,i);break
  case 'expand':ok=E.expand(s,b);break
  case 'hire':ok=E.hire(s,b,i);break
  case 'roomstock':ok=E.hotelRestock(s,b,i);break
  case 'roomauto':if(h)b.roomAuto=b.roomAuto===false;break
  case 'stock':ok=E.restock(s,b,i);break
  case 'auto':b.auto=!b.auto;break
  case 'more':case 'less':b.prices[i]=Math.max(.8,Math.min(1.5,Math.round((b.prices[i]+(a==='more'?.1:-.1))*10)/10));break
  case 'menu':b.enabled[i]=!b.enabled[i];if(!b.enabled[i]&&b.special===i)b.special=null;if(!E.products.some((_,j)=>E.menuOK(b,j))){b.enabled[i]=true;ok=false}break
  case 'decorselect':if(E.decorCatalog[i])show('decorselect',i);return
  case 'decorplace':if(tab==='decorselect')ok=E.buyDecor(s,b,detail,i);else return;if(ok)show('shop');break
  case 'decormanage':show('decor',i);return
  case 'decormove':if(tab==='decor')ok=E.moveDecor(b,detail,1-detail);else return;if(ok)show('decor',1-detail);break
  case 'decorsale':if(tab==='decor')show('decorsale',detail);return
  case 'decorsell':if(tab==='decorsale')ok=E.sellDecor(s,b,detail);else return;if(ok)show('shop');break
  case 'lobbyselect':if(h&&E.hotelLobbyCatalog[i])show('lobbyselect',i);return
  case 'lobbyplace':if(h&&tab==='lobbyselect')ok=E.buyLobby(s,b,detail,i);else return;if(ok)show('shop');break
  case 'lobbymanage':if(h)show('lobby',i);return
  case 'lobbymove':if(h)ok=E.moveLobby(b,detail,1-detail);else return;if(ok)show('lobby',1-detail);break
  case 'lobbysale':if(h)show('lobbysale',detail);return
  case 'lobbysell':if(h)ok=E.sellLobby(s,b,detail);else return;if(ok)show('shop');break
  case 'eqselect':if(!h&&E.equipment[i])show('equipselect',i);return
  case 'eqplace':if(!h&&tab==='equipselect')ok=E.buyEquipment(s,b,detail,i);else return;if(ok)show('shop');break
  case 'eqmanage':if(!h)show('equipment',i);return
  case 'eqmove':if(!h)ok=E.moveEquipment(b,detail,1-detail);else return;if(ok)show('equipment',1-detail);break
  case 'eqsale':if(!h)show('equipsale',detail);return
  case 'eqsell':if(!h)ok=E.sellEquipment(s,b,detail);else return;if(ok)show('shop');break
  case 'buy':begin(i);return
  case 'move':if(b.rooms[detail]&&!pendingActions.blocked(['room:'+detail]))begin(b.rooms[detail].t,detail);return
  case 'sale':show('sale',detail);return
  case 'sell':ok=E.sell(s,b,detail);closeSheet();break
  case 'cancel':placing=null;v.plan(null);break
  case 'place':
   if(!placing||placing.i==null)return
   ok=E.place(s,b,placing.i,placing.t,placing.from);v.plan(null);placing=null;break
  case 'pin':
   if(pendingActions.blocked(['room:'+i]))return;
   if(placing){
    if(!b.rooms[i]){placing.i=i;v.plan(i,placing.t);refresh()}
    return
   }
   if(!b.rooms[i])show('shop');else show('slot',i);return
  case 'slot':
   if(!b.rooms[i]){notify(tr('Выберите модель выше','Оберіть модель вище'));return}
   show(a,i);return
  case 'speed':if(mode||shared)speed=i;break
  case 'rush':if(mode||shared){b.open=true;for(let n=0;n<4;n++)E.arrival(b)}break
  case 'skip':if(mode||shared){for(let n=0;n<1200;n++)E.step(s,b)}break
 }
 if(!ok)notify(a==='menu'?tr('Оставьте одну позицию','Залиште одну позицію'):tr('Проверьте баланс, занятость и условия','Перевірте баланс, зайнятість та умови'))
 header();v.refresh();if(tab)show(tab,detail);refresh()
}
host.addEventListener('click',e=>{
 let btn=e.target.closest('[data-act]');if(!btn||e.detail&&btn.closest('#pins'))return
 let [a,i]=btn.dataset.act.split(':');apply(a,Number(i))
})
addEventListener('keydown',e=>{if(e.key==='Escape'){if(tab)closeSheet();else if(placing)apply('cancel');else if(b)apply('exit')}})
let last=0,dt=0,lastStatus=0,lastSave=0,terminated=false,pumpReady=false;
const framePump=createFramePump({raf:fn=>requestAnimationFrame(fn),cancelRaf:id=>cancelAnimationFrame(id),delay:(fn,ms)=>setTimeout(fn,ms),cancelDelay:id=>clearTimeout(id),clock:()=>performance.now(),hidden:()=>document.hidden,minimumInterval:()=>v?.software?55:globalThis.OfficeShaderArt.mobileUltra?.()?globalThis.OfficeShaderArt.frameInterval(31):0,run:frame});
function shutdown(){if(terminated)return;terminated=true;pumpReady=false;deferredRefresh.clear();cancelCardPaint();pendingActions.cancelWaiting();clearInterval(authorityTimer);framePump.stop();try{v?.dispose()}finally{disposePreview()}}
function frame(now){
 if(terminated)return;
 if(!document.hidden){
  if(b&&!placing&&!paused&&!conflict&&!suspended&&!authorityBusy&&!authority.view().fenced){
   dt+=Math.min(.65,(now-last)/1000)*speed
   while(dt>=.05){const prediction={test:false,wallet:predictionWallet};E.step(prediction,b,.05);predictionWallet=prediction.wallet;dt-=.05}
   if(now-lastSave>2000)lastSave=now
  }
  const painted=v.draw(now)
  if(b){
   if(painted)position()
   if(now-lastStatus>600){
    refresh();lastStatus=now
    if((['guests','stats','crew','slot','prices','lobby','guide'].includes(tab)||(!embeddedAuthority&&tab==='portfolio'))&&!sheet.matches(':active')&&!sheet.contains(document.activeElement)){const html=body();if(bodyMarkup!==html){bodyMarkup=html;$('content').innerHTML=html;paintCards()}}
   }
  }
 }
 last=now
}
// pagehide/pageshow can be the only lifecycle events during a BFCache restore.
// They must share the same authority close/resume fence as visibilitychange.
let resumeTask=null,resumeWanted=false;
function suspendHall(){
 resumeWanted=false;if(terminated||!b)return;const wasSuspended=suspended;suspended=true;
 if(resumeTask||wasSuspended)return; // the in-flight resume will reconcile a new hide below
 closingHidden=settleAuthority(true).then(r=>{adopt();return r});
}
function resumeHall(){
 resumeWanted=true;
 if(terminated||!b||!suspended||document.hidden||resumeTask)return;
 const task=(async()=>{
  await closingHidden;if(!resumeWanted||!b||document.hidden||terminated)return;
  if(!authority.view().fenced&&!authority.view().visible){const r=await authority.open(id,{resume:true});if(r.ok)adopt();else notify(reason(r))}
  if(!b||terminated)return;
  if(!resumeWanted||document.hidden){
   // A hide during the async open must settle the new frame as well.
   if(authority.view().visible){settleTask=null;closingHidden=settleAuthority(true).then(r=>{adopt();return r})}
   return;
  }
  suspended=false;leaving=false;settleTask=null;header();refresh();
 })();
 resumeTask=task;
 task.then(()=>{if(resumeTask!==task)return;resumeTask=null;if(resumeWanted&&suspended&&!document.hidden&&!terminated)resumeHall()},()=>{if(resumeTask===task)resumeTask=null});
}
addEventListener('pagehide',()=>{framePump.stop();suspendHall()});
addEventListener('pageshow',()=>{if(!terminated&&!document.hidden){last=performance.now();if(pumpReady)framePump.start();resumeHall()}});
document.addEventListener('visibilitychange',()=>{
 last=performance.now();if(terminated)return;
 if(document.hidden){framePump.stop();suspendHall()}else{if(pumpReady)framePump.start();resumeHall()}
})
addEventListener('error',e=>notify(e.message))
s=load();const initial=await transport.status(id);if(!initial?.ok||!initial.hall)throw Error('Owner pilot not available');s.wallet=initial.balance;s[id]=initial.hall;v=view($('world'),pick,shared,!!embeddedAuthority);launch()
if(restore&&own(id)){entryAuthorityStatus={property:id,status:initial};try{await enter(id)}finally{entryAuthorityStatus=null;}}
if(!b)throw Error('Owner hall failed to open');if(embeddedAuthority){embeddedAuthority.ready({async close(){const r=await settleAuthority();adopt();shutdown();return r.ok}})}
authorityTimer=setInterval(syncAuthority,15000)
if(window.frameElement?.hospitality)window.frameElement.hospitality.dispose=shutdown;
pumpReady=true;if(!document.hidden)framePump.start()
