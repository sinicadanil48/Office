-- Owner-only version gate: old clients keep their existing economy until rollout.
-- New clients and old clients can never transact using mismatched tariffs.
alter table public.office_hospitality_pilot_config
 add column portfolio_v2_enabled boolean not null default false;
