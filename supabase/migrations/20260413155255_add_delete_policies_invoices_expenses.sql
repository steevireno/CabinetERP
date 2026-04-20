/*
  # Add DELETE policies for invoices and expenses

  ## Purpose
  When a job/project is deleted, associated invoices and expenses should
  also be deleted so they don't remain as orphaned records and inflate
  revenue/expense totals on the Dashboard and Accounting pages.

  ## Changes
  - Add DELETE policy on invoices: owners and admins can delete invoices for their company
  - Add DELETE policy on expenses: owners and admins can delete expenses for their company
*/

CREATE POLICY "Admins can delete invoices"
  ON invoices FOR DELETE
  TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner', 'admin'));

CREATE POLICY "Admins can delete expenses"
  ON expenses FOR DELETE
  TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner', 'admin'));
