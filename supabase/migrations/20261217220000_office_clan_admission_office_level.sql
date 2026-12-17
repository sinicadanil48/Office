
alter table public.office_clan_applications
  add column if not exists level integer not null default 0;
alter table public.office_clan_applications
  drop constraint if exists office_clan_applications_level_check,
  add constraint office_clan_applications_level_check check (level between 0 and 5);

create or replace function public.office_player_office_level(p_player_id text)
returns integer
language sql
stable
security definer
set search_path to ''
as $function$
  select coalesce(max((floor_row ->> 'id')::integer),0)
  from public.players p
  cross join lateral pg_catalog.jsonb_array_elements(
    case when pg_catalog.jsonb_typeof(p.layout)='array' then p.layout else '[]'::jsonb end
  ) meta
  cross join lateral pg_catalog.jsonb_array_elements(
    case when pg_catalog.jsonb_typeof(meta -> 'buildingFloors')='array'
      then meta -> 'buildingFloors' else '[]'::jsonb end
  ) floor_row
  where p.id=p_player_id
    and meta ->> 'type'='__meta'
    and coalesce(floor_row ->> 'id','') ~ '^[1-5]$'
    and (
      floor_row ->> 'built'='true'
      or (
        coalesce(floor_row ->> 'createdAt','') ~ '^[0-9]+([.][0-9]+)?$'
        and (floor_row ->> 'createdAt')::numeric>0
      )
    );
$function$;

create or replace function public.office_clan_join(
  p_player_id text,
  p_username text,
  p_clan_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_clan public.office_clans%rowtype;
  v_elo integer;
  v_prestige bigint;
  v_level integer;
  v_battles integer;
  v_wins integer;
begin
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
$function$;

create or replace function public.office_clan_request_join(
  p_player_id text,
  p_username text,
  p_clan_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_clan public.office_clans%rowtype;
  v_elo integer;
  v_prestige bigint;
  v_level integer;
begin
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
$function$;

create or replace function public.office_clan_respond_invitation(
  p_player_id text,
  p_invitation_id uuid,
  p_accept boolean
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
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
$function$;

create or replace function public.office_clan_review_application(
  p_actor_player_id text,
  p_application_id uuid,
  p_decision text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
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
$function$;

revoke all on function public.office_player_office_level(text) from public,anon,authenticated;
grant execute on function public.office_player_office_level(text) to service_role;
