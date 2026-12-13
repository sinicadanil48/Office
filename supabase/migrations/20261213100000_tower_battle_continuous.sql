ALTER TABLE public.tower_battle_live_matches
  ADD COLUMN IF NOT EXISTS combat_state jsonb NOT NULL DEFAULT '{}'::jsonb;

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
  v_elapsed numeric;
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
  WHILE v_now >= v_next AND v_hp_one > 0 AND v_hp_two > 0 AND v_exchange < 16 LOOP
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

  -- A match cannot stall beyond 25.2 seconds, even when both pilots spend cooldowns defensively.
  v_elapsed := v_now - v_started;
  IF (v_hp_one > 0 AND v_hp_two > 0 AND v_elapsed >= 25.2) THEN
    IF v_hp_one = v_hp_two THEN
      IF random() < 0.5 THEN v_hp_one := 0; ELSE v_hp_two := 0; END IF;
    ELSIF v_hp_one > v_hp_two THEN
      v_hp_two := 0;
    ELSE
      v_hp_one := 0;
    END IF;
  END IF;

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

    UPDATE public.tower_battle_live_profiles
    SET battles=battles+1,
        wins=wins+CASE WHEN player_id=v_winner_id THEN 1 ELSE 0 END,
        losses=losses+CASE WHEN player_id<>v_winner_id THEN 1 ELSE 0 END,
        streak=CASE WHEN player_id=v_winner_id THEN streak+1 ELSE 0 END,
        best_streak=GREATEST(best_streak,CASE WHEN player_id=v_winner_id THEN streak+1 ELSE 0 END),
        season_points=season_points+CASE WHEN player_id=v_winner_id THEN 25 ELSE 5 END,
        rating=GREATEST(100,LEAST(5000,rating+CASE WHEN player_id=v_match.player_one_id THEN v_one_delta ELSE v_two_delta END)),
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

REVOKE ALL ON FUNCTION public.tower_battle_tick(uuid,text,text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tower_battle_tick(uuid,text,text) TO service_role;
