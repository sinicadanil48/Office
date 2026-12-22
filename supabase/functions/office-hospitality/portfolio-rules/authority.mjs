import {changeHallTheme} from "./hall-themes.mjs";
// Local production-design candidate. The client submits intentions only.
// Authentication, row locks, wallet epoch and durable idempotency receipts must
// be supplied by the production transaction; this pure reducer performs no I/O.
import * as E from './engine.mjs';
import * as C from './contracts.mjs';
export const TICK_MS=50, MAX_ACTIVE_GAP_MS=25000, MIN_TICK_MS=1000, MAX_BALANCE=9000000000000000;
const properties=['cafe','hotel'];
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const room=x=>int(x,0,5),slot=x=>int(x,0,1),type=x=>int(x,0,2),guest=x=>int(x,1,1e9),bool=x=>typeof x==='boolean';
const money=x=>int(x,0,MAX_BALANCE);
const keys={
 open:[],tick:[],close:[],build:['at','type'],move:['from','at'],sell:['at'],hire:['role'],train:['role'],hallTheme:['theme'],
 restock:['item'],wholesale:[],auto:['enabled'],menu:['item'],tariff:['item','direction'],
 eventReserve:['at','package'],eventCancel:[],special:['item'],help:['guest'],extra:['guest'],reserve:['at'],reserveWindow:['at','seconds'],reserveParty:['at','seconds','party'],cancelBooking:['at'],renovate:['at'],
 express:['at'],fit:['at','type'],unfit:['at','slot'],roomStock:['item'],roomAuto:['enabled'],
 equipment:['type','slot'],moveEquipment:['from','slot'],sellEquipment:['slot'],
 lobby:['type','slot'],moveLobby:['from','slot'],sellLobby:['slot'],
 decor:['type','slot'],moveDecor:['from','slot'],sellDecor:['slot'],
 expand:[],admissions:['enabled'],contractTake:['contract'],contractCancel:[],contractClaim:[]
};
function actionOK(a,b){
 if(!a||typeof a.kind!=='string'||!Object.hasOwn(keys,a.kind)||Object.keys(a).length!==keys[a.kind].length+1||!keys[a.kind].every(k=>Object.hasOwn(a,k)))return false;
 switch(a.kind){
  case 'build':return room(a.at)&&type(a.type)
  case 'move':return room(a.from)&&room(a.at)&&a.from!==a.at
  case 'sell':case 'reserve':case 'cancelBooking':case 'renovate':case 'express':return room(a.at)
  case 'eventReserve':return room(a.at)&&slot(a.package)
  case 'reserveParty':return room(a.at)&&[20,40,60].includes(a.seconds)&&[1,2].includes(a.party)
  case 'reserveWindow':return room(a.at)&&[20,40,60].includes(a.seconds)
  case 'hire':case 'train':return type(a.role)
  case 'hallTheme':return type(a.theme)
  case 'restock':case 'menu':return int(a.item,0,3)
  case 'tariff':return int(a.item,0,b.h?2:3)&&[-1,1].includes(a.direction)
  case 'special':return a.item===null||int(a.item,0,3)
  case 'roomStock':return type(a.item)
  case 'help':case 'extra':return guest(a.guest)
  case 'fit':return room(a.at)&&type(a.type)
  case 'unfit':return room(a.at)&&slot(a.slot)
  case 'equipment':case 'decor':return type(a.type)&&slot(a.slot)
  case 'lobby':return slot(a.type)&&slot(a.slot)
  case 'moveEquipment':case 'moveLobby':case 'moveDecor':return slot(a.from)&&slot(a.slot)&&a.from!==a.slot
  case 'sellEquipment':case 'sellLobby':case 'sellDecor':return slot(a.slot)
  case 'auto':case 'roomAuto':case 'admissions':return bool(a.enabled)
  case 'contractTake':return typeof a.contract==='string'&&C.contractCatalog(b).some(t=>t.id===a.contract)
  default:return true
 }
}
function perform(s,b,a){switch(a.kind){
 case 'build':return E.place(s,b,a.at,a.type)
 case 'move':return !!b.rooms[a.from]&&E.place(s,b,a.at,b.rooms[a.from].t,a.from)
 case 'sell':return E.sell(s,b,a.at)
 case 'hire':return E.hire(s,b,a.role)
 case 'train':return E.train(s,b,a.role)
 case 'hallTheme':return changeHallTheme(b,a.theme)
 case 'restock':return !b.h&&E.restock(s,b,a.item)
 case 'wholesale':return !b.h&&E.order(s,b)
 case 'auto':if(b.h)return false;b.auto=a.enabled;return true
 case 'menu':{if(b.h)return false;const prev=b.enabled[a.item];b.enabled[a.item]=!prev;if(!E.products.some((_,i)=>E.menuOK(b,i))){b.enabled[a.item]=prev;return false}if(!b.enabled[a.item]&&b.special===a.item)b.special=null;return true}
 case 'tariff':b.prices[a.item]=Math.max(.8,Math.min(1.5,Math.round((b.prices[a.item]+a.direction*.1)*10)/10));return true
 case 'eventReserve':return !b.h&&E.scheduleCafeEvent(b,a.at,a.package)
 case 'eventCancel':return !b.h&&E.cancelCafeEvent(b)
 case 'special':if(b.h||a.item!==null&&!E.menuOK(b,a.item))return false;b.special=a.item;return true
 case 'help':return E.boost(b,a.guest)
 case 'extra':return E.extra(s,b,a.guest)
 case 'reserve':return b.h&&E.reserve(b,a.at)
 case 'reserveWindow':return b.h&&E.reserve(b,a.at,a.seconds)
 case 'reserveParty':return b.h&&E.reserve(b,a.at,a.seconds,a.party)
 case 'cancelBooking':return b.h&&E.cancel(b,a.at)
 case 'renovate':return b.h&&E.startRenovation(s,b,a.at)
 case 'express':return b.h&&E.express(s,b,a.at)
 case 'fit':return b.h&&E.installRoomFitting(s,b,a.at,a.type)
 case 'unfit':return b.h&&E.removeRoomFitting(s,b,a.at,a.slot)
 case 'roomStock':return b.h&&E.hotelRestock(s,b,a.item)
 case 'roomAuto':if(!b.h)return false;b.roomAuto=a.enabled;return true
 case 'equipment':return !b.h&&E.buyEquipment(s,b,a.type,a.slot)
 case 'moveEquipment':return !b.h&&E.moveEquipment(b,a.from,a.slot)
 case 'sellEquipment':return !b.h&&E.sellEquipment(s,b,a.slot)
 case 'lobby':return b.h&&E.buyLobby(s,b,a.type,a.slot)
 case 'moveLobby':return b.h&&E.moveLobby(b,a.from,a.slot)
 case 'sellLobby':return b.h&&E.sellLobby(s,b,a.slot)
 case 'decor':return E.buyDecor(s,b,a.type,a.slot)
 case 'moveDecor':return E.moveDecor(b,a.from,a.slot)
 case 'sellDecor':return E.sellDecor(s,b,a.slot)
 case 'expand':return E.expand(s,b)
 case 'admissions':b.open=a.enabled;return true
 case 'contractTake':return C.takeContract(b,a.contract)
 case 'contractCancel':return C.cancelContract(b)
 case 'contractClaim':return C.claimContract(s,b)
 default:return false
}}
function advance(state,serverNow){
 const a=state.session;if(!a)return {ticks:0,skipped:false}
 const elapsed=serverNow-a.lastMs;if(elapsed<0)throw Error('clock-regression')
 if(elapsed>MAX_ACTIVE_GAP_MS){a.lastMs=serverNow;a.carryMs=0;return {ticks:0,skipped:true}}
 const total=elapsed+a.carryMs,ticks=Math.floor(total/TICK_MS);
 a.carryMs=total%TICK_MS;a.lastMs=serverNow;
 // One authoritative model and wallet; no untrusted client positions, bills,
 // moods, stock, price totals, guest count or simulation speed.
 const owned=properties.filter(k=>state.owned.includes(k)),wallet={test:false,wallet:state.balance};
 for(let i=0;i<ticks;i++)for(const k of owned)E.step(wallet,state.halls[k],TICK_MS/1000);
 state.balance=wallet.wallet;return {ticks,skipped:false}
}
export function freshAuthority(balance,owned,epoch=0){
 if(!money(balance)||!Array.isArray(owned)||!owned.every(k=>properties.includes(k))||!int(epoch,0,2147483646))throw Error('invalid authoritative identity')
 return {v:1,balance,epoch,revision:0,owned:[...new Set(owned)],halls:{cafe:E.create(false),hotel:E.create(true)},session:null,receipts:{}}
}
const status=(a,property)=>({balance:a.balance,epoch:a.epoch,revision:a.revision,hall:structuredClone(a.halls[property]),session:a.session?.property===property?a.session.frame:null,activeSession:a.session?{property:a.session.property,frame:a.session.frame,lastMs:a.session.lastMs}:null})
export const readStatus=(a,property)=>a.owned.includes(property)?status(a,property):null;
const failed=(a,reason)=>({ok:false,reason,state:a})
const fingerprint=(req)=>JSON.stringify([req.property,req.frame,req.revision,req.epoch,Object.keys(req.action).sort().map(k=>[k,req.action[k]])])
export function command(authority,req,serverNow){
 if(!int(serverNow,0,8e15)||!req||Object.keys(req).length!==6||!uuid(req.requestId)||!uuid(req.frame)||!properties.includes(req.property)||!int(req.revision,0,Number.MAX_SAFE_INTEGER-1)||!int(req.epoch,0,2147483646)||!actionOK(req.action,authority.halls[req.property]))return failed(authority,'invalid')
 if(!authority.owned.includes(req.property))return failed(authority,'locked')
 const key=req.requestId.toLowerCase(),frame=req.frame.toLowerCase(),hash=fingerprint({...req,frame});
 const prior=authority.receipts[key];if(prior)return prior.hash===hash?{ok:true,state:authority,result:{ok:true,...status(authority,req.property),delta:0,earned:0,ticks:0,replayed:true,original:structuredClone(prior.ack)},replayed:true}:failed(authority,'id-conflict')
 if(req.revision!==authority.revision||req.epoch!==authority.epoch)return failed(authority,'stale-wallet')
 const act=req.action.kind,old=authority.session;
 if(act!=='open'&&(!old||old.frame!==frame||old.property!==req.property))return failed(authority,'stale-frame')
 if(old&&serverNow<old.lastMs)return failed(authority,'clock-regression')
 if(act==='tick'&&serverNow-old.lastMs<MIN_TICK_MS)return failed(authority,'cadence')
 const {receipts,...data}=authority,next={...structuredClone(data),receipts:{...receipts}},balanceBefore=next.balance;
 let motion={ticks:0,skipped:false}
 if(act==='open'){
  // New frame supersedes old one. A long interruption never accrues offline service.
  if(next.session)motion=advance(next,serverNow);
  next.session={property:req.property,frame,lastMs:serverNow,carryMs:0};
 }else{
  motion=advance(next,serverNow)
  if(act==='close')next.session=null
  else if(act!=='tick'){
   const b=next.halls[req.property],wallet={test:false,wallet:next.balance};
   if(!perform(wallet,b,req.action))return failed(authority,'unavailable')
   next.balance=wallet.wallet;E.recordMastery(b);C.updateContracts(b)
  }
 }
 if(!money(next.balance))return failed(authority,'wallet-limit')
 const delta=next.balance-balanceBefore,earned=Math.max(0,properties.reduce((sum,k)=>sum+(next.halls[k].rev-authority.halls[k].rev)-(next.halls[k].expenses-authority.halls[k].expenses),0));
 if(delta!==0||earned>0){if(next.epoch>=2147483646)return failed(authority,'wallet-limit');next.epoch++;}
 next.revision++;
 const result={ok:true,...status(next,req.property),delta,earned,ticks:motion.ticks,skippedInactiveGap:motion.skipped}
 next.receipts[key]={hash,ack:{delta,earned,epoch:next.epoch,revision:next.revision,ticks:motion.ticks,skippedInactiveGap:motion.skipped}};
 return {ok:true,state:next,result,replayed:false}
}
// Emulates unrelated authoritative Office earnings. It is not a client command.
export function officeCredit(a,amount){if(!money(amount)||amount===0||!money(a.balance+amount)||a.epoch>=2147483646)throw Error('wallet-limit');return {...a,balance:a.balance+amount,epoch:a.epoch+1}}
