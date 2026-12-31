-- UntilHired PostgreSQL Schema for Supabase
-- Run this in Supabase Dashboard -> SQL Editor

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  display_name text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  preferred_language text NOT NULL DEFAULT 'te' CHECK (preferred_language IN ('en', 'te')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_uidx
  ON users (lower(username));

-- 2. Categories
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_te text NOT NULL,
  name_en text NOT NULL,
  sort_order int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Subcategories (Months or custom topics)
CREATE TABLE IF NOT EXISTS subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  month int CHECK (month IS NULL OR (month >= 1 AND month <= 12)),
  year int,
  sort_order int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, year, month, name)
);

-- 4. Upload Batches
CREATE TABLE IF NOT EXISTS upload_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  language text NOT NULL CHECK (language IN ('en', 'te')),
  file_names text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Questions
CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subcategory_id uuid NOT NULL REFERENCES subcategories(id) ON DELETE CASCADE,
  language text NOT NULL CHECK (language IN ('en', 'te')),
  text text NOT NULL,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text NOT NULL,
  option_d text NOT NULL,
  answer text NOT NULL CHECK (answer IN ('A', 'B', 'C', 'D')),
  explanation text NOT NULL,
  source_line text,
  source_page int,
  note text,
  upload_batch_id uuid REFERENCES upload_batches(id) ON DELETE SET NULL,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Attempts
CREATE TABLE IF NOT EXISTS attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  chosen_option text NOT NULL CHECK (chosen_option IN ('A', 'B', 'C', 'D')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS attempts_user_question_idx
  ON attempts (user_id, question_id, created_at);

CREATE INDEX IF NOT EXISTS questions_sub_lang_del_idx
  ON questions (subcategory_id, language, is_deleted);

CREATE INDEX IF NOT EXISTS resets_user_sub_lang_idx
  ON resets (user_id, subcategory_id, language, reset_at DESC);

-- 7. Resets
CREATE TABLE IF NOT EXISTS resets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subcategory_id uuid NOT NULL REFERENCES subcategories(id) ON DELETE CASCADE,
  language text NOT NULL CHECK (language IN ('en', 'te')),
  reset_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Streak Days (India time dates)
CREATE TABLE IF NOT EXISTS streak_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  streak_date date NOT NULL,
  completed boolean NOT NULL DEFAULT true,
  UNIQUE (user_id, streak_date)
);

-- 9. Reports
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  note text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Bookmarks
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS bookmarks_user_created_idx
  ON bookmarks (user_id, created_at DESC);

-- Enable Row Level Security with NO public access (server-only access via service_role)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE upload_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE streak_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- Grant server-side service_role access (anon/authenticated remain blocked)
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- Seed 13 starting categories (from PRD.md)
INSERT INTO categories (slug, name_te, name_en, sort_order) VALUES
  ('telangana-special', 'తెలంగాణ ప్రత్యేకం', 'Telangana Special', 1),
  ('summits-meetings-forums', 'సదస్సులు, సమావేశాలు, వేదికలు', 'Summits, Meetings and Forums', 2),
  ('schemes-policies-laws-portals', 'పథకాలు, విధానాలు, చట్టాలు, పోర్టళ్లు', 'Schemes, Policies, Laws and Portals', 3),
  ('national-affairs-states', 'జాతీయ అంశాలు, రాష్ట్రాలు', 'National Affairs and States', 4),
  ('international-relations-agreements', 'అంతర్జాతీయ సంబంధాలు, ఒప్పందాలు', 'International Relations and Agreements', 5),
  ('economy-banking', 'ఆర్థిక వ్యవస్థ, బ్యాంకింగ్', 'Economy and Banking', 6),
  ('indices-rankings-reports', 'సూచీలు, ర్యాంకులు, నివేదికలు', 'Indices, Rankings and Reports', 7),
  ('science-space-environment', 'సైన్స్, అంతరిక్షం, పర్యావరణం', 'Science, Space and Environment', 8),
  ('defence-exercises-weapons', 'రక్షణ – విన్యాసాలు, ఆయుధాలు', 'Defence: Exercises and Weapons', 9),
  ('appointments-resignations', 'నియామకాలు, రాజీనామాలు', 'Appointments and Resignations', 10),
  ('awards-honours', 'అవార్డులు, గౌరవాలు', 'Awards and Honours', 11),
  ('sports', 'క్రీడలు', 'Sports', 12),
  ('days-themes-obituaries-books', 'దినోత్సవాలు, థీమ్‌లు, మరణాలు, పుస్తకాలు', 'Days, Themes, Obituaries and Books', 13)
ON CONFLICT (slug) DO NOTHING;

-- Seed January to December (2026) for every category
INSERT INTO subcategories (category_id, name, month, year, sort_order)
SELECT
  c.id,
  m.name,
  m.month_num,
  2026,
  m.month_num
FROM categories c
CROSS JOIN (
  VALUES
    (1, 'January'),
    (2, 'February'),
    (3, 'March'),
    (4, 'April'),
    (5, 'May'),
    (6, 'June'),
    (7, 'July'),
    (8, 'August'),
    (9, 'September'),
    (10, 'October'),
    (11, 'November'),
    (12, 'December')
) AS m(month_num, name)
ON CONFLICT (category_id, year, month, name) DO NOTHING;
