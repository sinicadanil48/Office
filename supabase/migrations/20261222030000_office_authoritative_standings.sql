-- Only the Office Edge Function may query the standings for its verified Telegram user.
-- Return the selected table (50 public summary rows) and the caller's exact place.
create function public.office_company_standings(p_uid text, p_mode text)
returns jsonb language sql stable security invoker set search_path = '' as $$
 with eligible as materialized (
  select p.id, p.username, p.income, p.prestige, p.mode, p.updated_at,
    case p_mode
     when 'league' then coalesce(b.rating, 0)::numeric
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
$$;
revoke all on function public.office_company_standings(text,text) from public,anon,authenticated;
grant execute on function public.office_company_standings(text,text) to service_role;
