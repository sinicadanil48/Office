const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),vm=require("node:vm");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
const ctx=vm.createContext({});
const planning=vm.runInContext(fs.readFileSync(require.resolve("../office-scene-planning.js"),"utf8")+"; OfficePlanning;",ctx);
test("sympathy is for mixed pairs; work friendship and conflict are unchanged for every pair",()=>{
 for(const a of ["male","female"])for(const b of ["male","female"]){
  const allowed=planning.allowsSympathy(a,b);
  assert.equal(allowed,a!==b);
  assert.equal(planning.relation(7,allowed),a!==b?"Симпатия":"Хорошие отношения");
  assert.equal(planning.relation(28,allowed),"Дружба");
  assert.equal(planning.relation(0,allowed),"Знакомство");
  assert.equal(planning.relation(-8,allowed),"Конфликт");
  assert.equal(planning.relationMark(30,allowed),a!==b?"♥":"☺");
  assert.equal(planning.relationMark(-7,allowed),"!");
 }
 assert.equal(planning.allowsSympathy("","male"),false);
 assert.equal(planning.relation(7),"Хорошие отношения");
});
test("generated employees keep the exact saved name mapping and a stable identity",()=>{
 const names=["Алиса","Марк","Саша","Илья","Арина","Лев","Ника","Мира","Данил","Кира","Тимур","София","Яна","Лука","Вера","Максим","Дарья","Антон","Лена","Никита"];
 for(let i=0;i<80;i++){
  const key="old-placement-"+i+"-0";
  let hash=0;for(const c of key)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
  const item=planning.identity(key);
  assert.equal(item.name,names[hash%names.length]);
  assert.match(item.gender,/^(male|female)$/);
  assert.equal(planning.identity(key).gender,item.gender);
 }
});
test("colleague report shows neutral same-gender status and never displays the heart for that pair",()=>{
 const a={id:"a",gender:"female",name:"Алиса"},b={id:"b",gender:"female",name:"Вера"},c={id:"c",gender:"male",name:"Марк"};
 const marks=[];
 const start=html.indexOf("function officeActorIdentity("),end=html.indexOf("function pickOfficeActor(",start);
 const r=html.indexOf("function employeeRelations("),e=html.indexOf("function showPerson(",r);
 const employeeRelations=vm.runInNewContext(html.slice(start,end)+html.slice(r,e)+";employeeRelations;",{
  state:{layout:[a,b,c]},OfficePlanning:planning,escapeHtml:v=>v,markOffice:(...a)=>marks.push(a),
 });
 const markup=employeeRelations(a,{relations:{b:7,c:7}});
 assert.match(markup,/Вера<\/span><b class="">Хорошие отношения/);
 assert.match(markup,/Марк<\/span><b class="">Симпатия/);
 assert.match(employeeRelations(a,{relations:{b:41}}),/Дружба/);
 assert.ok(marks.some(([o,flag])=>o===b&&flag==="☺"));
 assert.ok(!marks.some(([o,flag])=>o===b&&flag==="♥"));
});
