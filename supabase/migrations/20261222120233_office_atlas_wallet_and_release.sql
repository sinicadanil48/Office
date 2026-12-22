begin;
-- Draft for isolated validation only. Create the actual migration via local Supabase CLI after QA.
create table public.office_atlas_feature_config(
 singleton boolean primary key default true check(singleton),
 access_enabled boolean not null default false,
 self_enroll_enabled boolean not null default false,
 check(not self_enroll_enabled or access_enabled)
);
insert into public.office_atlas_feature_config(singleton) values(true);
alter table public.office_atlas_feature_config enable row level security;
revoke all on public.office_atlas_feature_config from public,anon,authenticated,service_role;
create function public.office_atlas_features() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('access',access_enabled,'selfEnroll',self_enroll_enabled)
 from public.office_atlas_feature_config where singleton;
$$;
revoke all on function public.office_atlas_features() from public,anon,authenticated,service_role;
grant execute on function public.office_atlas_features() to service_role;
create table public.office_atlas_ledger(
 player_id text primary key references public.players(id) on delete cascade,
 revision integer not null default 0 check(revision>=0),
 purchased_at bigint check(purchased_at is null or purchased_at>0),
 hall jsonb not null default 'null'::jsonb,
 enrolled_at timestamptz not null default clock_timestamp()
);
create table public.office_atlas_receipts(
 player_id text not null references public.office_atlas_ledger(player_id) on delete cascade,
 request_id uuid not null,
 request jsonb not null,
 result jsonb not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(player_id,request_id)
);
alter table public.office_atlas_ledger enable row level security;
alter table public.office_atlas_receipts enable row level security;
revoke all on public.office_atlas_ledger,public.office_atlas_receipts from public,anon,authenticated,service_role;

