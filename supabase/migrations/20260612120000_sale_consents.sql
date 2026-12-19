-- EU 14-day withdrawal waiver consent log (informational; not enforced on-chain).
-- COMMITTED ONLY — do not apply from agents.

CREATE TABLE IF NOT EXISTS public.sale_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  terms_version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_hash TEXT,
  CONSTRAINT sale_consents_wallet_lower CHECK (wallet_address = lower(btrim(wallet_address)))
);

CREATE INDEX IF NOT EXISTS idx_sale_consents_user ON public.sale_consents (user_id, accepted_at DESC);
CREATE INDEX IF NOT EXISTS idx_sale_consents_wallet ON public.sale_consents (wallet_address, accepted_at DESC);

ALTER TABLE public.sale_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY sale_consents_select_own ON public.sale_consents
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

COMMENT ON TABLE public.sale_consents IS
  'Records EU statutory waiver of withdrawal for digital-title USDC checkout (informational; contract does not read).';