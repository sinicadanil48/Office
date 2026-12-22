import {developmentProgress} from "./economy.mjs";
const palette=(walls,tiles,runner)=>Object.freeze({walls:Object.freeze(walls),tiles:Object.freeze(tiles),runner:Object.freeze(runner)});
export const themes=Object.freeze({
 classic:Object.freeze({id:"classic",title:"Классический Атлас",rank:0,colors:["#143237","#68283b","#e5a655"],palette:palette({}, {}, {})}),
 ruby:Object.freeze({id:"ruby",title:"Рубиновый салон",rank:1,colors:["#573044","#3e2530","#e5a655"],palette:palette({
  0x143237:0x50283b,0x23484a:0x743c55,0x2b1f26:0x35232d,0x13292e:0x321f2a,0x254244:0x623648,0x35575a:0x854d61,0x406566:0x9a6074,0x301e36:0x38212a
 },{"#191d25":"#251c26","#343a42":"#40303d","#30353e":"#372934","#142c31":"#472637","#1b3c3b":"#69354d"},{"#331e29":"#291720","#602b3c":"#77394b","#68283b":"#91415b"})}),
 midnight:Object.freeze({id:"midnight",title:"Ночной синий",rank:3,colors:["#18334f","#264a73","#e5a655"],palette:palette({
  0x143237:0x172b47,0x23484a:0x284970,0x2b1f26:0x202c40,0x13292e:0x122139,0x254244:0x244065,0x35575a:0x43688a,0x406566:0x51749c,0x301e36:0x1d2b45
 },{"#191d25":"#182335","#343a42":"#314050","#30353e":"#293748","#142c31":"#182c49","#1b3c3b":"#23426a"},{"#331e29":"#16273d","#602b3c":"#214669","#68283b":"#2d5882"})})
});
export const themeId=c=>Object.hasOwn(themes,c?.theme)&&developmentProgress(c).rank>=themes[c.theme].rank?c.theme:"classic";
export function themeStatus(c,id){const t=themes[id];if(!Object.hasOwn(themes,id))return null;const p=developmentProgress(c);return {...t,allowed:p.rank>=t.rank,selected:themeId(c)===id};}
