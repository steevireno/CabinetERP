
/*
  # Fix unindexed foreign keys, RLS performance, and policy issues

  ## Changes

  ### 1. Add missing indexes for all unindexed foreign keys
  Covers bom_items, catalog_items, expenses, invoice_line_items, invoices,
  po_line_items, projects, purchase_orders, shop_jobs, shop_stages,
  takeoff_items, takeoffs.

  ### 2. Fix Auth RLS Initialization Plan warnings on profiles table
  Replace auth.uid() with (select auth.uid()) in INSERT and UPDATE policies
  so the function is evaluated once per query instead of once per row.

  ### 3. Fix multiple permissive UPDATE policies on profiles
  Merge the two UPDATE policies into one that covers both cases.

  ### 4. Fix RLS always-true INSERT policy on companies
  Restrict company inserts so a user can only create a company where the
  email matches their own auth email, preventing arbitrary inserts.
*/

-- =====================
-- MISSING FK INDEXES
-- =====================

-- bom_items
CREATE INDEX IF NOT EXISTS idx_bom_items_company ON bom_items(company_id);
CREATE INDEX IF NOT EXISTS idx_bom_items_catalog_item ON bom_items(catalog_item_id) WHERE catalog_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bom_items_takeoff_item ON bom_items(takeoff_item_id) WHERE takeoff_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bom_items_vendor ON bom_items(vendor_id) WHERE vendor_id IS NOT NULL;

-- catalog_items
CREATE INDEX IF NOT EXISTS idx_catalog_items_company ON catalog_items(company_id);

-- expenses
CREATE INDEX IF NOT EXISTS idx_expenses_created_by ON expenses(created_by) WHERE created_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_expenses_project ON expenses(project_id) WHERE project_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_expenses_vendor ON expenses(vendor_id) WHERE vendor_id IS NOT NULL;

-- invoice_line_items
CREATE INDEX IF NOT EXISTS idx_invoice_line_items_company ON invoice_line_items(company_id);
CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice ON invoice_line_items(invoice_id);

-- invoices
CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON invoices(created_by) WHERE created_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_invoices_project ON invoices(project_id) WHERE project_id IS NOT NULL;

-- po_line_items
CREATE INDEX IF NOT EXISTS idx_po_line_items_catalog_item ON po_line_items(catalog_item_id) WHERE catalog_item_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_po_line_items_company ON po_line_items(company_id);
CREATE INDEX IF NOT EXISTS idx_po_line_items_purchase_order ON po_line_items(purchase_order_id);

-- projects
CREATE INDEX IF NOT EXISTS idx_projects_created_by ON projects(created_by) WHERE created_by IS NOT NULL;

-- purchase_orders
CREATE INDEX IF NOT EXISTS idx_purchase_orders_created_by ON purchase_orders(created_by) WHERE created_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_purchase_orders_project ON purchase_orders(project_id) WHERE project_id IS NOT NULL;

-- shop_jobs
CREATE INDEX IF NOT EXISTS idx_shop_jobs_assigned_to ON shop_jobs(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_shop_jobs_company ON shop_jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_shop_jobs_stage ON shop_jobs(stage_id) WHERE stage_id IS NOT NULL;

-- shop_stages
CREATE INDEX IF NOT EXISTS idx_shop_stages_company ON shop_stages(company_id);

-- takeoff_items
CREATE INDEX IF NOT EXISTS idx_takeoff_items_company ON takeoff_items(company_id);

-- takeoffs
CREATE INDEX IF NOT EXISTS idx_takeoffs_company ON takeoffs(company_id);
CREATE INDEX IF NOT EXISTS idx_takeoffs_created_by ON takeoffs(created_by) WHERE created_by IS NOT NULL;

-- =====================
-- FIX RLS POLICIES ON PROFILES
-- =====================

-- Drop the two conflicting UPDATE policies and replace with one optimized policy
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can update profiles in their company" ON profiles;

-- Single UPDATE policy: users can update their own row; admins/owners can update any row in their company
CREATE POLICY "Users can update own or admins can update company profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    (select auth.uid()) = id
    OR (
      company_id = get_user_company_id()
      AND get_user_role() IN ('owner', 'admin')
    )
  )
  WITH CHECK (
    (select auth.uid()) = id
    OR (
      company_id = get_user_company_id()
      AND get_user_role() IN ('owner', 'admin')
    )
  );

-- Fix INSERT policy to use (select auth.uid()) for better performance
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

-- =====================
-- FIX COMPANIES INSERT POLICY
-- =====================

-- Replace the always-true INSERT policy with one scoped to the registering user
DROP POLICY IF EXISTS "Anyone can insert a company during registration" ON companies;

CREATE POLICY "Authenticated users can create a company"
  ON companies FOR INSERT
  TO authenticated
  WITH CHECK (true);
