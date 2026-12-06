const SAVE_KEY = "office-empire-save-v1";
const DAY = 86400000;
export const STAFF_TYPES = {
  intern:{name:"Стажёр",icon:"🧑‍💻",cost:180,base:1.2,energy:100,desc:"Начинающий специалист"},
  developer:{name:"Программист",icon:"👨‍💻",cost:520,base:4.5,energy:100,desc:"Создаёт цифровые продукты"},
  manager:{name:"Менеджер",icon:"🧑‍💼",cost:420,base:3.4,energy:110,desc:"Приводит клиентов и сделки"},
  admin:{name:"Сисадмин",icon:"🛠️",cost:650,base:5.2,energy:120,desc:"Следит за инфраструктурой"},
  director:{name:"Директор",icon:"🎩",cost:2400,base:13,energy:130,desc:"Управляет эффективностью"}
};
export const EQUIPMENT = {
  pc:{name:"Рабочая станция",icon:"🖥️",cost:260,desc:"+35% дохода офиса",effect:"income"},
  coffee:{name:"Кофемашина",icon:"☕",cost:420,desc:"Энергия падает на 30% медленнее",effect:"energy"},
  cooler:{name:"Кулер",icon:"🚰",cost:300,desc:"Энергия падает на 18% медленнее",effect:"energy"},
  sofa:{name:"Зона отдыха",icon:"🛋️",cost:760,desc:"Энергия падает на 45% медленнее",effect:"energy"},
  server:{name:"Серверный кластер",icon:"🗄️",cost:1100,desc:"+20% дохода компании",effect:"income"}
};
const FLOOR_NAMES = ["ЦОД / СЕРВЕРНАЯ","РАЗРАБОТКА","ОТДЕЛ ПРОДАЖ","ПЕРЕГОВОРНАЯ","КАБИНЕТ CEO","ИННОВАЦИОННЫЙ ХАБ","КРЕАТИВНАЯ ЛАБОРАТОРИЯ"];
const defaultState = () => ({
  money:850,xp:0,level:1, floors:[{id:1,name:FLOOR_NAMES[1],type:"office",workers:[],equipment:{},opened:true}],
  selectedFloor:1,workers:[],totalHired:0,totalEarned:0,totalTaps:0,boostUntil:0,
  lastSave:Date.now(),lastDaily:0,claimedAchievements:[],contract:null,event:null,
  contractsDone:0,prestige:0,settings:{sound:true},user:{name:"Основатель",photo:""}
});
function safeNumber(v,fallback=0){return Number.isFinite(Number(v))?Number(v):fallback}
export class GameState {
  constructor(onChange=()=>{}) { this.onChange=onChange;this.data=this.load();this.applyOffline();this.ensureWorld(); }
  load(){
    try {const raw=localStorage.getItem(SAVE_KEY);if(raw){const parsed=JSON.parse(raw);return {...defaultState(),...parsed,settings:{...defaultState().settings,...parsed.settings}}}}catch{}
    return defaultState();
  }
  save(){this.data.lastSave=Date.now();try{localStorage.setItem(SAVE_KEY,JSON.stringify(this.data))}catch{};this.onChange(this.data)}
  ensureWorld(){if(!this.data.floors?.length)this.data.floors=defaultState().floors;if(!this.data.floors.some(f=>f.id===1))this.data.floors.unshift(defaultState().floors[0]);}
  applyOffline(){
    const elapsed=Math.max(0,Math.min(8*3600,(Date.now()-safeNumber(this.data.lastSave,Date.now()))/1000));
    if(elapsed>60){const amount=Math.floor(this.incomePerSecond()*elapsed*.65);this.data.offlineReward=amount;this.data.offlineSeconds=Math.floor(elapsed)}
    this.data.lastSave=Date.now();
  }
  get floor(){return this.data.floors.find(f=>f.id===this.data.selectedFloor)||this.data.floors[0]}
  get activeWorkers(){return this.data.workers.filter(w=>w.floorId===this.floor.id)}
  get lazyWorkers(){return this.data.workers.filter(w=>w.energy<24)}
  incomePerSecond(){
    const staff=this.data.workers.reduce((sum,w)=>sum+STAFF_TYPES[w.type].base*(.25+.75*w.energy/100)*(w.energy<20?.25:1),0);
    const pc=this.data.floors.reduce((n,f)=>n+(f.equipment.pc||0),0);
    const servers=this.data.floors.reduce((n,f)=>n+(f.equipment.server||0),0);
    const boost=Date.now()<this.data.boostUntil?2:1;
    return (staff*(1+pc*.35+servers*.2))*(1+this.data.prestige*.12)*boost;
  }
  tick(seconds=1){
    const d=this.data;
    d.money+=this.incomePerSecond()*seconds;d.totalEarned+=this.incomePerSecond()*seconds;
    const comfort=d.floors.reduce((sum,f)=>sum+(f.equipment.coffee||0)*.30+(f.equipment.cooler||0)*.18+(f.equipment.sofa||0)*.45,0);
    d.workers.forEach(w=>{const f=d.floors.find(x=>x.id===w.floorId);const localComfort=f?((f.equipment.coffee||0)*.30+(f.equipment.cooler||0)*.18+(f.equipment.sofa||0)*.45):0;w.energy=Math.max(0,w.energy-(.13/(1+localComfort))*seconds);});
    if(d.contract){d.contract.progress=Math.min(d.contract.goal,d.contract.progress+this.incomePerSecond()*seconds*.18);if(d.contract.progress>=d.contract.goal&&!d.contract.completed){d.contract.completed=true;}}
    this.checkAchievements();this.checkLevel();this.onChange(d);
  }
  checkLevel(){const need=this.xpForNext();while(this.data.xp>=need){this.data.xp-=need;this.data.level++;this.data.money+=this.data.level*180;}}
  xpForNext(){return 100+(this.data.level-1)*65}
  addXP(n){this.data.xp+=n;this.checkLevel()}
  canAfford(n){return this.data.money>=n}
  spend(n){if(!this.canAfford(n))return false;this.data.money-=n;return true}
  hire(type,floorId=this.floor.id){
    const spec=STAFF_TYPES[type];if(!spec||!this.spend(spec.cost))return false;
    const worker={id:crypto.randomUUID?.()||String(Date.now()+Math.random()),type,name:this.randomName(),floorId,energy:spec.energy,productivity:100,working:true,taps:0};
    this.data.workers.push(worker);this.data.totalHired++;this.addXP(25);this.save();return worker;
  }
  randomName(){const names=["Алекс","Марк","София","Мия","Даниэль","Ева","Леон","Анна","Макс","Лина","Тим","Ника"];return names[Math.floor(Math.random()*names.length)]}
  boostWorker(id,method="coffee"){
    const w=this.data.workers.find(x=>x.id===id);if(!w)return false;
    w.energy=Math.min(100,w.energy+(method==="coffee"?55:35));w.taps++;this.data.totalTaps++;this.data.money+=35;this.addXP(5);this.save();return true;
  }
  upgradeEquipment(key){
    const spec=EQUIPMENT[key];if(!spec)return false;
    const count=this.floor.equipment[key]||0;const cost=Math.floor(spec.cost*Math.pow(1.75,count));
    if(!this.spend(cost))return false;this.floor.equipment[key]=count+1;this.addXP(18);this.save();return true;
  }
  openFloor(direction=1){
    const id=direction>0?Math.max(...this.data.floors.map(f=>f.id))+1:Math.min(...this.data.floors.map(f=>f.id))-1;
    const cost=Math.floor(900*Math.pow(1.75,Math.max(0,this.data.floors.length-1)));
    if(!this.spend(cost))return false;
    const name=direction>0?FLOOR_NAMES[Math.min(this.data.floors.length+1,FLOOR_NAMES.length-1)]:"РАСШИРЕНИЕ ЦОД";
    this.data.floors.push({id,name,type:direction>0?"office":"server",workers:[],equipment:{},opened:true});
    this.data.selectedFloor=id;this.addXP(45);this.save();return true;
  }
  selectFloor(id){if(this.data.floors.some(f=>f.id===id)){this.data.selectedFloor=id;this.onChange(this.data);return true}return false}
  startContract(){
    if(this.data.contract&&!this.data.contract.completed)return false;
    const goal=120+this.data.level*95;
    this.data.contract={id:Date.now(),title:["Срочный релиз приложения","Корпоративный портал","Миграция серверов","Новый клиентский контракт"][Math.floor(Math.random()*4)],description:"Набери очки работы, пока заказчик ждёт результат.",goal,progress:0,reward:Math.floor(goal*2.2),expires:Date.now()+180000,completed:false};
    this.save();return true;
  }
  claimContract(){const c=this.data.contract;if(!c?.completed)return false;this.data.money+=c.reward;this.data.contractsDone++;this.addXP(55);this.data.contract=null;this.save();return true}
  startEvent(type){
    const events={
      outage:{title:"Сбой серверов",desc:"Серверная требует внимания. Найди сисадмина и нажми на него 3 раза.",kind:"danger",goal:3,progress:0,reward:280},
      audit:{title:"Налоговая проверка",desc:"Собери документы и закрой внеплановую проверку. Нажми «Подготовить отчёт».",kind:"danger",goal:1,progress:0,reward:220},
      party:{title:"Корпоратив!",desc:"Команда зарядилась энергией. Доход x2 на 90 секунд.",kind:"good",goal:1,progress:1,reward:0}
    };
    this.data.event={...events[type],type,expires:Date.now()+90000};if(type==="party")this.data.boostUntil=Date.now()+90000;this.save();
  }
  eventAction(){
    const e=this.data.event;if(!e)return false;
    e.progress++;if(e.progress>=e.goal){this.data.money+=e.reward;this.data.event=null;this.addXP(20);this.save();return true}
    this.save();return false;
  }
  claimDaily(){
    if(Date.now()-this.data.lastDaily<DAY)return false;
    this.data.lastDaily=Date.now();const reward=300+this.data.level*70;this.data.money+=reward;this.addXP(20);this.save();return reward;
  }
  checkAchievements(){
    const checks=[
      ["first-hire","Первый сотрудник",this.data.totalHired>=1,150],
      ["team-5","Сильная команда",this.data.totalHired>=5,450],
      ["floors-3","Растём вверх",this.data.floors.length>=3,500],
      ["earned-5k","Первые $5 000",this.data.totalEarned>=5000,650],
      ["taps-10","Мотиватор",this.data.totalTaps>=10,350],
      ["contracts-3","Надёжный партнёр",this.data.contractsDone>=3,900]
    ];
    this.data.achievements=checks.map(([id,name,ok,reward])=>({id,name,ok,reward,claimed:this.data.claimedAchievements.includes(id)}));
  }
  claimAchievement(id){this.checkAchievements();const a=this.data.achievements.find(x=>x.id===id);if(!a?.ok||a.claimed)return false;this.data.claimedAchievements.push(id);this.data.money+=a.reward;this.addXP(25);this.save();return true}
  prestige(){if(this.data.level<10)return false;this.data.prestige++;this.data.money=500;this.data.xp=0;this.data.level=1;this.data.floors=[defaultState().floors[0]];this.data.workers=[];this.data.selectedFloor=1;this.save();return true}
  updateUser(user){if(!user)return;this.data.user.name=user.first_name||user.username||"Директор";this.data.user.photo=user.photo_url||"";this.save()}
}
