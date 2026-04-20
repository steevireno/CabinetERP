
/*
  # CabinetERP - Initial Schema

  ## Summary
  Full multi-tenant ERP schema for the cabinet making industry.

  ## Tables

  ### Multi-Tenant Foundation
  - `companies` - Each client company (tenant)
  - `profiles` - Users linked to a company with a role

  ### Projects
  - `projects` - Cabinet jobs/projects per company

  ### Takeoff (AI Blueprint Analysis)
  - `takeoffs` - A blueprint upload associated with a project
  - `takeoff_items` - Individual items found in the blueprint (cabinets, hardware, etc.)

  ### Bill of Materials
  - `bom_items` - Materials required for a project

  ### Catalog / Products
  - `catalog_items` - Company's product/material catalog

  ### Purchasing
  - `vendors` - Supplier companies
  - `purchase_orders` - POs sent to vendors
  - `po_line_items` - Line items on a PO

  ### Shop Floor
  - `shop_stages` - Build stages (e.g., Cut, Assembly, Finishing, QC, Delivery)
  - `shop_jobs` - A project's progress through shop stages

  ### Accounting
  - `invoices` - Client invoices
  - `invoice_line_items` - Line items on invoices
  - `expenses` - General business expenses

  ## Security
  - RLS enabled on all tables
  - All access scoped to the authenticated user's company
*/

-- COMPANIES
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  address text DEFAULT '',
  city text DEFAULT '',
  state text DEFAULT '',
  zip text DEFAULT '',
  phone text DEFAULT '',
  email text DEFAULT '',
  website text DEFAULT '',
  logo_url text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid REFERENCES companies(id) ON DELETE SET NULL,
  first_name text DEFAULT '',
  last_name text DEFAULT '',
  email text DEFAULT '',
  role text DEFAULT 'viewer' CHECK (role IN ('owner','admin','manager','estimator','shop_worker','viewer')),
  avatar_url text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- PROJECTS
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  client_name text DEFAULT '',
  client_email text DEFAULT '',
  client_phone text DEFAULT '',
  client_address text DEFAULT '',
  description text DEFAULT '',
  status text DEFAULT 'estimating' CHECK (status IN ('estimating','approved','in_production','quality_check','delivered','invoiced','completed','cancelled')),
  priority text DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  start_date date,
  due_date date,
  completed_date date,
  estimated_value numeric(12,2) DEFAULT 0,
  actual_cost numeric(12,2) DEFAULT 0,
  sell_price numeric(12,2) DEFAULT 0,
  notes text DEFAULT '',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- TAKEOFFS
CREATE TABLE IF NOT EXISTS takeoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  file_url text DEFAULT '',
  file_name text DEFAULT '',
  status text DEFAULT 'pending' CHECK (status IN ('pending','processing','complete','failed')),
  ai_confidence numeric(5,2) DEFAULT 0,
  notes text DEFAULT '',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE takeoffs ENABLE ROW LEVEL SECURITY;

-- TAKEOFF ITEMS
CREATE TABLE IF NOT EXISTS takeoff_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  takeoff_id uuid NOT NULL REFERENCES takeoffs(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('base_cabinet','wall_cabinet','island_cabinet','tall_cabinet','door','drawer','hinge','handle','pull','countertop','crown_molding','light_rail','toe_kick','filler','panel','other')),
  description text NOT NULL,
  quantity numeric(10,2) DEFAULT 1,
  unit text DEFAULT 'ea',
  width numeric(10,3),
  height numeric(10,3),
  depth numeric(10,3),
  notes text DEFAULT '',
  unit_cost numeric(12,2) DEFAULT 0,
  is_confirmed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE takeoff_items ENABLE ROW LEVEL SECURITY;

-- CATALOG ITEMS
CREATE TABLE IF NOT EXISTS catalog_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  sku text DEFAULT '',
  name text NOT NULL,
  description text DEFAULT '',
  category text DEFAULT '',
  unit text DEFAULT 'ea',
  unit_cost numeric(12,2) DEFAULT 0,
  sell_price numeric(12,2) DEFAULT 0,
  vendor_id uuid,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE catalog_items ENABLE ROW LEVEL SECURITY;

-- VENDORS
CREATE TABLE IF NOT EXISTS vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact_name text DEFAULT '',
  email text DEFAULT '',
  phone text DEFAULT '',
  address text DEFAULT '',
  city text DEFAULT '',
  state text DEFAULT '',
  zip text DEFAULT '',
  account_number text DEFAULT '',
  payment_terms text DEFAULT 'net30',
  notes text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;

-- PURCHASE ORDERS
CREATE TABLE IF NOT EXISTS purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  vendor_id uuid NOT NULL REFERENCES vendors(id) ON DELETE RESTRICT,
  po_number text NOT NULL,
  status text DEFAULT 'draft' CHECK (status IN ('draft','sent','acknowledged','partial','received','cancelled')),
  issued_date date DEFAULT CURRENT_DATE,
  expected_date date,
  received_date date,
  subtotal numeric(12,2) DEFAULT 0,
  tax numeric(12,2) DEFAULT 0,
  total numeric(12,2) DEFAULT 0,
  notes text DEFAULT '',
  email_sent_at timestamptz,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;

