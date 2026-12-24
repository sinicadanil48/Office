const {test}=require("node:test"),A=require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const original=p=>path.join(__dirname,"..",p),read=p=>fs.readFileSync(original(p),"utf8"),source=read("office-update-history.js"),main=read("index.html"),css=read("office-update-history.css");
const begin=main.indexOf("window.setTimeout?.(()=>window.OfficeUpdateHistory?.install({"),end=main.indexOf("window.setTimeout?.(()=>window.OfficeAtlasReleaseNotice?.install({",begin);
A.ok(begin>=0&&end>begin);const adapter=main.slice(begin,end);
function fixture({language="ru",storage=new Map(),signed=true,failShow=false,failStorage=false,empireEnabled=false}={}){
 const nodes=[],ids={},events={},logs=[],classes=()=>{const set=new Set();return {contains:k=>set.has(k),add:k=>set.add(k),remove:k=>set.delete(k)}};
 class Element{constructor(tag){this.tagName=tag;this.children=[];this.handlers={};this.attributes={};this.classList=classes();this.open=false;this.hidden=false;this.isConnected=false;this.textContent="";nodes.push(this)}
 append(n){this.children.push(n);n.parent=this;n.isConnected=this.isConnected;}
 setAttribute(k,v){this.attributes[k]=String(v)}
 addEventListener(k,v){this.handlers[k]=v}removeEventListener(k){delete this.handlers[k]}
 showModal(){if(failShow)throw Error("modal fail");this.open=true}close(){this.open=false}
 remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 focus(){doc.activeElement=this}
 querySelector(sel){return sel==="[data-updates-label]"?this.children[0]:sel==="[data-updates-badge]"?this.children[1]:null}
 }
 const body=new Element("body");body.isConnected=true;
 const doc={hidden:false,currentScript:{src:"https://preview.invalid/office-update-history.js"},body,activeElement:null,createElement:t=>new Element(t),querySelector:sel=>sel==="dialog[open]"?(nodes.find(n=>n.tagName==="dialog"&&n.open)??null):null,addEventListener:(k,v)=>events[k]=v,removeEventListener:k=>delete events[k]};
 for(const id of ["officeUpdatesOpen","offlineModal","devModal","dev3dModal","towerBattleMode","entranceGate","upgradeCard","officeRepairCoach","officeQuickPanel","navMoreMenu","installBar","buildPreviewBar","officeQuickActions","buildingFloorSwitcher","shop"])ids[id]=new Element(id==="officeUpdatesOpen"?"button":"div");
 const button=ids.officeUpdatesOpen;button.hidden=true;button.append(new Element("span"));button.append(new Element("i"));doc.activeElement=button;
 let handle,timer,lang=language,gate=empireEnabled;
 const c={document:doc,officeLocationRestoring:false,console,URL,window:null,__officeEmpireReleaseEnabled:gate,empireProbeEligible:()=>gate,$:id=>ids[id],tg:signed?{initData:"synthetic"}:{},tgUser:signed?{id:123}:null,cloudReady:true,unverifiedSince:null,playerLoading:false,__officeCloudRestorePending:false,offlineIncomeReady:true,playerId:"123",offlineAdRequest:false,offlineReward:0,floorPageActive:true,towerOverviewActive:false,state:{viewing:false,sellMode:false,selected:null},moveMode:false,buildPreviewState:null,officeAtlas:{isOpen:()=>false},officeHospitality:{isOpen:()=>false},cityPropertyPanel:{isOpen:()=>false},OfficeI18n:{getLanguage:()=>lang},openTowerOverview:()=>{c.towerOverviewActive=true;logs.push("city")},openCityProperties:id=>logs.push(id??"properties"),setTimeout:fn=>{fn()},setInterval:fn=>{timer=fn;return 1},clearInterval(){},addEventListener:(k,v)=>events[k]=v,removeEventListener:k=>delete events[k],localStorage:{getItem:k=>{if(failStorage)throw Error("blocked");return storage.get(k)??null},setItem:(k,v)=>{if(failStorage)throw Error("blocked");storage.set(k,v)}}};
 c.window=c;const ctx=vm.createContext(c);vm.runInContext(read("empire/release-copy.js"),ctx);vm.runInContext(source,ctx);const install=c.OfficeUpdateHistory.install;c.OfficeUpdateHistory.install=options=>{handle=install(options);return handle;};vm.runInContext(adapter,ctx);
 return {c,doc,logs,nodes,ids,storage,btn:button,get badge(){return button.children[1]},get handle(){return handle},get shown(){return doc.querySelector("dialog[open]")},click:()=>button.handlers.click(),tick:()=>timer(),gate:value=>{gate=value;c.__officeEmpireReleaseEnabled=value;timer()},language:l=>{lang=l;events["office:language"]()},select:cl=>nodes.find(n=>n.className===cl&&n.isConnected)};
}
const flatten=e=>[e.textContent,...e.children.flatMap(flatten)].join(" ");
test("visible main menu button opens a data-driven real-art feed, clears only verified account unread on successful display, CTA navigates to city property",()=>{
 const f=fixture();A.equal(f.btn.hidden,false);A.equal(f.badge.textContent,"5");A.deepEqual([...f.storage],[]);
 A.equal(f.click(),true);A.ok(f.shown);A.equal(f.shown.lang,"ru");A.equal(f.badge.hidden,true);
 const text=flatten(f.shown);for(const t of ["Что нового","Кафе и отель: новый интерьер","Казино «Атлас»","Плавнее и удобнее","22.12.2026","23.12.2026","Битва небоскрёбов: новая арена","Ultra V9: обновлённая графика","ПОСЛЕДНЕЕ"])A.ok(text.includes(t),t);
 const images=f.nodes.filter(n=>n.tagName==="img");A.equal(images.length,6);for(const image of images){A.ok(fs.existsSync(original(new URL(image.src).pathname)));A.ok(image.alt);}
 A.equal(JSON.parse(f.storage.get("office_release_history_v1:123")).length,5);
 const route=f.nodes.find(n=>n.className==="update-history-cta"&&n.textContent.includes("Атлас"));route.onclick();A.equal(f.shown,null);A.deepEqual(f.logs,["city","casino"]);A.equal(f.doc.activeElement,f.btn);
});
test("local unread is per verified account, survives reload and is not written for unverified visitors",()=>{
 const storage=new Map(),first=fixture({storage});first.click();first.handle.close();
 const same=fixture({storage});A.equal(same.badge.hidden,true);same.c.playerId="456";same.tick();A.equal(same.badge.textContent,"5");same.click();A.equal(JSON.parse(storage.get("office_release_history_v1:456")).length,5);
 same.c.playerId="789";same.c.cloudReady=false;same.tick();A.equal(same.shown,null);A.equal(same.badge.hidden,true);
 const unsigned=fixture({signed:false,storage});A.equal(unsigned.badge.hidden,true);A.ok(unsigned.click());A.equal(storage.size,2);
});
test("new release unread count is derived from immutable IDs; language update translates menu and cards",()=>{
 const storage=new Map([["office_release_history_v1:123",JSON.stringify(["20261222-atlas","20261222-office-polish","20261222-hospitality-v2","20261223-arena-waterfront","20261223-ultra-v8","unknown-past-release"])]]);
 const f=fixture({storage});A.equal(f.badge.textContent,"1");f.language("uk");A.match(f.btn.attributes["aria-label"],/Оновлення: 1/);f.click();A.equal(f.shown.lang,"uk");
 const text=flatten(f.shown);for(const t of ["Що нового","Ultra V9: оновлена графіка","Битва хмарочосів: нова арена","Кафе й готель: новий інтер’єр","Плавніше й зручніше","ОСТАННЄ","Відкрити нерухомість"])A.ok(text.includes(t),t);
 f.shown.handlers.cancel({preventDefault(){}});A.equal(f.shown,null);A.equal(f.badge.hidden,true);
});
test("busy/startup/offline/modal/tutorial/city guards prevent overlap and don't clear unread; failed show and local storage failure are safe",()=>{
 const f=fixture(),blocked=[
  ()=>{f.c.playerLoading=true;return()=>f.c.playerLoading=false},()=>{f.c.offlineReward=100;return()=>f.c.offlineReward=0},
  ()=>{f.c.towerOverviewActive=true;return()=>f.c.towerOverviewActive=false},()=>{f.c.state.viewing=true;return()=>f.c.state.viewing=false},
  ()=>{f.ids.shop.classList.add("open");return()=>f.ids.shop.classList.remove("open")},
  ()=>{f.ids.officeQuickActions.classList.add("expanded");return()=>f.ids.officeQuickActions.classList.remove("expanded")},
  ()=>{f.doc.body.classList.add("office-tutorial-active");return()=>f.doc.body.classList.remove("office-tutorial-active")},
  ()=>{const d=f.doc.createElement("dialog");d.showModal();return()=>d.close()},
  ()=>{f.c.officeHospitality.isOpen=()=>true;return()=>f.c.officeHospitality.isOpen=()=>false}
 ];
 for(const change of blocked){const reset=change();A.equal(f.click(),false);A.equal(f.storage.size,0);reset();f.tick();A.equal(f.badge.textContent,"5");}
 A.equal(f.storage.size,0);
 const fail=fixture({failShow:true});A.equal(fail.click(),false);A.equal(fail.storage.size,0);
 const local=fixture({failStorage:true});A.ok(local.click());local.handle.close();A.equal(local.badge.hidden,true);
});
test("primary HUD retains rating, Board and lift; 320/390/430 portrait widths and safe insets fit all 44px+ hit areas",()=>{
 const scene=read("office-scene.css"),board=read("board-pass.css");
 A.match(main,/id="officeRankOpen"[^>]+aria-label="Рейтинг"/);A.match(main,/\$\("officeRankOpen"\)\.onclick=\(\)=>go\("top"\)/);
 A.match(scene,/left:calc\(var\(--office-left\) \+ 50px\)/);A.match(board,/left:calc\(var\(--office-left\) \+ 100px\)/);
 A.match(css,/left:calc\(var\(--office-left\) \+ 160px\)/);A.match(css,/width:clamp\(44px,calc\(100vw - var\(--office-left\) - var\(--office-right\) - 232px\),58px\)/);
 for(const width of [320,390,430])for(const extra of [0,8]){
  const L=10+extra,R=10+extra,news=Math.max(44,Math.min(width-L-R-232,58));
  const rects=[[L,L+44],[L+50,L+94],[L+100,L+154],[L+160,L+160+news],[width-R-65,width-R]];
  for(let i=0;i<rects.length;i++){A.ok(rects[i][1]-rects[i][0]>=44);if(i)A.ok(rects[i][0]>=rects[i-1][1]+3);}
 }
 A.match(css,/update-history-community-links a:last-child\{grid-column:1 \/ -1\}/);A.match(css,/overflow-x:hidden/);A.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);A.match(css,/100dvh/);A.match(css,/body.office-main-floor-active:not\(\.tower-overview-active\):not\(\.office-guest-readonly\)/);
});

