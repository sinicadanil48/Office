-- Cross-account clan infrastructure. All writes are server-mediated after
-- the Edge Function validates Telegram WebApp initData.
alter table public.office_clans
  add column if not exists description text not null default '',
  add column if not exists entry_type text not null default 'open',
  add column if not exists min_prestige integer not null default 0,
  add column if not exists min_level integer not null default 0;

alter table public.office_clans
  drop constraint if exists office_clans_entry_type_check,
  add constraint office_clans_entry_type_check check (entry_type in ('open','request','closed')),
  drop constraint if exists office_clans_min_prestige_check,
  add constraint office_clans_min_prestige_check check (min_prestige between 0 and 1000000000),
  drop constraint if exists office_clans_min_level_check,
  add constraint office_clans_min_level_check check (min_level between 0 and 100000);

alter table public.office_clan_members
  add column if not exists last_seen_at timestamptz not null default now(),
  add column if not exists weekly_treasury_contribution bigint not null default 0;

alter table public.office_clan_members
  drop constraint if exists office_clan_members_role_check,
  add constraint office_clan_members_role_check check (role in ('president','vice','veteran','member'));

create table if not exists public.office_clan_applications (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references public.office_clans(id) on delete cascade,
  player_id text not null references public.players(id) on delete cascade,
  username text not null default 'Директор',
  elo integer not null default 1000 check (elo between 100 and 5000),
  prestige bigint not null default 0 check (prestige >= 0),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists office_clan_applications_one_pending_player_idx
  on public.office_clan_applications(player_id) where status='pending';
create index if not exists office_clan_applications_clan_pending_idx
  on public.office_clan_applications(clan_id, created_at desc) where status='pending';

create table if not exists public.office_clan_invitations (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references public.office_clans(id) on delete cascade,
  target_player_id text not null references public.players(id) on delete cascade,
  invited_by text not null references public.players(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','expired')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now()+interval '7 days'),
  responded_at timestamptz
);
create unique index if not exists office_clan_invitations_one_pending_idx
  on public.office_clan_invitations(clan_id,target_player_id) where status='pending';
create index if not exists office_clan_invitations_player_pending_idx
  on public.office_clan_invitations(target_player_id,created_at desc) where status='pending';

create table if not exists public.office_clan_events (
  id bigint generated always as identity primary key,
  clan_id uuid not null references public.office_clans(id) on delete cascade,
  actor_player_id text,
  actor_username text not null default 'Система',
  kind text not null default 'event',
  message text not null check (char_length(message) between 1 and 180),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists office_clan_events_clan_time_idx
  on public.office_clan_events(clan_id,created_at desc);

alter table public.office_clan_applications enable row level security;
alter table public.office_clan_invitations enable row level security;
alter table public.office_clan_events enable row level security;

revoke all on public.office_clan_applications from anon, authenticated;
revoke all on public.office_clan_invitations from anon, authenticated;
revoke all on public.office_clan_events from anon, authenticated;
grant select,insert,update,delete on public.office_clan_applications to service_role;
grant select,insert,update,delete on public.office_clan_invitations to service_role;
grant select,insert,update,delete on public.office_clan_events to service_role;
grant usage,select on all sequences in schema public to service_role;

create or replace function public.office_clan_level_for_xp(p_xp bigint)
returns integer
language sql
immutable
set search_path to ''
as $function$
  select case
    when greatest(0,coalesce(p_xp,0)) >= 1100000 then 10
    when greatest(0,coalesce(p_xp,0)) >= 750000 then 9
    when greatest(0,coalesce(p_xp,0)) >= 500000 then 8
    when greatest(0,coalesce(p_xp,0)) >= 320000 then 7
    when greatest(0,coalesce(p_xp,0)) >= 190000 then 6
    when greatest(0,coalesce(p_xp,0)) >= 100000 then 5
    when greatest(0,coalesce(p_xp,0)) >= 44000 then 4
    when greatest(0,coalesce(p_xp,0)) >= 16000 then 3
    when greatest(0,coalesce(p_xp,0)) >= 4000 then 2
    else 1
  end;
$function$;

create or replace function public.office_clan_log(
  p_clan_id uuid,
  p_actor_player_id text,
  p_actor_username text,
  p_kind text,
  p_message text,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if p_clan_id is null or nullif(pg_catalog.btrim(coalesce(p_message,'')),'') is null then
    return;
  end if;
  insert into public.office_clan_events(
    clan_id,actor_player_id,actor_username,kind,message,metadata
  ) values (
    p_clan_id,p_actor_player_id,
    pg_catalog.left(coalesce(nullif(p_actor_username,''),'Система'),48),
    pg_catalog.left(coalesce(nullif(p_kind,''),'event'),32),
    pg_catalog.left(pg_catalog.btrim(p_message),180),
    coalesce(p_metadata,'{}'::jsonb)
  );
end;
$function$;

create or replace function public.office_clan_create_v2(
  p_player_id text,
  p_username text,
  p_name text,
  p_tag text,
  p_color text,
  p_emblem text,
  p_min_elo integer,
  p_min_prestige bigint,
  p_description text,
  p_entry_type text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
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
  if v_elo < v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige < v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if (select count(*) from public.office_clan_members m where m.clan_id=p_clan_id) >= 30 then raise exception 'clan_full'; end if;

  insert into public.office_clan_members(
    player_id,clan_id,username,role,elo,last_battle_count,last_win_count,last_seen_at
  ) values (
    p_player_id,p_clan_id,pg_catalog.left(coalesce(nullif(p_username,''),'Директор'),48),
    'member',v_elo,v_battles,v_wins,now()
  );
  update public.office_clans set updated_at=now() where id=p_clan_id;
  perform public.office_clan_log(p_clan_id,p_player_id,p_username,'join',
    pg_catalog.left(coalesce(nullif(p_username,''),'Участник'),48)||' вступил в клан');
  return jsonb_build_object('ok',true,'clan_id',p_clan_id);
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
  if v_elo<v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige<v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if (select count(*) from public.office_clan_members where clan_id=p_clan_id)>=30 then raise exception 'clan_full'; end if;
  if exists(select 1 from public.office_clan_applications where player_id=p_player_id and status='pending') then
    raise exception 'application_already_pending';
  end if;
  insert into public.office_clan_applications(clan_id,player_id,username,elo,prestige)
    values(p_clan_id,p_player_id,pg_catalog.left(coalesce(nullif(p_username,''),'Директор'),48),v_elo,v_prestige);
  perform public.office_clan_log(p_clan_id,p_player_id,p_username,'application',
    pg_catalog.left(coalesce(nullif(p_username,''),'Игрок'),48)||' подал заявку на вступление');
  return jsonb_build_object('ok',true,'clan_id',p_clan_id,'requested',true);
end;
$function$;

create or replace function public.office_clan_invite(
  p_actor_player_id text,
  p_target_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_clan_id uuid;
  v_actor_role text;
  v_target_username text;
begin
  select clan_id,role into v_clan_id,v_actor_role from public.office_clan_members
    where player_id=p_actor_player_id for update;
  if not found or v_actor_role not in ('president','vice') then raise exception 'permission_denied'; end if;
  if p_target_player_id is null or p_target_player_id=p_actor_player_id then raise exception 'invalid_target'; end if;
  if exists(select 1 from public.office_clan_members where player_id=p_target_player_id) then raise exception 'target_already_member'; end if;
  if (select count(*) from public.office_clan_members where clan_id=v_clan_id)>=30 then raise exception 'clan_full'; end if;
  select username into v_target_username from public.players where id=p_target_player_id;
  if not found then raise exception 'target_player_not_found'; end if;
  if exists(select 1 from public.office_clan_invitations
      where clan_id=v_clan_id and target_player_id=p_target_player_id and status='pending' and expires_at>now()) then
    raise exception 'invitation_already_pending';
  end if;
  insert into public.office_clan_invitations(clan_id,target_player_id,invited_by)
    values(v_clan_id,p_target_player_id,p_actor_player_id);
  perform public.office_clan_log(v_clan_id,p_actor_player_id,null,'invite',
    'Отправлено приглашение игроку '||coalesce(v_target_username,p_target_player_id));
  return jsonb_build_object('ok',true,'target_player_id',p_target_player_id);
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
  if v_elo<v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige<v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if (select count(*) from public.office_clan_members where clan_id=v_clan.id)>=30 then raise exception 'clan_full'; end if;
  insert into public.office_clan_members(
    player_id,clan_id,username,role,elo,last_battle_count,last_win_count,last_seen_at
  ) values(p_player_id,v_clan.id,pg_catalog.left(coalesce(nullif(v_username,''),'Директор'),48),
    'member',v_elo,v_battles,v_wins,now());
  update public.office_clan_invitations set status='accepted',responded_at=now() where id=v_invite.id;
  perform public.office_clan_log(v_clan.id,p_player_id,v_username,'invite-accepted',
    pg_catalog.left(coalesce(nullif(v_username,''),'Игрок'),48)||' принял приглашение');
  return jsonb_build_object('ok',true,'accepted',true,'clan_id',v_clan.id);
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
  if v_elo<v_clan.min_elo then raise exception 'elo_requirement'; end if;
  if v_prestige<v_clan.min_prestige then raise exception 'prestige_requirement'; end if;
  if (select count(*) from public.office_clan_members where clan_id=v_clan.id)>=30 then raise exception 'clan_full'; end if;
  insert into public.office_clan_members(
    player_id,clan_id,username,role,elo,last_battle_count,last_win_count,last_seen_at
  ) values(v_app.player_id,v_clan.id,v_app.username,'member',v_elo,v_battles,v_wins,now());
  update public.office_clan_applications set status='accepted',updated_at=now() where id=v_app.id;
  perform public.office_clan_log(v_clan.id,p_actor_player_id,v_actor.username,'application-approved',
    v_app.username||' принят в клан');
  return jsonb_build_object('ok',true,'approved',true,'player_id',v_app.player_id);
end;
$function$;

create or replace function public.office_clan_update_settings(
  p_player_id text,
  p_description text default null,
  p_entry_type text default null,
  p_min_elo integer default null,
  p_min_prestige bigint default null,
  p_min_level integer default null,
  p_color text default null,
  p_emblem text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_member public.office_clan_members%rowtype;
  v_clan public.office_clans%rowtype;
begin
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
$function$;

create or replace function public.office_clan_donate(
  p_player_id text,
  p_amount bigint
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_member public.office_clan_members%rowtype;
  v_balance numeric;
  v_treasury bigint;
  v_xp bigint;
  v_level integer;
  v_name text;
begin
  if not public.office_player_has_floor_one(p_player_id) then raise exception 'first_floor_required'; end if;
  if p_amount<100 or p_amount>100000000 then raise exception 'invalid_amount';
  end if;
  select * into v_member from public.office_clan_members where player_id=p_player_id for update;
  if not found then raise exception 'not_member'; end if;
  update public.players set balance=balance-p_amount,updated_at=now()
    where id=p_player_id and balance>=p_amount returning balance into v_balance;
  if not found then raise exception 'insufficient_funds'; end if;
  update public.office_clans set
    treasury=treasury+p_amount,
    xp=xp+floor(p_amount/2.0)::bigint,
    updated_at=now()
    where id=v_member.clan_id returning treasury,xp,level,name into v_treasury,v_xp,v_level,v_name;
  v_level:=public.office_clan_level_for_xp(v_xp);
  update public.office_clans set level=v_level where id=v_member.clan_id;
  update public.office_clan_members set weekly_treasury_contribution=weekly_treasury_contribution+p_amount,
    updated_at=now() where player_id=p_player_id;
  perform public.office_clan_log(v_member.clan_id,p_player_id,v_member.username,'treasury',
    v_member.username||' пополнил общую казну на $'||p_amount::text,
    jsonb_build_object('amount',p_amount,'balance',v_balance,'treasury',v_treasury,'xp',v_xp,'level',v_level));
  return jsonb_build_object('ok',true,'amount',p_amount,'balance',v_balance,'treasury',v_treasury,'xp',v_xp,'level',v_level);
end;
$function$;

create or replace function public.office_clan_set_role(
  p_player_id text,
  p_target_player_id text,
  p_role text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_actor public.office_clan_members%rowtype;
  v_target public.office_clan_members%rowtype;
  v_vice_count integer;
begin
  if p_role not in ('vice','veteran','member') then raise exception 'invalid_role'; end if;
  select * into v_actor from public.office_clan_members where player_id=p_player_id for update;
  if not found or v_actor.role not in ('president','vice') then raise exception 'permission_denied'; end if;
  select * into v_target from public.office_clan_members
    where player_id=p_target_player_id and clan_id=v_actor.clan_id for update;
  if not found or v_target.role='president' or p_target_player_id=p_player_id then raise exception 'member_not_found'; end if;
  if v_actor.role='vice' and (v_target.role in ('president','vice','veteran') or p_role='vice') then raise exception 'permission_denied'; end if;
  select count(*) into v_vice_count from public.office_clan_members where clan_id=v_actor.clan_id and role='vice';
  if p_role='vice' and v_target.role<>'vice' and v_vice_count>=2 then raise exception 'vice_limit'; end if;
  update public.office_clan_members set role=p_role,updated_at=now()
    where player_id=p_target_player_id and clan_id=v_actor.clan_id;
  perform public.office_clan_log(v_actor.clan_id,p_player_id,v_actor.username,'role',
    'Роль участника '||v_target.username||' изменена на '||
      case p_role when 'vice' then 'офицер' when 'veteran' then 'ветеран' else 'участник' end);
  return jsonb_build_object('ok',true,'role',p_role);
end;
$function$;

create or replace function public.office_clan_transfer_leadership(
  p_player_id text,
  p_target_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_actor public.office_clan_members%rowtype;
  v_target public.office_clan_members%rowtype;
begin
  select * into v_actor from public.office_clan_members where player_id=p_player_id and role='president' for update;
  if not found then raise exception 'president_required'; end if;
  select * into v_target from public.office_clan_members
    where player_id=p_target_player_id and clan_id=v_actor.clan_id for update;
  if not found or p_target_player_id=p_player_id then raise exception 'member_not_found'; end if;
  update public.office_clan_members set role='vice',updated_at=now() where player_id=p_player_id;
  update public.office_clan_members set role='president',updated_at=now() where player_id=p_target_player_id;
  perform public.office_clan_log(v_actor.clan_id,p_player_id,v_actor.username,
    'leadership','Главенство передано участнику '||v_target.username);
  return jsonb_build_object('ok',true,'leader_player_id',p_target_player_id);
end;
$function$;

create or replace function public.office_clan_remove_member(
  p_player_id text,
  p_target_player_id text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_actor public.office_clan_members%rowtype;
  v_target public.office_clan_members%rowtype;
begin
  select * into v_actor from public.office_clan_members where player_id=p_player_id for update;
  if not found or v_actor.role not in ('president','vice') then raise exception 'permission_denied'; end if;
  select * into v_target from public.office_clan_members
    where player_id=p_target_player_id and clan_id=v_actor.clan_id for update;
  if not found or v_target.role='president' or p_target_player_id=p_player_id then raise exception 'member_not_found'; end if;
  if v_actor.role='vice' and v_target.role in ('vice','veteran') then raise exception 'permission_denied'; end if;
  delete from public.office_clan_members where player_id=p_target_player_id and clan_id=v_actor.clan_id;
  perform public.office_clan_log(v_actor.clan_id,p_player_id,v_actor.username,'member-removed',
    v_target.username||' исключён из клана');
  return jsonb_build_object('ok',true,'removed_player_id',p_target_player_id);
end;
$function$;

create or replace function public.office_clan_leave(p_player_id text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_clan_id uuid;
  v_role text;
  v_username text;
  v_successor text;
begin
  select clan_id,role,username into v_clan_id,v_role,v_username
    from public.office_clan_members where player_id=p_player_id for update;
  if not found then raise exception 'not_member'; end if;
  perform public.office_clan_log(v_clan_id,p_player_id,v_username,'leave',v_username||' покинул клан');
  if v_role='president' then
    select player_id into v_successor from public.office_clan_members
      where clan_id=v_clan_id and player_id<>p_player_id
      order by case role when 'vice' then 0 when 'veteran' then 1 else 2 end,
        contribution_points desc,joined_at asc limit 1 for update;
    if v_successor is not null then
      update public.office_clan_members set role='president',updated_at=now() where player_id=v_successor;
    end if;
  end if;
  delete from public.office_clan_members where player_id=p_player_id;
  update public.office_clan_applications set status='withdrawn',updated_at=now()
    where player_id=p_player_id and status='pending';
  update public.office_clan_invitations set status='expired',responded_at=now()
    where target_player_id=p_player_id and status='pending';
  if not exists(select 1 from public.office_clan_members where clan_id=v_clan_id) then
    update public.office_territories set owner_clan_id=null,challenger_clan_id=null,
      attack_score=0,defense_score=0,war_started_at=null,war_ends_at=null,updated_at=now()
      where owner_clan_id=v_clan_id or challenger_clan_id=v_clan_id;
    delete from public.office_clans where id=v_clan_id;
    return jsonb_build_object('ok',true,'clan_id',v_clan_id,'disbanded',true);
  end if;
  update public.office_territories set challenger_clan_id=null,attack_score=0,defense_score=0,
    war_started_at=null,war_ends_at=null,updated_at=now()
    where challenger_clan_id=v_clan_id;
  return jsonb_build_object('ok',true,'clan_id',v_clan_id,'disbanded',false);
end;
$function$;

create or replace function public.office_clan_send_message(p_player_id text,p_message text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_clan_id uuid;
  v_username text;
  v_message text;
begin
  select clan_id,username into v_clan_id,v_username
    from public.office_clan_members where player_id=p_player_id for update;
  if not found then raise exception 'not_member'; end if;
  v_message:=pg_catalog.left(pg_catalog.btrim(pg_catalog.regexp_replace(coalesce(p_message,''),'[[:cntrl:]]',' ','g')),180);
  if v_message='' then raise exception 'empty_message'; end if;
  if exists(select 1 from public.office_clan_messages
    where player_id=p_player_id and created_at>now()-interval '900 milliseconds') then
    raise exception 'chat_rate_limited';
  end if;
  insert into public.office_clan_messages(clan_id,player_id,username,message)
    values(v_clan_id,p_player_id,v_username,v_message);
  perform public.office_clan_log(v_clan_id,p_player_id,v_username,'chat',v_username||': '||v_message);
  return jsonb_build_object('ok',true);
end;
$function$;

create or replace function public.office_clan_contribute(p_player_id text,p_territory_id text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_clan_id uuid;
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
  update public.office_territories set challenger_clan_id=null,attack_score=0,defense_score=0,
    war_started_at=null,war_ends_at=null
    where id=p_territory_id and war_ends_at is not null and war_ends_at<=now();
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
  v_target:=100+v_territory.base_defense*2;
  if v_action='attack' and v_territory.attack_score>=v_target+v_territory.defense_score then
    v_old_owner:=v_territory.owner_clan_id;
    update public.office_territories set owner_clan_id=v_member.clan_id,challenger_clan_id=null,
      attack_score=0,defense_score=0,war_started_at=null,war_ends_at=null,updated_at=now()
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

-- All SECURITY DEFINER RPCs are callable only from the verified Edge Function
-- using the service_role key. Browser roles never get direct table or RPC access.
revoke all on function public.office_clan_level_for_xp(bigint) from public,anon,authenticated;
revoke all on function public.office_clan_log(uuid,text,text,text,text,jsonb) from public,anon,authenticated;
revoke all on function public.office_clan_create_v2(text,text,text,text,text,text,integer,bigint,text,text) from public,anon,authenticated;
revoke all on function public.office_clan_join(text,text,uuid) from public,anon,authenticated;
revoke all on function public.office_clan_request_join(text,text,uuid) from public,anon,authenticated;
revoke all on function public.office_clan_invite(text,text) from public,anon,authenticated;
revoke all on function public.office_clan_respond_invitation(text,uuid,boolean) from public,anon,authenticated;
revoke all on function public.office_clan_review_application(text,uuid,text) from public,anon,authenticated;
revoke all on function public.office_clan_update_settings(text,text,text,integer,bigint,integer,text,text) from public,anon,authenticated;
revoke all on function public.office_clan_donate(text,bigint) from public,anon,authenticated;
revoke all on function public.office_clan_set_role(text,text,text) from public,anon,authenticated;
revoke all on function public.office_clan_transfer_leadership(text,text) from public,anon,authenticated;
revoke all on function public.office_clan_remove_member(text,text) from public,anon,authenticated;
revoke all on function public.office_clan_leave(text) from public,anon,authenticated;
revoke all on function public.office_clan_send_message(text,text) from public,anon,authenticated;
revoke all on function public.office_clan_contribute(text,text) from public,anon,authenticated;

grant execute on function public.office_clan_level_for_xp(bigint) to service_role;
grant execute on function public.office_clan_log(uuid,text,text,text,text,jsonb) to service_role;
grant execute on function public.office_clan_create_v2(text,text,text,text,text,text,integer,bigint,text,text) to service_role;
grant execute on function public.office_clan_join(text,text,uuid) to service_role;
grant execute on function public.office_clan_request_join(text,text,uuid) to service_role;
grant execute on function public.office_clan_invite(text,text) to service_role;
grant execute on function public.office_clan_respond_invitation(text,uuid,boolean) to service_role;
grant execute on function public.office_clan_review_application(text,uuid,text) to service_role;
grant execute on function public.office_clan_update_settings(text,text,text,integer,bigint,integer,text,text) to service_role;
grant execute on function public.office_clan_donate(text,bigint) to service_role;
grant execute on function public.office_clan_set_role(text,text,text) to service_role;
grant execute on function public.office_clan_transfer_leadership(text,text) to service_role;
grant execute on function public.office_clan_remove_member(text,text) to service_role;
grant execute on function public.office_clan_leave(text) to service_role;
grant execute on function public.office_clan_send_message(text,text) to service_role;
grant execute on function public.office_clan_contribute(text,text) to service_role;
