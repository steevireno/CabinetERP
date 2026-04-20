/*
  # Add Takeoff Item Documents Table

  ## Summary
  Adds a documents table that links files/attachments directly to individual takeoff line items.

  ## New Tables
  - `takeoff_item_documents`
    - `id` (uuid, primary key)
    - `takeoff_item_id` (uuid, FK to takeoff_items)
    - `company_id` (uuid, FK to companies)
    - `file_name` (text) - original filename
    - `file_url` (text) - storage URL
    - `file_type` (text) - mime type or extension
    - `notes` (text) - optional notes about the document
    - `uploaded_by` (uuid, FK to profiles)
    - `created_at` (timestamptz)

  ## Security
  - RLS enabled
  - Authenticated users can select, insert, update, delete their company's documents
*/

CREATE TABLE IF NOT EXISTS takeoff_item_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  takeoff_item_id uuid NOT NULL REFERENCES takeoff_items(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  file_name text NOT NULL DEFAULT '',
  file_url text NOT NULL DEFAULT '',
  file_type text DEFAULT '',
  notes text DEFAULT '',
  uploaded_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE takeoff_item_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can select takeoff item documents"
  ON takeoff_item_documents FOR SELECT
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Company members can insert takeoff item documents"
  ON takeoff_item_documents FOR INSERT
  TO authenticated
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Company members can update takeoff item documents"
  ON takeoff_item_documents FOR UPDATE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Company members can delete takeoff item documents"
  ON takeoff_item_documents FOR DELETE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_takeoff_item_documents_item ON takeoff_item_documents(takeoff_item_id);
CREATE INDEX IF NOT EXISTS idx_takeoff_item_documents_company ON takeoff_item_documents(company_id);
