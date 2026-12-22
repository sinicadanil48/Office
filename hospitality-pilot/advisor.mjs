import {capacity,decor,cafeEquipment,businessMastery,trainingStatus,hotelLobby,roomUpgradeLevel} from './engine.mjs?v=41';
import {diagnosticView} from './diagnostics.mjs?v=41';
// A single actionable suggestion; not a new progression requirement or an
// automatic command. Its evidence is observed service or actual goal state.
const roles={barista:0,cook:1,waiter:2,reception:0,cleaning:1,maid:1,porter:2};
const priceReasons=['queue','seats','rooms','reception','waiter','barista','cook','porter','maid'];
export function serviceAdvice(b){
 const rooms=b.rooms.filter(Boolean),d=diagnosticView(b),mastery=businessMastery(b),missing=mastery.goals.filter(x=>!x.done);
 if(!rooms.length)return {key:'first',action:'shop'};
 if(d.sample>=5&&d.mean>=1&&d.top.length){
  const [why,seconds]=d.top[0],base={why,seconds,sample:d.sample},role=roles[why];
  if(why==='stock'||why==='menu'||why==='amenityStock')return {...base,key:why,action:'prices'};
  if(why==='booking')return {...base,key:'booking',action:'prices'};
  if(why==='renovation')return {...base,key:'renovation',action:null};
  if(why==='double'&&!rooms.some(r=>r.t>=1))return {...base,key:'double',action:'shop'};
  if(['seats','rooms','double'].includes(why)&&rooms.length<capacity(b))return {...base,key:'capacity',action:'shop'};
  if(role!=null){
   const count=b.crew.filter(w=>w.j===role).length;
   if(count<2)return {...base,key:'hire',role,action:'crew'};
   if(trainingStatus(b,role).allowed)return {...base,key:'training',role,action:'crew'};
   if(!b.h&&role<2&&!cafeEquipment(b).some(o=>o?.t===role))return {...base,key:'equipment',action:'shop'};
  }
  if(priceReasons.includes(why)&&b.prices.some(p=>p<1.4))return {...base,key:'price',action:'prices'};
  if(b.h&&why==='cleaning'&&rooms.some(r=>r.dirty))return {...base,key:'clean',action:'prices'};
 }
 const reputation=missing.find(g=>g.key==='rep');
 if(reputation&&b.rep<reputation.target){
  const count=decor(b).filter(Boolean).length;
  if(count<2)return {key:'decor',action:'shop',target:reputation.target};
  if(b.h&&rooms.some(r=>!roomUpgradeLevel(r)))return {key:'renovate',action:'shop',target:reputation.target};
  if(!b.h&&b.prices.some(p=>p<1.4))return {key:'priceRep',action:'prices',target:reputation.target};
  return {key:'assist',action:'guests',target:reputation.target};
 }
 if(d.sample>=5&&d.mean<1)return {key:'fine',action:null,sample:d.sample};
 return null;
}
