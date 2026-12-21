import {createOfficeFixture,dispatch} from "../rules.mjs";

// A detached host adapter, not an HTTP endpoint. The caller supplies the
// authenticated player ID separately. Commands cannot claim wallet fields,
// ownership, clock or card state. `db` must be a server-only PostgreSQL driver.
const Q="office_casino_stage";
const int=Number.isSafeInteger,plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&
 (Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const ident=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,88}$/.test(x);
const positive=n=>int(n)&&n>0;
const revision=n=>int(n)&&n>=0&&n<=2147483647;
const field=n=>int(n)&&n>=0&&n<=36;
const rotate=n=>[0,1,2,3].includes(n);
const pick=(...options)=>x=>options.includes(x);
const schema={
 buyOffice:{item:pick("workstation","server")},
 build:{type:pick("slot","blackjack","roulette","bar","seat"),x:field,y:field,turn:rotate},
 move:{id:positive,x:field,y:field,turn:rotate},
 sell:{id:positive},
 play:{id:positive,stake:positive},
 hit:{id:positive},
 stand:{id:positive},
 team:{},shift:{}
};
const officePrices={workstation:25000,server:48000};
function decode(command){
 if(!plain(command)||typeof command.kind!=="string"||!Object.hasOwn(schema,command.kind)||!ident(command.requestId)||!revision(command.revision))return null;
 const fields=schema[command.kind],optional=command.kind==="play"?{bet:pick("red","black","even","odd","number"),number:field}:{};
 if(Object.entries(fields).some(([k,fn])=>!Object.hasOwn(command,k)||!fn(command[k])))return null;
 for(const k of Object.keys(command)){
  if(["kind","requestId","revision"].includes(k)||Object.hasOwn(fields,k))continue;
  if(!Object.hasOwn(optional,k)||!optional[k](command[k]))return null;
 }
 if(command.kind==="play"&&(command.bet==="number")!==Object.hasOwn(command,"number"))return null;
 const entries=Object.fromEntries([...Object.keys(fields),...Object.keys(optional)].filter(k=>Object.hasOwn(command,k)).map(k=>[k,command[k]]));
 return {requestId:command.requestId,revision:command.revision,intent:{kind:command.kind,...entries}};
}
const sameIntent=(a,b)=>a&&b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&a[k]===b[k]);
const reject=(reason,view=null)=>({ok:false,reason,view});
const visibleRound=round=>!round?null:{
 station:round.station,kind:round.kind,stake:round.stake,credit:round.credit,result:round.result,
 ...(round.kind==="slot"?{reels:[...round.reels]}:round.kind==="roulette"?{number:round.number,color:round.color}:
  {player:[...round.player],dealer:[...round.dealer]})
};
export function createCasinoPilot(db,{clock=Date.now,random}={}){
 async function read(owner,requestId=null){
  const found=await db.query(`select w.balance,w.revision,w.casino_owned,v.state casino,r.intent,r.result,
   (select coalesce(jsonb_object_agg(i.item,i.quantity),'{}'::jsonb) from ${Q}.office_items i where i.player_id=w.player_id) office_items
   from ${Q}.wallets w left join ${Q}.venues v using (player_id)
   left join ${Q}.receipts r on r.player_id=w.player_id and r.request_id=$2
   where w.player_id=$1`,[owner,requestId]);
  return found.rows[0]??null;
 }
 function view(row,now){
  const base={revision:row.revision,balance:row.balance,casinoOwned:row.casino_owned,officeItems:row.office_items,serverNow:now};
  if(!row.casino_owned)return {...base,casino:null};
  const v=row.casino??createOfficeFixture(now).casino;
  // Never send the shoe (or the hidden dealer card) with a status or receipt.
  const open=v.open?{kind:v.open.kind,station:v.open.station,stake:v.open.stake,
   player:[...v.open.player],dealer:[v.open.dealer[0]]}:null;
  return {...base,casino:{open,layout:v.layout,serial:v.serial,team:v.team,since:v.since,receipt:visibleRound(v.receipt),shift:v.shift}};
 }
 async function load(verifiedOwner){
  if(!ident(verifiedOwner))return reject("auth");
  const row=await read(verifiedOwner),now=clock();
  return row?{ok:true,view:view(row,now)}:reject("auth");
 }
 function receipt(row,decoded,now){
  return sameIntent(row.intent,{revision:decoded.revision,...decoded.intent})?
   {ok:true,replayed:true,receipt:row.result,view:view(row,now)}:reject("request-conflict",view(row,now));
 }
 async function execute(verifiedOwner,command){
  if(!ident(verifiedOwner))return reject("auth");
  const c=decode(command);
  if(!c)return reject("invalid");
  const row=await read(verifiedOwner,c.requestId);
  if(!row)return reject("auth");
  const now=clock(),current=view(row,now);
  if(row.intent)return receipt(row,c,now);
  if(c.revision!==row.revision)return reject("stale",current);
  if(row.revision===2147483647)return reject("revision-limit",current);
  const a=c.intent;
  let nextBalance,nextCasino=row.casino,round=null,asset=null;
  if(a.kind==="buyOffice"){
   const cost=officePrices[a.item];if(row.balance<cost)return reject("unavailable",current);
   nextBalance=row.balance-cost;asset=a.item;
  }else{
   if(!row.casino_owned)return reject("locked",current);
   const v=row.casino??createOfficeFixture(now).casino;
   const mutation=dispatch({office:{balance:row.balance,casinoOwned:true},casino:v},a,now,random);
   if(!mutation.ok)return reject(mutation.reason,current);
   nextBalance=mutation.state.office.balance;nextCasino=mutation.state.casino;
   if(["play","hit","stand"].includes(a.kind)&&!nextCasino.open)round=visibleRound(nextCasino.receipt);
  }
  const result={revision:row.revision+1,kind:a.kind,delta:nextBalance-row.balance,balance:nextBalance,...(round?{round}:{})};
  // Every mutation begins with a compare-and-swap on the same ledger row.
  // Wallet, furniture/round, tower inventory and receipt commit as one unit.
  const stored=await db.transaction(async tx=>{
   const cas=await tx.query(`update ${Q}.wallets set balance=$1, revision=revision+1
    where player_id=$2 and revision=$3 and ($4::boolean=false or casino_owned) returning revision`,
    [nextBalance,verifiedOwner,row.revision,a.kind!=="buyOffice"]);
   if(!cas.rows.length)return false;
   if(a.kind!=="buyOffice")await tx.query(`insert into ${Q}.venues(player_id,state) values ($1,$2::jsonb)
    on conflict(player_id) do update set state=excluded.state`,[verifiedOwner,JSON.stringify(nextCasino)]);
   if(asset)await tx.query(`insert into ${Q}.office_items(player_id,item,quantity) values ($1,$2,1)
    on conflict(player_id,item) do update set quantity=${Q}.office_items.quantity+1`,[verifiedOwner,asset]);
   await tx.query(`insert into ${Q}.receipts values ($1,$2,$3::jsonb,$4::jsonb)`,
    [verifiedOwner,c.requestId,JSON.stringify({revision:c.revision,...a}),JSON.stringify(result)]);
   return true;
  });
  const latest=await read(verifiedOwner,c.requestId);
  if(!latest)return reject("auth");
  if(!stored)return latest.intent?receipt(latest,c,clock()):reject("stale",view(latest,clock()));
  return {ok:true,replayed:false,receipt:result,view:view(latest,clock())};
 }
 return {load,execute};
}
