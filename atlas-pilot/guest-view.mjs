import {drinkName} from "./bar-menu.mjs?v=ultra8-v9-mobile-safe1";
const moodNames={happy:"Радостный",calm:"Спокойный",tense:"Напряжённый",angry:"Сердитый"};
const games={slot:"Играет на автомате",roulette:"Играет в рулетку",blackjack:"Играет в блэкджек",poker:"Играет в покер"};
const preferences={
 table:"Любит настольные игры",
 slot:"Предпочитает автоматы",
 social:"Пришёл пообщаться и отдохнуть",
 explore:"Исследует разные развлечения"
};
export function describeGuest(data){
 const {visitor,mood,stage,scenic,barTicket,journey,reason}=data;
 if(!visitor?.visitId)return null;
 let activity="Осматривается в зале",detail="";
 if(journey==="escort"){activity="Идёт к выходу с охраной";detail="Охрана вмешалась после серии проигрышей.";}
 else if(stage==="disturbance"){activity="Расстроился за игрой";detail="Серия проигрышей испортила настроение.";}
 else if(journey==="leaving"||stage==="leaving"){activity="Направляется к выходу";detail="Гость заканчивает визит.";}
 else if(stage==="entering"){activity="Входит в зал";detail="Только что пришёл.";}
 else if(barTicket?.state==="sip"){activity="Пьёт напиток";detail="Заказ уже подали.";}
 else if(barTicket?.state==="mix"){activity="Ждёт напиток";detail=reason==="wait"?"Ожидание затянулось.":"Команда готовит заказ.";}
 else if(barTicket?.state==="wait"||stage==="bar-wait"){activity="В очереди у бара";detail=reason==="wait"?"Ожидание затянулось.":"Ждёт, когда освободится персонал.";}
 else if(stage==="bar-busy"){activity="Ищет другое занятие";detail="У бара сейчас нет места.";}
 else if(scenic?.type==="poker"){activity=({meeting:"Собирается с компанией у стола",waiting:"Ждёт раздачу",deal:"Получает карты",chips:"Кладёт фишки",raise:"Удваивает фишки",fold:"Сбрасывает карты",folded:"Уже сбросил карты",observe:"Наблюдает за ходом",reveal:"Смотрит общие карты",showdown:"Открывает карты",result:"Завершает раздачу"})[scenic.beat]??games.poker;}
 else if(scenic&&games[scenic.type]){activity=games[scenic.type];}
 else if(stage==="seated"&&data.lounge){activity="Отдыхает на диване";detail="Небольшой перерыв между делами в зале.";}
 else if(stage==="seated"){activity="Отдыхает на месте";}
 else if(["approach","turn","lower"].includes(stage)){activity="Подходит к месту";}
 else if(["rise","depart"].includes(stage)){activity="Освобождает место";}
 else if(stage==="walk"){activity="Идёт по залу";}
 if(barTicket?.drink)detail=(detail?detail+" ":"")+"Заказ: "+drinkName(barTicket.drink)+".";
 if(!detail)detail=reason==="served"?"Недавно получил напиток.":reason==="wait"?"Недавно пришлось ждать у бара.":
  reason==="win"?"Недавно выиграл.":reason==="loss"?(mood.streak>1?"Несколько проигрышей подряд.":"Последний раунд не удался."):"Пока без заметных событий.";
 return {id:visitor.visitId,title:"Гость №"+visitor.visitId,activity,mood:moodNames[mood?.tone]??moodNames.calm,tone:mood?.tone??"calm",profile:visitor.profile??"explore",preference:preferences[visitor.profile]??"Исследует разные развлечения",detail};
}
