create table if not exists public.players (
  id text primary key,
  username text not null default 'Директор',
  balance numeric not null default 2500,
  income numeric not null default 0,
  prestige numeric not null default 0,
  mode text not null default 'peace' check (mode in ('peace', 'compete')),
  layout jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.players
  add column if not exists username text not null default 'Директор',
  add column if not exists balance numeric not null default 2500,
  add column if not exists income numeric not null default 0,
  add column if not exists prestige numeric not null default 0,
  add column if not exists mode text not null default 'peace',
  add column if not exists layout jsonb not null default '[]'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists players_prestige_desc_idx
  on public.players (prestige desc);
create index if not exists players_mode_updated_idx
  on public.players (mode, updated_at desc);
create index if not exists players_updated_desc_idx
  on public.players (updated_at desc);

alter table public.players enable row level security;

-- Browser clients never access player rows directly. The Edge Functions validate
-- Telegram Web App initData and use the server-only service role to read/write.
revoke all on public.players from anon, authenticated;
grant select, insert, update, delete on public.players to service_role;
