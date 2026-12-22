import {developmentProgress} from './economy.mjs';
// Optional staffing qualifications in the detached playtest. These never
// change personal play, the result of NPC rounds, or passive apparatus income.
export const courses=Object.freeze({
 bar:Object.freeze({title:'Школа бара',price:180000,shifts:6,effect:'Напитки готовятся на 20% быстрее; до одного дополнительного заказа за смену.',required:'Работающий бар и официант'}),
 welcome:Object.freeze({title:'Гостеприимство',price:150000,shifts:10,effect:'Гости ждут чуть дольше; ещё один посетитель на входе и одно место обслуживания при выборе зала.',required:'Работающая стойка встречи и официант'}),
 guard:Object.freeze({title:'Спокойное урегулирование',price:100000,shifts:12,effect:'Охрана быстрее успокаивает посетителя перед сопровождением.',required:'Охранник на рабочем посту'})
});
const qualified=(c,key)=>c.trainingVersion===1&&c.training?.[key]===true;
export const activeTraining=(c,k)=>({bar:qualified(c,'bar')&&k.bar>0&&(k.staffOnDuty??k.staff)>0,welcome:qualified(c,'welcome')&&k.desks>0&&(k.staffOnDuty??k.staff)>0,guard:qualified(c,'guard')&&k.guardOnDuty===true});
export function courseStatus(c,k,key){
 const course=courses[key];if(!course)return null;
 const trained=qualified(c,key),completed=developmentProgress(c).completed;
 const work=key==='bar'?k.bar>0&&(k.staffOnDuty??k.staff)>0:key==='welcome'?k.desks>0&&(k.staffOnDuty??k.staff)>0:k.guardOnDuty===true;
 return {key,...course,trailing:Math.max(0,course.shifts-completed),trained,work,active:trained&&work,allowed:!trained&&work&&completed>=course.shifts};
}
