/*
  # Add BOM Markup and Product Libraries

  ## Changes

  ### 1. BOM Items - Add Markup
  - Add `markup_pct` column (numeric, default 0) to `bom_items`
  - Add `sell_price` computed-style column (stored as numeric) to track marked-up unit price
  - Add `sell_total` to track total sell price

  ### 2. AWI Catalog Table (Standard Product Library)
  - `awi_catalog`: Read-only global catalog of standard AWI cabinet products
    - `id`, `sku`, `name`, `description`, `category`, `subcategory`, `unit`, `base_cost`, `notes`
  - No RLS owner restriction — all authenticated users can read; only service role can write
  - Pre-seeded with representative AWI product categories

  ### 3. Product Library Table (Company Custom Items)
  - `product_library`: Per-company custom product/material library
    - `id`, `company_id`, `sku`, `name`, `description`, `category`, `unit`, `unit_cost`, `markup_pct`, `sell_price`, `vendor_id`, `is_active`, `created_by`, `created_at`, `updated_at`
  - RLS: company isolation, all company members can read, owner/admin/manager can write
*/

-- 1. Add markup columns to bom_items
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bom_items' AND column_name = 'markup_pct'
  ) THEN
    ALTER TABLE bom_items ADD COLUMN markup_pct numeric DEFAULT 0;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bom_items' AND column_name = 'sell_price'
  ) THEN
    ALTER TABLE bom_items ADD COLUMN sell_price numeric DEFAULT 0;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bom_items' AND column_name = 'sell_total'
  ) THEN
    ALTER TABLE bom_items ADD COLUMN sell_total numeric DEFAULT 0;
  END IF;
END $$;

-- 2. Create AWI catalog table (global standard library)
CREATE TABLE IF NOT EXISTS awi_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text NOT NULL,
  name text NOT NULL,
  description text DEFAULT '',
  category text NOT NULL DEFAULT '',
  subcategory text DEFAULT '',
  unit text DEFAULT 'ea',
  base_cost numeric DEFAULT 0,
  notes text DEFAULT '',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE awi_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read AWI catalog"
  ON awi_catalog FOR SELECT
  TO authenticated
  USING (true);

-- 3. Create company product library
CREATE TABLE IF NOT EXISTS product_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  sku text DEFAULT '',
  name text NOT NULL,
  description text DEFAULT '',
  category text DEFAULT '',
  unit text DEFAULT 'ea',
  unit_cost numeric DEFAULT 0,
  markup_pct numeric DEFAULT 0,
  sell_price numeric DEFAULT 0,
  vendor_id uuid REFERENCES vendors(id) ON DELETE SET NULL,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE product_library ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can read product library"
  ON product_library FOR SELECT
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Managers can insert product library items"
  ON product_library FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (SELECT role FROM profiles WHERE id = auth.uid()) IN ('owner', 'admin', 'manager')
  );

CREATE POLICY "Managers can update product library items"
  ON product_library FOR UPDATE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (SELECT role FROM profiles WHERE id = auth.uid()) IN ('owner', 'admin', 'manager')
  )
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (SELECT role FROM profiles WHERE id = auth.uid()) IN ('owner', 'admin', 'manager')
  );

CREATE POLICY "Managers can delete product library items"
  ON product_library FOR DELETE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
    AND (SELECT role FROM profiles WHERE id = auth.uid()) IN ('owner', 'admin', 'manager')
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_product_library_company ON product_library(company_id);
CREATE INDEX IF NOT EXISTS idx_awi_catalog_category ON awi_catalog(category);
CREATE INDEX IF NOT EXISTS idx_awi_catalog_sku ON awi_catalog(sku);

