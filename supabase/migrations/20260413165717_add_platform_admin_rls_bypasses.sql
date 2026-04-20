/*
  # Add Platform Admin RLS Bypasses

  ## Problem
  Platform admins can view all companies (via existing SELECT policy) but cannot:
  1. Update company settings for companies they don't belong to
  2. View or manage users (profiles) from other companies

  ## Changes

  ### companies table
  - Add UPDATE policy: platform admins can update any company's license/settings

  ### profiles table
  - Add SELECT policy: platform admins can view profiles from any company
  - Add UPDATE policy: platform admins can update any user's profile (role, active status)

  ## Security
  - Both policies check `EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid())`
  - Only confirmed platform admins gain this elevated access
*/

CREATE POLICY "Platform admins can update any company"
  ON companies FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins WHERE platform_admins.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins WHERE platform_admins.user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins WHERE platform_admins.user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can update any profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins WHERE platform_admins.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins WHERE platform_admins.user_id = auth.uid()
    )
  );
