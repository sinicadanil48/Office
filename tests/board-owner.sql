begin;
set local plpgsql.check_asserts=on;
do $$
declare tester bigint:=9223372036854775701;
begin
 assert not has_function_privilege('authenticated','public.office_board_trial(bigint,boolean)','execute');
 assert not has_function_privilege('anon','public.office_board_trial(bigint,boolean)','execute');
 assert public.office_board_trial(9250724696,false);
 update office_ads.config set board_tester=tester;
 assert not public.office_board_trial(tester-1,true);
 assert public.office_board_trial(tester,false);
 assert not exists(select from office_ads.players where uid=tester);
 assert public.office_board_trial(tester,true);
 assert exists(select from office_ads.players where uid=tester and board_pass_until=now()+interval '720 hours'
  and board_joined_at=now() and board_number is not null);
 update office_ads.players set board_pass_until=now()+interval '1 day' where uid=tester;
 assert public.office_board_trial(tester,true);
 assert exists(select from office_ads.players where uid=tester and board_pass_until=now()+interval '1 day');
 assert not exists(select from office_ads.invoices where uid=tester);
 update office_ads.config set board_tester=null;
 assert not public.office_board_trial(tester,true);
end $$;
select 'passed' as checks;
rollback;
