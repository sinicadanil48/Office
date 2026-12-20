-- A trial is removable only when it is still the exact grant that set the expiry.
alter table office_ads.players add column board_trial_until timestamptz;

-- Recognize the original owner's existing trial only if its creation and expiry
-- match and there has never been a paid invoice on this account.
update office_ads.players as p
set board_trial_until = p.board_pass_until
from office_ads.config as c
where c.singleton and c.board_tester = p.uid
  and p.board_pass_until > now()
  and p.board_pass_until = p.board_joined_at + interval '720 hours'
  and not exists (
    select 1 from office_ads.invoices i where i.uid = p.uid and i.paid_at is not null
  );

create function public.office_board_trial_control(p_uid bigint, p_action text)
returns text language plpgsql security definer set search_path = '' as $$
declare
 player office_ads.players;
 trial_active boolean;
 deadline timestamptz;
begin
 if p_action is null or p_action not in ('status','enable','disable')
    or not exists (select 1 from office_ads.config where singleton and board_tester = p_uid) then
  return 'forbidden';
 end if;
 if p_action = 'status' then
  select * into player from office_ads.players where uid = p_uid;
 else
  if p_action = 'enable' then
   insert into office_ads.players(uid) values (p_uid) on conflict do nothing;
  end if;
  -- Use the same row lock as the payment/refund path.
  select * into player from office_ads.players where uid = p_uid for update;
 end if;

 trial_active := coalesce(player.board_trial_until > now()
   and player.board_pass_until = player.board_trial_until
   and not exists (
    select 1 from office_ads.invoices i
    where i.uid = p_uid and i.refunded_at is null
      and i.paid_at >= player.board_trial_until - interval '720 hours'
   ), false);

 if trial_active then
  if p_action <> 'disable' then return 'trial'; end if;
  update office_ads.players set board_pass_until = now(), board_trial_until = null where uid = p_uid;
  return 'off';
 end if;
 if player.board_pass_until > now() then return 'member'; end if;
 if p_action <> 'enable' then return 'off'; end if;

 deadline := now() + interval '720 hours';
 update office_ads.players set board_pass_until = deadline, board_trial_until = deadline,
   board_number = coalesce(board_number, nextval('office_ads.member_numbers')),
   board_joined_at = coalesce(board_joined_at, now())
 where uid = p_uid;
 return 'trial';
end $$;
revoke all on function public.office_board_trial_control(bigint,text) from public,anon,authenticated;
grant execute on function public.office_board_trial_control(bigint,text) to service_role;

-- Preserve the existing RPC for clients still using the previous release.
create or replace function public.office_board_trial(p_uid bigint, p_activate boolean default false)
returns boolean language sql security definer set search_path = '' as $$
 select public.office_board_trial_control(p_uid, case when p_activate then 'enable' else 'status' end) <> 'forbidden';
$$;
