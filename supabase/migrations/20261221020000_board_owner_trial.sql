-- Set board_tester to NULL to remove the temporary control without a client release.
alter table office_ads.config add column board_tester bigint;
update office_ads.config set board_tester=9250724696 where singleton;

create function public.office_board_trial(p_uid bigint,p_activate boolean default false)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from office_ads.config where singleton and board_tester=p_uid) then
  return false;
 end if;
 if p_activate then
  insert into office_ads.players(uid) values(p_uid) on conflict do nothing;
  update office_ads.players set
   board_pass_until=now()+interval '720 hours',
   board_number=coalesce(board_number,nextval('office_ads.member_numbers')),
   board_joined_at=coalesce(board_joined_at,now())
   where uid=p_uid and (board_pass_until is null or board_pass_until<=now());
 end if;
 return true;
end $$;
revoke all on function public.office_board_trial(bigint,boolean) from public,anon,authenticated;
grant execute on function public.office_board_trial(bigint,boolean) to service_role;
