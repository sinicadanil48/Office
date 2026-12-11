const assert=require("node:assert/strict");
const battles=require("../tower-battles.js");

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
assert.ok(decisive.rounds.every(round=>round.winnerSide==="player"||round.winnerSide==="opponent"),"Every round must identify which skyscraper won");

function sequence(values){let i=0;return ()=>values[i++%values.length];}
const underdogBeatsFavourite=sequence([.1,.1,.1,.99,.01,.9,.9]);
const upset=battles.resolveBattle(
 {attack:95,defense:95,overall:95},
 {attack:100,defense:100,overall:100},
 underdogBeatsFavourite
);
assert.equal(upset.winner,"attacker","A slightly weaker player must be able to win through a favourable tactical sequence");
assert.ok(upset.playerUpset,"The engine must mark an underdog win");

const favouriteLoses=sequence([.9,.1,.1,.99,.01,.9,.9]);
const reverseUpset=battles.resolveBattle(
 {attack:100,defense:100,overall:100},
 {attack:95,defense:95,overall:95},
 favouriteLoses
);
assert.equal(reverseUpset.winner,"defender","A slightly stronger player must also be able to lose");
assert.ok(reverseUpset.opponentUpset,"The engine must mark an opponent underdog win");
assert.ok(upset.rounds.every(round=>round.attackingSide==="player"),"The first underdog test uses a high-variance player attack sequence");
console.log("Tower battles: power sources, automatic tactics, two-way attacks and underdog upsets passed");
