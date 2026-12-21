import * as T from "./three.module.js";
import {bounds,catalog,cardLabel,createOfficeFixture,dispatch,fits,floor,hand,service,slotNames,stakes} from "./rules.mjs";
import {casinoRoom} from "./room.mjs";

const key="office.casino.synthetic.v1",q=x=>document.querySelector(x),curr=new Intl.NumberFormat("ru");
const dollars=n=>"$"+curr.format(n),grid=q("#grid"),panel=q("#pane"),canvas=q("#canvas"),status=q("#notice");
let raw=null,s;
try{raw=localStorage.getItem(key);s=raw?JSON.parse(raw):createOfficeFixture();}
catch{s=createOfficeFixture();}
let showGrid=false,renderer=null,isInside=false,view="stations",selected=null,bet=100,color="red",numeric=17,draft=null;
const create=(parent,tag,text="",className="")=>{const el=document.createElement(tag);el.className=className;el.textContent=text;parent.append(el);return el;};
function btn(parent,title,fn,{primary=false,disabled=false}={}){
 const b=create(parent,"button",title,primary?"primary":"");b.type="button";b.disabled=disabled;b.addEventListener("click",fn);return b;
}
const msg={placement:"Клетка занята, нет места или перекрывается проход.",locked:"Вход доступен владельцу казино.",
 "not-ready":"Смена ещё не закончилась.",unavailable:"Не хватает бюджета или действие недоступно.",invalid:"Действие недоступно."};
