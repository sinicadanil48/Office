-- Additive release audience snapshot: only player IDs already present when this
-- migration is applied can receive the automatic announcement. No balances,
-- saves, flags, access/enrollment or property rows are read or modified.
begin;
create table public.office_hospitality_release_notices (
 player_id text not null references public.players(id) on delete cascade,
 release_version text not null check (release_version='hospitality-release-v1'),
 token uuid not null default gen_random_uuid(),
 reservation_expires_at timestamptz not null default '-infinity'::timestamptz,
 seen_at timestamptz,
 primary key(player_id,release_version)
);
alter table public.office_hospitality_release_notices enable row level security;
revoke all on public.office_hospitality_release_notices from public,anon,authenticated,service_role;
insert into public.office_hospitality_release_notices(player_id,release_version)
select id,'hospitality-release-v1' from public.players
where id ~ '^[1-9][0-9]{0,20}$'
on conflict do nothing;

create function public.office_hospitality_release_claim(p_uid text,p_version text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_notice public.office_hospitality_release_notices%rowtype;
        v_now timestamptz:=clock_timestamp(); v_token uuid;
begin
 if p_version is distinct from 'hospitality-release-v1' then return jsonb_build_object('status','disabled');end if;
 -- News for public rollout, regardless of whether the player already owns
 -- a deed or has adopted the protected property wallet.
 perform 1 from public.office_hospitality_pilot_config
 where singleton and enabled and public_enabled and atlas_enabled and portfolio_v2_enabled for share;
 if not found then return jsonb_build_object('status','disabled');end if;
 select * into v_notice from public.office_hospitality_release_notices
 where player_id=p_uid and release_version=p_version for update;
 -- No INSERT here: a genuinely new account is permanently outside this audience.
 if not found then return jsonb_build_object('status','ineligible');end if;
 if v_notice.seen_at is not null then return jsonb_build_object('status','seen');end if;
 v_now:=clock_timestamp();
 if v_notice.reservation_expires_at>v_now then return jsonb_build_object('status','busy');end if;
 update public.office_hospitality_release_notices
 set token=gen_random_uuid(),reservation_expires_at=v_now+interval '60 seconds'
 where player_id=p_uid and release_version=p_version returning token into v_token;
 return jsonb_build_object('status','reserved','token',v_token);
end;$$;

create function public.office_hospitality_release_seen(p_uid text,p_version text,p_token uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_version is distinct from 'hospitality-release-v1' or p_token is null then return false;end if;
 -- A receipt for an already displayed notice can be acknowledged even if
 -- the rollout was disabled while the response was in flight.
 update public.office_hospitality_release_notices
 set seen_at=coalesce(seen_at,clock_timestamp())
 where player_id=p_uid and release_version=p_version and token=p_token;
 return found;
end;$$;
revoke all on function public.office_hospitality_release_claim(text,text),public.office_hospitality_release_seen(text,text,uuid) from public,anon,authenticated,service_role;
grant execute on function public.office_hospitality_release_claim(text,text),public.office_hospitality_release_seen(text,text,uuid) to service_role;
notify pgrst,'reload schema';
commit;
