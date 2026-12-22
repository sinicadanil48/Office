-- Additive, service-only. Passive income starts disabled.
begin;
alter table public.office_atlas_feature_config add column passive_enabled boolean not null default false,
 add column passive_pilot_player_id text check(passive_pilot_player_id is null or length(passive_pilot_player_id) between 1 and 64);
create or replace function public.office_atlas_features() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('access',access_enabled,'selfEnroll',self_enroll_enabled,'passive',passive_enabled,'passivePilot',passive_pilot_player_id)
 from public.office_atlas_feature_config where singleton;
$$;
create table public.office_atlas_passive_cursor(
 player_id text primary key references public.office_atlas_ledger(player_id) on delete cascade,
 frame_id uuid not null,
 hall_revision integer not null check(hall_revision>=0),
 updated_ms bigint not null check(updated_ms>0)
);
alter table public.office_atlas_passive_cursor enable row level security;
revoke all on public.office_atlas_passive_cursor from public,anon,authenticated,service_role;

create function public.office_atlas_passive_tick(p_uid text,p_request_id uuid,p_frame_id uuid,p_expected_epoch integer,p_expected_revision integer,p_rate integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.players%rowtype;l public.office_atlas_ledger%rowtype;r public.office_atlas_receipts%rowtype;c public.office_atlas_passive_cursor%rowtype;
 v_flags jsonb;v_now bigint;v_request jsonb;v_response jsonb;v_elapsed bigint;v_delta bigint:=0;v_cursor bigint;
begin
 v_flags:=public.office_atlas_features();
 if v_flags->>'access' is distinct from 'true' or v_flags->>'passive' is distinct from 'true'
  or v_flags->>'passivePilot' is not null and v_flags->>'passivePilot' is distinct from p_uid then return jsonb_build_object('ok',false,'reason','disabled');end if;
 if p_uid is null or p_request_id is null or p_frame_id is null or p_rate is null or p_rate not between 0 and 72 then
  return jsonb_build_object('ok',false,'reason','invalid');
 end if;
 perform pg_advisory_xact_lock(hashtextextended('office.investigation:'||p_uid,0));
 select * into l from public.office_atlas_ledger where player_id=p_uid for update;
 if not found or l.purchased_at is null then return jsonb_build_object('ok',false,'reason','locked');end if;
 select * into p from public.players where id=p_uid for update;
 if not found then return jsonb_build_object('ok',false,'reason','disabled');end if;
 v_request:=jsonb_build_object('kind','passive-tick','frameId',p_frame_id);
 select * into r from public.office_atlas_receipts where player_id=p_uid and request_id=p_request_id;
 if found then
  if r.request is distinct from v_request then return jsonb_build_object('ok',false,'reason','id-conflict');end if;
  return r.result||jsonb_build_object('replayed',true);
 end if;
 if l.revision is distinct from p_expected_revision or p.office_wallet_epoch is distinct from p_expected_epoch or p.office_wallet_epoch>=2147483647 then
  return jsonb_build_object('ok',false,'reason','stale-wallet');
 end if;
 if p.balance is null or p.balance not between 0 and 9000000000000000 then return jsonb_build_object('ok',false,'reason','invalid-wallet');end if;
 v_now:=floor(extract(epoch from clock_timestamp())*1000)::bigint;v_cursor:=v_now;
 select * into c from public.office_atlas_passive_cursor where player_id=p_uid;
 if found and c.frame_id=p_frame_id and c.hall_revision=l.revision and p_rate>0 then
  v_elapsed:=v_now-c.updated_ms;
  if v_elapsed>=0 and v_elapsed<1000 then return jsonb_build_object('ok',false,'reason','cadence');end if;
  if v_elapsed>=1000 and v_elapsed<=25000 then
   v_delta:=least(floor(9000000000000000-p.balance),p_rate*(v_elapsed/1000));
   v_cursor:=c.updated_ms+1000*(v_elapsed/1000);
  end if;
 end if;
 insert into public.office_atlas_passive_cursor(player_id,frame_id,hall_revision,updated_ms)
 values(p_uid,p_frame_id,l.revision,v_cursor)
 on conflict (player_id) do update set frame_id=excluded.frame_id,hall_revision=excluded.hall_revision,updated_ms=excluded.updated_ms;
 if v_delta>0 then
  update public.players set balance=balance+v_delta,layout=public.office_atlas_credit_earned(layout,v_delta),
   office_wallet_epoch=office_wallet_epoch+1,updated_at=clock_timestamp()
  where id=p_uid returning * into p;
 end if;
 v_response:=jsonb_build_object('ok',true,'revision',l.revision,'purchasedAt',l.purchased_at,'mainBalance',p.balance,
  'saveEpoch',p.office_wallet_epoch,'delta',v_delta,'serverNow',v_now,'passiveRate',p_rate,'replayed',false);
 insert into public.office_atlas_receipts(player_id,request_id,request,result) values(p_uid,p_request_id,v_request,v_response);
 return v_response;
end;$$;
revoke all on function public.office_atlas_passive_tick(text,uuid,uuid,integer,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.office_atlas_passive_tick(text,uuid,uuid,integer,integer,integer) to service_role;
commit;
