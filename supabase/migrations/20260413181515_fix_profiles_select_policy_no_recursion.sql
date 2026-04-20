/*
  # Fix profiles SELECT policy - eliminate recursive sub-select

  ## Problem
  The previous migration introduced a self-referential sub-select in the profiles
  SELECT policy:
    USING ((auth.uid() = id) OR (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())))

  This causes infinite recursion: to SELECT a profile row, Postgres evaluates the policy,
  which SELECTs from profiles again, triggering the same policy, and so on.

  ## Fix
  Use the existing SECURITY DEFINER function `get_user_company_id()` which already
  handles this correctly — it reads from profiles as a privileged function, bypassing
  the RLS policy entirely. This was always the correct approach.

  ## Changes
  - Drop the recursion-causing policy
  - Restore the original working policy using get_user_company_id()
*/

DROP POLICY IF EXISTS "Users can view profiles in their company" ON profiles;

CREATE POLICY "Users can view profiles in their company"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR company_id = get_user_company_id()
  );
