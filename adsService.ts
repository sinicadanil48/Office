type Placement = "offline"|"turbo"|"profit"|"vip"|"gap"|"repair"|"discount";
type Reply = {
 status:string; id?:string; placement?:Placement; remaining:number; now:string;
 turbo:string|null; profit:string|null; retry:string|null; coupon:string|null;
};
type AdController = {show():Promise<{done?:boolean}|void>};
interface Window {
 Adsgram?:{init(options:{blockId:string;debug?:boolean}):AdController};
 OfficeAds: ReturnType<typeof createAds>;
 OfficeAdConfig?:{blockId:string;dev:boolean};
}
function createAds() {
 const config=window.OfficeAdConfig;
 const block=config?.blockId||"66555";
 const endpoint="https://lptshcqnuqfdrrffiwat.supabase.co/functions/v1/adsgram-reward";
 let initData="",controller:AdController|undefined,locked=false,ready=false;
 let remaining=0,coupon:string|null=null;
 const deadlines={turbo:0,profit:0,retry:0};
 const left=(key:keyof typeof deadlines)=>Math.max(0,Math.ceil((deadlines[key]-performance.now())/1000));
 const notify=()=>window.dispatchEvent(new Event("office-ads"));
 async function request(action:string,placement?:Placement,id?:string):Promise<Reply>{
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),8000);
  try{
   const res=await fetch(endpoint,{method:"POST",signal:abort.signal,cache:"no-store",
    headers:{"Content-Type":"application/json"},body:JSON.stringify({action,block,initData,placement,id})});
   if(!res.ok)throw Error("Сервис наград недоступен");
   const r:Reply=await res.json();
   if(r.status==="disabled"){ready=false;throw Error("Реклама пока недоступна");}
   if(!Number.isInteger(r.remaining)||!Number.isFinite(Date.parse(r.now)))throw Error("Нет подтверждения сервера");
   ready=true;remaining=r.remaining;coupon=r.coupon;
   for(const k of ["turbo","profit","retry"] as const){
    const end=r[k];
    deadlines[k]=end?performance.now()+Date.parse(end)-Date.parse(r.now):0;
   }
   return r;
  }finally{clearTimeout(timeout);}
 }
 async function refresh(data=initData){
  if(!data||locked)return;
  initData=data;locked=true;
  try{await request("status");}catch{ready=false;}finally{locked=false;notify();}
 }
 async function showRewardedAd(placement:Placement){
  if(locked||!ready||!window.Adsgram)throw Error("Реклама пока недоступна");
  locked=true;notify();
  let id:string|undefined,completed=false;
  try{
   controller??=window.Adsgram.init({blockId:block,...(config?.dev?{debug:true}:{})});
   const start=await request("begin",placement);
   if(start.status!=="ok"||!start.id)throw Error(start.status==="limit"?"Лимит просмотров исчерпан":"Дождитесь следующего показа");
   id=start.id;
   const result=await controller.show();
   if(result?.done===false)throw Error("Просмотр не завершён");
   completed=true;
   for(let i=0;i<12;i++){
    const reply=await request("claim",placement,id);
    if(reply.status==="granted"&&reply.id===id&&reply.placement===placement)return;
    if(reply.status!=="waiting")break;
    await new Promise(resolve=>setTimeout(resolve,1000));
   }
   throw Error("Сервер не подтвердил просмотр");
  }finally{
   if(id&&!completed)await request("cancel",placement,id).catch(()=>{});
   locked=false;notify();
  }
 }
 async function spend(token:string){
  if(locked||token!==coupon)return false;
  locked=true;notify();
  try{return (await request("consume",undefined,token)).status==="spent";}
  catch{return false;}finally{locked=false;notify();}
 }
 return {showRewardedAd,spend,refresh,left,get busy(){return locked;},get ready(){return ready&&!!window.Adsgram;},
  get remaining(){return remaining;},get coupon(){return coupon;}};
}
window.OfficeAds=createAds();
