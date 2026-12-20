begin;
set local plpgsql.check_asserts=on;
do $$
declare tester bigint:=9223372036854775702;
 first_expiry timestamptz;
 card_no bigint;
 invoice_id uuid;
begin
 assert not has_function_privilege('authenticated','public.office_board_trial_control(bigint,text)','execute');
 assert not has_function_privilege('anon','public.office_board_trial_control(bigint,text)','execute');
 assert has_function_privilege('service_role','public.office_board_trial_control(bigint,text)','execute');

 update office_ads.config set board_tester=tester;
 assert public.office_board_trial_control(tester-1,'enable')='forbidden';
 assert public.office_board_trial_control(tester,'bad')='forbidden';
 assert public.office_board_trial_control(tester,'status')='off';
 assert public.office_board_trial_control(tester,'disable')='off';
 assert not exists(select 1 from office_ads.players where uid=tester);

 assert public.office_board_trial_control(tester,'enable')='trial';
 select board_number,board_pass_until into card_no,first_expiry from office_ads.players where uid=tester;
 assert public.office_board_trial_control(tester,'enable')='trial';
 assert public.office_board_trial_control(tester,'status')='trial';
 assert first_expiry>now() and card_no is not null;
 assert public.office_board_trial_control(tester,'disable')='off';
 assert not exists(select from office_ads.players where uid=tester and board_pass_until>now());
 assert not exists(select from office_ads.invoices where uid=tester);
 assert public.office_board_trial_control(tester,'enable')='trial';
 assert exists(select from office_ads.players where uid=tester and board_number=card_no and board_pass_until>now());

 -- A real paid extension must remain active and unchanged.
 invoice_id := (public.office_board_payment(tester,'invoice',250)->>'id')::uuid;
 assert (public.office_board_payment(tester,'paid',250,invoice_id,'toggle-fixture-paid')->>'ok')::boolean;
 select board_pass_until into first_expiry from office_ads.players where uid=tester;
 assert public.office_board_trial_control(tester,'status')='member';
 assert public.office_board_trial_control(tester,'disable')='member';
 assert public.office_board_trial_control(tester,'enable')='member';
 assert exists(select from office_ads.players where uid=tester and board_pass_until=first_expiry);
 update office_ads.config set board_tester=null;
 assert public.office_board_trial_control(tester,'disable')='forbidden';
end $$;
select 'passed' as checks;
rollback;
