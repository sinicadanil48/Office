-- DRAFT ONLY: apply to an isolated database, not the live project.
-- Telegram's documented 52-bit IDs are below this reserved web-only range.
-- The canonical ID of a linked Telegram account is unchanged.
create schema if not exists office_private;
create sequence office_private.browser_player_seq as bigint minvalue 5000000000000000 maxvalue 5999999999999999 start 5000000000000000 no cycle;
create table office_private.browser_identities (
  auth_user_id uuid primary key references auth.users(id) on delete restrict,
  player_id text not null unique check (player_id ~ '^[1-9][0-9]{0,15}$'),
  username text not null check (length(username) between 1 and 48),
  linked_telegram boolean not null default false,
  created_at timestamptz not null default now(),
  check ((linked_telegram and player_id::bigint < 4503599627370496) or
         (not linked_telegram and player_id::bigint between 5000000000000000 and 5999999999999999))
);
create table office_private.browser_link_requests (
  token_hash text primary key check(token_hash ~ '^[0-9a-f]{64}$'),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index browser_link_auth_idx on office_private.browser_link_requests(auth_user_id);
alter table office_private.browser_identities enable row level security;
alter table office_private.browser_link_requests enable row level security;
revoke all on office_private.browser_identities,office_private.browser_link_requests from public,anon,authenticated;
revoke all on sequence office_private.browser_player_seq from public,anon,authenticated;
grant usage on schema office_private to service_role;
grant select,insert,update,delete on office_private.browser_identities,office_private.browser_link_requests to service_role;
grant usage,select on sequence office_private.browser_player_seq to service_role;

-- All functions SECURITY INVOKER, callable exclusively by the service-role Edge client.
create function public.office_browser_identity(p_auth_user uuid,p_allocate boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare existing office_private.browser_identities%rowtype; new_id text;
begin
  if p_auth_user is null then raise exception 'authentication required'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('office.browser:'||p_auth_user::text,0));
  select * into existing from office_private.browser_identities where auth_user_id=p_auth_user;
  if not found and p_allocate then
    new_id:=pg_catalog.nextval('office_private.browser_player_seq'::regclass)::text;
    insert into office_private.browser_identities(auth_user_id,player_id,username)
    values(p_auth_user,new_id,'Director '||pg_catalog.right(new_id,6)) returning * into existing;
  end if;
  if existing.player_id is null then return null;end if;
  return pg_catalog.jsonb_build_object('id',existing.player_id,'username',existing.username,'linkedTelegram',existing.linked_telegram);
end; $$;

create function public.office_browser_link_start(p_auth_user uuid,p_hash text)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('office.browser:'||p_auth_user::text,0));
  if exists(select 1 from office_private.browser_identities where auth_user_id=p_auth_user) then return '{"ok":false,"reason":"account-already-started"}'::jsonb;end if;
  delete from office_private.browser_link_requests where auth_user_id=p_auth_user or expires_at<=pg_catalog.now();
  insert into office_private.browser_link_requests(token_hash,auth_user_id,expires_at) values(p_hash,p_auth_user,pg_catalog.now()+interval '10 minutes');
  return '{"ok":true}'::jsonb;
end; $$;

create function public.office_browser_link_claim(p_hash text,p_tg_player text,p_name text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare target uuid; request office_private.browser_link_requests%rowtype;
begin
  if p_tg_player !~ '^[1-9][0-9]{0,15}$' or p_tg_player::bigint>=4503599627370496 then return '{"ok":false,"reason":"invalid-telegram"}'::jsonb;end if;
  select auth_user_id into target from office_private.browser_link_requests where token_hash=p_hash and expires_at>pg_catalog.now();
  if target is null then return '{"ok":false,"reason":"expired"}'::jsonb; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('office.browser:'||target::text,0));
  select * into request from office_private.browser_link_requests where token_hash=p_hash and auth_user_id=target and expires_at>pg_catalog.now() for update;
  if not found then return '{"ok":false,"reason":"expired"}'::jsonb; end if;
  if exists(select 1 from office_private.browser_identities where auth_user_id=target) then return '{"ok":false,"reason":"account-already-started"}'::jsonb;end if;
  -- An account may be linked once; preserve all game rows and never merge wallets implicitly.
  insert into office_private.browser_identities(auth_user_id,player_id,username,linked_telegram)
  values(target,p_tg_player,pg_catalog.left(coalesce(nullif(p_name,''),'Director'),48),true)
  on conflict do nothing;
  if not found then return '{"ok":false,"reason":"telegram-already-linked"}'::jsonb;end if;
  delete from office_private.browser_link_requests where auth_user_id=target;
  return '{"ok":true}'::jsonb;
end; $$;
revoke all on function public.office_browser_identity(uuid,boolean),public.office_browser_link_start(uuid,text),public.office_browser_link_claim(text,text,text) from public,anon,authenticated;
grant execute on function public.office_browser_identity(uuid,boolean),public.office_browser_link_start(uuid,text),public.office_browser_link_claim(text,text,text) to service_role;