test("V9 is newest, uses real image and localized release copy in all three languages",()=>{
 const sourceRelease=fixture().c.OfficeUpdateHistory.releases[0];A.equal(sourceRelease.id,"20261223-ultra-v9");A.equal(sourceRelease.date,"2026-12-23");A.ok(!fixture().c.OfficeUpdateHistory.releases.some(x=>x.id==="20261223-ultra-v8"));
 for(const lang of ["ru","uk","en-US"]){
  const f=fixture({language:lang});A.ok(f.click());const d=f.shown,first=f.nodes.find(n=>n.className==="update-history-card office");A.ok(first);
  const caption=first.children[2].children[0].textContent,Aexpected=lang==="ru"?"Ultra V9: обновлённая графика":lang==="uk"?"Ultra V9: оновлена графіка":"Ultra V9: refreshed graphics";A.equal(caption,Aexpected);
  const art=first.children[1].children[0];A.ok(art.src.endsWith("/assets/update-ultra-v9-20261223.webp"));A.ok(art.alt);
  const asset=fs.readFileSync(original("assets/update-ultra-v9-20261223.webp"));A.equal(asset.subarray(0,4).toString(),"RIFF");A.equal(asset.subarray(8,12).toString(),"WEBP");A.ok(asset.length<200000);
  if(lang==="en-US"){A.equal(d.lang,"en");A.match(flatten(d),/Ultra V9 is available on phones and computers/);A.match(flatten(d),/Skyscraper battles: new arena/);A.match(flatten(d),/Atlas casino/);A.doesNotMatch(flatten(d).replace("Русский","").replace("Українська",""),/\p{Script=Cyrillic}/u);}
 }
});

