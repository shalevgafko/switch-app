-- ── REFERRAL SYSTEM ──
-- Run in: https://supabase.com/dashboard/project/ubrsnymjvgasneeuqewv/sql

CREATE TABLE referrals (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_id  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at   timestamptz DEFAULT now(),
  UNIQUE (referred_id)  -- each person can only be referred once
);
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
-- referrer can see their own referrals
CREATE POLICY "ref_select_own" ON referrals FOR SELECT USING (referrer_id = auth.uid());
-- new user inserts their own referral record
CREATE POLICY "ref_insert_self" ON referrals FOR INSERT WITH CHECK (referred_id = auth.uid());
