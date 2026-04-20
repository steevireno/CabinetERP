
/*
  # Recover orphaned auth users

  Two auth users exist without profiles or companies. This migration creates
  a company and profile for each so they can use the application.

  - srusso@kkrafters.com → company "KKrafters", role owner
  - test@test.com → company "Test Company", role owner
*/

INSERT INTO companies (id, name, slug, email)
VALUES
  (gen_random_uuid(), 'KKrafters', 'kkrafters-' || extract(epoch from now())::bigint, 'srusso@kkrafters.com'),
  (gen_random_uuid(), 'Test Company', 'test-company-' || (extract(epoch from now())::bigint + 1), 'test@test.com')
ON CONFLICT DO NOTHING;

INSERT INTO profiles (id, company_id, first_name, last_name, email, role)
SELECT
  '1519aa00-09cc-4bb7-a555-fea91234f6ff',
  c.id,
  'S',
  'Russo',
  'srusso@kkrafters.com',
  'owner'
FROM companies c WHERE c.email = 'srusso@kkrafters.com'
ON CONFLICT (id) DO NOTHING;

INSERT INTO profiles (id, company_id, first_name, last_name, email, role)
SELECT
  '7000e4e5-38b1-43df-ba9b-5b482ec887d8',
  c.id,
  'Test',
  'User',
  'test@test.com',
  'owner'
FROM companies c WHERE c.email = 'test@test.com'
ON CONFLICT (id) DO NOTHING;
