"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8"),css=fs.readFileSync(path.join(root,"atlas-entry.css"),"utf8");
test("city opening keeps the poster until actual first frame, and explicit cancel releases it",()=>{
 const a=html.indexOf("function finishCityCover()"),z=html.indexOf("function openBuildingOverview(",a),events=[];
 const r=()=>({loader:{remove:()=>events.push("remove")},button:{removeAttribute:()=>events.push("busy-off")}});
 const context={cityOpenCover:r(),cityOpenRequest:null,requestThreeRender:()=>events.push("render")};
 vm.createContext(context);vm.runInContext(html.slice(a,z),context);
 assert(context.finishCityCover());assert.equal(context.cityOpenCover,null);assert.deepEqual(events,["remove","busy-off"]);
 assert.equal(context.finishCityCover(),false);context.cityOpenRequest=r();assert(context.cancelCityOpen());assert.equal(context.cityOpenRequest,null);assert.deepEqual(events.slice(-3),["remove","busy-off","render"]);
 assert.match(html,/cityOpenCover=r;liftAnimation.*openBuildingOverview/);
 assert.match(html,/finally\{if\(!towerOverviewActive\|\|!cityFirstFramePending\)/);
 assert.match(html,/threeRenderer\.render\(threeScene,threeCamera\);[\s\S]{0,800}cityFirstFramePending=false;finishCityCover\(\);requestThreeRender\(\)/);
});
test("four actual local game images and indeterminate accessible loader; child readiness is unchanged",()=>{
 for(const a of ["assets/transition-city.webp","assets/transition-casino.webp","hospitality-pilot/hall-previews/cafe-release.webp","hospitality-pilot/hall-previews/hotel-release.webp"]){assert.ok(fs.statSync(path.join(root,a)).size>5000);assert.ok(css.includes(a));}
 assert.ok(fs.statSync(path.join(root,"assets/transition-city.webp")).size+fs.statSync(path.join(root,"assets/transition-casino.webp")).size<100000);
 assert.match(css,/safe-area-inset-top/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/office-entry-loading-track/);
 assert.match(html,/current\.style\.visibility="visible";loading\.hidden=true/);
 assert.match(html,/ready\(h\)\{if\(!valid\(\)\|\|closing\|\|!h\)return;helper=h;clearTimeout\(loadTimer\);f\.style\.visibility="visible";loading\.hidden=true/);
 assert.match(html,/warmTransitionArt\(\["\.\/assets\/transition-city\.webp"\]\)/);
});
