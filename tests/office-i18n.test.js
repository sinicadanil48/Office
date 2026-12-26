"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const factory=require("../office-i18n");
const dict={"Настройки":"Налаштування","Этаж":"Поверх","Починить ·":"Полагодити ·","Открыть город":"Відкрити місто","Язык игры":"Мова гри"};
test("localizes complete and composed UI strings but preserves variables and unknown strings",()=>{
 const tr=factory(dict).ukrainian;
 assert.equal(tr(" Настройки ")," Налаштування ");
 assert.equal(tr("Этаж 01 · 14×14"),"Поверх 01 · 14×14");
 assert.equal(tr("Починить · $150"),"Полагодити · $150");
 assert.equal(tr("Починить · $123 456.50"),"Полагодити · $123 456.50");
 assert.equal(tr("Ссылку ещё не добавили"),"Ссылку ещё не добавили");
 assert.equal(tr("@Настройки"),"@Настройки");
 assert.equal(tr("АвтоЭтаж 2"),"АвтоЭтаж 2");
});
test("switches live without losing source labels, translated accessibility names or the saved language",()=>{
 const matchIgnore=el=>el.ignored?el:null;
 const defaultText={nodeType:3,data:"Настройки",isConnected:true};
 const privateText={nodeType:3,data:"Настройки",isConnected:true};
 const make=(nodes,attrs={},ignored=false)=>{
  const props=new Map(Object.entries(attrs));
  const el={nodeType:1,isConnected:true,childNodes:nodes,ignored,closest:()=>matchIgnore(el),
   hasAttribute:key=>props.has(key),getAttribute:key=>props.get(key)??null,setAttribute:(k,v)=>props.set(k,v),
   addEventListener:(type,fn)=>{el.handlers[type]=fn;},handlers:{}};
  Object.defineProperties(el,{firstChild:{get:()=>el.childNodes[0]},textContent:{get:()=>el.childNodes.map(n=>n.data??n.textContent).join("")}});
  for(const n of nodes){n.parentNode=el;n.parentElement=el;}
  return el;
 };
 const ui=make([defaultText],{"aria-label":"Открыть город"}),ignored=make([privateText],{},true),select=make([],{},true),root=make([ui,ignored,select]);
 const radioRu={...make([],{},true),value:"ru"},radioUk={...make([],{},true),value:"uk"};
 select.querySelectorAll=()=>[radioRu,radioUk];
 const mem=new Map(),events=[];
 let entries=[],schedule=[];
 const fake={
  document:{readyState:"complete",documentElement:root,getElementById:()=>select,createTreeWalker(el,_,filter){
   const queue=[];
   const read=p=>{for(const n of p.childNodes??[]) if(filter.acceptNode(n)===1){queue.push(n);read(n);}};
   read(el);return {currentNode:el,nextNode(){this.currentNode=queue.shift();return this.currentNode;}};
  }},
  localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},
  MutationObserver:class {constructor(cb){entries.push(cb);}observe(){}disconnect(){}},
  requestAnimationFrame:cb=>(schedule.push(cb),schedule.length),cancelAnimationFrame(){schedule=[];},
  dispatchEvent:e=>events.push(e.type),CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}}
 };
 const api=factory(dict).mount(fake);
 assert.equal(root.lang??"ru","ru");assert.equal(radioRu.checked,true);assert.equal(radioUk.checked,false);
 radioUk.checked=true;radioUk.handlers.change();
 assert.equal(api.getLanguage(),"uk");assert.equal(root.lang,"uk");
 assert.equal(defaultText.data,"Налаштування");assert.equal(privateText.data,"Настройки");
 assert.equal(ui.getAttribute("aria-label"),"Відкрити місто");assert.equal(api.sourceText(ui),"Настройки");
 assert.equal(mem.get("office_ui_language_v1"),"uk");assert.deepEqual(events,["office:language"]);
 defaultText.data="Этаж 03";entries.at(-1)([{type:"characterData",target:defaultText}]);
 schedule.shift()();assert.equal(defaultText.data,"Поверх 03");assert.equal(api.sourceText(ui),"Этаж 03");
 api.setLanguage("ru");assert.equal(radioRu.checked,true);assert.equal(radioUk.checked,false);assert.equal(defaultText.data,"Этаж 03");assert.equal(ui.getAttribute("aria-label"),"Открыть город");
});
test("generated drafts cannot silently rewrite prices, payout rates or signs",()=>{
 const {safeDraft}=require("../scripts/office-locale.cjs");
 assert.equal(safeDraft("Ремонт за $150 · −8%","Ремонт за $150 · −8%"),true);
 assert.equal(safeDraft("Ремонт за $150 · −8%","Ремонт за $150 · 8%"),false);
 assert.equal(safeDraft("Выигрыш: $150","Виграш: $250"),false);
 assert.equal(safeDraft("Цель","Ціль�"),false);
});

