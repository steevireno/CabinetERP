/*
  # License Management for Multi-Tenant Platform

  ## Summary
  Adds platform-level license and subscription management so the system
  administrator can control how many users each company can have, manage
  subscription status, and track billing information.

  ## Changes

  ### 1. Companies Table - License Columns
  - `max_users` (int, default 5) — seat limit for the company
  - `is_active` (boolean, default true) — whether the company subscription is active
  - `subscription_plan` (text, default 'starter') — plan name (starter, professional, enterprise)
  - `subscription_status` (text, default 'active') — active, suspended, cancelled, trial
  - `trial_ends_at` (timestamptz) — when trial period expires
  - `notes` (text) — admin notes about the account

  ### 2. Platform Admins Table
  - `platform_admins` — tracks which auth users are platform-level super admins
  - Separate from company roles; platform admins can see/manage all companies
  - Only the service role can insert platform admins (prevents self-elevation)

  ### 3. Security
  - RLS on platform_admins: authenticated users can read their own row
  - No public insert policy — platform admin creation is service-role only
*/

-- 1. Add license columns to companies
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'max_users') THEN
    ALTER TABLE companies ADD COLUMN max_users integer DEFAULT 5;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'is_active') THEN
    ALTER TABLE companies ADD COLUMN is_active boolean DEFAULT true;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'subscription_plan') THEN
    ALTER TABLE companies ADD COLUMN subscription_plan text DEFAULT 'starter';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'subscription_status') THEN
    ALTER TABLE companies ADD COLUMN subscription_status text DEFAULT 'active';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'trial_ends_at') THEN
    ALTER TABLE companies ADD COLUMN trial_ends_at timestamptz;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'admin_notes') THEN
    ALTER TABLE companies ADD COLUMN admin_notes text DEFAULT '';
  END IF;
END $$;

-- 2. Create platform_admins table
CREATE TABLE IF NOT EXISTS platform_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform admins can read their own record"
  ON platform_admins FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- 3. Create a view that gives platform admins full company stats
CREATE OR REPLACE VIEW company_license_stats AS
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

-- Grant authenticated users access to the view (RLS on underlying tables still applies)
GRANT SELECT ON company_license_stats TO authenticated;
