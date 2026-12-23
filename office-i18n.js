/* Translate display text only. Prices, save values, IDs and rules stay in their original form. */
(function(root,factory){
 const api=factory(root?.OfficeUk||{},root?.OfficeEn||{});
 if(typeof module==="object"&&module.exports)module.exports=factory;
 if(root?.document)root.OfficeI18n=api.mount(root);
})(typeof window==="object"?window:null,(dictionary,englishDictionary)=>{
 "use strict";
 const translated=new Map(Object.entries(dictionary));
 const englishTranslated=new Map(Object.entries(englishDictionary||{}));
 const normalized=text=>String(text).replace(/\\n/g,"\n").replace(/\s+/gu," ").trim();
 const hasCyrillic=/[А-ЯЁа-яё]/u;
 const word=/[\p{L}\p{N}_]/u;
 const keywords=new Set(["Этаж","Гараж","Баланс","Прибыль","Доход","Недостаточно","Ремонт","Стоимость","Уровень","Время","Ставка","До","Всего","Место","Энергия","Защита","Награда","Забрать","Комфорт","Настроение","Престиж","Пауза","Заблокировано","Износ","Стресс","Готово","Корпорация","ЭТАЖ","ИГРОК","ОФИС","БАЛАНС","ДОХОД","ПРИБЫЛЬ","ПРЕСТИЖ","МЕСТО"]);
 const fragmentCache=new WeakMap();
 function indexFragments(entries){
  if(fragmentCache.has(entries))return fragmentCache.get(entries);
  const fragments=new Map();
  for(const [key,value] of entries){
   if(key.length<3||!value||key===value||!hasCyrillic.test(key))continue;
   if(!key.includes(" ")&&!keywords.has(key))continue;
   const initial=key[0];
   if(!fragments.has(initial))fragments.set(initial,[]);
   fragments.get(initial).push([key,value]);
  }
  for(const group of fragments.values())group.sort((a,b)=>b[0].length-a[0].length);
  fragmentCache.set(entries,fragments);return fragments;
 }
 // Preserve exact whitespace without dereferencing a regex match in iOS WebKit.
 function withOuterWhitespace(value,content){
  const first=value.length-value.trimStart().length,last=value.trimEnd().length;
  return value.slice(0,first)+content+value.slice(last);
 }
 function translate(value,entries){
  if(typeof value!=="string"||!hasCyrillic.test(value)||value.trimStart().startsWith("@"))return value;
  const key=normalized(value),direct=entries.get(key);
  if(direct&&key!==direct)return withOuterWhitespace(value,direct);
  if(direct||key.length>1000)return value;
  // Partial matches are useful for assembled DOM labels like “Этаж 01 · 14×14”.
  // Match whole words only, and don't rewrite unknown labels or player text.
  if(!/[\d+%$·«»]|\s[A-Z]{2,}\b/u.test(key)&&!value.includes("\n"))return value;
  const index=indexFragments(entries);let start=0,output="",changed=false;
  for(let i=0;i<key.length;){
   const previous=key[i-1],initial=key[i];
   if(previous&&word.test(previous)&&word.test(initial)){i++;continue;}
   const group=index.get(initial);
   const match=group?.find(([part])=>{
    if(!key.startsWith(part,i))return false;
    const after=key[i+part.length];
    return !after||!word.test(part[part.length-1])||!word.test(after);
   });
   if(!match){i++;continue;}
   output+=key.slice(start,i)+match[1];i+=match[0].length;start=i;changed=true;
  }
  return changed?withOuterWhitespace(value,output+key.slice(start)):value;
 }

 const ukrainian=value=>translate(value,translated),english=value=>{
  const result=translate(value,englishTranslated);
  if(typeof result!=="string"||result.trimStart().startsWith("@"))return result;
  // Only unit suffixes next to numeric/currency amounts; never translate a standalone “с” inside a name.
  return result.replace(/(?:\/)(сек\.?|с|мин\.?|ч|дн\.?)(?![\p{L}])/gu,(_,unit)=>"/"+({сек:"s","сек.":"s",с:"s",мин:"min","мин.":"min",ч:"h",дн:"d","дн.":"d"}[unit]||unit)).replace(/(\d[\d.,]*\s*)(сек\.?|мин\.?|с|ч|дн\.?)(?![\p{L}])/gu,(_,number,unit)=>number+({сек:"sec","сек.":"sec",с:"s",мин:"min","мин.":"min",ч:"h",дн:"d","дн.":"d"}[unit]||unit));
 };
 const key="office_ui_language_v1";
 function normalizeLanguage(code){
  const prefix=String(code??"").trim().toLowerCase().split(/[-_]/u)[0];
  return prefix==="ru"?"ru":prefix==="uk"||prefix==="ua"?"uk":prefix?"en":null;
 }
 function initialLanguage(view){
  try{const hosted=view.frameElement?.authorityHost?.language?.();if(["ru","uk","en"].includes(hosted))return hosted;}catch{}
  try{const parent=view.parent!==view&&view.parent?.OfficeI18n?.getLanguage?.();if(["ru","uk","en"].includes(parent))return parent;}catch{}
  try{const saved=view.localStorage.getItem(key);if(["ru","uk","en"].includes(saved))return saved;}catch{}
  return normalizeLanguage(view.Telegram?.WebApp?.initDataUnsafe?.user?.language_code)||normalizeLanguage(view.navigator?.language)||"ru";
 }
 const attributes=["title","aria-label","aria-description","aria-valuetext","placeholder","alt"];
 const ignore="script,style,noscript,canvas,textarea,code,pre,svg,[contenteditable=true],[translate=no],[data-i18n-ignore],#hudPlayer,#playerName,#cabName,#leaderboardSelfName,#tbLiveOneName,#tbLiveTwoName,.leaderboard-name,.leaderboard-player-details>b,.bp-user>b,.lb-name,.player-name,#tbLivePlayerName,#tbLiveRivalName,#tbResultPlayerName,#tbResultRivalName,.employee-profile-identity > b,.office-team-name,.tb-nameplate-name";
 function mount(view){
  const doc=view.document,root=doc.documentElement;
  const originals=new WeakMap(),originalAttrs=new WeakMap();
  let locale="ru",observer=null,control=null,radios=[],pending=new Set(),scheduled=0;

  const visibleSource=el=>!el?.closest?.(ignore);
  function localize(source,lang){
   if(lang==="ru")return source;
   // A bad label must never stop the game or block the language switch.
   try{return lang==="en"?english(source):ukrainian(source);}catch{return source;}
  }
  function applyText(node,lang){
   if(!visibleSource(node.parentElement))return;
   const current=node.data,prev=originals.get(node),source=prev?.painted===current?prev.original:current;
   if(!hasCyrillic.test(source))return;
   const painted=localize(source,lang);
   if(painted!==source||prev)originals.set(node,{original:source,painted});
   if(painted!==current)node.data=painted;
  }
  function applyAttrs(el,lang){
   if(!visibleSource(el))return;
   let saved=originalAttrs.get(el);
   for(const a of attributes){
    if(!el.hasAttribute(a)){saved?.delete(a);continue;}
    const current=el.getAttribute(a),prev=saved?.get(a),source=prev?.painted===current?prev.original:current;
    if(!hasCyrillic.test(source))continue;
    const painted=localize(source,lang);
    if(painted!==source||prev){
     if(!saved){saved=new Map();originalAttrs.set(el,saved);}
     saved.set(a,{original:source,painted});
    }
    if(painted!==current)el.setAttribute(a,painted);
   }
  }
  function applyTree(node,lang){
   if(node?.nodeType===3){applyText(node,lang);return;}
   if(node?.nodeType!==1||!visibleSource(node))return;
   applyAttrs(node,lang);
   const walker=doc.createTreeWalker(node,1|4,{acceptNode(n){
    // Prune entire non-UI subtrees, in particular the large embedded game script.
    if(n.nodeType===1&&!visibleSource(n))return 2;
    return 1;
   }});
   while(walker.nextNode()){
    const n=walker.currentNode;
    if(n.nodeType===3)applyText(n,lang);
    else applyAttrs(n,lang);
   }
  }
  function flush(){
   scheduled=0;
   if(locale==="ru"){pending.clear();return;}
   const batch=pending;pending=new Set();
   // An inserted parent already covers every recorded descendant.
   for(const n of batch){
    if(!n?.isConnected)continue;
    let parent=n.parentNode;
    while(parent&&!batch.has(parent))parent=parent.parentNode;
    if(!parent)applyTree(n,locale);
   }
  }
  function attachObserver(){
   if(observer||!view.MutationObserver)return;
   observer=new view.MutationObserver(list=>{
    for(const entry of list){
     if(entry.type==="characterData"){
      if(originals.get(entry.target)?.painted!==entry.target.data&&hasCyrillic.test(entry.target.data))pending.add(entry.target);
     }else if(entry.type==="attributes"){
      const value=entry.target.getAttribute(entry.attributeName);
      if(originalAttrs.get(entry.target)?.get(entry.attributeName)?.painted!==value&&value&&hasCyrillic.test(value))pending.add(entry.target);
     }else for(const item of entry.addedNodes){
      if(item.nodeType===1||item.nodeType===3&&hasCyrillic.test(item.data))pending.add(item);
     }
    }
    if(pending.size&&!scheduled)scheduled=view.requestAnimationFrame(flush);
   });
   observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  }
  function syncControl(){
   if(radios.length){for(const radio of radios)radio.checked=radio.value===locale;}
   else if(control)control.value=locale;
  }
  function setLanguage(next,{persist=true}={}){
   next=normalizeLanguage(next)||"ru";
   if(observer){observer.disconnect();observer=null;}
   if(scheduled){view.cancelAnimationFrame(scheduled);scheduled=0;}
   pending.clear();
   const changed=locale!==next;
   locale=next;root.lang=next;
   syncControl();
   if(changed||next!=="ru")applyTree(root,next);
   if(next!=="ru")attachObserver();
   if(persist)try{view.localStorage.setItem(key,next);}catch{}
   if(changed)view.dispatchEvent(new view.CustomEvent("office:language",{detail:{language:next}}));
   return locale;
  }
  function sourceText(el){
   const current=el?.textContent;
   if(el?.childNodes?.length!==1||el.firstChild.nodeType!==3)return current;
   const prev=originals.get(el.firstChild);
   return prev?.painted===current?prev.original:current;
  }
  function bind(){
   control=doc.getElementById("officeLanguage");
   if(control){
    radios=Array.from(control.querySelectorAll?.('input[type="radio"][name="office-language"]')||[]);
    syncControl();
    if(radios.length){
     for(const radio of radios)radio.addEventListener("change",()=>{if(radio.checked)setLanguage(radio.value);});
    }else control.addEventListener("change",()=>setLanguage(control.value));
   }
   if(locale!=="ru")applyTree(root,locale);
  }
  setLanguage(initialLanguage(view),{persist:false});
  try{if(view.parent!==view&&view.parent?.OfficeI18n)view.parent.addEventListener("office:language",()=>setLanguage(initialLanguage(view),{persist:false}));}catch{}
  if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",bind,{once:true});else bind();
  return {setLanguage,getLanguage:()=>locale,sourceText,text:value=>localize(value,locale)};
 }
 return {ukrainian,english,mount,normalizeLanguage,initialLanguage};
});
