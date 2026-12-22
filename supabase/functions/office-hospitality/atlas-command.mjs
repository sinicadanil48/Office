import {courses} from "./atlas-rules/training.mjs";
import {dispatch,emptyHall,catalog,fits} from './atlas-rules/rules.mjs';
import {stationIncome} from './atlas-rules/passive-income.mjs';
export const PROPERTY_PRICE=3_000_000,MAX_SHIFT_REWARD=40_000,MAX_BALANCE=9_000_000_000_000_000;
const LEGACY_STATION_RATES=Object.freeze({slot:4,blackjack:9,roulette:11,poker:15});
const own=(o,k)=>Object.hasOwn(o,k),int=Number.isSafeInteger;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function normalizeAction(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const {kind}=input;
 if(kind==='property-buy'||kind==='guard'||kind==='team'||kind==='operate-finish'||kind==='repair-finish')return Object.keys(input).length===1?{kind}:null;
 if(kind==='build'||kind==='move'){
  const keys=kind==='build'?['kind','type','x','y','turn']:['kind','id','x','y','turn'];
  if(Object.keys(input).length!==keys.length||keys.some(k=>!own(input,k))||![input.x,input.y,input.turn].every(int)||input.x<0||input.x>11||input.y<0||input.y>8||input.turn<0||input.turn>3)return null;
  if(kind==='build'&&!own(catalog,input.type)||kind==='move'&&(!int(input.id)||input.id<=0))return null;
  return Object.fromEntries(keys.map(k=>[k,input[k]]));
 }
 if(kind==='theme')return Object.keys(input).length===2&&['classic','ruby','midnight'].includes(input.theme)?{kind,theme:input.theme}:null;
 if(kind==='train')return Object.keys(input).length===2&&typeof input.course==='string'&&Object.hasOwn(courses,input.course)?{kind,course:input.course}:null;
 if(kind==='admissions')return Object.keys(input).length===2&&typeof input.open==='boolean'?{kind,open:input.open}:null;
 if(kind==='repair')return Object.keys(input).length===2&&int(input.id)&&input.id>0?{kind,id:input.id}:null;
 if(kind==='sell')return Object.keys(input).length===2&&int(input.id)&&input.id>0?{kind,id:input.id}:null;
 if(kind==='operate-start')return Object.keys(input).length===2&&['regular','tables','bar','reception'].includes(input.mode)?{kind,mode:input.mode}:null;
 if(kind==='operate-choice')return Object.keys(input).length===2&&['space','lounge','counter','floor','welcome','drinks'].includes(input.choice)?{kind,choice:input.choice}:null;
 return null;
}
export function validateHall(c){
 if(c===null)return null;
 if(!c||!Array.isArray(c.layout)||c.layout.length>38||!int(c.serial)||c.serial<0||!int(c.team)||c.team<0||c.team>3||!int(c.since)||c.since<0||c.testPurchases===true||c.open!==null||c.receipt!==null)throw Error('Invalid Atlas state');
 const ids=new Set();
 for(const o of c.layout){
  if(!o||!own(catalog,o.type)||!int(o.id)||o.id<1||o.id>c.serial||ids.has(o.id)||o.testGranted||o.paid!==true||!int(o.paidCost)||o.paidCost<0||o.paidCost>catalog[o.type].cost||!fits(c.layout,o))throw Error('Invalid Atlas layout');
  ids.add(o.id);
 }
 if(JSON.stringify(c).length>100000)throw Error('Atlas state too large');
 return c;
}
export async function executeAtlasCommand(repo,uid,body){
 const action=normalizeAction(body?.operation),requestId=body?.requestId,epoch=body?.saveEpoch,revision=body?.revision;
 if(!action||typeof requestId!=='string'||!uuid.test(requestId)||!int(epoch)||epoch<0||epoch>2147483647||!int(revision)||revision<0||revision>2147483647)return {ok:false,reason:'invalid'};
 const receipt=await repo.receipt(uid,requestId,action);
 if(receipt)return receipt;
 const snapshot=await repo.status(uid);
 if(!snapshot?.enabled)return {ok:false,reason:'disabled'};
 if(snapshot.saveEpoch!==epoch||snapshot.revision!==revision)return {ok:false,reason:'stale-wallet'};
 const balance=Number(snapshot.mainBalance),now=Number(snapshot.serverNow);
 if(!int(balance)||balance<0||balance>MAX_BALANCE||!int(now)||now<1)return {ok:false,reason:'invalid-wallet'};
 let hall=validateHall(snapshot.hall),delta=0;
 if(action.kind==='property-buy'){
  if(snapshot.purchasedAt!=null)return {ok:false,reason:'already-owned'};
  if(balance<PROPERTY_PRICE)return {ok:false,reason:'insufficient-funds'};
  delta=-PROPERTY_PRICE;
 }else{
  if(snapshot.purchasedAt==null)return {ok:false,reason:'locked'};
  const result=dispatch({office:{balance,casinoOwned:true},casino:hall??emptyHall(now)},action,now,undefined,{customStakes:false,activeShifts:true,allowTestPurchases:false,maintenanceEnabled:true,stagedRepairs:true,admissionsEnabled:true,trainingEnabled:true,themeEnabled:true});
  if(!result.ok)return result;
  hall=validateHall(result.state.casino);delta=result.state.office.balance-balance;
 }
 if(!int(delta)||balance+delta<0||balance+delta>MAX_BALANCE||action.kind==="operate-finish"&&(delta<0||delta>MAX_SHIFT_REWARD))return {ok:false,reason:'invalid-wallet'};
 return repo.commit(uid,requestId,action,epoch,revision,now,hall,delta);
}

export async function executeAtlasPassive(repo,uid,body){
 const {requestId,frameId,saveEpoch,revision}=body??{};
 if(typeof requestId!=="string"||!uuid.test(requestId)||typeof frameId!=="string"||!uuid.test(frameId)||
    !int(saveEpoch)||saveEpoch<0||saveEpoch>2147483647||!int(revision)||revision<0||revision>2147483647)
  return {ok:false,reason:"invalid"};
 // Canonicalize UUID so SQL replay comparison never depends on caller case.
 const action={kind:"passive-tick",frameId:frameId.toLowerCase()};
 const receipt=await repo.receipt(uid,requestId,action);
 if(receipt)return receipt;
 const snapshot=await repo.status(uid);
 if(!snapshot?.enabled||snapshot.purchasedAt==null)return {ok:false,reason:"locked"};
 if(snapshot.saveEpoch!==saveEpoch||snapshot.revision!==revision)return {ok:false,reason:"stale-wallet"};
 const hall=validateHall(snapshot.hall),stations=stationIncome(hall);
 const rate=body.rateVersion===2?stations.rate:Math.min(72,(hall?.layout??[]).reduce((sum,item)=>sum+(stations.byId[item.id]>0?(LEGACY_STATION_RATES[item.type]??0):0),0));
 // SQL computes elapsed wall time and credits under the shared wallet lock.
 return repo.passive(uid,requestId,action.frameId,saveEpoch,revision,rate);
}
