type Placement = "offline"|"turbo"|"profit"|"vip"|"gap"|"repair";
type Reply = {
 status:string; id?:string; placement?:Placement; remaining:number; now:string;
 boardUntil?:string; joined?:string; number?:number; enabled?:boolean;
 turbo:string|null; profit:string|null; retry:string|null;
};
type AdController = {show():Promise<{done?:boolean}|void>};
interface Window {
 Adsgram?:{init(options:{blockId:string;debug?:boolean}):AdController};
 OfficeAds: ReturnType<typeof createAds>;
 OfficeAdConfig?:{blockId:string;dev:boolean};
}
function createAds() {
 const config=window.OfficeAdConfig;
 const block=config?.blockId||"66572";
 const endpoint="https://lptshcqnuqfdrrffiwat.supabase.co/functions/v1/adsgram-reward";
 let initData=(window as Window & {Telegram?:{WebApp?:{initData?:string}}}).Telegram?.WebApp?.initData||"",controller:AdController|undefined,locked=false,ready=false;
 let remaining=0;
 let membership:Readonly<{until:string;joined:string;number:number;deadline:number}>|null=null;
 const member=()=>membership&&membership.deadline>performance.now()?membership:null;
 async function purchase(open:(url:string,cb:(status:string)=>void)=>void){
  const old=membership?.until;
  const {url}=await board("invoice");
  if(typeof url!=="string"||!url.startsWith("https://t.me/"))throw Error("Не удалось создать счёт");
  const result=await new Promise<string>(resolve=>open(url,resolve));
  if(result==="paid"||result==="pending"){
   return confirmMembership(old);
  }
  return result;
 }
 async function confirmMembership(old?:string){
   for(let i=0;i<5;i++){
    await refresh();
    if(member()&&membership?.until!==old)return "active";
    await new Promise(resolve=>setTimeout(resolve,1500));
   }
   return "pending";
 }
 async function setTrial(enabled:boolean){
  if(locked)throw Error("Дождитесь обновления статуса.");
  locked=true;notify();
  try{
   const {ok,state}=await board(enabled?"trial":"trial-off");
   if(ok!==true||(state!=="trial"&&state!=="off"&&state!=="member"))throw Error("Не удалось изменить тестовый режим.");
   await request("status");
   return state as "trial"|"off"|"member";
  }finally{locked=false;notify();}
 }
 async function board(action:"price"|"invoice"|"badges"|"trial"|"trial-off",ids:string[]=[]){
  if(!initData)throw Error("Откройте игру в Telegram");
  const response=await fetch(endpoint.replace("adsgram-reward","board-pass"),{
   method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
   body:JSON.stringify({action,ids,initData}),signal:AbortSignal.timeout(10000)
  });
  if(response.status===401)throw Error("Сессия истекла. Откройте игру заново из Telegram.");
  if(response.status===403&&(action==="trial"||action==="trial-off"))throw Error("Этот Telegram-аккаунт не имеет тестового доступа.");
  if(!response.ok)throw Error("Сервис Board Pass недоступен");
  return response.json();
 }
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
   ready=r.enabled!==false;remaining=r.remaining;
   membership=r.boardUntil&&r.joined&&r.number?Object.freeze({
    until:r.boardUntil,joined:r.joined,number:r.number,
    deadline:performance.now()+Date.parse(r.boardUntil)-Date.parse(r.now)
   }):null;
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
  if(locked||!ready||(!member()&&!window.Adsgram))throw Error("Реклама пока недоступна");
  locked=true;notify();
  let id:string|undefined,completed=false;
  try{
   const start=await request("begin",placement);
   if(start.status==="granted"&&start.id&&start.placement===placement&&member())return;
   if(start.status!=="ok"||!start.id)throw Error(start.status==="limit"?"Лимит просмотров исчерпан":"Дождитесь следующего показа");
   id=start.id;
   if(!window.Adsgram)throw Error("Реклама пока недоступна");
   controller??=window.Adsgram.init({blockId:block,debug:config?.dev===true});
   // The server discards views after four minutes. Leave time to cancel
   // even when the SDK never calls back after a WebView interruption.
   let timer:number|undefined;
   const pending=controller.show();
   const timeout=new Promise<never>((_,reject)=>{
    timer=setTimeout(()=>reject(Error("Время показа истекло")),180000);
   });
   const result=await Promise.race([pending,timeout]).finally(()=>clearTimeout(timer));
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
 return {board,purchase,setTrial,get member(){return member();},showRewardedAd,refresh,left,get busy(){return locked;},get ready(){return ready&&(!!member()||!!window.Adsgram);},
  get remaining(){return remaining;},};
}
window.OfficeAds=createAds();
