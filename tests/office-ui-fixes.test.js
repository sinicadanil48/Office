const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8"),css=fs.readFileSync(path.join(root,"office-ui-fixes.css"),"utf8");
const ipo=fs.readFileSync(path.join(root,"ipoSystem.js"),"utf8"),endgame=fs.readFileSync(path.join(root,"endgame-ui.js"),"utf8");
const nav=html.match(/<div class="shop-categories" id="shopCategories">([\s\S]*?)<\/div>/)?.[1];
const items=html.match(/<div class="shop-items-scroll">([\s\S]*?)<\/div>/)?.[1];
assert.ok(nav&&items);
const categories=[...nav.matchAll(/data-category="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(categories).size,categories.length);
assert.ok(categories.includes("partitions")&&categories.includes("rooms")&&categories.includes("security")&&categories.includes("itbranch"));
const entry=[...items.matchAll(/<button class="item" data-type="([^"]+)" data-category="([^"]+)"/g)];
assert.ok(entry.length>=30);
for(const [,type,category] of entry)assert.ok(categories.includes(category),"Shop category missing for "+type);
const indexed=Object.fromEntries(entry.map(([,t,c])=>[t,c]));
for(const t of ["wall_partition","wall_door","glass_wall_door"])assert.equal(indexed[t],"partitions");
assert.equal(indexed.meeting,"rooms");
assert.equal(indexed.security,"security");
assert.equal(indexed.itsec,"security");
assert.equal(indexed.server,"itbranch");
assert.equal(indexed.sysadmin,"personnel");
for(const t of ["coffee","watercooler","foodmachine"])assert.equal(indexed[t],"food");
assert.ok(css.includes("#shop .shop-items-scroll")&&css.includes("flex-wrap:nowrap!important")&&css.includes("overflow-x:auto!important")&&css.includes("scroll-snap-type:x proximity"),"Scrollable single-row build cards");
assert.ok(css.includes("html body #app #page-development.active .dev-map-viewport")&&css.includes("inset:0!important"),"Full screen development viewport");
assert.ok(css.includes("#towerOverviewUI")&&css.includes("backdrop-filter:none!important")&&css.includes("body.tower-overview-active #threeRoom"),"No city-wide blur");
assert.ok(css.includes("#offlineModal #offlineText")&&css.includes("color:#d8e8f4!important"),"Readable offline income text");
assert.ok(html.includes('document.addEventListener("click",event=>{\n const button=event.target?.closest?.("#officeRepairCoachClose")'),"Delegated repair close works after HTML is inserted");
assert.ok(html.includes('if(targetId!==sysadminRepairTargetId){panel.dataset.dismissed="0"'),"Dismissal survives same-desk mesh rebuilds");
assert.ok(html.includes('panel.dataset.dismissedFor=sysadminRepairTargetId||"";'));
assert.ok(!endgame.includes('id="egIpoStart"')&&endgame.includes('ipo.perform();'),"No IPO starting-location chooser");
assert.ok(ipo.includes('const startAt="floor1";')&&!ipo.includes('startAt="garage"'),"IPO forces floor one");
assert.ok(html.includes('function endgameResetCompany(startAt="floor1"')&&!html.includes('if(startAt==="floor1")'),"Reset must be first-floor-only");
assert.ok(html.includes('resize();go("floor");draw();'),"After IPO, the first office floor must open automatically");
console.log("Office UX fixes: repair close, sharp city, first-floor IPO, single-row shop, category mapping, map height and offline contrast passed");

const boardTheme=fs.readFileSync(path.join(root,"office-theme.css"),"utf8");
const shopBadges=boardTheme.match(/\.bp-active :is\(\.cycleBadge,([^{}]+)\)\s*\{/)[1];
assert.ok(shopBadges.includes(".shop-owned-badge"),"Owned-count pills retain the Board fill");
assert.doesNotMatch(shopBadges,/\.shop-roi-chip|\.map-chip/,"Plain prices, rates and development notes are not Board badges");
for(const selector of [
 ".bp-active #shop .item :is(strong,.shop-roi-chip)",
 ".bp-active #devMapDetail > .map-chip",
 ".bp-active #devMapDetail .dev-detail-head > .status-locked"
]){
 const rule=boardTheme.split(selector+" {")[1]?.split("}")[0];
 assert.match(rule||"",/background:none!important/,"Transparent Board text: "+selector);
}
assert.match(boardTheme,/\.dev-detail-head > :is\(\.status-next,\.status-open\)\s*\{[^}]*background:var\(--ui-soft\)!important/,"Available and open are still filled status badges");
assert.match(boardTheme,/\.dev-detail-head > \.map-chip\s*\{[^}]*border-radius:999px!important/,"Board status badges keep a rounded outline");

{
 const vm=require("node:vm"),wall={type:"wall_partition",x:2,y:2,rot:0,edgeKey:"z:2:2"};
 const art={type:"painting_1",wallKey:"z:2:2"},outside={type:"painting_1",wallKey:"outer:z:2"};
 const state={layout:[wall,art,outside]};
 const start=html.indexOf("function wallHasMountedPainting");
 let warning=0;
 const source=html.slice(start,html.indexOf("function showPaintingActions",start))+html.slice(html.indexOf("function commitOfficeMove"),html.indexOf("function confirmBuildPreview"));
 const api=vm.runInNewContext(source+";({wallHasMountedPainting,sellOfficeObject,commitOfficeMove})",{state,DECOR_PAINT_TYPES:new Set(["painting_1"]),decorEdgeKey:()=>"z:2:2",toast:()=>warning++});
 assert.equal(api.wallHasMountedPainting(wall),true);
 assert.equal(api.commitOfficeMove({movingObject:wall,x:2,y:3,rot:0}),false);
 api.sellOfficeObject(wall);
 assert.equal(warning,2);assert.equal(wall.y,2);assert.deepEqual(state.layout,[wall,art,outside]);
 state.layout.splice(1,1);
 assert.equal(api.wallHasMountedPainting(wall),false);
}

{
 const vm=require("node:vm");
 const a=html.indexOf("function officeSortBuildShop("),b=html.indexOf("function updateLiveShopChips(",a);
 const sort=vm.runInNewContext(html.slice(a,b)+";officeSortBuildShop",{});
 const fixture=(category,locked=false)=>({classList:{contains:token=>token==="category-hidden"?!category:locked}});
 const pricey=fixture(true),hidden=fixture(false),budget=fixture(true,true),mid=fixture(true),tie=fixture(true);
 const list={children:[pricey,hidden,budget,mid,tie],ownerDocument:{activeElement:null},moves:0,
  insertBefore(card,before){this.moves++;this.children.splice(this.children.indexOf(card),1);this.children.splice(this.children.indexOf(before),0,card);}};
 for(const card of list.children)Object.defineProperty(card,"nextElementSibling",{get:()=>list.children[list.children.indexOf(card)+1]??null});
 const prices=new Map([[pricey,90],[hidden,7],[budget,10],[mid,40],[tie,40]]);
 const onlyVisible=()=>list.children.filter(c=>c!==hidden);
 sort(list,prices);
 assert.deepEqual(onlyVisible(),[budget,mid,tie,pricey],"Locked cards sort by displayed price, ties are stable");
 const moves=list.moves;
 sort(list,prices);
 assert.equal(list.moves,moves,"Unchanged prices do not move DOM cards");
 prices.set(budget,100);
 sort(list,prices);
 assert.deepEqual(onlyVisible(),[mid,tie,pricey,budget],"A new price changes the order without touching other categories");
 assert.equal(list.children.filter(c=>c===hidden).length,1);
}

// Decorative 3D previews must not inherit the office world canvas's no-pan behavior.
assert.match(css,/#shop \.item canvas\.sprite-preview\{[^}]*touch-action:pan-x!important;[^}]*pointer-events:none!important/);
const sceneHudCss=fs.readFileSync(path.join(root,"office-scene.css"),"utf8");
assert.match(sceneHudCss,/html\[lang="en"\] #officeRankOpen\{[^}]*width:45px;[^}]*max-width:45px;[^}]*padding-inline:1px!important/);
assert.match(sceneHudCss,/html\[lang="en"\] #officeRankOpen span\{[^}]*max-width:100%/);
