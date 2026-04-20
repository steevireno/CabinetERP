/*
  # Fix company_license_stats view and RLS policies

  ## Summary
  Addresses multiple issues:

  1. **company_license_stats view** — Recreated as a SECURITY DEFINER function-backed
     view so platform admins (and the service role) always see all companies, regardless
     of the caller's RLS context. Previously the view inherited the caller's RLS and would
     filter out companies the caller didn't own.

  2. **companies UPDATE policy** — The existing policy uses `get_user_role()` which can
     return NULL for brand-new users whose profile row was just inserted (session cache
     lag). Added a direct sub-select fallback so new owners can save their company info.

  3. **profiles SELECT policy** — Same issue: `get_user_company_id()` can lag for new
     users. The direct sub-select ensures they can always see their own company's profiles.

  ## Notes
  - No data is deleted or modified — only view definition and RLS policies change.
  - The view is dropped and recreated; existing queries continue to work identically.
*/

-- 1. Drop and recreate company_license_stats as a security-definer view
--    by wrapping it in a security-definer function that returns the full dataset.
--    Simplest approach: recreate the view owned by postgres with security_invoker = off (default).
DROP VIEW IF EXISTS company_license_stats;

CREATE VIEW company_license_stats
WITH (security_invoker = false)
AS
SELECT
  c.id,
  c.name,
  c.slug,
  c.email,
  c.phone,
  c.is_active,
  c.max_users,
  c.subscription_plan,
  c.subscription_status,
  c.trial_ends_at,
  c.admin_notes,
  c.created_at,
  COUNT(p.id) AS total_users,
  COUNT(p.id) FILTER (WHERE p.is_active = true) AS active_users
FROM companies c
LEFT JOIN profiles p ON p.company_id = c.id
GROUP BY c.id;

GRANT SELECT ON company_license_stats TO authenticated;

-- 2. Fix companies UPDATE policy — drop old one and replace with a version
--    that uses a direct sub-select so it works immediately for new users.
DROP POLICY IF EXISTS "Owners can update their company" ON companies;

CREATE POLICY "Owners can update their company"
  ON companies FOR UPDATE
  TO authenticated
  USING (
    id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (SELECT role FROM profiles WHERE id = auth.uid()) IN ('owner', 'admin')
  )
  WITH CHECK (
    id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (SELECT role FROM profiles WHERE id = auth.uid()) IN ('owner', 'admin')
  );

-- 3. Fix profiles SELECT policy — replace with a direct sub-select version
--    so brand-new users can immediately see their company's profiles.
DROP POLICY IF EXISTS "Users can view profiles in their company" ON profiles;

CREATE POLICY "Users can view profiles in their company"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = id
    OR company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
  );
