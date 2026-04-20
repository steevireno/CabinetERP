/*
  # Create Activity Log System

  ## Summary
  Adds a real-time activity log that tracks meaningful events across the platform
  for all companies. Events are automatically captured via database triggers when
  records are inserted or updated in key tables.

  ## New Tables
  - `activity_log`
    - `id` (uuid, primary key)
    - `company_id` (uuid, FK to companies) — scopes each event to a company
    - `actor_id` (uuid, FK to auth.users) — who performed the action (nullable for system)
    - `entity_type` (text) — what kind of record changed (project, invoice, shop_job, etc.)
    - `entity_id` (uuid) — the id of the changed record
    - `entity_name` (text) — a human-readable label for the record
    - `action` (text) — created / updated / status_changed / etc.
    - `detail` (text) — full human-readable description
    - `meta` (jsonb) — optional extra context (old status, new status, etc.)
    - `created_at` (timestamptz)

  ## Triggers
  Trigger functions log events automatically for:
  - projects (INSERT + status UPDATE)
  - invoices (INSERT + status UPDATE)
  - purchase_orders (INSERT + status UPDATE)
  - shop_jobs (INSERT + status UPDATE)
  - takeoffs (INSERT + status UPDATE)

  ## Security
  - RLS enabled; company members can SELECT their own company's activity
  - No INSERT/UPDATE/DELETE policies for authenticated users (triggers use SECURITY DEFINER)
*/

-- -------------------------------------------------------
-- Table
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_log (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  actor_id     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  entity_type  text NOT NULL,
  entity_id    uuid,
  entity_name  text,
  action       text NOT NULL,
  detail       text NOT NULL,
  meta         jsonb DEFAULT '{}',
  created_at   timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS activity_log_company_id_created_at_idx
  ON activity_log (company_id, created_at DESC);

ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view activity log"
  ON activity_log
  FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- -------------------------------------------------------
-- Helper: log an activity row (SECURITY DEFINER so triggers can write)
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION log_activity(
  p_company_id  uuid,
  p_actor_id    uuid,
  p_entity_type text,
  p_entity_id   uuid,
  p_entity_name text,
  p_action      text,
  p_detail      text,
  p_meta        jsonb DEFAULT '{}'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO activity_log (company_id, actor_id, entity_type, entity_id, entity_name, action, detail, meta)
  VALUES (p_company_id, p_actor_id, p_entity_type, p_entity_id, p_entity_name, p_action, p_detail, p_meta);
END;
$$;

-- -------------------------------------------------------
-- Trigger: projects
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_log_project()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity(
      NEW.company_id, NEW.created_by,
      'project', NEW.id, NEW.name,
      'created',
      'Project "' || NEW.name || '" was created'
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_activity(
      NEW.company_id, auth.uid(),
      'project', NEW.id, NEW.name,
      'status_changed',
      'Project "' || NEW.name || '" moved to ' || replace(NEW.status, '_', ' '),
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_project ON projects;
CREATE TRIGGER trg_log_project
  AFTER INSERT OR UPDATE ON projects
  FOR EACH ROW EXECUTE FUNCTION trg_log_project();

-- -------------------------------------------------------
-- Trigger: invoices
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_log_invoice()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity(
      NEW.company_id, NEW.created_by,
      'invoice', NEW.id, NEW.invoice_number,
      'created',
      'Invoice ' || NEW.invoice_number || ' created for ' || COALESCE(NEW.client_name, 'client')
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_activity(
      NEW.company_id, auth.uid(),
      'invoice', NEW.id, NEW.invoice_number,
      'status_changed',
      'Invoice ' || NEW.invoice_number || ' is now ' || NEW.status,
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_invoice ON invoices;
CREATE TRIGGER trg_log_invoice
  AFTER INSERT OR UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION trg_log_invoice();

-- -------------------------------------------------------
-- Trigger: purchase_orders
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_log_purchase_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity(
      NEW.company_id, NEW.created_by,
      'purchase_order', NEW.id, NEW.po_number,
      'created',
      'Purchase order ' || NEW.po_number || ' was created'
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_activity(
      NEW.company_id, auth.uid(),
      'purchase_order', NEW.id, NEW.po_number,
      'status_changed',
      'PO ' || NEW.po_number || ' status changed to ' || NEW.status,
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_purchase_order ON purchase_orders;
CREATE TRIGGER trg_log_purchase_order
  AFTER INSERT OR UPDATE ON purchase_orders
  FOR EACH ROW EXECUTE FUNCTION trg_log_purchase_order();

-- -------------------------------------------------------
-- Trigger: shop_jobs
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_log_shop_job()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity(
      NEW.company_id, auth.uid(),
      'shop_job', NEW.id, NEW.name,
      'created',
      'Shop job "' || NEW.name || '" was created'
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_activity(
      NEW.company_id, auth.uid(),
      'shop_job', NEW.id, NEW.name,
      'status_changed',
      'Shop job "' || NEW.name || '" is now ' || replace(NEW.status, '_', ' '),
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_shop_job ON shop_jobs;
CREATE TRIGGER trg_log_shop_job
  AFTER INSERT OR UPDATE ON shop_jobs
  FOR EACH ROW EXECUTE FUNCTION trg_log_shop_job();

-- -------------------------------------------------------
-- Trigger: takeoffs
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_log_takeoff()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM log_activity(
      NEW.company_id, NEW.created_by,
      'takeoff', NEW.id, NEW.name,
      'created',
      'Takeoff "' || NEW.name || '" was uploaded'
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_activity(
      NEW.company_id, auth.uid(),
      'takeoff', NEW.id, NEW.name,
      'status_changed',
      'Takeoff "' || NEW.name || '" is now ' || NEW.status,
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_takeoff ON takeoffs;
CREATE TRIGGER trg_log_takeoff
  AFTER INSERT OR UPDATE ON takeoffs
  FOR EACH ROW EXECUTE FUNCTION trg_log_takeoff();
