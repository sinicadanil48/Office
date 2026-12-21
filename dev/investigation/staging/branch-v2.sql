-- Release candidate; apply ONLY to an isolated staging database.
-- Keep outside supabase/migrations until the Telegram pilot release is approved.
begin;

create schema office_branch_v2;
revoke all on schema office_branch_v2 from public, anon, authenticated, service_role;
create table office_branch_v2.config (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false
);
insert into office_branch_v2.config (enabled) values (false);

create table office_branch_v2.testers (
  player_id text primary key references public.players(id) on delete cascade,
  active boolean not null default true
);
-- Durable identity of one admission, independent of wallet epoch changes.
create table office_branch_v2.admissions (
  player_id text primary key references public.office_investigation_ledger(player_id) on delete cascade,
  generation uuid not null default gen_random_uuid()
);
create table office_branch_v2.player_state (
  -- A full host reset deletes its legacy admission. Pause/allowlist changes do not.
  player_id text primary key references office_branch_v2.admissions(player_id) on delete cascade,
  revision bigint not null check (revision between 1 and 9007199254740991),
  settled_at_ms bigint not null check (settled_at_ms >= 0),
  record jsonb not null
);
create table office_branch_v2.receipts (
  player_id text not null references office_branch_v2.player_state(player_id) on delete cascade,
  request_id text not null check (request_id ~ '^[A-Za-z0-9_-]{1,88}$'),
  request jsonb not null,
  applied_revision bigint not null,
  committed_at timestamptz not null default clock_timestamp(),
  primary key (player_id, request_id)
);
alter table office_branch_v2.config enable row level security;
alter table office_branch_v2.testers enable row level security;
alter table office_branch_v2.admissions enable row level security;
alter table office_branch_v2.player_state enable row level security;
alter table office_branch_v2.receipts enable row level security;
revoke all on all tables in schema office_branch_v2 from public, anon, authenticated, service_role;

-- Lock gates until the transaction ends, so pausing or removing a tester is
-- ordered against an in-flight commit. Read legacy admission; never charge here.
create function office_branch_v2.admitted(p_owner text)
returns boolean language plpgsql set search_path = '' as $$
begin
  if p_owner is null or p_owner !~ '^[A-Za-z0-9_-]{1,88}$' then return false; end if;
  perform 1 from office_branch_v2.config where singleton and enabled for share;
  if not found then return false; end if;
  -- Acquire the parent first, in the same order as the legacy reset/admission
  -- transaction. A later foreign-key check on the first insert must not invert the order.
  perform 1 from public.players where id=p_owner for key share;
  if not found then return false; end if;
  perform 1 from office_branch_v2.testers where player_id=p_owner and active for share;
  if not found then return false; end if;
  perform 1 from public.office_investigation_ledger
   where player_id=p_owner and revision>0 and state->>'unlocked'='true' for share;
  return found;
end;
$$;
revoke all on function office_branch_v2.admitted(text) from public, anon, authenticated, service_role;

