-- Standalone SIWE wallet link + on-demand plot NFT log indexer checkpoint.
-- COMMITTED ONLY — do not apply from agents.

CREATE TABLE IF NOT EXISTS public.wallet_link_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  nonce TEXT NOT NULL UNIQUE,
  issued_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  join_domain TEXT NOT NULL,
  chain_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT wallet_link_challenges_wallet_lower CHECK (wallet_address = lower(btrim(wallet_address)))
);

CREATE INDEX IF NOT EXISTS idx_wallet_link_challenges_user
  ON public.wallet_link_challenges (user_id, created_at DESC);

ALTER TABLE public.wallet_link_challenges ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.plot_nft_indexer_checkpoints (
  chain_id TEXT NOT NULL,
  contract_address TEXT NOT NULL,
  start_block BIGINT NOT NULL,
  last_scanned_block BIGINT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (chain_id, contract_address),
  CONSTRAINT plot_nft_indexer_contract_lower CHECK (contract_address = lower(btrim(contract_address)))
);

INSERT INTO public.plot_nft_indexer_checkpoints (chain_id, contract_address, start_block, last_scanned_block)
VALUES ('84532', '0x568c850757082d3f6e756cd9b86e042e036b7269', 68270022, 68270021)
ON CONFLICT (chain_id, contract_address) DO NOTHING;

INSERT INTO public.activation_platform_config (config_key, config_value)
VALUES
  ('plot_nft_chain_id', '84532'),
  ('plot_nft_contract_address', '0x568c850757082d3f6e756cd9b86e042e036b7269'),
  ('plot_nft_indexer_start_block', '68270022')
ON CONFLICT (config_key) DO UPDATE
SET config_value = EXCLUDED.config_value,
    updated_at = NOW();

COMMENT ON TABLE public.wallet_link_challenges IS
  'SIWE challenges for standalone wallet_links (no NFT ownership required).';