test("Only English and Ukrainian news channels and player chat are visible, with Telegram and ordinary browser behavior",()=>{
 const expected=["https://t.me/chatofficegame","https://t.me/chatofficegame_ua","https://t.me/chatgameoffice"];
 for(const [language,label] of [["ru","Официальные каналы"],["uk","Офіційні канали"],["en","Official channels"]]){
  const f=fixture({language});A.equal(f.click(),true);A.match(flatten(f.shown),new RegExp(label));
  const links=f.nodes.filter(n=>n.tagName==="a");A.deepEqual(links.map(n=>n.href),expected);A.ok(!links.some(n=>n.textContent.includes("Русский")));A.doesNotMatch(links.map(n=>n.textContent).join(" "),/[\u{1F1E6}-\u{1F1FF}]/u);
  for(const a of links){A.equal(a.rel,"noopener noreferrer");A.equal(a.target,"_blank");let prevented=false;a.onclick({preventDefault(){prevented=true}});A.equal(prevented,false);}
  const calls=[];f.c.Telegram={WebApp:{openTelegramLink:u=>calls.push(u)}};for(const a of links){let prevented=false;a.onclick({preventDefault(){prevented=true}});A.equal(prevented,true);}A.deepEqual(calls,expected);
 }
});

 test("Empire release notice and history appear only after server-enabled gate, per verified player, once",()=>{
 const storage=new Map(),f=fixture({language:"uk",storage});
 A.equal(f.shown,null);A.ok(f.click());A.doesNotMatch(flatten(f.shown),/Дві нові вежі/);f.handle.close();
 f.gate(true);A.ok(f.shown);A.equal(f.shown.id,"officeEmpireReleaseNotice");A.match(flatten(f.shown),/Дві нові вежі/);
 const cta=f.nodes.find(n=>n.className==="empire-release-cta");A.ok(cta);cta.onclick();A.equal(storage.get("office_empire_release_seen_v50:123"),"1");
 f.tick();A.equal(f.shown,null);A.equal(f.badge.textContent,"1");A.ok(f.click());A.match(flatten(f.shown),/Дві нові вежі/);f.handle.close();
 f.gate(false);A.ok(f.click());A.doesNotMatch(flatten(f.shown),/Дві нові вежі/);f.handle.close();
 const same=fixture({storage,empireEnabled:true});A.equal(same.shown,null);same.c.playerId="456";same.tick();A.ok(same.shown);
 const guest=fixture({signed:false,empireEnabled:true});A.equal(guest.shown,null);
 });
