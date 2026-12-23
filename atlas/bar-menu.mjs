import {batch,bone,brass,ink,wood,aqua,coal} from './atelier.mjs?v=ultra8-v9-mobile-safe1';
export const barMenu=Object.freeze({
 water:Object.freeze({name:'Газированная вода',mix:1.75,assist:1.25,sip:1.9}),
 citrus:Object.freeze({name:'Цитрусовый лимонад',mix:2.45,assist:1.75,sip:2.15}),
 coffee:Object.freeze({name:'Кофе',mix:3.1,assist:2.15,sip:2.5})
});
export const drinkType=value=>Object.hasOwn(barMenu,value)?value:'citrus';
export const drinkName=value=>barMenu[drinkType(value)].name;
export const mixTime=(v,helper=false)=>barMenu[drinkType(v)][helper?'assist':'mix'];
export const sipTime=v=>barMenu[drinkType(v)].sip;
// Stable preferences for simulated visitors, with enough variation to give every bar a mixed queue.
export function selectDrink(profile,slot,generation,visits){
 const rotation=(slot+generation*3+visits*5)%4;
 const list=profile==='social'?['citrus','citrus','water','coffee']:profile==='table'?['coffee','water','coffee','citrus']:profile==='slot'?['water','water','citrus','coffee']:['water','citrus','coffee','citrus'];return list[rotation];
}
export function drinkModel(T,value){
 const t=drinkType(value),g=batch(T),{drum:D,box:B,oval:O,arc:A}=g;
 if(t==='coffee'){
  D(0,.067,0,.082,.134,bone,.095,14);D(0,.138,0,.079,.011,wood,.079,14);A(.087,.071,0,.043,.024,bone,-Math.PI/2,Math.PI,true,10);
  O(0,.145,0,.031,.008,.027,0xe5cc92);
 }else if(t==='water'){
  D(0,.10,0,.074,.20,0xaedce5,.070,12);D(0,.204,0,.069,.011,0xe4faf5,.069,14);D(0,.23,0,.039,.043,aqua,.038,10);
  B(0,.10,.071,.11,.08,.008,0xe8f7ed);for(let n=0;n<3;n++)O(.028-n*.015,.13+n*.017,.055,.01,.013,.01,bone);
 }else{
  D(0,.087,0,.073,.174,0xf2bc62,.089,12);D(0,.177,0,.079,.012,0xf9db87,.08,14);
  B(.02,.22,.025,.014,.15,.014,0x88cdb6,.16);D(-.045,.187,.055,.041,.016,0xe9a33b,.041,12);O(-.03,.185,-.028,.027,.015,.022,0xd7e9bc);
 }
 return g.make('drink-'+t);
}
export function drinkTray(T,value){const a=new T.Group(),p=batch(T);p.drum(0,.016,0,.20,.035,ink,.218,16);p.arc(0,.039,0,.20,.018,brass);a.add(p.make('bar serving tray'));const c=drinkModel(T,value);c.position.set(0,.045,0);a.add(c);return a;}
export function drinkTool(T,value){const type=drinkType(value);if(type==='water'||type==='coffee')return drinkModel(T,type);const p=batch(T);p.drum(0,.107,0,.061,.215,0xc0d4db,.069,12);p.drum(0,.229,0,.042,.044,coal,.041,10);return p.make('citrus shaker');}
