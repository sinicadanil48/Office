(function(root){
 "use strict";
 const catalog={
  sysadmin:{title:"IT-аналитик",role:"analyst",floor:1,income:350},security:{title:"Оперативник",role:"search",floor:1,income:500},
  ceo:{title:"Руководитель",role:"lead",floor:1,income:700},server:{title:"Сервер"},
  lab_analyst:{title:"Архивный аналитик",role:"analyst",floor:2,income:650,model:"sysadmin",price:24000},
  lab_forensics:{title:"Цифровой эксперт",role:"forensics",floor:2,income:900,model:"security",price:36000},
  lab_mapper:{title:"Картограф",role:"mapper",floor:2,income:1050,model:"itdev",price:48000},
  lab_auditor:{title:"Аудитор улик",role:"auditor",floor:2,income:1200,model:"itsec",price:58000},
  expert_materials:{title:"Эксперт по материалам",role:"materials",floor:3,income:1650,model:"itdev",price:74000},
  expert_restore:{title:"Реставратор документов",role:"restore",floor:3,income:2050,model:"itsec",price:93000},
  ops_dispatch:{title:"Координатор",role:"dispatch",floor:4,income:2400,model:"itinfra",price:125000},
  ops_logistics:{title:"Логист операций",role:"logistician",floor:4,income:2900,model:"trade_terminal",price:155000},
  hq_strategist:{title:"Стратег",role:"strategist",floor:5,income:3450,model:"ceo",price:180000},
  hq_controller:{title:"Куратор программ",role:"controller",floor:5,income:4100,model:"itsec",price:220000},
  lounge_sofa:{title:"Диван"},plant_palm:{title:"Пальма"},
  branch_reception:{title:"Стойка пропусков",zone:1,model:"server",price:9500,section:"comfort"},
  branch_scanner:{title:"Лабораторный сканер",zone:2,model:"server",price:18000,section:"utility"},
  branch_archive:{title:"Витрина образцов",zone:3,model:"bookshelf",price:26500,section:"comfort"},
  branch_map:{title:"Стол оперативной карты",zone:4,model:"server",price:44000,section:"utility"},
  branch_cabinet:{title:"Шкаф дирекции",zone:5,model:"bookshelf",price:62000,section:"comfort"},
  branch_coffee:{title:"Кофейная станция",model:"bookshelf",price:11500,section:"comfort"}
 };
 const rolesUse={
  sysadmin:"Сверяет записи и ведёт цифровой архив полевого отдела.",
  security:"Проверяет описи и разыскивает пропавшие материалы.",
  ceo:"Утверждает отчёты и подписывает решения отдела.",
  lab_analyst:"Сопоставляет даты, копии и журналы в лаборатории.",
  lab_forensics:"Проверяет цифровые следы и восстанавливает цепочку записей.",
  lab_mapper:"Привязывает находки к карте. Нужен для точных маршрутов.",
  lab_auditor:"Проверяет расхождения и делает контрольную сверку улик.",
  expert_materials:"Сравнивает состав образцов и проверяет подлинность.",
  expert_restore:"Восстанавливает документы и маркировку.",
  ops_dispatch:"Составляет графики и выстраивает очередь заявок.",
  ops_logistics:"Планирует передачу материалов и резервные маршруты.",
  hq_strategist:"Собирает программу развития и выбирает проекты.",
  hq_controller:"Проверяет портфель и подписывает итоговые отчёты.",
  server:"Два стола разных специальностей в пределах 3 клеток: +4% к доходу этажа.",
  lounge_sofa:"С пальмой в пределах 2 клеток: зона отдыха даёт +6% к доходу этажа.",
  plant_palm:"Рядом с диваном (до 2 клеток): +6% к доходу этажа."
 };
 const equipment={
  branch_reception:{bonus:5,roles:["search"],label:"Стойка пропусков",need:"оперативник"},
  branch_scanner:{bonus:7,roles:["forensics"],label:"Лабораторный сканер",need:"цифровой эксперт"},
  branch_archive:{bonus:8,roles:["materials","restore"],label:"Витрина образцов",need:"эксперт и реставратор"},
  branch_map:{bonus:10,roles:["dispatch","logistician"],label:"Стол оперативной карты",need:"координатор и логист"},
  branch_cabinet:{bonus:9,roles:["strategist","controller"],label:"Шкаф дирекции",need:"стратег и куратор"},
  branch_coffee:{bonus:3,sofa:true,label:"Кофейная станция",need:"диван"}
 };
 const purpose=type=>rolesUse[type]||(()=>{const e=equipment[type];return e?"До "+(e.sofa?2:3)+" клеток: "+e.need+" → +"+e.bonus+"% к доходу этажа.":"";})();
 const key="office.dev.investigation.47c5c9e.v1",door={x:1,z:5};
 const demoKey=key+".demo";
 const {bounds:baseBounds}=root.OfficeContacts,prices=root.OfficeEconomyConfig;
 const model=type=>catalog[type]?.model||type;
 const availableOn=(type,level)=>{const entry=catalog[type],floor=entry?.floor||entry?.zone;return Object.hasOwn(catalog,type)&&(!floor||floor===level);};
 const bounds=o=>baseBounds({...o,type:model(o.type)});
 const grades=[null,
  {label:"I · Специалист",xp:0,income:100,speed:100},
  {label:"II · Старший",xp:4,income:115,speed:85},
  {label:"III · Ведущий",xp:9,income:135,speed:70}
 ];
 const tier=o=>o?.career?.tier||1;
 const xp=o=>o?.career?.xp||0;
 const payroll=o=>Math.round((catalog[o.type]?.income||0)*grades[tier(o)].income/100);
 const income=layout=>layout.reduce((sum,o)=>sum+payroll(o),0);
 const promotionCost=(o,floor)=>tier(o)===1?[0,24000,36000,56000,72000,92000][floor]:[0,62000,98000,1400000,3000000,4500000][floor];
 const COURSE_MS=90000,COURSE_XP=2;
 const tuition=level=>[0,18000,26000,36000,48000,62000][level]??Infinity;
 const nameFor=o=>catalog[o.type].title+" №"+o.id;
 const FLOOR_COST=12,TERMINAL_COST=9,EXPERT_COST=48,MAX_BUDGET=1e9;
 const upgradesCatalog={
  terminal:{cost:TERMINAL_COST,title:"Терминал",description:"Открывает новые дела лаборатории и ускоряет все этапы на 15%."},
  training:{cost:24,title:"Учебный архив",description:"Сокращает время этапов ещё на 20% поверх эффекта терминала."},
  logistics:{cost:36,title:"Отдел снабжения",description:"Даёт +15% к доходу рабочих мест на всех этажах."},
  academy:{cost:180,title:"Школа наставников",description:"Участники ежедневных практикумов получают ещё +1 опыт за каждый закрытый этап.",late:true},
  commissions:{cost:320,title:"Расширенный мандат",description:"Увеличивает доход всех сотрудников ещё на 15% поверх остальных бонусов.",late:true},
  workflow:{cost:480,title:"Единый рабочий стандарт",description:"Сокращает время всех этапов ещё на 12% поверх других ускорений.",late:true}
 };
 const postProjects=["academy","commissions","workflow"];
 const finalId="branch-finale";
 const FLOORS=[1,2,3,4,5],expansionCosts={4:100,5:180};
 const maxFloor=ledger=>ledger?.expansion|| (ledger?.expertFloor?3:ledger?.unlockedFloor?2:1);
 const floorRequirement={4:finalId,5:"dispatch-relay"};
 const legacyExpansionBudget={4:0,5:4000000};
 const expansionBudget={2:1450000,3:8500000,4:22000000,5:52000000};
 const procurementLimit=18;
 const emptyFloor=level=>({level,layout:[],serial:0});

 // Floor samples are authored against the same grid and budget rules as manual builds.
 const samples={
  2:[["lab_analyst",.5,.5],["lab_forensics",3,.5],["server",2,.5],["plant_palm",4.5,3.5]],
  3:[["expert_materials",.5,.5],["expert_restore",3,.5],["lounge_sofa",3,2.5],["plant_palm",1.5,3.5]],
  4:[["ops_dispatch",.5,.5],["ops_logistics",3,.5],["server",2,.5],["plant_palm",4.5,3.5]],
  5:[["hq_strategist",.5,.5],["hq_controller",3,0],["lounge_sofa",3,2.5],["plant_palm",1.5,3.5]]
 };
 const closed=(state,id)=>!!state?.completed?.some(r=>r.id===id);
 const countContracts=s=>(s?.completed||[]).filter(r=>r.id.startsWith("weekly-")).length;
 function distinction(s){
  const n=countContracts(s);
  if(!closed(s,finalId))return {title:"Кампания в работе",n,bonus:0,next:0};
  return n>=12?{title:"Флагманский филиал",n,bonus:20,next:0}:n>=6?{title:"Опорный филиал",n,bonus:16,next:12}:
   n>=3?{title:"Опытный филиал",n,bonus:13,next:6}:{title:"Самостоятельный филиал",n,bonus:10,next:3};
 }
 const layoutCache=new WeakMap(),equipmentCache=new WeakMap();
 // Distance between occupied rectangles, in grid cells. Touching edges have zero gap.
 const gap=(a,b)=>2*(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w)+Math.max(0,a.y-b.y-b.h,b.y-a.y-a.h));
 const isEquipment=id=>Object.hasOwn(equipment,id);
 const equipmentFor=level=>Object.keys(equipment).filter(id=>availableOn(id,level));
 function equipmentLinks(layout){
  const cached=equipmentCache.get(layout);
  if(cached)return cached;
  const boxes=layout.map(item=>({item,box:bounds(item),role:catalog[item.type]?.role}));
  const details=Object.create(null),found=[];
  for(const [id,e] of Object.entries(equipment)){
   const limit=e.sofa?2:3,need=e.sofa?1:e.roles.length,anchors=boxes.filter(o=>o.item.type===id);
   const targets=(e.sofa?["lounge_sofa"]:e.roles).map(key=>({
    key,entries:boxes.filter(o=>e.sofa?o.item.type===key:o.role===key)
   }));
   const missing=Object.freeze(targets.filter(t=>!t.entries.length).map(t=>t.key));
   let best=null;
   for(const a of anchors){
    const matches=[];
    for(const t of targets){
     let nearest=null;
     for(const q of t.entries){
      const distance=gap(a.box,q.box);
      if(!nearest||distance<nearest.gap||distance===nearest.gap&&q.item.id<nearest.item.id)
       nearest={item:q.item,key:t.key,gap:distance,linked:distance<=limit};
     }
     if(nearest)matches.push(Object.freeze(nearest));
    }
    const linked=matches.filter(o=>o.linked).length,distance=matches.reduce((n,o)=>n+o.gap,0);
    if(!best||linked>best.linked||linked===best.linked&&(distance<best.distance||distance===best.distance&&a.item.id<best.anchor.id))
     best={anchor:a.item,matches,linked,distance};
   }
   const anchor=best?.anchor??null,linked=best?.linked??0,active=linked===need;
   const status=!anchor?"missing-anchor":active?"ready":missing.length?"missing-target":"far";
   const info=Object.freeze({id,kind:id,label:e.label,bonus:e.bonus,active,status,anchor,item:anchor,limit,need,
    matches:Object.freeze(best?.matches??[]),linked,missing,detail:purpose(id)});
   details[id]=info;
   if(anchor)found.push(info);
  }
  const result={details,found:Object.freeze(found)};
  equipmentCache.set(layout,result);return result;
 }
 const equipmentStatus=layout=>equipmentLinks(layout).found;
 function layoutBonus(layout){
  const cached=layoutCache.get(layout);
  if(cached)return cached;
  const located=layout.map(item=>({item,box:bounds(item),role:catalog[item.type]?.role}));
  const staff=located.filter(x=>x.role),palms=located.filter(x=>x.item.type==="plant_palm");
  const lounge=located.some(x=>x.item.type==="lounge_sofa"&&palms.some(p=>gap(x.box,p.box)<=2));
  const network=located.some(x=>x.item.type==="server"&&
   new Set(staff.filter(w=>gap(x.box,w.box)<=3).map(w=>w.role)).size>=2);
  const gear=equipmentStatus(layout).filter(e=>e.active).reduce((sum,e)=>sum+e.bonus,0);
  const result=Object.freeze({lounge,network,bonus:(lounge?6:0)+(network?4:0)+gear});
  layoutCache.set(layout,result);return result;
 }
 // The inspector is opt-in; production income uses its original inexpensive predicate.
 const inspectCache=new WeakMap();
 function inspectLayout(layout,kind){
  if(isEquipment(kind))return equipmentLinks(layout).details[kind];
  if(kind!=="network"&&kind!=="lounge")return null;
  const network=kind==="network",mode=network?"network":"lounge";
  let all=inspectCache.get(layout);
  if(!all){all={};inspectCache.set(layout,all);}
  if(all[mode])return all[mode];
  const anchorType=network?"server":"lounge_sofa",limit=network?3:2,need=network?2:1;
  const objects=layout.map(item=>({item,box:bounds(item),role:catalog[item.type]?.role}));
  const anchors=objects.filter(o=>o.item.type===anchorType);
  const targets=objects.filter(o=>network?o.role:o.item.type==="plant_palm");
  let best=null;
  for(const a of anchors){
   const ranked=targets.map(o=>({item:o.item,role:o.role,gap:gap(a.box,o.box)}))
    .sort((a,b)=>a.gap-b.gap||a.item.id-b.item.id);
   const seen=new Set(),matches=[];
   for(const hit of ranked){
    if(network&&seen.has(hit.role))continue;
    seen.add(hit.role);matches.push({...hit,linked:hit.gap<=limit});
    if(matches.length===need)break;
   }
   const linked=matches.filter(o=>o.linked).length,distance=matches.reduce((n,o)=>n+o.gap,0);
   if(!best||linked>best.linked||linked===best.linked&&distance<best.distance)best={anchor:a.item,matches,linked,distance};
  }
  const status=!best?"missing-anchor":best.linked===need?"ready":!targets.length?"missing-target":
   best.matches.length<need?"different-role":"far";
  return all[mode]={kind:mode,limit,need,status,anchor:best?.anchor??null,matches:best?.matches??[],linked:best?.linked??0};
 }
 // Finite budget allocations reward active department work, not waiting
 // or multiplying identical desks. Recurring contracts still pay case points only.
 const operatingBudget={
  story:[0,52000,190000,390000,740000,1250000],
  preparation:[0,80000,220000,440000,860000],
  certification:[0,320000,400000,740000,1000000],
  final:[0,0,0,650000]
 };
 function caseBudget(file,quality){
  const base=file?.kind==="project"?file.funding:file?.kind==="procurement"?[0,45000,220000,440000,850000][file.level]:(operatingBudget[file?.kind||"story"]||[])[file?.level]||0;
  if(!base)return 0;
  const stages=file.stages.length;
  const extra=Math.min(stages,Math.max(0,(quality??stages)-stages));
  return Math.round(base*(1+extra/(stages*(file.kind==="project"?2:5))));
 }
 const baseFactor=ledger=>(ledger?.upgrades?.includes("logistics")?115:100)*(100+distinction(ledger).bonus)*(ledger?.upgrades?.includes("commissions")?115:100);
 function cashForecast(price,budget,rate){
  const missing=Math.max(0,price-budget);
  return {missing,seconds:missing?rate>0?Math.ceil(missing/rate):null:0};
 }
 const payback=(price,gain)=>gain>0?Math.ceil(price/gain):null;
 const baseIncome=(layout,ledger)=>Math.round(income(layout)*baseFactor(ledger)/1000000);
 const incomeWithFactor=(layout,factor)=>Math.round(income(layout)*factor*(100+layoutBonus(layout).bonus)/100000000);
 const adjustedIncome=(layout,ledger)=>incomeWithFactor(layout,baseFactor(ledger));
 // Sessions replace a floor layout or a case ledger instead of mutating it.
 // A budget-only write doesn't change either input to the payroll formula.
 function payrollReader(){
  const rates=new WeakMap();
  let stamp,stampedFactor,lastFloors,lastFactor,lastTotal=0;
  function factorFor(ledger){
   if(stampedFactor===undefined||stamp!==ledger){stamp=ledger;stampedFactor=baseFactor(ledger);}
   return stampedFactor;
  }
  function value(layout,factor){
   const cached=rates.get(layout);
   if(cached?.factor===factor)return cached.rate;
   const rate=incomeWithFactor(layout,factor);rates.set(layout,{factor,rate});return rate;
  }
  return {
   floor(layout,ledger){return value(layout,factorFor(ledger));},
   total(floors,ledger){
    const factor=factorFor(ledger);
    if(floors!==lastFloors||factor!==lastFactor){
     lastTotal=floors.reduce((sum,f)=>sum+value(f.layout,factor),0);
     lastFloors=floors;lastFactor=factor;
    }
    return lastTotal;
   }
  };
 }
 function nextPay(layout,ledger,id){
  const worker=layout.find(o=>o.id===id&&catalog[o.type]?.role);
  if(!worker||tier(worker)>=3)return null;
  const before=adjustedIncome(layout,ledger);
  const after=adjustedIncome(layout.map(o=>o===worker?{...o,career:{tier:tier(o)+1,xp:xp(o)}}:o),ledger);
  return after-before;
 }
 function incomeDetails(layout,ledger){
  const base=layout.reduce((sum,o)=>sum+(catalog[o.type]?.income||0),0),staff=income(layout);
  const logistics=ledger?.upgrades?.includes("logistics")?15:0;
  const mandate=ledger?.upgrades?.includes("commissions")?15:0;
  const rank=distinction(ledger).bonus,plan=layoutBonus(layout).bonus;
  const afterSupply=Math.round(staff*(100+logistics)/100);
  const afterRank=Math.round(staff*(100+logistics)*(100+rank)/10000);
  const afterMandate=baseIncome(layout,ledger),total=adjustedIncome(layout,ledger);
  return {base,total,staffCount:layout.filter(o=>catalog[o.type]?.role).length,
   bonuses:[
    {key:"training",amount:staff-base,percent:null},
    {key:"supply",amount:afterSupply-staff,percent:logistics},
    {key:"rank",amount:afterRank-afterSupply,percent:rank},
    {key:"mandate",amount:afterMandate-afterRank,percent:mandate},
    {key:"layout",amount:total-afterMandate,percent:plan}
   ]};
 }
 const DAY=86400000,WEEK=604800000,weekSlot=ts=>Math.floor((ts+259200000)/WEEK),daySlot=ts=>Math.floor(ts/DAY);
 const plan=(layout,budget,serial,level=1,demo=false,market=false)=>({layout,budget,serial,level,...(demo?{demo:true}:{}),...(market?{market:true}:{})});
 // The original floor is ten by eight half-cells. Never let BFS use the two
 // unused rows of the square office grid to route around blocked passages.
 class Floor extends root.OfficeSubGridSystem{
  inside(p){return super.inside(p)&&p.z<8;}
  _entries(type,rect,rot){return super._entries(model(type),rect,rot);}
  _passages(type,rect,rot){return super._passages(model(type),rect,rot);}
 }
 function grid(layout){
  const g=new Floor(5).rebuild(layout,bounds);
  for(const column of g.cells)for(const c of column)if(c.z>=8)c.isWalkable=false;
  return g;
 }
 // New contracts are investments; payroll stays on the existing rates.
 const intakeSeconds={sysadmin:210,security:225,ceo:330};
 const contractSeconds=[0,0,360,450,600,720];
 const refundRate=.55;
 function legacyCost(type,count,sell){
  const entry=catalog[type];
  if(entry?.price){const amount=Math.round(entry.price*(1+.16*Math.max(0,count-(sell?1:0))));return sell?Math.floor(amount*refundRate):amount;}
  return sell?prices.getObjectSellRefund(type,count):prices.getDynamicObjectCost(type,count);
 }
 function cost(layout,type,sell=false,market=false){
  const entry=catalog[type],copies=layout.filter(o=>o.type===type);
  if(sell)return legacyCost(type,entry?.role?copies.filter(o=>o.paidPrice===undefined).length:copies.length,true);
  if(!market||!entry?.role)return legacyCost(type,copies.length,false);
  const base=entry.income*(intakeSeconds[type]||contractSeconds[entry.floor]);
  const count=copies.length,growth=100+28*count+3*count*count;
  return Math.ceil(base*growth/10000)*100;
 }
 function refund(layout,item){
  return item.paidPrice===undefined?cost(layout,item.type,true):Math.floor(item.paidPrice*refundRate);
 }
 const isEntrance=p=>p.x<2&&p.z>=4&&p.z<=6;
 function obstruction(layout,o){
  const fault=(code,cells=[],item=null)=>({code,cells,item});
  if(!Object.hasOwn(catalog,o.type)||![o.x,o.y].every(n=>Number.isInteger(n*2)&&Number.isFinite(n))||
     ![0,1,2,3].includes(o.rot))return fault("invalid");
  const g=grid(layout),test=g.canPlace(model(o.type),bounds(o),o.rot);
  // Report the same failed zones as the grid validator; no independent collision rule.
  if(!test.valid){
   const slots=(c,key)=>c?.[key]||[];
   if(test.reason==="occupied"){
    const solid=test.occupied.filter(p=>g.getCell(p)?.occupiedById);
    if(solid.length)return fault("occupied",solid);
    const reserved=test.occupied.filter(p=>slots(g.getCell(p),"interactionSlots").length||slots(g.getCell(p),"passageSlots").length);
    return fault("reserved",reserved);
   }
   if(test.reason==="blocked-entry"){
    const cells=test.entries.filter(p=>{
     const c=g.getCell(p);
     return !c||c.occupiedById||slots(c,"passageSlots").length||
      slots(c,"interactionSlots").some(s=>!(s.type==="work"&&p.type==="work"));
    });
    return fault("entry",cells,o);
   }
   if(test.reason==="out-of-bounds")return fault("edge");
   return fault("reserved",[...test.entries,...test.passages].filter(p=>g.inside(p)),o);
  }
  const entrance=test.occupied.filter(isEntrance);
  if(entrance.length)return fault("door",entrance);
  const next=grid([...layout,o]),reachable=next.accessibleObjects(door);
  const lost=[...next.objects.values()].find(record=>record.entries.length&&!reachable.has(record.object));
  return lost?fault("route",lost.entries,lost.object):null;
 }
 function check(layout,o){return !obstruction(layout,o);}
 function initial(){return {layout:[],budget:160000,serial:0};}
 function inspectChange(plan,event){
  const {layout,budget,serial,level=1,demo=false,market=false}=plan,{action,id,x,y,rot}=event;
  const old=layout.find(item=>item.id===id),rest=layout.filter(item=>item!==old);
  const allow=next=>({next,issue:null});
  const deny=(code,cells=[],item=null)=>({next:null,issue:{code,cells,item}});
  if(action==="sell"&&old)return allow({...plan,layout:rest,budget:Math.min(MAX_BUDGET,budget+(demo?0:refund(layout,old)))});
  const buying=action==="buy";
  if(!buying&&(action!=="move"||!old))return deny("invalid");
  const type=buying?event.type:old.type;
  const item={id:buying?serial+1:id,type,x,y,rot,...(old?.career?{career:old.career}:{})};
  if(!Object.hasOwn(catalog,type))return deny("invalid");
  if(!availableOn(type,level))return deny("floor");
  const issue=obstruction(rest,item);
  if(issue)return {next:null,issue};
  const debit=buying&&!demo?cost(layout,type,false,market):0;
  if(debit>budget)return deny("budget");
  if(buying&&!demo&&market&&catalog[type].role)item.paidPrice=debit;
  else if(old?.paidPrice!==undefined)item.paidPrice=old.paidPrice;
  return allow({...plan,layout:[...rest,item],budget:budget-debit,serial:Math.max(serial,item.id)});
 }
 const change=(plan,event)=>inspectChange(plan,event).next;
 function layoutImpact(before,after,ledger){
  if(!after)return null;
  const from=adjustedIncome(before.layout,ledger),to=adjustedIncome(after.layout,ledger);
  const old=layoutBonus(before.layout),current=layoutBonus(after.layout);
  return {budgetDelta:after.budget-before.budget,from,to,delta:to-from,
   lost:[...(old.network&&!current.network?["network"]:[]),...(old.lounge&&!current.lounge?["lounge"]:[]),
    ...equipmentStatus(before.layout).filter(e=>e.active&&!equipmentStatus(after.layout).some(a=>a.id===e.id&&a.active)).map(e=>e.id)],
   gained:[...(!old.network&&current.network?["network"]:[]),...(!old.lounge&&current.lounge?["lounge"]:[]),
    ...equipmentStatus(after.layout).filter(e=>e.active&&!equipmentStatus(before.layout).some(a=>a.id===e.id&&a.active)).map(e=>e.id)]};
 }
 function staffIncome(layout,ledger){
  const factor=baseFactor(ledger)*(100+layoutBonus(layout).bonus)/100000000;
  return new Map(layout.filter(o=>catalog[o.type]?.role).map(o=>[o.id,Math.round(payroll(o)*factor)]));
 }
 const buildCells=Array.from({length:80},(_,i)=>({x:Math.floor(i/8)/2,y:(i%8)/2}))
  .sort((a,b)=>(a.x-2)**2+(a.y-1.5)**2-((b.x-2)**2+(b.y-1.5)**2));
 function firstPlacement(plan,event){
  for(const p of buildCells){
   if(change(plan,{...event,...p}))return {...p};
  }
  return null;
 }
 function engine(legacy,demo=false){
  const first=legacy.CASES.map((file,i)=>({...file,level:1,reward:[12,21,34][i],
   stages:file.stages.map((stage,j)=>({...stage,options:stage.options.map((o,k)=>({...o,seconds:[4,6,8][i]+2*j+3*k}))}))}));
  const second=[
   {id:"signal",level:2,title:"Разрыв в журнале",description:"Сверьте учебные журналы цифрового архива.",reward:21,stages:[
    {title:"Разбор журнала",options:[{id:"signal_logs",role:"analyst",title:"Сверить даты записей",seconds:5,quality:1},{id:"signal_map",role:"forensics",title:"Восстановить цепочку событий",seconds:8,quality:2}]},
    {title:"Заключение",options:[{id:"signal_report",role:"forensics",title:"Подготовить заключение",seconds:6,quality:1},{id:"signal_review",role:"analyst",title:"Перепроверить противоречия",seconds:9,quality:2}]}]},
   {id:"mirror",level:2,title:"Лишняя копия",description:"У двух учебных записей одинаковая метка. Найдите исходную.",reward:32,stages:[
    {title:"Сравнение копий",options:[{id:"mirror_pair",role:"forensics",title:"Сопоставить копии",seconds:6,quality:1},{id:"mirror_dates",role:"analyst",title:"Изучить хронологию",seconds:9,quality:2}]},
    {title:"Итог",options:[{id:"mirror_final",role:"analyst",title:"Подтвердить оригинал",seconds:7,quality:1},{id:"mirror_full",role:"forensics",title:"Подготовить полное досье",seconds:10,quality:2}]}]},
   {id:"waypoint",level:2,title:"Маршрут без отметки",description:"На учебном плане исчезла одна отметка. Сопоставьте маршрут с реестром и объясните расхождение.",reward:44,stages:[
    {title:"Восстановление маршрута",options:[{id:"waypoint_map",role:"mapper",title:"Собрать маршрут на карте",seconds:5,quality:2},{id:"waypoint_archive",role:"analyst",title:"Сверить маршрут с архивом",seconds:8,quality:1}]},
    {title:"Сверка отметок",options:[{id:"waypoint_audit",role:"auditor",title:"Проверить реестр отметок",seconds:6,quality:2},{id:"waypoint_compare",role:"forensics",title:"Сравнить версии карты",seconds:9,quality:1}]}]}
  ];
  const third=[
   {id:"sealed",level:3,title:"Печать на конверте",description:"Соберите заключение по муляжу архивного конверта. В деле участвуют отдел, лаборатория и экспертиза.",reward:74,stages:[
    {title:"Проверка описи",options:[{id:"sealed_index",role:"search",floor:1,title:"Сверить опись отдела",seconds:7,quality:1},{id:"sealed_signoff",role:"lead",floor:1,title:"Перепроверить акты отдела",seconds:10,quality:2}]},
    {title:"Сверка с лабораторией",options:[{id:"sealed_lab",role:"forensics",floor:2,title:"Поднять результаты лаборатории",seconds:8,quality:1},{id:"sealed_audit",role:"auditor",floor:2,title:"Проверить расхождения в журнале",seconds:11,quality:2}]},
    {title:"Очная экспертиза",options:[{id:"sealed_material",role:"materials",floor:3,title:"Сравнить материалы конверта",seconds:7,quality:1},{id:"sealed_restore",role:"restore",floor:3,title:"Восстановить фрагмент маркировки",seconds:11,quality:2}]}]},
   {id:"edition",level:3,title:"Утраченная страница",description:"Две версии вымышленного документа противоречат друг другу. Найдите недостающий фрагмент и соберите отчёт.",reward:105,stages:[
    {title:"Восстановление",options:[{id:"edition_fiber",role:"materials",floor:3,title:"Сравнить образцы бумаги",seconds:8,quality:1},{id:"edition_restore",role:"restore",floor:3,title:"Восстановить страницу",seconds:13,quality:2}]},
    {title:"Поиск исходного листа",options:[{id:"edition_copy",role:"analyst",floor:2,title:"Сверить архивные карточки",seconds:9,quality:1},{id:"edition_map",role:"mapper",floor:2,title:"Сопоставить схему хранения",seconds:12,quality:2}]},
    {title:"Общее заключение",options:[{id:"edition_search",role:"search",floor:1,title:"Подтвердить результаты сверки",seconds:9,quality:1},{id:"edition_lead",role:"lead",floor:1,title:"Утвердить полное досье",seconds:13,quality:2}]}]}
  ];
  const STORY=[...first,...second,...third];
  const lead=(id,title,options)=>({title,options:options.map(([role,floor,title,seconds],i)=>({id:id+"-"+i,title,role,floor,seconds,quality:i+1}))});
  const foundation=[
   lead("final-map","Восстановить цепочку",[
    ["search",1,"Сопоставить описи отделов",12],["lead",1,"Проверить цепочку по актам отдела",17]]),
   lead("final-proof","Разрешить противоречие",[
    ["forensics",2,"Сверить журнал лаборатории",13],["auditor",2,"Разобрать расхождения в реестре",18]]),
   lead("final-archive","Проверить оригинал",[
    ["materials",3,"Проверить бумагу и чернила",14],["restore",3,"Восстановить повреждённый фрагмент",19]]),
   lead("final-sign","Подписать единое заключение",[
    ["lead",1,"Утвердить краткое заключение",12],["auditor",2,"Сдать полный отчёт с приложениями",18]])
  ];
  const finale={id:finalId,level:3,title:"Операция «Свод»",description:"Три отдела объединяют свои материалы, чтобы закрыть архивное дело филиала. Четыре этапа, итоговый отчёт и постоянный бонус штаба.",reward:160,stages:foundation,kind:"final"};
  const contracts=[
   ["Двойная опись","В двух описях учебного фонда отличаются номера. Сверьте картотеку и заключение.",0,1,86],
   ["Чистый лист","У учебного оригинала пропала часть записи. Сопоставьте листы и восстановите фрагмент.",1,2,94],
   ["Передача архива","Три отдела передают вымышленную коллекцию. Сведите отчёты и подтвердите комплектность.",2,3,102],
   ["Папка без метки","В учебный архив попала неучтённая папка. Определите её место в описи.",0,2,90],
   ["Пустая ячейка","На плане хранения есть пустое место. Уточните историю перемещения и сверку.",1,3,98],
   ["Три подписи","Три вымышленных отчёта расходятся. Объедините их в итоговое заключение.",0,3,106]
  ];
  const veteranStages=[
   lead("field-study","Изучить сводную опись",[
    ["search",1,"Сопоставить каталог с описью",13],["lead",1,"Утвердить разбор по отделам",17]]),
   lead("lab-study","Уточнить происхождение записи",[
    ["forensics",2,"Разобрать расхождения в карточках",14],["auditor",2,"Перепроверить спорную хронологию",19]]),
   lead("archive-study","Подготовить контрольный образец",[
    ["materials",3,"Проверить эталонный лист",15],["restore",3,"Собрать образец для архива",21]])
  ].map((stage,i)=>({...stage,options:stage.options.map(o=>({...o,minTier:i===1?1:2}))}));
  const priorityStage=(id,title,options)=>({title,options:options.map(([role,floor,minTier,title,seconds],i)=>({id:id+"-"+i,title,role,floor,seconds,quality:i+1,minTier}))});
  const priorityFiles=[
   {id:"priority-atlas",level:3,kind:"priority",milestone:30,title:"Возвращённый атлас",reward:95,
    description:"В муниципальной коллекции обнаружили атлас с перепутанными листами. Собери полную опись, не меняя оригиналы.",
    stages:[
     priorityStage("atlas-register","Разобрать опись",[["search",1,2,"Сверить описи фонда",13],["lead",1,2,"Подтвердить перечень листов",18]]),
     priorityStage("atlas-map","Восстановить порядок",[["analyst",2,1,"Разложить копии по датам",12],["mapper",2,2,"Собрать карту листов",16]]),
     priorityStage("atlas-paper","Проверить оригинал",[["materials",3,2,"Сверить сорт бумаги",15],["restore",3,2,"Оформить паспорт листов",20]])]},
   {id:"priority-archive",level:3,kind:"priority",milestone:45,title:"Архив после ливня",reward:140,
    description:"После протечки коллекцию перенесли в другой зал. Восстанови реестр и собери отчёт о состоянии экспонатов.",
    stages:[
     priorityStage("rain-restore","Осмотр фонда",[["restore",3,2,"Оценить состояние листов",15],["materials",3,3,"Составить карту повреждений",21]]),
     priorityStage("rain-register","Сверка записей",[["forensics",2,2,"Сверить копии записей",14],["auditor",2,2,"Собрать журнал расхождений",18]]),
     priorityStage("rain-reserve","Возвращение фонда",[["lead",1,2,"Закрыть акт перемещения",15],["search",1,3,"Подготовить поштучную опись",21]])]},
   {id:"priority-exhibit",level:3,kind:"priority",milestone:65,title:"Большая выставка",reward:220,
    description:"Три отдела готовят итоговую выставку учебного фонда. Подготовь каталог, проверь материалы и утверди экспозицию.",
    stages:[
     priorityStage("show-map","План залов",[["mapper",2,2,"Собрать схему залов",16],["auditor",2,3,"Сверить все точки выдачи",22]]),
     priorityStage("show-cover","Проверка экспонатов",[["materials",3,3,"Подготовить паспорта",17],["restore",3,3,"Собрать полный альбом",23]]),
     priorityStage("show-list","Сводка фонда",[["analyst",1,2,"Свести каталоги",15],["search",1,3,"Проверить все карточки",20]]),
     priorityStage("show-final","Утверждение",[["lead",1,3,"Подписать экспозицию",18],["auditor",2,3,"Сдать контрольный отчёт",24]])]}
  ];
  const EXPANSION=[
   {id:"dispatch-calendar",level:4,title:"Календарь отделов",reward:120,description:"Сведи заявки трёх отделов в единый учебный календарь, чтобы команды успевали передавать материалы.",
    stages:[
     priorityStage("calendar-queue","Расставить приоритеты",[["dispatch",4,1,"Разнести заявки по окнам",11],["logistician",4,1,"Проверить пропускную способность",15]]),
     priorityStage("calendar-lab","Сверить готовность",[["analyst",2,1,"Собрать список готовых копий",13],["forensics",2,1,"Подтвердить цифровой реестр",17]]),
     priorityStage("calendar-hand","Утвердить передачу",[["dispatch",4,1,"Подписать график",12],["logistician",4,2,"Согласовать запасной маршрут",18]])]},
   {id:"dispatch-relay",level:4,title:"Эстафета отделов",reward:145,description:"Организуй передачу учебной коллекции между этажами и разложи поступления по фондам.",
    stages:[
     priorityStage("relay-archive","Принять опись",[["materials",3,1,"Сверить бумажную опись",14],["restore",3,1,"Сверить обновлённые паспорта",18]]),
     priorityStage("relay-sort","Распределить окна",[["logistician",4,1,"Назначить порядок передач",15],["dispatch",4,2,"Развести заявки по фондам",20]]),
     priorityStage("relay-finish","Закрыть смену",[["dispatch",4,1,"Свести журнал смены",14],["logistician",4,2,"Утвердить резервные окна",20]])]},
   {id:"director-budget",level:5,title:"Портфель штаба",reward:180,description:"Дирекция выбирает следующий учебный проект. Сравни предложения и проверь, что у отделов хватит ресурсов.",
    stages:[
     priorityStage("portfolio-plan","Сравнить инициативы",[["strategist",5,1,"Выбрать приоритет",15],["controller",5,1,"Оценить портфель проектов",19]]),
     priorityStage("portfolio-resources","Оценить ресурсы",[["dispatch",4,1,"Собрать сроки отделов",14],["logistician",4,2,"Посчитать резерв мощности",19]]),
     priorityStage("portfolio-decision","Утвердить проект",[["strategist",5,1,"Утвердить короткий план",17],["controller",5,2,"Подписать развёрнутую программу",22]])]},
   {id:"director-summit",level:5,title:"Годовой совет",reward:235,description:"Подведи итог работы всех пяти этажей и подготовь совместный отчёт для учебного совета.",
    stages:[
     priorityStage("council-field","Отчёт полевого отдела",[["search",1,1,"Свести список дел",13],["lead",1,2,"Проверить итоговый реестр",19]]),
     priorityStage("council-lab","Отчёт лаборатории",[["forensics",2,1,"Проверить цифровой фонд",15],["mapper",2,2,"Собрать карту коллекции",20]]),
     priorityStage("council-expert","Отчёт экспертов",[["materials",3,1,"Составить сводку образцов",15],["restore",3,2,"Сверить паспорта оригиналов",21]]),
     priorityStage("council-ops","Отчёт координации",[["dispatch",4,1,"Подтвердить графики",15],["logistician",4,2,"Закрыть журнал передач",21]]),
     priorityStage("council-final","Решение дирекции",[["controller",5,1,"Подписать итоговый отчёт",18],["strategist",5,2,"Утвердить программу филиала",24]])]}
  ];
  const certification=[
   ["Приёмка лаборатории","Подготовь помещение под цифровой архив: оформи пропуска, опись и порядок приёма.","branch_reception",1,
    ["Пропускной режим","search","Сверить список смен","lead","Утвердить правила доступа"],
    ["Приём архива","analyst","Заполнить карточку архива","search","Сверить комплект документов"]],
   ["Защита заключения","Представь учебному совету маршрут и докажи, что по нему можно найти оригинал.","branch_scanner",2,
    ["Проверка маршрута","mapper","Собрать схему хранения","analyst","Восстановить порядок выдачи"],
    ["Защита заключения","auditor","Сопоставить каталог с выводами","forensics","Приложить сверку цифровых копий"]],
   ["Передача коллекции","Сверь карточки образцов и подготовь акт для нового отдела координации.","branch_archive",3,
    ["Паспорта коллекции","materials","Проверить маркировку образцов","restore","Восстановить старые этикетки"],
    ["Приёмка фонда","restore","Составить перечень оригиналов","materials","Подготовить паспорта с описаниями"]],
   ["Допуск дирекции","Проведи контрольную передачу между отделами и подпиши план резервной смены.","branch_map",4,
    ["Передача заявок","dispatch","Свести очереди отделов","logistician","Распределить нагрузку по сменам"],
    ["Резервная смена","logistician","Согласовать запасное окно","dispatch","Перестроить маршрут для всех этажей"]]
  ].map(([title,description,equipment,level,...steps])=>{
   const id="certification-"+(level+1),min=level===4?2:1;
   return {id,title,description,equipment,level,target:level+1,kind:"certification",reward:[0,14,30,55,80][level],
    stages:steps.map(([stage,a,x,b,y],i)=>priorityStage(id+"-"+i,stage,[[a,level,min,x,14+i*2],[b,level,min,y,19+i*2]]))};
  });
  const preparations=[
   ["Архив с нуля","Составь резервную опись, пока готовится лаборатория.","analyst","search","lead"],
   ["Учебная копия","Наладь выдачу цифровых копий и проверь первые результаты.","analyst","forensics","auditor"],
   ["Паспорт коллекции","Собери паспорта образцов до передачи коллекции.","materials","restore","materials"],
   ["Репетиция передачи","Проверь, как отделы распределят заявки в загруженную смену.","dispatch","logistician","dispatch"]
  ].map(([title,description,a,b,c],i)=>{
   const level=i+1,id="preparation-"+level;
   return {id,title,description,level,kind:"preparation",reward:[10,24,44,65][i],
    stages:[lead(id+"-plan","Подготовить комплект",[[a,level,"Сверить список",9],[b,level,"Подготовить полный комплект",13]]),
     lead(id+"-result","Принять работу",[[a,level,"Сдать опись",10],[c,level,"Оформить развёрнутый отчёт",16]])]};
  });
  // Named projects are finite, optional and bound to the active furnishing of
  // a department. Stable IDs preserve in-flight assignments across releases.
  const projects=[
   [["field-archive","Цифровой журнал приёмки","Настрой приём учебных материалов: от стойки пропусков до карточки архива.","branch_reception",180000,
     [["Регистрация","search","Сверить список гостей","lead","Подготовить пропуска заранее"],
      ["Журнал","analyst","Заполнить карточки вручную","analyst","Настроить единый шаблон"],
      ["Сдача","search","Принять пробную смену","lead","Проверить спорные заявки"]]],
    ["field-handover","Первая выдача архива","Собери входящие заявки и проведи пробную выдачу. Сервер связывает два разных рабочих места.","server",245000,
     [["Комплект","analyst","Собрать учебный пакет","lead","Разделить выдачу по приоритету"],
      ["Учёт","search","Провести одну пробную выдачу","search","Проверить выдачу и возврат"],
      ["Смена","lead","Утвердить краткий отчёт","analyst","Автоматизировать сверку журнала"]]]],
   [["lab-index","Индекс цифрового фонда","Построй индекс учебных копий и проверь, что их можно быстро найти.","branch_scanner",650000,
     [["Копии","forensics","Сверить контрольную выборку","auditor","Проверить спорные дубликаты"],
      ["Каталог","analyst","Назначить метки","mapper","Собрать карту коллекции"],
      ["Поиск","forensics","Прогнать один контрольный запрос","forensics","Сопоставить результаты по всему фонду"]]],
    ["lab-audit","Двойной контроль выдачи","Настрой передачу копий без потерь между станциями лаборатории.","server",970000,
     [["Очередь","analyst","Свести текущие заявки","auditor","Найти лаги и повторные запросы"],
      ["Сверка","forensics","Проверить карточку выдачи","mapper","Проверить все маршруты выдачи"],
      ["Акт","auditor","Принять базовый комплект","forensics","Утвердить резервные копии"]]]],
   [["expert-passports","Паспорта коллекции","Опиши состояние материалов и подготовь фонд к передаче, используя витрину образцов.","branch_archive",1750000,
     [["Маркировка","materials","Подписать образцы","restore","Восстановить архивные ярлыки"],
      ["Состояние","restore","Составить перечень","materials","Разобрать спорные образцы"],
      ["Приём","materials","Сдать базовый комплект","restore","Подготовить паспорта по каждому оригиналу"]]],
    ["expert-reserve","Резервная коллекция","Подготовь запасной комплект и организуй зону отдыха для длинной смены.","lounge",2500000,
     [["Резерв","materials","Отобрать дубликаты","materials","Собрать резерв по типам материалов"],
      ["Упаковка","restore","Подписать упаковки","restore","Разработать защитные папки"],
      ["Проверка","materials","Сверить номера","materials","Воссоздать опись по резерву"]]]],
   [["ops-routing","Единая карта поставок","Проведи учебную передачу между отделами и проложи запасные маршруты.","branch_map",3600000,
     [["Маршруты","dispatch","Схематично отметить путь","logistician","Перестроить маршрут для двух смен"],
      ["Нагрузка","logistician","Развести две заявки","dispatch","Согласовать все узкие места"],
      ["Прогон","dispatch","Провести одну передачу","logistician","Проверить резервную передачу"]]],
    ["ops-shifts","Координация смен","Подготовь режим взаимной подмены для длинной смены с отдельной зоной отдыха.","lounge",5100000,
     [["График","dispatch","Составить сетку смен","dispatch","Развести пики выдачи по времени"],
      ["Подмена","logistician","Назначить резерв","logistician","Согласовать подмены на всех участках"],
      ["Итог","dispatch","Передать короткую памятку","logistician","Защитить план перед новой дирекцией"]]]]
  ].flatMap((set,index)=>set.map(([id,title,description,equipment,funding,phases],slot)=>{
   const level=index+1,idFull="project-"+id,base=[0,37,42,47,51][level];
   return {id:idFull,kind:"project",level,slot,title,description,equipment,funding,reward:level*9,
    stages:phases.map(([title,a,x,b,y],i)=>priorityStage(idFull+"-"+i,title,[
     [a,level,1,x,base+slot*8+i*6],[b,level,2,y,base+slot*8+i*6+18]
    ]))};
  }));
  const firstReceipt=s=>s.completed.find(r=>first.some(f=>f.id===r.id))?.finishedAt;
  function campaignAvailable(s,file){
   if(demo)return true;
   if(firstReceipt(s)===undefined||maxFloor(s)<file.level)return false;
   if(file.kind==="preparation")return true;
   if(file.kind==="project")return closed(s,preparations[file.level-1].id)&&(!file.slot||
    closed(s,projects.find(p=>p.level===file.level&&!p.slot).id));
   if(file.kind==="procurement")return closed(s,preparations[file.level-1].id)&&
    (file.slot===1||closed(s,"procurement-"+file.level+"-"+(file.slot-1)));
   const requirements=[null,first[1].id,"waypoint",finalId,"dispatch-relay"];
   return closed(s,requirements[file.level]);
  }
  const campaignKind=file=>["certification","preparation","procurement","project"].includes(file?.kind);
  const campaignRelease=(s,file)=>({eligible:campaignAvailable(s,file)});
  const procurementTitles=["Инвентаризация","Приём материалов","План снабжения","Проверка комплекта","Сверка заявок","Резерв отдела"];
  function procurementFile(level,slot){
   const source=preparations[level-1],id="procurement-"+level+"-"+slot;
   const titles=["Проверка заявки","Согласование сметы","Сверка поставки"];
   const descriptions=[["Сверить список позиций","Проверить комплектность"],["Подтвердить расчёт","Сравнить статьи расходов"],["Принять поставку","Проверить по ведомости"]];
   return {id,kind:"procurement",level,slot,title:procurementTitles[(slot-1)%procurementTitles.length]+" · "+slot,
    description:"Выполни заказ отдела, чтобы пополнить бюджет на следующий этаж.",reward:level*2,
    stages:titles.map((title,i)=>({title,options:source.stages[(i+slot)%2].options.map((o,j)=>({
     ...o,id:id+"-"+i+"-"+j,title:descriptions[i][j],seconds:35+i*5+j*8,quality:j+1
    }))}))};
  }
  function procurement(s,level){
   if(demo||level<1||level>=5)return null;
   const index=1+s.completed.filter(r=>r.id.startsWith("procurement-"+level+"-")).length;
   if(index>procurementLimit)return null;
   const file=procurementFile(level,index);
   return campaignAvailable(s,file)?file:null;
  }
  const CASES=[...STORY,finale],byId=new Map([...CASES,...priorityFiles,...EXPANSION,...certification,...preparations,...projects].map(f=>[f.id,f]));
  function priorityUnlocked(s,file){
   const i=priorityFiles.indexOf(file);
   return i>=0&&(demo||closed(s,finalId)&&s.reputation>=file.milestone&&(i===0||closed(s,priorityFiles[i-1].id)));
  }

  const contractFile=(slot,index)=>{
   if(index===6)return {id:"weekly-"+slot+"-6",level:3,title:"Экспертная проверка",description:"Три отдела сверяют учебный архив. На первом и третьем этапах нужен специалист II уровня или выше.",reward:175,kind:"weekly",slot,expert:true,stages:veteranStages};
   const [title,description,a,b,reward]=contracts[index];
   return {id:"weekly-"+slot+"-"+index,level:3,title,description,reward,kind:"weekly",slot,
    stages:[foundation[a],foundation[b]]};
  };
  const interoffice=[
   {title:"Межэтажная проверка: выставка",description:"Соберите учебную экспозицию: опись, карта залов, подготовка образцов, передача и утверждение.",
    order:[1,2,3,4,5],roles:[
     ["search","lead","Поднять заявки отделов","Сверить опись всей выставки"],
     ["mapper","auditor","Расставить залы на схеме","Проверить пропускную способность залов"],
     ["materials","restore","Проверить учебные образцы","Подготовить паспорта оригиналов"],
     ["dispatch","logistician","Назначить время передачи","Развести потоки по резервным окнам"],
     ["strategist","controller","Утвердить общий план","Свести ресурсы всех залов"]]},
   {title:"Межэтажная проверка: резервный фонд",description:"Подготовьте вымышленную учебную коллекцию к переезду без потери регистрационных данных.",
    order:[5,1,3,2,4],roles:[
     ["analyst","search","Сверить регистрационные карточки","Проверить пропуски в архивной книге"],
     ["analyst","forensics","Свести цифровую копию","Проверить целостность учебных журналов"],
     ["restore","materials","Подготовить защитные папки","Проверить условия для оригиналов"],
     ["logistician","dispatch","Назначить порядок переноса","Проверить готовность всех отделов"],
     ["controller","strategist","Выбрать резерв фонда","Утвердить два плана переезда"]]},
   {title:"Межэтажная проверка: открытый день",description:"Согласуйте план учебного открытого дня, проверьте доступность материалов и передайте программу.",
    order:[4,2,1,3,5],roles:[
     ["lead","analyst","Распределить задачи отдела","Проверить готовность учебных систем"],
     ["forensics","mapper","Подготовить цифровую витрину","Проверить навигацию по коллекции"],
     ["materials","restore","Выбрать экспонаты","Собрать комплект пояснений к ним"],
     ["dispatch","logistician","Согласовать заявку","Распределить резервные окна программы"],
     ["strategist","controller","Утвердить расписание","Рассчитать запас бюджета программы"]]}
  ];
  function interofficeFile(slot){
   const variant=interoffice[slot%interoffice.length];
   return {id:"coordination-"+slot,level:5,title:variant.title,description:variant.description,reward:165,kind:"coordination",slot,
    stages:variant.order.map((floor,i)=>{
     const [a,b,x,y]=variant.roles[floor-1];
     return priorityStage("coord-"+floor,"Этаж "+floor+": "+x,[[a,floor,1,x,11+i],[b,floor,2,y,16+i]]);
    })};
  }
  const exercises=[
   ["Сортировка учебного фонда","Распредели учебные карточки по каталогам и сверь реестр.",0,1,32],
   ["Контрольный образец","Сверь карточки и сравни материалы учебного образца.",1,2,34],
   ["Единая опись","Проверь оригинал из учебной коллекции и сдай общую опись.",2,3,36],
   ["Рабочая сверка","Сопоставь каталоги вымышленного фонда и проверь оригинал.",0,2,33]
  ];
  function exerciseFile(slot){
   const [title,description,a,b,reward]=exercises[slot%exercises.length];
   return {id:"practice-"+slot,level:3,title,description,reward,kind:"practice",slot,stages:[foundation[a],foundation[b]]};
  }
  function resolveFile(id){
   if(typeof id!=="string")return null;
   if(byId.has(id))return byId.get(id);
   const order=/^procurement-([1-4])-([1-9]|1[0-8])$/.exec(id);
   if(order)return procurementFile(+order[1],+order[2]);
   const coordination=/^coordination-(0|[1-9]\d{0,7})$/.exec(id);
   if(coordination)return interofficeFile(+coordination[1]);
   const daily=/^practice-(0|[1-9]\d{0,7})$/.exec(id);
   if(daily)return exerciseFile(+daily[1]);
   const m=/^weekly-(0|[1-9]\d{0,7})-([0-6])$/.exec(id);
   if(!m)return null;
   const slot=+m[1],idx=+m[2];
   return idx===6||Math.floor(idx/3)===slot%2?contractFile(slot,idx):null;
  }
  const storyDone=s=>STORY.filter(f=>closed(s,f.id)).length;
  const finaleAvailable=s=>!closed(s,finalId)&&(demo||s.expertFloor===true&&storyDone(s)===STORY.length);
  const weeklyEnabled=s=>demo||closed(s,finalId);
  const expertEnabled=s=>demo||countContracts(s)>=3;
  function weekly(s,now=Date.now()){
   const slot=weekSlot(now);
   if(!weeklyEnabled(s)||!time(now)||slot<0)return [];
   return [...Array.from({length:3},(_,i)=>contractFile(slot,(slot%2)*3+i)),...(expertEnabled(s)?[contractFile(slot,6)]:[])];
  }
  const coordinationEnabled=s=>maxFloor(s)>=5&&closed(s,"director-summit");
  const coordination=(s,now=Date.now())=>coordinationEnabled(s)&&time(now)?interofficeFile(weekSlot(now)):null;
  const daily=(s,now=Date.now())=>weeklyEnabled(s)&&time(now)?exerciseFile(daySlot(now)):null;
  const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER-60000;
  const payout=(file,q)=>({quality:q,reward:Math.round(file.reward*(1+(q-file.stages.length)*(file.kind==="coordination"?.10:.25))),reputation:q});
  const duration=(opt,upgrades,atTier=1)=>demo?0:Math.round(opt.seconds*1000*(upgrades.includes("terminal")?.85:1)*(upgrades.includes("training")?.8:1)*(upgrades.includes("workflow")?.88:1)*grades[atTier].speed/100);
  function cleanWorker(worker,opt,level){
   return worker&&[1,2,3].includes(worker.tier)&&worker.tier>=(opt.minTier||1)&&worker.floor===(opt.floor||level)&&Number.isSafeInteger(worker.id)&&worker.id>0?
    {floor:worker.floor,id:worker.id,tier:worker.tier}:null;
  }
  const nextFile=(s,level)=>(level<=3?STORY:EXPANSION).find(f=>f.level===level&&!closed(s,f.id))||null;
  function available(s,level=1){
   const file=nextFile(s,level);
   if(level>=3&&level>maxFloor(s))return null;
   return file?.id==="mirror"&&!s.upgrades?.includes("terminal")?null:file;
  }
  function normalizeState(input){
   const completed=[],upgrades=[];
   let balance=0,reputation=0;
   for(const receipt of Array.isArray(input?.completed)?input.completed:[]){
    const file=resolveFile(receipt?.id),s={completed,reputation,expertFloor:input?.expertFloor===true};
    if(!file||closed(s,file.id)||!time(receipt.finishedAt)||receipt.finishedAt<(completed.at(-1)?.finishedAt??0)||
      !Number.isInteger(receipt.quality)||receipt.quality<file.stages.length||receipt.quality>file.stages.length*2)continue;
    if(file.level===3&&!demo&&(input?.expertFloor!==true||input?.unlockedFloor!==true||!closed(s,"waypoint")))continue;
    if(file.level>=4&&!demo&&(![4,5].includes(input?.expansion)||input.expansion<file.level||
      input?.expertFloor!==true||!closed(s,finalId)||!closed(s,floorRequirement[file.level])))continue;
    if(file.kind==="final"?!finaleAvailable(s):
       file.kind==="coordination"?!closed(s,"director-summit")||file.slot>weekSlot(receipt.finishedAt):
       file.kind==="weekly"?!weeklyEnabled(s)||file.expert&&!expertEnabled(s)||file.slot>weekSlot(receipt.finishedAt):
       file.kind==="practice"?!weeklyEnabled(s)||file.slot>daySlot(receipt.finishedAt):
       file.kind==="priority"?!priorityUnlocked(s,file):
       campaignKind(file)?!campaignAvailable({...s,unlockedFloor:input?.unlockedFloor,expansion:input?.expansion},file,receipt.finishedAt):
       nextFile(s,file.level)!==file)continue;
    const earned=payout(file,receipt.quality);
    completed.push({id:file.id,finishedAt:receipt.finishedAt,...earned});balance+=earned.reward;reputation+=earned.reputation;
   }
   if(input?.upgrades?.includes?.("terminal")&&(demo||balance>=TERMINAL_COST)){upgrades.push("terminal");if(!demo)balance-=TERMINAL_COST;}
   const unlockedFloor=demo||input?.unlockedFloor===true&&completed.some(r=>resolveFile(r.id).level===1)&&balance>=FLOOR_COST;
   if(unlockedFloor&&!demo)balance-=FLOOR_COST;
   const expertFloor=demo||input?.expertFloor===true&&unlockedFloor&&completed.some(r=>r.id==="waypoint")&&balance>=EXPERT_COST;
   if(expertFloor&&!demo)balance-=EXPERT_COST;
   let expansion=demo?5:0;
   if(!demo&&expertFloor&&[4,5].includes(input?.expansion)&&closed({completed},finalId)&&balance>=expansionCosts[4]){
    expansion=4;balance-=expansionCosts[4];
    if(input.expansion===5&&closed({completed},floorRequirement[5])&&balance>=expansionCosts[5]){expansion=5;balance-=expansionCosts[5];}
   }
   for(const id of ["training","logistics",...postProjects]){
    const price=upgradesCatalog[id].cost;
    if(input?.upgrades?.includes?.(id)&&(demo||unlockedFloor&&balance>=price&&(!upgradesCatalog[id].late||closed({completed},finalId)))){
     upgrades.push(id);if(!demo)balance-=price;
    }
   }
   const pending=input?.active,file=resolveFile(pending?.id),gate={completed,upgrades,unlockedFloor,expertFloor,expansion,reputation};
   let active=null;
   if(file&&file.level<=maxFloor(gate)&&(file.kind==="final"?finaleAvailable(gate):file.kind==="weekly"?weeklyEnabled(gate)&&(!file.expert||expertEnabled(gate))&&!closed(gate,file.id)&&file.slot===weekSlot(pending.startedAt):file.kind==="coordination"?coordinationEnabled(gate)&&!closed(gate,file.id)&&file.slot===weekSlot(pending.startedAt):file.kind==="practice"?weeklyEnabled(gate)&&!closed(gate,file.id)&&file.slot===daySlot(pending.startedAt):file.kind==="priority"?priorityUnlocked(gate,file)&&!closed(gate,file.id):campaignKind(file)?campaignAvailable(gate,file,pending.startedAt)&&!closed(gate,file.id):available(gate,file.level)?.id===file.id)&&time(pending.startedAt)&&pending.startedAt>=(completed.at(-1)?.finishedAt??0)){
    const steps=[];let earliest=pending.startedAt;
    for(const stage of file.stages){
     const step=pending.steps?.[steps.length],o=stage.options.find(x=>x.id===step?.optionId);
     if(!o||!time(step.assignedAt)||step.assignedAt<earliest)break;
     const worker=cleanWorker(step.worker,o,file.level);
     if(!worker&&(o.minTier>1||(file.kind==="coordination"||campaignKind(file))))break;
     steps.push({optionId:o.id,assignedAt:step.assignedAt,...(worker?{worker}:{})});
     earliest=step.assignedAt+duration(o,upgrades,worker?.tier);
    }
    active={id:file.id,startedAt:pending.startedAt,steps};
   }
   return {unlocked:true,balance,reputation,completed,active,upgrades,unlockedFloor,...(expertFloor?{expertFloor}: {}),...(expansion?{expansion}:{})};
  }
  const currentCase=(input,now=Date.now())=>caseView(normalizeState(input),now);
  function caseView(s,now){
   const a=s.active;
   if(!a)return {phase:"none",definition:null};
   const file=resolveFile(a.id),n=a.steps.length,options=a.steps.map((step,i)=>file.stages[i].options.find(o=>o.id===step.optionId));
   const last=options.at(-1),previous=a.steps.at(-1),readyAt=last?previous.assignedAt+duration(last,s.upgrades,previous.worker?.tier):a.startedAt;
   const running=now<readyAt,stage=file.stages[Math.min(running?Math.max(0,n-1):n,file.stages.length-1)];
   return {definition:file,phase:running?"running":n<file.stages.length?"choose":"ready",
    stageTitle:stage.title,stageIndex:Math.min(running?Math.max(0,n-1):n,file.stages.length-1),remainingMs:Math.max(0,readyAt-now),readyAt,activeTask:running?last:null,activeWorker:running?previous?.worker:null,
    options:stage.options.map(o=>({...o,durationMs:duration(o,s.upgrades)})),payout:payout(file,options.reduce((n,o)=>n+o.quality,0))};
  }
  const fail=state=>({ok:false,state});
  function startCase(input,id,now=Date.now(),level=1){
   const s=normalizeState(input);
   if(s.active||!time(now)||now<(s.completed.at(-1)?.finishedAt??0)||available(s,level)?.id!==id||level===2&&!s.unlockedFloor)return fail(s);
   return {ok:true,state:{...s,active:{id,startedAt:now,steps:[]}}};
  }
  function startOperation(input,id,now=Date.now()){
   const s=normalizeState(input),file=resolveFile(id);
   if(s.active||!file?.kind||!time(now)||now<(s.completed.at(-1)?.finishedAt??0)||closed(s,id)||
      (file.kind==="final"?!finaleAvailable(s):file.kind==="coordination"?coordination(s,now)?.id!==id:file.kind==="practice"?daily(s,now)?.id!==id:file.kind==="priority"?!priorityUnlocked(s,file):campaignKind(file)?!campaignAvailable(s,file,now):!weekly(s,now).some(f=>f.id===id)))return fail(s);
   return {ok:true,state:{...s,active:{id,startedAt:now,steps:[]}}};
  }
  function assignTask(input,id,now=Date.now(),candidate=null){
   const s=normalizeState(input),c=currentCase(s,now);
   const opt=c.options?.find(o=>o.id===id);
   if(!time(now)||c.phase!=="choose"||!opt)return fail(s);
   const worker=cleanWorker(candidate,opt,c.definition.level);
   if(!worker&&(opt.minTier>1||(c.definition.kind==="coordination"||campaignKind(c.definition))))return fail(s);
   return {ok:true,state:{...s,active:{...s.active,steps:[...s.active.steps,{optionId:id,assignedAt:now,...(worker?{worker}:{})}]}}};
  }
  function collectCase(input,now=Date.now()){
   const s=normalizeState(input),c=currentCase(s,now);
   if(!time(now)||c.phase!=="ready")return fail(s);
   const receipt={id:c.definition.id,finishedAt:now,...c.payout};
   return {ok:true,receipt,state:normalizeState({...s,active:null,completed:[...s.completed,receipt]})};
  }
  function purchaseUpgrade(input,id){
   const s=normalizeState(input);
   if(!Object.hasOwn(upgradesCatalog,id)||s.active||s.upgrades.includes(id)||!demo&&(s.balance<upgradesCatalog[id].cost||id!=="terminal"&&!s.unlockedFloor||upgradesCatalog[id].late&&!closed(s,finalId)))return fail(s);
   return {ok:true,state:normalizeState({...s,upgrades:[...s.upgrades,id]})};
  }
  function abandonCase(input){
   const s=normalizeState(input);
   return s.active?{ok:true,state:{...s,active:null}}:fail(s);
  }
  return {CASES,STORY,EXPANSION,finale,resolveFile,certification,preparations,projects,procurement,campaignRelease,storyDone,finaleAvailable,priorityFiles,priorityUnlocked,daily,weekly,coordination,coordinationEnabled,weeklyEnabled,expertEnabled,duration,payout,available,normalizeState,currentCase,caseView,startCase,startOperation,assignTask,collectCase,purchaseUpgrade,abandonCase};
 }
 // Save only private prototype state, never read or write the host game's keys.
 let caseEngine,demoEngine;
 function open(store,legacy,demo=false,{campaign=false,market=false}={}){
  const C=demo?(demoEngine??=engine(legacy,true)):(caseEngine??=engine(legacy));
  const storageKey=demo?demoKey:key;
  let raw=store?.getItem(storageKey)??null;
  const source=raw===null?null:JSON.parse(raw);
  if(source&&!([1,2].includes(source.version)))throw Error("Invalid preview version");
  function upgradeStored(snapshot){
   const list=snapshot.floors;
   if(!Array.isArray(list)||![2,3].includes(list.length)||snapshot.cases?.expansion!==undefined)return snapshot;
   if(list.length===2&&snapshot.cases?.expertFloor)return snapshot;
   const cases=demo?{...snapshot.cases,expansion:5}:snapshot.cases;
   return {...snapshot,cases,floors:[...list,...FLOORS.slice(list.length).map(emptyFloor)]};
  }
  let saved;
  if(source?.version===2)saved=upgradeStored(source);
  else{
   const first=source?.floor||(demo?{...initial(),budget:0}:initial()),old=source?.cases||legacy.normalizeState({unlocked:true});
   if(!old?.unlocked||JSON.stringify(old)!==JSON.stringify(legacy.normalizeState(old)))throw Error("Invalid legacy receipts");
   saved={version:2,budget:first.budget,selected:1,floors:[{level:1,layout:first.layout,serial:first.serial},...FLOORS.slice(1).map(emptyFloor)],cases:C.normalizeState(old),carry:0};
  }
  function validate(s){
   if(!Array.isArray(s.floors)||s.floors.length!==FLOORS.length||!Number.isSafeInteger(s.budget)||s.budget<0||s.budget>MAX_BUDGET||
      !Number.isFinite(s.carry)||s.carry<0||s.carry>=1||!FLOORS.includes(s.selected)||s.selected>maxFloor(s.cases)||
      JSON.stringify(C.normalizeState(s.cases))!==JSON.stringify(s.cases))throw Error("Invalid preview");
   s.floors.forEach((f,i)=>{
    if(!f||f.level!==i+1||!Array.isArray(f.layout)||!Number.isSafeInteger(f.serial)||f.serial<0||i+1>maxFloor(s.cases)&&f.layout.length)throw Error("Invalid floor");
    const seen=[];
    for(const o of f.layout){
     if(o.paidPrice!==undefined&&(!catalog[o.type]?.role||demo||!Number.isSafeInteger(o.paidPrice)||o.paidPrice<0||o.paidPrice>MAX_BUDGET))throw Error("Invalid purchase price");
     if(o.career&&(!catalog[o.type]?.role||![1,2,3].includes(o.career.tier)||!Number.isInteger(o.career.xp)||o.career.xp<0||o.career.xp>99||!demo&&o.career.xp<grades[o.career.tier].xp))throw Error("Invalid career");
     if(!Number.isSafeInteger(o.id)||o.id<1||o.id>f.serial||seen.some(x=>x.id===o.id)||
        !availableOn(o.type,f.level)||!check(seen,o))throw Error("Invalid layout");
     seen.push(o);
    }
   });
   if(s.course!==undefined){
    const c=s.course;
    if(!c||!FLOORS.includes(c.floor)||!Number.isSafeInteger(c.id)||c.id<1||
      !Number.isSafeInteger(c.startedAt)||c.startedAt<0||c.startedAt>Number.MAX_SAFE_INTEGER-COURSE_MS||
      !demo&&!s.cases.upgrades.includes("terminal"))throw Error("Invalid course");
    const o=s.floors[c.floor-1].layout.find(entry=>entry.id===c.id);
    if(!o||!catalog[o.type]?.role||tier(o)>=3||xp(o)>=grades[3].xp||s.cases.active?.steps.some(step=>step.worker?.floor===c.floor&&step.worker.id===c.id))
     throw Error("Invalid course worker");
   }
  }
  validate(saved);
  const data={},rates=payrollReader();
  const floorIncome=floor=>rates.floor(floor.layout,data.cases);
  const totalIncome=()=>rates.total(data.floors,data.cases);
  const price=(level,type)=>demo?0:cost(data.floors[level-1]?.layout??[],type,false,market);
  function show(next){
   saved=next;Object.assign(data,next);data.course=next.course??null;
   const f=next.floors[next.selected-1];
   data.floor=plan(f.layout,next.budget,f.serial,f.level,demo,market);data.floorUnlocked=maxFloor(next.cases);
  }
  function write(next,checkPlan=true){
   if(store&&store.getItem(storageKey)!==raw)throw Error("Concurrent edit");
   if(checkPlan)validate(next);
   const json=JSON.stringify(next);
   store?.setItem(storageKey,json);raw=json;show(next);
  }
  function locate(level,id){
   if(!FLOORS.includes(level)||level>data.floorUnlocked)return null;
   return data.floors[level-1].layout.find(o=>o.id===id)||null;
  }
  const findWorker=(level,id)=>data.floors[level-1]?.layout.find(o=>o.id===id&&catalog[o.type]?.role);
  const deployed=(level,id)=>!!data.cases.active?.steps.some(s=>s.worker?.floor===level&&s.worker.id===id);
  const enrolled=(level,id)=>!!data.course&&data.course.floor===level&&data.course.id===id;
  function saleQuote(level,id){
   const f=data.floors[level-1],item=f?.layout.find(o=>o.id===id);
   if(!item||level>data.floorUnlocked)return null;
   const before=plan(f.layout,data.budget,f.serial,level,demo,market);
   const after=change(before,{action:"sell",id});
   return {...layoutImpact(before,after,data.cases),item,
    blocked:enrolled(level,id)?"training":deployed(level,id)?"case":null};
  }
  function courseInfo(now=Date.now()){
   const c=data.course;
   return c?{...c,remaining:Math.max(0,c.startedAt+(demo?0:COURSE_MS)-now),worker:findWorker(c.floor,c.id)}:null;
  }
  function beginCourse(level,id,now=Date.now()){
   const o=findWorker(level,id),price=demo?0:tuition(level);
   if(!o||tier(o)>=3||xp(o)>=grades[3].xp||data.course||deployed(level,id)||data.budget<price||
      !demo&&!data.cases.upgrades.includes("terminal")||
      !Number.isSafeInteger(now)||now<0||now>Number.MAX_SAFE_INTEGER-COURSE_MS)return false;
   write({...saved,budget:saved.budget-price,course:{floor:level,id,startedAt:now}});return true;
  }
  function finishCourse(now=Date.now()){
   if(!Number.isSafeInteger(now)||now<0)return null;
   const c=courseInfo(now);
   if(!c||c.remaining)return null;
   const {course,...rest}=saved,o=c.worker,nextXP=Math.min(grades[3].xp,xp(o)+COURSE_XP);
   const floors=data.floors.map(f=>f.level!==c.floor?f:{...f,layout:f.layout.map(item=>item!==o?item:{...item,career:{tier:tier(o),xp:Math.max(xp(o),nextXP)}})});
   write({...rest,floors});return {floor:c.floor,id:c.id,xp:Math.max(0,nextXP-xp(o))};
  }
  function preparation(level,role,target,now=Date.now()){
   if(!FLOORS.includes(level)||![2,3].includes(target))return [];
   const course=courseInfo(now);
   return (data.floors[level-1]?.layout||[]).filter(o=>catalog[o.type]?.role===role).map(item=>{
    const current=tier(item),exp=xp(item),during=enrolled(level,item.id),busy=deployed(level,item.id);
    const missing=Math.max(0,grades[target].xp-exp),pending=during?Math.min(COURSE_XP,grades[3].xp-exp):0;
    const courses=demo?0:Math.ceil(Math.max(0,missing-pending)/COURSE_XP);
    let promotion=0;
    for(let n=current;n<target;n++)promotion+=promotionCost({career:{tier:n}},level);
    const wait=during?course.remaining:courses&&course?course.remaining:0;
    const status=during?"training":current>=target?"ready":busy?"deployed":
     demo||exp>=grades[current+1].xp?"promote":course?"occupied":
     data.cases.upgrades.includes("terminal")?"course":"terminal";
    return {item,level,target,current,missing,courses,status,wait,ms:wait+(demo?0:courses*COURSE_MS),
     cost:demo?0:promotion+courses*tuition(level),enoughNext:demo||data.budget>=(status==="promote"?promotionCost(item,level):tuition(level))};
   }).sort((a,b)=>((b.status==="ready")-(a.status==="ready"))||
    (a.status==="deployed")-(b.status==="deployed")||a.ms-b.ms||a.cost-b.cost||b.current-a.current||a.item.id-b.item.id);
  }
  function candidates(option,level){
   if(!option)return [];
   const floor=option.floor||level;
   return (data.floors[floor-1]?.layout||[]).filter(o=>catalog[o.type]?.role===option.role&&tier(o)>=(option.minTier||1)&&!enrolled(floor,o.id))
    .sort((a,b)=>tier(b)-tier(a)||xp(a)-xp(b)||a.id-b.id).map(o=>({floor,id:o.id,tier:tier(o),item:o}));
  }
  function roster(){
   return data.floors.map(f=>{
    const people=f.layout.filter(o=>catalog[o.type]?.role).map(item=>({
     item,status:enrolled(f.level,item.id)?"training":deployed(f.level,item.id)?"case":"free"
    }));
    const counts={free:0,case:0,training:0};
    for(const entry of people)counts[entry.status]++;
    return {level:f.level,unlocked:f.level<=data.floorUnlocked,people,counts};
   });
  }
  // Advice must not send the only qualified or fastest-quality path away
  // on a course. Compare every remaining stage, not just the current worker.
  function parallelTraining(now=Date.now()){
   const c=C.caseView(data.cases,now);
   if(demo||!c.definition||c.phase==="ready")return null;
   const course=courseInfo(now);
   if(course)return {kind:course.remaining?"course-running":"course-claim",...course};
   if(!data.cases.upgrades.includes("terminal"))return null;
   const file=c.definition,stages=file.stages.slice(data.cases.active.steps.length);
   const scenarios=stages.map(stage=>stage.options.map(o=>({quality:o.quality,people:candidates(o,file.level),
    duty:file.level===1&&!file.kind&&(o.minTier||1)===1})));
   const best=(options,exclude)=>options.reduce((quality,o)=>{
    const staffed=o.people.some(p=>!exclude||p.floor!==exclude.floor||p.id!==exclude.item.id);
    // When quality ties, retain an actual employee rather than forfeiting XP to duty cover.
    return staffed||o.duty?Math.max(quality,2*o.quality+Number(staffed)):quality;
   },0);
   const baseline=scenarios.map(o=>best(o));
   const candidatesPool=data.floors.flatMap(f=>f.level>data.floorUnlocked?[]:f.layout
    .filter(o=>catalog[o.type]?.role&&!deployed(f.level,o.id)&&tier(o)<3&&xp(o)<grades[tier(o)+1].xp&&data.budget>=tuition(f.level))
    .map(item=>({kind:"course-offer",floor:f.level,item,price:tuition(f.level),remaining:COURSE_MS,
     overlap:Math.min(COURSE_MS,c.remainingMs||0),gain:Math.min(COURSE_XP,grades[3].xp-xp(item)),
     toNext:grades[tier(item)+1].xp-xp(item)})));
   candidatesPool.sort((a,b)=>(a.toNext<=a.gain?0:1)-(b.toNext<=b.gain?0:1)||
    tier(b.item)-tier(a.item)||a.price-b.price||a.floor-b.floor||a.item.id-b.item.id);
   return candidatesPool.find(entry=>scenarios.every((opts,i)=>best(opts,entry)===baseline[i]))??null;
  }
  function beginParallelCourse(level,id,now=Date.now()){
   const option=parallelTraining(now);
   return option?.kind==="course-offer"&&option.floor===level&&option.item.id===id&&beginCourse(level,id,now);
  }
  function parallelSetup(now=Date.now()){
   if(demo||!campaign||!market)return null;
   const c=C.caseView(data.cases,now),floor=data.floorUnlocked;
   if(c.phase!=="running"||floor>=5||!c.definition)return null;
   const pending=fundingProject(floor);
   // While the first project is in motion, prepare the *next* installation.
   const file=pending?.id===c.definition.id?C.projects.find(f=>f.level===floor&&f.slot===1&&!closed(data.cases,f.id)):pending;
   const gear=file?projectSetup(file):null;
   if(!gear||gear.active)return null;
   const layout=data.floors[floor-1].layout;
   if(gear.kind==="lounge"){
    const missing=["lounge_sofa","plant_palm"].find(t=>!layout.some(o=>o.type===t));
    return {file,floor,gear,missing,price:missing?price(floor,missing):0,rate:6};
   }
   const missing=layout.some(o=>o.type===gear.type)?null:gear.type;
   return {file,floor,gear,missing,price:missing?price(floor,missing):0,rate:gear.kind==="network"?4:gear.gear.bonus};
  }
  function parallelHire(now=Date.now()){
   if(demo||C.caseView(data.cases,now).phase!=="running")return null;
   const floor=data.floorUnlocked,local=data.floors[floor-1],raw=plan(local.layout,data.budget,local.serial,floor,false,market);
   const candidates=Object.entries(catalog).filter(([,e])=>e.floor===floor&&e.role)
    .map(([type])=>({type,floor,price:price(floor,type)}))
    .filter(e=>e.price<=data.budget).sort((a,b)=>a.price/catalog[a.type].income-b.price/catalog[b.type].income);
   const base=floorIncome(local);
   for(const e of candidates){
    const event={action:"buy",type:e.type,rot:0},at=firstPlacement(raw,event);
    if(!at)continue;
    const next=change(raw,{...event,...at}),gain=floorIncome(next)-base;
    if(gain>0)return {...e,gain,payback:payback(e.price,gain)};
   }
   return null;
  }
  function officeCase(now=Date.now()){
   if(!data.cases.active)return null;
   // This state has already been normalized on load/write; do not replay all receipts to show a countdown.
   const c=C.caseView(data.cases,now),worker=c.activeWorker;
   const item=worker&&findWorker(worker.floor,worker.id);
   const participants=new Map();
   for(const step of data.cases.active.steps){
    if(step.worker)participants.set(step.worker.floor+":"+step.worker.id,step.worker);
   }
   return {file:c.definition,phase:c.phase,stage:c.stageIndex+1,total:c.definition.stages.length,
    seconds:Math.ceil(c.remainingMs/1000),worker:worker?{...worker,item}:null,participants};
  }
  function headquarters(){
   const opened=data.floorUnlocked>=5,unlocked=opened&&closed(data.cases,"director-summit");
   const staffed=data.floors.map(f=>f.layout.some(o=>catalog[o.type]?.role&&tier(o)>=2));
   const boosted=data.floors.map(f=>income(f.layout)>0&&layoutBonus(f.layout).bonus>0);
   const specials=C.priorityFiles.filter(f=>closed(data.cases,f.id)).length;
   const expert=data.cases.completed.reduce((best,r)=>{
    if(!/^weekly-/.test(r.id))return best;
    const file=C.resolveFile(r.id);
    return file?.expert?Math.max(best,r.quality):best;
   },0);
   const goals=[
    {id:"senior",done:staffed.filter(Boolean).length,target:FLOORS.length,floor:staffed.indexOf(false)+1},
    {id:"layout",done:boosted.filter(Boolean).length,target:3,floor:boosted.indexOf(false)+1},
    {id:"special",done:specials,target:C.priorityFiles.length},
    {id:"expert",done:expert,target:6}
   ];
   return {opened,unlocked,goals,done:goals.filter(g=>g.done>=g.target).length};
  }
  function assignmentOptions(option,level){
   const floor=option.floor||level,people=candidates(option,level);
   const qualified=data.floors[floor-1]?.layout.filter(o=>catalog[o.type]?.role===option.role&&tier(o)>=(option.minTier||1))||[];
   return {floor,people,recommended:people[0]??null,training:qualified.filter(o=>enrolled(floor,o.id)).length};
  }
  const dutyAllowed=(option,file)=>file.level===1&&!file.kind&&(option.minTier||1)===1;
  function assignmentAvailable(option,file){
   return !!option&&!!file&&(dutyAllowed(option,file)||candidates(option,file.level).length>0);
  }
  function caseForecast(now=Date.now()){
   const c=C.caseView(data.cases,now);
   if(c.phase!=="choose")return null;
   const file=c.definition,future=file.stages.slice(c.stageIndex+1);
   let low=c.payout.quality,high=low,missing=0;
   for(const stage of future){
    const choices=stage.options.filter(o=>assignmentAvailable(o,file));
    if(!choices.length){missing++;continue;}
    low+=Math.min(...choices.map(o=>o.quality));high+=Math.max(...choices.map(o=>o.quality));
   }
   const options=c.options.map(o=>{
    const available=assignmentAvailable(o,file);
    return {id:o.id,available,range:available&&!missing?{
     min:C.payout(file,low+o.quality).reward,max:C.payout(file,high+o.quality).reward,
     ...(file.kind==="project"?{minBudget:caseBudget(file,low+o.quality),maxBudget:caseBudget(file,high+o.quality)}:{})
    }:null};
   });
   return {options,missing,conditional:future.length>0,quality:c.payout.quality};
  }
  const assignmentKey=c=>c.phase==="choose"?c.definition.id+"~"+c.stageIndex+"~"+data.cases.active.startedAt:null;
  show(saved);
  function readiness(file){
   const duty=file.level===1&&!file.kind;
   const stages=file.stages.map(stage=>{
    const people=stage.options.flatMap(o=>candidates(o,file.level));
    const unique=[...new Map(people.map(p=>[p.floor+":"+p.id,p])).values()];
    return {stage,staff:unique,ok:unique.length>0||duty,duty:duty&&unique.length===0};
   });
   return {stages,ready:stages.filter(s=>s.ok).length,missing:stages.filter(s=>!s.ok).length};
  }
  function nextObjective(now=Date.now()){
   const ledger=data.cases;
   const n=(kind,floor=1,extra={})=>({kind,floor,...extra});
   if(ledger.active){
    const c=C.currentCase(ledger,now),level=c.definition.level;
    return c.phase==="choose"&&!c.options.some(o=>assignmentAvailable(o,c.definition))?
     n("recruit",level,{file:c.definition,options:c.options}):n("resume",level,{file:c.definition});
   }
   const next=level=>C.STORY.find(f=>f.level===level&&!closed(ledger,f.id));
   function forFile(file){
    const floor=file.level;
    if(floor===1&&!income(data.floors[0].layout))return n("starter",1,{file});
    const options=file.stages.find(step=>!step.options.some(o=>candidates(o,floor).length))?.options;
    if(options&&floor!==1)return n("recruit",floor,{file,options});
    return n("case",floor,{file});
   }
   if(!demo){
    if(next(1))return forFile(next(1));
    if(!ledger.unlockedFloor)return n("floor2",2,{cost:FLOOR_COST});
    if(next(2)?.id==="mirror"&&!ledger.upgrades.includes("terminal"))return n("terminal",2,{cost:TERMINAL_COST});
    if(next(2))return forFile(next(2));
    if(!ledger.expertFloor)return n("floor3",3,{cost:EXPERT_COST});
    if(next(3))return forFile(next(3));
   }
   if(C.finaleAvailable(ledger)){
    const options=C.finale.stages.find(step=>!step.options.some(o=>candidates(o,3).length))?.options;
    return options?n("recruit",3,{file:C.finale,options}):n("finale",3,{file:C.finale});
   }
   if(closed(ledger,finalId)||demo){
    for(const level of [4,5]){
     if(level>data.floorUnlocked){
      if(!demo&&data.floorUnlocked===level-1&&closed(ledger,floorRequirement[level])&&ledger.balance>=expansionCosts[level])
       return n("expansion",level,{cost:expansionCosts[level]});
      break;
     }
     const extension=C.available(ledger,level);
     if(extension&&!demo)return forFile(extension);
    }
   }
   const special=C.priorityFiles.find(f=>C.priorityUnlocked(ledger,f)&&!closed(ledger,f.id)&&
    f.stages.every(step=>step.options.some(o=>candidates(o,f.level).length)));
   if(special)return n("priority",3,{file:special});
   const files=C.weekly(ledger,now).filter(f=>!closed(ledger,f.id));
   const ready=files.find(f=>f.stages.every(step=>step.options.some(o=>candidates(o,f.level).length)));
   if(ready)return n("weekly",3,{file:ready});
   const exercise=C.daily(ledger,now);
   if(exercise&&!closed(ledger,exercise.id)&&exercise.stages.every(step=>step.options.some(o=>candidates(o,exercise.level).length)))return n("practice",3,{file:exercise});
   if(files.length){
    const f=files[0],options=f.stages.find(step=>!step.options.some(o=>candidates(o,f.level).length))?.options;
    if(options)return n("recruit",3,{file:f,options});
   }
   if(exercise&&!closed(ledger,exercise.id)){
    const options=exercise.stages.find(step=>!step.options.some(o=>candidates(o,exercise.level).length))?.options;
    if(options)return n("recruit",3,{file:exercise,options});
   }
   return n("rotation",3);
  }
  function campaignAgenda(now=Date.now()){
   const ledger=data.cases,target=data.floorUnlocked+1,gate=campaignGate(target,now);
   if(!gate)return null;
   const floor=target-1,{file,preparation:errand}=gate;
   const route=[2,3,4,5].map(level=>({level,status:data.floorUnlocked>=level?"done":level===target?"today":"later"}));
   const order=fundingOrder(floor),project=fundingProject(floor);
   const n=(kind,extra={})=>({kind,floor,...extra}),base=nextObjective(now);
   const equipped=inspectLayout(data.floors[floor-1].layout,file.equipment);
   const nextFloor=target===2?canUnlockLab():target===3?canUnlockExpert():expansionReadiness(target).allowed;
   const readyCourse=courseInfo(now);
   const offerErrand=!closed(ledger,errand.id)&&canStartCampaign(errand,now);
   const missing=(f,r=readiness(f))=>r.stages.find(step=>!step.ok)?.stage.options||[];
   let action=null;
   // An open case must remain actionable, even when the next review becomes available.
   if(ledger.active)action=base;
   else if(nextFloor)action=n("open-floor",{target});
   else if(gate.canStart)action=n("certification",{file});
   else if(readyCourse&&!readyCourse.remaining)action=n("claim-training",{course:readyCourse});
   // Keep the main story moving, but don't send the player to a lift they can't use.
   else if(["starter","case","terminal","finale"].includes(base.kind)||base.kind==="recruit"&&base.file&&!base.file.kind)action=base;
   else if(offerErrand&&(!equipped.active||gate.team.missing||!gate.seniors))action=n("errand",{file:errand});
   else if((!gate.completed||target===5)&&!equipped.active)action=n("gear",{gear:equipped});
   else if(!gate.seniors||!gate.completed&&gate.team.missing){
    const options=gate.seniors?missing(file,gate.team):gate.missingSeniors.map(role=>({role,floor,minTier:2}));
    action=n("recruit",{file,options});
   }else if(offerErrand)action=n("errand",{file:errand});
   else if(!closed(ledger,errand.id)&&missing(errand).length)action=n("recruit",{file:errand,options:missing(errand)});
   else if(gate.completed&&data.budget<floorFee(target)){
    if(project&&canStartCampaign(project,now))action=n("project",{file:project,target});
    else if(project&&!projectSetup(project).active)action=n("project-setup",{file:project,target});
    else if(project&&missing(project).length)action=n("recruit",{file:project,options:missing(project)});
    else action=order&&!readiness(order).missing?n("procurement",{file:order,target}):n("fund",{target});
   }
   else if(["priority","weekly","practice"].includes(base.kind))action=base;
   else action=n("requirements",{target});
   return {route,target,action};
  }
  function campaignGate(level,now=Date.now()){
   const file=C.certification[level-2];
   if(!file||!campaign||demo||data.floorUnlocked>=level)return null;
   const source=data.floors[file.level-1];
   const status=C.campaignRelease(data.cases,file,now);
   const completed=closed(data.cases,file.id);
   const equipped=inspectLayout(source.layout,file.equipment).active;
   const team=readiness(file);
   const missingSeniors=level===5?["dispatch","logistician"].filter(role=>
    !source.layout.some(o=>catalog[o.type]?.role===role&&tier(o)>=2)):[];
   const seniors=!missingSeniors.length;
   return {...status,file,completed,equipped,team,seniors,missingSeniors,canStart:!completed&&status.eligible&&equipped&&seniors&&!team.missing&&!data.cases.active,
    preparation:C.preparations[file.level-1]};
  }
  const certified=level=>campaignGate(level)?.completed??true;
  function canStartCampaign(file,now=Date.now()){
   return file?.kind==="certification"?!!campaignGate(file.target,now)?.canStart:
    ["preparation","procurement","project"].includes(file?.kind)&&campaign&&!demo&&!data.cases.active&&!closed(data.cases,file.id)&&
     (file.kind!=="procurement"||fundingOrder(file.level)?.id===file.id)&&
     (file.kind!=="project"||fundingProject(file.level)?.id===file.id&&projectSetup(file).active)&&!readiness(file).missing&&C.campaignRelease(data.cases,file,now).eligible;
  }
  const floorFee=level=>(campaign&&market?expansionBudget:legacyExpansionBudget)[level]||0;
  const fundingOrder=level=>campaign&&market?C.procurement(data.cases,level):null;
  function fundingProject(level){
   return campaign&&market&&!demo?C.projects.find(f=>f.level===level&&!closed(data.cases,f.id)&&C.campaignRelease(data.cases,f).eligible)??null:null;
  }
  function projectSetup(file){
   if(file?.kind!=="project")return null;
   const layout=data.floors[file.level-1].layout;
   if(file.equipment==="server"||file.equipment==="lounge"){
    const kind=file.equipment==="server"?"network":"lounge",link=inspectLayout(layout,kind);
    return {active:link.status==="ready",type:kind==="network"?"server":"lounge_sofa",kind,link};
   }
   const gear=inspectLayout(layout,file.equipment);
   return {active:gear.active,type:file.equipment,kind:file.equipment,gear};
  }
  function expansionReadiness(level){
   const cost=expansionCosts[level]||0,requiredBudget=floorFee(level);
   const previous=[4,5].includes(level)&&data.floorUnlocked===level-1;
   const done=closed(data.cases,floorRequirement[level]),points=data.cases.balance>=cost;
   const senior=level!==5||["dispatch","logistician"].every(role=>
    data.floors[3].layout.some(o=>catalog[o.type]?.role===role&&tier(o)>=2));
   const equipment=level!==5||inspectLayout(data.floors[3].layout,"branch_map").active;
   const budget=data.budget>=requiredBudget;
   return {cost,requiredBudget,previous,done,points,senior,equipment,budget,
    allowed:!demo&&previous&&done&&points&&senior&&equipment&&budget&&certified(level)};
  }
  function canUnlockLab(){
   return data.budget>=floorFee(2)&&certified(2)&&data.floorUnlocked===1&&data.cases.balance>=FLOOR_COST&&data.cases.completed.some(r=>C.STORY.some(f=>f.id===r.id&&f.level===1));
  }
  function canUnlockExpert(){
   return data.budget>=floorFee(3)&&certified(3)&&data.floorUnlocked===2&&data.cases.balance>=EXPERT_COST&&closed(data.cases,"waypoint");
  }
  function entryObjective(){
   if(demo||data.selected!==1||data.floorUnlocked!==1||data.cases.active)return null;
   // Legacy sessions retain the old quick objective, and the private campaign keeps unfinished work visible.
   if(canUnlockLab()||campaign&&!nextObjective().file&&data.cases.completed.length)return {kind:"floor2",cost:FLOOR_COST};
   const objective=nextObjective();
   if(objective.kind==="starter"){
    const layout=data.floor.layout;
    const type=Object.keys(catalog).filter(id=>catalog[id].floor===1&&catalog[id].role)
     .sort((a,b)=>cost(layout,a,false,market)-cost(layout,b,false,market))[0];
    return {kind:"starter",type,price:price(1,type)};
   }
   return objective.kind==="case"?{kind:"case",file:objective.file}:null;
  }
  const backupSize=1048576,backupFormat="office-branch-preview",mode=demo?"demo":"normal";
  const backupKey=storageKey+".previous";
  let memoryBackup=null;
  function exportFile(now=Date.now()){
   return JSON.stringify({format:backupFormat,version:1,mode,createdAt:now,game:saved});
  }
  function parseBackup(text){
   if(typeof text!=="string"||text.length>backupSize)throw Error("oversize");
   const file=JSON.parse(text);
   if(file?.format!==backupFormat||file.version!==1||!["normal","demo"].includes(file.mode)||
      !Number.isSafeInteger(file.createdAt)||file.createdAt<0||file.createdAt>8640000000000000||file.game?.version!==2)throw Error("format");
   if(file.mode!==mode)throw Error("wrong-mode");
   const {version,budget,selected,floors,cases,carry,course}=file.game;
   const candidate=upgradeStored({version,budget,selected,floors,cases,carry,...(course!==undefined?{course}:{})});
   validate(candidate);
   if(candidate.cases.active){
    const stages=C.resolveFile(cases.active.id).stages;
    for(const [i,step] of cases.active.steps.entries()){
     const w=step.worker;
     if(!w)continue;
     const o=floors[w.floor-1].layout.find(entry=>entry.id===w.id);
     const role=stages[i].options.find(option=>option.id===step.optionId)?.role;
     if(!o||tier(o)!==w.tier||catalog[o.type]?.role!==role)throw Error("format");
    }
   }
   if(demo&&(!cases.unlockedFloor||!cases.expertFloor||budget!==0||carry!==0))throw Error("format");
   const floorUnlocked=maxFloor(candidate.cases);
   return {candidate,createdAt:file.createdAt,floorUnlocked};
  }
  function previewBackup(text){
   const b=parseBackup(text);
   return {createdAt:b.createdAt,floors:b.floorUnlocked,budget:b.candidate.budget,
    objects:b.candidate.floors.reduce((sum,f)=>sum+f.layout.length,0),cases:b.candidate.cases.completed.length};
  }
  // The reset copy has its own slot. Normal imports keep their previous-restore behavior.
  const resetKey=key+".before-reset";
  const resetBackup=()=>!demo?store?.getItem(resetKey)??null:null;
  function resetStatus(){
   const changed=saved.selected!==1||saved.budget!==initial().budget||saved.carry!==0||saved.course!==undefined||
    saved.floors.some(f=>f.serial!==0||f.layout.length)||saved.cases.active!==null||
    saved.cases.completed.length!==0||saved.cases.upgrades.length!==0;
   if(demo||!store)return {allowed:false,canSave:false,hasBackup:false};
   try{return {allowed:changed,canSave:true,hasBackup:!!resetBackup()};}
   catch{return {allowed:false,canSave:false,hasBackup:false};}
  }
  function resetProgress(now=Date.now()){
   if(!Number.isSafeInteger(now)||now<0||now>8640000000000000||!resetStatus().allowed)return false;
   if(store.getItem(storageKey)!==raw)throw Error("Concurrent edit");
   const before=exportFile(now);
   parseBackup(before); // Never replace a save we cannot validate for recovery.
   store.setItem(resetKey,before);
   if(store.getItem(resetKey)!==before)throw Error("Backup unavailable");
   write({version:2,budget:initial().budget,selected:1,floors:FLOORS.map(emptyFloor),cases:C.normalizeState({unlocked:true}),carry:0});
   return true;
  }
  const previousBackup=()=>store?.getItem(backupKey)??memoryBackup;
  function importBackup(text){
   const next=parseBackup(text).candidate;
   if(store&&store.getItem(storageKey)!==raw)throw Error("Concurrent edit");
   const prior=exportFile();
   if(store)store.setItem(backupKey,prior);
   write(next);memoryBackup=prior;
  }
  function canFurnishSample(){
   return demo&&!!samples[data.selected]&&!data.floor.layout.length;
  }
  function furnishSample(){
   if(!canFurnishSample())return false;
   let floor=data.floor;
   for(const [type,x,y] of samples[data.selected]){
    floor=change(floor,{action:"buy",type,x,y,rot:0});
    if(!floor)return false;
   }
   const floors=data.floors.map(f=>f.level===floor.level?{level:floor.level,layout:floor.layout,serial:floor.serial}:f);
   write({...saved,floors});
   return true;
  }
  return {data,caseEngine:C,demo,floorIncome,totalIncome,price,canFurnishSample,furnishSample,locate,findWorker,deployed,enrolled,saleQuote,roster,officeCase,headquarters,assignmentOptions,assignmentKey,caseForecast,courseInfo,beginCourse,finishCourse,preparation,candidates,readiness,nextObjective,entryObjective,canUnlockLab,canUnlockExpert,campaignGate,campaignAgenda,floorFee,fundingOrder,fundingProject,projectSetup,parallelTraining,beginParallelCourse,parallelSetup,parallelHire,canStartCampaign,expansionReadiness,exportFile,previewBackup,previousBackup,resetBackup,resetStatus,resetProgress,importBackup,save(floor,ledger=data.cases){
   const level=floor.level||data.selected;
   if(level!==data.selected||!!floor.demo!==demo)return false;
   if(data.floor.layout.some(o=>(deployed(level,o.id)||enrolled(level,o.id))&&!floor.layout.some(n=>n.id===o.id)))return false;
   const floors=data.floors.map(f=>f.level===level?{level,layout:floor.layout,serial:floor.serial}:f);
   write({...saved,budget:floor.budget,floors,cases:C.normalizeState(ledger)});return true;
  },selectFloor(level){
   if(!FLOORS.includes(level)||level>data.floorUnlocked)return false;
   if(level!==data.selected)write({...saved,selected:level},false);
   return true;
  },unlockFloor(){
   if(!canUnlockLab())return false;
   const cases=C.normalizeState({...data.cases,unlockedFloor:true});
   if(!cases.unlockedFloor)return false;
   write({...saved,cases,budget:saved.budget-floorFee(2)},false);return true;
  },unlockExpert(){
   if(!canUnlockExpert())return false;
   const cases=C.normalizeState({...data.cases,expertFloor:true});
   if(!cases.expertFloor)return false;
   write({...saved,cases,budget:saved.budget-floorFee(3)});return true;
  },unlockExpansion(level){
   const gate=expansionReadiness(level);
   if(!gate.allowed)return false;
   const cases=C.normalizeState({...data.cases,expansion:level});
   if(cases.expansion!==level)return false;
   write({...saved,cases,budget:saved.budget-gate.requiredBudget});return true;
  },promote(level,id){
   const o=findWorker(level,id),next=tier(o)+1;
   if(!o||next>3||deployed(level,id)||enrolled(level,id))return false;
   const price=demo?0:promotionCost(o,level);
   if(data.budget<price||!demo&&xp(o)<grades[next].xp)return false;
   const floors=data.floors.map(f=>f.level!==level?f:{...f,layout:f.layout.map(item=>item!==o?item:{...item,career:{tier:next,xp:xp(o)}})});
   write({...saved,budget:saved.budget-price,floors});return true;
  },canAssign(option){
   const active=C.currentCase(data.cases).definition;
   return assignmentAvailable(option,active);
  },assign(id,workerId,now=Date.now(),expected){
   const c=C.currentCase(data.cases,now),option=c.options?.find(o=>o.id===id);
   if(!option||c.phase!=="choose"||expected!==undefined&&expected!==assignmentKey(c))return false;
   const people=candidates(option,c.definition.level),
    person=workerId===undefined?people[0]:people.find(o=>o.id===workerId);
   if(!person&&(workerId!==undefined||!dutyAllowed(option,c.definition)))return false;
   const result=C.assignTask(data.cases,id,now,person);
   if(!result.ok)return false;
   write({...saved,cases:result.state});return true;
  },collect(now=Date.now()){
   const result=C.collectCase(data.cases,now);
   if(!result.ok)return result;
   const file=C.resolveFile(result.receipt.id),awards=new Map();
   data.cases.active.steps.forEach((s,i)=>{
    const w=s.worker,o=file.stages[i].options.find(o=>o.id===s.optionId);
    if(w&&o){const k=w.floor+":"+w.id;awards.set(k,(awards.get(k)||0)+o.quality+Number(file.kind==="practice"&&data.cases.upgrades.includes("academy")));}
   });
   const gains=[];
   const floors=data.floors.map(f=>({...f,layout:f.layout.map(o=>{
    const earn=awards.get(f.level+":"+o.id),total=Math.min(99,xp(o)+(earn||0));
    if(!earn||total===xp(o))return o;
    gains.push({id:o.id,floor:f.level,title:nameFor(o),xp:total-xp(o)});
    return {...o,career:{tier:tier(o),xp:total}};
   })}));
   const credit=demo||!market?0:Math.min(MAX_BUDGET-saved.budget,caseBudget(file,result.receipt.quality));
   write({...saved,floors,cases:result.state,budget:saved.budget+credit});
   return {...result,gains,credit};
  },accrue(seconds){
   if(demo||!Number.isFinite(seconds)||seconds<=0)return 0;
   const rate=totalIncome();
   if(!rate)return 0;
   const amount=rate*Math.min(2,seconds)+data.carry;
   if(!amount||data.budget>=MAX_BUDGET)return 0;
   const credit=Math.min(MAX_BUDGET-data.budget,Math.floor(amount));
   write({...saved,budget:data.budget+credit,carry:amount%1},false);return credit;
  }};
 }
 root.BranchPlan={catalog,availableOn,purpose,equipmentStatus,isEquipment,equipmentFor,grid,door,cost,refund,initial,change,inspectChange,layoutImpact,staffIncome,firstPlacement,check,open,bounds,key,demoKey,model,income,payroll,grades,tier,xp,promotionCost,nameFor,tuition,COURSE_MS,COURSE_XP,cashForecast,payback,caseBudget,maxBudget:MAX_BUDGET,nextPay,incomeDetails,baseIncome,adjustedIncome,payrollReader,layoutBonus,inspectLayout,distinction,upgradesCatalog,FLOORS,FLOOR_COST,TERMINAL_COST,EXPERT_COST,expansionCosts,floorRequirement,get caseEngine(){return caseEngine;}};
})(globalThis);
