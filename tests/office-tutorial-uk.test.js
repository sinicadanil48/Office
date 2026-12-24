'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const root={document:{addEventListener(){},readyState:'loading'},addEventListener(){},localStorage:{getItem(){return null}},setTimeout(){}};
root.window=root;root.globalThis=root;vm.createContext(root);
for(const f of ['office-uk.js','office-tutorial-tour.js'])vm.runInContext(fs.readFileSync(require.resolve('../'+f),'utf8'),root);
const steps=new Map(root.__officeTutorialTour.steps.map(s=>[s.id,s]));
function translation(id,field){return root.OfficeUk[steps.get(id)[field]]}
test('Ukrainian beginner instructions retain shop navigation and valid placement requirement',()=>{
 const build=translation('office-build','description');
 assert.match(build,/«Будувати».*«Персонал»/);
 assert.match(build,/контур був зеленим і залишався вільний прохід/);
 assert.match(translation('office-move','description'),/«Перемістити».*кавомашин/);
 assert.doesNotMatch(build,/!{2,}/);
});
test('Ukrainian tutorial keeps exact tabs and reward requirements',()=>{
 assert.match(translation('tasks-offers','description'),/«Пропозиції».*таймер.*«Мої завдання»/);
 assert.match(translation('player-achievements','description'),/«Шлях до бізнес-імперії»/);
 assert.equal(translation('dev-stage3','title'),'Етап III · «Маленький офіс»');
 assert.match(translation('battle-arena','description'),/ELO нараховується в лігових боях/);
 assert.match(translation('team-focus','title'),/«До столу»/);
});
test('Ukrainian tour has no punctuation runs in translated labels or instructions',()=>{
 for(const s of steps.values())for(const k of ['title','description','fallbackNote','lockedNote']){
  if(!s[k]||!root.OfficeUk[s[k]])continue;
  assert.doesNotMatch(root.OfficeUk[s[k]],/!{2,}/,s.id+': '+k);
 }
});
