BEGIN;
-- No player records or wallet data are written by this migration. An operator
-- may create a notice only within an explicitly authorized recovery transaction.
CREATE TABLE office_private.player_support_notices (
  notice_id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  player_id text NOT NULL CHECK (pg_catalog.length(player_id) BETWEEN 1 AND 128),
  kind text NOT NULL DEFAULT 'ipo-restoration-v1' CHECK (kind = 'ipo-restoration-v1'),
  amount bigint NOT NULL CHECK (amount BETWEEN 1 AND 9000000000000000),
  restored_floors integer NOT NULL CHECK (restored_floors BETWEEN 1 AND 5),
  properties_retained boolean NOT NULL,
  restored_save_epoch integer NOT NULL CHECK (restored_save_epoch > 0),
  issued_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  seen_at timestamptz,
  UNIQUE (player_id, kind),
  CHECK (seen_at IS NULL OR seen_at >= issued_at)
);
ALTER TABLE office_private.player_support_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE office_private.player_support_notices FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE (seen_at) ON TABLE office_private.player_support_notices TO service_role;
CREATE POLICY support_notice_read ON office_private.player_support_notices FOR SELECT TO service_role USING (true);
CREATE POLICY support_notice_ack ON office_private.player_support_notices FOR UPDATE TO service_role USING (true) WITH CHECK (true);

-- Restricted invoker functions. The Edge derives p_uid exclusively from verified
-- Telegram initData. Client epoch is a freshness gate, never authorization.
CREATE FUNCTION public.office_support_notice_pending(p_uid text, p_client_epoch integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
 SELECT pg_catalog.jsonb_build_object('notice', (
  SELECT pg_catalog.jsonb_build_object('id', n.notice_id, 'kind', n.kind,
    'amount', n.amount, 'floors', n.restored_floors, 'propertiesRetained', n.properties_retained)
  FROM office_private.player_support_notices n
  WHERE n.player_id = p_uid AND n.seen_at IS NULL AND p_client_epoch >= n.restored_save_epoch
  LIMIT 1
 ))
$$;
CREATE FUNCTION public.office_support_notice_seen(p_uid text, p_notice_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
 UPDATE office_private.player_support_notices n SET seen_at = greatest(pg_catalog.now(), n.issued_at)
 WHERE n.player_id=p_uid AND n.notice_id=p_notice_id AND n.seen_at IS NULL;
 RETURN EXISTS(SELECT 1 FROM office_private.player_support_notices n WHERE n.player_id=p_uid AND n.notice_id=p_notice_id AND n.seen_at IS NOT NULL);
END
$$;
REVOKE ALL ON FUNCTION public.office_support_notice_pending(text,integer), public.office_support_notice_seen(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.office_support_notice_pending(text,integer), public.office_support_notice_seen(text,uuid) TO service_role;
COMMIT;
