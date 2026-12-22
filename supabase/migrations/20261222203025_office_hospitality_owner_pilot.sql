-- Additive, disabled by default; only the already verified development owner.
-- Existing player/Atlas APIs, tables, grants and normal property purchases are unchanged.
create table public.office_hospitality_pilot_config(
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 owner_id text not null check(owner_id='9250724696')
);
insert into public.office_hospitality_pilot_config(singleton,enabled,owner_id)
values(true,false,'9250724696');
create table public.office_hospitality_ledger(
 player_id text primary key references public.players(id) on delete cascade check(player_id='9250724696'),
 revision integer not null default 0 check(revision>=0),
 cafe_stamp bigint, hotel_stamp bigint,
 halls jsonb not null check(jsonb_typeof(halls)='object' and octet_length(halls::text)<=256000),
 active_session jsonb check(active_session is null or (jsonb_typeof(active_session)='object' and octet_length(active_session::text)<=1000)),
 enrolled_at timestamptz not null default clock_timestamp()
);
create table public.office_hospitality_receipts(
 player_id text not null references public.office_hospitality_ledger(player_id) on delete cascade,
 request_id uuid not null, request_hash text not null check(length(request_hash)<=2000),
 ack jsonb not null check(jsonb_typeof(ack)='object' and octet_length(ack::text)<=1000),
 created_at timestamptz not null default clock_timestamp(),
 primary key(player_id,request_id)
);
alter table public.office_hospitality_pilot_config enable row level security;
alter table public.office_hospitality_ledger enable row level security;
alter table public.office_hospitality_receipts enable row level security;
revoke all on public.office_hospitality_pilot_config,public.office_hospitality_ledger,public.office_hospitality_receipts from public,anon,authenticated,service_role;
grant select on public.office_hospitality_pilot_config to service_role;
grant select,insert,update on public.office_hospitality_ledger to service_role;
grant select,insert on public.office_hospitality_receipts to service_role;
create function public.office_hospitality_stamp(p_layout jsonb,p_kind text)
returns bigint language sql immutable security invoker set search_path='' as $$
 select min((o->>'purchasedAt')::bigint)
 from jsonb_array_elements(case when jsonb_typeof(p_layout)='array' then p_layout else '[]'::jsonb end) m
 cross join lateral jsonb_array_elements(case when jsonb_typeof(m#>'{cityProperties,owned}')='array' then m#>'{cityProperties,owned}' else '[]'::jsonb end) o
 where m->>'type'='__meta' and o->>'id'=p_kind and p_kind in ('cafe','hotel') and
 case when o->>'purchasedAt' ~ '^[1-9][0-9]{0,14}$' then (o->>'purchasedAt')::bigint<=900000000000000 else false end;
$$;
revoke all on function public.office_hospitality_stamp(jsonb,text) from public,anon,authenticated;
grant execute on function public.office_hospitality_stamp(jsonb,text) to service_role;
create function public.office_hospitality_status(p_uid text,p_seed jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.players%rowtype;l public.office_hospitality_ledger%rowtype; a bigint;b bigint; owned jsonb:='[]'::jsonb;
begin
 if p_uid is distinct from '9250724696' or not exists(select 1 from public.office_hospitality_pilot_config where singleton and enabled and owner_id=p_uid)
 then return jsonb_build_object('enabled',false);end if;
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into p from public.players where id=p_uid for update;
 if not found or p.balance is null then return jsonb_build_object('enabled',false);end if;
 a:=public.office_hospitality_stamp(p.layout,'cafe');b:=public.office_hospitality_stamp(p.layout,'hotel');
 if jsonb_typeof(p_seed->'cafe') is distinct from 'object' or jsonb_typeof(p_seed->'hotel') is distinct from 'object'
  or p_seed#>>'{cafe,h}' is distinct from 'false' or p_seed#>>'{hotel,h}' is distinct from 'true'
 then return jsonb_build_object('enabled',false);end if;
 insert into public.office_hospitality_ledger(player_id,cafe_stamp,hotel_stamp,halls)
 values(p_uid,a,b,p_seed) on conflict(player_id) do nothing;
 select * into l from public.office_hospitality_ledger where player_id=p_uid for update;
 -- First purchase after enrollment can be recognized; never resurrect a
 -- different deed or rewrite existing halls if the owner resets the game.
 if (l.cafe_stamp is null and a is not null) or (l.hotel_stamp is null and b is not null) then
  update public.office_hospitality_ledger set cafe_stamp=coalesce(cafe_stamp,a),hotel_stamp=coalesce(hotel_stamp,b),revision=revision+1 where player_id=p_uid returning * into l;
 end if;
 if a is not null and a=l.cafe_stamp then owned:=owned||jsonb_build_array('cafe');end if;
 if b is not null and b=l.hotel_stamp then owned:=owned||jsonb_build_array('hotel');end if;
 return jsonb_build_object('enabled',true,'authority',jsonb_build_object('v',1,'balance',p.balance,
  'epoch',p.office_wallet_epoch,'revision',l.revision,'owned',owned,'halls',l.halls,'session',l.active_session,
  'serverNow',floor(extract(epoch from clock_timestamp())*1000)::bigint));
end;$$;
revoke all on function public.office_hospitality_status(text,jsonb) from public,anon,authenticated;
grant execute on function public.office_hospitality_status(text,jsonb) to service_role;

create function public.office_hospitality_commit(
 p_uid text,p_request_id uuid,p_property text,p_expected_epoch integer,p_expected_revision integer,
 p_server_now bigint,p_next_halls jsonb,p_next_session jsonb,p_delta bigint,p_earned bigint,
 p_hash text,p_ack jsonb
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.players%rowtype;l public.office_hospitality_ledger%rowtype;r public.office_hospitality_receipts%rowtype;
 v_now bigint;v_next_epoch integer;v_layout jsonb;stamp bigint;
begin
 if p_uid is distinct from '9250724696' or p_request_id is null or p_property not in ('cafe','hotel') or p_property is null
  or p_expected_epoch is null or p_expected_revision is null or p_server_now is null or p_delta is null
  or p_earned is null or p_earned<0 or p_earned>9000000000000000 or p_hash is null or length(p_hash)>2000
  or p_ack is null or jsonb_typeof(p_ack)<>'object'
  or p_next_halls is null or jsonb_typeof(p_next_halls)<>'object' or octet_length(p_next_halls::text)>256000
 then return jsonb_build_object('ok',false,'reason','invalid');end if;
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 if not exists(select 1 from public.office_hospitality_pilot_config where singleton and enabled and owner_id=p_uid)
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
revoke all on function public.office_hospitality_commit(text,uuid,text,integer,integer,bigint,jsonb,jsonb,bigint,bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.office_hospitality_commit(text,uuid,text,integer,integer,bigint,jsonb,jsonb,bigint,bigint,text,jsonb) to service_role;
