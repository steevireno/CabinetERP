/*
  # Add unique constraint to shop_stages

  Prevents duplicate stage names per company by adding a unique index
  on (company_id, name).
*/

CREATE UNIQUE INDEX IF NOT EXISTS shop_stages_company_name_unique
  ON shop_stages (company_id, name);
