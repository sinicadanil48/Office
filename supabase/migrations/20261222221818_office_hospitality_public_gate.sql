-- Additive public rollout. Do not enable public access in this migration.
-- Owner pilot behavior and existing player, hall and receipt rows remain intact.
alter table public.office_hospitality_pilot_config add column public_enabled boolean not null default false;
alter table public.office_hospitality_ledger drop constraint office_hospitality_ledger_player_id_check;
alter table public.office_hospitality_ledger add constraint office_hospitality_ledger_telegram_id_check check(player_id ~ '^[1-9][0-9]{0,20}$');
alter table public.office_atlas_ledger add column advanced_protocol boolean not null default false;
-- The existing configured owner may already have upgraded training/repair/theme
-- data. Mark only this compatibility bit; do not rewrite any hall, balance or receipt.
update public.office_atlas_ledger l set advanced_protocol=true
from public.office_hospitality_pilot_config c
where c.singleton and c.enabled and c.atlas_enabled and l.player_id=c.owner_id
 and jsonb_typeof(l.hall)='object';

-- Callable only by the verified Telegram service-role Edge. The lock is held
-- for the caller's transaction, so disabling access cannot race a commit.
-- No direct ledger privileges are granted to additional roles.
create function office_hospitality_internal.allowed(p_uid text,p_atlas boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare c public.office_hospitality_pilot_config%rowtype;
begin
 if p_uid is null or p_uid !~ '^[1-9][0-9]{0,20}$' then return false;end if;
 select * into c from public.office_hospitality_pilot_config where singleton for share;
 if not found or not c.enabled or (p_atlas and not c.atlas_enabled) then return false;end if;
 if p_uid is distinct from c.owner_id and not(c.public_enabled and c.atlas_enabled and c.portfolio_v2_enabled) then return false;end if;
 return exists(select 1 from public.office_atlas_ledger l where l.player_id=p_uid);
end;$$;
revoke all on function office_hospitality_internal.allowed(text,boolean) from public,anon,authenticated,service_role;
grant execute on function office_hospitality_internal.allowed(text,boolean) to service_role;


create or replace function public.office_hospitality_status(p_uid text,p_seed jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.players%rowtype;l public.office_hospitality_ledger%rowtype; a bigint;b bigint; owned jsonb:='[]'::jsonb;
begin
 if p_uid is null then return jsonb_build_object('enabled',false);end if;
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 if not office_hospitality_internal.allowed(p_uid,false) then return jsonb_build_object('enabled',false);end if;
 select * into p from public.players where id=p_uid for update;
 if not found or p.balance is null then return jsonb_build_object('enabled',false);end if;
 a:=public.office_hospitality_stamp(p.layout,'cafe');b:=public.office_hospitality_stamp(p.layout,'hotel');
 -- A signed-in public player without either deed must not be auto-enrolled.
 if a is null and b is null and p_uid is distinct from '9250724696' then return jsonb_build_object('enabled',false);end if;
 if p_seed is null or octet_length(p_seed::text)>256000 or jsonb_typeof(p_seed->'cafe') is distinct from 'object' or jsonb_typeof(p_seed->'hotel') is distinct from 'object'
  or p_seed#>>'{cafe,h}' is distinct from 'false' or p_seed#>>'{hotel,h}' is distinct from 'true'
 then return jsonb_build_object('enabled',false);end if;
 insert into public.office_hospitality_ledger(player_id,cafe_stamp,hotel_stamp,halls)
 values(p_uid,a,b,p_seed) on conflict(player_id) do nothing;
 select * into l from public.office_hospitality_ledger where player_id=p_uid for update;
 -- Exact full reset writes an empty sentinel; only this reset can discard
 -- the old halls. The next valid status uses the versioned server seed.
 if l.halls='{}'::jsonb then
  update public.office_hospitality_ledger set halls=p_seed,cafe_stamp=a,hotel_stamp=b,active_session=null,
   revision=revision+1 where player_id=p_uid returning * into l;
 elsif (l.cafe_stamp is null and a is not null) or (l.hotel_stamp is null and b is not null) then
  update public.office_hospitality_ledger set cafe_stamp=coalesce(cafe_stamp,a),hotel_stamp=coalesce(hotel_stamp,b),
   revision=revision+1 where player_id=p_uid returning * into l;
 end if;
 if a is not null and a=l.cafe_stamp then owned:=owned||jsonb_build_array('cafe');end if;
 if b is not null and b=l.hotel_stamp then owned:=owned||jsonb_build_array('hotel');end if;
 return jsonb_build_object('enabled',true,'authority',jsonb_build_object('v',1,'balance',p.balance,
  'epoch',p.office_wallet_epoch,'revision',l.revision,'owned',owned,'halls',l.halls,'session',l.active_session,
  'serverNow',floor(extract(epoch from clock_timestamp())*1000)::bigint));
end;$$;

create or replace function public.office_hospitality_commit(
 p_uid text,p_request_id uuid,p_property text,p_expected_epoch integer,p_expected_revision integer,
 p_server_now bigint,p_next_halls jsonb,p_next_session jsonb,p_delta bigint,p_earned bigint,
 p_hash text,p_ack jsonb
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.players%rowtype;l public.office_hospitality_ledger%rowtype;r public.office_hospitality_receipts%rowtype;
 v_now bigint;v_next_epoch integer;v_layout jsonb;stamp bigint;
begin
 if p_uid is null or p_request_id is null or p_property not in ('cafe','hotel') or p_property is null
  or p_expected_epoch is null or p_expected_revision is null or p_server_now is null or p_delta is null
  or p_earned is null or p_earned<0 or p_earned>9000000000000000 or p_hash is null or length(p_hash)>2000
  or p_ack is null or jsonb_typeof(p_ack)<>'object'
  or p_next_halls is null or jsonb_typeof(p_next_halls)<>'object' or octet_length(p_next_halls::text)>256000
 then return jsonb_build_object('ok',false,'reason','invalid');end if;
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 if not office_hospitality_internal.allowed(p_uid,false)
 then return jsonb_build_object('ok',false,'reason','disabled');end if;
 select * into p from public.players where id=p_uid for update;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 select * into l from public.office_hospitality_ledger where player_id=p_uid for update;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 stamp:=public.office_hospitality_stamp(p.layout,p_property);
 if stamp is null or stamp is distinct from (case when p_property='cafe' then l.cafe_stamp else l.hotel_stamp end)
 then return jsonb_build_object('ok',false,'reason','locked');end if;
 select * into r from public.office_hospitality_receipts where player_id=p_uid and request_id=p_request_id;
 if found then
  if r.request_hash is distinct from p_hash then return jsonb_build_object('ok',false,'reason','id-conflict');end if;
  return jsonb_build_object('ok',true,'replayed',true,'delta',0,'earned',0,'original',r.ack,
  'balance',trunc(p.balance)::bigint,'mainBalance',p.balance,'epoch',p.office_wallet_epoch,'revision',l.revision,'hall',l.halls->p_property,
  'session',case when l.active_session->>'property'=p_property then l.active_session->>'frame' else null end,
  'activeSession',case when l.active_session is null then null else jsonb_build_object('property',l.active_session->>'property','frame',l.active_session->>'frame') end);
 end if;
 if p.office_wallet_epoch is distinct from p_expected_epoch or l.revision is distinct from p_expected_revision
  or l.revision>=2147483647 or p.office_wallet_epoch>=2147483647 then return jsonb_build_object('ok',false,'reason','stale-wallet');end if;
 v_now:=floor(extract(epoch from clock_timestamp())*1000)::bigint;
 if p_server_now>v_now or v_now-p_server_now>10000 then return jsonb_build_object('ok',false,'reason','stale-clock');end if;
 if p.balance is null or p.balance::numeric+p_delta not between 0 and 9000000000000000
  or jsonb_typeof(p.layout) is distinct from 'array' then return jsonb_build_object('ok',false,'reason','invalid-wallet');end if;
 if jsonb_typeof(p_next_halls->'cafe') is distinct from 'object' or jsonb_typeof(p_next_halls->'hotel') is distinct from 'object'
  or p_next_halls#>>'{cafe,h}' is distinct from 'false' or p_next_halls#>>'{hotel,h}' is distinct from 'true'
  or (p_next_session is not null and jsonb_typeof(p_next_session) not in ('object','null'))
 then return jsonb_build_object('ok',false,'reason','invalid-hall');end if;
 v_next_epoch:=p.office_wallet_epoch+case when p_delta<>0 or p_earned>0 then 1 else 0 end;
 if p_delta<>0 or p_earned>0 then
  perform set_config('office.investigation_save_epoch',p.office_wallet_epoch::text,true);
  select coalesce(jsonb_agg(case when v->>'type'='__meta' then
    jsonb_set(v,'{totalEarned}',to_jsonb(least(9000000000000000::numeric,
      (case when v->>'totalEarned' ~ '^[0-9]{1,16}([.][0-9]{1,16})?$' then (v->>'totalEarned')::numeric else 0 end)+p_earned)))
    else v end order by n),'[]'::jsonb) into v_layout
  from jsonb_array_elements(p.layout) with ordinality as a(v,n);
  update public.players set balance=balance+p_delta,layout=v_layout,office_wallet_epoch=v_next_epoch,updated_at=clock_timestamp()
  where id=p_uid returning * into p;
  perform set_config('office.investigation_save_epoch','',true);
  if p.office_wallet_epoch is distinct from v_next_epoch then raise exception 'wallet epoch not advanced';end if;
 end if;
 update public.office_hospitality_ledger set revision=revision+1,halls=p_next_halls,
 active_session=case when p_next_session='null'::jsonb then null else p_next_session end
 where player_id=p_uid returning * into l;
 insert into public.office_hospitality_receipts(player_id,request_id,request_hash,ack,created_at)
 values(p_uid,p_request_id,p_hash,jsonb_build_object('delta',p_delta,'earned',p_earned,'epoch',p.office_wallet_epoch,'revision',l.revision),clock_timestamp());
 return jsonb_build_object('ok',true,'balance',trunc(p.balance)::bigint,'mainBalance',p.balance,'epoch',p.office_wallet_epoch,
 'revision',l.revision,'hall',l.halls->p_property,'session',case when l.active_session->>'property'=p_property then l.active_session->>'frame' else null end,
 'activeSession',case when l.active_session is null then null else jsonb_build_object('property',l.active_session->>'property','frame',l.active_session->>'frame') end,'delta',p_delta,'earned',p_earned);
end;$$;

CREATE OR REPLACE FUNCTION office_hospitality_internal.atlas_owner_commit(p_uid text, p_request_id uuid, p_request jsonb, p_expected_epoch integer, p_expected_revision integer, p_server_now bigint, p_next_hall jsonb, p_delta numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.players%rowtype;l public.office_atlas_ledger%rowtype;r public.office_atlas_receipts%rowtype;
 v_now bigint:=floor(extract(epoch from clock_timestamp())*1000)::bigint; v_kind text:=p_request->>'kind'; v_stamp bigint; v_response jsonb;
begin
 if p_uid is null then return jsonb_build_object('ok',false,'reason','disabled');end if;
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 if not office_hospitality_internal.allowed(p_uid,true) then return jsonb_build_object('ok',false,'reason','disabled');end if;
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
 if p_request_id is null or v_kind is null or v_kind not in ('property-buy','build','move','sell','guard','team','operate-start','operate-choice','operate-finish','train','repair','repair-finish','admissions','theme')
   or p_server_now is null or p_server_now>v_now or v_now-p_server_now>10000 or p_delta is null or p_delta<>trunc(p_delta)
   or p_delta not between -10000000 and 10000000 or p.balance+p_delta not between 0 and 9000000000000000
 then return jsonb_build_object('ok',false,'reason','invalid');end if;
 if (v_kind in ('build','guard','team','train','repair') and p_delta>=0) or (v_kind in ('move','operate-start','operate-choice','repair-finish','admissions','theme') and p_delta<>0)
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
  if v_kind='repair-finish' and (jsonb_typeof(l.hall->'repairJob') is distinct from 'object'
    or case when l.hall#>>'{repairJob,ends}' ~ '^[0-9]{1,15}$' then (l.hall#>>'{repairJob,ends}')::bigint>v_now else true end
    or p_next_hall ? 'repairJob') then return jsonb_build_object('ok',false,'reason','invalid');end if;
  if jsonb_array_length(p_next_hall->'layout')>38 or exists(select 1 from jsonb_array_elements(p_next_hall->'layout') o where o->>'paid' is distinct from 'true' or o->>'testGranted'='true')
   then return jsonb_build_object('ok',false,'reason','invalid');end if;
 end if;
 perform set_config('office.investigation_save_epoch',p.office_wallet_epoch::text,true);
 update public.players set balance=balance+p_delta,layout=case when v_kind='operate-finish' then public.office_atlas_credit_earned(public.office_atlas_canonical_layout(layout,v_stamp),p_delta) else public.office_atlas_canonical_layout(layout,v_stamp) end,
  office_wallet_epoch=office_wallet_epoch+1,updated_at=clock_timestamp() where id=p_uid returning * into p;
 perform set_config('office.investigation_save_epoch','',true);
 update public.office_atlas_ledger set revision=revision+1,purchased_at=v_stamp,hall=p_next_hall,advanced_protocol=true where player_id=p_uid returning * into l;
 v_response:=jsonb_build_object('ok',true,'revision',l.revision,'purchasedAt',l.purchased_at,'hall',l.hall,'mainBalance',p.balance,
  'saveEpoch',p.office_wallet_epoch,'delta',p_delta,'serverNow',v_now,'replayed',false);
 insert into public.office_atlas_receipts(player_id,request_id,request,result) values(p_uid,p_request_id,p_request,v_response-'hall');
 return v_response;
end;$function$
;

create or replace function public.office_atlas_commit(p_uid text,p_request_id uuid,p_request jsonb,p_expected_epoch integer,p_expected_revision integer,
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
 -- Preserve replay above, but never mix base rules into an upgraded hall.
 -- Lock the singleton even while disabled to serialize the public release.
 perform 1 from public.office_hospitality_pilot_config where singleton for share;
 if l.advanced_protocol or exists(select 1 from public.office_hospitality_pilot_config
   where singleton and enabled and public_enabled and atlas_enabled and portfolio_v2_enabled)
 then return jsonb_build_object('ok',false,'reason','reload');end if;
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

create or replace function public.office_atlas_status(p_uid text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;l public.office_atlas_ledger%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into l from public.office_atlas_ledger where player_id=p_uid;
 if not found then return jsonb_build_object('enabled',false);end if;
 select * into p from public.players where id=p_uid for update;
 if not found then return jsonb_build_object('enabled',false);end if;
 return jsonb_build_object('enabled',true,'revision',l.revision,'purchasedAt',l.purchased_at,'hall',l.hall,'mainBalance',p.balance,
  'saveEpoch',p.office_wallet_epoch,'serverNow',floor(extract(epoch from clock_timestamp())*1000)::bigint,
  'advancedProtocol',l.advanced_protocol,
  'legacyCommandAllowed',not(l.advanced_protocol or exists(select 1 from public.office_hospitality_pilot_config
    where singleton and enabled and public_enabled and atlas_enabled and portfolio_v2_enabled)));
end;$$;

create or replace function public.office_atlas_reset_main(p_uid text,p_save_epoch integer)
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
 update public.office_atlas_ledger set revision=revision+1,purchased_at=null,hall='null'::jsonb,advanced_protocol=false where player_id=p_uid;
 -- Keep historical receipts as tombstones; stale revisions/epochs cannot
 -- resurrect furniture or credit a previous sale/contract after reset.
 update public.office_hospitality_ledger set revision=case when revision=2147483647 then 0 else revision+1 end,
  cafe_stamp=null,hotel_stamp=null,halls='{}'::jsonb,active_session=null where player_id=p_uid;
 return r;
end;$$;

revoke all on function public.office_hospitality_status(text,jsonb),public.office_hospitality_commit(text,uuid,text,integer,integer,bigint,jsonb,jsonb,bigint,bigint,text,jsonb),public.office_atlas_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric),public.office_atlas_reset_main(text,integer),public.office_atlas_status(text),office_hospitality_internal.atlas_owner_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric) from public,anon,authenticated,service_role;
grant execute on function public.office_hospitality_status(text,jsonb),public.office_hospitality_commit(text,uuid,text,integer,integer,bigint,jsonb,jsonb,bigint,bigint,text,jsonb),public.office_atlas_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric),public.office_atlas_reset_main(text,integer),public.office_atlas_status(text),office_hospitality_internal.atlas_owner_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric) to service_role;
notify pgrst,'reload schema';
