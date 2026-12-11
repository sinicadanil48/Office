create extension if not exists pgcrypto;

create table if not exists public.tower_battle_live_profiles (
  player_id text primary key,
  username text not null default 'Директор',
  rating integer not null default 1000 check (rating between 100 and 5000),
  battles integer not null default 0,
  wins integer not null default 0,
  losses integer not null default 0,
  streak integer not null default 0,
  best_streak integer not null default 0,
  season_points integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.tower_battle_live_queue (
  player_id text primary key references public.tower_battle_live_profiles(player_id) on delete cascade,
  username text not null,
  rating integer not null,
  power jsonb not null,
  loadout jsonb not null,
  queued_at timestamptz not null default now()
);

create table if not exists public.tower_battle_live_matches (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'active' check (status in ('active','completed','cancelled')),
  player_one_id text not null references public.tower_battle_live_profiles(player_id),
  player_two_id text not null references public.tower_battle_live_profiles(player_id),
  player_one_name text not null,
  player_two_name text not null,
  player_one_power jsonb not null,
  player_two_power jsonb not null,
  player_one_rating integer not null,
  player_two_rating integer not null,
  player_one_loadout jsonb not null,
  player_two_loadout jsonb not null,
  current_round integer not null default 1 check (current_round between 1 and 3),
  round_deadline_at timestamptz not null default (now() + interval '45 seconds'),
  round_actions jsonb not null default '{}'::jsonb,
  round_results jsonb not null default '[]'::jsonb,
  player_one_score integer not null default 0,
  player_two_score integer not null default 0,
  player_one_landed integer not null default 0,
  player_two_landed integer not null default 0,
  winner_id text,
  player_one_rating_delta integer not null default 0,
  player_two_rating_delta integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz,
  check (player_one_id <> player_two_id)
);

create index if not exists tower_battle_live_queue_time_idx
  on public.tower_battle_live_queue (queued_at);
create index if not exists tower_battle_live_matches_one_idx
  on public.tower_battle_live_matches (player_one_id, created_at desc);
create index if not exists tower_battle_live_matches_two_idx
  on public.tower_battle_live_matches (player_two_id, created_at desc);

alter table public.tower_battle_live_profiles enable row level security;
alter table public.tower_battle_live_queue enable row level security;
alter table public.tower_battle_live_matches enable row level security;

revoke all on public.tower_battle_live_profiles from anon, authenticated;
revoke all on public.tower_battle_live_queue from anon, authenticated;
revoke all on public.tower_battle_live_matches from anon, authenticated;

create or replace function public.tower_battle_get_profile(
  p_player_id text,
  p_username text,
  p_initial_rating integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.tower_battle_live_profiles%rowtype;
begin
  insert into public.tower_battle_live_profiles (player_id, username, rating)
  values (
    p_player_id,
    left(coalesce(nullif(p_username, ''), 'Директор'), 48),
    greatest(100, least(5000, coalesce(p_initial_rating, 1000)))
  )
  on conflict (player_id) do update
    set username = excluded.username, updated_at = now();

  select * into v_profile
  from public.tower_battle_live_profiles
  where player_id = p_player_id;

  return to_jsonb(v_profile);
end;
$$;

create or replace function public.tower_battle_join_queue(
  p_player_id text,
  p_username text,
  p_initial_rating integer,
  p_power jsonb,
  p_loadout jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.tower_battle_live_profiles%rowtype;
  v_candidate public.tower_battle_live_queue%rowtype;
  v_match public.tower_battle_live_matches%rowtype;
  v_match_id uuid;
  v_own_power numeric;
begin
  if p_player_id is null or p_player_id = '' then
    raise exception 'Missing player identity';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_player_id));

  insert into public.tower_battle_live_profiles (player_id, username, rating)
  values (
    p_player_id,
    left(coalesce(nullif(p_username, ''), 'Директор'), 48),
    greatest(100, least(5000, coalesce(p_initial_rating, 1000)))
  )
  on conflict (player_id) do update
    set username = excluded.username, updated_at = now();

  select * into v_profile
  from public.tower_battle_live_profiles
  where player_id = p_player_id;

  select * into v_match
  from public.tower_battle_live_matches
  where status = 'active'
    and (player_one_id = p_player_id or player_two_id = p_player_id)
  order by created_at desc
  limit 1;

  if found then
    delete from public.tower_battle_live_queue where player_id = p_player_id;
    return jsonb_build_object('status', 'matched', 'match_id', v_match.id);
  end if;

  delete from public.tower_battle_live_queue
  where queued_at < now() - interval '90 seconds';

  delete from public.tower_battle_live_queue where player_id = p_player_id;
  v_own_power := greatest(1, coalesce((p_power->>'overall')::numeric, 1));

  select q.* into v_candidate
  from public.tower_battle_live_queue q
  where q.player_id <> p_player_id
    and q.queued_at >= now() - interval '90 seconds'
    and abs(q.rating - v_profile.rating) <= 650
    and abs(coalesce((q.power->>'overall')::numeric, 1) - v_own_power)
        <= greatest(140, v_own_power * 0.60)
    and not exists (
      select 1 from public.tower_battle_live_matches m
      where m.status = 'active'
        and (m.player_one_id = q.player_id or m.player_two_id = q.player_id)
    )
  order by
    abs(q.rating - v_profile.rating)::numeric / 350
    + abs(coalesce((q.power->>'overall')::numeric, 1) - v_own_power)
      / greatest(140, v_own_power * 0.60),
    q.queued_at
  limit 1
  for update skip locked;

  if found then
    insert into public.tower_battle_live_matches (
      player_one_id, player_two_id,
      player_one_name, player_two_name,
      player_one_power, player_two_power,
      player_one_rating, player_two_rating,
      player_one_loadout, player_two_loadout
    ) values (
      p_player_id, v_candidate.player_id,
      left(coalesce(nullif(p_username, ''), 'Директор'), 48), v_candidate.username,
      p_power, v_candidate.power,
      v_profile.rating, v_candidate.rating,
      p_loadout, v_candidate.loadout
    )
    returning id into v_match_id;

    delete from public.tower_battle_live_queue
    where player_id in (p_player_id, v_candidate.player_id);

    return jsonb_build_object('status', 'matched', 'match_id', v_match_id);
  end if;

  insert into public.tower_battle_live_queue (player_id, username, rating, power, loadout, queued_at)
  values (
    p_player_id,
    left(coalesce(nullif(p_username, ''), 'Директор'), 48),
    v_profile.rating,
    p_power,
    p_loadout,
    now()
  )
  on conflict (player_id) do update
    set username = excluded.username,
        rating = excluded.rating,
        power = excluded.power,
        loadout = excluded.loadout,
        queued_at = now();

  return jsonb_build_object('status', 'waiting', 'rating', v_profile.rating);
end;
$$;

create or replace function public.tower_battle_queue_status(p_player_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.tower_battle_live_matches%rowtype;
  v_queue public.tower_battle_live_queue%rowtype;
  v_profile public.tower_battle_live_profiles%rowtype;
  v_candidate public.tower_battle_live_queue%rowtype;
  v_match_id uuid;
  v_own_power numeric;
begin
  perform pg_advisory_xact_lock(hashtext(p_player_id));

  select * into v_match
  from public.tower_battle_live_matches
  where status = 'active'
    and (player_one_id = p_player_id or player_two_id = p_player_id)
  order by created_at desc
  limit 1;

  if found then
    delete from public.tower_battle_live_queue where player_id = p_player_id;
    return jsonb_build_object('status', 'matched', 'match_id', v_match.id);
  end if;

  select * into v_queue
  from public.tower_battle_live_queue
  where player_id = p_player_id
  for update;

  if not found then
    return jsonb_build_object('status', 'idle');
  end if;

  update public.tower_battle_live_queue
  set queued_at = now()
  where player_id = p_player_id;

  select * into v_profile
  from public.tower_battle_live_profiles
  where player_id = p_player_id;

  v_own_power := greatest(1, coalesce((v_queue.power->>'overall')::numeric, 1));

  select q.* into v_candidate
  from public.tower_battle_live_queue q
  where q.player_id <> p_player_id
    and q.queued_at >= now() - interval '90 seconds'
    and abs(q.rating - v_profile.rating) <= 650
    and abs(coalesce((q.power->>'overall')::numeric, 1) - v_own_power)
        <= greatest(140, v_own_power * 0.60)
    and not exists (
      select 1 from public.tower_battle_live_matches m
      where m.status = 'active'
        and (m.player_one_id = q.player_id or m.player_two_id = q.player_id)
    )
  order by
    abs(q.rating - v_profile.rating)::numeric / 350
    + abs(coalesce((q.power->>'overall')::numeric, 1) - v_own_power)
      / greatest(140, v_own_power * 0.60),
    q.queued_at
  limit 1
  for update skip locked;

  if found then
    insert into public.tower_battle_live_matches (
      player_one_id, player_two_id,
      player_one_name, player_two_name,
      player_one_power, player_two_power,
      player_one_rating, player_two_rating,
      player_one_loadout, player_two_loadout
    ) values (
      p_player_id, v_candidate.player_id,
      v_queue.username, v_candidate.username,
      v_queue.power, v_candidate.power,
      v_profile.rating, v_candidate.rating,
      v_queue.loadout, v_candidate.loadout
    )
    returning id into v_match_id;

    delete from public.tower_battle_live_queue
    where player_id in (p_player_id, v_candidate.player_id);

    return jsonb_build_object('status', 'matched', 'match_id', v_match_id);
  end if;

  return jsonb_build_object('status', 'waiting', 'queued_at', now());
end;
$$;

create or replace function public.tower_battle_cancel_queue(p_player_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.tower_battle_live_matches%rowtype;
begin
  perform pg_advisory_xact_lock(hashtext(p_player_id));

  select * into v_match
  from public.tower_battle_live_matches
  where status = 'active'
    and (player_one_id = p_player_id or player_two_id = p_player_id)
  order by created_at desc
  limit 1;

  if found then
    return jsonb_build_object('status', 'matched', 'match_id', v_match.id);
  end if;

  delete from public.tower_battle_live_queue where player_id = p_player_id;
  return jsonb_build_object('status', 'cancelled');
end;
$$;

create or replace function public.tower_battle_resolve_round(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m public.tower_battle_live_matches%rowtype;
  v_actions jsonb;
  v_one_action jsonb;
  v_two_action jsonb;
  v_one_attack numeric;
  v_one_defense numeric;
  v_two_attack numeric;
  v_two_defense numeric;
  v_one_landed boolean;
  v_two_landed boolean;
  v_one_margin numeric;
  v_two_margin numeric;
  v_round_winner text;
  v_one_score integer;
  v_two_score integer;
  v_results jsonb;
  v_one_rating_delta integer := 0;
  v_two_rating_delta integer := 0;
  v_expected numeric;
begin
  select * into v_m
  from public.tower_battle_live_matches
  where id = p_match_id
  for update;

  if not found or v_m.status <> 'active' then
    return coalesce(to_jsonb(v_m), '{}'::jsonb);
  end if;

  v_actions := coalesce(v_m.round_actions->(v_m.current_round::text), '{}'::jsonb);
  if not (v_actions ? v_m.player_one_id) or not (v_actions ? v_m.player_two_id) then
    return to_jsonb(v_m);
  end if;

  v_one_action := v_actions->v_m.player_one_id;
  v_two_action := v_actions->v_m.player_two_id;

  v_one_attack := coalesce((v_m.player_one_power->>'attack')::numeric, 1)
    * case v_one_action->>'attack'
      when 'assault' then 1.13
      when 'breach' then 1.055
      when 'precision' then 1.025
      when 'disruption' then 1.0 else 1.0 end
    * (0.92 + random() * 0.16);

  v_one_defense := coalesce((v_m.player_one_power->>'defense')::numeric, 1)
    * case v_one_action->>'defense'
      when 'balanced' then 1.025
      when 'adaptive' then 1.09
      when 'bastion' then 1.17
      when 'counter' then 1.035 else 1.0 end
    * (0.92 + random() * 0.16);

  v_two_attack := coalesce((v_m.player_two_power->>'attack')::numeric, 1)
    * case v_two_action->>'attack'
      when 'assault' then 1.13
      when 'breach' then 1.055
      when 'precision' then 1.025
      when 'disruption' then 1.0 else 1.0 end
    * (0.92 + random() * 0.16);

  v_two_defense := coalesce((v_m.player_two_power->>'defense')::numeric, 1)
    * case v_two_action->>'defense'
      when 'balanced' then 1.025
      when 'adaptive' then 1.09
      when 'bastion' then 1.17
      when 'counter' then 1.035 else 1.0 end
    * (0.92 + random() * 0.16);

  v_one_landed := v_one_attack > v_two_defense;
  v_two_landed := v_two_attack > v_one_defense;
  v_one_margin := v_one_attack - v_two_defense;
  v_two_margin := v_two_attack - v_one_defense;

  if v_one_landed and not v_two_landed then
    v_round_winner := v_m.player_one_id;
  elsif v_two_landed and not v_one_landed then
    v_round_winner := v_m.player_two_id;
  elsif v_one_margin = v_two_margin then
    v_round_winner := case when random() < 0.5 then v_m.player_one_id else v_m.player_two_id end;
  else
    v_round_winner := case when v_one_margin > v_two_margin then v_m.player_one_id else v_m.player_two_id end;
  end if;

  v_one_score := v_m.player_one_score + case when v_round_winner = v_m.player_one_id then 1 else 0 end;
  v_two_score := v_m.player_two_score + case when v_round_winner = v_m.player_two_id then 1 else 0 end;
  v_results := coalesce(v_m.round_results, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
    'round', v_m.current_round,
    'winner_id', v_round_winner,
    'player_one_attack', round(v_one_attack)::integer,
    'player_one_defense', round(v_one_defense)::integer,
    'player_two_attack', round(v_two_attack)::integer,
    'player_two_defense', round(v_two_defense)::integer,
    'player_one_landed', v_one_landed,
    'player_two_landed', v_two_landed,
    'player_one_attack_tactic', v_one_action->>'attack',
    'player_one_defense_tactic', v_one_action->>'defense',
    'player_two_attack_tactic', v_two_action->>'attack',
    'player_two_defense_tactic', v_two_action->>'defense'
  ));

  update public.tower_battle_live_matches
  set round_results = v_results,
      player_one_score = v_one_score,
      player_two_score = v_two_score,
      player_one_landed = player_one_landed + case when v_one_landed then 1 else 0 end,
      player_two_landed = player_two_landed + case when v_two_landed then 1 else 0 end,
      current_round = case when v_m.current_round < 3 then v_m.current_round + 1 else v_m.current_round end,
      round_deadline_at = now() + interval '45 seconds',
      round_actions = round_actions,
      status = case when v_m.current_round = 3 then 'completed' else 'active' end,
      updated_at = now(),
      finished_at = case when v_m.current_round = 3 then now() else null end
  where id = p_match_id;

  if v_m.current_round = 3 then
    select * into v_m from public.tower_battle_live_matches where id = p_match_id for update;

    if v_one_score > v_two_score then
      v_m.winner_id := v_m.player_one_id;
    elsif v_two_score > v_one_score then
      v_m.winner_id := v_m.player_two_id;
    elsif v_m.player_one_landed > v_m.player_two_landed then
      v_m.winner_id := v_m.player_one_id;
    elsif v_m.player_two_landed > v_m.player_one_landed then
      v_m.winner_id := v_m.player_two_id;
    else
      v_m.winner_id := case when random() < 0.5 then v_m.player_one_id else v_m.player_two_id end;
    end if;

    v_expected := 1.0 / (1.0 + power(10.0, (v_m.player_two_rating - v_m.player_one_rating)::numeric / 400.0));
    v_one_rating_delta := round(32.0 * ((case when v_m.winner_id = v_m.player_one_id then 1.0 else 0.0 end) - v_expected))::integer;
    v_two_rating_delta := -v_one_rating_delta;

    update public.tower_battle_live_profiles
    set battles = battles + 1,
        wins = wins + case when player_id = v_m.winner_id then 1 else 0 end,
        losses = losses + case when player_id <> v_m.winner_id then 1 else 0 end,
        streak = case when player_id = v_m.winner_id then streak + 1 else 0 end,
        best_streak = greatest(best_streak, case when player_id = v_m.winner_id then streak + 1 else 0 end),
        season_points = season_points + case when player_id = v_m.winner_id then 25 else 5 end,
        rating = greatest(100, least(5000, rating + case when player_id = v_m.player_one_id then v_one_rating_delta else v_two_rating_delta end)),
        updated_at = now()
    where player_id in (v_m.player_one_id, v_m.player_two_id);

    update public.tower_battle_live_matches
    set winner_id = v_m.winner_id,
        player_one_rating_delta = v_one_rating_delta,
        player_two_rating_delta = v_two_rating_delta,
        updated_at = now(),
        finished_at = now()
    where id = p_match_id;
  end if;

  select * into v_m from public.tower_battle_live_matches where id = p_match_id;
  return to_jsonb(v_m);
end;
$$;

create or replace function public.tower_battle_submit_action(
  p_match_id uuid,
  p_player_id text,
  p_round integer,
  p_attack text,
  p_defense text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m public.tower_battle_live_matches%rowtype;
  v_actions jsonb;
  v_round_key text;
begin
  if p_attack not in ('assault','breach','precision','disruption')
     or p_defense not in ('balanced','adaptive','bastion','counter') then
    raise exception 'Invalid battle doctrine';
  end if;

  select * into v_m
  from public.tower_battle_live_matches
  where id = p_match_id
  for update;

  if not found or v_m.status <> 'active' then
    raise exception 'Match is not active';
  end if;
  if p_player_id not in (v_m.player_one_id, v_m.player_two_id) then
    raise exception 'Player is not part of this match';
  end if;
  if p_round is null or p_round <> v_m.current_round then
    raise exception 'Round has advanced. Refresh the live match.';
  end if;
  if v_m.round_deadline_at < now() then
    raise exception 'Round deadline expired. Refresh the live match.';
  end if;

  v_round_key := v_m.current_round::text;
  v_actions := coalesce(v_m.round_actions->v_round_key, '{}'::jsonb);
  if v_actions ? p_player_id then
    raise exception 'Action already submitted for this round';
  end if;

  v_actions := v_actions || jsonb_build_object(p_player_id, jsonb_build_object(
    'attack', p_attack,
    'defense', p_defense
  ));

  update public.tower_battle_live_matches
  set round_actions = jsonb_set(
        coalesce(round_actions, '{}'::jsonb),
        array[v_round_key],
        v_actions,
        true
      ),
      updated_at = now()
  where id = p_match_id;

  return public.tower_battle_resolve_round(p_match_id);
end;
$$;

create or replace function public.tower_battle_get_match_state(
  p_match_id uuid,
  p_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m public.tower_battle_live_matches%rowtype;
  v_actions jsonb;
begin
  select * into v_m
  from public.tower_battle_live_matches
  where id = p_match_id
    and (player_one_id = p_player_id or player_two_id = p_player_id)
  for update;

  if not found then
    raise exception 'Match not found';
  end if;

  if v_m.status = 'active' and v_m.round_deadline_at < now() then
    v_actions := coalesce(v_m.round_actions->(v_m.current_round::text), '{}'::jsonb);
    if not (v_actions ? v_m.player_one_id) then
      v_actions := v_actions || jsonb_build_object(v_m.player_one_id, v_m.player_one_loadout);
    end if;
    if not (v_actions ? v_m.player_two_id) then
      v_actions := v_actions || jsonb_build_object(v_m.player_two_id, v_m.player_two_loadout);
    end if;
    update public.tower_battle_live_matches
    set round_actions = jsonb_set(
          coalesce(round_actions, '{}'::jsonb),
          array[v_m.current_round::text],
          v_actions,
          true
        )
    where id = p_match_id;
    perform public.tower_battle_resolve_round(p_match_id);
  end if;

  select * into v_m
  from public.tower_battle_live_matches
  where id = p_match_id;

  return to_jsonb(v_m);
end;
$$;

revoke all on function public.tower_battle_get_profile(text, text, integer) from public, anon, authenticated;
revoke all on function public.tower_battle_join_queue(text, text, integer, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.tower_battle_queue_status(text) from public, anon, authenticated;
revoke all on function public.tower_battle_cancel_queue(text) from public, anon, authenticated;
revoke all on function public.tower_battle_resolve_round(uuid) from public, anon, authenticated;
revoke all on function public.tower_battle_submit_action(uuid, text, integer, text, text) from public, anon, authenticated;
revoke all on function public.tower_battle_get_match_state(uuid, text) from public, anon, authenticated;

grant execute on function public.tower_battle_get_profile(text, text, integer) to service_role;
grant execute on function public.tower_battle_join_queue(text, text, integer, jsonb, jsonb) to service_role;
grant execute on function public.tower_battle_queue_status(text) to service_role;
grant execute on function public.tower_battle_cancel_queue(text) to service_role;
grant execute on function public.tower_battle_resolve_round(uuid) to service_role;
grant execute on function public.tower_battle_submit_action(uuid, text, integer, text, text) to service_role;
grant execute on function public.tower_battle_get_match_state(uuid, text) to service_role;
