/*
  # Add Custom Reports

  ## Summary
  Adds support for user-created custom reports that can be saved and reused.

  ## New Tables

  ### custom_reports
  Stores saved custom report configurations per company.
  - `id` - UUID primary key
  - `company_id` - FK to companies (multi-tenant isolation)
  - `name` - Display name of the report
  - `description` - Optional description
  - `config` - JSONB blob storing the full report config (tables, columns, filters, sort, etc.)
  - `created_by` - FK to profiles
  - `created_at` / `updated_at` - Timestamps

  ## Security
  - RLS enabled; company members can read all reports in their company
  - Only the creator or admin/owner can update/delete
*/

CREATE TABLE IF NOT EXISTS custom_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  config jsonb NOT NULL DEFAULT '{}',
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE custom_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view custom reports"
  ON custom_reports FOR SELECT
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Company members can create custom reports"
  ON custom_reports FOR INSERT
  TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Creator or admin can update custom reports"
  ON custom_reports FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
        AND company_id = custom_reports.company_id
        AND role IN ('owner', 'admin', 'manager')
    )
  )
  WITH CHECK (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
        AND company_id = custom_reports.company_id
        AND role IN ('owner', 'admin', 'manager')
    )
  );

CREATE POLICY "Creator or admin can delete custom reports"
  ON custom_reports FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
        AND company_id = custom_reports.company_id
        AND role IN ('owner', 'admin', 'manager')
    )
  );

CREATE INDEX IF NOT EXISTS idx_custom_reports_company_id ON custom_reports(company_id);
CREATE INDEX IF NOT EXISTS idx_custom_reports_created_by ON custom_reports(created_by);
