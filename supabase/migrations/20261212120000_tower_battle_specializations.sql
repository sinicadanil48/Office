-- Server-authoritative corporation classes and one-use active abilities.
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

  v_one_landed := v_one_attack > v_two_defense;
  v_two_landed := v_two_attack > v_one_defense;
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
    'player_one_critical', v_one_critical,
    'player_two_critical', v_two_critical,
    'player_one_sabotage', v_one_sabotage,
    'player_two_sabotage', v_two_sabotage,
    'player_one_counter', v_one_counter,
    'player_two_counter', v_two_counter,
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
$function$;

CREATE OR REPLACE FUNCTION public.tower_battle_submit_action(
  p_match_id uuid, p_player_id text, p_round integer,
  p_attack text, p_defense text, p_ability text
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_m public.tower_battle_live_matches%rowtype;
  v_actions jsonb;
  v_round_key text;
  v_loadout jsonb;
  v_specialization text;
  v_expected_ability text;
  v_used boolean := false;
begin
  if p_attack not in ('assault','breach','precision','disruption')
     or p_defense not in ('balanced','adaptive','bastion','counter')
     or coalesce(p_ability, 'none') not in ('none','overdrive','fortify','emp') then
    raise exception 'Invalid battle doctrine or ability';
  end if;
  select * into v_m from public.tower_battle_live_matches where id = p_match_id for update;
  if not found or v_m.status <> 'active' then raise exception 'Match is not active'; end if;
  if p_player_id not in (v_m.player_one_id, v_m.player_two_id) then raise exception 'Player is not part of this match'; end if;
  if p_round is null or p_round <> v_m.current_round then raise exception 'Round has advanced. Refresh the live match.'; end if;
  if v_m.round_deadline_at < now() then raise exception 'Round deadline expired. Refresh the live match.'; end if;
  v_loadout := case when p_player_id = v_m.player_one_id then v_m.player_one_loadout else v_m.player_two_loadout end;
  v_specialization := coalesce(nullif(v_loadout->>'specialization', ''), 'vanguard');
  v_expected_ability := case v_specialization when 'vanguard' then 'overdrive' when 'bastion' then 'fortify' when 'engineer' then 'emp' else 'overdrive' end;
  if coalesce(p_ability, 'none') <> 'none' and p_ability <> v_expected_ability then
    raise exception 'Ability does not match your corporation specialization';
  end if;
  if coalesce(p_ability, 'none') <> 'none' then
    select exists(
      select 1 from jsonb_each(coalesce(v_m.round_actions, '{}'::jsonb)) as previous_round(round_key, actions)
      where previous_round.round_key ~ '^[0-9]+$'
        and previous_round.round_key::integer < p_round
        and coalesce(previous_round.actions->p_player_id->>'ability', 'none') <> 'none'
    ) into v_used;
    if v_used then raise exception 'Corporation ability already used in this match'; end if;
  end if;
  v_round_key := v_m.current_round::text;
  v_actions := coalesce(v_m.round_actions->v_round_key, '{}'::jsonb);
  if v_actions ? p_player_id then raise exception 'Action already submitted for this round'; end if;
  v_actions := v_actions || jsonb_build_object(p_player_id, jsonb_build_object(
    'attack', p_attack, 'defense', p_defense, 'ability', coalesce(p_ability, 'none')
  ));
  update public.tower_battle_live_matches
  set round_actions = jsonb_set(coalesce(round_actions, '{}'::jsonb), array[v_round_key], v_actions, true),
      updated_at = now()
  where id = p_match_id;
  return public.tower_battle_resolve_round(p_match_id);
end;
$function$;
REVOKE ALL ON FUNCTION public.tower_battle_submit_action(uuid, text, integer, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tower_battle_submit_action(uuid, text, integer, text, text, text) TO service_role;
