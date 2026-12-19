-- Keep the existing callback key, enablement, player limits and rewards.
alter table office_ads.config alter column block set default '66572';
update office_ads.config set block='66572' where singleton and block='66555';
