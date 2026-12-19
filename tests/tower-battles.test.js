const assert=require("node:assert/strict");
const battles=require("../tower-battles.js");
assert.equal(battles.version,8,"The combat model exposes balanced peer damage and explicit hit routing");
assert.equal(battles.DEFENSE_EFFECTIVENESS,.88,"Both towers must use the same neutral shield effectiveness");

const starter=battles.calculatePower({});
const developed=battles.calculatePower({
 prestige:420,income:1800,floors:3,desks:8,security:2,technology:5,wins:4,
 objects:24,upgradeLevels:12,upgradedObjects:5,advancedObjects:4,
 developmentNodes:11,branchDepth:7,branches:2,employees:3
});
const secured=battles.calculatePower({floors:2,security:3});
const unsecured=battles.calculatePower({floors:2,security:0});
assert.ok(starter.attack>0&&starter.defense>0&&starter.overall>0,"A starter garage must have a valid battle rating");
assert.ok(developed.attack>starter.attack&&developed.defense>starter.defense,"Prestige, office upgrades and development map progress must raise battle power");
assert.ok(secured.defense>unsecured.defense,"Security equipment must improve tower defence");

const baseOffice={prestige:100,income:250,floors:1,desks:3,objects:12};
const upgradedOffice=battles.calculatePower({...baseOffice,upgradeLevels:8,upgradedObjects:4,advancedObjects:2});
const developedMap=battles.calculatePower({...baseOffice,developmentNodes:10,branchDepth:6,branches:3,technology:5});
assert.ok(upgradedOffice.attack>battles.calculatePower(baseOffice).attack&&upgradedOffice.defense>battles.calculatePower(baseOffice).defense,"Higher office object levels must improve attack and defence");
assert.ok(developedMap.attack>battles.calculatePower(baseOffice).attack&&developedMap.defense>battles.calculatePower(baseOffice).defense,"Development map nodes and specializations must improve both battle axes");

const weakOpponent={attack:1,defense:1,overall:1};
const strongPlayer={attack:1200,defense:1200,overall:1200};
const decisive=battles.resolveBattle(strongPlayer,weakOpponent,()=>.5);
assert.equal(decisive.winner,"attacker","A vastly stronger player should normally beat a tiny opponent");
assert.equal(decisive.rounds.length,3,"Every automatic battle must contain three tactical rounds");
assert.equal(decisive.attackerWins,3);
assert.ok(decisive.rounds.every((round,i)=>round.round===i+1&&round.attackerScore>0&&round.defenderScore>0),"Round records must contain ordered, positive combat scores");
assert.ok(Object.isFrozen(decisive)&&Object.isFrozen(decisive.rounds),"Battle results must be immutable snapshots");
assert.ok(decisive.rounds.every(round=>battles.ATTACK_TACTICS.some(t=>t.id===round.attackerTactic)),"Attack doctrine must be selected automatically from the available strategies");
assert.ok(decisive.rounds.every(round=>battles.DEFENSE_TACTICS.some(t=>t.id===round.defenderTactic)),"Defence doctrine must be selected automatically from the available strategies");
const mixedInitiative=sequence([.1,.5,.5,.5,.5,.5,.5,.9,.5,.5,.5,.5,.5,.5,.1,.5,.5,.5,.5,.5,.5]);
const twoWay=battles.resolveBattle(strongPlayer,weakOpponent,mixedInitiative);
assert.ok(twoWay.rounds.some(round=>round.attackingSide==="player")&&twoWay.rounds.some(round=>round.attackingSide==="opponent"),"Both skyscrapers must be able to launch attacks during one match");
assert.ok(twoWay.rounds.every(round=>battles.ATTACK_TACTICS.some(tactic=>tactic.id===round.counterTactic)), "Every round must expose the defender counterstrike doctrine for return-fire animation");
assert.ok(decisive.rounds.every(round=>round.winnerSide==="player"||round.winnerSide==="opponent"),"Every round must identify which skyscraper won");
assert.ok(twoWay.rounds.every(round=>round.playerAttack>0&&round.opponentAttack>0&&round.playerDefense>0&&round.opponentDefense>0), "Both skyscrapers must calculate a separate attack and defence in every round");
assert.ok(twoWay.rounds.every(round=>typeof round.playerLanded==="boolean"&&typeof round.opponentLanded==="boolean"), "Every exchange must report both hit outcomes");
assert.ok(twoWay.rounds.every(round=>round.playerAttackTactic&&round.opponentAttackTactic&&round.playerDefenseTactic&&round.opponentDefenseTactic), "Both corporations must retain their own attack and defence doctrines");
assert.ok(twoWay.rounds.every(round=>round.playerLanded?round.playerDamage>0:round.playerDamage===0), "Player direct damage must exist only when the player projectile hits the opponent");
assert.ok(twoWay.rounds.every(round=>round.opponentLanded?round.opponentDamage>0:round.opponentDamage===0), "Opponent direct damage must exist only when the opponent projectile hits the player");
const routing=battles.getRoundHitRouting({playerLanded:true,opponentLanded:false,playerDamage:24,opponentDamage:0,playerCounterDamage:3,opponentCounterDamage:0});
assert.deepEqual(routing,{playerAttackHitsOpponent:true,opponentAttackHitsPlayer:false,playerDamageTaken:0,opponentDamageTaken:27},"Hit routing must assign each projectile and counter to the tower it actually damages");