-- PO LINE ITEMS
CREATE TABLE IF NOT EXISTS po_line_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  catalog_item_id uuid REFERENCES catalog_items(id) ON DELETE SET NULL,
  description text NOT NULL,
  quantity numeric(10,3) DEFAULT 1,
  unit text DEFAULT 'ea',
  unit_cost numeric(12,2) DEFAULT 0,
  total numeric(12,2) DEFAULT 0,
  received_quantity numeric(10,3) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE po_line_items ENABLE ROW LEVEL SECURITY;

-- BOM ITEMS
CREATE TABLE IF NOT EXISTS bom_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  takeoff_item_id uuid REFERENCES takeoff_items(id) ON DELETE SET NULL,
  catalog_item_id uuid REFERENCES catalog_items(id) ON DELETE SET NULL,
  description text NOT NULL,
  category text DEFAULT '',
  quantity numeric(10,3) DEFAULT 1,
  unit text DEFAULT 'ea',
  unit_cost numeric(12,2) DEFAULT 0,
  total_cost numeric(12,2) DEFAULT 0,
  vendor_id uuid REFERENCES vendors(id) ON DELETE SET NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending','ordered','received')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bom_items ENABLE ROW LEVEL SECURITY;

-- SHOP STAGES
CREATE TABLE IF NOT EXISTS shop_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  sort_order integer DEFAULT 0,
  color text DEFAULT '#3b82f6',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shop_stages ENABLE ROW LEVEL SECURITY;

