begin;
alter table public.players add column office_wallet_epoch integer not null default 0 check (office_wallet_epoch>=0);

create table public.office_investigation_ledger (
  player_id text primary key references public.players(id) on delete cascade,
  revision integer not null check (revision between 1 and 14),
  state jsonb not null
);
alter table public.office_investigation_ledger enable row level security;
revoke all on table public.office_investigation_ledger from public, anon, authenticated, service_role;

create function public.office_investigation_requirements(p_layout jsonb,p_balance numeric)
returns jsonb language sql immutable set search_path = '' as $$
  with meta as (
    select coalesce((select v from jsonb_array_elements(
      case when jsonb_typeof(p_layout)='array' then p_layout else '[]'::jsonb end
    ) with ordinality as a(v,n) where v->>'type'='__meta' order by n desc limit 1),'{}'::jsonb) as v
  ), floors as (
    select distinct floor->>'id' as id
    from meta cross join lateral jsonb_array_elements(
      case when jsonb_typeof(meta.v->'buildingFloors')='array' then meta.v->'buildingFloors' else '[]'::jsonb end
    ) as f(floor)
    where floor->>'id' in ('1','2','3','4','5') and floor->'built' is distinct from 'false'::jsonb
  ), staff as (
    select distinct case
      when length(obj->>'id') between 1 and 128 then 'id:' || (obj->>'id')
      else 'pos:' || floors.id || ':' || (obj->>'type') || ':' || (obj->>'x') || ':' || (obj->>'y')
    end as staff_id
    from meta cross join floors cross join lateral jsonb_array_elements(
      case when jsonb_typeof(meta.v->'floorLayouts'->floors.id)='array' then meta.v->'floorLayouts'->floors.id else '[]'::jsonb end
    ) as o(obj)
    where obj->>'type' in ('sysadmin','itservice','itdev','itinfra','itsec')
      and case when obj#>>'{employeeCareer,xp}' ~ '^[0-9]{1,16}([.][0-9]{1,16})?$'
          then (obj#>>'{employeeCareer,xp}')::numeric >= 3600 else false end
  )
  select jsonb_build_object(
    'penthouse',exists(select 1 from floors where id='5'),
    'fullIT',coalesce(jsonb_typeof(v->'developmentProgress')='array' and
        v->'developmentProgress' @> '["it","itservice","itdev","itinfra","itsec"]'::jsonb,false),
    'qualifiedStaff',(select count(staff_id) from staff),
    'mainBalance',p_balance
  ) from meta;
$$;

create function public.office_investigation_protect_snapshot()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.office_wallet_epoch>0 and current_setting('office.investigation_save_epoch',true) is distinct from old.office_wallet_epoch::text
  then raise exception using errcode='40001',message='office cloud save needs the current branch wallet epoch';
  end if;
  return new;
end;
$$;
create trigger office_investigation_protect_snapshot
before update of layout on public.players for each row
execute function public.office_investigation_protect_snapshot();

create function public.office_save_investigation_safe(p_uid text,p_player jsonb,p_save_epoch integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_player public.players%rowtype;
  v_exists boolean;
  v_epoch integer;
  v_layout jsonb;
  v_ok boolean := false;
begin
  if p_uid is null or p_player->>'id' is distinct from p_uid or jsonb_typeof(p_player->'layout') is distinct from 'array'
  then raise exception using errcode='22023',message='invalid normalized Office player';
  end if;
  if jsonb_array_length(p_player->'layout')>8000 then raise exception using errcode='22023',message='Office layout too large'; end if;

  perform pg_advisory_xact_lock(hashtextextended('office.investigation:' || p_uid,0));
  select * into v_player from public.players where id=p_uid for update;
  v_exists := found;
  v_epoch := coalesce(v_player.office_wallet_epoch,0);

  if coalesce(p_save_epoch,0)=v_epoch then
    select coalesce(jsonb_agg(case when v->>'type'='__meta' then v-'investigationBranch' else v end order by n),'[]'::jsonb)
      into v_layout from jsonb_array_elements(p_player->'layout') with ordinality as a(v,n);
    perform set_config('office.investigation_save_epoch',v_epoch::text,true);
    if v_exists then
      update public.players set username=p_player->>'username',balance=(p_player->>'balance')::numeric,
        income=(p_player->>'income')::numeric,prestige=(p_player->>'prestige')::numeric,
        mode=p_player->>'mode',layout=v_layout,updated_at=clock_timestamp()
      where id=p_uid returning * into v_player;
    else
      insert into public.players(id,username,balance,income,prestige,mode,layout,updated_at)
      values(p_uid,p_player->>'username',(p_player->>'balance')::numeric,(p_player->>'income')::numeric,
        (p_player->>'prestige')::numeric,p_player->>'mode',v_layout,clock_timestamp())
      on conflict (id) do nothing returning * into v_player;
    end if;
    v_ok := found;
    perform set_config('office.investigation_save_epoch','',true);
  end if;

  return jsonb_build_object('ok',v_ok,'reason',case when not v_ok then 'stale-wallet' end,
    'saveEpoch',v_epoch,'player',case when v_player.id is not null then jsonb_build_object('id',v_player.id,'username',v_player.username,'balance',v_player.balance,
      'income',v_player.income,'prestige',v_player.prestige,'mode',v_player.mode,
      'layout',v_player.layout,'updated_at',v_player.updated_at) end);
end;
$$;

create function public.office_investigation_action(
  p_uid text,p_action text,p_id text default null,p_revision integer default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_player public.players%rowtype;
  v_ledger public.office_investigation_ledger%rowtype;
  v_state jsonb;
  v_requirements jsonb;
  v_revision integer := 0;
  v_now bigint;
  v_reason text;
  v_case text;
  v_base integer;
  v_steps jsonb;
  v_stage integer;
  v_seconds integer;
  v_quality integer;
  v_finish bigint;
  v_payout integer;
  v_catalog constant jsonb := '{
    "cargo_notes":[12,1],"cargo_timeline":[25,2],"cargo_summary":[16,1],"cargo_review":[31,2],
    "archive_labels":[16,1],"archive_dates":[30,2],"archive_summary":[20,1],"archive_context":[36,2],
    "exhibit_brief":[20,1],"exhibit_inventory":[34,2],"exhibit_record":[23,1],"exhibit_review":[40,2]
  }'::jsonb;
  v_options constant jsonb := '{
    "cargo":[["cargo_notes","cargo_timeline"],["cargo_summary","cargo_review"]],
    "archive":[["archive_labels","archive_dates"],["archive_summary","archive_context"]],
    "exhibit":[["exhibit_brief","exhibit_inventory"],["exhibit_record","exhibit_review"]]
  }'::jsonb;
begin
  if p_uid is null or p_uid='' then raise exception using errcode='22023',message='missing Office player id'; end if;
  perform pg_advisory_xact_lock(hashtextextended('office.investigation:' || p_uid,0));
  select * into v_player from public.players where id=p_uid for update;
  select * into v_ledger from public.office_investigation_ledger where player_id=p_uid;
  v_revision := coalesce(v_ledger.revision,0);
  v_state := coalesce(v_ledger.state,'{"unlocked":false,"balance":0,"reputation":0,"completed":[],"active":null,"upgrades":[]}'::jsonb);
  v_requirements := public.office_investigation_requirements(v_player.layout,coalesce(v_player.balance,0));
  v_now := floor(extract(epoch from clock_timestamp())*1000)::bigint;

  if p_action='status' then
    null;
  elsif v_player.id is null then
    v_reason := 'unavailable';
  elsif p_revision is distinct from v_revision then
    v_reason := 'stale-revision';
  elsif p_action='unlock' then
    if v_revision>0 then
      v_reason := 'already-unlocked';
    elsif not ((v_requirements->>'penthouse')::boolean and (v_requirements->>'fullIT')::boolean and
      (v_requirements->>'qualifiedStaff')::integer>=2 and v_player.balance>=40000000 and
      v_player.balance<=9000000000000000) then
      v_reason := 'requirements';
    else
      update public.players set balance=balance-40000000,office_wallet_epoch=office_wallet_epoch+1,updated_at=clock_timestamp()
      where id=p_uid returning * into v_player;
      v_requirements := jsonb_set(v_requirements,'{mainBalance}',to_jsonb(v_player.balance));
      v_state := jsonb_set(v_state,'{unlocked}','true'::jsonb);
      v_revision := 1;
      insert into public.office_investigation_ledger(player_id,revision,state) values(p_uid,v_revision,v_state);
    end if;
  elsif v_revision=0 then
    v_reason := 'locked';
  else
    v_case := v_state#>>'{active,id}';
    v_steps := v_state#>'{active,steps}';
    v_stage := case when jsonb_typeof(v_steps)='array' then jsonb_array_length(v_steps) end;
    if v_stage>0 then v_finish := (v_steps->(v_stage-1)->>'readyAt')::bigint; end if;
    if p_action='start' then
      if v_case is not null then
        v_reason := 'busy';
      elsif p_id is null or p_id is distinct from (array['cargo','archive','exhibit'])[jsonb_array_length(v_state->'completed')+1] then
        v_reason := 'case-unavailable';
      else
        v_now := greatest(v_now,coalesce((v_state->'completed'->(-1)->>'finishedAt')::bigint,0));
        v_state := jsonb_set(v_state,'{active}',jsonb_build_object('id',p_id,'startedAt',v_now,'steps','[]'::jsonb));
      end if;
    elsif p_action='assign' then
      if v_case is null or v_stage>=2 or v_now<coalesce(v_finish,(v_state#>>'{active,startedAt}')::bigint) then
        v_reason := 'not-ready';
      elsif p_id is null or not (v_options->v_case->v_stage ? p_id) then
        v_reason := 'option-unavailable';
      else
        v_seconds := (v_catalog->p_id->>0)::integer;
        v_quality := (v_catalog->p_id->>1)::integer;
        v_finish := v_now + v_seconds*(case when v_state->'upgrades' ? 'terminal' then 850 else 1000 end);
        v_state := jsonb_set(v_state,'{active,steps}',v_steps || jsonb_build_array(
          jsonb_build_object('optionId',p_id,'assignedAt',v_now,'readyAt',v_finish,'quality',v_quality)
        ));
      end if;
    elsif p_action='collect' then
      if v_case is null or v_stage<>2 or v_now<v_finish then
        v_reason := 'not-ready';
      else
        v_base := case v_case when 'cargo' then 1200 when 'archive' then 2100 when 'exhibit' then 3400 end;
        v_quality := (v_steps->0->>'quality')::integer + (v_steps->1->>'quality')::integer;
        v_payout := v_base*(v_quality+2)/4;
        v_state := v_state || jsonb_build_object(
          'active',null,'balance',(v_state->>'balance')::integer+v_payout,
          'reputation',(v_state->>'reputation')::integer+v_quality,
          'completed',v_state->'completed'||jsonb_build_array(jsonb_build_object(
            'id',v_case,'finishedAt',v_now,'quality',v_quality,'reward',v_payout,'reputation',v_quality
          ))
        );
      end if;
    elsif p_action='upgrade' then
      if v_case is not null then
        v_reason := 'busy';
      elsif p_id is distinct from 'terminal' or v_state->'upgrades' ? 'terminal' then
        v_reason := 'upgrade-unavailable';
      elsif (v_state->>'balance')::integer<900 then
        v_reason := 'insufficient-funds';
      else
        v_state := v_state || jsonb_build_object('upgrades','["terminal"]'::jsonb,'balance',(v_state->>'balance')::integer-900);
      end if;
    else
      v_reason := 'unavailable';
    end if;
    if v_reason is null then
      v_revision := v_revision+1;
      update public.office_investigation_ledger set revision=v_revision,state=v_state where player_id=p_uid;
    end if;
  end if;

  return jsonb_build_object('ok',v_reason is null,'reason',v_reason,'state',v_state,
    'revision',v_revision,'mainBalance',v_player.balance,'saveEpoch',coalesce(v_player.office_wallet_epoch,0),
    'serverNow',v_now,'requirements',v_requirements,'player',case when p_action='status' and v_player.id is not null then jsonb_build_object('id',v_player.id,'username',v_player.username,'balance',v_player.balance,
      'income',v_player.income,'prestige',v_player.prestige,'mode',v_player.mode,
      'layout',v_player.layout,'updated_at',v_player.updated_at) end);
end;
$$;

create function public.office_dev_credit(p_uid text,p_amount bigint,p_wallet_epoch integer)
returns jsonb language plpgsql set search_path = '' as $$
declare
  v_balance numeric;
  v_epoch integer;
begin
  if p_uid is distinct from '9250724696' or p_amount is null or p_amount not in (1000000,10000000) then
    raise exception using errcode='42501',message='owner Dev grant not allowed';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('office.investigation:' || p_uid,0));
  update public.players set balance=balance+p_amount,office_wallet_epoch=office_wallet_epoch+1,updated_at=clock_timestamp()
  where id=p_uid and office_wallet_epoch=p_wallet_epoch and office_wallet_epoch<2147483647
    and balance between 0 and 9000000000000000-p_amount
  returning balance,office_wallet_epoch into v_balance,v_epoch;
  if not found then return jsonb_build_object('reason','stale-wallet'); end if;
  return jsonb_build_object('credited',p_amount,'balance',v_balance,'saveEpoch',v_epoch);
end;
$$;

-- Keep the epoch monotonic across an intentional full reset, and fence older sessions.
create function public.office_reset_investigation_safe(p_uid text,p_save_epoch integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_epoch integer;
begin
  if p_uid is null or p_uid='' then raise exception using errcode='22023',message='missing Office player id'; end if;
  perform pg_advisory_xact_lock(hashtextextended('office.investigation:' || p_uid,0));
  select office_wallet_epoch into v_epoch from public.players where id=p_uid for update;
  if not found then return jsonb_build_object('deleted',true,'saveEpoch',0); end if;
  if v_epoch is distinct from coalesce(p_save_epoch,0) or v_epoch>=2147483647 then
    return jsonb_build_object('deleted',false,'reason','stale-wallet');
  end if;
  if p_save_epoch is null and v_epoch=0 then
    delete from public.players where id=p_uid;
    return jsonb_build_object('deleted',true,'saveEpoch',0);
  end if;
  delete from public.office_investigation_ledger where player_id=p_uid;
  perform set_config('office.investigation_save_epoch',v_epoch::text,true);
  update public.players set balance=2500,income=0,prestige=0,mode='peace',layout='[]'::jsonb,
    office_wallet_epoch=v_epoch+1,updated_at=clock_timestamp() where id=p_uid;
  perform set_config('office.investigation_save_epoch','',true);
  return jsonb_build_object('deleted',true,'saveEpoch',v_epoch+1);
end;
$$;
revoke all on function public.office_reset_investigation_safe(text,integer) from public, anon, authenticated;
grant execute on function public.office_reset_investigation_safe(text,integer) to service_role;

revoke all on function public.office_investigation_requirements(jsonb,numeric) from public, anon, authenticated, service_role;
revoke all on function public.office_investigation_protect_snapshot() from public, anon, authenticated, service_role;
revoke all on function public.office_save_investigation_safe(text,jsonb,integer) from public, anon, authenticated;
revoke all on function public.office_investigation_action(text,text,text,integer) from public, anon, authenticated;
revoke all on function public.office_dev_credit(text,bigint,integer) from public, anon, authenticated;
grant execute on function public.office_save_investigation_safe(text,jsonb,integer) to service_role;
grant execute on function public.office_investigation_action(text,text,text,integer) to service_role;
grant execute on function public.office_dev_credit(text,bigint,integer) to service_role;
commit;
