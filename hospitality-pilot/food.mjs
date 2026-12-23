import {batch,bone,brass,ink,wood,jade} from './atelier.mjs?v=ultra8-v9-mobile-safe1'
// The same item geometry is used on the counter, in a tray and on the table.
export function dish(T,type,{saucer=true}={}){
 const root=new T.Group(),base=batch(T),body=batch(T),{drum:D,box:B,oval:O,arc:A}=body
 if(saucer)base.drum(0,.026,0,type<2?.166:.216,.052,bone,undefined,16)
 if(type<2){
  const r=type===0?.080:.104,h=type===0?.115:.175
  D(0,.06+h/2,0,r,h,type===0?0xffe6c6:0xd9dfd9,r*1.1,14)
  D(0,.06+h,0,r*.91,.012,type===0?wood:0xb78955,undefined,16)
  A(r*.92,.06+h*.56,0,r*.42,.023,bone,-Math.PI/2,Math.PI,true,10)
  if(type===1){O(0,.06+h+.009,.012,.05,.009,.038,bone);O(.04,.06+h+.009,-.018,.024,.009,.03,bone)}
 }else if(type===2){
  for(let n=0;n<3;n++)D(0,.07+n*.045,0,.137,.045,n===2?0xd89a4a:0xbf783e,.142,14)
  D(0,.186,0,.09,.013,0x985223,undefined,14);B(.02,.208,0,.055,.025,.048,0xffd26e,.4)
  for(const [x,z] of [[-.075,-.04],[.06,-.07],[-.045,.07]])O(x,.212,z,.024,.025,.024,0x983f5b)
 }else{
  B(-.07,.095,-.07,.175,.07,.155,0x9b5431,.1);B(-.07,.141,-.07,.145,.025,.13,0xe3af63,.1)
  O(.078,.095,.007,.094,.035,.075,bone);O(.083,.126,.005,.041,.022,.041,0xe8a329)
  for(let k=0;k<4;k++)O(-.03+k*.035,.105,.115,.04,.035,.026,k%2?0x7dba58:jade)
  O(.09,.11,-.11,.03,.032,.03,0xe06949)
 }
 if(saucer)root.add(base.make('dish-base-'+type));const item=body.make('food-'+type);root.add(item);root.userData.item=item;return root
}
export function utensil(T){const p=batch(T);p.box(0,.11,0,.025,.21,.023,brass);p.box(0,.225,0,.065,.037,.021,brass);for(let n=-1;n<=1;n++)p.box(n*.024,.266,0,.012,.07,.012,brass);return p.make('fork')}
export function tray(T,first,second,extra){
 const g=new T.Group(),p=batch(T);p.drum(0,.022,0,.285,.044,ink,.29,18);p.arc(0,.046,0,.275,.025,brass);g.add(p.make('serving-tray'))
 const types=[first,second,extra].filter(n=>Number.isInteger(n)),positions=types.length===3?[[-.11,-.06],[.11,-.06],[0,.14]]:types.length===2?[[-.12,0],[.13,0]]:[[0,0]]
 types.forEach((v,i)=>{const a=dish(T,v);a.scale.setScalar(types.length===3?.45:types.length===2?.56:.85);a.position.set(positions[i][0],.048,positions[i][1]);g.add(a)});return g
}
// Held prop and tabletop visibility use one time function, including different
// rhythms for a companion, so a coffee cup is never drawn twice during a sip.
export function mealAction(type,remaining,companion=false){
 if(!Number.isInteger(type)||type<0||type>3)return null
 const elapsed=Math.max(0,Math.min(13,13-(Number(remaining)||0))),cycle=(elapsed+(companion?.85:0))%4.15
 const hand=cycle>=.65&&cycle<=2.7,amount=hand?Math.sin(Math.PI*(cycle-.65)/2.05):0
 return {type,drink:type<2,hand,amount,elapsed,meal:true}
}
