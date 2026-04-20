/*
  # Fix profiles company_id foreign key to CASCADE on company delete

  ## Problem
  When a company is deleted, profiles had ON DELETE SET NULL which left orphaned
  profile rows. This caused issues where re-registering with the same company name
  would succeed (no existing profile found), but the old orphaned profile record
  (now with company_id = NULL) could interfere with the auth user deletion flow.

  ## Changes
  - Drop and recreate the profiles.company_id foreign key with ON DELETE CASCADE
    instead of ON DELETE SET NULL, so profiles are fully cleaned up when a company
    is deleted.

  ## Notes
  The platform-admin delete flow already deletes auth users before the company,
  which will cascade-delete profiles. This FK change ensures any profiles not
  caught by the auth deletion are also removed when the company row is deleted.
*/

ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_company_id_fkey;

ALTER TABLE profiles
  ADD CONSTRAINT profiles_company_id_fkey
  FOREIGN KEY (company_id)
  REFERENCES companies(id)
  ON DELETE CASCADE;
