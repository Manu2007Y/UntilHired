-- Run this once in Supabase Dashboard -> SQL Editor
-- Adds per-user preferred_language (default 'te') and performance indexes.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS preferred_language text NOT NULL DEFAULT 'te'
  CHECK (preferred_language IN ('en', 'te'));

CREATE INDEX IF NOT EXISTS questions_sub_lang_del_idx
  ON questions (subcategory_id, language, is_deleted);

CREATE INDEX IF NOT EXISTS resets_user_sub_lang_idx
  ON resets (user_id, subcategory_id, language, reset_at DESC);
