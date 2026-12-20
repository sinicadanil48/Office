alter table office_ads.players
 add column board_pass_until timestamptz,
 add column board_joined_at timestamptz,
 add column board_number bigint unique;
create sequence office_ads.member_numbers start 10001;
create table office_ads.invoices (
 id uuid primary key default gen_random_uuid(), uid bigint not null,
 stars integer not null check(stars between 1 and 10000),
 created_at timestamptz not null default now(), charge text unique,
 paid_at timestamptz, refunded_at timestamptz
);
create index on office_ads.invoices(uid,created_at desc);
alter table office_ads.invoices enable row level security;
revoke all on office_ads.invoices from public,anon,authenticated;

create function public.office_board_payment(p_uid bigint,p_action text,p_stars int,
 p_id uuid default null,p_charge text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare bill office_ads.invoices;
begin
 if p_uid is null or p_uid<=0 then return '{"ok":false}'; end if;
 insert into office_ads.players(uid) values(p_uid) on conflict do nothing;
 perform 1 from office_ads.players where uid=p_uid for update;
 if p_action='invoice' then
  select * into bill from office_ads.invoices where uid=p_uid and stars=p_stars and paid_at is null
   and created_at>now()-interval '10 minutes' order by created_at desc limit 1;
  if not found then
   insert into office_ads.invoices(uid,stars) values(p_uid,p_stars) returning * into bill;
  end if;
  return jsonb_build_object('ok',true,'id',bill.id);
 end if;
 select * into bill from office_ads.invoices where uid=p_uid and id=p_id and stars=p_stars for update;
 if not found then return '{"ok":false}'; end if;
 if p_action='check' then
  return jsonb_build_object('ok',bill.paid_at is null and bill.created_at>now()-interval '30 minutes');
 end if;
 if coalesce(p_charge,'')='' then return '{"ok":false}'; end if;
 if p_action='paid' then
  if bill.paid_at is not null then return jsonb_build_object('ok',bill.charge=p_charge); end if;
  update office_ads.invoices set charge=p_charge,paid_at=now() where id=p_id;
  update office_ads.players set board_pass_until=greatest(board_pass_until,now())+interval '720 hours',
   board_number=coalesce(board_number,nextval('office_ads.member_numbers')),
   board_joined_at=coalesce(board_joined_at,now()) where uid=p_uid;
 elsif p_action='refund' and bill.charge=p_charge then
  if bill.refunded_at is null then
   update office_ads.invoices set refunded_at=now() where id=p_id;
   update office_ads.players set board_pass_until=board_pass_until-interval '720 hours' where uid=p_uid;
  end if;
 else return '{"ok":false}';
 end if;
 return '{"ok":true}';
end $$;
revoke all on function public.office_board_payment(bigint,text,int,uuid,text) from public,anon,authenticated;
grant execute on function public.office_board_payment(bigint,text,int,uuid,text) to service_role;

create function public.office_board_badges(p_ids bigint[])
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(uid,board_pass_until),'{}'::jsonb) from office_ads.players
 where uid=any(p_ids[1:100]) and board_pass_until>now()
$$;
revoke all on function public.office_board_badges(bigint[]) from public,anon,authenticated;
grant execute on function public.office_board_badges(bigint[]) to service_role;

create or replace function public.office_ads_action(p_uid bigint,p_action text,p_block text,
 p_placement text default '',p_id uuid default null,p_token text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 cfg office_ads.config;
 player office_ads.players;
 v office_ads.views;
 used int;
 outcome text := 'ok';
 retry timestamptz;
begin
 select * into cfg from office_ads.config;
 if p_uid is null or p_uid<=0 or p_block is distinct from cfg.block or (not cfg.enabled and p_action<>'status') then
  return '{"status":"disabled"}';
 end if;
 if p_action='callback' and p_token is distinct from cfg.token then return '{"status":"denied"}'; end if;
 insert into office_ads.players(uid) values(p_uid) on conflict do nothing;
 select * into player from office_ads.players where uid=p_uid for update;
 select count(*),max(confirmed)+interval '45 seconds' into used,retry from office_ads.views
  where uid=p_uid and confirmed>now()-interval '24 hours';
 if p_action='begin' then
  if p_placement is null or p_placement not in ('offline','turbo','profit','vip','gap','repair') then outcome:='invalid';
  elsif used>=8 then outcome:='limit';
  elsif retry>now() or player.last_start>now()-interval '15 seconds'
   or (p_placement='turbo' and player.turbo_until>now())
   or (p_placement='profit' and player.profit_until>now())
 then outcome:='cooldown';
  elsif exists(select 1 from office_ads.views where uid=p_uid and not cancelled and claimed is null and started>now()-interval '4 minutes') then outcome:='busy';
  else
   update office_ads.players set last_start=now() where uid=p_uid;
   insert into office_ads.views(uid,placement) values(p_uid,p_placement) returning * into v;
   -- Keep the player lock and use exactly the same claim path and rolling quota.
   if player.board_pass_until>now() then
    update office_ads.views set confirmed=now() where id=v.id;
    return public.office_ads_action(p_uid,'claim',p_block,p_placement,v.id);
   end if;
  end if;
 elsif p_action='callback' then
  if used>=8 then return '{"status":"limit"}'; end if;
  update office_ads.views set confirmed=now() where uid=p_uid and not cancelled and confirmed is null
   and started>now()-interval '4 minutes';
  return '{"status":"ok"}';
 elsif p_action='cancel' then
  update office_ads.views set cancelled=true where uid=p_uid and id=p_id and claimed is null;
 elsif p_action='claim' then
  select * into v from office_ads.views where id=p_id and uid=p_uid and not cancelled
   and placement=p_placement and started>now()-interval '4 minutes';
  if not found or v.claimed is not null then outcome:='invalid';
  elsif v.confirmed is null then outcome:='waiting';
  else
   update office_ads.views set claimed=now() where id=v.id;
   update office_ads.players set
    turbo_until=case when v.placement='turbo' then now()+interval '60 seconds' else turbo_until end,
    profit_until=case when v.placement='profit' then now()+interval '300 seconds' else profit_until end
    where uid=p_uid returning * into player;
   outcome:='granted';
  end if;
 elsif p_action<>'status' then outcome:='invalid';
 end if;
 return jsonb_build_object('status',outcome,'id',v.id,'placement',v.placement,
  'boardUntil',player.board_pass_until,'joined',player.board_joined_at,'number',player.board_number,
  'enabled',cfg.enabled,'remaining',greatest(0,8-used),'now',now(),'retry',retry,
  'turbo',player.turbo_until,'profit',player.profit_until);
end $$;
revoke all on function public.office_ads_action(bigint,text,text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.office_ads_action(bigint,text,text,text,uuid,text) to service_role;
