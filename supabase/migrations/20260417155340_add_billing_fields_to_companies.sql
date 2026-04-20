/*
  # Add billing fields to companies

  ## Summary
  Adds Stripe-related billing fields to the companies table to support
  subscription management, payment tracking, and plan enforcement.

  ## New Columns on companies
  - `subscription_plan` already exists — used to store 'starter' | 'pro' | 'enterprise'
  - `stripe_customer_id` (text) — Stripe customer ID for billing lookups
  - `stripe_subscription_id` (text) — Stripe subscription ID for managing the active sub
  - `billing_email` (text) — Email used for billing/invoices (may differ from company email)

  ## Notes
  - All nullable; populated when customer adds payment method
  - Existing rows default to NULL (no Stripe linkage until they subscribe)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'stripe_customer_id'
  ) THEN
    ALTER TABLE companies ADD COLUMN stripe_customer_id text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'stripe_subscription_id'
  ) THEN
    ALTER TABLE companies ADD COLUMN stripe_subscription_id text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'billing_email'
  ) THEN
    ALTER TABLE companies ADD COLUMN billing_email text;
  END IF;
END $$;
