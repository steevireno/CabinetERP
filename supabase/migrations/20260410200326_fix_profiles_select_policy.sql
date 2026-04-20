
/*
  # Fix profiles SELECT policy to always allow users to read their own row

  ## Problem
  The profiles SELECT policy uses `company_id = get_user_company_id()`.
  If a user's profile has company_id = NULL (e.g. due to a failed registration),
  get_user_company_id() returns NULL and the comparison evaluates to NULL (not TRUE),
  so the user cannot see their own profile. This causes company to never load,
  disabling the Create Project button.

  ## Fix
  Add a direct auth.uid() = id check so users can always read their own profile row,
  regardless of company_id. Also use (select auth.uid()) for performance.
*/

DROP POLICY IF EXISTS "Users can view profiles in their company" ON profiles;

CREATE POLICY "Users can view profiles in their company"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = id
    OR company_id = get_user_company_id()
  );
