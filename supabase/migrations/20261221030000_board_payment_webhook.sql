-- Generate inside Postgres. Never send this value to the game or include it in a migration.
do $$
begin
 if not exists(select 1 from vault.secrets where name='BOARD_WEBHOOK_SECRET') then
  perform vault.create_secret(replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
   'BOARD_WEBHOOK_SECRET','Telegram webhook for smart-handler and Board Pass');
 end if;
end $$;
create function public.office_board_webhook_key()
returns text language sql security definer stable set search_path='' as $$
 select decrypted_secret from vault.decrypted_secrets where name='BOARD_WEBHOOK_SECRET'
$$;
revoke all on function public.office_board_webhook_key() from public,anon,authenticated;
grant execute on function public.office_board_webhook_key() to service_role;

alter table office_ads.config add column board_payments_ready boolean not null default false;
create function public.office_board_payments_ready()
returns boolean language sql security definer stable set search_path='' as $$
 select board_payments_ready from office_ads.config where singleton
$$;
revoke all on function public.office_board_payments_ready() from public,anon,authenticated;
grant execute on function public.office_board_payments_ready() to service_role;
