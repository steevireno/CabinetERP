/*
  # Fix RLS Helper Functions - Change STABLE to VOLATILE

  ## Problem
  The get_user_company_id() and get_user_role() functions were defined as STABLE,
  which causes PostgreSQL to cache their results per query. When a new user signs up,
  their profile is created via the service role (edge function) mid-session. The cached
  NULL result from before the profile existed persists for the duration of the session,
  causing all RLS policies to block access for newly created companies/users.

  ## Fix
  Change both functions to VOLATILE so they are never cached and always return the
  current value from the profiles table.

  ## Affected Functions
  - get_user_company_id() - returns user's company_id from profiles
  - get_user_role() - returns user's role from profiles
*/

CREATE OR REPLACE FUNCTION get_user_company_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
VOLATILE
AS $$
  SELECT company_id FROM profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
VOLATILE
AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;
