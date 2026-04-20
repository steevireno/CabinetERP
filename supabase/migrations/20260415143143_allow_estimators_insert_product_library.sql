/*
  # Allow estimators to insert product library items

  ## Summary
  The "Add to Custom Library" feature on the Takeoff page is used by estimators
  as part of their normal workflow. Previously, only owners, admins, and managers
  could insert product library items. This migration extends INSERT access to the
  estimator role as well.

  ## Changes
  - DROP the existing restrictive INSERT policy on product_library
  - CREATE a new INSERT policy that includes 'estimator' in the allowed roles

  ## Security Notes
  - SELECT, UPDATE, and DELETE policies are unchanged
  - All policies continue to be scoped to the user's own company_id
  - No public or cross-company access is introduced
*/

DROP POLICY IF EXISTS "Managers can insert product library items" ON product_library;

CREATE POLICY "Managers and estimators can insert product library items"
  ON product_library
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (SELECT role FROM profiles WHERE id = auth.uid()) IN ('owner', 'admin', 'manager', 'estimator')
  );
