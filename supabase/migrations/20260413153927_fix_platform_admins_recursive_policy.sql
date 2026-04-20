/*
  # Fix platform_admins recursive SELECT policy

  ## Problem
  The existing SELECT policies on platform_admins were recursive:
  - "Platform admins can select all platform admins" uses EXISTS (SELECT 1 FROM platform_admins ...)
    which causes infinite recursion when RLS evaluates the policy.
  - This makes isPlatformAdmin always return false.

  ## Fix
  - Drop the recursive policies
  - Replace with a simple direct ownership check: user_id = auth.uid()
    (each user can only see their own row, which is sufficient for the isPlatformAdmin check)
  - Also fix the INSERT and DELETE policies to avoid recursion
*/

-- Drop existing recursive policies
DROP POLICY IF EXISTS "Platform admins can select all platform admins" ON platform_admins;
DROP POLICY IF EXISTS "Platform admins can read their own record" ON platform_admins;
DROP POLICY IF EXISTS "Platform admins can insert platform admins" ON platform_admins;
DROP POLICY IF EXISTS "Platform admins can delete platform admins" ON platform_admins;

-- Simple non-recursive SELECT: each user can read their own platform_admin row
CREATE POLICY "Users can read own platform admin record"
  ON platform_admins FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Only existing platform admins can insert new platform admins
-- Use a security definer function to avoid recursion
CREATE OR REPLACE FUNCTION is_platform_admin(uid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (SELECT 1 FROM platform_admins WHERE user_id = uid);
$$;

CREATE POLICY "Platform admins can insert new admins"
  ON platform_admins FOR INSERT
  TO authenticated
  WITH CHECK (is_platform_admin(auth.uid()));

CREATE POLICY "Platform admins can delete admins"
  ON platform_admins FOR DELETE
  TO authenticated
  USING (is_platform_admin(auth.uid()));