-- SHOP JOBS
CREATE TABLE IF NOT EXISTS shop_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  stage_id uuid REFERENCES shop_stages(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text DEFAULT '',
  status text DEFAULT 'queued' CHECK (status IN ('queued','in_progress','on_hold','complete')),
  started_at timestamptz,
  completed_at timestamptz,
  estimated_hours numeric(8,2) DEFAULT 0,
  actual_hours numeric(8,2) DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE shop_jobs ENABLE ROW LEVEL SECURITY;

-- INVOICES
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  invoice_number text NOT NULL,
  client_name text NOT NULL,
  client_email text DEFAULT '',
  client_address text DEFAULT '',
  status text DEFAULT 'draft' CHECK (status IN ('draft','sent','partial','paid','overdue','cancelled','void')),
  issue_date date DEFAULT CURRENT_DATE,
  due_date date,
  paid_date date,
  subtotal numeric(12,2) DEFAULT 0,
  tax_rate numeric(5,4) DEFAULT 0,
  tax_amount numeric(12,2) DEFAULT 0,
  discount numeric(12,2) DEFAULT 0,
  total numeric(12,2) DEFAULT 0,
  amount_paid numeric(12,2) DEFAULT 0,
  balance_due numeric(12,2) DEFAULT 0,
  notes text DEFAULT '',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- INVOICE LINE ITEMS
CREATE TABLE IF NOT EXISTS invoice_line_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity numeric(10,3) DEFAULT 1,
  unit_price numeric(12,2) DEFAULT 0,
  total numeric(12,2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE invoice_line_items ENABLE ROW LEVEL SECURITY;

-- EXPENSES
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  vendor_id uuid REFERENCES vendors(id) ON DELETE SET NULL,
  category text DEFAULT 'materials' CHECK (category IN ('materials','labor','equipment','overhead','subcontractor','other')),
  description text NOT NULL,
  amount numeric(12,2) DEFAULT 0,
  expense_date date DEFAULT CURRENT_DATE,
  receipt_url text DEFAULT '',
  notes text DEFAULT '',
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- =====================
-- RLS POLICIES
-- =====================

-- Helper: get current user's company_id
CREATE OR REPLACE FUNCTION get_user_company_id()
RETURNS uuid
LANGUAGE sql STABLE
AS $$
  SELECT company_id FROM profiles WHERE id = auth.uid();
$$;

-- Helper: get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql STABLE
AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;

-- COMPANIES
CREATE POLICY "Users can view their own company"
  ON companies FOR SELECT TO authenticated
  USING (id = get_user_company_id());

CREATE POLICY "Owners can update their company"
  ON companies FOR UPDATE TO authenticated
  USING (id = get_user_company_id() AND get_user_role() IN ('owner','admin'))
  WITH CHECK (id = get_user_company_id() AND get_user_role() IN ('owner','admin'));

CREATE POLICY "Anyone can insert a company during registration"
  ON companies FOR INSERT TO authenticated
  WITH CHECK (true);

-- PROFILES
CREATE POLICY "Users can view profiles in their company"
  ON profiles FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can update profiles in their company"
  ON profiles FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin'))
  WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

-- PROJECTS
CREATE POLICY "Users can view projects in their company"
  ON projects FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert projects"
  ON projects FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'));

CREATE POLICY "Managers+ can update projects"
  ON projects FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'))
  WITH CHECK (company_id = get_user_company_id());

-- TAKEOFFS
CREATE POLICY "Users can view takeoffs in their company"
  ON takeoffs FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Estimators+ can insert takeoffs"
  ON takeoffs FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'));

CREATE POLICY "Estimators+ can update takeoffs"
  ON takeoffs FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'))
  WITH CHECK (company_id = get_user_company_id());

-- TAKEOFF ITEMS
CREATE POLICY "Users can view takeoff items in their company"
  ON takeoff_items FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Estimators+ can insert takeoff items"
  ON takeoff_items FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'));

CREATE POLICY "Estimators+ can update takeoff items"
  ON takeoff_items FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'))
  WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Estimators+ can delete takeoff items"
  ON takeoff_items FOR DELETE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'));

-- CATALOG ITEMS
CREATE POLICY "Users can view catalog items"
  ON catalog_items FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Admins+ can insert catalog items"
  ON catalog_items FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "Admins+ can update catalog items"
  ON catalog_items FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'))
  WITH CHECK (company_id = get_user_company_id());

-- VENDORS
CREATE POLICY "Users can view vendors"
  ON vendors FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert vendors"
  ON vendors FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "Managers+ can update vendors"
  ON vendors FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'))
  WITH CHECK (company_id = get_user_company_id());

-- PURCHASE ORDERS
CREATE POLICY "Users can view purchase orders"
  ON purchase_orders FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert purchase orders"
  ON purchase_orders FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "Managers+ can update purchase orders"
  ON purchase_orders FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'))
  WITH CHECK (company_id = get_user_company_id());

-- PO LINE ITEMS
CREATE POLICY "Users can view PO line items"
  ON po_line_items FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert PO line items"
  ON po_line_items FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "Managers+ can update PO line items"
  ON po_line_items FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'))
  WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Managers+ can delete PO line items"
  ON po_line_items FOR DELETE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

-- BOM ITEMS
CREATE POLICY "Users can view BOM items"
  ON bom_items FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Estimators+ can insert BOM items"
  ON bom_items FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'));

CREATE POLICY "Estimators+ can update BOM items"
  ON bom_items FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'))
  WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Estimators+ can delete BOM items"
  ON bom_items FOR DELETE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager','estimator'));

-- SHOP STAGES
CREATE POLICY "Users can view shop stages"
  ON shop_stages FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Admins+ can insert shop stages"
  ON shop_stages FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin'));

CREATE POLICY "Admins+ can update shop stages"
  ON shop_stages FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin'))
  WITH CHECK (company_id = get_user_company_id());

-- SHOP JOBS
CREATE POLICY "Users can view shop jobs"
  ON shop_jobs FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert shop jobs"
  ON shop_jobs FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "All workers can update shop jobs"
  ON shop_jobs FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id())
  WITH CHECK (company_id = get_user_company_id());

-- INVOICES
CREATE POLICY "Users can view invoices"
  ON invoices FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert invoices"
  ON invoices FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "Managers+ can update invoices"
  ON invoices FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'))
  WITH CHECK (company_id = get_user_company_id());

-- INVOICE LINE ITEMS
CREATE POLICY "Users can view invoice line items"
  ON invoice_line_items FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert invoice line items"
  ON invoice_line_items FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "Managers+ can update invoice line items"
  ON invoice_line_items FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'))
  WITH CHECK (company_id = get_user_company_id());

CREATE POLICY "Managers+ can delete invoice line items"
  ON invoice_line_items FOR DELETE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

-- EXPENSES
CREATE POLICY "Users can view expenses"
  ON expenses FOR SELECT TO authenticated
  USING (company_id = get_user_company_id());

CREATE POLICY "Managers+ can insert expenses"
  ON expenses FOR INSERT TO authenticated
  WITH CHECK (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'));

CREATE POLICY "Managers+ can update expenses"
  ON expenses FOR UPDATE TO authenticated
  USING (company_id = get_user_company_id() AND get_user_role() IN ('owner','admin','manager'))
  WITH CHECK (company_id = get_user_company_id());

-- =====================
-- INDEXES
-- =====================
CREATE INDEX IF NOT EXISTS idx_profiles_company ON profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_projects_company ON projects(company_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_takeoffs_project ON takeoffs(project_id);
CREATE INDEX IF NOT EXISTS idx_takeoff_items_takeoff ON takeoff_items(takeoff_id);
CREATE INDEX IF NOT EXISTS idx_bom_items_project ON bom_items(project_id);
CREATE INDEX IF NOT EXISTS idx_vendors_company ON vendors(company_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_company ON purchase_orders(company_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_vendor ON purchase_orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_shop_jobs_project ON shop_jobs(project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_company ON invoices(company_id);
CREATE INDEX IF NOT EXISTS idx_expenses_company ON expenses(company_id);
