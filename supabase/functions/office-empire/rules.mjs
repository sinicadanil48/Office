import './vendor/private-economy-v24.mjs';
import './vendor/private-data.mjs';
import './vendor/private-work.mjs';
import './vendor/economy-config.mjs';
import './vendor/office-contacts.mjs';
import './vendor/office-economy.mjs';
import './vendor/office-systems.mjs';
import './vendor/GridSystem.mjs';
const E=globalThis.PrivateEconomyV24, W=globalThis.PrivateWork, C=globalThis.OfficeEconomyConfig, EC=globalThis.OfficeEconomy;
const workers=W.types, workTypes=[...workers,...W.infrastructure];
const wallLengths={wall_partition:1,wall_partition_small:.5,wall_door:1,glass_partition_1:1,glass_partition_2:2,glass_wall_door:1};
const decor=new Set(['bookshelf','lounge_tv','lounge_sofa','plant_monstera',...Object.keys(wallLengths)]);
export const objectPrice=(p,f,t,board=false)=>Math.ceil(E.objectPrice(p,f,t,0)*(board&&decor.has(t)?.9:1));
const types=new Set([...workTypes,...W.amenities,...Object.keys(wallLengths)]);
const levels={desk:4,coffee:4,security:4,sysadmin:4,reception:2};
const programs=[
 ['analysis',2,12,['itservice','itdev'],null,['it','itservice','itdev']],
 ['coordination',2,14,['agency_studio','agency_project'],null,['agency','agencyteam']],
 ['infrastructure',3,28,['itinfra','itsec'],'analysis',['itinfra','itsec']],
 ['advanced_team',3,20,['agency_contract_hub'],'coordination',['agencylarge']],
 ['media',3,25,['media_ads','media_studio'],null,['media','mediaads','mediastudio']],
 ['resources',4,60,['trade_terminal','invest_terminal'],null,['trade','trademarket','invest','investportfolio']]
].map(([id,floor,rep,types,requires,nodes])=>({id,floor,rep,types,requires,nodes}));
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
const fresh=()=>({trust:0,trustEarned:0,spent:0,work:0,repCarry:0,workEarned:0,dailyWork:null,floorActiveSeconds:{},operationClaims:{},discoveries:{},events:{},operations:0,assignment:null,stationWork:{},programs:{},passiveIncome:0,passivePrestige:0});
export const emptyBranches=()=>({version:18,chosen:true,path:2,unlocked:[2],accounts:[fresh(),fresh(),fresh()],economyV24:true,economyV27:true,economyV27Tuning:true});
const all=a=>Object.values(a.rooms?.floorLayouts||{}).flat();
const countTypes=items=>new Set(items.map(o=>o.type).filter(t=>workers.includes(t))).size;
const floorItems=(a,f)=>a.rooms?.floorLayouts?.[f]||[];
const owned=(b,p)=>b.unlocked.includes(p);
function mainProgress(main){
 const meta=Array.isArray(main.layout)?main.layout.find(o=>o?.type==='__meta')||{}:{};
 const floors=Array.isArray(meta.buildingFloors)?meta.buildingFloors:[];
 const floor5=floors.some(f=>f.id===5&&f.built!==false);
 return {floor5,types:countTypes(Array.isArray(meta.floorLayouts?.[5])?meta.floorLayouts[5]:[]),prestige:Number(main.prestige)||0};
}
export function gates(b,main,balance){
 const m=mainProgress(main),a=b.accounts[0],h=E.hackerGate;
 const g=[m.floor5&&m.types>=3&&m.prestige>=300,owned(b,0)&&a.rooms?.buildingFloors?.length===5&&countTypes(floorItems(a,5))>=h.types&&a.trustEarned>=h.earned&&a.workEarned>=h.workEarned&&a.operations>=h.operations&&Object.keys(a.operationClaims).some(k=>k.startsWith('5:')&&a.operationClaims[k])&&(a.floorActiveSeconds[5]||0)>=h.floor5Minutes*60];
 return Object.fromEntries(['cia','hacker'].map((key,p)=>[key,{owned:owned(b,p),ready:owned(b,p)||Boolean(g[p]&&balance>=E.config(p).unlock),complete:!!g[p],cost:E.config(p).unlock,...(p===0?m:{floor5:a.rooms?.buildingFloors?.length===5,types:countTypes(floorItems(a,5)),earned:a.trustEarned,workEarned:a.workEarned,operations:a.operations,finalMinutes:Math.floor((a.floorActiveSeconds[5]||0)/60)})}]));
}
function rate(a,p){
 let gross=0;
 for(const [f,items] of Object.entries(a.rooms?.floorLayouts||{})){
  const desks=items.filter(o=>o.type==='desk').length;
  const nodes=['root','stage1','stage2','stage3','stage4','stage5',...programs.filter(x=>a.programs[x.id]).flatMap(x=>x.nodes)];
  const dev=C.getDevelopmentIncomeMultiplier(nodes,desks);
  const synergyContext=EC.createSynergyContext(items),synergies=EC.calculateObjectSynergies(items,null,synergyContext),comfort=synergies?.comfort||{};
  const demand=EC.calculateDemand({workstations:desks,comfortScore:comfort.score||0,reputation:50,builtFloors:a.rooms.buildingFloors.length,branches:0});
  const base=items.reduce((s,o)=>{const v=(C.OBJECT_ECONOMICS[o.type]?.baseIncome||0)+(o.baseBonus||0);const syn=o.type==='desk'||o.type.startsWith('it')?EC.calculateObjectSynergies(items,o,synergyContext):null;return s+v*(1+.75*(syn?.receivedBonus||0)*(o.type==='desk'?demand.utilization:1));},0);
  gross+=base*1.45*E.config(p).output[Number(f)]*dev*(1+(comfort.comfortIncomeBonus||0)+(comfort.setBonus||0)+globalThis.OfficeSystems.floorTeam(items).total/100);
 }
 const objs=all(a), workforce=EC.calculateWorkforceEconomics({objects:objs.map(o=>({...o,cost:C.OBJECT_ECONOMICS[o.type]?.baseCost||0})),agencyStaff:[],branchStaff:[],builtFloors:a.rooms?.buildingFloors?.length||0});
 const fin=EC.calculateFinancials({grossIncomePerSecond:gross,...workforce,operatingCostMultiplier:1});
 a.passiveIncome=Math.max(0,Number(fin.netIncomePerSecond)||0);
 a.passivePrestige=objs.reduce((s,o)=>s+(C.OBJECT_ECONOMICS[o.type]?.prestige||0)+Math.max(0,o.level-1)*5,0);
 return a.passiveIncome;
}
function catalog(b,raw){
 const session=raw.session;if(!session||!owned(b,session.path))return null;
 const p=session.path,f=session.floor,a=b.accounts[p],cfg=E.config(p),balance=raw.balance;
 const nodes=['root','stage1','stage2','stage3','stage4','stage5',...programs.filter(x=>a.programs[x.id]).flatMap(x=>x.nodes)];
 const dev=C.getDevelopmentIncomeMultiplier(nodes,floorItems(a,f).filter(o=>o.type==='desk').length);
 const objects=Object.fromEntries([...types].map(type=>{
  const price=objectPrice(p,f,type,raw.offlineCap===28800),points=W.fee(type,f),base=C.OBJECT_ECONOMICS[type]||{};
  return [type,{price,points,baseRate:(base.baseIncome||0)*1.45*cfg.output[f]*dev,prestige:base.prestige||0,eligible:balance>=price&&a.trust>=points,reason:balance<price?'not-enough-cash':a.trust<points?'not-enough-points':null}];
 }));
 const next=a.rooms.buildingFloors.length+1,req=next<=5?E.floorRequirement(a,p,next,countTypes(floorItems(a,next-1))):null;
 const floor=req?{id:next,price:cfg.floorCash[next],points:cfg.floorRep[next],...req,eligible:req.ready&&balance>=cfg.floorCash[next]&&a.trust>=cfg.floorRep[next]}:null;
 const upgrades=Object.fromEntries(floorItems(a,f).filter(o=>o.level<(levels[o.type]||1)).map(o=>{const price=E.upgradePrice(p,f,o.type,o.level);return [o.id,{price,level:o.level+1,eligible:balance>=price}]}));
 const programQuotes=Object.fromEntries(programs.map(pr=>{
  const price=E.programPrice(p,pr),purchased=!!a.programs[pr.id],floor=a.rooms.buildingFloors.length>=pr.floor,prereq=!pr.requires||!!a.programs[pr.requires],missing=pr.types.filter(t=>!all(a).some(o=>o.type===t));
  return [pr.id,{price,points:pr.rep,purchased,floor,prereq,missing,eligible:!purchased&&floor&&prereq&&!missing.length&&balance>=price&&a.trust>=pr.rep}];
 }));
 return {path:p,floorId:f,objects,floor,programs:programQuotes,upgrades};
}
export function summarize(raw){
 const b=structuredClone(raw.branches||emptyBranches()),netRate=[0,1].reduce((s,p)=>s+(owned(b,p)?rate(b.accounts[p],p):0),0);
 const branchPrestige=[0,1].reduce((n,p)=>n+(owned(b,p)?b.accounts[p].passivePrestige:0),0);
 return {balance:raw.balance,branchPrestige,totalPrestige:(Number(raw.main?.prestige)||0)+branchPrestige,totalEarned:Number(raw.main?.layout?.find?.(o=>o?.type==='__meta')?.totalEarned)||0,epoch:raw.epoch,revision:raw.revision,serverNow:raw.serverNow,branches:b,session:raw.session||null,netRate,catalog:catalog(b,raw),pricing:{boardDecorDiscount:raw.offlineCap===28800?.1:0,furnitureDiscount:0},gate:gates(b,raw.main,raw.balance)};
}
const rep=(a,n)=>{if(a.trust+n<0)throw Error('not-enough-points');a.trust+=n;if(n>0)a.trustEarned+=n;else a.spent-=n;};
function discover(a,f,type,level){const key=[f,type,level].join('.');if(workTypes.includes(type)&&!a.discoveries[key]){a.discoveries[key]=true;rep(a,1);}}
function start(p){const a=fresh();const placements=[['desk',1,1],['desk',2.5,1],['sysadmin',4.5,1],['plant_monstera',6,1],['coffee',.5,3.5],['watercooler',2,3.5],['lounge_sofa',4,4],['plant_monstera',6,4]];
 a.rooms={gridSize:7,activeFloorId:1,buildingFloors:[{id:1,built:true,gridSize:7}],floorLayouts:{1:placements.map(([type,x,y],i)=>({type,x,y,rot:0,id:'office-'+p+'-'+i,level:1,floor:1,privatePaidCost:0}))}};a.onboardingV32='pending';return a;
}
const assert=(ok,reason)=>{if(!ok)throw Error(reason)};
function place(items,candidate,ignore=null){
 const {type,x,y,rot}=candidate;assert(types.has(type)&&int(x*2,0,14)&&int(y*2,0,14)&&int(rot,0,3),'invalid-placement');
 const G=globalThis.OfficeSubGridSystem,B=globalThis.OfficeContacts.bounds,grid=new G(7),origin={x:7,z:0};
 grid.rebuild(items,B,7,ignore);
 if(wallLengths[type]){
  const len=globalThis.OfficeContacts.models[type]?.footprint.w||wallLengths[type],r=rot%2;assert(r===0?x+len<=7&&y>0&&y<7:x>0&&x<7&&y+len<=7,'invalid-placement');
  const bounds=o=>{const n=globalThis.OfficeContacts.models[o.type]?.footprint.w||wallLengths[o.type],a=o.rot%2;return a?{x:o.x-.01,y:o.y,w:.02,h:n}:{x:o.x,y:o.y-.01,w:n,h:.02}};
  const rect=bounds(candidate),over=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  for(const o of items)if(o!==ignore)assert(!over(rect,wallLengths[o.type]?bounds(o):B(o)),'occupied');
  assert(grid.canPlaceWall(candidate,items.filter(o=>o!==ignore&&wallLengths[o.type]),origin).valid,'blocked-access');
  candidate.posX=x+(r===0?len/2:0);candidate.posZ=y+(r===1?len/2:0);candidate.posY=.012;candidate.rotationY=r*Math.PI/2;candidate.edgeKey=(r===0?'z':'x')+':'+x+':'+y;candidate.posY=.006;
 }else{
  const box=B(candidate);assert(!(box.x<4&&box.x+box.w>3&&box.y<.5&&box.y+box.h>0),'blocked-entrance');assert(grid.canPlace(type,box,rot).valid,'occupied');
  const test=new G(7);test.rebuild(items.filter(o=>o!==ignore).concat(candidate),B,7);
  const reach=test.accessibleObjects(origin),before=grid.accessibleObjects(origin);assert(test.getCell(origin)?.isWalkable,'blocked-entrance');
  for(const r of test.objects.values())if(r.accessRequired&&!reach.has(r.object)&&(r.object===candidate||before.has(r.object)))throw Error('blocked-access');
  if(decor.has(type)){candidate.posX=box.x+box.w/2;candidate.posZ=box.y+box.h/2;candidate.posY=.012;candidate.rotationY=rot*Math.PI/2;}
 }
}
export function transition(raw,request){
 const b=structuredClone(raw.branches||emptyBranches()),now=raw.serverNow,session=raw.session&&structuredClone(raw.session),op=request.operation,kind=op?.kind;
 let nextSession=session,delta=0,earned=0,carry=raw.carry||0;
 const oldRate=summarize(raw).netRate;
 if(raw.passiveAt){const seconds=Math.min(raw.offlineCap||14400,Math.max(0,(now-raw.passiveAt)/1000)),v=oldRate*seconds+carry;earned=Math.floor(v);carry=v-earned;delta+=earned;}
 const spend=n=>{assert(Number.isSafeInteger(n)&&n>=0&&raw.balance+delta>=n,'not-enough-cash');delta-=n;};
 const active=()=>{assert(session&&session.id===op.sessionId&&owned(b,session.path),'stale-session');return [b.accounts[session.path],session.path,session.floor]};
 const methods=['leave','switch-floor','heartbeat','buy-floor','build','move','sell','upgrade','start-operation','cancel-operation','claim-operation','event','program'];
 if(methods.includes(kind)){
  const [a,p,f]=active(),elapsed=(now-session.lastAt)/1000;assert(elapsed>=0,'stale-session');
  if(elapsed<=30){const items=floorItems(a,f),stations=items.filter(o=>workers.includes(o.type));if(stations.length){a.floorActiveSeconds[f]=(a.floorActiveSeconds[f]||0)+elapsed;a.work+=elapsed*stations.length*.75;for(const type of new Set(stations.map(o=>o.type))){const key=f+':'+type;a.stationWork[key]=(a.stationWork[key]||0)+elapsed*.75;}const grant=E.creditWork(a,p,elapsed*stations.length*.75,now);a.repCarry=grant.carry;a.dailyWork=grant.daily;a.workEarned=grant.workEarned;rep(a,grant.award);}}
  nextSession.lastAt=now;
  const items=floorItems(a,f),existing=()=>{const obj=items.find(o=>o.id===op.id);assert(obj,'unknown-object');return obj};
  switch(kind){
   case 'leave':nextSession=null;break;
   case 'heartbeat':break;
   case 'switch-floor':assert(int(op.floor,1,5)&&a.rooms.buildingFloors.some(x=>x.id===op.floor),'locked-floor');a.rooms.activeFloorId=op.floor;nextSession.floor=op.floor;break;
   case 'buy-floor':{const id=a.rooms.buildingFloors.length+1;assert(id<=5&&E.floorRequirement(a,p,id,countTypes(floorItems(a,id-1))).ready,'floor-requirements');rep(a,-E.config(p).floorRep[id]);spend(E.config(p).floorCash[id]);a.rooms.buildingFloors.push({id,built:true,gridSize:7});a.rooms.floorLayouts[id]=[];a.rooms.activeFloorId=id;nextSession.floor=id;break;}
   case 'build':{assert(items.length<196&&types.has(op.type),'invalid-object');const obj={type:op.type,x:op.x,y:op.y,rot:op.rot,id:request.requestId,level:1,floor:f,privatePaidCost:objectPrice(p,f,op.type,raw.offlineCap===28800)};place(items,obj);rep(a,-W.fee(op.type,f));spend(obj.privatePaidCost);items.push(obj);discover(a,f,obj.type,1);break;}
   case 'move':{const obj=existing(),candidate={...obj,x:op.x,y:op.y,rot:op.rot};place(items,candidate,obj);items[items.indexOf(obj)]=candidate;break;}
   case 'sell':{const obj=existing();delta+=Math.floor((obj.privatePaidCost||0)*.55);items.splice(items.indexOf(obj),1);break;}
   case 'upgrade':{const obj=existing();assert(obj.level<(levels[obj.type]||1),'max-level');spend(E.upgradePrice(p,f,obj.type,obj.level));obj.level++;obj.baseBonus=(obj.baseBonus||0)+3*(C.getUpgradeIncomeDelta?.(obj.type,obj.level-1)||0);discover(a,f,obj.type,obj.level);break;}
   case 'start-operation':{assert(!a.assignment&&countTypes(items)>=3,'operation-requirements');const index=E.nextMission(a,f,globalThis.PrivateChapters[p][f-1].projects.length);assert(index>=0,'operations-complete');const stations=workers.filter(t=>items.some(o=>o.type===t));a.assignment={floor:f,index,target:a.work+360,goals:Array.from({length:3},(_,i)=>{const type=stations[(a.operations+i)%stations.length];return {type,target:(a.stationWork[f+':'+type]||0)+120}})};break;}
   case 'cancel-operation':assert(a.assignment,'no-operation');a.assignment=null;break;
   case 'claim-operation':{const task=a.assignment;assert(task&&task.floor===f&&task.goals.every(g=>(a.stationWork[f+':'+g.type]||0)>=g.target)&&!a.operationClaims[f+':'+task.index],'operation-incomplete');a.operationClaims[f+':'+task.index]=true;a.assignment=null;a.operations++;rep(a,E.missionReward);break;}
   case 'event':{const choice=globalThis.PrivateChapters[p][f-1].event.choices.find(c=>c.id===op.choiceId);assert(choice&&!a.events[f],'event-unavailable');spend(choice.cost);rep(a,choice.trust);a.events[f]=choice.id;break;}
   case 'program':{const prog=programs.find(x=>x.id===op.programId);assert(prog&&!a.programs[prog.id]&&a.rooms.buildingFloors.length>=prog.floor&&(!prog.requires||a.programs[prog.requires])&&prog.types.every(t=>all(a).some(o=>o.type===t)),'program-requirements');const cost=E.programPrice(p,prog);spend(cost);rep(a,-prog.rep);a.programs[prog.id]={cash:cost,rep:prog.rep,at:now};break;}
  }
 }else if(kind==='buy-tower'){
  assert(int(op.path,0,1),'invalid-path');const gate=gates(b,raw.main,raw.balance+delta)[op.path===0?'cia':'hacker'];assert(!gate.owned&&gate.ready,'tower-requirements');spend(gate.cost);b.accounts[op.path]=start(op.path);b.unlocked.push(op.path);
 }else if(kind==='enter'){
  assert(int(op.path,0,1)&&owned(b,op.path),'locked-tower');const rooms=b.accounts[op.path].rooms,floor=op.floor===undefined?rooms.activeFloorId:op.floor;assert(int(floor,1,5)&&rooms.buildingFloors.some(x=>x.id===floor&&x.built!==false),'locked-floor');rooms.activeFloorId=floor;nextSession={id:request.requestId,path:op.path,floor,lastAt:now};
 }else assert(kind==='settle','invalid-operation');
 b.path=nextSession?.path??2;for(const p of [0,1])if(owned(b,p))rate(b.accounts[p],p);
 assert(Number.isSafeInteger(delta)&&Number.isSafeInteger(earned)&&raw.balance+delta>=0&&raw.balance+delta<=9e15,'wallet-range');
 return {branches:b,session:nextSession,passiveAt:now,carry,delta,earned};
}
