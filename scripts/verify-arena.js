// Run with Playwright, Three r152 and CHROMIUM_PATH pointing to a compatible Chromium.
// Example: LANG_UI=uk W=320 H=568 FLOORS=1 node scripts/verify-arena.js
// Example: LIVE_FIXTURE=1 SAFE=1 REDUCED=1 node scripts/verify-arena.js
const {chromium}=require("playwright");
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
// Real document and controls. All external traffic is intercepted before it leaves Chromium.
// LIVE_FIXTURE replays an active match only. No ranked result or rating is minted.
const live=!!process.env.LIVE_FIXTURE;
const key="corporate_skyscraper_v1"+(live?"_tg_700000001":"");
const floors=Array.from({length:Number(process.env.FLOORS||4)+1},(_,id)=>({id,built:true,gridSize:7}));
const save={activeFloorId:1,gridSize:7,floorTier:1,buildingFloors:floors,firstOfficeLobbyGifted:true,developmentProgress:["root","stage1","stage2","stage3","it"],floorLayouts:{1:[]},towerSkinId:"standard",towerBattle:{rating:0,eloVersion:2}};
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
 try{
 const page=await browser.newPage({viewport:{width:+process.env.W||390,height:+process.env.H||844},isMobile:true,hasTouch:true});
 if(process.env.REDUCED)await page.emulateMedia({reducedMotion:"reduce"});
 const errors=[],actions=[];
 const power={overall:142,attack:137,defense:147,towerFloorsBuilt:4};
 const match={id:"arena-fixture",status:"active",you:"two",playerOne:{name:"Test · North",power,rating:0},playerTwo:{name:"Test · South",power,rating:0},
  combatState:{status:"active",player_one_hp:83,player_two_hp:61,exchange_index:3}};
 page.on("dialog",dialog=>dialog.accept());
 page.on("console",msg=>{if(msg.type()==="error"&&/shader error|VALIDATE_STATUS|WebGLProgram/i.test(msg.text())){errors.push(msg.text()); console.error(msg.text())}});
 page.on("pageerror",err=>{errors.push(err.message);console.log(err.message)});
 await page.route("**/*",route=>{
  const url=new URL(route.request().url());
  if(url.pathname.endsWith("/three.min.js"))return route.fulfill({path:path.join(path.dirname(require.resolve("three")),"three.min.js")});
  if(live&&url.pathname.startsWith("/functions/v1/")){
   const request=route.request(),action=request.postDataJSON()?.action;
   actions.push(action);
   const reply=json=>route.fulfill({json,headers:{"access-control-allow-origin":"*"}});
   if(action==="load")return reply({player:null});
   if(action==="standings")return reply({ranking:"league",players:[],ownRank:null,total:0});
   if(action==="join"){match.combatState.started_at=Date.now()/1000-5;return reply({eloVersion:2,status:"matched",match});}
   if(action==="ability"){
    const ability=request.postDataJSON().ability;
    match.combatState.player_two_cooldowns={[ability]:Date.now()/1000+7};
   }
   if(["state","ability"].includes(action))return reply({eloVersion:2,match});
   return reply({eloVersion:2,players:[]});
  }
  if(url.origin!=="http://office.test"||!/^\/[\w./-]+\.(js|mjs|css|html|webp)$/.test(url.pathname))return route.abort();
  const file=path.join(root,url.pathname);
  if(url.pathname==="/tower-battle-three.js"){
   // Observe the public stats API without changing the page or the simulation.
   return route.fulfill({contentType:"application/javascript",body:fs.readFileSync(file,"utf8")+`
    ;(()=>{const api=window.OfficeTowerBattleThree;
     window.OfficeTowerBattleThree={...api,mount(...args){
      const controller=api.mount(...args);
      window[args[1].preview?"previewStats":"matchStats"]=controller?.getStats;
      return controller;
     }};
    })();`});
  }
  return file.startsWith(root+"/")&&fs.existsSync(file)?route.fulfill({path:file}):route.abort();
 });
 await page.addInitScript(({key,save,lang,live})=>{
  if(live)window.Telegram={WebApp:{initData:"synthetic",initDataUnsafe:{user:{id:700000001,username:"TestSouth"}},ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){}}};
  localStorage.setItem("corporate_guest_id","guest_700000002");
  localStorage.setItem("office_intro_seen:2026-12-11-mp4-video-v1:"+(live?"700000001":"guest_700000002"),"1");
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save));
  localStorage.setItem("office_ui_language_v1",lang);
 },{key,save,live,lang:process.env.LANG_UI||"ru"});
 const snap=async name=>{
  if(["lobby","duel","volley","live","shield"].includes(name)){
   const stats=await page.evaluate(name=>(name==="lobby"?window.previewStats:window.matchStats)?.(),name);
   console.log(name,JSON.stringify(stats));
   assert.ok(stats?.calls>0&&stats.triangles>0,"WebGL renders the actual arena");
   if(!process.env.FLOORS&&!process.env.BOARD){
    if(name==="lobby")assert.ok(stats.calls<80&&stats.triangles<39000&&stats.programs<30,"preview budget");
    if(name==="live")assert.ok(stats.calls<150&&stats.triangles<57000&&stats.programs<32,"active PvP budget");
   }
   if(process.env.REDUCED)assert.equal(stats.quality,"economy");
   assert.deepEqual(errors,[]);
  }
  await page.screenshot({path:"/tmp/"+(process.env.PREFIX||"arena-")+name+".png"})};
 await page.goto("http://office.test/index.html?sky="+encodeURIComponent(process.env.SKY||"dusk"),{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.__officePlayerReady);
 await page.evaluate(()=>{window.__officeIntroClose?.({skipped:true});document.querySelector("#officeTutorialSkip")?.click()});
 if(process.env.SAFE)await page.addStyleTag({content:":root{--tg-safe-area-inset-top:44px!important;--tg-content-safe-area-inset-top:36px!important;--tg-safe-area-inset-bottom:22px!important}"});
 if(process.env.BOARD)await page.evaluate(()=>document.body.classList.add("bp-active"));
 const click=selector=>{console.log(selector);return page.locator(selector).first().click({timeout:30000})};
 await snap("entry");
 await click("[data-open-battle]");
 await page.waitForSelector("#towerBattleMode.show",{timeout:5000});
 await page.waitForTimeout(1400);await snap("lobby");
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const phase=scene=>page.waitForSelector('[data-battle-view="'+scene+'"].active',{timeout:65000});
 const visible=async selector=>{
  const box=await page.locator(selector).boundingBox();
  assert.ok(box&&box.width>0&&box.height>0&&box.x>=0&&box.x+box.width<=page.viewportSize().width+1,selector+" width");
  assert.ok(box.y>=0&&box.y+box.height<=page.viewportSize().height+1,selector+" height");
 };
 await visible("#tbSpecsOpen");
 if(!process.env.SAFE)await visible("#tbBattlePracticeButton");
 if(process.env.LANG_UI==="uk")assert.match(await page.textContent("#tbHeading"),/хмарочосів/);
 if(process.env.QUICK)return;
 await click("#tbSpecsOpen");await page.waitForTimeout(700);await snap("specs");
 await page.keyboard.press("Escape");await phase("lobby");
 await click("#tbLeagueOpen");await page.waitForTimeout(300);await snap("league");
 await click("#tbLeagueSheet form button");
 await click('[data-queue="ranked"]');
 assert.equal((await saved()).peace,true);
 if(live){
  await click("#tbJoin");await click("#tbBattleFindButton");await phase("live");
  await page.waitForTimeout(1000);await snap("live");
  assert.equal(await page.textContent("#tbLiveTopPlayerHP"),"61%");
  assert.equal(await page.textContent("#tbLiveTopOpponentHP"),"83%");
  await click("#tbLiveSkillPanel .emp");
  await page.waitForSelector("#tbLiveSkillPanel .emp:disabled");
  await click("[data-battle-view=live] .tb-leave");await phase("lobby");
  assert.ok(actions.includes("join")&&actions.includes("state")&&actions.includes("ability"));
  assert.equal((await saved()).towerBattle.history.length,0);
  assert.deepEqual(errors,[]);console.log("Synthetic active PvP snapshot and skill passed");return;
 }
 assert.equal(await page.isDisabled("#tbBattleFindButton"),true);
 await click('[data-queue="practice"]');
 // Cancel from the actual search screen in the same event turn, even on a slow GPU.
 await page.evaluate(()=>{
  document.querySelector("#tbBattlePracticeButton").click();
  if(!document.querySelector('[data-battle-view="searching"].active'))throw Error("search did not open");
  document.querySelector("#tbSearchCancel").click();
 });
 await phase("lobby");
 await page.waitForTimeout(900);await phase("lobby");
 await click("#tbBattlePracticeButton");
 await page.waitForTimeout(280);
 if(await page.isVisible('[data-battle-view="searching"].active'))await snap("search");
 await phase("battle");
 await page.waitForTimeout(800);
 for(const id of ["volley","shield","emp"]){
  const button="#tbPracticeSkillPanel [data-battle-skill="+id+"]";
  await visible(button);await click(button);
  assert.equal(await page.isDisabled(button),true);
  await snap(id);
 }
 await page.waitForTimeout(1500);await snap("duel");
 await phase("result");await page.waitForTimeout(350);await snap("result");
 const after=(await saved()).towerBattle;
 assert.equal(after.history.length,1);assert.equal(after.history[0].kind,"practice");
 assert.equal(after.rating,save.towerBattle.rating);
 assert.equal(after.battles,1);assert.equal(after.wins+after.losses,1);
 await click("#tbResultScreen summary");await snap("details");
 await click("#tbBattleRematch");await phase("battle");
 assert.equal(await page.textContent("#tbLiveRivalName"),after.history[0].name);
 await click("[data-battle-view=battle] .tb-leave");await phase("lobby");
 await click("#tbHistoryOpen");await page.waitForTimeout(350);await snap("history");
 await click("#tbHistorySheet form button");
 await click("[data-battle-close]");
 assert.equal(await page.locator("#app").evaluate(el=>el.inert),false);
 await page.reload({waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.__officePlayerReady);
 await page.evaluate(()=>{window.__officeIntroClose?.({skipped:true});document.querySelector("#officeTutorialSkip")?.click()});
 await click("[data-open-battle]");await click("#tbHistoryOpen");
 assert.equal(await page.textContent("#tbLobbyHistory b"),after.history[0].name);
 assert.deepEqual((await saved()).towerBattle,after);
 assert.deepEqual(errors,[]);
 console.log("Lobby, sheets, practice, skills, result, rematch, exit, reload passed",after.history[0].name);
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