test("dynamic iOS labels translate even when trailing-whitespace match returns null",()=>{
 const vm=require("node:vm"),fs=require("node:fs");
 const sandbox={module:{exports:{}}};
 vm.runInNewContext(`
  const nativeMatch=String.prototype.match;
  String.prototype.match=function(rule){
   return rule?.source===String.raw\`\\s*$\`?null:nativeMatch.call(this,rule);
  };
 `+fs.readFileSync(require.resolve("../office-i18n.js"),"utf8"),sandbox);
 const {ukrainian}=sandbox.module.exports({"Этаж":"Поверх","Настройки":"Налаштування"});
 assert.equal(ukrainian("Этаж 01 · 14×14"),"Поверх 01 · 14×14");
 assert.equal(ukrainian(" \u00a0Этаж 01 · 14×14\r\n\t")," \u00a0Поверх 01 · 14×14\r\n\t");
 assert.equal(ukrainian("\tНастройки\u00a0\n"),"\tНалаштування\u00a0\n");
});
test("Telegram chooses the first language, manual choice and host language take priority",()=>{
 const {initialLanguage,normalizeLanguage}=factory(dict,{"Настройки":"Settings"});
 const view=(code,browser,saved)=>({Telegram:{WebApp:{initDataUnsafe:{user:{language_code:code}}}},navigator:{language:browser},localStorage:{getItem:()=>saved}});
 for(const [code,expected] of [["uk","uk"],["uk-UA","uk"],["ru-RU","ru"],["en-GB","en"],["de-DE","en"]])assert.equal(initialLanguage(view(code,"ru")),expected);
 assert.equal(initialLanguage(view(undefined,"uk-UA")), "uk");
 assert.equal(initialLanguage(view(undefined,"en-US")), "en");
 assert.equal(initialLanguage(view(undefined,"de-DE")), "en");
 assert.equal(initialLanguage(view("uk","uk","ru")), "ru");
 assert.equal(initialLanguage(view("ru","ru","en")), "en");
 assert.equal(initialLanguage({...view("ru","ru","ru"),parent:{OfficeI18n:{getLanguage:()=>"en"}}}),"en");
 assert.equal(initialLanguage({...view("ru","ru","ru"),frameElement:{authorityHost:{language:()=>"uk"}}}),"uk");
 assert.equal(normalizeLanguage("UK_ua"),"uk");
});
test("English translates labels and dynamic income amounts, retaining unknown source and player handles",()=>{
 const tr=factory(dict,{"Настройки":"Settings","Этаж":"Floor","Доход":"Income","Починить ·":"Repair ·"}).english;
 assert.equal(tr("Настройки"),"Settings");assert.equal(tr("Этаж 01 · 14×14"),"Floor 01 · 14×14");
 assert.equal(tr("Доход $145/сек"),"Income $145/s");assert.equal(tr("Починить · $150"),"Repair · $150");
 assert.equal(tr("30 мин"),"30 min");assert.equal(tr("@Настройки"),"@Настройки");
 assert.equal(tr("Неизвестный текст"),"Неизвестный текст");
});

test("offline-ad failure and cancellation keep the standard reward visible in both localized catalogs",()=>{
 const vm=require("node:vm"),fs=require("node:fs"),sandbox={window:{}};
 for(const lang of ["uk","en"])vm.runInNewContext(fs.readFileSync(require.resolve("../office-"+lang+".js"),"utf8"),sandbox);
 const tr=factory(sandbox.window.OfficeUk,sandbox.window.OfficeEn);
 const failures=["Просмотр отменён","Просмотр не завершён","Реклама не завершилась","Реклама пока недоступна","Сервис наград недоступен","Нет подтверждения сервера","Время загрузки или показа истекло","Время показа истекло","Реклама прервалась","Сейчас нет доступных роликов","Подождите перед следующим показом","Откройте игру заново, чтобы посмотреть рекламу","Дождитесь следующего показа","Сервер не подтвердил просмотр","Отменяем рекламу"];
 for(const failure of failures){
  const source=failure+". Обычная выплата доступна.";
  assert.match(tr.ukrainian(source),/Звичайну виплату можна отримати\.$/u);
  assert.match(tr.english(source),/You can still claim the standard reward\.$/u);
  assert.doesNotMatch(tr.english(source),/[А-ЯЁа-яё]/u);
 }
 assert.equal(tr.ukrainian(failures[1]+". Обычная выплата доступна."),"Перегляд реклами не завершено. Звичайну виплату можна отримати.");
 assert.equal(tr.english(failures[1]+". Обычная выплата доступна."),"Ad was not completed. You can still claim the standard reward.");
});

test("reviewed Ukrainian base defense label is correct and preserves the exact bonus",()=>{
 const vm=require("node:vm"),fs=require("node:fs"),sandbox={window:{}};
 vm.runInNewContext(fs.readFileSync(require.resolve("../office-uk.js"),"utf8"),sandbox);
 const key="% · базовая защита +25%";
 assert.equal(sandbox.window.OfficeUk[key],"% · базовий захист +25%");
 assert.equal(factory(sandbox.window.OfficeUk).ukrainian(key),"% · базовий захист +25%");
});
