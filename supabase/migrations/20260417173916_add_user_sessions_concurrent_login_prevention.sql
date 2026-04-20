/*
  # Add User Sessions Table for Concurrent Login Prevention

  ## Purpose
  Prevents multiple people from sharing the same login credentials simultaneously.
  When a user logs in, a unique session token is written to this table.
  If a second login occurs for the same user, the token is replaced, invalidating
  the first session. The first session detects the mismatch and is signed out.

  ## New Tables
  - `user_sessions`
    - `user_id` (uuid, FK to auth.users, unique) — one active session per user
    - `session_token` (text) — random UUID written at login time
    - `last_seen_at` (timestamptz) — updated periodically to track activity
    - `created_at` (timestamptz)

  ## Security
  - RLS enabled; users can only read/write their own session row
*/

CREATE TABLE IF NOT EXISTS user_sessions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  session_token text NOT NULL DEFAULT '',
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own session"
  ON user_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own session"
  ON user_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own session"
  ON user_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own session"
  ON user_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
