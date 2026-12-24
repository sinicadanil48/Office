begin;
-- Disabled by default; enable only after matching frontend and Edge QA.
create table public.office_empire_feature_config(singleton boolean primary key default true check(singleton),access_enabled boolean not null default false,pilot_player_id text check(pilot_player_id is null or length(pilot_player_id) between 1 and 128));
insert into public.office_empire_feature_config(singleton) values(true);
create table public.office_empire_ledger(
 player_id text primary key references public.players(id) on delete cascade,
 revision integer not null check(revision>=0),
 branches jsonb not null,
 session jsonb,
 passive_at bigint not null check(passive_at>=0),
 carry numeric not null default 0 check(carry>=0 and carry<1)
);
create table public.office_empire_receipts(
 player_id text not null references public.office_empire_ledger(player_id) on delete cascade,
 request_id uuid not null, request jsonb not null, result jsonb not null,
 primary key(player_id,request_id)
);
alter table public.office_empire_feature_config enable row level security;
alter table public.office_empire_ledger enable row level security;
alter table public.office_empire_receipts enable row level security;
revoke all on public.office_empire_feature_config,public.office_empire_ledger,public.office_empire_receipts from public,anon,authenticated,service_role;

create function public.office_empire_status(p_uid text) returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;l public.office_empire_ledger%rowtype;nowms bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 if not exists(select 1 from public.office_empire_feature_config where singleton and access_enabled and (pilot_player_id is null or pilot_player_id=p_uid)) then
  return jsonb_build_object('enabled',false,'ok',false,'reason','disabled');
 end if;
 select * into p from public.players where id=p_uid;
 if not found then return jsonb_build_object('enabled',false,'ok',false,'reason','disabled');end if;
 if not exists(select 1 from public.office_atlas_ledger where player_id=p_uid) then
  return jsonb_build_object('enabled',false,'ok',false,'reason','needs-enrollment');
 end if;
 select * into l from public.office_empire_ledger where player_id=p_uid;
 nowms:=floor(extract(epoch from clock_timestamp())*1000)::bigint;
 return jsonb_build_object('enabled',true,'ok',true,'raw',jsonb_build_object(
 'balance',p.balance,'epoch',p.office_wallet_epoch,'revision',coalesce(l.revision,0),
 'snapshotAt',p.updated_at,'serverNow',nowms,'branches',l.branches,'session',l.session,'passiveAt',l.passive_at,'carry',coalesce(l.carry,0),
 'offlineCap',case when exists(select 1 from office_ads.players where uid=(case when p_uid ~ '^[0-9]{1,16}$' then p_uid::bigint end) and board_pass_until>clock_timestamp()) then 28800 else 14400 end,
 'main',jsonb_build_object('layout',p.layout,'prestige',p.prestige)));
