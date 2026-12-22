-- Additive, service-only owner variant of existing Atlas commit. Existing RPC unchanged.
alter table public.office_hospitality_pilot_config add column atlas_enabled boolean not null default false;
create schema office_hospitality_internal;
revoke all on schema office_hospitality_internal from public,anon,authenticated;
grant usage on schema office_hospitality_internal to service_role;
CREATE OR REPLACE FUNCTION office_hospitality_internal.atlas_owner_commit(p_uid text, p_request_id uuid, p_request jsonb, p_expected_epoch integer, p_expected_revision integer, p_server_now bigint, p_next_hall jsonb, p_delta numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare p public.players%rowtype;l public.office_atlas_ledger%rowtype;r public.office_atlas_receipts%rowtype;
 v_now bigint:=floor(extract(epoch from clock_timestamp())*1000)::bigint; v_kind text:=p_request->>'kind'; v_stamp bigint; v_response jsonb;
begin
 if p_uid is distinct from '9250724696' or not exists(select 1 from public.office_hospitality_pilot_config where singleton and enabled and atlas_enabled and owner_id=p_uid) then return jsonb_build_object('ok',false,'reason','disabled');end if;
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
 update public.office_atlas_ledger set revision=revision+1,purchased_at=v_stamp,hall=p_next_hall where player_id=p_uid returning * into l;
 v_response:=jsonb_build_object('ok',true,'revision',l.revision,'purchasedAt',l.purchased_at,'hall',l.hall,'mainBalance',p.balance,
  'saveEpoch',p.office_wallet_epoch,'delta',p_delta,'serverNow',v_now,'replayed',false);
 insert into public.office_atlas_receipts(player_id,request_id,request,result) values(p_uid,p_request_id,p_request,v_response-'hall');
 return v_response;
end;$function$
;
revoke all on function office_hospitality_internal.atlas_owner_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric) from public,anon,authenticated,service_role;
grant execute on function office_hospitality_internal.atlas_owner_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric) to service_role;
create function public.office_atlas_owner_commit(p_uid text,p_request_id uuid,p_request jsonb,p_expected_epoch integer,p_expected_revision integer,p_server_now bigint,p_next_hall jsonb,p_delta numeric) returns jsonb language sql security invoker set search_path='' as $$ select office_hospitality_internal.atlas_owner_commit(p_uid,p_request_id,p_request,p_expected_epoch,p_expected_revision,p_server_now,p_next_hall,p_delta); $$;
revoke all on function public.office_atlas_owner_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric) from public,anon,authenticated,service_role;
grant execute on function public.office_atlas_owner_commit(text,uuid,jsonb,integer,integer,bigint,jsonb,numeric) to service_role;
