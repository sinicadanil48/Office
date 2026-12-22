// Management economics only. NPC game outcomes never affect these values.
export const ECONOMY_VERSION=2;
export const MAX_SHIFT_NET=40000;
export const BASE_SHIFT_COST=1500,WAITER_SHIFT_COST=1200,GUARD_SHIFT_COST=1000;
export const objectPrices=Object.freeze({slot:350000,seat:250000,desk:450000,bar:900000,blackjack:1500000,roulette:1800000,poker:2400000});
export const legacyPrices=Object.freeze({slot:28000,seat:8000,desk:12000,bar:38000,blackjack:54000,roulette:66000,poker:72000});
export const waiterPrices=Object.freeze([350000,550000,800000]);
export const waiterPrice=staff=>waiterPrices[staff]??Infinity;
export const guardPrice=600000;
export const shiftDurations=Object.freeze({regular:180000,tables:240000,bar:240000,reception:300000});
export const qualityCoverage=65;
export const developmentStages=Object.freeze([
 {title:"Стартовый зал",completed:0,quality:0,limits:{slot:2,seat:2,desk:1,bar:0,blackjack:0,roulette:0,poker:0,team:0,guard:0}},
 {title:"Гостеприимство",completed:3,quality:2,limits:{slot:3,seat:3,desk:1,bar:1,blackjack:0,roulette:0,poker:0,team:1,guard:0}},
 {title:"Клуб",completed:8,quality:5,limits:{slot:3,seat:3,desk:2,bar:1,blackjack:1,roulette:0,poker:0,team:2,guard:1}},
 {title:"Премиум-зал",completed:16,quality:10,limits:{slot:4,seat:4,desk:2,bar:2,blackjack:2,roulette:1,poker:0,team:3,guard:1}},
 {title:"Гранд-зал",completed:28,quality:18,limits:{slot:4,seat:4,desk:2,bar:2,blackjack:2,roulette:2,poker:1,team:3,guard:1}},
 {title:"Коллекция Атласа",completed:45,quality:30,limits:{slot:5,seat:5,desk:3,bar:2,blackjack:2,roulette:2,poker:2,team:3,guard:1}}
].map(x=>Object.freeze({...x,limits:Object.freeze(x.limits)})));
const safe=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function economyQuality(operations){
 const o=operations;
 return !!o&&Number.isSafeInteger(o.demand)&&o.demand>0&&[o.played,o.drinks,o.cared].every(n=>Number.isSafeInteger(n)&&n>=0)&&
 (o.played+o.drinks+o.cared)<=o.demand&&(o.played+o.drinks+o.cared)*100>=o.demand*qualityCoverage;
}
export function developmentProgress(c){
 const record=c.development?.version===ECONOMY_VERSION?c.development:null;
 const completed=safe(record?.completed),quality=Math.min(completed,safe(record?.quality));
 const rank=developmentStages.findLastIndex(s=>completed>=s.completed&&quality>=s.quality);
 return {version:ECONOMY_VERSION,completed,quality,rank,stage:developmentStages[rank],next:developmentStages[rank+1]??null};
}
export function recordDevelopment(c,operations){
 const p=developmentProgress(c);
 c.development={version:ECONOMY_VERSION,completed:Math.min(Number.MAX_SAFE_INTEGER,p.completed+1),quality:Math.min(Number.MAX_SAFE_INTEGER,p.quality+Number(economyQuality(operations)))};
}
export function purchaseGate(c,type){
 const p=developmentProgress(c),count=type==="team"?c.team:type==="guard"?Number(Boolean(c.guard)):c.layout.filter(o=>o.type===type).length;
 if(count<p.stage.limits[type])return {allowed:true};
 const unlock=developmentStages.slice(p.rank+1).find(s=>count<s.limits[type]);
 return {allowed:false,unlock,reason:unlock?"Открытие: "+unlock.completed+" смен / "+unlock.quality+" качественных":"Лимит этой категории достигнут"};
}
export function resaleValue(item){
 // A legacy low-price item can never be sold for more than its historical purchase.
 const price=Number.isSafeInteger(item.paidCost)&&item.paidCost>=0?Math.min(item.paidCost,objectPrices[item.type]):legacyPrices[item.type];
 return item.paid&&!item.testGranted?Math.floor(price*.5):0;
}
