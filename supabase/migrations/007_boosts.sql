-- ── BOOSTS (Stripe payments) ──
-- Run in: https://supabase.com/dashboard/project/ubrsnymjvgasneeuqewv/sql

CREATE TABLE boosts (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_id   uuid REFERENCES services(id) ON DELETE SET NULL,
  stripe_session_id text,
  stripe_payment_id text,
  status       text NOT NULL DEFAULT 'pending',  -- pending | active | expired
  started_at   timestamptz,
  expires_at   timestamptz,
  amount_ils   int,
  created_at   timestamptz DEFAULT now()
);
ALTER TABLE boosts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "boosts_own" ON boosts FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "boosts_insert_own" ON boosts FOR INSERT WITH CHECK (user_id = auth.uid());

-- Admin can see all
CREATE POLICY "boosts_admin" ON boosts FOR SELECT USING (auth.jwt()->>'email' = 'shalevgafko@gmail.com');

-- Index for fast feed queries
CREATE INDEX IF NOT EXISTS idx_boosts_active ON boosts (expires_at) WHERE status = 'active';
