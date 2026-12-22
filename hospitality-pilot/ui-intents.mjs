import {contractCatalog} from './contracts.mjs';
export const viewActions=new Set(['center','bookwindow','bookingparty','eventpackage','fitremove','decorselect','decormanage','decorsale','lobbyselect','lobbymanage','lobbysale','eqselect','eqmanage','eqsale','buy','move','sale','cancel','pin','slot']);
// A button maps to a small intent, never a requested amount, price, player
// identity, stock total, guest position or simulation time.
export function intentFor(a,i,{b,h,tab,detail,placing,fitSelected,bookingWindow,bookingParty=1,cafeEventPackage}){
 switch(a){
  case 'open':return {kind:'admissions',enabled:!b.open}
  case 'contracttake':return {kind:'contractTake',contract:contractCatalog(b)[i]?.id}
  case 'contractcancel':return {kind:'contractCancel'}
  case 'contractclaim':return {kind:'contractClaim'}
  case 'eventbook':return !h?{kind:'eventReserve',at:i,package:cafeEventPackage}:null
  case 'eventcancel':return !h?{kind:'eventCancel'}:null
  case 'reserve':return h?(bookingParty===2?{kind:'reserveParty',at:i,seconds:bookingWindow,party:2}:{kind:'reserveWindow',at:i,seconds:bookingWindow}):null
  case 'renovate':return h?{kind:'renovate',at:i}:null
  case 'fit':return h&&tab==='slot'?{kind:'fit',at:detail,type:i}:null
  case 'fitconfirm':return h&&tab==='fitSale'?{kind:'unfit',at:detail,slot:fitSelected}:null
  case 'cancelbook':return h?{kind:'cancelBooking',at:i}:null
  case 'special':return !h?{kind:'special',item:b.special===i?null:i}:null
  case 'wholesale':return !h?{kind:'wholesale'}:null
  case 'train':return {kind:'train',role:i}
  case 'halltheme':return {kind:'hallTheme',theme:i}
  case 'express':return h?{kind:'express',at:i}:null
  case 'extra':case 'help':return {kind:a,guest:i}
  case 'expand':return {kind:'expand'}
  case 'hire':return {kind:'hire',role:i}
  case 'roomstock':return h?{kind:'roomStock',item:i}:null
  case 'roomauto':return h?{kind:'roomAuto',enabled:b.roomAuto===false}:null
  case 'stock':return !h?{kind:'restock',item:i}:null
  case 'auto':return !h?{kind:'auto',enabled:!b.auto}:null
  case 'more':case 'less':return {kind:'tariff',item:i,direction:a==='more'?1:-1}
  case 'menu':return !h?{kind:'menu',item:i}:null
  case 'decorplace':return tab==='decorselect'?{kind:'decor',type:detail,slot:i}:null
  case 'decormove':return tab==='decor'?{kind:'moveDecor',from:detail,slot:1-detail}:null
  case 'decorsell':return tab==='decorsale'?{kind:'sellDecor',slot:detail}:null
  case 'lobbyplace':return h&&tab==='lobbyselect'?{kind:'lobby',type:detail,slot:i}:null
  case 'lobbymove':return h&&tab==='lobby'?{kind:'moveLobby',from:detail,slot:1-detail}:null
  case 'lobbysell':return h&&tab==='lobbysale'?{kind:'sellLobby',slot:detail}:null
  case 'eqplace':return !h&&tab==='equipselect'?{kind:'equipment',type:detail,slot:i}:null
  case 'eqmove':return !h&&tab==='equipment'?{kind:'moveEquipment',from:detail,slot:1-detail}:null
  case 'eqsell':return !h&&tab==='equipsale'?{kind:'sellEquipment',slot:detail}:null
  case 'sell':return tab==='sale'?{kind:'sell',at:detail}:null
  case 'place':return placing&&placing.i!=null?(placing.from>=0?{kind:'move',from:placing.from,at:placing.i}:{kind:'build',at:placing.i,type:placing.t}):null
  default:return null
 }
}
