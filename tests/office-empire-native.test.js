const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),THREE=require('three');
require('../office-contacts');
const OfficeRest=require('../office-rest'),OfficeNavigation=require('../office-navigation');
const read=f=>fs.readFileSync(require.resolve('../'+f),'utf8'),html=read('index.html');
const clip=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
function fixture(type){
 const root=new THREE.Group(),source=[{id:'desk',type:'desk',x:1,y:1,rot:0},{id:'service',type,x:4,y:4,rot:0}];
 const layout=structuredClone(source),models=layout.map(object=>{
  const g=new THREE.Group(),b=OfficeContacts.bounds(object);g.position.set(b.x+b.w/2,0,b.y+b.h/2);g.userData.object=object;root.add(g);return g;
 });
 const seat=OfficeContacts.models.desk.seats[0],ch=new THREE.Group();
 Object.assign(ch.userData,{state:'sit',update(){},react(){}});
 ch.position.set(seat.x,seat.y,seat.z);models[0].add(ch);
 Object.assign(models[0].userData,{character:ch,seatLocalPos:ch.position.clone(),seatLocalRotY:seat.facing});
 let c,time=0;const marks=[];
 const env={window:{OfficeNavigation},OfficeRest,OfficeNavigation,OfficeContacts,THREE,threeScene:new THREE.Scene(),officeSyncCharacterScale(){},
  performance:{now:()=>time*1000},TYPES:{watercooler:{icon:"💧"},foodmachine:{icon:"🍱"}},OfficeEconomy:{calculateComfortScore:()=>({})},companyRecordReceipt:()=>assert.fail('local receipt'),save:()=>assert.fail('main save')};
 const api=vm.runInNewContext(clip('function officeActorWorldPos','function officeReconcileNavigationOnLayoutChange')+
  clip('function officeChooseSeatAccess','function attachCyberLockIndicator')+clip('function animateOfficeDoors','let threeRenderRaf')+
  read('empire/worker-life.js')+';({OfficeCharacterController,officeCollectActiveNavActors,animateOfficeDoors,life:window.OfficeEmpireWorkerLife})',env);
 const tools={...api,walls:new Set(),markOffice(object,label,tone,character,scope){assert.ok(scope.layout.includes(object));assert.equal(scope.rewardsEnabled,false);marks.push({object,label,tone,character})},OfficeCharacterController:class extends api.OfficeCharacterController{constructor(args){super(args);c=this}}};
 const life=api.life.create(root,layout,models,1,tools,new Set());
 c.stationWait=c.socialCooldown=c.timer=c.needsTimer=500;
 return {life,c,models,source,marks,step(){time+=.05;life.update(time)}};
}
for(const type of ['coffee','watercooler','foodmachine','lounge_sofa'])test('branch shared controller completes '+type+' and docks without main state',()=>{
 const {life,c,models,source,marks,step}=fixture(type);
 assert.equal(c.scope.rewardsEnabled,false);
 const sofa=type==='lounge_sofa';
 c.stress=sofa?55:0;c._loungeCooldown=0;
 assert.ok(sofa?c.tryRestBreak(.05,.25):c._startAppliance(models[1],type));
 const phases=new Set();
 for(let i=0;i<1400&&c.phase!=='working';i++){step();phases.add(c.phase)}
 assert.ok(phases.has(sofa?'loungeRest':type==='coffee'?'drinking':'needPause'),[...phases].join(','));
 assert.equal(c.phase,'working');assert.equal(c.character.parent,models[0]);
 assert.equal(source[0].employeeSim,undefined);assert.ok(marks.some(m=>m.label===({coffee:"☕",watercooler:"💧",foodmachine:"🍱",lounge_sofa:"🛋"})[type]),"shared action indicator");life.dispose();
});

test('tower tab navigation keeps the active room and routes global pages without leave',()=>{
 const s=read('empire/ui.js'),section=s.slice(s.indexOf('function navigate(dest)'),s.indexOf('function staff()'));
 const calls=[],classes=new Set(),nodes=new Map(['office','top','tasks','growth','settings','ipo'].map(p=>['page-'+p,{id:'page-'+p,classList:{add(x){calls.push([p,'class',x])}}}]));
 const env={closed:false,activePage:null,moreOpen:false,document:{getElementById(id){return nodes.get(id)}},
  body:{classList:{add(x){classes.add(x)}}},tree:{querySelectorAll:()=>[]},
  showControls:()=>calls.push(['home']),development:()=>calls.push(['development']),
  refresh:()=>calls.push(['refresh']),l:{unavailable:'unavailable'},mountOverlay:n=>calls.push(['mount',n.id]),
  host:{renderPage:p=>calls.push(['render',p]),battle:()=>calls.push(['battle'])},
  exit:()=>assert.fail('tab exited tower'),cmd:()=>assert.fail('tab mutated server session')};
 nodes.set('towerBattleMode',{id:'towerBattleMode'});
 const navigate=vm.runInNewContext(section+';navigate',env);
 for(const p of ['top','office','tasks','growth','settings','ipo']){
  assert.equal(navigate(p),true);assert.ok(calls.some(x=>x[0]==='mount'&&x[1]==='page-'+p));assert.ok(calls.some(x=>x[0]==='render'&&x[1]===p));
 }
 assert.equal(navigate('floor'),true);assert.equal(navigate('development'),true);assert.equal(navigate('battle'),true);
 assert.ok(calls.some(x=>x[0]==='battle'));assert.ok(classes.has('empire-global-page'));
 assert.equal(navigate('city'),false);
 assert.doesNotMatch(s,/exit\(\)\.then\(/,'global tab must not exit the room');
 assert.match(html,/function go\(page,deferPageRender=false\)\{\s*if\(officeEmpireView\?\.navigate\?\.\(page\)\)return/);
});

test('empire double tap selects, changes target, cancels and sells one exact object',async()=>{
 const s=read('empire/ui.js'),confirm=s.slice(s.indexOf('async function confirmSell('),s.indexOf('function refresh(',s.indexOf('async function confirmSell('))),pick=s.slice(s.indexOf('function pick(p)'),s.indexOf('function close(){',s.indexOf('function pick(p)')));
 const objects=[{id:'a'},{id:'b'},{id:'c'}],calls=[],env={selected:null,mode:'room',placeMode:'sell',pending:false,closed:false,items:()=>objects,refresh(){},sessionArgs:()=>({sessionId:'current'})};
 let finish;
 env.cmd=(kind,args)=>{calls.push({kind,...args});env.pending=true;return new Promise(resolve=>{finish=()=>{objects.splice(objects.findIndex(o=>o.id===args.id),1);env.pending=false;resolve(true)}})};
 const api=vm.runInNewContext(confirm+pick+';({pick,confirmSell})',env);
 api.pick({id:'a'});assert.equal(env.selected,'a');assert.equal(calls.length,0);
 api.pick({id:'b'});assert.equal(env.selected,'b');assert.equal(calls.length,0);
 api.pick({});assert.equal(env.selected,null);assert.equal(calls.length,0);
 api.pick({id:'b'});assert.equal(calls.length,0);
 api.pick({id:'b'});api.pick({id:'b'});assert.deepEqual(calls,[{kind:'sell',sessionId:'current',id:'b'}]);finish();await new Promise(setImmediate);
 assert.equal(env.selected,null);assert.deepEqual(objects.map(o=>o.id),['a','c']);assert.equal(env.placeMode,'sell');
 api.pick({id:'c'});assert.equal(env.selected,'c');assert.equal(calls.length,1);
});
