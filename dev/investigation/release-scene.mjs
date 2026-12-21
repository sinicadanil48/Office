import {createReleaseSceneController} from "./release-scene-state.mjs";

const money=new Intl.NumberFormat("ru-RU");
const dollars=n=>"$"+money.format(n);
const labels={
 "response-pending":"Ответ не получен. Не отправляй действие заново. Можно проверить именно этот запрос.",
 "branch-unavailable":"Пока не удалось связаться с филиалом.",
 "not-enabled":"Закрытый тест пока недоступен для этого аккаунта.",
 "host-auth-required":"Открой закрытый тест из своего аккаунта.",
 "stale-admission":"Доступ к филиалу изменился. Действие не повторено.",
 "stale-revision":"Прогресс изменился в другом окне. Проверь новое состояние.",
 "invalid-view":"Не удалось прочитать состояние филиала."
};

function webGL(canvas,T,R,L){
 if(!T||!R||!L)return null;
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"low-power"});}
 catch{return null;}
 const room=R.create(T,L),reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let frame=0,last=0,dirty=true,dead=false;
 const tick=t=>{
  frame=0;
  if(dead||document.hidden)return;
  if((dirty||room.workers.length&&!reduced.matches)&&(t-last>=32||!last)){
   const dt=Math.min(.09,(t-last)/1000);last=t;
   for(const worker of room.workers)worker.step(dt,reduced.matches);
   renderer.render(room.scene,room.camera);dirty=false;
  }
  if(dirty||room.workers.length&&!reduced.matches)ask();
 };
 const ask=()=>{if(!frame&&!dead)frame=requestAnimationFrame(tick);};
 const fit=()=>{
  const {clientWidth:w,clientHeight:h}=canvas;
  if(!w||!h)return;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(w,h,false);room.fit(w,h,0,0);dirty=true;ask();
 };
 const observer=new ResizeObserver(fit);observer.observe(canvas);
 const wake=()=>{dirty=true;ask();};
 document.addEventListener("visibilitychange",wake);
 return {render(layout,arrival,worker){
   room.rebuild(layout,arrival,1);
   room.displayAssignments(new Set(worker?[worker]:[]),worker);
   wake();
  },destroy(){
   dead=true;cancelAnimationFrame(frame);observer.disconnect();renderer.dispose();
   room.scene.traverse(obj=>{
    obj.geometry?.dispose();for(const m of [obj.material].flat())if(m){m.map?.dispose();m.dispose();}
    if(obj.isInstancedMesh)obj.dispose();
   });
   document.removeEventListener("visibilitychange",wake);
  }};
}