end;$$;
create function public.office_empire_receipt(p_uid text,p_request_id uuid,p_request jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.office_empire_receipts%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into r from public.office_empire_receipts where player_id=p_uid and request_id=p_request_id;
 if not found then return null;end if;
 if r.request is distinct from p_request then return jsonb_build_object('ok',false,'reason','id-conflict');end if;
 return jsonb_build_object('ok',true,'replayed',true,'delta',0,'earned',0,'ack',r.result,'snapshot',public.office_empire_status(p_uid));
end;$$;
create function public.office_empire_commit(p_uid text,p_request_id uuid,p_request jsonb,p_expected_epoch integer,p_expected_revision integer,p_snapshot_at timestamptz,p_server_now bigint,p_next_branches jsonb,p_next_session jsonb,p_carry numeric,p_delta bigint,p_earned bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;l public.office_empire_ledger%rowtype;r public.office_empire_receipts%rowtype;nowms bigint;res jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 perform 1 from public.office_empire_feature_config where singleton and access_enabled and (pilot_player_id is null or pilot_player_id=p_uid) for share;
 if not found or not exists(select 1 from public.office_atlas_ledger where player_id=p_uid) then return jsonb_build_object('ok',false,'reason','disabled');end if;
 select * into p from public.players where id=p_uid for update;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 select * into r from public.office_empire_receipts where player_id=p_uid and request_id=p_request_id;
 if found then
  if r.request is distinct from p_request then return jsonb_build_object('ok',false,'reason','id-conflict');end if;
  return jsonb_build_object('ok',true,'replayed',true,'delta',0,'earned',0,'ack',r.result,'snapshot',public.office_empire_status(p_uid));
 end if;
 select * into l from public.office_empire_ledger where player_id=p_uid for update;
 if p_expected_epoch is distinct from p.office_wallet_epoch or p_expected_revision is distinct from coalesce(l.revision,0) or p_snapshot_at is distinct from p.updated_at or p.office_wallet_epoch>=2147483647 or coalesce(l.revision,0)>=2147483647 then return jsonb_build_object('ok',false,'reason','stale-wallet');end if;
 nowms:=floor(extract(epoch from clock_timestamp())*1000)::bigint;
 if p_server_now is null or p_server_now>nowms or p_server_now<nowms-10000 or p_server_now<coalesce(l.passive_at,0) or
 p_delta is null or p_earned is null or p_earned<0 or p_earned>9000000000000000 or p.balance::numeric+p_delta not between 0 and 9000000000000000 or
 p_carry is null or p_carry<0 or p_carry>=1 or p_request_id is null or jsonb_typeof(p_request) is distinct from 'object' or pg_column_size(p_request)>2048 or
 jsonb_typeof(p_next_branches) is distinct from 'object' or pg_column_size(p_next_branches)>1000000 or
 (p_next_session is not null and jsonb_typeof(p_next_session) not in ('object','null'))
 then return jsonb_build_object('ok',false,'reason','invalid-command');end if;
 -- All next-state fields and deltas are generated by the service-role Edge reducer, not by the public request.
 if l.player_id is null and p_request->>'kind' is distinct from 'buy-tower' then return jsonb_build_object('ok',false,'reason','no-tower');end if;
 perform set_config('office.investigation_save_epoch',p.office_wallet_epoch::text,true);
 update public.players set balance=balance+p_delta,layout=public.office_atlas_credit_earned(layout,p_earned),
 office_wallet_epoch=office_wallet_epoch+1,updated_at=clock_timestamp() where id=p_uid returning * into p;
 insert into public.office_empire_ledger(player_id,revision,branches,session,passive_at,carry)
 values(p_uid,coalesce(l.revision,0)+1,p_next_branches,nullif(p_next_session,'null'::jsonb),p_server_now,p_carry)
 on conflict(player_id) do update set revision=excluded.revision,branches=excluded.branches,session=excluded.session,passive_at=excluded.passive_at,carry=excluded.carry;
 res:=jsonb_build_object('delta',p_delta,'earned',p_earned,'revision',coalesce(l.revision,0)+1,'epoch',p.office_wallet_epoch);
 insert into public.office_empire_receipts values(p_uid,p_request_id,p_request,res);
 return jsonb_build_object('ok',true,'replayed',false,'delta',p_delta,'earned',p_earned,'ack',res,'snapshot',public.office_empire_status(p_uid));
end;$$;

-- Older cached clients must not overwrite an authoritative shared wallet.
alter function public.office_atlas_save_main(text,jsonb,integer) rename to office_atlas_save_main_pre_empire;
alter function public.office_atlas_reset_main(text,integer) rename to office_atlas_reset_main_pre_empire;
alter function public.office_save_investigation_safe(text,jsonb,integer) rename to office_save_investigation_safe_pre_empire;
alter function public.office_reset_investigation_safe(text,integer) rename to office_reset_investigation_safe_pre_empire;
create function public.office_atlas_save_main(p_uid text,p_player jsonb,p_save_epoch integer) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));if exists(select 1 from public.office_empire_ledger where player_id=p_uid) then return jsonb_build_object('ok',false,'reason','client-upgrade-required');end if;return public.office_atlas_save_main_pre_empire(p_uid,p_player,p_save_epoch);end;$$;
create function public.office_atlas_reset_main(p_uid text,p_save_epoch integer) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));if exists(select 1 from public.office_empire_ledger where player_id=p_uid) then return jsonb_build_object('deleted',false,'reason','client-upgrade-required');end if;return public.office_atlas_reset_main_pre_empire(p_uid,p_save_epoch);end;$$;
create function public.office_save_investigation_safe(p_uid text,p_player jsonb,p_save_epoch integer default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));if exists(select 1 from public.office_empire_ledger where player_id=p_uid) then return jsonb_build_object('ok',false,'reason','client-upgrade-required');end if;return public.office_save_investigation_safe_pre_empire(p_uid,p_player,p_save_epoch);end;$$;
create function public.office_reset_investigation_safe(p_uid text,p_save_epoch integer default null) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));if exists(select 1 from public.office_empire_ledger where player_id=p_uid) then return jsonb_build_object('deleted',false,'reason','client-upgrade-required');end if;return public.office_reset_investigation_safe_pre_empire(p_uid,p_save_epoch);end;$$;
create function public.office_empire_save_main(p_uid text,p_player jsonb,p_save_epoch integer,p_atlas boolean) returns jsonb language plpgsql security definer set search_path='' as $$
begin perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));if p_atlas then return public.office_atlas_save_main_pre_empire(p_uid,p_player,p_save_epoch);end if;
 if exists(select 1 from public.office_empire_ledger where player_id=p_uid) then return jsonb_build_object('ok',false,'reason','client-upgrade-required');end if;
 return public.office_save_investigation_safe_pre_empire(p_uid,p_player,p_save_epoch);end;$$;