const peerPower={attack:100,defense:100,overall:100};
const peerMatch=battles.resolveBattle(peerPower,peerPower,()=>.5,{
 playerAttack:"assault",opponentAttack:"assault",playerDefense:"bastion",opponentDefense:"bastion",
 playerSpecialization:"vanguard",opponentSpecialization:"vanguard",playerAbility:false,opponentAbility:false
});
assert.ok(peerMatch.rounds.every(round=>round.playerLanded&&round.opponentLanded),"Equal corporations must trade direct hits in both directions instead of one side blocking every exchange");
assert.ok(peerMatch.rounds.every(round=>round.playerDamage>0&&round.opponentDamage>0),"Both equal-power towers must receive explicit, nonzero HP damage");

const counterSequence=sequence([.9,.5,.5,.5,.5,.5,.5,.01,.99,.9,.5,.5,.5,.5,.5,.5,.01,.99,.9,.5,.5,.5,.5,.5,.5,.01,.99]);
const counterMatch=battles.resolveBattle(peerPower,peerPower,counterSequence,{
 playerAttack:"assault",opponentAttack:"assault",playerDefense:"counter",opponentDefense:"bastion",
 playerSpecialization:"vanguard",opponentSpecialization:"vanguard",playerAbility:false,opponentAbility:false
});
assert.ok(counterMatch.rounds.every(round=>round.playerCounter&&round.playerCounterDamage>0&&round.opponentCounterDamage===0),"Counterattack damage must be explicit, bounded and owned by the defending tower");
for(const round of twoWay.rounds){
 const playerMargin=round.playerAttack-round.playerEffectiveDefense+(round.playerCounter?round.opponentEffectiveDefense*.16:0);
 const opponentMargin=round.opponentAttack-round.opponentEffectiveDefense+(round.opponentCounter?round.playerEffectiveDefense*.16:0);
 if(round.playerLanded&&!round.opponentLanded)assert.equal(round.winnerSide,"player");
 else if(round.opponentLanded&&!round.playerLanded)assert.equal(round.winnerSide,"opponent");
 else if(playerMargin!==opponentMargin)assert.equal(round.winnerSide,playerMargin>opponentMargin?"player":"opponent",
  "The round winner must compare each corporation's attack against the opposing effective defence");
}

function sequence(values){let i=0;return ()=>values[i++%values.length];}
const underdogBeatsFavourite=sequence([.1,.1,.1,.01,.99,.99,.01,.01,.99,.99,.99,.01,.99]);
const upset=battles.resolveBattle(
 {attack:95,defense:95,overall:95},
 {attack:100,defense:100,overall:100},
 underdogBeatsFavourite
);
assert.equal(upset.winner,"attacker","A slightly weaker player must be able to win through a favourable tactical sequence");
assert.ok(upset.playerUpset,"The engine must mark an underdog win");

const favouriteLoses=sequence([.9,.1,.1,.99,.01,.01,.99,.99,.01,.99,.99,.99,.01]);
const reverseUpset=battles.resolveBattle(
 {attack:100,defense:100,overall:100},
 {attack:95,defense:95,overall:95},
 favouriteLoses
);
assert.equal(reverseUpset.winner,"defender","A slightly stronger player must also be able to lose");
assert.ok(reverseUpset.opponentUpset,"The engine must mark an opponent underdog win");
assert.ok(upset.rounds.every(round=>round.attackingSide==="player"),"The first underdog test uses a high-variance player attack sequence");

const plannedAttack=battles.resolveBattle(
 {attack:220,defense:200,overall:210},
 {attack:180,defense:185,overall:182},
 ()=>.1,
 {playerAttack:"disruption",playerDefense:"counter",opponentDefense:"adaptive"}
);
assert.ok(plannedAttack.rounds.every(round=>round.attackingSide==="player"&&round.attackerTactic==="disruption"&&round.defenderTactic==="adaptive"),
 "The selected player attack doctrine and opponent defensive doctrine must be applied to every relevant round");
