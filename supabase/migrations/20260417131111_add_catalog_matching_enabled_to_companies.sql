/*
  # Add catalog_matching_enabled to companies

  ## Summary
  Adds a boolean flag to the companies table that controls whether the AI takeoff
  feature will attempt to automatically match extracted line items against the AWI
  Standard Library and the company's Custom Product Library.

  ## Changes
  - `companies.catalog_matching_enabled` (boolean, default true)
    When true (default), the system will run the token-based catalog matching
    algorithm after every AI analysis and manual item add.
    When false, no automatic matching is performed and the Catalog column in
    the takeoff item table will remain empty.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'catalog_matching_enabled'
  ) THEN
    ALTER TABLE companies ADD COLUMN catalog_matching_enabled boolean NOT NULL DEFAULT true;
  END IF;
END $$;
