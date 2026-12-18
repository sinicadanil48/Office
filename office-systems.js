"use strict";
(function(root){
 function visitorOdds(rec,manager,comfort,skill){
  const sim=rec.employeeSim||{};
  const bonus=Math.round((rec.level||1)+skill*2+Math.min(10,comfort/5)+((sim.energy??100)-(sim.stress||0))/10);
  const tip=Math.max(15,Math.min(55,30+bonus));
  const deal=manager?Math.min(90-tip,Math.max(20,25+Math.round(bonus/2)+(manager.level||1))):0;
  return {tip,deal,decline:100-tip-deal};
 }
 function visitorOutcome(odds,roll){
  return roll*100<odds.tip?"tip":roll*100<odds.tip+odds.deal?"deal":"decline";
 }
 const api={visitorOdds,visitorOutcome};
 if(typeof module!=="undefined")module.exports=api;
 else root.OfficeSystems=api;
})(globalThis);
