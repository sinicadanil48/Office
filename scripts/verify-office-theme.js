// Optional integration test. Install Playwright and set CHROMIUM_PATH for a system browser.
// Inject only the test functions into the local copy. No player session or backend is used.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');


function scenario(){
 let member=null;
 Object.defineProperty(ads,"member",{get:()=>member});
 // The first-run tutorial redirects back to the floor on its second animation frame.
 window.__officeTutorialTryStart=()=>{};
 $("officeGrowthSkip").click();
 window.openArchitecture=()=>officeTowerCustomization.open();
 window.openQuick=officeOpenQuickPanel;
 window.showPage=page=>{go(page);stopThreeRenderLoop()};
 window.setPass=enabled=>{
  member=enabled?{number:42,joined:new Date(),until:new Date(Date.now()+86400000),deadline:performance.now()+86400000}:null;
  refreshAdUI();
 };
 showPage("tasks");setPass(true);
}
async function run(exercise=scenario){
 const root=path.resolve(__dirname,'..');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('const $=id=>document.getElementById(id);',
   match=>match+'\nwindow.verifyOffice='+exercise.toString()+';');
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.pathname.endsWith('/three.min.js'))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(path.dirname(require.resolve('three')),'three.min.js'),'utf8')+'\nTHREE.WebGLRenderer=class extends THREE.WebGLRenderer{constructor(...a){super(...a);this.render=()=>{}}}'});
   if(url.origin!=='http://local.test')return route.abort();
   if(url.pathname==='/index.html')return route.fulfill({contentType:'text/html',body:html});
   if(!/^\/[\w.-]+\.(js|css)$/.test(url.pathname))return route.abort();
   return route.fulfill({path:path.join(root,url.pathname)});
  });
  await page.goto('http://local.test/index.html',{timeout:120000,waitUntil:'load'});

  const result=await page.evaluate(()=>window.verifyOffice());
  if(exercise!==scenario){
   assert.deepEqual(errors,[]);
   console.log(result.length,"catalog cycles passed");
   return;
  }
  await page.waitForTimeout(600);
  // Snapshot computed values before activation and after expiry, including
  // Telegram's additional inset. No requests go to a membership endpoint.
  for(const width of [320,390]){
   await page.setViewportSize({width,height:width===320?640:844});
   await page.evaluate(width=>{
    document.documentElement.style.setProperty("--tg-content-safe-area-inset-top",width===320?"24px":"0px");
    showPage("tasks");
   },width);
   const snapshots=[];
   for(const enabled of [false,true,false]){
    const sample=await page.evaluate(async enabled=>{
     setPass(enabled);
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const el=sel=>document.querySelector(sel);
     const rect=sel=>el(sel).getBoundingClientRect();
     const page=el("#page-tasks");
     const title=el(".hud-title");
     const surfaces=["#topHud","#income","#hudSynergyLine span",".nav-btn.active","#page-tasks",".business-nav button",".business-stack .panel"];
     return {
      enabled:document.body.classList.contains("bp-active"),
      gap:rect("#page-tasks .section-head h2").top-rect("#topHud").bottom,
      titleHeight:title.offsetHeight,overflow:page.scrollWidth-page.clientWidth,
      palette:surfaces.map(sel=>{
       const style=getComputedStyle(el(sel));
       return [style.background,style.color,style.borderColor].join("|");
      })
     };
    },enabled);
    assert.equal(sample.enabled,enabled);
    assert.ok(sample.gap>0&&sample.titleHeight>0&&sample.titleHeight<20,JSON.stringify(sample));
    assert.ok(sample.overflow<=1,"Tasks overflow "+sample.overflow);
    snapshots.push(sample.palette);
    if(process.env.THEME_SHOTS)await page.screenshot({path:path.join(process.env.THEME_SHOTS,'tasks-'+width+'-'+enabled+'.png')});
   }
   assert.deepEqual(snapshots[0],snapshots[2]);
   assert.ok(snapshots[0].every((paint,index)=>paint!==snapshots[1][index]),"Unchanged premium surface");
  }
  await page.evaluate(()=>setPass(true));
  const tabs=page.locator("#page-tasks .business-nav button");
  assert.equal(await tabs.first().evaluate(el=>getComputedStyle(el).color),"rgb(246, 213, 141)");
  await tabs.nth(1).evaluate(el=>el.click());
  assert.equal(await tabs.nth(1).evaluate(el=>getComputedStyle(el).color),"rgb(33, 25, 12)");
  await tabs.first().evaluate(el=>el.click());
  for(const name of ["tasks","office","top","settings","floor"]){
   const info=await page.evaluate(async name=>{
    showPage(name);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const hud=document.querySelector("#topHud");
    const panel=document.querySelector("#page-"+name);
    return {
     name,bottom:hud.getBoundingClientRect().bottom,top:panel.getBoundingClientRect().top,
     badge:getComputedStyle(hud.querySelector(".hud-brand"),"::before").content,
     income:getComputedStyle(document.querySelector("#income")).color
    };
   },name);
   assert.equal(info.badge,"none");
   if(name!=="floor")assert.ok(info.top>=info.bottom,JSON.stringify(info));
   assert.equal(info.income,"rgb(246, 213, 141)");
  }
  for(const [kind,selector] of [["employee",".office-team-tabs button[aria-pressed=true]"],["daily","[data-daily-claim]"]]){
   await page.evaluate(kind=>openQuick(kind),kind);
   const button=page.locator(selector).first();
   assert.ok(await button.isVisible(),kind);
   assert.equal(await button.evaluate(el=>getComputedStyle(el).color),"rgb(33, 25, 12)");
  }
  assert.ok(!await page.locator("#officePageCoach").isVisible());
  await page.evaluate(()=>showPage("development"));
  assert.ok(await page.locator(".growthRow").first().isVisible());
  assert.equal(await page.locator(".growthRow.unlocked em").first().evaluate(el=>getComputedStyle(el).color),"rgb(246, 213, 141)");
  await page.evaluate(()=>showPage("floor"));
  await page.locator("#towerOverviewNavButton").evaluate(el=>el.click());
  await page.evaluate(()=>openArchitecture());
  const chip=page.locator(".tc-meta span").first();
  assert.ok(await chip.isVisible());
  assert.equal(await chip.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(64, 51, 33)");
  await page.evaluate(()=>showPage("tasks"));
  assert.ok(!await chip.isVisible(),"Architecture must close on route change");
  const palette=await page.evaluate(()=>{
   const style=getComputedStyle(document.body);
   return Object.fromEntries(["text","muted","accent","ink","control","highlight","soft"].map(key=>[key,style.getPropertyValue("--ui-"+key).trim()]));
  });
  const luminance=hex=>hex.slice(1).match(/../g).reduce((sum,part,index)=>{
   const c=parseInt(part,16)/255;
   return sum+[.2126,.7152,.0722][index]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  },0);
  for(const [light,dark] of [["text","control"],["muted","soft"],["highlight","soft"],["accent","ink"]]){
   const ratio=(luminance(palette[light])+.05)/(luminance(palette[dark])+.05);
   assert.ok(ratio>=4.5,light+" on "+dark);
   console.log(light,dark,ratio.toFixed(2));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
module.exports=run;
if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1});
