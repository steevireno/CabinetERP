/*
  # Add DELETE policies for purchase_orders and vendors

  1. Changes
    - Add DELETE policy on purchase_orders for managers and above
    - Add DELETE policy on vendors for managers and above

  2. Security
    - Only managers+ within the same company can delete POs and vendors
*/

CREATE POLICY "Managers+ can delete purchase orders"
  ON purchase_orders FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid() AND role IN ('manager', 'admin', 'owner')
    )
  );

CREATE POLICY "Managers+ can delete vendors"
  ON vendors FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles
      WHERE id = auth.uid() AND role IN ('manager', 'admin', 'owner')
    )
  );
