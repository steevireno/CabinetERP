/*
  # Add timezone to companies

  ## Summary
  Adds a `timezone` column to the `companies` table so each company can store
  their local time zone. This is used throughout the app to display dates
  correctly regardless of where the server or user's browser is located.

  ## Changes
  - `companies.timezone` (text, default 'UTC') — an IANA timezone string
    such as "America/New_York" or "America/Los_Angeles"

  ## Notes
  - Defaults to 'UTC' for existing rows so nothing breaks
  - Companies can update this through the Settings > Company tab
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'timezone'
  ) THEN
    ALTER TABLE companies ADD COLUMN timezone text NOT NULL DEFAULT 'UTC';
  END IF;
END $$;
