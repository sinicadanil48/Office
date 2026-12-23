BEGIN;
CREATE SCHEMA IF NOT EXISTS office_private;
CREATE TABLE office_private.elo_cutover(id boolean PRIMARY KEY CHECK(id),version integer NOT NULL CHECK(version IN(1,2)),paused boolean NOT NULL DEFAULT false);
INSERT INTO office_private.elo_cutover(id,version) VALUES(true,1);
CREATE TABLE office_private.elo_legacy_audit(entity text NOT NULL, row_key text NOT NULL, legacy_value int NOT NULL, canonical_value int NOT NULL, migrated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(entity,row_key));
ALTER TABLE office_private.elo_cutover ENABLE ROW LEVEL SECURITY;
ALTER TABLE office_private.elo_legacy_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON office_private.elo_cutover,office_private.elo_legacy_audit FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.office_elo_gate(p_allow_drain boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $gate$
DECLARE v integer; paused boolean;
BEGIN
 PERFORM pg_catalog.pg_advisory_xact_lock_shared(192023,2);
 SELECT c.version,c.paused INTO STRICT v,paused FROM office_private.elo_cutover c WHERE id;
 IF paused AND NOT p_allow_drain THEN RAISE EXCEPTION 'elo_cutover_paused'; END IF;
 RETURN v;
END $gate$;
REVOKE ALL ON FUNCTION public.office_elo_gate(boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.office_elo_gate(boolean) TO service_role;
CREATE FUNCTION public.office_elo_scale() RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path='' AS $scale$ SELECT jsonb_build_object('version',version,'paused',paused) FROM office_private.elo_cutover WHERE id $scale$;
REVOKE ALL ON FUNCTION public.office_elo_scale() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.office_elo_scale() TO service_role;

ALTER TABLE public.tower_battle_live_profiles ADD COLUMN elo_version smallint NOT NULL DEFAULT 1 CHECK(elo_version IN(1,2));
ALTER TABLE public.tower_battle_live_queue ADD COLUMN elo_version smallint NOT NULL DEFAULT 1 CHECK(elo_version IN(1,2));
ALTER TABLE public.tower_battle_live_matches ADD COLUMN elo_version smallint NOT NULL DEFAULT 1 CHECK(elo_version IN(1,2));
ALTER TABLE public.office_clans ADD COLUMN elo_version smallint NOT NULL DEFAULT 1 CHECK(elo_version IN(1,2));
ALTER TABLE public.office_clan_members ADD COLUMN elo_version smallint NOT NULL DEFAULT 1 CHECK(elo_version IN(1,2));
ALTER TABLE public.office_clan_applications ADD COLUMN elo_version smallint NOT NULL DEFAULT 1 CHECK(elo_version IN(1,2));
CREATE OR REPLACE FUNCTION public.office_clan_contribute(p_player_id text, p_territory_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  PERFORM public.office_elo_gate(true);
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
$function$
;
CREATE OR REPLACE FUNCTION public.office_clan_create(p_player_id text, p_username text, p_name text, p_tag text, p_color text, p_emblem text, p_min_elo integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id uuid;
  v_balance numeric;
  v_elo integer;
  v_battles integer;
  v_wins integer;
  v_name text := pg_catalog.btrim(pg_catalog.regexp_replace(p_name, '\s+', ' ', 'g'));
  v_tag text := pg_catalog.upper(pg_catalog.regexp_replace(p_tag, '[^A-Za-z0-9]', '', 'g'));
begin
  PERFORM public.office_elo_gate(false);
  if not public.office_player_has_floor_one(p_player_id) then raise exception 'first_floor_required'; end if;
  if pg_catalog.char_length(v_name) not between 3 and 36 or pg_catalog.char_length(v_tag) not between 2 and 5 then raise exception 'invalid_name_or_tag'; end if;
  if exists (select 1 from public.office_clan_members m where m.player_id=p_player_id) then raise exception 'already_member'; end if;
  select coalesce(p.rating,1000),coalesce(p.battles,0),coalesce(p.wins,0)
    into v_elo,v_battles,v_wins
    from (select 1) seed
    left join public.tower_battle_live_profiles p on p.player_id=p_player_id;
  if v_elo < greatest(0,least(5000,coalesce(p_min_elo,1000))) then raise exception 'elo_requirement'; end if;
  update public.players set balance=balance-25000,updated_at=now()
    where id=p_player_id and balance>=25000 returning balance into v_balance;
  if not found then raise exception 'insufficient_funds'; end if;
  insert into public.office_clans(name,tag,color,emblem,min_elo,created_by)
    values(v_name,v_tag,case when p_color ~ '^#[0-9a-fA-F]{6}$' then p_color else '#c69b58' end,
      coalesce(nullif(pg_catalog.left(p_emblem,3),''),'◈'),greatest(0,least(5000,coalesce(p_min_elo,1000))),p_player_id)
    returning id into v_id;
  insert into public.office_clan_members(player_id,clan_id,username,role,elo,last_battle_count,last_win_count)
    values(p_player_id,v_id,pg_catalog.left(coalesce(nullif(p_username,''),'Директор'),48),'president',v_elo,v_battles,v_wins);
  return pg_catalog.jsonb_build_object('ok',true,'clan_id',v_id,'balance',v_balance);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.office_clan_create_v2(p_player_id text, p_username text, p_name text, p_tag text, p_color text, p_emblem text, p_min_elo integer, p_min_prestige bigint, p_description text, p_entry_type text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_id uuid;
  v_balance numeric;
  v_elo integer;
  v_prestige bigint;
  v_battles integer;
  v_wins integer;
  v_name text := pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_name,''),'\s+',' ','g'));
  v_tag text := pg_catalog.upper(pg_catalog.regexp_replace(coalesce(p_tag,''),'[^A-Za-z0-9]','','g'));
  v_min_elo integer := greatest(0,least(5000,coalesce(p_min_elo,1000)));
  v_min_prestige bigint := greatest(0,least(1000000000,coalesce(p_min_prestige,0)));
  v_entry text := coalesce(p_entry_type,'open');
begin
  PERFORM public.office_elo_gate(false);
  if not public.office_player_has_floor_one(p_player_id) then raise exception 'first_floor_required'; end if;
  if pg_catalog.char_length(v_name) not between 3 and 36 or pg_catalog.char_length(v_tag) not between 3 and 4 then
    raise exception 'invalid_name_or_tag';
  end if;
  if v_entry not in ('open','request','closed') then raise exception 'invalid_entry_type'; end if;
  if exists(select 1 from public.office_clan_members m where m.player_id=p_player_id) then raise exception 'already_member'; end if;

  select coalesce(bp.rating,1000),coalesce(bp.battles,0),coalesce(bp.wins,0),coalesce(pl.prestige,0)
    into v_elo,v_battles,v_wins,v_prestige
    from public.players pl
    left join public.tower_battle_live_profiles bp on bp.player_id=pl.id
    where pl.id=p_player_id;
  if not found then raise exception 'cloud_profile_not_found'; end if;
  if v_elo < v_min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige < v_min_prestige then raise exception 'prestige_requirement'; end if;

  update public.players set balance=balance-25000,updated_at=now()
    where id=p_player_id and balance>=25000 returning balance into v_balance;
  if not found then raise exception 'insufficient_funds'; end if;

  insert into public.office_clans(
    name,tag,color,emblem,min_elo,min_prestige,min_level,description,entry_type,created_by
  ) values (
    v_name,v_tag,
    case when p_color ~ '^#[0-9a-fA-F]{6}$' then p_color else '#4ec5c1' end,
    coalesce(nullif(pg_catalog.left(p_emblem,3),''),'◈'),
    v_min_elo,v_min_prestige,0,
    pg_catalog.left(pg_catalog.btrim(coalesce(p_description,'')),240),
    v_entry,p_player_id
  ) returning id into v_id;

  insert into public.office_clan_members(
    player_id,clan_id,username,role,elo,last_battle_count,last_win_count,last_seen_at
  ) values (
    p_player_id,v_id,
    pg_catalog.left(coalesce(nullif(p_username,''),'Директор'),48),
    'president',v_elo,v_battles,v_wins,now()
  );
  perform public.office_clan_log(v_id,p_player_id,p_username,'create',
    'Основан клан ['||v_tag||'] '||v_name,
    jsonb_build_object('registration_cost',25000,'entry_type',v_entry));
  return jsonb_build_object('ok',true,'clan_id',v_id,'balance',v_balance,'registration_cost',25000);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.office_clan_join(p_player_id text, p_username text, p_clan_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_clan public.office_clans%rowtype;
  v_elo integer;
  v_prestige bigint;
  v_level integer;
  v_battles integer;
  v_wins integer;
begin
  PERFORM public.office_elo_gate(false);
  if not public.office_player_has_floor_one(p_player_id) then raise exception 'first_floor_required'; end if;
  if exists(select 1 from public.office_clan_members m where m.player_id=p_player_id) then raise exception 'already_member'; end if;
  select * into v_clan from public.office_clans where id=p_clan_id for update;
  if not found then raise exception 'clan_not_found'; end if;
  if v_clan.entry_type='closed' then raise exception 'clan_closed'; end if;
  if v_clan.entry_type='request' then raise exception 'application_required'; end if;

  select coalesce(bp.rating,1000),coalesce(bp.battles,0),coalesce(bp.wins,0),coalesce(pl.prestige,0)
    into v_elo,v_battles,v_wins,v_prestige
    from public.players pl
    left join public.tower_battle_live_profiles bp on bp.player_id=pl.id
    where pl.id=p_player_id;
  if not found then raise exception 'cloud_profile_not_found'; end if;
  v_level:=public.office_player_office_level(p_player_id);
  if v_elo<v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige<v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if v_level<v_clan.min_level then raise exception 'office_level_requirement'; end if;
  if (select count(*) from public.office_clan_members where clan_id=p_clan_id)>=30 then raise exception 'clan_full'; end if;

  insert into public.office_clan_members(
    player_id,clan_id,username,role,elo,last_battle_count,last_win_count,last_seen_at
  ) values (
    p_player_id,p_clan_id,pg_catalog.left(coalesce(nullif(p_username,''),'Директор'),48),
    'member',v_elo,v_battles,v_wins,now()
  );
  update public.office_clans set updated_at=now() where id=p_clan_id;
  perform public.office_clan_log(p_clan_id,p_player_id,p_username,'join',
    pg_catalog.left(coalesce(nullif(p_username,''),'Участник'),48)||' вступил в клан');
  return jsonb_build_object('ok',true,'clan_id',p_clan_id,'office_level',v_level);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.office_clan_request_join(p_player_id text, p_username text, p_clan_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_clan public.office_clans%rowtype;
  v_elo integer;
  v_prestige bigint;
  v_level integer;
begin
  PERFORM public.office_elo_gate(false);
  if not public.office_player_has_floor_one(p_player_id) then raise exception 'first_floor_required'; end if;
  if exists(select 1 from public.office_clan_members where player_id=p_player_id) then raise exception 'already_member'; end if;
  select * into v_clan from public.office_clans where id=p_clan_id for update;
  if not found then raise exception 'clan_not_found'; end if;
  if v_clan.entry_type<>'request' then raise exception 'applications_not_enabled'; end if;
  select coalesce(bp.rating,1000),coalesce(pl.prestige,0) into v_elo,v_prestige
    from public.players pl left join public.tower_battle_live_profiles bp on bp.player_id=pl.id
    where pl.id=p_player_id;
  if not found then raise exception 'cloud_profile_not_found'; end if;
  v_level:=public.office_player_office_level(p_player_id);
  if v_elo<v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige<v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if v_level<v_clan.min_level then raise exception 'office_level_requirement'; end if;
  if (select count(*) from public.office_clan_members where clan_id=p_clan_id)>=30 then raise exception 'clan_full'; end if;
  if exists(select 1 from public.office_clan_applications where player_id=p_player_id and status='pending') then
    raise exception 'application_already_pending';
  end if;
  insert into public.office_clan_applications(clan_id,player_id,username,elo,prestige,level)
    values(p_clan_id,p_player_id,pg_catalog.left(coalesce(nullif(p_username,''),'Директор'),48),v_elo,v_prestige,v_level);
  perform public.office_clan_log(p_clan_id,p_player_id,p_username,'application',
    pg_catalog.left(coalesce(nullif(p_username,''),'Игрок'),48)||' подал заявку на вступление');
  return jsonb_build_object('ok',true,'clan_id',p_clan_id,'requested',true,'office_level',v_level);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.office_clan_respond_invitation(p_player_id text, p_invitation_id uuid, p_accept boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_invite public.office_clan_invitations%rowtype;
  v_clan public.office_clans%rowtype;
  v_elo integer;
  v_prestige bigint;
  v_level integer;
  v_battles integer;
  v_wins integer;
  v_username text;
begin
  PERFORM public.office_elo_gate(false);
  if not public.office_player_has_floor_one(p_player_id) then raise exception 'first_floor_required'; end if;
  if exists(select 1 from public.office_clan_members where player_id=p_player_id) then raise exception 'already_member'; end if;
  select * into v_invite from public.office_clan_invitations
    where id=p_invitation_id and target_player_id=p_player_id and status='pending'
    for update;
  if not found or v_invite.expires_at<=now() then raise exception 'invitation_not_found_or_expired'; end if;
  if not p_accept then
    update public.office_clan_invitations set status='declined',responded_at=now() where id=v_invite.id;
    perform public.office_clan_log(v_invite.clan_id,p_player_id,null,'invite-declined','Игрок отклонил приглашение');
    return jsonb_build_object('ok',true,'accepted',false);
  end if;
  select * into v_clan from public.office_clans where id=v_invite.clan_id for update;
  if not found then raise exception 'clan_not_found'; end if;
  select coalesce(bp.rating,1000),coalesce(bp.battles,0),coalesce(bp.wins,0),
         coalesce(pl.prestige,0),coalesce(pl.username,'Директор')
    into v_elo,v_battles,v_wins,v_prestige,v_username
    from public.players pl left join public.tower_battle_live_profiles bp on bp.player_id=pl.id
    where pl.id=p_player_id;
  if not found then raise exception 'cloud_profile_not_found'; end if;
  v_level:=public.office_player_office_level(p_player_id);
  if v_elo<v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige<v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if v_level<v_clan.min_level then raise exception 'office_level_requirement'; end if;
  if (select count(*) from public.office_clan_members where clan_id=v_clan.id)>=30 then raise exception 'clan_full'; end if;
  insert into public.office_clan_members(
    player_id,clan_id,username,role,elo,last_battle_count,last_win_count,last_seen_at
  ) values(p_player_id,v_clan.id,pg_catalog.left(coalesce(nullif(v_username,''),'Директор'),48),
    'member',v_elo,v_battles,v_wins,now());
  update public.office_clan_invitations set status='accepted',responded_at=now() where id=v_invite.id;
  update public.office_clan_invitations set status='expired',responded_at=now()
    where target_player_id=p_player_id and status='pending' and id<>v_invite.id;
  perform public.office_clan_log(v_clan.id,p_player_id,v_username,'invite-accepted',
    pg_catalog.left(coalesce(nullif(v_username,''),'Игрок'),48)||' принял приглашение');
  return jsonb_build_object('ok',true,'accepted',true,'clan_id',v_clan.id,'office_level',v_level);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.office_clan_review_application(p_actor_player_id text, p_application_id uuid, p_decision text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_actor public.office_clan_members%rowtype;
  v_app public.office_clan_applications%rowtype;
  v_clan public.office_clans%rowtype;
  v_elo integer;
  v_prestige bigint;
  v_level integer;
  v_battles integer;
  v_wins integer;
begin
  PERFORM public.office_elo_gate(false);
  select * into v_actor from public.office_clan_members where player_id=p_actor_player_id for update;
  if not found or v_actor.role not in ('president','vice') then raise exception 'permission_denied'; end if;
  if p_decision not in ('approve','reject') then raise exception 'invalid_decision'; end if;
  select * into v_app from public.office_clan_applications
    where id=p_application_id and clan_id=v_actor.clan_id and status='pending' for update;
  if not found then raise exception 'application_not_found'; end if;
  if p_decision='reject' then
    update public.office_clan_applications set status='rejected',updated_at=now() where id=v_app.id;
    perform public.office_clan_log(v_actor.clan_id,p_actor_player_id,v_actor.username,'application-rejected',
      'Заявка игрока '||v_app.username||' отклонена');
    return jsonb_build_object('ok',true,'approved',false);
  end if;
  if exists(select 1 from public.office_clan_members where player_id=v_app.player_id) then raise exception 'applicant_already_member'; end if;
  select * into v_clan from public.office_clans where id=v_actor.clan_id for update;
  select coalesce(bp.rating,1000),coalesce(bp.battles,0),coalesce(bp.wins,0),coalesce(pl.prestige,0)
    into v_elo,v_battles,v_wins,v_prestige
    from public.players pl left join public.tower_battle_live_profiles bp on bp.player_id=pl.id
    where pl.id=v_app.player_id;
  if not found then raise exception 'applicant_profile_not_found'; end if;
  v_level:=public.office_player_office_level(v_app.player_id);
  if v_elo<v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige<v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if v_level<v_clan.min_level then raise exception 'office_level_requirement'; end if;
  if (select count(*) from public.office_clan_members where clan_id=v_clan.id)>=30 then raise exception 'clan_full'; end if;
  insert into public.office_clan_members(
    player_id,clan_id,username,role,elo,last_battle_count,last_win_count,last_seen_at
  ) values(v_app.player_id,v_clan.id,v_app.username,'member',v_elo,v_battles,v_wins,now());
  update public.office_clan_applications set status='accepted',updated_at=now() where id=v_app.id;
  perform public.office_clan_log(v_clan.id,p_actor_player_id,v_actor.username,'application-approved',
    v_app.username||' принят в клан');
  return jsonb_build_object('ok',true,'approved',true,'player_id',v_app.player_id,'office_level',v_level);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.office_clan_update_settings(p_player_id text, p_description text DEFAULT NULL::text, p_entry_type text DEFAULT NULL::text, p_min_elo integer DEFAULT NULL::integer, p_min_prestige bigint DEFAULT NULL::bigint, p_min_level integer DEFAULT NULL::integer, p_color text DEFAULT NULL::text, p_emblem text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_member public.office_clan_members%rowtype;
  v_clan public.office_clans%rowtype;
begin
  PERFORM public.office_elo_gate(false);
  select * into v_member from public.office_clan_members where player_id=p_player_id for update;
  if not found or v_member.role not in ('president','vice') then raise exception 'permission_denied'; end if;
  if v_member.role<>'president' and (
    p_entry_type is not null or p_min_elo is not null or p_min_prestige is not null or p_min_level is not null
  ) then raise exception 'president_required_for_requirements';
  end if;
  if p_entry_type is not null and p_entry_type not in ('open','request','closed') then raise exception 'invalid_entry_type'; end if;
  if p_min_elo is not null and p_min_elo not between 0 and 5000 then raise exception 'invalid_min_elo'; end if;
  if p_min_prestige is not null and p_min_prestige not between 0 and 1000000000 then raise exception 'invalid_min_prestige'; end if;
  if p_min_level is not null and p_min_level not between 0 and 100000 then raise exception 'invalid_min_level'; end if;
  update public.office_clans set
    description=case when p_description is null then description else pg_catalog.left(pg_catalog.btrim(p_description),240) end,
    entry_type=coalesce(p_entry_type,entry_type),
    min_elo=coalesce(p_min_elo,min_elo),
    min_prestige=coalesce(p_min_prestige,min_prestige),
    min_level=coalesce(p_min_level,min_level),
    color=case when p_color ~ '^#[0-9a-fA-F]{6}$' then p_color else color end,
    emblem=case when p_emblem is null then emblem else coalesce(nullif(pg_catalog.left(p_emblem,3),''),'◈') end,
    updated_at=now()
    where id=v_member.clan_id returning * into v_clan;
  perform public.office_clan_log(v_clan.id,p_player_id,v_member.username,'settings','Настройки клана обновлены');
  return jsonb_build_object('ok',true,'clan_id',v_clan.id);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.office_company_standings(p_uid text, p_mode text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 with eligible as materialized (
  select p.id, p.username, p.income, p.prestige, p.mode, p.updated_at,
    case p_mode
     when 'league' then (case when b.elo_version=1 then greatest(0,b.rating-1000) else coalesce(b.rating,0) end)::numeric
     when 'cycles' then coalesce((
      select case when meta #>> '{endgame,ipo,cycles}' ~ '^[0-9]{1,15}([.][0-9]{1,6})?$'
       then least(floor((meta #>> '{endgame,ipo,cycles}')::numeric), 100000) else 0 end
      from jsonb_array_elements(case when jsonb_typeof(p.layout)='array' then p.layout else '[]'::jsonb end)
       with ordinality as item(meta, ord)
      where meta->>'type'='__meta' order by ord limit 1
     ), 0)::numeric
     else p.prestige
    end as score
  from public.players p
  left join public.tower_battle_live_profiles b on p_mode='league' and b.player_id=p.id
  where p_mode in ('prestige','cycles','league') and p.id ~ '^[0-9]+$'
    and not exists (select 1 from office_private.standings_exclusions x where x.player_id=p.id)
    and (p_mode<>'league' or (p.mode='compete' and p.updated_at>=now()-interval '14 days'))
 ), top50 as (
  select e.* from eligible e
  order by e.score desc, case when p_mode='league' then e.updated_at end desc nulls last, e.id asc
  limit 50
 ), ranked_top as (
  select t.*, row_number() over (
   order by t.score desc, case when p_mode='league' then t.updated_at end desc nulls last, t.id asc
  ) as rank from top50 t
 ), caller as (
  select e.id,e.score,e.updated_at from eligible e where e.id=p_uid
 ), own_place as (
  select case when c.id is not null then 1 + (
   select count(*) from eligible p
   where p.score>c.score or (p.score=c.score and (
    (p_mode='league' and p.updated_at>c.updated_at) or
    ((p_mode<>'league' or p.updated_at=c.updated_at) and p.id<c.id)
   ))
  ) end as rank from caller c
 )
 select jsonb_build_object(
   'ranking',p_mode,
   'players',coalesce((select jsonb_agg(to_jsonb(r) order by r.rank) from ranked_top r),'[]'::jsonb),
   'ownRank',(select rank from own_place),
   'total',(select count(*) from eligible)
 )
$function$
;
CREATE OR REPLACE FUNCTION public.tower_battle_get_profile(p_player_id text, p_username text, p_initial_rating integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_profile public.tower_battle_live_profiles%rowtype;
begin
  PERFORM public.office_elo_gate(true);
  insert into public.tower_battle_live_profiles (player_id, username, rating)
  values (
    p_player_id,
    left(coalesce(nullif(p_username, ''), 'Директор'), 48),
    1000
  )
  on conflict (player_id) do update
    set username = excluded.username, updated_at = now();

  select * into v_profile
  from public.tower_battle_live_profiles
  where player_id = p_player_id;

  return to_jsonb(v_profile);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.tower_battle_join_queue(p_player_id text, p_username text, p_initial_rating integer, p_power jsonb, p_loadout jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_profile public.tower_battle_live_profiles%rowtype;
  v_candidate public.tower_battle_live_queue%rowtype;
  v_match public.tower_battle_live_matches%rowtype;
  v_match_id uuid;
  v_own_power numeric;
begin
  PERFORM public.office_elo_gate(false);
  if p_player_id is null or p_player_id = '' then
    raise exception 'Missing player identity';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_player_id));

  insert into public.tower_battle_live_profiles (player_id, username, rating)
  values (
    p_player_id,
    left(coalesce(nullif(p_username, ''), 'Директор'), 48),
    1000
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

  return jsonb_build_object('status', 'waiting', 'rating', v_profile.rating, 'elo_version', v_profile.elo_version);
end;
$function$
;
CREATE OR REPLACE FUNCTION public.tower_battle_queue_status(p_player_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_match public.tower_battle_live_matches%rowtype;
  v_queue public.tower_battle_live_queue%rowtype;
  v_profile public.tower_battle_live_profiles%rowtype;
  v_candidate public.tower_battle_live_queue%rowtype;
  v_match_id uuid;
  v_own_power numeric;
begin
  PERFORM public.office_elo_gate(false);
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
$function$
;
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
  PERFORM public.office_elo_gate(true);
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
$function$
;
CREATE OR REPLACE FUNCTION public.tower_battle_tick(p_match_id uuid, p_player_id text, p_ability text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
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
  PERFORM public.office_elo_gate(true);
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
$function$
;
CREATE FUNCTION public.office_elo_requirement(p_min integer,p_input integer,p_storage integer) RETURNS integer LANGUAGE plpgsql IMMUTABLE SET search_path='' AS $x$
BEGIN
 IF p_min IS NULL THEN RETURN NULL; END IF;
 IF p_input NOT IN (1,2) OR p_storage NOT IN (1,2) OR p_min NOT BETWEEN 0 AND 5000 THEN RAISE EXCEPTION 'invalid_min_elo'; END IF;
 IF p_input=p_storage THEN RETURN p_min; END IF;
 IF p_storage=2 THEN RETURN GREATEST(0,p_min-1000); END IF;
 IF p_min=0 THEN RETURN 0; END IF;
 IF p_min>4000 THEN RAISE EXCEPTION 'elo_legacy_scale_limit'; END IF;
 RETURN p_min+1000;
END $x$;
REVOKE ALL ON FUNCTION public.office_elo_requirement(integer,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.office_elo_requirement(integer,integer,integer) TO service_role;
CREATE FUNCTION public.office_clan_create_elo(p_player_id text,p_username text,p_name text,p_tag text,p_color text,p_emblem text,p_min_elo integer,p_min_prestige bigint,p_description text,p_entry_type text,p_client_elo_version integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $x$
DECLARE v integer;
BEGIN
 v:=public.office_elo_gate(false);
 RETURN public.office_clan_create_v2(p_player_id,p_username,p_name,p_tag,p_color,p_emblem,public.office_elo_requirement(COALESCE(p_min_elo,CASE WHEN p_client_elo_version=2 THEN 0 ELSE 1000 END),p_client_elo_version,v),p_min_prestige,p_description,p_entry_type);
END $x$;
REVOKE ALL ON FUNCTION public.office_clan_create_elo(text,text,text,text,text,text,integer,bigint,text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.office_clan_create_elo(text,text,text,text,text,text,integer,bigint,text,text,integer) TO service_role;
CREATE FUNCTION public.office_clan_settings_elo(p_player_id text,p_description text,p_entry_type text,p_min_elo integer,p_min_prestige bigint,p_min_level integer,p_color text,p_emblem text,p_client_elo_version integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $x$
DECLARE v integer;
BEGIN
 v:=public.office_elo_gate(false);
 RETURN public.office_clan_update_settings(p_player_id,p_description,p_entry_type,public.office_elo_requirement(p_min_elo,p_client_elo_version,v),p_min_prestige,p_min_level,p_color,p_emblem);
END $x$;
REVOKE ALL ON FUNCTION public.office_clan_settings_elo(text,text,text,integer,bigint,integer,text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.office_clan_settings_elo(text,text,text,integer,bigint,integer,text,text,integer) TO service_role;

COMMIT;