create function public.office_empire_reset_main(p_uid text,p_save_epoch integer,p_atlas boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare r jsonb;l public.office_empire_ledger%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into l from public.office_empire_ledger where player_id=p_uid for update;
 if l.player_id is not null and (not p_atlas or l.revision>=2147483647) then return jsonb_build_object('deleted',false,'reason','client-upgrade-required');end if;
 if p_atlas then r:=public.office_atlas_reset_main_pre_empire(p_uid,p_save_epoch);else r:=public.office_reset_investigation_safe_pre_empire(p_uid,p_save_epoch);end if;
 if r->>'deleted'='true' and l.player_id is not null then
 update public.office_empire_ledger set revision=revision+1,branches='null'::jsonb,session=null,passive_at=floor(extract(epoch from clock_timestamp())*1000)::bigint,carry=0 where player_id=p_uid;
 end if;return r;
end;$$;
revoke all on function public.office_atlas_save_main_pre_empire(text,jsonb,integer),public.office_atlas_reset_main_pre_empire(text,integer),public.office_save_investigation_safe_pre_empire(text,jsonb,integer),public.office_reset_investigation_safe_pre_empire(text,integer) from public,anon,authenticated,service_role;
revoke all on function public.office_empire_status(text),public.office_empire_receipt(text,uuid,jsonb),public.office_empire_commit(text,uuid,jsonb,integer,integer,timestamptz,bigint,jsonb,jsonb,numeric,bigint,bigint),public.office_atlas_save_main(text,jsonb,integer),public.office_atlas_reset_main(text,integer),public.office_save_investigation_safe(text,jsonb,integer),public.office_reset_investigation_safe(text,integer),public.office_empire_save_main(text,jsonb,integer,boolean),public.office_empire_reset_main(text,integer,boolean) from public,anon,authenticated,service_role;
grant execute on function public.office_empire_status(text),public.office_empire_receipt(text,uuid,jsonb),public.office_empire_commit(text,uuid,jsonb,integer,integer,timestamptz,bigint,jsonb,jsonb,numeric,bigint,bigint),public.office_atlas_save_main(text,jsonb,integer),public.office_atlas_reset_main(text,integer),public.office_save_investigation_safe(text,jsonb,integer),public.office_reset_investigation_safe(text,integer),public.office_empire_save_main(text,jsonb,integer,boolean),public.office_empire_reset_main(text,integer,boolean) to service_role;

-- Standing summaries join server-authored branch totals without changing the saved
-- penthouse baseline or granting access to the private branch ledger. Keep the
-- existing invoker standings RPC and service-only grants.
create view office_private.empire_standing_totals with (security_barrier=true) as
 select l.player_id,
  coalesce(case when l.branches->'unlocked' @> '[0]'::jsonb then (l.branches #>> '{accounts,0,passivePrestige}')::numeric end,0)
   + coalesce(case when l.branches->'unlocked' @> '[1]'::jsonb then (l.branches #>> '{accounts,1,passivePrestige}')::numeric end,0) as prestige,
  coalesce(case when l.branches->'unlocked' @> '[0]'::jsonb then (l.branches #>> '{accounts,0,passiveIncome}')::numeric end,0)
   + coalesce(case when l.branches->'unlocked' @> '[1]'::jsonb then (l.branches #>> '{accounts,1,passiveIncome}')::numeric end,0) as income
 from public.office_empire_ledger l;
revoke all on office_private.empire_standing_totals from public,anon,authenticated,service_role;
grant select on office_private.empire_standing_totals to service_role;
create or replace function public.office_company_standings(p_uid text, p_mode text)
returns jsonb language sql stable security invoker set search_path = '' as $$
 with eligible as materialized (
  select p.id, p.username, p.income+coalesce(ei.income,0) as income, p.prestige+coalesce(ei.prestige,0) as prestige, p.mode, p.updated_at,
    case p_mode
     when 'league' then coalesce(b.rating, 0)::numeric
     when 'cycles' then coalesce((
      select case when meta #>> '{endgame,ipo,cycles}' ~ '^[0-9]{1,15}([.][0-9]{1,6})?$'
       then least(floor((meta #>> '{endgame,ipo,cycles}')::numeric), 100000) else 0 end
      from jsonb_array_elements(case when jsonb_typeof(p.layout)='array' then p.layout else '[]'::jsonb end)
       with ordinality as item(meta, ord)
      where meta->>'type'='__meta' order by ord limit 1
     ), 0)::numeric
     else p.prestige+coalesce(ei.prestige,0)
    end as score
  from public.players p
  left join office_private.empire_standing_totals ei on ei.player_id=p.id
  left join public.tower_battle_live_profiles b on p_mode='league' and b.player_id=p.id
  where p_mode in ('prestige','cycles','league') and p.id ~ '^[0-9]+$'
    and not exists (select 1 from office_private.standings_exclusions x where x.player_id=p.id)
    and (p_mode<>'league' or (p.mode='compete' and p.updated_at>=now()-interval '14 days'))
 ), top50 as (
  select e.* from eligible e
  order by e.score desc, case when p_mode='league' then e.updated_at end desc nulls last, e.id asc
  limit 50
 ), ranked_top as (
  select t.*, row_number() over (
   order by t.score desc, case when p_mode='league' then t.updated_at end desc nulls last, t.id asc
  ) as rank from top50 t
 ), caller as (
  select e.id,e.score,e.updated_at from eligible e where e.id=p_uid
 ), own_place as (
  select case when c.id is not null then 1 + (
   select count(*) from eligible p
   where p.score>c.score or (p.score=c.score and (
    (p_mode='league' and p.updated_at>c.updated_at) or
    ((p_mode<>'league' or p.updated_at=c.updated_at) and p.id<c.id)
   ))
  ) end as rank from caller c
 )
 select jsonb_build_object(
   'ranking',p_mode,
   'players',coalesce((select jsonb_agg(to_jsonb(r) order by r.rank) from ranked_top r),'[]'::jsonb),
   'ownRank',(select rank from own_place),
   'total',(select count(*) from eligible)
 )
$$;
revoke all on function public.office_company_standings(text,text) from public,anon,authenticated;
grant execute on function public.office_company_standings(text,text) to service_role;

commit;
