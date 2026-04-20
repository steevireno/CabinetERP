/*
  # Update Opportunities RLS Visibility

  Changes the SELECT policy so that:
  - Owners and Admins can see all opportunities for their company
  - All other roles (estimator, manager, installer, etc.) can only see
    opportunities they personally created (created_by = auth.uid())

  Also updates UPDATE and DELETE policies to match:
  - Owners/Admins can update/delete any opportunity in their company
  - Other roles can only update/delete opportunities they created

  No tables are dropped or data is lost. Only policies are replaced.
*/

DROP POLICY IF EXISTS "Company members can select opportunities" ON opportunities;
DROP POLICY IF EXISTS "Company members can update opportunities" ON opportunities;
DROP POLICY IF EXISTS "Company members can delete opportunities" ON opportunities;

CREATE POLICY "Owners and admins see all company opportunities, others see own"
  ON opportunities FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid()
      AND role IN ('owner', 'admin')
    )
    OR
    created_by = auth.uid()
  );

CREATE POLICY "Owners and admins update all company opportunities, others update own"
  ON opportunities FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid()
      AND role IN ('owner', 'admin')
    )
    OR
    created_by = auth.uid()
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Owners and admins delete all company opportunities, others delete own"
  ON opportunities FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid()
      AND role IN ('owner', 'admin')
    )
    OR
    created_by = auth.uid()
  );