-- 4. Seed AWI catalog with standard cabinet product categories
INSERT INTO awi_catalog (sku, name, description, category, subcategory, unit, base_cost) VALUES
  -- Base Cabinets
  ('AWI-BC-B09', 'Base Cabinet 9"', 'Standard base cabinet, 9" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 85.00),
  ('AWI-BC-B12', 'Base Cabinet 12"', 'Standard base cabinet, 12" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 98.00),
  ('AWI-BC-B15', 'Base Cabinet 15"', 'Standard base cabinet, 15" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 105.00),
  ('AWI-BC-B18', 'Base Cabinet 18"', 'Standard base cabinet, 18" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 115.00),
  ('AWI-BC-B21', 'Base Cabinet 21"', 'Standard base cabinet, 21" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 125.00),
  ('AWI-BC-B24', 'Base Cabinet 24"', 'Standard base cabinet, 24" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 138.00),
  ('AWI-BC-B27', 'Base Cabinet 27"', 'Standard base cabinet, 27" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 148.00),
  ('AWI-BC-B30', 'Base Cabinet 30"', 'Standard base cabinet, 30" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 158.00),
  ('AWI-BC-B33', 'Base Cabinet 33"', 'Standard base cabinet, 33" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 170.00),
  ('AWI-BC-B36', 'Base Cabinet 36"', 'Standard base cabinet, 36" wide x 34.5" tall x 24" deep', 'Base Cabinets', 'Standard', 'ea', 182.00),
  -- Wall Cabinets
  ('AWI-WC-W1230', 'Wall Cabinet 12"W x 30"H', 'Standard wall cabinet, 12" wide x 30" tall x 12" deep', 'Wall Cabinets', 'Standard', 'ea', 72.00),
  ('AWI-WC-W1530', 'Wall Cabinet 15"W x 30"H', 'Standard wall cabinet, 15" wide x 30" tall x 12" deep', 'Wall Cabinets', 'Standard', 'ea', 80.00),
  ('AWI-WC-W1830', 'Wall Cabinet 18"W x 30"H', 'Standard wall cabinet, 18" wide x 30" tall x 12" deep', 'Wall Cabinets', 'Standard', 'ea', 88.00),
  ('AWI-WC-W2430', 'Wall Cabinet 24"W x 30"H', 'Standard wall cabinet, 24" wide x 30" tall x 12" deep', 'Wall Cabinets', 'Standard', 'ea', 102.00),
  ('AWI-WC-W3030', 'Wall Cabinet 30"W x 30"H', 'Standard wall cabinet, 30" wide x 30" tall x 12" deep', 'Wall Cabinets', 'Standard', 'ea', 118.00),
  ('AWI-WC-W3630', 'Wall Cabinet 36"W x 30"H', 'Standard wall cabinet, 36" wide x 30" tall x 12" deep', 'Wall Cabinets', 'Standard', 'ea', 132.00),
  -- Tall / Pantry Cabinets
  ('AWI-TC-P1884', 'Pantry Cabinet 18"W x 84"H', 'Full-height pantry, 18" wide x 84" tall x 24" deep', 'Tall Cabinets', 'Pantry', 'ea', 285.00),
  ('AWI-TC-P2484', 'Pantry Cabinet 24"W x 84"H', 'Full-height pantry, 24" wide x 84" tall x 24" deep', 'Tall Cabinets', 'Pantry', 'ea', 325.00),
  ('AWI-TC-OV30', 'Oven Cabinet 30"', 'Oven/microwave tower, 30" wide x 84" tall', 'Tall Cabinets', 'Oven', 'ea', 348.00),
  -- Drawer Bases
  ('AWI-DB-DB15', 'Drawer Base 15"', '3-drawer base cabinet, 15" wide', 'Base Cabinets', 'Drawer', 'ea', 145.00),
  ('AWI-DB-DB18', 'Drawer Base 18"', '3-drawer base cabinet, 18" wide', 'Base Cabinets', 'Drawer', 'ea', 158.00),
  ('AWI-DB-DB24', 'Drawer Base 24"', '3-drawer base cabinet, 24" wide', 'Base Cabinets', 'Drawer', 'ea', 175.00),
  -- Sink Bases
  ('AWI-SB-SB30', 'Sink Base 30"', 'Open sink base, 30" wide', 'Base Cabinets', 'Sink', 'ea', 128.00),
  ('AWI-SB-SB33', 'Sink Base 33"', 'Open sink base, 33" wide', 'Base Cabinets', 'Sink', 'ea', 138.00),
  ('AWI-SB-SB36', 'Sink Base 36"', 'Open sink base, 36" wide', 'Base Cabinets', 'Sink', 'ea', 148.00),
  -- Specialty
  ('AWI-SC-LAZYSUSAN', 'Lazy Susan Corner 33"', 'Blind corner with lazy susan, 33" x 33"', 'Specialty', 'Corner', 'ea', 225.00),
  ('AWI-SC-BLIND36', 'Blind Corner Base 36"', 'Blind corner base cabinet, 36" wide', 'Specialty', 'Corner', 'ea', 195.00),
  ('AWI-SC-BLINKWALL36', 'Blind Corner Wall 36"', 'Blind corner wall cabinet, 36" wide', 'Specialty', 'Corner', 'ea', 168.00),
  -- Hardware
  ('AWI-HW-HINGE', 'Concealed Hinge Pair', 'Blum Clip-top 110° concealed hinges, pair', 'Hardware', 'Hinges', 'pr', 8.50),
  ('AWI-HW-SLIDE18', 'Drawer Slide 18"', 'Blum Tandem 18" undermount drawer slide, pair', 'Hardware', 'Slides', 'pr', 22.00),
  ('AWI-HW-SLIDE21', 'Drawer Slide 21"', 'Blum Tandem 21" undermount drawer slide, pair', 'Hardware', 'Slides', 'pr', 24.00),
  ('AWI-HW-SLIDE24', 'Drawer Slide 24"', 'Blum Tandem 24" undermount drawer slide, pair', 'Hardware', 'Slides', 'pr', 26.50),
  ('AWI-HW-PULLROD5', 'Cabinet Pull 5"', 'Bar pull handle, 5" center-to-center, brushed nickel', 'Hardware', 'Pulls', 'ea', 6.75),
  ('AWI-HW-KNOB', 'Cabinet Knob', 'Round knob, 1-1/4" diameter, brushed nickel', 'Hardware', 'Knobs', 'ea', 4.25),
  -- Sheet Goods
  ('AWI-SG-PLY3/4', 'Plywood 3/4" 4x8', 'Cabinet-grade birch plywood, 3/4" x 4'' x 8''', 'Sheet Goods', 'Plywood', 'ea', 68.00),
  ('AWI-SG-PLY1/2', 'Plywood 1/2" 4x8', 'Cabinet-grade birch plywood, 1/2" x 4'' x 8''', 'Sheet Goods', 'Plywood', 'ea', 52.00),
  ('AWI-SG-MDF3/4', 'MDF 3/4" 4x8', 'Medium-density fiberboard, 3/4" x 4'' x 8''', 'Sheet Goods', 'MDF', 'ea', 42.00),
  ('AWI-SG-MELA', 'Melamine Sheet 4x8', 'White melamine particleboard, 3/4" x 4'' x 8''', 'Sheet Goods', 'Melamine', 'ea', 38.00),
  -- Countertops
  ('AWI-CT-LAM', 'Laminate Countertop LF', 'Post-form laminate countertop, per linear foot', 'Countertops', 'Laminate', 'lf', 28.00),
  ('AWI-CT-GRANITE', 'Granite Countertop SF', 'Installed granite countertop, per square foot', 'Countertops', 'Stone', 'sf', 65.00),
  ('AWI-CT-QUARTZ', 'Quartz Countertop SF', 'Installed quartz countertop, per square foot', 'Countertops', 'Quartz', 'sf', 72.00),
  -- Trim & Molding
  ('AWI-TR-CROWN LF', 'Crown Molding LF', 'Cabinet crown molding, per linear foot', 'Trim & Molding', 'Crown', 'lf', 4.50),
  ('AWI-TR-TOEKICK', 'Toe Kick LF', 'Finished toe kick board, per linear foot', 'Trim & Molding', 'Toe Kick', 'lf', 3.25),
  ('AWI-TR-LIGHTRL', 'Light Rail LF', 'Under-cabinet light rail molding, per linear foot', 'Trim & Molding', 'Light Rail', 'lf', 3.75)
ON CONFLICT DO NOTHING;
