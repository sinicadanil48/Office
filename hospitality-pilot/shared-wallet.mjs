// A private, disconnected test wallet. No Office identity, network or production save.
export const SHARED_SEED=12000000;
const propertyPrices={cafe:250000,hotel:900000,casino:3000000};
const emptyLedger=opening=>({version:1,opening,passive:0,shift:0,sales:0,capital:0,repairs:0,other:0});
export const sharedState=(fresh)=>({...fresh(false),wallet:SHARED_SEED,atlas:null,ledger:emptyLedger(0),sharedVersion:1});
export const validSharedAtlas=a=>a==null||Array.isArray(a.layout)&&a.layout.length<=38&&Number.isSafeInteger(a.serial)&&a.serial>=0&&Number.isSafeInteger(a.since)&&Number.isSafeInteger(a.team)&&a.team>=0&&a.team<=3&&a.layout.every(o=>o&&Number.isSafeInteger(o.id)&&o.id>0&&o.id<=a.serial&&['slot','roulette','blackjack','poker','bar','desk','seat'].includes(o.type)&&[o.x,o.y,o.turn].every(Number.isSafeInteger));
function business(b){return {revenue:b?.rev||0,expenses:b?.expenses||0,capital:b?.costs||0,net:(b?.rev||0)-(b?.expenses||0)}}
function basis(current){
 const propertyCost=current.owned.reduce((sum,o)=>sum+(propertyPrices[o.id]||0),0),cafe=business(current.cafe),hotel=business(current.hotel);
 return {propertyCost,cafe,hotel,withoutAtlas:SHARED_SEED-propertyCost+cafe.net+hotel.net-cafe.capital-hotel.capital};
}
function validLedger(l){return l?.version===1&&['opening','passive','shift','sales','capital','repairs','other'].every(k=>Number.isFinite(l[k]))&&['passive','shift','sales','capital','repairs'].every(k=>l[k]>=0)}
export function ledgerFor(current){
 if(validLedger(current.ledger))return current.ledger;
 // A legacy preview can show the exact opening delta but cannot reconstruct
 // earlier categories. This captures only the net difference, never guesses.
 return emptyLedger(current.wallet-basis(current).withoutAtlas)
}
export function ensureLedger(current){current.ledger=ledgerFor(current);return current}
function record(current,delta,reason){
 const l={...ledgerFor(current)};if(!delta)return l;
 if(reason==='passive'&&delta>0)l.passive+=delta;
 else if(reason==='operate-finish'&&delta>0)l.shift+=delta;
 else if(reason==='sell'&&delta>0)l.sales+=delta;
 else if(['build','team','guard','train'].includes(reason)&&delta<0)l.capital-=delta;
 else if(reason==='repair'&&delta<0)l.repairs-=delta;
 else l.other+=delta;return l
}
export function sharedFinance(current){
 const base=basis(current),ledger=ledgerFor(current),atlasNet=ledger.opening+ledger.passive+ledger.shift+ledger.sales-ledger.capital-ledger.repairs+ledger.other;
 const expected=base.withoutAtlas+atlasNet;return {...base,ledger,atlasNet,expected,discrepancy:current.wallet-expected};
}
export function creditSharedPassive(current,amount){
 if(!Number.isFinite(amount)||amount<0)return null;const wallet=Math.min(9e15,current.wallet+amount),delta=wallet-current.wallet;
 return {...current,wallet,ledger:record(current,delta,'passive')}
}
export function atlasSnapshot(current,initial){
 return {office:{balance:Math.floor(current.wallet),casinoOwned:current.owned.some(o=>o.id==='casino')},casino:structuredClone(current.atlas??initial)}
}
export function atlasCommit(current,before,next,reason){
 if(!Number.isSafeInteger(before)||before!==Math.floor(current.wallet)||!current.owned.some(o=>o.id==='casino')||!Number.isSafeInteger(next?.office?.balance)||next.office.balance<0||next.office.balance>9e15||!validSharedAtlas(next.casino)||!next.casino)return null;
 const result=structuredClone(current),delta=next.office.balance-before;result.wallet+=delta;result.atlas=structuredClone(next.casino);result.ledger=record(current,delta,reason);return result
}
