'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../office-tycoon-overhaul.js'),'utf8');
test('real specialization module parks and remounts one live node with a single delegate',()=>{
 class Node {
  constructor(tag='div'){this.tag=tag;this.id='';this.dataset={};this.children=[];this.parentElement=null;this.listeners={};this.hidden=false}
  appendChild(child){if(child.parentElement)child.parentElement.children=child.parentElement.children.filter(x=>x!==child);child.parentElement=this;this.children.push(child);return child}
  replaceChildren(){for(const child of this.children)child.parentElement=null;this.children=[]}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
 }
 const body=new Node('body'),panel=body.appendChild(new Node());panel.id='officeQuickPanel';
 const list=panel.appendChild(new Node()),branch=body.appendChild(new Node());branch.id='businessBranchOps';
 const find=(node,id)=>node.id===id?node:node.children.map(c=>find(c,id)).find(Boolean);
 let renders=0,hires=0;
 const root={document:{body,documentElement:{dataset:{}},readyState:'complete',createElement:t=>new Node(t),getElementById:id=>find(body,id),querySelector:()=>null},OfficeBusinessActions:{businessBranchRender(){renders++},businessBranchStaffHire(id){assert.equal(id,'trader');hires++}}};
 vm.runInNewContext(js,{window:root});
 const api=root.OfficeSpecializationsDock,parking=root.document.getElementById('officeBranchOpsParking');
 assert.ok(parking.hidden);assert.equal(branch.parentElement,parking);assert.equal(renders,0);
 for(let i=0;i<5;i++){
  api.mount(list);const dock=root.document.getElementById('officeSpecializationsDock');
  assert.equal(branch.parentElement,dock);assert.equal(dock.parentElement,list);assert.equal(root.document.getElementById('businessBranchOps'),branch);
  assert.equal(panel.listeners.click.length,1);
  api.park();assert.equal(branch.parentElement,parking);list.replaceChildren();assert.equal(root.document.getElementById('businessBranchOps'),branch);
 }
 api.mount(list);
 const target={dataset:{branchHire:'trader'},closest:s=>s==='#businessBranchOps'?branch:s==='[data-branch-hire]'?target:null};
 for(const fn of panel.listeners.click)fn({target});
 assert.equal(hires,1);assert.equal(renders,6);
});

test('Penthouse specialization tab never leaks into CIA/Hacker or guest team rosters',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8');
 const fn=html.slice(html.indexOf('function officeRenderTeam('),html.indexOf('function officeAchievementOverview('));
 const condition=fn.match(/const specialties=([^;]+);/)[1];
 const dock={mount(){},park(){}},window={OfficeSpecializationsDock:dock};
 for(const [officeEmpireView,viewing,visible] of [[null,false,true],[{},false,false],[null,true,false],[{},true,false]]){
  const result=vm.runInNewContext(condition,{officeEmpireView,state:{viewing},window});
  assert.equal(Boolean(result),visible);
 }
 assert.match(fn,/window\.OfficeSpecializationsDock\?\.park\(\);\s*content\.innerHTML/);
});
