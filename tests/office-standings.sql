begin;
set local plpgsql.check_asserts=on;
do $$
declare result jsonb;
begin
 assert not has_function_privilege('anon','public.office_company_standings(text,text)','execute');
 assert not has_function_privilege('authenticated','public.office_company_standings(text,text)','execute');
 assert has_function_privilege('service_role','public.office_company_standings(text,text)','execute');

 -- Ties span the cutoff. IDs 49/50/51 persist in stable order at equal score.
 insert into public.players(id,username,balance,income,prestige,mode,layout,updated_at)
 select (9000000000000+g)::text, 'Company '||g, 1000, 100,
  case when g between 49 and 51 then 110 else 160-g end,
  case when g=62 then 'peace' else 'compete' end,
  jsonb_build_array(jsonb_build_object('type','__meta','endgame',
   jsonb_build_object('ipo',jsonb_build_object('cycles',70-g)))),
  case when g=61 then now()-interval '15 days' else now() end
 from generate_series(1,62) as g;
 insert into public.players(id,username,balance,income,prestige,mode,layout,updated_at)
 values('test_nonnumeric','Test account',0,0,9999,'compete','[]',now());
 -- The preset prestige at g=49–51 ties with three records but sorts by ID.
 result:=public.office_company_standings('9000000000060','prestige');
 assert jsonb_array_length(result->'players')=50;
 assert (result->>'ownRank')::int=60 and (result->>'total')::int=62;
 assert result #>> '{players,49,id}'='9000000000050';
 assert (public.office_company_standings('9000000000051','prestige')->>'ownRank')::int=51;
 result:=public.office_company_standings('9000000000051','cycles');
 assert jsonb_array_length(result->'players')=50 and (result->>'ownRank')::int=51;
 assert result #>> '{players,0,id}'='9000000000001';
 result:=public.office_company_standings('9000000000061','league');
 assert jsonb_array_length(result->'players')=50 and (result->>'total')::int=60;
 assert (result->>'ownRank') is null;
 assert (public.office_company_standings('9000000000062','league')->>'ownRank') is null;
 assert (public.office_company_standings('9000000000054','league')->>'ownRank')::int=54;
end $$;
select 'passed' as checks;
rollback;
