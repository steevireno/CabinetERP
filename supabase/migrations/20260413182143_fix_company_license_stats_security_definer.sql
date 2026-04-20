/*
  # Fix company_license_stats to truly bypass RLS for platform admins

  ## Problem
  The view with security_invoker=false still enforces the calling user's RLS
  in PostgreSQL 15+. Platform admins querying this view directly still only
  see their own company due to the companies RLS policies.

  ## Fix
  Replace the view with one backed by a SECURITY DEFINER function that
  explicitly bypasses RLS by querying as a privileged context. The function
  reads all companies and profiles without RLS interference.
*/

-- Drop the existing view
DROP VIEW IF EXISTS company_license_stats;

-- Create a security definer function that returns all company stats
CREATE OR REPLACE FUNCTION get_all_company_stats()
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  email text,
  phone text,
  is_active boolean,
  max_users integer,
  subscription_plan text,
  subscription_status text,
  trial_ends_at timestamptz,
  admin_notes text,
  created_at timestamptz,
  total_users bigint,
  active_users bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

-- Recreate the view using the security definer function
CREATE VIEW company_license_stats AS
SELECT * FROM get_all_company_stats();

-- Grant access
GRANT SELECT ON company_license_stats TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_company_stats() TO authenticated;
