begin;
update office_ads.config set enabled=true;
set local plpgsql.check_asserts = on;
do $$declare a jsonb; u bigint:=9223372036854775806; k text; id uuid; begin
 assert public.office_ads_action(u,'status','66555')->>'status'='disabled';
 select token into k from office_ads.config;
 for i in 1..8 loop
 a:=public.office_ads_action(u,'begin','66572','discount');
 assert a->>'status'='ok',a::text;
 id:=(a->>'id')::uuid;
 assert public.office_ads_action(u,'callback','66572','',null,'bad')->>'status'='denied';
 assert public.office_ads_action(u,'claim','66572','discount',id)->>'status'='waiting';
 perform public.office_ads_action(u,'callback','66572','',null,k);
 perform public.office_ads_action(u,'callback','66572','',null,k);
 assert public.office_ads_action(u,'claim','66572','discount',id)->>'status'='granted';
 assert public.office_ads_action(u,'claim','66572','discount',id)->>'status'='invalid';
 assert public.office_ads_action(u,'consume','66572','',id)->>'status'='spent';
 assert public.office_ads_action(u,'consume','66572','',id)->>'status'='invalid';
 update office_ads.views set confirmed=now()-interval '2 minutes' where uid=u;
 update office_ads.players set last_start=null where uid=u;
 end loop;
 assert public.office_ads_action(u,'begin','66572','turbo')->>'status'='limit';
end $$;
select 'passed' as checks;
rollback;
