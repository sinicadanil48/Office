const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path');
globalThis.OfficeEconomyConfig=require('../economy-config.js');
const Store=require('../endgame-store.js'),Clan=require('../clanSystem.js');
test('ELO zero-based wire precisely converts legacy samples and never double shifts',async()=>{
 const {canonical,wire,requirement,delta,profile}=await import('../supabase/functions/_shared/elo-wire.mjs');
 assert.equal(canonical(1058,1),58);assert.equal(canonical(983,1),0);assert.equal(canonical(959,1),0);assert.equal(canonical(58,2),58);assert.equal(canonical(0,2),0);
 assert.equal(wire(58,2,1),1058);assert.equal(wire(58,2,2),58);assert.equal(requirement(800,1,2),0);
 assert.equal(delta(959,-16,1),0);assert.equal(delta(1000,16,1),16);assert.equal(profile({rating:58,elo_version:2,wins:4}).wins,4);
});
test('Clan saves migrate once, NPC values become canonical and zero meets a zero but not positive eligibility',()=>{
 const d=Store.normalize(null,{playerId:'u',playerName:'U'});assert.equal(d.holdings.eloVersion,2);assert.equal(d.holdings.directory[0].rating,460);
 const a=Store.normalize({holdings:{directory:[{id:'clan',name:'Clan',tag:'CLN',rating:1058,minElo:800,members:[{id:'member',elo:983}],applications:[{id:'app',elo:959}]}]}});
 const h=a.holdings.directory.find(x=>x.id==='clan');assert.equal(h.rating,58);assert.equal(h.minElo,0);assert.equal(h.members[0].elo,0);assert.equal(h.applications[0].elo,0);
 assert.deepEqual(Store.normalize(a).holdings.directory.find(x=>x.id==='clan'),h);
 const ss=Clan.create({getEnd:()=>a,getElo:()=>0,getPrestige:()=>0,getLevel:()=>0});h.minElo=1;assert.equal(ss.join('clan').reason,'elo');h.minElo=0;assert.equal(ss.join('clan').ok,true);assert.equal(ss.getMember().elo,0);
});
test('Migration retains historic match data and explicitly gates conversion and wrappers',()=>{
 const dir=path.join(__dirname,'../supabase/migrations');
 const bridge=fs.readFileSync(path.join(dir,'20261223115721_elo_v2_bridge.sql'),'utf8');
 const cut=fs.readFileSync(path.join(dir,'20261223121020_elo_v2_cutover.sql'),'utf8');
 assert.match(bridge,/REVOKE ALL ON FUNCTION public\.office_clan_create_elo[^\n]+FROM PUBLIC,anon,authenticated/);
 assert.match(bridge,/RETURN public\.office_clan_create_v2/);assert.match(cut,/IF v=2 THEN RETURN/);assert.match(cut,/elo_cutover_active/);
 assert.match(cut,/INSERT INTO office_private\.elo_legacy_audit/);assert.doesNotMatch(cut,/UPDATE public\.tower_battle_live_matches SET player_one_rating=/i);
});