-- Service-role RPCs have explicit grants, a fixed search path and no dynamic SQL.
-- They bridge to tables intentionally unavailable via the Data API.
create function public.office_branch_v2_load(p_owner text, p_request_id text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_record jsonb;
  v_request jsonb;
  v_generation uuid;
begin
  if not office_branch_v2.admitted(p_owner) then
    return jsonb_build_object('status','not-enabled');
  end if;
  insert into office_branch_v2.admissions(player_id) values(p_owner)
    on conflict(player_id) do nothing;
  -- Single statement: generation, record and receipt come from the same snapshot.
  select a.generation,s.record,r.request into v_generation,v_record,v_request
  from office_branch_v2.admissions a
  left join office_branch_v2.player_state s on s.player_id=a.player_id
  left join office_branch_v2.receipts r on r.player_id=s.player_id and r.request_id=p_request_id
  where a.player_id=p_owner;
  return jsonb_build_object('status','ready','admission',v_generation,'record',v_record,'request',v_request,
    'serverNow',floor(extract(epoch from clock_timestamp())*1000)::bigint);
end;
$$;
revoke all on function public.office_branch_v2_load(text,text) from public, anon, authenticated, service_role;
grant execute on function public.office_branch_v2_load(text,text) to service_role;

create function public.office_branch_v2_commit(
  p_owner text,p_admission uuid,p_expected bigint,p_request_id text,p_request jsonb,p_record jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_previous_request jsonb;
  v_current_revision bigint;
  v_current_settled bigint;
  v_now bigint;
  v_settled bigint;
begin
  if not office_branch_v2.admitted(p_owner) then
    return jsonb_build_object('status','not-enabled');
  end if;
  if p_expected is null or p_expected<0 or p_expected>=9007199254740991 or
     p_request_id is null or p_request_id !~ '^[A-Za-z0-9_-]{1,88}$' or
     jsonb_typeof(p_request) is distinct from 'object' or pg_column_size(p_request)>2048 or
     p_request->>'requestId' is distinct from p_request_id or
     p_request->'revision' is distinct from to_jsonb(p_expected) or
     jsonb_typeof(p_record) is distinct from 'object' or pg_column_size(p_record)>1048576 or
     p_record->>'owner' is distinct from p_owner or p_record->'schema' is distinct from '1'::jsonb or
     p_record->'revision' is distinct from to_jsonb(p_expected+1) or
     jsonb_typeof(p_record->'game') is distinct from 'object' or
     p_record#>'{game,version}' is distinct from '2'::jsonb or
     jsonb_typeof(p_record->'settledAt') is distinct from 'number' or
     (p_record->>'settledAt') !~ '^[0-9]{1,16}$' then
    return jsonb_build_object('status','invalid-commit');
  end if;

  perform 1 from office_branch_v2.admissions where player_id=p_owner and generation=p_admission for share;
  if not found then return jsonb_build_object('status','stale-admission'); end if;

  -- This also serializes the first write, when no v2 row exists to lock.
  perform pg_advisory_xact_lock(hashtextextended('office.branch.v2:' || p_owner,0));
  select revision,settled_at_ms into v_current_revision,v_current_settled
    from office_branch_v2.player_state where player_id=p_owner for update;
  select request into v_previous_request from office_branch_v2.receipts
    where player_id=p_owner and request_id=p_request_id;
  if found then
    return jsonb_build_object('status',case when v_previous_request=p_request then 'replayed' else 'request-conflict' end);
  end if;
  if coalesce(v_current_revision,0)<>p_expected then
    return jsonb_build_object('status','stale-revision');
  end if;

  v_now := floor(extract(epoch from clock_timestamp())*1000)::bigint;
  v_settled := (p_record->>'settledAt')::bigint;
  if v_settled>v_now or v_settled<coalesce(v_current_settled,0) then
    return jsonb_build_object('status','invalid-clock');
  end if;

  if v_current_revision is null then
    insert into office_branch_v2.player_state(player_id,revision,settled_at_ms,record)
    values(p_owner,p_expected+1,v_settled,p_record);
  else
    update office_branch_v2.player_state set revision=p_expected+1,settled_at_ms=v_settled,record=p_record
      where player_id=p_owner and revision=p_expected;
    if not found then return jsonb_build_object('status','stale-revision'); end if;
  end if;
  -- A failed receipt insert rolls back the state change in the same transaction.
  insert into office_branch_v2.receipts(player_id,request_id,request,applied_revision)
  values(p_owner,p_request_id,p_request,p_expected+1);
  return jsonb_build_object('status','committed');
end;
$$;
revoke all on function public.office_branch_v2_commit(text,uuid,bigint,text,jsonb,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.office_branch_v2_commit(text,uuid,bigint,text,jsonb,jsonb) to service_role;

commit;
