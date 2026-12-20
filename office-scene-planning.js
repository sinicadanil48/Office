const OfficePlanning = (() => {
  /** @typedef {{id?:string,type:string,x:number,y:number,rot?:number,level?:number}} Item */
  /** @param {{hasDesk:boolean,hasCare:boolean,hasComfort:boolean,hasLead:boolean,hasSec:boolean,setCount:number}} c */
  function next(c) {
    const missing=[];
    if(!c.hasDesk)missing.push("IT-стол");
    if(!c.hasCare)missing.push("кофе, вода или еда");
    if(!c.hasComfort)missing.push("декор или стекло");
    if(missing.length)return missing.join(" + ");
    if(c.setCount===1)return "руководитель или ресепшен";
    if(c.setCount===2)return "служба безопасности";
    return "Все сеты собраны";
  }

  /**
   * Compare actual desk modifiers, including capped decor. A move replaces
   * its original object so the projection cannot count a provider twice.
   * @param {Item[]} layout @param {Item} candidate @param {Item|null} moving
   * @param {{calculateObjectSynergies:Function,calculateComfortScore:Function,createSynergyContext?:Function}} economy
   */
  function preview(layout,candidate,moving,economy) {
    const after=moving?layout.map(o=>o===moving?candidate:o):[...layout,candidate];
    const a=economy.createSynergyContext?.(layout),b=economy.createSynergyContext?.(after);
    const before=a?.comfort||economy.calculateComfortScore(layout);
    const comfort=b?.comfort||economy.calculateComfortScore(after);
    const evaluate=(list,item,ctx)=>economy.calculateObjectSynergies(list,item,ctx);
    const current=evaluate(after,candidate,b);
    const links=[];
    let gain=0,loss=0,deskDelta=0;
    for(const desk of after){
      if(desk.type!=="desk")continue;
      const previous=desk===candidate?moving:desk;
      const old=previous?evaluate(layout,previous,a):null;
      const result=desk===candidate?current:evaluate(after,desk,b);
      const delta=Math.round(100*(result.receivedBonus-(old?.receivedBonus||0)));
      if(desk===candidate){
        deskDelta=delta;
        for(const link of current.links)links.push({object:link.object,lost:false});
        for(const link of old?.links||[]){
          if(!current.links.some(l=>l.object===link.object))links.push({object:link.object,lost:true});
        }
      }else if(delta){
        links.push({object:desk,lost:delta<0});
        if(delta>0)gain++;else loss++;
      }
    }
    const parts=[];
    if(gain)parts.push("Усилено мест +"+gain);
    if(loss)parts.push("Ослаблено мест −"+loss);
    if(candidate.type==="desk")parts.push("Бонус места +"+Math.round(current.receivedBonus*100)+"%"+(moving&&deskDelta?" ("+(deskDelta>0?"+":"")+deskDelta+" п. п.)":""));
    if(before.score!==comfort.score)parts.push("Уют "+before.score+" → "+comfort.score);
    if(before.setCount!==comfort.setCount)parts.push("Сеты "+comfort.setCount+"/3 · +"+Math.round(comfort.setBonus*100)+"%");
    return {links,parts,comfort,before,deskDelta,gain,loss};
  }

  // The generated name and gender share one stable identity slot; keep the name order for old offices.
  const identities=[
    ["Алиса","female"],["Марк","male"],["Саша",""],["Илья","male"],["Арина","female"],
    ["Лев","male"],["Ника","female"],["Мира","female"],["Данил","male"],["Кира","female"],
    ["Тимур","male"],["София","female"],["Яна","female"],["Лука","male"],["Вера","female"],
    ["Максим","male"],["Дарья","female"],["Антон","male"],["Лена","female"],["Никита","male"]
  ];

  /** @param {string} key */
  function identity(key) {
    let hash=0;
    for(const c of key)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
    const [name,gender]=identities[hash%identities.length];
    return {name,gender:gender||((Math.floor(hash/identities.length)%2)?"female":"male")};
  }

  /** @param {string} key */
  function name(key) { return identity(key).name; }

  /** @param {string} a @param {string} b */
  function allowsSympathy(a,b) {
    return (a==="male"&&b==="female")||(a==="female"&&b==="male");
  }

  /** @param {number} score @param {boolean} [sympathyAllowed] */
  function relation(score,sympathyAllowed=false) {
    if(score<0)return "Конфликт";
    if(score>=28)return "Дружба";
    return score>0?(sympathyAllowed?"Симпатия":"Хорошие отношения"):"Знакомство";
  }

  /** @param {number} score @param {boolean} [sympathyAllowed] */
  function relationMark(score,sympathyAllowed=false) {
    return score<0?"!":score>=28&&sympathyAllowed?"♥":"☺";
  }
  return {next,preview,name,identity,allowsSympathy,relation,relationMark};
})();