-- Server owns the Atlas deed, hall and wallet effect; never import client fixture fields.
create function public.office_atlas_deed(p_layout jsonb)
returns bigint language sql immutable set search_path='' as $$
 select min((o->>'purchasedAt')::bigint)
 from jsonb_array_elements(case when jsonb_typeof(p_layout)='array' then p_layout else '[]'::jsonb end) m
 cross join lateral jsonb_array_elements(case when jsonb_typeof(m#>'{cityProperties,owned}')='array' then m#>'{cityProperties,owned}' else '[]'::jsonb end) o
 where m->>'type'='__meta' and o->>'id'='casino' and
 case when o->>'purchasedAt' ~ '^[1-9][0-9]{0,14}$' then (o->>'purchasedAt')::bigint<=900000000000000 else false end;
$$;
create function public.office_atlas_canonical_layout(p_layout jsonb,p_stamp bigint)
returns jsonb language sql immutable set search_path='' as $$
 with entries as (
  select case when v->>'type'='__meta' then
   jsonb_set(v-'atlasHall'-'atlasRelease', '{cityProperties}', jsonb_build_object('owned',
    coalesce((select jsonb_agg(o) from jsonb_array_elements(case when jsonb_typeof(v#>'{cityProperties,owned}')='array' then v#>'{cityProperties,owned}' else '[]'::jsonb end) o
      where o->>'id' is distinct from 'casino'),'[]'::jsonb) ||
    case when p_stamp is null then '[]'::jsonb else jsonb_build_array(jsonb_build_object('id','casino','purchasedAt',p_stamp)) end))
   else v end v,n
  from jsonb_array_elements(p_layout) with ordinality as a(v,n)
 )
 select coalesce(jsonb_agg(v order by n),'[]'::jsonb) ||
   case when p_stamp is not null and not coalesce(bool_or(v->>'type'='__meta'),false)
   then jsonb_build_array(jsonb_build_object('type','__meta','cityProperties',jsonb_build_object('owned',jsonb_build_array(jsonb_build_object('id','casino','purchasedAt',p_stamp)))))
   else '[]'::jsonb end from entries;
$$;

create function public.office_atlas_credit_earned(p_layout jsonb,p_delta numeric)
returns jsonb language sql immutable set search_path='' as $$
 select coalesce(jsonb_agg(case when v->>'type'='__meta' then
  jsonb_set(v,'{totalEarned}',to_jsonb(least(9000000000000000::numeric,
   (case when v->>'totalEarned' ~ '^[0-9]{1,16}([.][0-9]{1,16})?$' then (v->>'totalEarned')::numeric else 0 end)+greatest(0,p_delta))))
  else v end order by n),'[]'::jsonb)
 from jsonb_array_elements(p_layout) with ordinality as a(v,n);
$$;

-- Enrollment is an explicit operator action, never exposed by the Edge HTTP action.
-- Existing saved deed is grandfathered once; that legacy source was client-trusted.
create function public.office_atlas_enroll(p_uid text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into p from public.players where id=p_uid for update;
 if not found or p.office_wallet_epoch>=2147483647 then return jsonb_build_object('ok',false);end if;
 if exists(select 1 from public.office_atlas_ledger where player_id=p_uid) then return jsonb_build_object('ok',true,'already',true);end if;
 insert into public.office_atlas_ledger(player_id,purchased_at) values(p_uid,public.office_atlas_deed(p.layout));
 update public.players set office_wallet_epoch=office_wallet_epoch+1,updated_at=clock_timestamp() where id=p_uid;
 return jsonb_build_object('ok',true);
end;$$;

-- Future opt-in only after an explicit current-client activation. Fence the exact
-- legacy main save generation as well as epoch (legacy saves do not increment epoch).
create function public.office_atlas_enroll_current(p_uid text,p_save_epoch integer,p_snapshot_at timestamptz)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;r jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into p from public.players where id=p_uid for update;
 if not found then return jsonb_build_object('ok',false,'reason','stale-wallet');end if;
 perform 1 from public.office_atlas_feature_config where singleton and access_enabled and self_enroll_enabled for share;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 if p_save_epoch is distinct from p.office_wallet_epoch or p_snapshot_at is distinct from p.updated_at
  or exists(select 1 from public.office_atlas_ledger where player_id=p_uid)
 then return jsonb_build_object('ok',false,'reason','stale-wallet');end if;
 r:=public.office_atlas_enroll(p_uid);
 if r->>'ok' is distinct from 'true' then return r;end if;
 return public.office_atlas_status(p_uid)||jsonb_build_object('ok',true);
end;$$;

-- Snapshot is read using the exact same lock as main saves, all monetary commands, CIA and reset.
create function public.office_atlas_status(p_uid text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;l public.office_atlas_ledger%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into l from public.office_atlas_ledger where player_id=p_uid;
 if not found then return jsonb_build_object('enabled',false);end if;
 select * into p from public.players where id=p_uid for update;
 if not found then return jsonb_build_object('enabled',false);end if;
 return jsonb_build_object('enabled',true,'revision',l.revision,'purchasedAt',l.purchased_at,'hall',l.hall,'mainBalance',p.balance,
  'saveEpoch',p.office_wallet_epoch,'serverNow',floor(extract(epoch from clock_timestamp())*1000)::bigint);
end;$$;

create function public.office_atlas_receipt(p_uid text,p_request_id uuid,p_request jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.office_atlas_receipts%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into r from public.office_atlas_receipts where player_id=p_uid and request_id=p_request_id;
 if not found then return null;end if;
 if r.request is distinct from p_request then return jsonb_build_object('ok',false,'reason','id-conflict');end if;
 return r.result||jsonb_build_object('replayed',true);
end;$$;

-- Trusted service-role only: Edge computes next state via pinned pure Atlas management rules.
-- Browser never supplies a balance delta or next state. Database fences concurrent writes atomically.
create function public.office_atlas_commit(p_uid text,p_request_id uuid,p_request jsonb,p_expected_epoch integer,p_expected_revision integer,
 p_server_now bigint,p_next_hall jsonb,p_delta numeric)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;l public.office_atlas_ledger%rowtype;r public.office_atlas_receipts%rowtype;
 v_now bigint:=floor(extract(epoch from clock_timestamp())*1000)::bigint; v_kind text:=p_request->>'kind'; v_stamp bigint; v_response jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into l from public.office_atlas_ledger where player_id=p_uid for update;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 select * into p from public.players where id=p_uid for update;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 v_now:=floor(extract(epoch from clock_timestamp())*1000)::bigint;
 select * into r from public.office_atlas_receipts where player_id=p_uid and request_id=p_request_id;
 if found then
  if r.request is distinct from p_request then return jsonb_build_object('ok',false,'reason','id-conflict');end if;
  -- Receipt acknowledges original transaction. It is not a fresh balance; caller must reload.
  return r.result||jsonb_build_object('replayed',true);
 end if;
 perform 1 from public.office_atlas_feature_config where singleton and access_enabled for share;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 if p_expected_epoch is distinct from p.office_wallet_epoch or p_expected_revision is distinct from l.revision
   or p.office_wallet_epoch>=2147483647 or l.revision>=2147483647 then return jsonb_build_object('ok',false,'reason','stale-wallet');end if;
 if p_request_id is null or v_kind is null or v_kind not in ('property-buy','build','move','sell','guard','team','operate-start','operate-choice','operate-finish')
   or p_server_now is null or p_server_now>v_now or v_now-p_server_now>10000 or p_delta is null or p_delta<>trunc(p_delta)
   or p_delta not between -10000000 and 10000000 or p.balance+p_delta not between 0 and 9000000000000000
 then return jsonb_build_object('ok',false,'reason','invalid');end if;
 if (v_kind in ('build','guard','team') and p_delta>=0) or (v_kind in ('move','operate-start','operate-choice') and p_delta<>0)
   or (v_kind in ('sell','operate-finish') and p_delta<0) or (v_kind='operate-finish' and p_delta>40000) then return jsonb_build_object('ok',false,'reason','invalid');end if;
 v_stamp:=l.purchased_at;
 if v_kind='property-buy' then
  if v_stamp is not null or p_delta<>-3000000 or p_next_hall is distinct from l.hall then return jsonb_build_object('ok',false,'reason','invalid');end if;
  v_stamp:=v_now;
 else
  if v_stamp is null or jsonb_typeof(p_next_hall) is distinct from 'object' or pg_column_size(p_next_hall)>100000
   or p_next_hall->>'testPurchases'='true' or p_next_hall->'open' is distinct from 'null'::jsonb
   or p_next_hall->'receipt' is distinct from 'null'::jsonb or jsonb_typeof(p_next_hall->'layout') is distinct from 'array'
  then return jsonb_build_object('ok',false,'reason','invalid');end if;
  if v_kind='operate-finish' and (jsonb_typeof(l.hall->'operatingShift') is distinct from 'object'
    or p_next_hall->'operatingShift' is distinct from 'null'::jsonb
    or case when p_next_hall#>>'{shift,amount}' ~ '^[0-9]{1,5}$' then (p_next_hall#>>'{shift,amount}')::numeric is distinct from p_delta else true end
    or p_next_hall#>>'{shift,ordinal}' is distinct from l.hall#>>'{operatingShift,ordinal}')
    then return jsonb_build_object('ok',false,'reason','invalid');end if;
  if jsonb_array_length(p_next_hall->'layout')>38 or exists(select 1 from jsonb_array_elements(p_next_hall->'layout') o where o->>'paid' is distinct from 'true' or o->>'testGranted'='true')
   then return jsonb_build_object('ok',false,'reason','invalid');end if;
 end if;
 perform set_config('office.investigation_save_epoch',p.office_wallet_epoch::text,true);
 update public.players set balance=balance+p_delta,layout=case when v_kind='operate-finish' then public.office_atlas_credit_earned(public.office_atlas_canonical_layout(layout,v_stamp),p_delta) else public.office_atlas_canonical_layout(layout,v_stamp) end,
  office_wallet_epoch=office_wallet_epoch+1,updated_at=clock_timestamp() where id=p_uid returning * into p;
 perform set_config('office.investigation_save_epoch','',true);
 update public.office_atlas_ledger set revision=revision+1,purchased_at=v_stamp,hall=p_next_hall where player_id=p_uid returning * into l;
 v_response:=jsonb_build_object('ok',true,'revision',l.revision,'purchasedAt',l.purchased_at,'hall',l.hall,'mainBalance',p.balance,
  'saveEpoch',p.office_wallet_epoch,'delta',p_delta,'serverNow',v_now,'replayed',false);
 insert into public.office_atlas_receipts(player_id,request_id,request,result) values(p_uid,p_request_id,p_request,v_response-'hall');
 return v_response;
end;$$;

-- Fence old clients even after reload. Non-enrolled accounts keep the exact preexisting behavior.
alter function public.office_save_investigation_safe(text,jsonb,integer) rename to office_save_investigation_legacy_impl;
alter function public.office_reset_investigation_safe(text,integer) rename to office_reset_investigation_legacy_impl;
create function public.office_save_investigation_safe(p_uid text,p_player jsonb,p_save_epoch integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 if exists(select 1 from public.office_atlas_ledger where player_id=p_uid) then return jsonb_build_object('ok',false,'reason','client-upgrade-required');end if;
 return public.office_save_investigation_legacy_impl(p_uid,p_player,p_save_epoch);
end;$$;
create function public.office_reset_investigation_safe(p_uid text,p_save_epoch integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 if exists(select 1 from public.office_atlas_ledger where player_id=p_uid) then return jsonb_build_object('deleted',false,'reason','client-upgrade-required');end if;
 return public.office_reset_investigation_legacy_impl(p_uid,p_save_epoch);
end;$$;

-- Every new-protocol main save increments the shared epoch, so two updated clients cannot overwrite each other.
create function public.office_atlas_save_main(p_uid text,p_player jsonb,p_save_epoch integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare l public.office_atlas_ledger%rowtype;p public.players%rowtype;r jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into l from public.office_atlas_ledger where player_id=p_uid;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 select * into p from public.players where id=p_uid for update;
 if not found or p_save_epoch is distinct from p.office_wallet_epoch or p.office_wallet_epoch>=2147483647 then return jsonb_build_object('ok',false,'reason','stale-wallet');end if;
 p_player:=jsonb_set(p_player,'{layout}',public.office_atlas_canonical_layout(p_player->'layout',l.purchased_at));
 r:=public.office_save_investigation_legacy_impl(p_uid,p_player,p_save_epoch);
 if r->>'ok' is distinct from 'true' then return r;end if;
 update public.players set office_wallet_epoch=office_wallet_epoch+1 where id=p_uid returning * into p;
 return jsonb_set(r,'{saveEpoch}',to_jsonb(p.office_wallet_epoch));
end;$$;

-- Full reset is explicit, clears hall and deed, retains enrollment & receipt tombstones.
create function public.office_atlas_reset_main(p_uid text,p_save_epoch integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare l public.office_atlas_ledger%rowtype;p public.players%rowtype;r jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into l from public.office_atlas_ledger where player_id=p_uid;
 if not found then return jsonb_build_object('deleted',false,'reason','disabled');end if;
 select * into p from public.players where id=p_uid for update;
 if not found or p_save_epoch is distinct from p.office_wallet_epoch or l.revision>=2147483647 then return jsonb_build_object('deleted',false,'reason','stale-wallet');end if;
 r:=public.office_reset_investigation_legacy_impl(p_uid,p_save_epoch);
 if r->>'deleted' is distinct from 'true' then return r;end if;
 update public.office_atlas_ledger set revision=revision+1,purchased_at=null,hall='null'::jsonb where player_id=p_uid;
 return r;
end;$$;

revoke all on function public.office_atlas_deed(jsonb),public.office_atlas_canonical_layout(jsonb,bigint),public.office_atlas_credit_earned(jsonb,numeric),
 public.office_atlas_enroll(text),public.office_atlas_enroll_current(text,integer,timestamptz),public.office_atlas_status(text),public.office_atlas_receipt(text,uuid,jsonb),public.office_atlas_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric),
 public.office_atlas_save_main(text,jsonb,integer),public.office_atlas_reset_main(text,integer),
 public.office_save_investigation_legacy_impl(text,jsonb,integer),public.office_reset_investigation_legacy_impl(text,integer),
 public.office_save_investigation_safe(text,jsonb,integer),public.office_reset_investigation_safe(text,integer)
 from public,anon,authenticated,service_role;
grant execute on function public.office_atlas_enroll(text),public.office_atlas_enroll_current(text,integer,timestamptz),public.office_atlas_status(text),public.office_atlas_receipt(text,uuid,jsonb),
 public.office_atlas_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric),public.office_atlas_save_main(text,jsonb,integer),public.office_atlas_reset_main(text,integer),
 public.office_save_investigation_safe(text,jsonb,integer),public.office_reset_investigation_safe(text,integer) to service_role;
-- Local review only. Apply after the Atlas ledger migration, never by itself in prod.
create table public.office_atlas_release_notices (
 player_id text not null references public.players(id) on delete cascade,
 release_version text not null,
 token uuid not null,
 reservation_expires_at timestamptz not null,
 seen_at timestamptz,
 primary key(player_id,release_version),
 check (release_version='atlas-release-v1')
);
alter table public.office_atlas_release_notices enable row level security;
revoke all on table public.office_atlas_release_notices from public,anon,authenticated,service_role;

create function public.office_atlas_release_claim(p_uid text,p_version text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_notice public.office_atlas_release_notices%rowtype;
        v_now timestamptz:=clock_timestamp(); v_token uuid;
begin
 -- Edge verifies Telegram identity and the service-wide Atlas access flag first.
 -- Take a shared parent-row lock to protect against concurrent player deletion; notice is independent of enrollment.
 if p_version is distinct from 'atlas-release-v1' then return jsonb_build_object('status','disabled');end if;
 perform 1 from public.players where id=p_uid for key share;
 if not found then return jsonb_build_object('status','disabled');end if;
 perform 1 from public.office_atlas_feature_config c where c.singleton and c.access_enabled and (c.self_enroll_enabled or exists(select 1 from public.office_atlas_ledger l where l.player_id=p_uid)) for share;
 if not found then return jsonb_build_object('status','disabled');end if;
 v_now:=clock_timestamp();
 insert into public.office_atlas_release_notices(player_id,release_version,token,reservation_expires_at)
 values (p_uid,p_version,gen_random_uuid(),v_now+interval '60 seconds') on conflict do nothing
 returning token into v_token;
 if found then return jsonb_build_object('status','reserved','token',v_token);end if;
 select * into v_notice from public.office_atlas_release_notices
 where player_id=p_uid and release_version=p_version for update;
 if v_notice.seen_at is not null then return jsonb_build_object('status','seen');end if;
 v_now:=clock_timestamp();
 if v_notice.reservation_expires_at>v_now then return jsonb_build_object('status','busy');end if;
 update public.office_atlas_release_notices set token=gen_random_uuid(),reservation_expires_at=v_now+interval '60 seconds'
 where player_id=p_uid and release_version=p_version returning token into v_token;
 return jsonb_build_object('status','reserved','token',v_token);
end;$$;

create function public.office_atlas_release_seen(p_uid text,p_version text,p_token uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_version is distinct from 'atlas-release-v1' or p_token is null then return false;end if;
 perform 1 from public.players where id=p_uid for key share;
 if not found then return false;end if;
 perform 1 from public.office_atlas_feature_config c where c.singleton and c.access_enabled and (c.self_enroll_enabled or exists(select 1 from public.office_atlas_ledger l where l.player_id=p_uid)) for share;
 if not found then return false;end if;
 -- Keep the winning token so that an acknowledgement retry is idempotent.
 update public.office_atlas_release_notices
 set seen_at=coalesce(seen_at,clock_timestamp())
 where player_id=p_uid and release_version=p_version and token=p_token;
 return found;
end;$$;
revoke all on function public.office_atlas_release_claim(text,text),public.office_atlas_release_seen(text,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.office_atlas_release_claim(text,text),public.office_atlas_release_seen(text,text,uuid) to service_role;
notify pgrst,'reload schema';
commit;