function apply(action){
 let r;
 try{
  r=dispatch(s,action);
  if(!r.ok){status.textContent=msg[r.reason]??msg.invalid;return false;}
  if(localStorage.getItem(key)!==raw){status.textContent="Баланс изменился в другом окне. Обнови страницу.";return false;}
  const next=JSON.stringify(r.state);localStorage.setItem(key,next);raw=next;s=r.state;
 }catch{status.textContent="Не удалось сохранить действие. Ставка не списана с тестового баланса.";return false;}
 status.textContent="";
 return true;
}
const object=()=>s.casino.layout.find(o=>o.id===selected);
const labels={slot:"Автомат",roulette:"Рулетка",blackjack:"Блэкджек",bar:"Бар",seat:"Диван"};
function itemAt(x,y){return s.casino.layout.find(o=>{const {w,h}=bounds(o);return x>=o.x&&x<o.x+w&&y>=o.y&&y<o.y+h;});}
function pick(id){
 if(draft)return;
 const o=s.casino.layout.find(o=>o.id===id);
 if(!o)return;
 selected=id;view=["bar","seat"].includes(o.type)?"service":"game";render();
}
function row(name,tag="div",parent=panel){return create(parent,tag,"",name);}
function setView(next){view=next;draft=null;status.textContent="";render();}
function gridRender(){
 grid.hidden=!showGrid&&!!renderer&&!draft;q("#gridToggle").setAttribute("aria-pressed",String(!grid.hidden));
 if(grid.hidden)return;
 grid.replaceChildren();
 const hiddenItem=draft?.kind==="move"?draft.id:null;
 const piece=draft&&{...draft,id:draft.id??s.casino.serial+1};
 const test=piece&&fits(s.casino.layout,piece);
 for(let y=0;y<floor.h;y++)for(let x=0;x<floor.w;x++){
  const item=itemAt(x,y),chosen=piece&&piece.x===x&&piece.y===y,info=piece?bounds(piece):null;
  const preview=piece&&x>=piece.x&&x<piece.x+info.w&&y>=piece.y&&y<piece.y+info.h;
  const label=draft?`Клетка ${x+1} на ${y+1}`:item?labels[item.type]+` №${item.id}`:null;
  const short=item&&item.id!==hiddenItem&&item.x===x&&item.y===y?{slot:"А",roulette:"Р",blackjack:"БД",bar:"Бар",seat:"Д"}[item.type]:"";
  let e;
  if(label){
   e=btn(grid,short,()=>{if(draft){draft={...draft,x,y};render();}else pick(item.id);});
   e.setAttribute("aria-label",label);if(draft)e.setAttribute("aria-pressed",String(!!chosen));
  }else e=create(grid,"span",x===floor.door[0]&&y===floor.door[1]?"↓":"");
  if(item&&item.id!==hiddenItem)e.classList.add("occupied");
  if(y>=7&&[5,6].includes(x))e.classList.add("exit-cell");
  if(preview)e.classList.add(test?"valid":"invalid");
  if(chosen)e.classList.add("chosen");
 }
}
function stationList(){
 create(panel,"h2","Игровой зал");
 create(panel,"p","Нажми на поставленный автомат или стол. Фишки не нужны: ставка списывается из баланса небоскрёба.");
 const list=row("items");for(const o of s.casino.layout.filter(x=>["slot","roulette","blackjack"].includes(x.type)))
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
function game(){
 const o=object();if(!o)return stationList();
 const active=s.casino.open,r=s.casino.receipt?.station===o.id?s.casino.receipt:null;
 create(panel,"h2",labels[o.type]+" №"+o.id);
 if(active&&active.station!==o.id){create(panel,"p","Сначала закончи открытую партию.");return btn(panel,"Продолжить партию",()=>pick(active.station),{primary:true});}
 if(active){
  cardLine(panel,"Твоя рука",active.player);cardLine(panel,"Дилер",active.dealer,true);
  const controls=row("controls");
  for(const [name,kind] of [["Взять карту","hit"],["Остановиться","stand"]])btn(controls,name,()=>{if(apply({kind,id:o.id}))render();},{primary:kind==="stand"});
  return;
 }
 if(r)receipt(r);
 create(panel,"p",o.type==="slot"?"Два совпадения: x1,5. Три одинаковых символа: x12.":o.type==="roulette"?"Одно зеро. На цвет и чётность выплата x2, на число x36.":"Туз стоит 1 или 11. Дилер останавливается на 17. Обычная победа x2, блэкджек x2,5. Ничья возвращает ставку.");
 const options=row("options"),stakeWrap=create(options,"label","Ставка ");
 const stake=create(stakeWrap,"select");stake.setAttribute("aria-label","Размер ставки");
 stakes.forEach(v=>{const e=create(stake,"option",dollars(v));e.value=v;e.selected=bet===v;});
 stake.addEventListener("change",()=>{bet=Number(stake.value);gameButton();});
 if(o.type==="roulette"){
  const wrap=create(options,"label","На что ");
  const select=create(wrap,"select");select.setAttribute("aria-label","Тип ставки");
  for(const [v,name] of [["red","Красное"],["black","Чёрное"],["even","Чётное"],["odd","Нечётное"],["number","Число"]]){
   const el=create(select,"option",name);el.value=v;el.selected=color===v;
  }
  select.addEventListener("change",()=>{color=select.value;render();});
  if(color==="number"){
   const label=create(options,"label","Номер ");
   const pick=create(label,"select");pick.setAttribute("aria-label","Номер рулетки");
   for(let i=0;i<37;i++){const el=create(pick,"option",String(i));el.value=i;el.selected=numeric===i;}
   pick.addEventListener("change",()=>{numeric=Number(pick.value);});
  }
 }
 const play=btn(panel,"",()=>{
  if(apply({kind:"play",id:o.id,stake:bet,bet:color,number:numeric})){
   if(o.type==="roulette")renderer?.spin(o.id);
   render();
  }
 },{primary:true});
 function gameButton(){play.textContent=(o.type==="blackjack"?"Раздать карты":o.type==="roulette"?"Крутить рулетку":"Запустить автомат")+" · "+dollars(bet);play.disabled=s.office.balance<bet;}
 gameButton();
}
function beginBuild(type,id=null){
 const old=id?s.casino.layout.find(o=>o.id===id):null;
 draft={kind:old?"move":"build",type,x:old?.x??0,y:old?.y??0,turn:old?.turn??0,...(id?{id}:{})};
 if(!old){
  for(let y=0;y<floor.h;y++)for(let x=0;x<floor.w;x++)if(fits(s.casino.layout,{...draft,id:s.casino.serial+1,x,y})){draft.x=x;draft.y=y;view="build";render();return;}
 }
 view="build";render();
}
function construction(){
 create(panel,"h2",draft?"Поставь на сетке":"Строительство");
 if(draft){
  const valid=fits(s.casino.layout,{...draft,id:draft.id??s.casino.serial+1});
  create(panel,"p",catalog[draft.type].title+" · "+(valid?"Место подходит":"Перекрыта клетка или проход"));
  const c=row("controls");btn(c,"Повернуть",()=>{draft.turn=(draft.turn+1)%4;render();});
  btn(c,draft.kind==="move"?"Подтвердить перенос":"Поставить за "+dollars(catalog[draft.type].cost),()=>{
   if(apply(draft)){draft=null;render();}
  },{primary:true,disabled:!valid||(draft.kind==="build"&&s.office.balance<catalog[draft.type].cost)});
  btn(c,"Отмена",()=>{draft=null;render();});return;
 }
 create(panel,"p","Оставь свободными проходы от входа к автоматам, столам и бару.");
 const shop=row("items");for(const [k,v] of Object.entries(catalog)){
  btn(shop,v.title+" · "+dollars(v.cost),()=>beginBuild(k),{disabled:s.office.balance<v.cost});
 }
 const list=row("items");
 for(const o of s.casino.layout)btn(list,labels[o.type]+" №"+o.id,()=>{selected=o.id;view="furniture";render();});
}
function furniture(){
 const item=object();if(!item)return construction();
 create(panel,"h2",labels[item.type]+" №"+item.id);const c=row("controls");
 btn(c,"Перенести",()=>beginBuild(item.type,item.id),{primary:true});
 btn(c,"Продать",()=>{view="sale";render();},{disabled:item.id===s.casino.open?.station||s.casino.layout.length<=1});
}
function sale(){
 const item=object();if(!item)return construction();
 create(panel,"h2","Убрать "+catalog[item.type].title.toLowerCase()+"?");
 create(panel,"p",item.paid?"Вернётся "+dollars(catalog[item.type].cost*.5)+".":"Это стартовый предмет. Возврата денег за него нет.");
 const c=row("controls");btn(c,"Подтвердить продажу",()=>{if(apply({kind:"sell",id:item.id})){selected=null;view="build";render();}},{primary:true});
 btn(c,"Отмена",()=>setView("furniture"));
}
function bar(){
 const t=service(s.casino);
 create(panel,"h2","Бар и команда");
 create(panel,"p",t.bar?`Бармен обслуживает стойку. Официантов в смене: ${t.covers}.`:"Поставь барную стойку, чтобы нанять бармена и официантов.");
 create(panel,"p",`Мест для гостей: ${t.visitors}. Доход тестовой смены: ${dollars(t.perShift)} за ${t.seconds} с. Ставки игрока не считаются выручкой зала.`);
 create(panel,"p","","shift-text");
 const controls=row("controls"),claim=btn(controls,"Забрать выручку в небоскрёб",()=>{if(apply({kind:"shift"})){render();status.textContent="На баланс небоскрёба: +"+dollars(s.casino.shift.amount)+"."; }},{primary:true});
 claim.dataset.shiftClaim="";
 if(t.bar&&s.casino.team<3)btn(controls,"Добавить официанта · "+dollars(s.casino.team*18000),()=>{if(apply({kind:"team"}))render();},{disabled:s.office.balance<s.casino.team*18000});
 updateShift();
}
function updateShift(){
 const el=panel.querySelector(".shift-text"),claim=panel.querySelector("[data-shift-claim]");
 if(!el||!claim)return;
 const remaining=Math.max(0,service(s.casino).seconds-Math.floor((Date.now()-s.casino.since)/1000));
 el.textContent=remaining?"Смена закончится через "+remaining+" с.":"Выручка готова.";
 claim.disabled=remaining>0||service(s.casino).perShift===0;
}
function render(){
 q("#balance").textContent=dollars(s.office.balance);
 if(!isInside)return;
 renderer?.update(s.casino.layout,s.casino.team);gridRender();panel.replaceChildren();
 for(const button of document.querySelectorAll("[data-pane]"))button.classList.toggle("active",button.dataset.pane===(view==="game"?"stations":["furniture","sale"].includes(view)?"build":view));
 ({stations:stationList,game,build:construction,furniture,sale,service:bar}[view]??stationList)();
}
q("#enter").addEventListener("click",()=>{
 isInside=true;q("#entry").hidden=true;q("#interior").hidden=false;
 try{renderer=casinoRoom(T,canvas,pick);}catch{canvas.hidden=true;showGrid=true;}
 if(s.casino.open){selected=s.casino.open.station;view="game";}
 render();
});
for(const button of document.querySelectorAll("[data-pane]"))button.addEventListener("click",()=>setView(button.dataset.pane));
q("#gridToggle").addEventListener("click",()=>{if(!renderer||draft)return;showGrid=!showGrid;gridRender();});
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();renderer?.dispose();renderer=null;canvas.hidden=true;showGrid=true;render();});
setInterval(updateShift,500);render();
