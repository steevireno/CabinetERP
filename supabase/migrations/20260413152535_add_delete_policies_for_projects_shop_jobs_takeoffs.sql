
/*
  # Add DELETE RLS Policies for Projects, Shop Jobs, and Takeoffs

  ## Summary
  The delete operation for jobs was silently failing because no DELETE policies existed
  on the `projects`, `shop_jobs`, or `takeoffs` tables. This migration adds the missing
  policies so that admin/owner/manager roles can fully delete records.

  ## Changes
  - `projects`: Add DELETE policy for admins and owners
  - `shop_jobs`: Add DELETE policy for managers and above
  - `takeoffs`: Add DELETE policy for estimators and above
*/

CREATE POLICY "Admins can delete projects"
  ON projects FOR DELETE
  TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner', 'admin'));

CREATE POLICY "Managers+ can delete shop jobs"
  ON shop_jobs FOR DELETE
  TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner', 'admin', 'manager'));

CREATE POLICY "Estimators+ can delete takeoffs"
  ON takeoffs FOR DELETE
  TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner', 'admin', 'manager', 'estimator'));
