begin;
update office_ads.config set enabled=true;
set local plpgsql.check_asserts = on;
do $$declare a jsonb; u bigint:=9223372036854775806; k text; id uuid; begin
 assert public.office_ads_action(u,'status','66555')->>'status'='disabled';
 select token into k from office_ads.config;
 a:=public.office_ads_action(u,'begin','66572','vip');
 id:=(a->>'id')::uuid;
 perform public.office_ads_action(u,'callback','66572','',null,k);
 a:=public.office_ads_action(u,'cancel','66572','vip',id);
 assert (a->>'remaining')::int = 30 and a->>'retry' is null;
 assert public.office_ads_action(u,'claim','66572','vip',id)->>'status'='invalid';
 update office_ads.players set last_start=null where uid=u;
 for i in 1..30 loop
 a:=public.office_ads_action(u,'begin','66572','vip');
 assert a->>'status'='ok',a::text;
 id:=(a->>'id')::uuid;
 assert public.office_ads_action(u,'callback','66572','',null,'bad')->>'status'='denied';
 assert public.office_ads_action(u,'claim','66572','vip',id)->>'status'='waiting';
 perform public.office_ads_action(u,'callback','66572','',null,k);
 perform public.office_ads_action(u,'callback','66572','',null,k);
 assert public.office_ads_action(u,'claim','66572','vip',id)->>'status'='granted';
 assert public.office_ads_action(u,'claim','66572','vip',id)->>'status'='invalid';
 assert (public.office_ads_action(u,'cancel','66572','vip',id)->>'remaining')::int=30-i;
 update office_ads.views set confirmed=now()-interval '2 minutes' where uid=u;
 update office_ads.players set last_start=null where uid=u;
 end loop;
 a:=public.office_ads_action(u,'begin','66572','turbo');
 assert a->>'status'='limit' and (a->>'remaining')::int=0;
 -- Aging one qualifying view out of the rolling window reopens one spot.
 update office_ads.views as aged set confirmed=now()-interval '24 hours 1 second'
 where aged.id=(select v.id from office_ads.views v where v.uid=u and v.claimed is not null order by v.id limit 1);
 assert (public.office_ads_action(u,'status','66572')->>'remaining')::int=1;
 assert public.office_ads_action(u,'begin','66572','turbo')->>'status'='ok';
end $$;
select 'passed' as checks;
rollback;
