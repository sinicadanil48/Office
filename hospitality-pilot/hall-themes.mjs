// Fixed cosmetic palettes. They never influence room geometry, guest
// demand, payment, stock or employee efficiency. Classic is unchanged.
export const hallThemes={
 cafe:[
 {name:['Классика','Класика'],level:1,wall:0x638d76,floor:[0xb88b60,0xd1ae80,0xc39c73],trim:0xc2a06b,counter:0x98603f},
 {name:['Сканди','Сканді'],level:2,wall:0x7d9e91,floor:[0xc4bda9,0xded7c7,0xd4cbb6],trim:0xb6c1bc,counter:0x94684c},
 {name:['Вечер','Вечір'],level:3,wall:0x283b61,floor:[0x71546c,0x806076,0x795973],trim:0xe0b66e,counter:0x4d7186}],
 hotel:[
 {name:['Классика','Класика'],level:1,wall:0x57736a,floor:[0xc3b7a3,0xe6ded0],trim:0xd9b47a,counter:0x786052},
 {name:['Светлый лофт','Світлий лофт'],level:2,wall:0x697b87,floor:[0xd5dfe0,0xc0ced2],trim:0xb4d0d9,counter:0x60727d},
 {name:['Гранд','Гранд'],level:3,wall:0x53263f,floor:[0xb79a83,0xd3b9a0],trim:0xe9bb70,counter:0x814453}]
};
export const hallThemeId=b=>Number.isInteger(b?.hallTheme)&&b.hallTheme>=0&&b.hallTheme<3?b.hallTheme:0;
export const hallThemeStatus=(b,i)=>{const a=hallThemes[b.h?'hotel':'cafe'][i];return a?{...a,index:i,selected:hallThemeId(b)===i,allowed:b.level>=a.level}:null};
export function changeHallTheme(b,i){
 if(!Number.isInteger(i)||i<0||i>2||!hallThemeStatus(b,i)?.allowed)return false;
 b.hallTheme=i;return true;
}
