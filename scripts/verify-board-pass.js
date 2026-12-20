// Isolated UI test. All requests and Telegram callbacks are simulated.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({viewport:{width:320,height:480}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setContent('<button id="boardOpen"></button><i id="boardAvatar"></i><dialog id="boardCard"></dialog>');
  await page.addStyleTag({path:"board-pass.css"});
  await page.addScriptTag({path:"adsService.js"});
  await page.addScriptTag({path:"board-pass.js"});
  await page.evaluate(async()=>{
   window.owner=false;window.paid=false;window.trial=false;window.confirmed=false;window.shows=0;
   const ads=window.OfficeAds;
   window.fetch=async(url,{body})=>{
    const {action}=JSON.parse(body);
    if(action==="trial"||action==="trial-off"){
     if(!owner)return new Response("{}",{status:403});
     if(!confirmed||trial){
      trial=action==="trial";confirmed=trial;
     }
    }
    const now=Date.now();
    const state=trial?"trial":confirmed?"member":"off";
    const result={price:{stars:250,canTest:owner,available:true,trialState:owner?state:null},
     trial:{ok:true,state},"trial-off":{ok:true,state},invoice:{url:"https://t.me/$test"},
     status:{status:"ok",remaining:8,now:new Date(now),...(confirmed?{boardUntil:new Date(now+2592000000),joined:new Date(now),number:10001}:{})}};
    return Response.json(result[action]);
   };
   const show=HTMLDialogElement.prototype.showModal;
   HTMLDialogElement.prototype.showModal=function(){
    if(this.id==="bpReveal")window.shows++;
    return show.call(this);
   };
   const tg={initData:"mock",openInvoice(url,cb){confirmed=paid;cb(paid?"paid":"cancelled");}};
   await ads.refresh(tg.initData);
   OfficeBoard.attach({ads,tg,player:"Director",playerId:"42",active:()=>!!ads.member,onChange(){}});
   await boardOpen.onclick();
  });
  assert.match(await page.locator("#bpPay").textContent(),/250/);
  assert.equal(await page.locator("#bpTrial").count(),0);
  await page.evaluate(()=>bpPay.onclick());
  assert.equal(await page.evaluate(()=>shows),0);
  for(const test of [true,false]){
   await page.evaluate(async test=>{
    boardCard.close();owner=test;paid=!test;trial=false;confirmed=false;await boardOpen.onclick();
   },test);
   if(test){
    const bounds=await page.evaluate(()=>[bpPay.getBoundingClientRect().bottom,bpTrial.getBoundingClientRect().top,bpTrial.getBoundingClientRect().bottom,innerHeight]);
    assert.ok(bounds[0]<=bounds[1]&&bounds[2]<=bounds[3],JSON.stringify(bounds));
   }
   const id=test?"#bpTrial":"#bpPay";
   await page.locator(id).click();
   await page.waitForSelector("#bpReveal",{state:"attached"});
   await page.waitForSelector("#bpReveal",{state:"detached"});
   assert.equal(await page.evaluate(()=>document.body.classList.contains("bp-active")),true);
   assert.match(await page.locator("#bpSerial").textContent(),/10001/);
   assert.equal(await page.locator("#bpTrial").count(),test?1:0);
   if(test){
    assert.match(await page.locator("#bpTrial").textContent(),/Выключить/);
    await page.locator("#bpTrial").click();
    await page.waitForFunction(()=>!document.body.classList.contains("bp-active"));
    assert.match(await page.locator("#bpTrial").textContent(),/Включить/);
    await page.locator("#bpTrial").click();
    await page.waitForSelector("#bpReveal",{state:"attached"});
    await page.waitForSelector("#bpReveal",{state:"detached"});
    assert.equal(await page.evaluate(()=>document.body.classList.contains("bp-active")),true);
   }
  }
  assert.equal(await page.evaluate(()=>shows),3);
  await page.evaluate(async()=>{
   boardCard.close();owner=true;await boardOpen.onclick();
  });
  assert.equal(await page.locator("#bpTrial").isDisabled(),true);
  assert.match(await page.locator("#bpTrial").textContent(),/Обычный Board Pass активен/);
  assert.equal(await page.evaluate(()=>document.body.classList.contains("bp-active")),true);
  await page.evaluate(async()=>{
   boardCard.close();confirmed=false;owner=true;
   const ads=window.OfficeAds;
   await ads.refresh();
   ads.board=async()=>{throw Error("offline")};
   OfficeBoard.attach({ads,tg:{initData:"mock"},ownerHint:true,player:"Director",playerId:"42",active:()=>false,onChange(){}});
   await boardOpen.onclick();
  });
  assert.equal(await page.locator("#bpTrial").isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log("Board Pass: price, owner visibility, cancel, trial, Stars and fade passed");
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
