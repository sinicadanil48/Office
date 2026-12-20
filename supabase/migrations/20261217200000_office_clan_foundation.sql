-- Bootstrap dependencies of 20261217205222 on empty projects. Production
-- already has the foundation. Never recreate, reseed or reset existing clans.
do $setup$
begin
 if to_regclass('public.office_clans') is not null then return; end if;
 create table public.office_clans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 36),
  tag text not null unique check (tag ~ '^[A-Z0-9]{2,5}$'),
  color text not null default '#c69b58' check (color ~ '^#[0-9a-fA-F]{6}$'),
  emblem text not null default '◈', min_elo integer not null default 1000 check (min_elo between 0 and 5000),
  created_by text references public.players on delete set null,
  treasury bigint not null default 0 check (treasury>=0), xp bigint not null default 0 check (xp>=0),
  level integer not null default 1 check (level between 1 and 10),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
 );
 create table public.office_clan_members (
  player_id text primary key references public.players on delete cascade,
  clan_id uuid not null references public.office_clans on delete cascade,
  username text not null, role text not null default 'member', elo integer not null default 1000,
  contribution_points bigint not null default 0, contribution_battles integer not null default 0,
  contribution_wins integer not null default 0, last_battle_count integer not null default 0,
  last_win_count integer not null default 0, last_contribution_at timestamptz,
  joined_at timestamptz not null default now(), updated_at timestamptz not null default now()
 );
 create table public.office_clan_messages (
  id bigint generated always as identity primary key,
  clan_id uuid not null references public.office_clans on delete cascade,
  player_id text not null references public.players on delete cascade,
  username text not null, message text not null check (char_length(message) between 1 and 180),
  created_at timestamptz not null default now()
 );
 create table public.office_territories (
  id text primary key, name text not null, short_name text not null, icon text not null,
  base_defense int not null default 25 check (base_defense between 0 and 100),
  owner_clan_id uuid references public.office_clans on delete set null,
  challenger_clan_id uuid references public.office_clans on delete set null,
  attack_score integer not null default 0 check (attack_score>=0),
  defense_score integer not null default 0 check (defense_score>=0),
  war_started_at timestamptz, war_ends_at timestamptz, bonus_title text not null,
  bonus_description text not null, bonus jsonb not null default '{}', updated_at timestamptz not null default now()
 );
 create table public.office_clan_contributions (
  id bigint generated always as identity primary key,
  territory_id text not null references public.office_territories on delete cascade,
  clan_id uuid not null references public.office_clans on delete cascade,
  player_id text not null references public.players on delete cascade,
  action text not null check (action in ('attack','defend')), points integer not null check(points>0),
  battles_delta integer not null default 0, wins_delta integer not null default 0,
  created_at timestamptz not null default now()
 );
 create index office_clan_members_clan_idx on public.office_clan_members(clan_id,contribution_points desc);
 create index office_clan_messages_clan_idx on public.office_clan_messages(clan_id,created_at desc);
 create index office_clan_contributions_player_idx on public.office_clan_contributions(player_id,created_at desc);
 create index office_clan_contributions_territory_idx on public.office_clan_contributions(territory_id,created_at desc);
 alter table public.office_clans enable row level security;
 alter table public.office_clan_members enable row level security;
 alter table public.office_clan_messages enable row level security;
 alter table public.office_territories enable row level security;
 alter table public.office_clan_contributions enable row level security;
 revoke all on public.office_clans, public.office_clan_members, public.office_clan_messages,
  public.office_territories, public.office_clan_contributions from public,anon,authenticated;
 grant select on public.office_clans, public.office_clan_members, public.office_clan_messages,
  public.office_territories, public.office_clan_contributions to service_role;
 grant update on public.office_clan_members,public.office_territories to service_role;

 create function public.office_player_has_floor_one(p_player_id text)
 returns boolean language sql stable security definer set search_path='' as $fn$
  select exists (
   select 1 from public.players p cross join lateral jsonb_array_elements(
     case when jsonb_typeof(p.layout)='array' then p.layout else '[]' end
   ) meta
   where p.id=p_player_id and meta->>'type'='__meta' and (
    case when jsonb_typeof(meta->'floorLayouts'->'1')='array'
     then jsonb_array_length(meta->'floorLayouts'->'1')>0 else false end
    or exists (
     select 1 from jsonb_array_elements(
       case when jsonb_typeof(meta->'buildingFloors')='array' then meta->'buildingFloors' else '[]' end
     ) f where f->>'id'='1' and (f->>'built'='true' or
      case when f->>'createdAt' ~ '^[0-9]+([.][0-9]+)?$' then (f->>'createdAt')::numeric>0 else false end)
    )
   )
  )
 $fn$;
 revoke all on function public.office_player_has_floor_one(text) from public,anon,authenticated;
 grant execute on function public.office_player_has_floor_one(text) to service_role;
end $setup$;
