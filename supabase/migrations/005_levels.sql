-- ── LEVELS & VERIFIED ──
-- Run in: https://supabase.com/dashboard/project/ubrsnymjvgasneeuqewv/sql

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS completed_deals int DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avg_rating numeric DEFAULT 0;
