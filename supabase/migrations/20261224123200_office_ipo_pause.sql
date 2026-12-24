begin;
-- Temporary maintenance guard; both legacy and Atlas current main saves call the
-- same locked writer below. No row, balances, economy or existing IPO is changed.
-- Use NULL for an invalid legacy value rather than treating it as proof of a new
-- IPO. A missing meta/value is the normal fresh-game default (zero).
create function public.office_ipo_pause_has_new_cycle(p_previous jsonb,p_next jsonb)
returns boolean language sql immutable set search_path='' as $$
  with layouts(is_next,layout) as (values(false,p_previous),(true,p_next)),
  marks as (
    select is_next,
      case when meta.v is null or meta.v#>>'{endgame,ipo,cycles}' is null then 0::numeric
        when meta.v#>>'{endgame,ipo,cycles}' ~ '^[0-9]{1,15}([.][0-9]{1,6})?$' then (meta.v#>>'{endgame,ipo,cycles}')::numeric end as cycles,
      case when meta.v is null or meta.v#>>'{endgame,ipo,lastIpoAt}' is null then 0::numeric
        when meta.v#>>'{endgame,ipo,lastIpoAt}' ~ '^[0-9]{1,15}([.][0-9]{1,6})?$' then (meta.v#>>'{endgame,ipo,lastIpoAt}')::numeric end as last_at
    from layouts left join lateral (
      select v from jsonb_array_elements(case when jsonb_typeof(layout)='array' then layout else '[]'::jsonb end) with ordinality as a(v,n)
      where v->>'type'='__meta' order by n limit 1
    ) meta on true
  )
  select coalesce(n.cycles>o.cycles,false) or coalesce(n.last_at>o.last_at,false)
  from marks o cross join marks n where not o.is_next and n.is_next;
$$;
revoke all on function public.office_ipo_pause_has_new_cycle(jsonb,jsonb) from public, anon, authenticated, service_role;

create or replace function public.office_save_investigation_legacy_impl(p_uid text,p_player jsonb,p_save_epoch integer default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_player public.players%rowtype;
  v_exists boolean;
  v_epoch integer;
  v_layout jsonb;
  v_ok boolean := false;
begin
  if p_uid is null or p_player->>'id' is distinct from p_uid or jsonb_typeof(p_player->'layout') is distinct from 'array'
  then raise exception using errcode='22023',message='invalid normalized Office player';
  end if;
  if jsonb_array_length(p_player->'layout')>8000 then raise exception using errcode='22023',message='Office layout too large'; end if;

  perform pg_advisory_xact_lock(hashtextextended('office.investigation:' || p_uid,0));
  select * into v_player from public.players where id=p_uid for update;
  v_exists := found;
  v_epoch := coalesce(v_player.office_wallet_epoch,0);

  if coalesce(p_save_epoch,0)=v_epoch then
    -- Old cached Mini Apps still send ordinary saves after locally performing IPO.
    -- Reject only a newer IPO cycle or last-IPO timestamp before touching any row.
    if public.office_ipo_pause_has_new_cycle(v_player.layout,p_player->'layout') then
      return jsonb_build_object('ok',false,'reason','ipo-paused','saveEpoch',v_epoch);
    end if;
    select coalesce(jsonb_agg(case when v->>'type'='__meta' then v-'investigationBranch' else v end order by n),'[]'::jsonb)
      into v_layout from jsonb_array_elements(p_player->'layout') with ordinality as a(v,n);
    perform set_config('office.investigation_save_epoch',v_epoch::text,true);
    if v_exists then
      update public.players set username=p_player->>'username',balance=(p_player->>'balance')::numeric,
        income=(p_player->>'income')::numeric,prestige=(p_player->>'prestige')::numeric,
        mode=p_player->>'mode',layout=v_layout,updated_at=clock_timestamp()
      where id=p_uid returning * into v_player;
    else
      insert into public.players(id,username,balance,income,prestige,mode,layout,updated_at)
      values(p_uid,p_player->>'username',(p_player->>'balance')::numeric,(p_player->>'income')::numeric,
        (p_player->>'prestige')::numeric,p_player->>'mode',v_layout,clock_timestamp())
      on conflict (id) do nothing returning * into v_player;
    end if;
    v_ok := found;
    perform set_config('office.investigation_save_epoch','',true);
  end if;

  return jsonb_build_object('ok',v_ok,'reason',case when not v_ok then 'stale-wallet' end,
    'saveEpoch',v_epoch,'player',case when v_player.id is not null then jsonb_build_object('id',v_player.id,'username',v_player.username,'balance',v_player.balance,
      'income',v_player.income,'prestige',v_player.prestige,'mode',v_player.mode,
      'layout',v_player.layout,'updated_at',v_player.updated_at) end);
end;
$$;

commit;
