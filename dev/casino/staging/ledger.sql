-- Local isolated accounting fixture. Do not apply to a production project.
create schema office_casino_stage;
revoke all on schema office_casino_stage from public;

create table office_casino_stage.wallets (
  player_id text primary key,
  balance integer not null check (balance between 0 and 1000000000),
  revision integer not null default 0 check (revision >= 0),
  casino_owned boolean not null default false
);
create table office_casino_stage.venues (
  player_id text primary key references office_casino_stage.wallets(player_id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object')
);
create table office_casino_stage.office_items (
  player_id text not null references office_casino_stage.wallets(player_id) on delete cascade,
  item text not null,
  quantity integer not null check (quantity > 0),
  primary key (player_id, item)
);
create table office_casino_stage.receipts (
  player_id text not null references office_casino_stage.wallets(player_id) on delete cascade,
  request_id text not null check (length(request_id) between 1 and 88),
  intent jsonb not null check (jsonb_typeof(intent) = 'object'),
  result jsonb not null check (jsonb_typeof(result) = 'object'),
  primary key (player_id, request_id)
);
revoke all on all tables in schema office_casino_stage from public;
