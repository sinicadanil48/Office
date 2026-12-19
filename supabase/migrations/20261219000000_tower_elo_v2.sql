-- Apply before deploying tower-battle v2. Supabase records this migration once.
-- Profile, queue and match snapshots move together. Historical deltas stay archived.
alter table public.tower_battle_live_profiles
 drop constraint tower_battle_live_profiles_rating_check,
 alter column rating set default 0,
 add constraint tower_battle_rating_v2 check (rating between 0 and 5000);
update public.tower_battle_live_profiles set rating=greatest(0,rating-1000);
update public.tower_battle_live_queue set rating=greatest(0,rating-1000);
update public.tower_battle_live_matches set
 player_one_rating=greatest(0,player_one_rating-1000),
 player_two_rating=greatest(0,player_two_rating-1000);

-- A first defeat after a win stops at the current league boundary.
create or replace function public.tower_elo_delta(points int, change_points int, win_streak int)
returns int language sql immutable strict as $$
 select greatest(case when win_streak > 0 then
    case when points>=1350 then 1350 when points>=1000 then 1000
         when points>=700 then 700 when points>=450 then 450
         when points>=200 then 200 else 0 end
    else 0 end,least(5000,points+change_points))-points
$$;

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
    0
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
    0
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

CREATE OR REPLACE FUNCTION public.tower_battle_resolve_round(p_match_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_m public.tower_battle_live_matches%rowtype;
  v_actions jsonb;
  v_one_action jsonb;
  v_two_action jsonb;
  v_one_specialization text;
  v_two_specialization text;
  v_one_ability text := 'none';
  v_two_ability text := 'none';
  v_one_ability_used boolean := false;
  v_two_ability_used boolean := false;
  v_one_attack_tactic text;
  v_two_attack_tactic text;
  v_one_defense_tactic text;
  v_two_defense_tactic text;
  v_one_attack_factor numeric;
  v_two_attack_factor numeric;
  v_one_attack_variance numeric;
  v_two_attack_variance numeric;
  v_one_penetration numeric;
  v_two_penetration numeric;
  v_one_defense_factor numeric;
  v_two_defense_factor numeric;
  v_one_defense_variance numeric;
  v_two_defense_variance numeric;
  v_one_counter_chance numeric;
  v_two_counter_chance numeric;
  v_one_attack numeric;
  v_one_defense numeric;
  v_two_attack numeric;
  v_two_defense numeric;
  v_one_landed boolean;
  v_two_landed boolean;
  v_one_critical boolean := false;
  v_two_critical boolean := false;
  v_one_sabotage boolean := false;
  v_two_sabotage boolean := false;
  v_one_counter boolean := false;
  v_two_counter boolean := false;
  v_one_counter_damage numeric := 0;
  v_two_counter_damage numeric := 0;
  v_one_damage numeric := 0;
  v_two_damage numeric := 0;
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
  v_one_attack_tactic := coalesce(v_one_action->>'attack', 'assault');
  v_two_attack_tactic := coalesce(v_two_action->>'attack', 'assault');
  v_one_defense_tactic := coalesce(v_one_action->>'defense', 'bastion');
  v_two_defense_tactic := coalesce(v_two_action->>'defense', 'bastion');
  v_one_specialization := coalesce(nullif(v_m.player_one_loadout->>'specialization', ''), 'vanguard');
  v_two_specialization := coalesce(nullif(v_m.player_two_loadout->>'specialization', ''), 'vanguard');
  v_one_ability := coalesce(v_one_action->>'ability', 'none');
  v_two_ability := coalesce(v_two_action->>'ability', 'none');
  if v_one_ability not in ('none','overdrive','fortify','emp')
     or (v_one_ability <> 'none' and v_one_ability <> case v_one_specialization when 'vanguard' then 'overdrive' when 'bastion' then 'fortify' when 'engineer' then 'emp' else '' end) then
    v_one_ability := 'none';
  end if;
  if v_two_ability not in ('none','overdrive','fortify','emp')
     or (v_two_ability <> 'none' and v_two_ability <> case v_two_specialization when 'vanguard' then 'overdrive' when 'bastion' then 'fortify' when 'engineer' then 'emp' else '' end) then
    v_two_ability := 'none';
  end if;
  v_one_ability_used := v_one_ability <> 'none';
  v_two_ability_used := v_two_ability <> 'none';

  -- Attack doctrines: Assault is stable pressure, Breach penetrates armour,
  -- Precision can crit, and Disruption may sabotage the opposing shield.
  v_one_attack_factor := case v_one_attack_tactic
    when 'assault' then 1.13 when 'breach' then 1.055
    when 'precision' then 1.025 when 'disruption' then 1.00 else 1.00 end;
  v_two_attack_factor := case v_two_attack_tactic
    when 'assault' then 1.13 when 'breach' then 1.055
    when 'precision' then 1.025 when 'disruption' then 1.00 else 1.00 end;
  v_one_attack_variance := case v_one_attack_tactic
    when 'assault' then 0.10 when 'breach' then 0.09
    when 'precision' then 0.045 when 'disruption' then 0.16 else 0.12 end;
  v_two_attack_variance := case v_two_attack_tactic
    when 'assault' then 0.10 when 'breach' then 0.09
    when 'precision' then 0.045 when 'disruption' then 0.16 else 0.12 end;
  v_one_penetration := case v_one_attack_tactic
    when 'breach' then 0.16 when 'disruption' then 0.075
    when 'assault' then 0.035 when 'precision' then 0.02 else 0.02 end;
  v_two_penetration := case v_two_attack_tactic
    when 'breach' then 0.16 when 'disruption' then 0.075
    when 'assault' then 0.035 when 'precision' then 0.02 else 0.02 end;

  -- Defence doctrines trade raw armour, stability and counterattack chance.
  v_one_defense_factor := case v_one_defense_tactic
    when 'balanced' then 1.025 when 'adaptive' then 1.09
    when 'bastion' then 1.17 when 'counter' then 1.035 else 1.0 end;
  v_two_defense_factor := case v_two_defense_tactic
    when 'balanced' then 1.025 when 'adaptive' then 1.09
    when 'bastion' then 1.17 when 'counter' then 1.035 else 1.0 end;
  v_one_defense_variance := case v_one_defense_tactic
    when 'balanced' then 0.10 when 'adaptive' then 0.075
    when 'bastion' then 0.045 when 'counter' then 0.12 else 0.12 end;
  v_two_defense_variance := case v_two_defense_tactic
    when 'balanced' then 0.10 when 'adaptive' then 0.075
    when 'bastion' then 0.045 when 'counter' then 0.12 else 0.12 end;
  v_one_counter_chance := case v_one_defense_tactic
    when 'adaptive' then 0.06 when 'counter' then 0.18 else 0.0 end;
  v_two_counter_chance := case v_two_defense_tactic
    when 'adaptive' then 0.06 when 'counter' then 0.18 else 0.0 end;

  v_one_attack_factor := v_one_attack_factor * case v_one_specialization
    when 'vanguard' then 1.06 when 'bastion' then 0.985 else 1.025 end;
  v_two_attack_factor := v_two_attack_factor * case v_two_specialization
    when 'vanguard' then 1.06 when 'bastion' then 0.985 else 1.025 end;
  v_one_defense_factor := v_one_defense_factor * case v_one_specialization
    when 'vanguard' then 0.985 when 'bastion' then 1.07 else 1.025 end;
  v_two_defense_factor := v_two_defense_factor * case v_two_specialization
    when 'vanguard' then 0.985 when 'bastion' then 1.07 else 1.025 end;

  if v_one_ability = 'overdrive' then v_one_attack_factor := v_one_attack_factor * 1.22; end if;
  if v_two_ability = 'overdrive' then v_two_attack_factor := v_two_attack_factor * 1.22; end if;
  if v_one_ability = 'fortify' then v_one_defense_factor := v_one_defense_factor * 1.24; end if;
  if v_two_ability = 'fortify' then v_two_defense_factor := v_two_defense_factor * 1.24; end if;

  v_one_critical := v_one_attack_tactic = 'precision' and random() < 0.18;
  v_two_critical := v_two_attack_tactic = 'precision' and random() < 0.18;
  v_one_sabotage := v_one_attack_tactic = 'disruption' and random() < 0.14;
  v_two_sabotage := v_two_attack_tactic = 'disruption' and random() < 0.14;
  v_one_counter := random() < v_one_counter_chance;
  v_two_counter := random() < v_two_counter_chance;

  v_one_attack := greatest(1, coalesce((v_m.player_one_power->>'attack')::numeric, 1)
    * v_one_attack_factor * (0.92 + random() * 0.16)
    * case when v_one_critical then 1.18 else 1.0 end);
  v_two_attack := greatest(1, coalesce((v_m.player_two_power->>'attack')::numeric, 1)
    * v_two_attack_factor * (0.92 + random() * 0.16)
    * case when v_two_critical then 1.18 else 1.0 end);
  if v_one_ability = 'emp' then v_two_attack := v_two_attack * 0.82; end if;
  if v_two_ability = 'emp' then v_one_attack := v_one_attack * 0.82; end if;

  v_one_defense := greatest(1, coalesce((v_m.player_one_power->>'defense')::numeric, 1)
    * v_one_defense_factor * (1 - v_one_defense_variance + random() * 2 * v_one_defense_variance));
  v_two_defense := greatest(1, coalesce((v_m.player_two_power->>'defense')::numeric, 1)
    * v_two_defense_factor * (1 - v_two_defense_variance + random() * 2 * v_two_defense_variance));

  -- Penetration lowers the target's effective defence; a successful disruption
  -- also weakens the shield for this exchange.
  v_two_defense := v_two_defense * (1 - v_one_penetration * case when v_two_ability = 'fortify' then 0.45 else 1.0 end)
    * case when v_one_sabotage then case when v_two_ability = 'fortify' then 0.93 else 0.86 end else 1.0 end;
  v_one_defense := v_one_defense * (1 - v_two_penetration * case when v_one_ability = 'fortify' then 0.45 else 1.0 end)
    * case when v_two_sabotage then case when v_one_ability = 'fortify' then 0.93 else 0.86 end else 1.0 end;

  -- Keep the live PvP damage threshold identical to practice: both peer defences
  -- use the same neutral effectiveness factor after class, doctrine and penetration.
  v_two_defense := v_two_defense * 0.88;
  v_one_defense := v_one_defense * 0.88;
  v_one_counter_damage := case when v_one_counter then least(8.0, 4.0 + v_one_defense / 150.0) else 0 end;
  v_two_counter_damage := case when v_two_counter then least(8.0, 4.0 + v_two_defense / 150.0) else 0 end;

  v_one_landed := v_one_attack > v_two_defense;
  v_two_landed := v_two_attack > v_one_defense;
  -- Persist the exact damage used by the arena HUD; blocked primary shots remain zero.
  v_one_damage := case when v_one_landed then least(38.0, greatest(14.0,
    14.0 + (greatest(0.35, v_one_attack) / greatest(1.0, v_two_defense)) * 12.0
      + case when v_one_critical then 8.0 else 0.0 end
      + case when v_one_sabotage then 5.0 else 0.0 end)) else 0 end;
  v_two_damage := case when v_two_landed then least(38.0, greatest(14.0,
    14.0 + (greatest(0.35, v_two_attack) / greatest(1.0, v_one_defense)) * 12.0
      + case when v_two_critical then 8.0 else 0.0 end
      + case when v_two_sabotage then 5.0 else 0.0 end)) else 0 end;
  v_one_margin := v_one_attack - v_two_defense + case when v_one_counter then v_one_defense * 0.16 else 0 end;
  v_two_margin := v_two_attack - v_one_defense + case when v_two_counter then v_two_defense * 0.16 else 0 end;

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
    'player_one_damage', round(v_one_damage, 2),
    'player_two_damage', round(v_two_damage, 2),
    'player_one_critical', v_one_critical,
    'player_two_critical', v_two_critical,
    'player_one_sabotage', v_one_sabotage,
    'player_two_sabotage', v_two_sabotage,
    'player_one_counter', v_one_counter,
    'player_two_counter', v_two_counter,
    'player_one_counter_damage', round(v_one_counter_damage, 2),
    'player_two_counter_damage', round(v_two_counter_damage, 2),
    'player_one_attack_tactic', v_one_attack_tactic,
    'player_one_defense_tactic', v_one_defense_tactic,
    'player_two_attack_tactic', v_two_attack_tactic,
    'player_two_defense_tactic', v_two_defense_tactic,
    'player_one_specialization', v_one_specialization,
    'player_two_specialization', v_two_specialization,
    'player_one_ability', nullif(v_one_ability, 'none'),
    'player_two_ability', nullif(v_two_ability, 'none'),
    'player_one_ability_used', v_one_ability_used,
    'player_two_ability_used', v_two_ability_used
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
    SELECT public.tower_elo_delta(rating,v_one_rating_delta,streak)
      INTO v_one_rating_delta FROM public.tower_battle_live_profiles
      WHERE player_id=v_m.player_one_id;
    SELECT public.tower_elo_delta(rating,v_two_rating_delta,streak)
      INTO v_two_rating_delta FROM public.tower_battle_live_profiles
      WHERE player_id=v_m.player_two_id;

    update public.tower_battle_live_profiles
    set battles = battles + 1,
        wins = wins + case when player_id = v_m.winner_id then 1 else 0 end,
        losses = losses + case when player_id <> v_m.winner_id then 1 else 0 end,
        streak = case when player_id = v_m.winner_id then streak + 1 else 0 end,
        best_streak = greatest(best_streak, case when player_id = v_m.winner_id then streak + 1 else 0 end),
        season_points = season_points + case when player_id = v_m.winner_id then 25 else 5 end,
        rating = greatest(0, least(5000, rating + case when player_id = v_m.player_one_id then v_one_rating_delta else v_two_rating_delta end)),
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
$function$;

CREATE OR REPLACE FUNCTION public.tower_battle_tick(
  p_match_id uuid,
  p_player_id text,
  p_ability text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_match public.tower_battle_live_matches%rowtype;
  v_state jsonb;
  v_now numeric := extract(epoch FROM clock_timestamp());
  v_started numeric;
  v_next numeric;
  v_at numeric;
  v_hp_one numeric;
  v_hp_two numeric;
  v_one_attack numeric;
  v_two_attack numeric;
  v_one_raw numeric;
  v_two_raw numeric;
  v_damage_one numeric;
  v_damage_two numeric;
  v_reflect_one numeric;
  v_reflect_two numeric;
  v_player_one_cd jsonb;
  v_player_two_cd jsonb;
  v_ready numeric;
  v_seq integer;
  v_exchange integer;
  v_player_one_crit boolean;
  v_player_two_crit boolean;
  v_winner_id text;
  v_one_delta integer;
  v_two_delta integer;
  v_expected numeric;
BEGIN
  SELECT * INTO v_match
  FROM public.tower_battle_live_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND OR v_match.status <> 'active' THEN
    RETURN COALESCE(to_jsonb(v_match), '{}'::jsonb);
  END IF;
  IF p_player_id NOT IN (v_match.player_one_id, v_match.player_two_id) THEN
    RAISE EXCEPTION 'Player is not part of this match';
  END IF;
  IF p_ability IS NOT NULL AND p_ability NOT IN ('volley','shield','emp') THEN
    RAISE EXCEPTION 'Unknown combat ability';
  END IF;

  v_state := COALESCE(v_match.combat_state, '{}'::jsonb);
  IF NOT (v_state ? 'started_at') THEN
    v_state := jsonb_build_object(
      'status', 'active',
      'started_at', v_now,
      'next_exchange_at', v_now + 1.8,
      'exchange_index', 0,
      'player_hp', 100,
      'opponent_hp', 100,
      'player_one_hp', 100,
      'player_two_hp', 100,
      'player_one_shield_until', 0,
      'player_two_shield_until', 0,
      'player_one_volley_until', 0,
      'player_two_volley_until', 0,
      'player_one_emp_until', 0,
      'player_two_emp_until', 0,
      'player_one_cooldowns', '{"volley":0,"shield":0,"emp":0}'::jsonb,
      'player_two_cooldowns', '{"volley":0,"shield":0,"emp":0}'::jsonb,
      'last_exchange', NULL,
      'last_ability', NULL,
      'ability_seq', 0
    );
  END IF;

  v_started := COALESCE((v_state->>'started_at')::numeric, v_now);
  v_next := COALESCE((v_state->>'next_exchange_at')::numeric, v_started + 1.8);
  v_hp_one := COALESCE((v_state->>'player_one_hp')::numeric, 100);
  v_hp_two := COALESCE((v_state->>'player_two_hp')::numeric, 100);
  v_player_one_cd := COALESCE(v_state->'player_one_cooldowns', '{"volley":0,"shield":0,"emp":0}'::jsonb);
  v_player_two_cd := COALESCE(v_state->'player_two_cooldowns', '{"volley":0,"shield":0,"emp":0}'::jsonb);

  -- Resolve every elapsed simultaneous salvo before accepting a new skill command.
  v_exchange := COALESCE((v_state->>'exchange_index')::integer, 0);
  WHILE v_now >= v_next AND v_hp_one > 0 AND v_hp_two > 0 LOOP
    v_at := v_next;
    v_one_attack := GREATEST(0.72, LEAST(1.35,
      COALESCE((v_match.player_one_power->>'attack')::numeric, 100)
      / GREATEST(1, COALESCE((v_match.player_two_power->>'defense')::numeric, 100))));
    v_two_attack := GREATEST(0.72, LEAST(1.35,
      COALESCE((v_match.player_two_power->>'attack')::numeric, 100)
      / GREATEST(1, COALESCE((v_match.player_one_power->>'defense')::numeric, 100))));
    v_player_one_crit := random() < 0.09;
    v_player_two_crit := random() < 0.09;
    v_one_raw := 9.0 * v_one_attack
      * CASE WHEN COALESCE((v_state->>'player_one_volley_until')::numeric,0) > v_at THEN 1.72 ELSE 1.0 END
      * CASE WHEN v_player_one_crit THEN 1.18 ELSE 1.0 END
      * CASE WHEN COALESCE((v_state->>'player_one_emp_until')::numeric,0) > v_at THEN 0.52 ELSE 1.0 END;
    v_two_raw := 9.0 * v_two_attack
      * CASE WHEN COALESCE((v_state->>'player_two_volley_until')::numeric,0) > v_at THEN 1.72 ELSE 1.0 END
      * CASE WHEN v_player_two_crit THEN 1.18 ELSE 1.0 END
      * CASE WHEN COALESCE((v_state->>'player_two_emp_until')::numeric,0) > v_at THEN 0.52 ELSE 1.0 END;

    v_reflect_one := CASE WHEN COALESCE((v_state->>'player_one_shield_until')::numeric,0) > v_at THEN v_two_raw * 0.18 ELSE 0 END;
    v_reflect_two := CASE WHEN COALESCE((v_state->>'player_two_shield_until')::numeric,0) > v_at THEN v_one_raw * 0.18 ELSE 0 END;
    v_damage_one := v_two_raw * CASE WHEN COALESCE((v_state->>'player_one_shield_until')::numeric,0) > v_at THEN 0.20 ELSE 1.0 END + v_reflect_two;
    v_damage_two := v_one_raw * CASE WHEN COALESCE((v_state->>'player_two_shield_until')::numeric,0) > v_at THEN 0.20 ELSE 1.0 END + v_reflect_one;
    v_hp_one := GREATEST(0, v_hp_one - v_damage_one);
    v_hp_two := GREATEST(0, v_hp_two - v_damage_two);
    v_exchange := v_exchange + 1;
    v_state := v_state || jsonb_build_object(
      'exchange_index', v_exchange,
      'player_one_hp', round(v_hp_one,2),
      'player_two_hp', round(v_hp_two,2),
      'last_exchange', jsonb_build_object(
        'index', v_exchange,
        'at', v_at,
        'player_one_damage_to_two', round(v_damage_two,2),
        'player_two_damage_to_one', round(v_damage_one,2),
        'player_one_raw_damage', round(v_one_raw,2),
        'player_two_raw_damage', round(v_two_raw,2),
        'player_one_critical', v_player_one_crit,
        'player_two_critical', v_player_two_crit,
        'player_one_shielded', COALESCE((v_state->>'player_one_shield_until')::numeric,0) > v_at,
        'player_two_shielded', COALESCE((v_state->>'player_two_shield_until')::numeric,0) > v_at
      )
    );
    v_next := v_next + 1.8;
  END LOOP;

  -- Ability commands are accepted only after the current server-time tick and have independent 7s cooldowns.
  IF p_ability IS NOT NULL AND v_hp_one > 0 AND v_hp_two > 0 THEN
    IF p_player_id = v_match.player_one_id THEN
      v_ready := COALESCE((v_player_one_cd->>p_ability)::numeric,0);
      IF v_now < v_ready THEN RAISE EXCEPTION 'Ability is recharging'; END IF;
      IF p_ability = 'volley' THEN
        v_state := jsonb_set(v_state,'{player_one_volley_until}',to_jsonb(v_now+2.1),true);
      ELSIF p_ability = 'shield' THEN
        v_state := jsonb_set(v_state,'{player_one_shield_until}',to_jsonb(v_now+3.0),true);
      ELSE
        v_state := jsonb_set(v_state,'{player_two_emp_until}',to_jsonb(v_now+2.6),true);
        v_state := jsonb_set(v_state,'{player_two_shield_until}',to_jsonb(0),true);
      END IF;
      v_player_one_cd := jsonb_set(v_player_one_cd,ARRAY[p_ability],to_jsonb(v_now+7.0),true);
      v_state := jsonb_set(v_state,'{player_one_cooldowns}',v_player_one_cd,true);
      v_seq := COALESCE((v_state->>'ability_seq')::integer,0)+1;
      v_state := v_state || jsonb_build_object('ability_seq',v_seq,'last_ability',jsonb_build_object('owner','player','ability',p_ability,'at',v_now,'seq',v_seq));
    ELSE
      v_ready := COALESCE((v_player_two_cd->>p_ability)::numeric,0);
      IF v_now < v_ready THEN RAISE EXCEPTION 'Ability is recharging'; END IF;
      IF p_ability = 'volley' THEN
        v_state := jsonb_set(v_state,'{player_two_volley_until}',to_jsonb(v_now+2.1),true);
      ELSIF p_ability = 'shield' THEN
        v_state := jsonb_set(v_state,'{player_two_shield_until}',to_jsonb(v_now+3.0),true);
      ELSE
        v_state := jsonb_set(v_state,'{player_one_emp_until}',to_jsonb(v_now+2.6),true);
        v_state := jsonb_set(v_state,'{player_one_shield_until}',to_jsonb(0),true);
      END IF;
      v_player_two_cd := jsonb_set(v_player_two_cd,ARRAY[p_ability],to_jsonb(v_now+7.0),true);
      v_state := jsonb_set(v_state,'{player_two_cooldowns}',v_player_two_cd,true);
      v_seq := COALESCE((v_state->>'ability_seq')::integer,0)+1;
      v_state := v_state || jsonb_build_object('ability_seq',v_seq,'last_ability',jsonb_build_object('owner','opponent','ability',p_ability,'at',v_now,'seq',v_seq));
    END IF;
  END IF;

  v_state := v_state || jsonb_build_object(
    'next_exchange_at', v_next,
    'player_hp', round(CASE WHEN p_player_id = v_match.player_one_id THEN v_hp_one ELSE v_hp_two END,2),
    'opponent_hp', round(CASE WHEN p_player_id = v_match.player_one_id THEN v_hp_two ELSE v_hp_one END,2)
  );

  IF v_hp_one <= 0 OR v_hp_two <= 0 THEN
    IF v_hp_one = v_hp_two THEN
      v_winner_id := CASE WHEN random() < 0.5 THEN v_match.player_one_id ELSE v_match.player_two_id END;
    ELSE
      v_winner_id := CASE WHEN v_hp_one > v_hp_two THEN v_match.player_one_id ELSE v_match.player_two_id END;
    END IF;
    v_state := v_state || jsonb_build_object('status','completed','winner_id',v_winner_id,'finished_at',v_now);
    v_expected := 1.0 / (1.0 + power(10.0, (v_match.player_two_rating-v_match.player_one_rating)::numeric / 400.0));
    v_one_delta := round(32.0 * ((CASE WHEN v_winner_id=v_match.player_one_id THEN 1.0 ELSE 0.0 END)-v_expected))::integer;
    v_two_delta := -v_one_delta;
    SELECT public.tower_elo_delta(rating,v_one_delta,streak)
      INTO v_one_delta FROM public.tower_battle_live_profiles
      WHERE player_id=v_match.player_one_id;
    SELECT public.tower_elo_delta(rating,v_two_delta,streak)
      INTO v_two_delta FROM public.tower_battle_live_profiles
      WHERE player_id=v_match.player_two_id;

    UPDATE public.tower_battle_live_profiles
    SET battles=battles+1,
        wins=wins+CASE WHEN player_id=v_winner_id THEN 1 ELSE 0 END,
        losses=losses+CASE WHEN player_id<>v_winner_id THEN 1 ELSE 0 END,
        streak=CASE WHEN player_id=v_winner_id THEN streak+1 ELSE 0 END,
        best_streak=GREATEST(best_streak,CASE WHEN player_id=v_winner_id THEN streak+1 ELSE 0 END),
        season_points=season_points+CASE WHEN player_id=v_winner_id THEN 25 ELSE 5 END,
        rating=GREATEST(0,LEAST(5000,rating+CASE WHEN player_id=v_match.player_one_id THEN v_one_delta ELSE v_two_delta END)),
        updated_at=now()
    WHERE player_id IN (v_match.player_one_id,v_match.player_two_id);

    UPDATE public.tower_battle_live_matches
    SET status='completed',
        winner_id=v_winner_id,
        player_one_score=CASE WHEN v_winner_id=player_one_id THEN 1 ELSE 0 END,
        player_two_score=CASE WHEN v_winner_id=player_two_id THEN 1 ELSE 0 END,
        player_one_rating_delta=v_one_delta,
        player_two_rating_delta=v_two_delta,
        combat_state=v_state,
        updated_at=now(),
        finished_at=now()
    WHERE id=p_match_id
    RETURNING * INTO v_match;
  ELSE
    UPDATE public.tower_battle_live_matches
    SET combat_state=v_state,updated_at=now()
    WHERE id=p_match_id
    RETURNING * INTO v_match;
  END IF;

  RETURN to_jsonb(v_match);
END;
$function$;
