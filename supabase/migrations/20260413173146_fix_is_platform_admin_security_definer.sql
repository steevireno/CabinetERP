/*
  # Fix is_platform_admin function to use SECURITY DEFINER

  ## Problem
  The is_platform_admin() function queries platform_admins, which has RLS enabled.
  When RLS policies on platform_admins call is_platform_admin(), it creates infinite
  recursion, causing queries to fail silently.

  ## Fix
  Recreate is_platform_admin() as SECURITY DEFINER so it runs with elevated
  privileges and bypasses RLS, breaking the recursion loop.
*/

CREATE OR REPLACE FUNCTION is_platform_admin(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM platform_admins WHERE user_id = uid);
$$;
