/*
  # Add Log Retention Setting to Companies

  ## Summary
  Adds a `log_retention_days` column to the `companies` table so each company can
  configure how long their activity log entries are kept. A NULL value means "retain
  forever" (no expiry). A scheduled cleanup function is also provided to prune old
  entries according to each company's setting.

  ## Changes
  - `companies` table: new `log_retention_days` integer column (nullable, NULL = no end date)

  ## Security
  - No RLS changes required; existing company update policies cover this column.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'log_retention_days'
  ) THEN
    ALTER TABLE companies ADD COLUMN log_retention_days integer DEFAULT NULL;
  END IF;
END $$;

-- Cleanup function: deletes activity_log rows older than the company's retention setting.
-- Call this periodically (e.g. via pg_cron or a scheduled Edge Function).
CREATE OR REPLACE FUNCTION purge_expired_activity_logs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM activity_log al
  USING companies c
  WHERE al.company_id = c.id
    AND c.log_retention_days IS NOT NULL
    AND al.created_at < (now() - (c.log_retention_days || ' days')::interval);
END;
$$;
