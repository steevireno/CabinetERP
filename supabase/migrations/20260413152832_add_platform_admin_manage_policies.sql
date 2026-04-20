
/*
  # Add Platform Admin Management Policies

  ## Summary
  Adds the necessary RLS policies so platform admins can manage other platform admins
  and delete companies from the admin panel.

  ## Changes
  - `platform_admins`: Add INSERT and DELETE policies restricted to existing platform admins
  - `companies`: Add DELETE policy restricted to platform admins

  ## Notes
  - Company deletion cascades to all child records (projects, shop_jobs, takeoffs, etc.)
  - Only platform admins can delete companies or add/remove other platform admins
*/

CREATE POLICY "Platform admins can insert platform admins"
  ON platform_admins FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid())
  );

CREATE POLICY "Platform admins can delete platform admins"
  ON platform_admins FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid())
  );

CREATE POLICY "Platform admins can select all platform admins"
  ON platform_admins FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.user_id = auth.uid())
  );

CREATE POLICY "Platform admins can delete companies"
  ON companies FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM platform_admins WHERE user_id = auth.uid())
  );
