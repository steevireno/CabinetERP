
/*
  # Fix RLS helper functions - stack depth recursion issue

  ## Problem
  The get_user_company_id() and get_user_role() functions query the profiles table,
  which triggers the profiles RLS policies, which call the same functions again,
  causing infinite recursion and "stack depth limit exceeded" errors.

  ## Solution
  Mark the helper functions as SECURITY DEFINER so they run with elevated
  privileges and bypass RLS, breaking the recursion.
*/

CREATE OR REPLACE FUNCTION get_user_company_id()
RETURNS uuid
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id FROM profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;