const plannedDefense=battles.resolveBattle(
 {attack:220,defense:200,overall:210},
 {attack:180,defense:185,overall:182},
 ()=>.9,
 {playerAttack:"precision",playerDefense:"counter",opponentAttack:"breach"}
);
assert.ok(plannedDefense.rounds.every(round=>round.attackingSide==="opponent"&&round.attackerTactic==="breach"&&round.defenderTactic==="counter"),
 "The selected player defence doctrine must be applied whenever the opponent attacks");
assert.equal(plannedAttack.playerTactics.attack,"disruption");
assert.equal(plannedDefense.playerTactics.defense,"counter");
assert.equal(battles.getLeague(200).id,"silver","League thresholds must be stable");
assert.equal(battles.leagueProgress(640).league.id,"gold");
assert.equal(battles.leagueProgress(640).pointsToNext,60,"League progress must expose points remaining to the next division");
assert.equal(battles.SPECIALIZATIONS.length,3,"The corporation roster must contain three distinct classes");
assert.deepEqual(battles.SPECIALIZATIONS.map(item=>item.id),["vanguard","bastion","engineer"]);
const playerPower={attack:100,defense:100,overall:100},rivalPower={attack:100,defense:100,overall:100};
const playerInitiative=()=>()=>.1;
const opponentInitiative=()=>()=>.9;
const overdrive=battles.resolveBattle(playerPower,rivalPower,playerInitiative(),{
 playerAttack:"assault",opponentDefense:"bastion",playerSpecialization:"vanguard",opponentAbility:false
});
const noOverdrive=battles.resolveBattle(playerPower,rivalPower,playerInitiative(),{
 playerAttack:"assault",opponentDefense:"bastion",playerSpecialization:"vanguard",playerAbility:false,opponentAbility:false
});
assert.equal(overdrive.playerSpecialization,"vanguard");
assert.equal(overdrive.rounds.filter(round=>round.playerAbilityUsed).length,1,"Overdrive must activate only once in the full match");
assert.equal(overdrive.rounds[1].playerAbility,"overdrive","Vanguard's ability must fire in its designated tactical round");
assert.ok(overdrive.rounds[1].playerAttack>noOverdrive.rounds[1].playerAttack,"Overdrive must materially increase the player strike score");
const fortify=battles.resolveBattle(rivalPower,playerPower,opponentInitiative(),{
 opponentAttack:"assault",playerDefense:"bastion",playerSpecialization:"bastion",opponentAbility:false
});
const noFortify=battles.resolveBattle(rivalPower,playerPower,opponentInitiative(),{
 opponentAttack:"assault",playerDefense:"bastion",playerSpecialization:"bastion",playerAbility:false,opponentAbility:false
});
assert.equal(fortify.rounds[1].playerAbility,"fortify");
assert.ok(fortify.rounds[1].playerDefense>noFortify.rounds[1].playerDefense,"Absolute Shield must increase the player defensive score");
const emp=battles.resolveBattle(rivalPower,playerPower,opponentInitiative(),{
 opponentAttack:"assault",playerDefense:"bastion",playerSpecialization:"engineer",opponentSpecialization:"vanguard",opponentAbility:false
});
const noEmp=battles.resolveBattle(rivalPower,playerPower,opponentInitiative(),{
 opponentAttack:"assault",playerDefense:"bastion",playerSpecialization:"engineer",opponentSpecialization:"vanguard",playerAbility:false,opponentAbility:false
});
assert.equal(emp.rounds[1].playerAbility,"emp");
assert.ok(emp.rounds[1].opponentAttack<noEmp.rounds[1].opponentAttack,"EMP must suppress the opposing attack score");

console.log("Tower battles: power, doctrines, three specializations, single-use abilities and league progression passed");
const source=require("node:fs").readFileSync(require.resolve("../index.html"),"utf8");
const ctx={};
require("node:vm").runInNewContext(source.slice(source.indexOf("function createTowerBattleState()"),source.indexOf("let state={balance:2500")),ctx);
assert.equal(ctx.createTowerBattleState().rating,0);
for(const [old,current] of [[984,0],[1000,0],[1260,260],[2000,1000]]){
 const save=ctx.normalizeTowerBattleState({rating:old,history:[{ratingAfter:old}]});
 assert.equal(save.rating,current);
 assert.equal(ctx.normalizeTowerBattleState(save).rating,current);
 assert.equal(ctx.normalizeTowerBattleState(save).history[0].ratingAfter,current);
}
assert.equal(battles.getLeague(0).id,"bronze");
