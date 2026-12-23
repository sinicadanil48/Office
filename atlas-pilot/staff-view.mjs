import {drinkName} from "./bar-menu.mjs?v=ultra8-v9-mobile-safe1";
// Display state from the real hall actors, never from synthetic staffing counts.
// This module is read-only and does not create an additional animation loop.
const roles=Object.freeze({
 bar:{name:"Бармен",icon:"Б",tone:"bar"},
 waiter:{name:"Официант",icon:"О",tone:"waiter"},
 guard:{name:"Охрана",icon:"Щ",tone:"guard"},
 "roulette-dealer":{name:"Дилер рулетки",icon:"Д",tone:"dealer"},
 "blackjack-dealer":{name:"Дилер блэкджека",icon:"Д",tone:"dealer"},
 "poker-dealer":{name:"Дилер покера",icon:"Д",tone:"dealer"}
});
const dealerStates={
 waiting:"Ждёт игроков",deal:"Раздаёт карты",chips:"Наблюдает за ходом",raise:"Наблюдает за ходом",
 fold:"Принимает сброс",reveal:"Открывает общие карты",showdown:"Вскрытие карт",
 result:"Завершает раунд",play:"Ведёт раунд",ready:"Готовит стол",study:"Следит за картами",
 win:"Завершает раунд",loss:"Завершает раунд"
};
const securityStates={
 "de-escalating-loss":"Успокаивает гостя","de-escalating":"Успокаивает гостя",
 "escorting-loss":"Сопровождает к выходу",escorting:"Сопровождает к выходу",
 "returning-loss":"Возвращается на пост","on-duty":"На посту"
};
export function describeStaff(actor){
 const meta=roles[actor.name];if(!meta||!actor.visible||actor.userData.retired)return null;
 const {station,barState,barDrink,stage,round,staffIndex}=actor.userData;
 let status="Готов к работе",busy=false;
 if(actor.name==="bar"){busy=barState==="mix";status=busy?(barDrink?"Готовит: "+drinkName(barDrink):"Готовит напиток"):"На стойке · готов";}
 else if(actor.name==="waiter"){
  busy=barState==="serving"||stage==="bar-service";status=busy?(barDrink?"Подаёт: "+drinkName(barDrink):"Подаёт заказ"):stage==="bar-accepting"?"Принимает заказ":barState==="at-counter"?"Рядом со стойкой":stage==="walk"?"Идёт по залу":"Обход зала";
 }else if(actor.name==="guard"){status=securityStates[stage]??"На посту";busy=status!=="На посту";}
 else {status=dealerStates[round]??"Ждёт гостей";busy=!!round&&round!=="waiting";}
 const id=actor.name==="waiter"?"waiter:"+staffIndex:actor.name==="guard"?"guard":actor.name+":"+station;
 const title=meta.name+(actor.name==="waiter"?" №"+staffIndex:"");
 const location=station?stationLabel(actor.name)+(station?" №"+station:""):actor.name==="guard"?"У входа":"В зале";
 return {id,title,location,status,busy,...meta};
}
function stationLabel(role){return ({"bar":"Стойка","waiter":"Барная стойка","poker-dealer":"Покерный стол","blackjack-dealer":"Стол блэкджека","roulette-dealer":"Стол рулетки"})[role]??"В зале";}
export function staffRoster(actors){
 return actors.map(describeStaff).filter(Boolean).sort((a,b)=>a.tone.localeCompare(b.tone)||a.id.localeCompare(b.id,"en",{numeric:true}));
}
