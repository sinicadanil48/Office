-- Run after tower_battle migrations in a disposable database.
BEGIN;
DO $$
DECLARE
 a text := gen_random_uuid()::text;
 b text := gen_random_uuid()::text;
 mid uuid;
 result jsonb;
BEGIN
 PERFORM tower_battle_get_profile(a,'Player',1000);
 PERFORM tower_battle_get_profile(b,'Friend',1000);
 INSERT INTO tower_battle_live_matches(player_one_id,player_two_id,player_one_name,player_two_name,
  player_one_rating,player_two_rating,player_one_loadout,player_two_loadout,player_one_power,player_two_power,combat_state)
 VALUES(a,b,'Player','Friend',1000,1000,'{}','{}','{}','{}',
  '{"started_at":1,"player_one_hp":0,"player_two_hp":40}') RETURNING id INTO mid;
 result:=tower_battle_tick(mid,b);
 PERFORM tower_battle_tick(mid,a);
 IF result->>'winner_id' IS DISTINCT FROM b OR
 (SELECT rating FROM tower_battle_live_profiles WHERE player_id=a) IS DISTINCT FROM 984 OR
 (SELECT rating FROM tower_battle_live_profiles WHERE player_id=b) IS DISTINCT FROM 1016 OR
 (SELECT wins FROM tower_battle_live_profiles WHERE player_id=b) IS DISTINCT FROM 1 OR
 (SELECT losses FROM tower_battle_live_profiles WHERE player_id=a) IS DISTINCT FROM 1 THEN
  RAISE EXCEPTION 'Friend win: expected exactly one paired ELO change';
 END IF;
END $$;
ROLLBACK;
