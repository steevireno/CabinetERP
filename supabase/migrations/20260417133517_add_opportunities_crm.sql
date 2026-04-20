/*
  # Add Opportunities (CRM) Table

  1. New Tables
    - `opportunities`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `name` (text) - opportunity/project name
      - `stage` (text) - lead, contacted, qualified, proposal, negotiation, won, lost
      - `source` (text) - where the lead came from (meta, highlevel, referral, website, etc.)
      - `source_id` (text) - external ID from the marketing platform
      - `contact_name` (text)
      - `contact_email` (text)
      - `contact_phone` (text)
      - `contact_address` (text)
      - `estimated_value` (numeric)
      - `description` (text)
      - `notes` (text)
      - `next_follow_up` (date)
      - `converted_to_project_id` (uuid, nullable, references projects)
      - `created_by` (uuid, references profiles)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `opportunities` table
    - Policies for authenticated users to manage their company's opportunities

  3. Indexes
    - Index on company_id for fast lookups
    - Index on stage for filtering
    - Index on source for filtering
*/

CREATE TABLE IF NOT EXISTS opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  stage text NOT NULL DEFAULT 'lead',
  source text NOT NULL DEFAULT 'manual',
  source_id text,
  contact_name text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  contact_address text NOT NULL DEFAULT '',
  estimated_value numeric(12,2) NOT NULL DEFAULT 0,
  description text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  next_follow_up date,
  converted_to_project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_opportunities_company_id ON opportunities(company_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_stage ON opportunities(stage);
CREATE INDEX IF NOT EXISTS idx_opportunities_source ON opportunities(source);

ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can select opportunities"
  ON opportunities FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can insert opportunities"
  ON opportunities FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can update opportunities"
  ON opportunities FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Company members can delete opportunities"
  ON opportunities FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );
