// Display-only local practice. No host, server, save, balance, stakes or awards.
import {cardLabel,hand,rouletteColor,slotNames} from "./rules.mjs?v=ultra8-v9-mobile-safe1";
const types=new Set(["slot","roulette","blackjack","poker"]);
const random=n=>Math.floor(Math.random()*n);
const draw=(deck,rng)=>deck.splice(rng(deck.length),1)[0];
const deck=()=>Array.from({length:52},(_,n)=>n);
const compare=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const delta=(a[i]??0)-(b[i]??0);if(delta)return Math.sign(delta);}return 0;};
function five(cards){
 const ranks=cards.map(n=>n%13===0?14:n%13+1).sort((a,b)=>b-a),counts=new Map();
 ranks.forEach(r=>counts.set(r,(counts.get(r)??0)+1));
 const groups=[...counts].sort((a,b)=>b[1]-a[1]||b[0]-a[0]);
 const flush=cards.every(n=>Math.floor(n/13)===Math.floor(cards[0]/13));
 const distinct=[...counts.keys()],straight=distinct.length===5&&((distinct[0]-distinct[4]===4)?distinct[0]:distinct.join(",")==="14,5,4,3,2"?5:0);
 if(flush&&straight)return [8,straight];
 if(groups[0][1]===4)return [7,groups[0][0],groups[1][0]];
 if(groups[0][1]===3&&groups[1][1]===2)return [6,groups[0][0],groups[1][0]];
 if(flush)return [5,...ranks];
 if(straight)return [4,straight];
 if(groups[0][1]===3)return [3,...groups.map(g=>g[0])];
 if(groups[0][1]===2&&groups[1][1]===2)return [2,...groups.map(g=>g[0])];
 if(groups[0][1]===2)return [1,...groups.map(g=>g[0])];
 return [0,...ranks];
}
export function pokerRank(cards){
 if(cards.length<5||cards.length>7||new Set(cards).size!==cards.length)throw Error("Invalid practice cards");
 let best=[];
 for(let a=0;a<cards.length-4;a++)for(let b=a+1;b<cards.length-3;b++)for(let c=b+1;c<cards.length-2;c++)for(let d=c+1;d<cards.length-1;d++)for(let e=d+1;e<cards.length;e++){
  const rank=five([cards[a],cards[b],cards[c],cards[d],cards[e]]);if(compare(rank,best)>0)best=rank;
 }
 return best;
}
const names=["Старшая карта","Пара","Две пары","Тройка","Стрит","Флеш","Фулл-хаус","Каре","Стрит-флеш"];
export function createPractice(type,rng=random){
 if(!types.has(type))throw Error("Unknown practice format");
 const state={type,phase:"idle",choice:"red",round:null,result:null,serial:0};
 let shoe=[];
 function finish(result){state.result=result;state.phase="result";}
 function finishBlackjack(){
  const p=hand(state.round.player),d=state.round.dealer;
  if(p>21){finish("bust");return;}
  while(hand(d)<17)d.push(draw(shoe,rng));
  const n=hand(d);finish(n>21||p>n?"win":p===n?"draw":"loss");
 }
 function action(kind,value){
  let animation=null;
  if(kind==="color"&&type==="roulette"&&["idle","result"].includes(state.phase)&&["red","black","green"].includes(value)){state.choice=value;state.phase="idle";state.round=null;state.result=null;return {ok:true};}
  if(kind==="start"&&["idle","result"].includes(state.phase)){
   state.serial++;state.result=null;
   if(type==="slot"){
    const reels=[rng(6),rng(6),rng(6)];state.round={reels};finish(new Set(reels).size===1?"triple":new Set(reels).size===2?"pair":"different");animation="spin";
   }else if(type==="roulette"){
    const number=rng(37),color=rouletteColor(number);state.round={number,color};finish(color===state.choice?"match":"miss");animation="spin";
   }else if(type==="blackjack"){
    shoe=deck();state.round={player:[draw(shoe,rng),draw(shoe,rng)],dealer:[draw(shoe,rng),draw(shoe,rng)]};state.phase="decision";
    if(hand(state.round.player)===21||hand(state.round.dealer)===21){
     const p=hand(state.round.player),d=hand(state.round.dealer);finish(p===d?"draw":p===21?"win":"loss");
    }
    animation="deal";
   }else{
    shoe=deck();state.round={player:[draw(shoe,rng),draw(shoe,rng)],guests:[[draw(shoe,rng),draw(shoe,rng)],[draw(shoe,rng),draw(shoe,rng)]],board:[]};state.phase="decision";animation="deal";
   }
   return {ok:true,animation};
  }
  if(state.phase!=="decision")return {ok:false};
  if(type==="blackjack"){
   if(kind==="hit"){
    state.round.player.push(draw(shoe,rng));const p=hand(state.round.player);if(p>=21)finishBlackjack();return {ok:true,animation:"hit"};
   }
   if(kind==="stand"){finishBlackjack();return {ok:true,animation:"showdown"};}
  }
  if(type==="poker"){
   if(kind==="fold"){finish("fold");return {ok:true,animation:"fold"};}
   if(kind==="next"){
    const round=state.round;
    if(round.board.length<5){const count=round.board.length===0?3:1;for(let i=0;i<count;i++)round.board.push(draw(shoe,rng));return {ok:true,animation:"reveal"};}
    const ranks=[round.player,...round.guests].map(h=>pokerRank([...h,...round.board]));
    round.ranks=ranks;const against=ranks.slice(1).map(r=>compare(ranks[0],r));finish(against.some(n=>n<0)?"loss":against.some(n=>n===0)?"draw":"win");
    return {ok:true,animation:"showdown"};
   }
  }
  return {ok:false};
 }
 return {state,action};
}
const results={triple:"Три одинаковых символа",pair:"Два одинаковых символа",different:"Разные символы",match:"Цвет совпал",miss:"Цвет не совпал",win:"Победа",loss:"Проигрыш",draw:"Ничья",bust:"Перебор",fold:"Карты сброшены"};
const colors={red:"Красное",black:"Чёрное",green:"Зелёное"};
const symbols=["🍒","🍋","🔔","★","7","◆"];
export function paintPractice(root,session,invoke,busy=false){
 const state=session.state,round=state.round,type=state.type,d=root.ownerDocument;
 root.replaceChildren();
 const add=(parent,tag,text="",className="")=>{const el=d.createElement(tag);el.className=className;el.textContent=text;parent.append(el);return el;};
 function button(parent,title,kind,value,primary=false){
  const b=add(parent,"button",title,primary?"primary":"");b.type="button";b.dataset.practiceAction=kind;if(value)b.dataset.choice=value;b.disabled=busy;
  b.addEventListener("click",()=>invoke(kind,value));return b;
 }
 function cards(label,list,hide=false,score=false){
  const block=add(root,"div","","practice-hand"),caption=label+(score?" · "+(hide?"?":hand(list)):"");add(block,"span",caption,"practice-caption");
  const line=add(block,"div","","cards");
  list.forEach((card,i)=>{const hidden=hide&&i>0,text=hidden?"♦":cardLabel(card);add(line,"span",text,"card "+(hidden?"back":/[♥♦]/.test(text)?"red":""));});return block;
 }
 if(busy){
  add(root,"p",type==="slot"||type==="roulette"?"Результат скоро…":"Дилер готовит раздачу…","practice-progress").setAttribute("role","status");
  const animation=add(root,"div","","practice-wait-animation");animation.setAttribute("aria-hidden","true");for(let i=0;i<3;i++)add(animation,"span","♦");return;
 }
 if(state.result)add(root,"strong",results[state.result],"practice-result").setAttribute("role","status");
 if(type==="slot"&&round){
  const line=add(root,"div","","reels practice-reels");
  round.reels.forEach((n)=>{const token=add(line,"span",symbols[n],"token");token.setAttribute("aria-label",slotNames[n]);});
 }
 if(type==="roulette"){
  add(root,"p","Выбери цвет для проверки результата.");
  const opts=add(root,"div","","practice-options");
  for(const [color,title] of Object.entries(colors)){
   const b=button(opts,title,"color",color,state.choice===color);b.classList.add("practice-color",color);b.setAttribute("aria-pressed",String(state.choice===color));
  }
  if(round){const result=add(root,"div","","reels");add(result,"span",String(round.number),"token roulette "+round.color);add(result,"strong",colors[round.color]);}
 }
 if(type==="blackjack"&&round){
  cards("Твоя рука",round.player,false,true);cards("Дилер",round.dealer,state.phase!=="result",true);
 }
 if(type==="poker"&&round){
  cards("Твои карты",round.player);
  if(round.board.length)cards("Общие карты",round.board);
  if(state.phase==="result"&&state.result!=="fold"){
   add(root,"p","Твоя комбинация: "+names[round.ranks[0][0]],"practice-combo");
   for(let i=0;i<round.guests.length;i++){const block=cards("Гость "+(i+1)+" · "+names[round.ranks[i+1][0]],round.guests[i]);block.classList.add("practice-combo");}
  }
 }
 const opts=add(root,"div","","practice-options");
 if(state.phase==="decision"){
  if(type==="blackjack"){button(opts,"Взять карту","hit",null,true);button(opts,"Открыть карты","stand");}
  else {button(opts,round.board.length===5?"Сравнить карты":"Открыть следующие карты","next",null,true);button(opts,"Сбросить карты","fold");}
 }else button(opts,type==="slot"?"Запустить автомат":type==="roulette"?"Крутить колесо":"Раздать карты","start",null,true);
}
