(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OfficeBuildingFloors = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  const MAX_FLOORS = 5, COSTS = [0, 3000, 9000, 27000, 81000];
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const numericId = value => Number.isInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  function defaultFloor(id, gridSize) {
    return {id,name:id===0?"Подвал":"Этаж "+(id+1),label:id===0?"ПОДВАЛ":"ЭТАЖ "+String(id+1).padStart(2,"0"),type:id===0?"basement":"office",gridSize:clamp(Math.round(Number(gridSize)||5),5,13),createdAt:0};
  }
  function normalize(input={}) {
    const rawLayouts=input.floorLayouts&&typeof input.floorLayouts==="object"?input.floorLayouts:{},layouts={};
    for(const [key,value] of Object.entries(rawLayouts)){const id=numericId(key);if(id!==null)layouts[id]=Array.isArray(value)?value:[];}
    const fallbackGrid=clamp(Math.round(Number(input.gridSize)||5),5,13),ids=Object.keys(layouts).map(Number);
    const sourceFloors=Array.isArray(input.buildingFloors)?input.buildingFloors:[],sourceById=new Map();
    for(const entry of sourceFloors){if(!entry||typeof entry!=="object")continue;const id=numericId(entry.id);if(id!==null)sourceById.set(id,entry);}
    const maxId=Math.max(0,...ids,...sourceById.keys()),count=clamp(Math.max(1,maxId+1,sourceById.size),1,MAX_FLOORS),floors=[];
    for(let id=0;id<count;id++){const raw=sourceById.get(id)||{},base=defaultFloor(id,raw.gridSize||fallbackGrid);floors.push({...base,...raw,id,name:typeof raw.name==="string"&&raw.name.trim()?raw.name.trim():base.name,label:typeof raw.label==="string"&&raw.label.trim()?raw.label.trim():base.label,type:id===0?"basement":"office",gridSize:clamp(Math.round(Number(raw.gridSize)||fallbackGrid),5,13),createdAt:Math.max(0,Number(raw.createdAt)||0)});if(!Array.isArray(layouts[id]))layouts[id]=[];}
    const requested=numericId(input.activeFloorId),activeFloorId=requested!==null&&requested<floors.length?requested:0;
    return {floors,floorLayouts:layouts,activeFloorId,gridSize:floors[activeFloorId]?.gridSize||fallbackGrid,maxFloors:MAX_FLOORS};
  }
  function nextPlan(floors,currentGridSize,now=Date.now()){
    const safe=Array.isArray(floors)?floors:[],count=safe.length;if(count>=MAX_FLOORS)return null;
    const id=safe.reduce((max,f)=>Math.max(max,numericId(f?.id)??-1),-1)+1,gridSize=clamp(Math.max((Number(currentGridSize)||5)+2,5+count*2),5,13);
    return {id,name:"Этаж "+(id+1),label:"ЭТАЖ "+String(id+1).padStart(2,"0"),type:"office",gridSize,createdAt:Math.max(0,Number(now)||Date.now()),cost:COSTS[count]??Math.round(3000*Math.pow(3,count-1))};
  }
  function purchase(input={}){
    const floors=Array.isArray(input.floors)?input.floors:[],layouts=input.floorLayouts&&typeof input.floorLayouts==="object"?input.floorLayouts:{},plan=nextPlan(floors,input.currentGridSize,input.now),balance=Math.max(0,Number(input.balance)||0);
    if(!plan)return {ok:false,reason:"maximum",required:0,balance,floors,floorLayouts:layouts};
    if(balance<plan.cost)return {ok:false,reason:"funds",required:plan.cost,balance,plan,floors,floorLayouts:layouts};
    const nextFloors=floors.map(f=>({...f}));nextFloors.push({id:plan.id,name:plan.name,label:plan.label,type:plan.type,gridSize:plan.gridSize,createdAt:plan.createdAt});
    return {ok:true,reason:null,floor:nextFloors[nextFloors.length-1],plan,floors:nextFloors,floorLayouts:{...layouts,[plan.id]:[]},activeFloorId:plan.id,gridSize:plan.gridSize,balance:balance-plan.cost};
  }
  function getFloor(floors,id){const wanted=numericId(id);return wanted===null?null:(Array.isArray(floors)?floors.find(f=>f&&Number(f.id)===wanted)||null:null);}
  return {MAX_FLOORS,COSTS,normalize,nextPlan,purchase,getFloor};
});
