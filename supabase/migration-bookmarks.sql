-- Run this once in Supabase Dashboard -> SQL Editor
-- Adds the bookmarks table for "Save for Later" questions.

CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS bookmarks_user_created_idx
  ON bookmarks (user_id, created_at DESC);

ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
GRANT ALL PRIVILEGES ON TABLE bookmarks TO service_role;
