
/*
  # Allow Platform Admins to Select All Companies

  ## Summary
  Platform admins need to read all companies to power the admin dashboard
  and the company_license_stats view. Without this policy, platform admins
  who have no company_id cannot see any companies, which also prevents the
  isPlatformAdmin check from working correctly in some edge cases.

  ## Changes
  - `companies`: Add SELECT policy for platform admins to read all companies
*/

CREATE POLICY "Platform admins can view all companies"
  ON companies FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid())
  );
