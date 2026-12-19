-- Only the Edge Function may invoke this state machine. No player saves are modified.
create schema office_ads;
revoke all on schema office_ads from public, anon, authenticated;
create table office_ads.config (
 singleton boolean primary key default true check(singleton),
 token text not null default (gen_random_uuid()::text || gen_random_uuid()::text),
 block text not null default '66555', enabled boolean not null default false
);
insert into office_ads.config default values;
create table office_ads.players (
 uid bigint primary key, turbo_until timestamptz, profit_until timestamptz,
 coupon uuid, last_start timestamptz
);
create table office_ads.views (
 id uuid primary key default gen_random_uuid(), uid bigint not null,
 placement text not null, started timestamptz not null default now(),
 confirmed timestamptz, claimed timestamptz, cancelled boolean not null default false
);
create index on office_ads.views(uid,started desc);
alter table office_ads.players enable row level security;
alter table office_ads.config enable row level security;
alter table office_ads.views enable row level security;
revoke all on all tables in schema office_ads from public,anon,authenticated;

create function public.office_ads_action(p_uid bigint,p_action text,p_block text,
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
 if p_uid is null or p_uid<=0 or p_block is distinct from cfg.block or not cfg.enabled then
  return '{"status":"disabled"}';
 end if;
 if p_action='callback' and p_token is distinct from cfg.token then return '{"status":"denied"}'; end if;
 insert into office_ads.players(uid) values(p_uid) on conflict do nothing;
 select * into player from office_ads.players where uid=p_uid for update;
 select count(*),max(confirmed)+interval '45 seconds' into used,retry from office_ads.views
  where uid=p_uid and confirmed>now()-interval '24 hours';
 if p_action='begin' then
  if p_placement is null or p_placement not in ('offline','turbo','profit','vip','gap','repair','discount') then outcome:='invalid';
  elsif used>=8 then outcome:='limit';
  elsif retry>now() or player.last_start>now()-interval '15 seconds'
   or (p_placement='turbo' and player.turbo_until>now())
   or (p_placement='profit' and player.profit_until>now())
   or (p_placement='discount' and player.coupon is not null) then outcome:='cooldown';
  elsif exists(select 1 from office_ads.views where uid=p_uid and not cancelled and claimed is null and started>now()-interval '4 minutes') then outcome:='busy';
  else
   update office_ads.players set last_start=now() where uid=p_uid;
   insert into office_ads.views(uid,placement) values(p_uid,p_placement) returning * into v;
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
    profit_until=case when v.placement='profit' then now()+interval '300 seconds' else profit_until end,
    coupon=case when v.placement='discount' then v.id else coupon end
    where uid=p_uid returning * into player;
   outcome:='granted';
  end if;
 elsif p_action='consume' then
  if player.coupon is null or player.coupon is distinct from p_id then outcome:='invalid';
  else
   update office_ads.players set coupon=null where uid=p_uid returning * into player;
   outcome:='spent';
  end if;
 elsif p_action<>'status' then outcome:='invalid';
 end if;
 return jsonb_build_object('status',outcome,'id',v.id,'placement',v.placement,
  'remaining',greatest(0,8-used),'now',now(),'retry',retry,
  'turbo',player.turbo_until,'profit',player.profit_until,'coupon',player.coupon);
end $$;
revoke all on function public.office_ads_action(bigint,text,text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.office_ads_action(bigint,text,text,text,uuid,text) to service_role;
