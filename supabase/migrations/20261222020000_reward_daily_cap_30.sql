create or replace function public.office_ads_action(p_uid bigint,p_action text,p_block text,
 p_placement text default '',p_id uuid default null,p_token text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 cfg office_ads.config;
 player office_ads.players;
 v office_ads.views;
 used int;
 daily_cap constant integer := 30;
 outcome text := 'ok';
 retry timestamptz;
begin
 select * into cfg from office_ads.config;
 if p_uid is null or p_uid<=0 or p_block is distinct from cfg.block or (not cfg.enabled and p_action<>'status') then
  return '{"status":"disabled"}';
 end if;
 if p_action='callback' and p_token is distinct from cfg.token then return '{"status":"denied"}'; end if;
 insert into office_ads.players(uid) values(p_uid) on conflict do nothing;
 select * into player from office_ads.players where uid=p_uid for update;
 -- A callback may arrive just before the SDK rejects. Cancel only unclaimed
 -- views under the same player lock, before calculating both quota and retry.
 if p_action='cancel' then
  update office_ads.views set cancelled=true where uid=p_uid and id=p_id and claimed is null;
 end if;
 select count(*),max(confirmed)+interval '45 seconds' into used,retry from office_ads.views
  where uid=p_uid and not cancelled and confirmed>now()-interval '24 hours';
 if p_action='begin' then
  if p_placement is null or p_placement not in ('offline','turbo','profit','vip','gap','repair') then outcome:='invalid';
  elsif used>=daily_cap then outcome:='limit';
  elsif retry>now() or player.last_start>now()-interval '15 seconds'
   or (p_placement='turbo' and player.turbo_until>now())
   or (p_placement='profit' and player.profit_until>now())
 then outcome:='cooldown';
  elsif exists(select 1 from office_ads.views where uid=p_uid and not cancelled and claimed is null and started>now()-interval '4 minutes') then outcome:='busy';
  else
   update office_ads.players set last_start=now() where uid=p_uid;
   insert into office_ads.views(uid,placement) values(p_uid,p_placement) returning * into v;
   -- Keep the player lock and use exactly the same claim path and rolling quota.
   if player.board_pass_until>now() then
    update office_ads.views set confirmed=now() where id=v.id;
    return public.office_ads_action(p_uid,'claim',p_block,p_placement,v.id);
   end if;
  end if;
 elsif p_action='callback' then
  if used>=daily_cap then return '{"status":"limit"}'; end if;
  update office_ads.views set confirmed=now() where uid=p_uid and not cancelled and confirmed is null
   and started>now()-interval '4 minutes';
  return '{"status":"ok"}';

 elsif p_action='claim' then
  select * into v from office_ads.views where id=p_id and uid=p_uid and not cancelled
   and placement=p_placement and started>now()-interval '4 minutes';
  if not found or v.claimed is not null then outcome:='invalid';
  elsif v.confirmed is null then outcome:='waiting';
  else
   update office_ads.views set claimed=now() where id=v.id;
   update office_ads.players set
    turbo_until=case when v.placement='turbo' then now()+interval '60 seconds' else turbo_until end,
    profit_until=case when v.placement='profit' then now()+interval '300 seconds' else profit_until end
    where uid=p_uid returning * into player;
   outcome:='granted';
  end if;
 elsif p_action not in ('status','cancel') then outcome:='invalid';
 end if;
 return jsonb_build_object('status',outcome,'id',v.id,'placement',v.placement,
  'boardUntil',player.board_pass_until,'joined',player.board_joined_at,'number',player.board_number,
  'enabled',cfg.enabled,'remaining',greatest(0,daily_cap-used),'now',now(),'retry',retry,
  'turbo',player.turbo_until,'profit',player.profit_until);
end $$;
revoke all on function public.office_ads_action(bigint,text,text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.office_ads_action(bigint,text,text,text,uuid,text) to service_role;