export function mountReleaseScene(root,options){
 const {plan,legacy,three,room,light}=options;
 const state=createReleaseSceneController(options);
 const add=(parent,tag,text,className)=>{
  const el=root.ownerDocument.createElement(tag);el.className=className??"";
  if(text!==undefined)el.textContent=text;parent.append(el);return el;
 };
 const act=(parent,text,fn,primary=false,disabled=false)=>{
  const el=add(parent,"button",text,primary?"primary":"");el.type="button";el.disabled=disabled;
  el.addEventListener("click",fn);return el;
 };
 root.classList.add("pilot-scene");
 const title=add(root,"header",undefined,"pilot-title");
 add(title,"small","OFFICE / ЗАКРЫТЫЙ ТЕСТ");
 add(title,"h1","Штаб-квартира ЦРУ");
 const stats=add(root,"div",undefined,"pilot-stats");
 const view=add(root,"div",undefined,"pilot-room");
 const canvas=add(view,"canvas");canvas.hidden=true;canvas.setAttribute("aria-label","Трёхмерная модель первого этажа");
 const grid=add(view,"div",undefined,"pilot-grid");grid.hidden=true;
 const status=add(root,"div",undefined,"pilot-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 const panel=add(root,"section",undefined,"pilot-panel");
 let visible=false,renderer=null,key=null,roomKey=null,lastLayout=null,lastWorker=null,selected=null,painted=false;
 const lost=e=>{e.preventDefault();renderer?.destroy();renderer=null;canvas.hidden=true;grid.hidden=false;key=null;render();};
 canvas.addEventListener("webglcontextlost",lost);
 function drawRoom(s){
  if(!s.scene){view.hidden=true;return;}
  view.hidden=false;
  if(!visible){visible=true;renderer=webGL(canvas,three,room,light);}
  canvas.hidden=!renderer;
  // The keyboard/touch placement layer stays visible even when 3D is available.
  grid.hidden=!!renderer&&!s.scene.starter;
  const layout=s.scene.layout,layoutKey=JSON.stringify(layout),worker=s.case?.worker?.floor===1?s.case.worker.id:null;
  if(renderer&&(layoutKey!==lastLayout||worker!==lastWorker)){
   const arrival=painted&&lastLayout==="[]"&&layout.length===1?layout[0].id:null;
   renderer.render(layout,arrival,worker);lastLayout=layoutKey;lastWorker=worker;painted=true;
  }
  const enabled=s.phase==="ready",design=JSON.stringify([layoutKey,selected,!!s.scene.starter,enabled]);
  if(grid.hidden||roomKey===design)return;
  roomKey=design;grid.replaceChildren();
  grid.classList.toggle("pilot-overlay",!!renderer);
  for(let i=0;i<80;i++){
   const x=i%10,y=Math.floor(i/10),tile=s.scene.starter?.cells.find(c=>c.x===x/2&&c.y===y/2);
   const item=layout.find(o=>{const b=plan.bounds(o);return x>=2*b.x&&x<2*b.x+b.w&&y>=2*b.y&&y<2*b.y+b.h;});
   const isSelected=!!tile&&tile.x===selected?.x&&tile.y===selected?.y;
   const cell=tile?act(grid,"",()=>{selected=tile;render();},false,!enabled):add(grid,"span",item?plan.catalog[item.type].title.slice(0,2):"");
   if(tile){cell.setAttribute("aria-label",`Клетка ${x+1} на ${y+1}`);cell.setAttribute("aria-pressed",String(isSelected));}
   if(item){cell.title=plan.catalog[item.type].title;cell.classList.add("occupied");}
  }
 }
 function render(){
  const s=state.state(),c=s.case,p=s.scene;
  if(!selected&&p?.starter)selected=p.starter.suggested??p.starter.cells[0];
  const next=JSON.stringify([s.phase,p?.history.length,selected,c?.id,c?.phase,c?.step,s.note]);
  drawRoom(s);
  stats.textContent=p?`${dollars(p.budget)} · +${dollars(p.income)}/с · ${money.format(p.points)} ◆`:"";
  if(next===key){
   const el=panel.querySelector("[data-stage-clock]");
   if(el&&el.textContent!==c.seconds+" с")el.textContent=c.seconds+" с";
   return;
  }
  key=next;
  status.textContent=s.phase==="busy"?"Сверяю с сервером…":s.phase==="uncertain"?labels["response-pending"]:
   s.note?.ok===false?labels[s.note.reason]??"Действие не принято. Проверь текущее состояние.":"";
  panel.replaceChildren();
  if(s.phase==="uncertain")act(panel,"Проверить отправленное действие",state.retry,true);
  const blocked=s.phase!=="ready";
  if(!p){
   add(panel,"h2","Полевой отдел · 1 этаж");
   add(panel,"p","Бюджет, рабочие места и дела сохраняются на сервере.");
   if(s.phase!=="uncertain")act(panel,s.note?.ok===false?"Проверить доступ":"Войти в филиал",state.load,true,s.phase==="busy");
   return;
  }
  if(p.starter){
   add(panel,"h2","Первое рабочее место");
   add(panel,"p",p.starter.title+" начинает приносить доход. Выбери клетку. Первый стол бесплатный.");
   act(panel,"Поставить бесплатный стол",()=>state.choose("starter",selected),true,blocked||!selected);
  }else if(c&&c.phase!=="done"){
   add(panel,"small",c.floor===1?(c.step?`Этап ${c.step} из ${c.total}`:"ДЕЛА · ПОЛЕВОЙ ОТДЕЛ"):"ТЕКУЩЕЕ ДЕЛО");
   add(panel,"h2",c.title);
   if(c.floor!==1)add(panel,"p","Это дело на другом этаже. Первый пилотный срез показывает только полевой отдел.");
   else if(c.phase==="available"){
    add(panel,"p",c.description);
    add(panel,"p",`Награда от ${c.points} ◆ и ${dollars(c.cash)} в бюджет.`);
    act(panel,"Начать дело",()=>state.choose("start",c.id),true,blocked);
   }else if(c.phase==="running"){
    add(panel,"p",c.stage+" · "+c.option);
    const clock=add(panel,"strong",c.seconds+" с");clock.dataset.stageClock="";
   }else if(c.phase==="choose"){
    add(panel,"p",c.stage);
    for(const o of c.options)act(panel,`${o.title} · ${o.staff??"Нужен специалист"}${o.staff?` · ${o.seconds} с`:""}`,()=>state.choose("assign",o.id),false,blocked||!o.staff);
   }else if(c.phase==="ready"){
    add(panel,"p",`Готово: ${c.points} ◆ и ${dollars(c.cash)} в бюджет.`);
    act(panel,"Получить награду",()=>state.choose("collect"),true,blocked);
   }
  }else add(panel,"h2","Дела полевого отдела закрыты");
  const latest=p.history.at(-1);
  if(latest)add(panel,"p",`Последнее закрытое дело: ${latest.title} · +${latest.reward} ◆`,"pilot-history");
 }
 const unsub=state.subscribe(render);
 const pulse=setInterval(()=>{if(!document.hidden)render();},500);
 const wage=setInterval(()=>{if(!document.hidden&&state.state().scene?.income)state.sync();},10000);
 render();
 return {destroy(){unsub();clearInterval(pulse);clearInterval(wage);renderer?.destroy();canvas.removeEventListener("webglcontextlost",lost);root.replaceChildren();}};
}
