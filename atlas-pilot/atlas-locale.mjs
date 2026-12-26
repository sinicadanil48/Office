import dictionary from "./atlas-uk.mjs?v=property-locale1";
// Hall labels are generated in Russian. Localize display text, never save fields,
// numeric IDs, data-* attributes, selectors, game rules, or the Office wallet.
const cyr=/[А-Яа-яЁё]/u,word=/[\p{L}\p{N}_]/u;
function index(entries){const fragments=new Map();
for(const [key,value] of Object.entries(entries)){
 if(!key||!value)continue;
 const group=fragments.get(key[0])??[];group.push([key,value]);fragments.set(key[0],group);
}
for(const group of fragments.values())group.sort((a,b)=>b[0].length-a[0].length);return fragments;}
const ukFragments=index(dictionary),englishDictionary=globalThis.OfficeEn||{},enFragments=index(englishDictionary);
function translate(source,dictionary,fragments){
 if(typeof source!=="string"||!cyr.test(source))return source;
 const start=source.length-source.trimStart().length,end=source.trimEnd().length,clean=source.slice(start,end);
 if(Object.hasOwn(dictionary,clean))return source.slice(0,start)+dictionary[clean]+source.slice(end);
 let output="",from=0,i=0;
 while(i<source.length){
  const before=source[i-1],initial=source[i];
  if(before&&word.test(before)&&word.test(initial)){i++;continue;}
  const choices=fragments.get(initial);
  const match=choices?.find(([key])=>{
   if(!source.startsWith(key,i))return false;
   const after=source[i+key.length];
   return !after||!word.test(key.at(-1))||!word.test(after);
  });
  if(!match){i++;continue;}
  output+=source.slice(from,i)+match[1];i+=match[0].length;from=i;
 }
 return output+source.slice(from);
}
export const ukrainian=source=>translate(source,dictionary,ukFragments),english=source=>translate(source,englishDictionary,enFragments);
const attrs=["title","aria-label","aria-description","aria-valuetext","placeholder","alt"],key="office_ui_language_v1";
const exclude="script,style,noscript,svg,textarea,code,pre,[translate=no],[contenteditable=true]";
export function mount(view){
 const doc=view.document,root=doc.documentElement;
 const textHistory=new WeakMap(),attrHistory=new WeakMap();
 let locale="ru",observer=null,handle=0;const queue=new Set();
 const read=()=>{
  try{const hosted=view.frameElement?.authorityHost?.language?.();if(["ru","uk","en"].includes(hosted))return hosted;}catch{}
  try{
   const parentLanguage=view.parent.OfficeI18n?.getLanguage?.();
   if(["uk","ru","en"].includes(parentLanguage))return parentLanguage;
  }catch{}
  try{const saved=view.localStorage.getItem(key);if(["uk","ru","en"].includes(saved))return saved;}catch{}
  const primary=String(view.Telegram?.WebApp?.initDataUnsafe?.user?.language_code||view.navigator?.language||"ru").toLowerCase().split(/[-_]/)[0];return primary==="ru"?"ru":primary==="uk"||primary==="ua"?"uk":"en";
 };
 const currentText=source=>locale==="uk"?ukrainian(source):locale==="en"?english(source):source;
 const allowed=node=>node&&!node.closest(exclude);
 function applyText(node){
  if(!allowed(node.parentElement))return;
  const now=node.data,old=textHistory.get(node),source=old?.painted===now?old.source:now;
  if(!cyr.test(source))return;
  const painted=currentText(source);
  if(painted!==source||old)textHistory.set(node,{source,painted});
  if(painted!==now)node.data=painted;
 }
 function applyAttrs(el){
  if(!allowed(el))return;
  let previous=attrHistory.get(el);
  for(const name of attrs){
   const now=el.getAttribute(name);
   if(now===null){previous?.delete(name);continue;}
   const old=previous?.get(name),source=old?.painted===now?old.source:now;
   if(!cyr.test(source))continue;
   const painted=currentText(source);
   if(painted!==source||old){
    if(!previous){previous=new Map();attrHistory.set(el,previous);}
    previous.set(name,{source,painted});
   }
   if(painted!==now)el.setAttribute(name,painted);
  }
 }
 function paint(node){
  if(node.nodeType===3){applyText(node);return;}
  if(node.nodeType!==1||!allowed(node))return;
  applyAttrs(node);
  const walker=doc.createTreeWalker(node,view.NodeFilter.SHOW_ELEMENT|view.NodeFilter.SHOW_TEXT,{
   acceptNode(n){if(n.nodeType===1&&!allowed(n))return view.NodeFilter.FILTER_REJECT;return view.NodeFilter.FILTER_ACCEPT;}
  });
  for(let n=walker.nextNode();n;n=walker.nextNode())if(n.nodeType===3)applyText(n);else applyAttrs(n);
 }
 function flush(){
  handle=0;
  const pending=[...queue];queue.clear();
  for(const node of pending)if(node.isConnected)paint(node);
 }
 function watch(){
  observer=new view.MutationObserver(entries=>{
   for(const e of entries){
    if(e.type==="characterData"){
     const now=e.target.data;if(cyr.test(now)&&textHistory.get(e.target)?.painted!==now)queue.add(e.target);
    }else if(e.type==="attributes"){
     const now=e.target.getAttribute(e.attributeName);if(now&&cyr.test(now)&&attrHistory.get(e.target)?.get(e.attributeName)?.painted!==now)queue.add(e.target);
    }else for(const node of e.addedNodes)if(node.nodeType===1||node.nodeType===3&&cyr.test(node.data))queue.add(node);
   }
   if(queue.size&&!handle)handle=view.requestAnimationFrame(flush);
  });
  observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 }
 function sync(){
  const next=read();
  if(next===locale&&root.lang===next&&observer)return;
  observer?.disconnect();observer=null;
  if(handle)view.cancelAnimationFrame(handle);handle=0;queue.clear();
  const changed=next!==locale;locale=next;root.lang=locale;
  if(changed||locale!=="ru")paint(root);
  if(locale!=="ru")watch();
 }
 sync();
 const onStorage=e=>{if(e.key===key)sync();};
 view.addEventListener("storage",onStorage);view.addEventListener("office:language",sync);
 try{if(view.parent!==view)view.parent.addEventListener("office:language",sync);}catch{}
 view.addEventListener("pageshow",sync);
 view.addEventListener("pagehide",event=>{
  if(event.persisted)return;
  observer?.disconnect();observer=null;
  if(handle)view.cancelAnimationFrame(handle);handle=0;queue.clear();
  try{if(view.parent!==view)view.parent.removeEventListener("office:language",sync);}catch{}
 },{once:true});
 return {sync,text:currentText};
}
if(typeof window!=="undefined"&&window.document)mount(window);
