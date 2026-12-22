import {portfolioIncomeStatus} from "./income-window.mjs";
import {command,readStatus} from './authority.mjs';
import {spendableOfficeBalance} from './wallet-adapter.mjs';
// Trust boundary: uid comes only from the already-verified Telegram Edge
// identity. This function accepts no user ID inside the client request.
// Repository methods are called by an authenticated service role only.
export async function executeHospitality(repo,uid,request){
 if(typeof uid!=='string'||!uid||!request||typeof request!=='object'||typeof request.requestId!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(request.requestId))return {ok:false,reason:'invalid'}
 let [s,previous]=await Promise.all([repo.status(uid),repo.receipt(uid,request.requestId)]);
 // A receipt racing a status read must never be returned with an older revision.
 if(s?.authority&&previous?.ack?.revision>s.authority.revision)s=await repo.status(uid);
 if(!s?.enabled||!s.authority)return {ok:false,reason:'disabled'}
 const {serverNow,...snapshot}=s.authority;const mainBalance=snapshot.balance;
 try{snapshot.balance=spendableOfficeBalance(mainBalance)}catch{return {ok:false,reason:'invalid-wallet'}}
 if(!snapshot.owned?.includes(request.property))return {ok:false,reason:'locked'}
 // Compact tombstone lookup. A replay includes the original ack but never a
 // usable money delta twice; the current authoritative state is returned.
 if(previous)snapshot.receipts={[request.requestId.toLowerCase()]:previous};else snapshot.receipts={};
 const computed=command(snapshot,request,serverNow);
 if(!computed.ok)return {ok:false,reason:computed.reason,...(computed.reason==='stale-wallet'?{...readStatus(snapshot,request.property),mainBalance}:{})}
 if(computed.replayed)return {...computed.result,mainBalance,portfolioIncome:portfolioIncomeStatus(snapshot)}
 const {receipts,...next}=computed.state;
 const tombstone=receipts[request.requestId.toLowerCase()];
 // Atomic commit in production: shared Office advisory lock, player row, hall
 // row, exact revision + wallet epoch, verified server clock, unique receipt.
 // If a concurrent call won, return stale-wallet or the previously committed
 // receipt, never retry against a newly read balance with the old intention.
 const committed=await repo.commit(uid,{
  requestId:request.requestId.toLowerCase(),
  expectedRevision:snapshot.revision,expectedEpoch:snapshot.epoch,
  serverNow,property:request.property,next,tombstone
 });
 if(committed?.ok){if(committed.replayed){const latest=await repo.status(uid);return {...committed,portfolioIncome:latest?.authority?portfolioIncomeStatus(latest.authority):undefined}}return {...committed,portfolioIncome:portfolioIncomeStatus(next)}}
 return committed;
}
