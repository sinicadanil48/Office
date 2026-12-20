begin;
set local plpgsql.check_asserts=on;
do $$
declare
 uid text:=gen_random_uuid()::text;
begin
 insert into public.players(id) values(uid);
 assert not public.office_player_has_floor_one(uid);
 update public.players set layout='[{"type":"__meta","buildingFloors":[{"id":1,"built":true}]}]' where id=uid;
 assert public.office_player_has_floor_one(uid);
 update public.players set layout='[{"type":"__meta","floorLayouts":{"1":[{"type":"desk"}]}}]' where id=uid;
 assert public.office_player_has_floor_one(uid);
 assert not has_table_privilege('anon','public.office_clans','insert');
 assert not has_table_privilege('authenticated','public.office_clan_members','update');
 assert not has_function_privilege('anon','public.office_player_has_floor_one(text)','execute');
end $$;
rollback;
