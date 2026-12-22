// Display-only interpretation of the hall's already running models.
const labels={seat:"Диван",slot:"Автомат",bar:"Барная стойка",desk:"Стойка встречи",roulette:"Рулетка",blackjack:"Блэкджек",poker:"Покерный стол"};
const phases={waiting:"Ждёт гостей",deal:"Раздаёт карты",chips:"Наблюдает за ходом",raise:"Наблюдает за ходом",fold:"Принимает сброс",reveal:"Открывает общие карты",showdown:"Вскрытие карт",result:"Завершает раунд",play:"Ведёт раунд",ready:"Готовит стол",study:"Следит за картами",win:"Завершает раунд",loss:"Завершает раунд"};
export function describeStation(item,access,live){
 const issue=access.unavailable.find(o=>o.id===item.id),usable=access.availability[item.id]??0;
 const title=labels[item.type]+" №"+item.id;
 const base={id:item.id,title,issue:issue?.reason??"",limit:!!issue?.limit,usable,status:"",detail:"",tone:usable?"ready":"blocked"};
 if(!usable){return {...base,status:issue?.limit?"В резерве":"Нет доступа",detail:base.issue};}
 if(!live)return {...base,status:"Есть проход",detail:base.issue||"Состояние зала ещё загружается."};
 if(item.type==="bar"){
  if(!live.worker||!live.queue)return {...base,tone:"blocked",status:"Нет бармена",detail:"Стойка доступна на плане, но обслуживание ещё не запущено."};
  const {waiting,mixing,drinking,capacity,ready}=live.queue;
  return {...base,tone:waiting||mixing||drinking?"busy":"ready",status:(capacity-ready)+"/"+capacity+" заказов",detail:"В очереди "+waiting+" · готовится "+mixing+" · пьют "+drinking+(live.queue.helper?" · официант рядом":"")};
 }
 if(item.type==="desk")return {...base,status:"Готова к встрече",detail:"Доступна гостям и учитывается в следующей смене."};
 const {seats,occupied}=live;
 if(!seats)return {...base,tone:"blocked",status:"Нет подхода к месту",detail:"В текущей 3D-расстановке места недоступны."};
 if(item.type==="poker"||item.type==="roulette"||item.type==="blackjack"){
  if(!live.worker)return {...base,tone:"blocked",status:"Нет дилера",detail:"Проверь подход к рабочему месту."};
  if(item.type==="poker"){
   const n=live.poker?.seats?.length??0;
   return {...base,tone:n?"busy":"ready",status:n+"/"+seats+" мест занято",detail:n>=2?phases[live.workerState]??"Готов к раздаче":live.poker?.groupPhase==="gather"?"Компания из "+live.poker.groupSize+" гостей подходит":live.poker?.groupPhase==="lower"?"Компания садится вместе":"Дилер ждёт группу"};
  }
  return {...base,tone:occupied?"busy":"ready",status:occupied+"/"+seats+" мест занято",detail:phases[live.workerState]??"Дилер ждёт гостей"};
 }
 return {...base,tone:base.issue?"partial":occupied?"busy":"ready",status:occupied+"/"+seats+" мест занято",detail:occupied?item.type==="seat"?"Гости заняли места отдыха.":"Гость занимает место.":item.type==="seat"?"Места отдыха свободны.":"Место свободно."};
}
