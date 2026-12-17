
alter table public.office_territories
  add column if not exists fortification_bonus integer not null default 0,
  add column if not exists fortified_until timestamptz;

alter table public.office_territories
  drop constraint if exists office_territories_fortification_bonus_check,
  add constraint office_territories_fortification_bonus_check
    check (fortification_bonus between 0 and 72);

create or replace function public.office_clan_fortify(
  p_player_id text,
  p_territory_id text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_member public.office_clan_members%rowtype;
  v_territory public.office_territories%rowtype;
  v_treasury bigint;
  v_bonus integer;
  v_next_bonus integer;
  v_until timestamptz;
begin
  if not public.office_player_has_floor_one(p_player_id) then
    raise exception 'first_floor_required';
  end if;
  select * into v_member
    from public.office_clan_members where player_id=p_player_id for update;
  if not found then raise exception 'not_member'; end if;
  select * into v_territory
    from public.office_territories where id=p_territory_id for update;
  if not found then raise exception 'territory_not_found'; end if;
  if v_territory.owner_clan_id is distinct from v_member.clan_id then
    raise exception 'not_owned';
  end if;
  v_bonus:=case when v_territory.fortified_until>now()
    then v_territory.fortification_bonus else 0 end;
  v_next_bonus:=least(72,100-v_territory.base_defense,v_bonus+18);
  if v_next_bonus<=v_bonus then raise exception 'fortification_maxed'; end if;

  update public.office_clans
    set treasury=treasury-5000,updated_at=now()
    where id=v_member.clan_id and treasury>=5000
    returning treasury into v_treasury;
  if not found then raise exception 'treasury_insufficient'; end if;

  v_until:=now()+interval '6 hours';
  update public.office_territories
    set fortification_bonus=v_next_bonus,
        fortified_until=v_until,
        updated_at=now()
    where id=p_territory_id;

  perform public.office_clan_log(
    v_member.clan_id,p_player_id,v_member.username,'fortify',
    'Укреплена оборона района «'||v_territory.short_name||'» · +'||v_next_bonus||' защиты на 6 часов · −$5 000',
    jsonb_build_object('territory_id',p_territory_id,'bonus',v_next_bonus,'until',v_until,'treasury',v_treasury)
  );
  return jsonb_build_object(
    'ok',true,'territory_id',p_territory_id,
    'fortification_bonus',v_next_bonus,'fortified_until',v_until,
    'treasury',v_treasury,'spent',5000
  );
end;
$function$;

create or replace function public.office_clan_contribute(p_player_id text,p_territory_id text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_profile public.tower_battle_live_profiles%rowtype;
  v_member public.office_clan_members%rowtype;
  v_territory public.office_territories%rowtype;
  v_battles_delta integer;
  v_wins_delta integer;
  v_points integer;
  v_action text;
  v_target integer;
  v_captured boolean := false;
  v_old_owner uuid;
  v_xp bigint;
  v_level integer;
  v_defense_bonus integer;
begin
  if not public.office_player_has_floor_one(p_player_id) then raise exception 'first_floor_required'; end if;
  select * into v_member from public.office_clan_members where player_id=p_player_id for update;
  if not found then raise exception 'not_member'; end if;
  select * into v_profile from public.tower_battle_live_profiles where player_id=p_player_id;
  if not found or v_profile.updated_at<now()-interval '30 minutes' then raise exception 'play_ranked_battle_first'; end if;
  v_battles_delta:=greatest(0,v_profile.battles-v_member.last_battle_count);
  v_wins_delta:=greatest(0,v_profile.wins-v_member.last_win_count);
  if v_battles_delta=0 then raise exception 'no_new_battle_activity'; end if;
  v_points:=greatest(1,least(30,v_battles_delta*2+v_wins_delta*4+least(4,greatest(0,v_profile.streak))));

  update public.office_territories
    set challenger_clan_id=null,attack_score=0,defense_score=0,
        war_started_at=null,war_ends_at=null
    where id=p_territory_id and war_ends_at is not null and war_ends_at<=now();
  update public.office_territories
    set fortification_bonus=0,fortified_until=null
    where id=p_territory_id and fortified_until is not null and fortified_until<=now();
  select * into v_territory from public.office_territories where id=p_territory_id for update;
  if not found then raise exception 'territory_not_found'; end if;
  if v_territory.owner_clan_id=v_member.clan_id then
    v_action:='defend';
  else
    if v_territory.challenger_clan_id is not null and v_territory.challenger_clan_id<>v_member.clan_id then
      raise exception 'territory_under_attack';
    end if;
    v_action:='attack';
    if v_territory.challenger_clan_id is null then
      update public.office_territories set challenger_clan_id=v_member.clan_id,
        war_started_at=now(),war_ends_at=now()+interval '24 hours' where id=p_territory_id;
    end if;
  end if;
  if v_action='attack' then
    update public.office_territories set attack_score=attack_score+v_points,updated_at=now()
      where id=p_territory_id returning * into v_territory;
  else
    update public.office_territories set defense_score=defense_score+v_points,updated_at=now()
      where id=p_territory_id returning * into v_territory;
  end if;
  update public.office_clan_members set contribution_points=contribution_points+v_points,
    contribution_battles=contribution_battles+v_battles_delta,
    contribution_wins=contribution_wins+v_wins_delta,
    last_battle_count=v_profile.battles,last_win_count=v_profile.wins,
    last_contribution_at=now(),last_seen_at=now(),updated_at=now()
    where player_id=p_player_id;
  insert into public.office_clan_contributions(territory_id,clan_id,player_id,action,points,battles_delta,wins_delta)
    values(p_territory_id,v_member.clan_id,p_player_id,v_action,v_points,v_battles_delta,v_wins_delta);

  v_defense_bonus:=case when v_territory.fortified_until>now() then v_territory.fortification_bonus else 0 end;
  v_target:=100+(v_territory.base_defense+v_defense_bonus)*2;
  if v_action='attack' and v_territory.attack_score>=v_target+v_territory.defense_score then
    v_old_owner:=v_territory.owner_clan_id;
    update public.office_territories set owner_clan_id=v_member.clan_id,challenger_clan_id=null,
      attack_score=0,defense_score=0,war_started_at=null,war_ends_at=null,
      fortification_bonus=0,fortified_until=null,updated_at=now()
      where id=p_territory_id returning * into v_territory;
    update public.office_clans set treasury=treasury+3500,xp=xp+500,updated_at=now()
      where id=v_member.clan_id returning xp into v_xp;
    v_level:=public.office_clan_level_for_xp(v_xp);
    update public.office_clans set level=v_level where id=v_member.clan_id;
    v_captured:=true;
    perform public.office_clan_log(v_member.clan_id,p_player_id,v_member.username,'territory-captured',
      'Клан захватил район «'||v_territory.short_name||'» · +$3 500 · +500 XP',
      jsonb_build_object('territory_id',p_territory_id,'previous_owner',v_old_owner));
    if v_old_owner is not null then
      perform public.office_clan_log(v_old_owner,p_player_id,v_member.username,'territory-lost',
        'Клан потерял район «'||v_territory.short_name||'»',
        jsonb_build_object('territory_id',p_territory_id,'new_owner',v_member.clan_id));
    end if;
  else
    perform public.office_clan_log(v_member.clan_id,p_player_id,v_member.username,
      case when v_action='attack' then 'territory-attack' else 'territory-defense' end,
      case when v_action='attack' then 'Добавлено влияние в районе «' else 'Укреплена защита района «' end
        ||v_territory.short_name||'» · +'||v_points||' очков',
      jsonb_build_object('territory_id',p_territory_id,'points',v_points));
  end if;
  return jsonb_build_object(
    'ok',true,'action',v_action,'points',v_points,'battles',v_battles_delta,'wins',v_wins_delta,
    'attack_score',v_territory.attack_score,'defense_score',v_territory.defense_score,
    'target',v_target,'captured',v_captured,'previous_owner',v_old_owner
  );
end;
$function$;

revoke all on function public.office_clan_fortify(text,text) from public,anon,authenticated;
grant execute on function public.office_clan_fortify(text,text) to service_role;
