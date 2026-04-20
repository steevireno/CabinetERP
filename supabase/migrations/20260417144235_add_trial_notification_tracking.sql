/*
  # Add Trial Notification Tracking

  ## Purpose
  Track which trial expiration notification emails have been sent to each company
  so we don't send duplicates when the scheduled function runs.

  ## New Tables
  - `trial_notifications_sent`
    - `id` (uuid, primary key)
    - `company_id` (uuid, FK to companies)
    - `notification_type` (text) — '3_days', '1_day', 'expired'
    - `sent_at` (timestamptz) — when the email was dispatched

  ## Security
  - RLS enabled; only service role can insert/select (used by edge function only)
*/

CREATE TABLE IF NOT EXISTS trial_notifications_sent (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  notification_type text NOT NULL CHECK (notification_type IN ('3_days', '1_day', 'expired')),
  sent_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, notification_type)
);

ALTER TABLE trial_notifications_sent ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage trial notifications"
  ON trial_notifications_sent
  FOR SELECT
  TO authenticated
  USING (false);
