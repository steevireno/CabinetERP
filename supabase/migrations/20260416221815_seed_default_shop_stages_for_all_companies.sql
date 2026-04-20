/*
  # Seed default shop stages for all companies

  ## Summary
  Ensures every company — existing and future — automatically gets the six
  standard production stages when they first use the Shop Floor.

  ## Changes

  ### Function: seed_default_shop_stages(company_uuid uuid)
  - Inserts the six default stages for a given company if they have none yet.
  - Uses INSERT ... ON CONFLICT DO NOTHING so it is safe to call repeatedly.

  ### Trigger: trg_seed_shop_stages_on_company_insert
  - Fires AFTER INSERT on the companies table.
  - Calls seed_default_shop_stages() so every brand-new company starts with
    the full set of stages immediately.

  ### Back-fill for existing companies
  - Calls seed_default_shop_stages() for every existing company that
    currently has zero shop_stages rows.
*/

CREATE OR REPLACE FUNCTION seed_default_shop_stages(company_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM shop_stages WHERE company_id = company_uuid
  ) THEN
    INSERT INTO shop_stages (company_id, name, color, sort_order, is_active)
    VALUES
      (company_uuid, 'Cut List',           '#3b82f6', 0, true),
      (company_uuid, 'CNC / Machining',    '#6366f1', 1, true),
      (company_uuid, 'Assembly',           '#f59e0b', 2, true),
      (company_uuid, 'Finishing',          '#10b981', 3, true),
      (company_uuid, 'Quality Check',      '#ec4899', 4, true),
      (company_uuid, 'Delivery / Install', '#06b6d4', 5, true)
    ON CONFLICT (company_id, name) DO NOTHING;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION trg_fn_seed_shop_stages_on_company()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM seed_default_shop_stages(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_seed_shop_stages_on_company_insert ON companies;

CREATE TRIGGER trg_seed_shop_stages_on_company_insert
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION trg_fn_seed_shop_stages_on_company();

DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT id FROM companies
    WHERE id NOT IN (SELECT DISTINCT company_id FROM shop_stages)
  LOOP
    PERFORM seed_default_shop_stages(rec.id);
  END LOOP;
END;
$$;
