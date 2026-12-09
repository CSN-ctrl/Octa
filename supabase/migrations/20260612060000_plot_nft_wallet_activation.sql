-- =============================================================================
-- Sarakt Tribal Stage ERC-721 backend: wallet links, land plot activation, transfer
-- hook, area indexer, sale-rank fix, permit-follows-plot, seed land plots up to type cap (5000).
-- Wave 1 *sale* caps (e.g. 25) are on-chain only; see shared/sarakt-tribal-wave1-sale-target.json.
-- COMMITTED ONLY — do not apply from agents.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tribal ERC-721 id scheme: tokenId = type_base + serial (land base 0).
-- phase1_sellable_plot_id_max() unchanged — see PR open questions.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sarakt_nft_type_config (
  kind TEXT PRIMARY KEY,
  type_base BIGINT NOT NULL,
  supply_cap INTEGER NOT NULL CHECK (supply_cap >= 0),
  display_type TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO public.sarakt_nft_type_config (kind, type_base, supply_cap, display_type, sort_order)
VALUES
  ('land_plot', 0, 5000, 'Land Plot', 1),
  ('permit_charter', 1000000, 5000, 'Permit/Charter', 2),
  ('building', 2000000, 5000, 'Building', 3),
  ('seat_of_power', 3000000, 0, 'Seat of Power', 4)
ON CONFLICT (kind) DO UPDATE
SET type_base = EXCLUDED.type_base,
    supply_cap = EXCLUDED.supply_cap,
    display_type = EXCLUDED.display_type,
    sort_order = EXCLUDED.sort_order;

CREATE TABLE IF NOT EXISTS public.sarakt_nft_subtype_defs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL REFERENCES public.sarakt_nft_type_config(kind) ON DELETE CASCADE,
  subtype_key TEXT NOT NULL,
  display_label TEXT NOT NULL,
  id_min BIGINT,
  id_max BIGINT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT sarakt_nft_subtype_defs_unique_key UNIQUE (kind, subtype_key),
  CONSTRAINT sarakt_nft_subtype_defs_range_order CHECK (
    id_min IS NULL OR id_max IS NULL OR id_min <= id_max
  )
);

INSERT INTO public.sarakt_nft_subtype_defs (kind, subtype_key, display_label, sort_order)
VALUES
  ('permit_charter', 'freedman_seal', 'Freedman Seal', 1),
  ('permit_charter', 'artisan_tamga', 'Artisan Tamga', 2),
  ('permit_charter', 'bagatur_noble_charter', 'Bagatur Noble Charter', 3),
  ('building', 'felt_yurt', 'Felt Yurt', 1),
  ('building', 'horse_corral', 'Horse Corral', 2),
  ('building', 'kurgan_granary', 'Kurgan Granary', 3),
  ('building', 'tannery', 'Tannery', 4),
  ('building', 'steppe_forge', 'Steppe Forge', 5),
  ('building', 'bagatur_barracks', 'Bagatur Barracks', 6),
  ('building', 'aul_palisade', 'Aul Palisade', 7),
  ('building', 'caravan_waystation', 'Caravan Waystation', 8),
  ('seat_of_power', 'khans_ordu', 'Khan''s Ordu', 1),
  ('seat_of_power', 'tangra_sanctuary', 'Tangra Sanctuary', 2)
ON CONFLICT (kind, subtype_key) DO UPDATE
SET display_label = EXCLUDED.display_label,
    sort_order = EXCLUDED.sort_order;

CREATE OR REPLACE FUNCTION public.sarakt_nft_supply_cap(p_kind TEXT)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.supply_cap FROM public.sarakt_nft_type_config c WHERE c.kind = p_kind;
$$;

CREATE OR REPLACE FUNCTION public.land_plot_id_max()
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT public.sarakt_nft_supply_cap('land_plot'); $$;

CREATE OR REPLACE FUNCTION public.sarakt_token_kind(p_token_id BIGINT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cfg RECORD;
  v_serial BIGINT;
BEGIN
  IF p_token_id IS NULL OR p_token_id < 1 THEN
    RETURN NULL;
  END IF;

  FOR v_cfg IN
    SELECT kind, type_base, supply_cap
    FROM public.sarakt_nft_type_config
    ORDER BY type_base DESC
  LOOP
    IF p_token_id > v_cfg.type_base THEN
      v_serial := p_token_id - v_cfg.type_base;
      IF v_serial >= 1 AND v_serial <= v_cfg.supply_cap THEN
        RETURN v_cfg.kind;
      END IF;
      RETURN NULL;
    END IF;
  END LOOP;

  IF p_token_id <= public.sarakt_nft_supply_cap('land_plot') THEN
    RETURN 'land_plot';
  END IF;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_land_plot_id(p_plot_id INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.sarakt_token_kind(p_plot_id::bigint) = 'land_plot';
$$;

CREATE OR REPLACE FUNCTION public.is_sarakt_erc721_token_id(p_token_id INTEGER)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.sarakt_token_kind(p_token_id::bigint) IS NOT NULL;
$$;

CREATE TABLE IF NOT EXISTS public.nft_tokens (
  token_id BIGINT PRIMARY KEY,
  kind TEXT NOT NULL REFERENCES public.sarakt_nft_type_config(kind),
  serial INTEGER NOT NULL CHECK (serial >= 1),
  subtype_key TEXT,
  owner_wallet TEXT,
  first_minted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT nft_tokens_non_land CHECK (kind <> 'land_plot'),
  CONSTRAINT nft_tokens_wallet_lower CHECK (
    owner_wallet IS NULL OR owner_wallet = lower(btrim(owner_wallet))
  )
);

CREATE INDEX IF NOT EXISTS idx_nft_tokens_owner ON public.nft_tokens (lower(owner_wallet));
CREATE INDEX IF NOT EXISTS idx_nft_tokens_kind ON public.nft_tokens (kind);

ALTER TABLE public.nft_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY nft_tokens_select_public ON public.nft_tokens
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS public.sarakt_nft_listing_prices (
  kind TEXT PRIMARY KEY REFERENCES public.sarakt_nft_type_config(kind),
  price_usdc NUMERIC CHECK (price_usdc IS NULL OR price_usdc >= 0),
  currency TEXT NOT NULL DEFAULT 'USDC',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.sarakt_nft_listing_prices ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.plots
  ADD COLUMN IF NOT EXISTS area_m2 NUMERIC NOT NULL DEFAULT 500;

COMMENT ON COLUMN public.plots.area_m2 IS
  'Land plot area in m² (minimum 500; indexer updates from on-chain areaOf / extendArea).';

-- ---------------------------------------------------------------------------
-- First sale timestamp (stable sale rank; never use plots.updated_at for rank)
-- ---------------------------------------------------------------------------
ALTER TABLE public.plots
  ADD COLUMN IF NOT EXISTS plot_first_sale_at TIMESTAMPTZ;

COMMENT ON COLUMN public.plots.plot_first_sale_at IS
  'Set once on first mint/sale/ownership assignment; used for v_plot_sale_ranks ordering.';

UPDATE public.plots p
SET plot_first_sale_at = sub.first_at
FROM (
  SELECT pp.plot_id, MIN(pp.created_at) AS first_at
  FROM public.plot_purchases pp
  WHERE pp.status IN ('completed', 'confirmed')
  GROUP BY pp.plot_id
) sub
WHERE p.id = sub.plot_id
  AND p.plot_first_sale_at IS NULL;

CREATE OR REPLACE VIEW public.v_plot_sale_ranks AS
WITH sold AS (
  SELECT
    p.id AS plot_id,
    lower(p.owner_wallet) AS owner_wallet,
    COALESCE(
      p.plot_first_sale_at,
      (
        SELECT MIN(pp.created_at)
        FROM public.plot_purchases pp
        WHERE pp.plot_id = p.id
          AND pp.status IN ('completed', 'confirmed')
      ),
      p.created_at
    ) AS sold_at
  FROM public.plots p
  WHERE public.is_phase1_sellable_plot(p.id)
    AND p.owner_wallet IS NOT NULL
    AND btrim(p.owner_wallet) <> ''
)
SELECT
  plot_id,
  owner_wallet,
  sold_at,
  ROW_NUMBER() OVER (ORDER BY sold_at ASC, plot_id ASC)::INTEGER AS sale_rank
FROM sold;

-- ---------------------------------------------------------------------------
-- Signature-verified wallet links (ownership paths; not user_wallets spoof)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallet_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  signature_hash TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT wallet_links_wallet_lower CHECK (wallet_address = lower(btrim(wallet_address))),
  CONSTRAINT wallet_links_user_wallet_unique UNIQUE (user_id, wallet_address)
);

CREATE INDEX IF NOT EXISTS idx_wallet_links_wallet ON public.wallet_links (wallet_address);
CREATE INDEX IF NOT EXISTS idx_wallet_links_user ON public.wallet_links (user_id, verified_at DESC);

ALTER TABLE public.wallet_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY wallet_links_select_own ON public.wallet_links
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_dashboard_admin());

-- Inserts/updates via service role API only (no client write policies).

CREATE OR REPLACE FUNCTION public.resolve_verified_auth_user_wallet(
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NULLIF(btrim(lower(wl.wallet_address)), '')
  FROM public.wallet_links wl
  WHERE wl.user_id = p_user_id
  ORDER BY wl.verified_at DESC, wl.created_at DESC
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_verified_auth_user_wallet(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_verified_auth_user_wallet(UUID) TO authenticated;

COMMENT ON FUNCTION public.resolve_auth_user_wallet(UUID) IS
  'Legacy resolver: user_wallets + ownership_registry email fallback. Used for node onboarding UX; '
  'do not use for plot ownership or residential claims — use resolve_verified_auth_user_wallet.';

-- ---------------------------------------------------------------------------
-- Plot activation (SIWE-gated; one active row per plot)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plot_activation_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plot_id INTEGER NOT NULL,
  wallet_address TEXT NOT NULL,
  nonce TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  join_domain TEXT NOT NULL,
  chain_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT plot_activation_challenges_plot_range CHECK (
    public.is_land_plot_id(plot_id)
  ),
  CONSTRAINT plot_activation_challenges_wallet_lower CHECK (wallet_address = lower(btrim(wallet_address))),
  CONSTRAINT plot_activation_challenges_nonce_unique UNIQUE (nonce)
);

CREATE INDEX IF NOT EXISTS idx_plot_activation_challenges_user_plot
  ON public.plot_activation_challenges (user_id, plot_id, created_at DESC);

ALTER TABLE public.plot_activation_challenges ENABLE ROW LEVEL SECURITY;
-- Server-only writes; no client policies.

CREATE TABLE IF NOT EXISTS public.plot_activations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plot_id INTEGER NOT NULL REFERENCES public.plots(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet TEXT NOT NULL,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deactivated_at TIMESTAMPTZ,
  CONSTRAINT plot_activations_wallet_lower CHECK (wallet = lower(btrim(wallet))),
  CONSTRAINT plot_activations_plot_user_wallet_unique UNIQUE (plot_id, user_id, wallet)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_plot_activations_one_active_per_plot
  ON public.plot_activations (plot_id)
  WHERE deactivated_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_plot_activations_user_active
  ON public.plot_activations (user_id)
  WHERE deactivated_at IS NULL;

ALTER TABLE public.plot_activations ENABLE ROW LEVEL SECURITY;

CREATE POLICY plot_activations_select_own ON public.plot_activations
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_dashboard_admin());

-- ---------------------------------------------------------------------------
-- NFT transfer idempotency + ownership/activation updates (indexer RPC)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plot_nft_transfer_events (
  tx_hash TEXT NOT NULL,
  log_index INTEGER NOT NULL,
  plot_id INTEGER NOT NULL,
  from_wallet TEXT NOT NULL,
  to_wallet TEXT NOT NULL,
  block_number INTEGER,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tx_hash, log_index)
);

CREATE INDEX IF NOT EXISTS idx_plot_nft_transfer_events_plot
  ON public.plot_nft_transfer_events (plot_id, block_number DESC NULLS LAST);

CREATE OR REPLACE FUNCTION public.user_is_active_verified_plot_holder(
  p_plot_id INTEGER,
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.plot_activations pa
    INNER JOIN public.plots p ON p.id = pa.plot_id
    WHERE pa.plot_id = p_plot_id
      AND pa.user_id = p_user_id
      AND pa.deactivated_at IS NULL
      AND lower(btrim(p.owner_wallet)) = lower(btrim(pa.wallet))
  );
$$;

REVOKE ALL ON FUNCTION public.user_is_active_verified_plot_holder(INTEGER, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.user_is_active_verified_plot_holder(INTEGER, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.count_land_plots_owned_by_wallet(p_wallet TEXT)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INTEGER
  FROM public.plots p
  WHERE public.is_land_plot_id(p.id)
    AND lower(btrim(p.owner_wallet)) = lower(btrim(p_wallet))
    AND btrim(p.owner_wallet) <> '';
$$;

REVOKE ALL ON FUNCTION public.count_land_plots_owned_by_wallet(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_land_plots_owned_by_wallet(TEXT) TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.sarakt_building_prerequisite_met(p_wallet TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.count_land_plots_owned_by_wallet(p_wallet) >= 1;
$$;

CREATE OR REPLACE FUNCTION public.sarakt_seat_prerequisite_met(p_wallet TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.count_land_plots_owned_by_wallet(p_wallet) >= 3;
$$;

REVOKE ALL ON FUNCTION public.sarakt_building_prerequisite_met(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sarakt_seat_prerequisite_met(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sarakt_building_prerequisite_met(TEXT) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.sarakt_seat_prerequisite_met(TEXT) TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.get_sarakt_nft_prerequisites(p_wallet TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'wallet_address', NULLIF(lower(btrim(p_wallet)), ''),
    'land_plots_held', public.count_land_plots_owned_by_wallet(p_wallet),
    'building_prerequisite_met', public.sarakt_building_prerequisite_met(p_wallet),
    'seat_prerequisite_met', public.sarakt_seat_prerequisite_met(p_wallet),
    'building_requires_land_plots', 1,
    'seat_requires_land_plots', 3
  );
$$;

REVOKE ALL ON FUNCTION public.get_sarakt_nft_prerequisites(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_sarakt_nft_prerequisites(TEXT) TO authenticated;

-- Permit follows the plot: approved residential on plot_id counts for current verified holder.
CREATE OR REPLACE FUNCTION public.plot_has_approved_residential_permit(
  p_plot_id INTEGER,
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN NOT public.basic_residential_requires_approved_residential_permit() THEN true
  ELSE EXISTS (
    SELECT 1
    FROM public.plot_permit_applications a
    WHERE a.plot_id = p_plot_id
      AND a.status = 'approved'::public.permit_application_status
      AND a.assigned_type = 'residential'::public.permit_plot_type
  )
  AND public.user_is_active_verified_plot_holder(p_plot_id, p_user_id)
  END;
$$;

-- Residential eligibility / claims: verified wallet only
CREATE OR REPLACE FUNCTION public.get_basic_residential_eligibility(
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet TEXT;
  v_cap INTEGER := public.basic_residential_plot_sale_cap();
  v_plots JSONB;
BEGIN
  IF p_user_id IS NULL
     OR (p_user_id <> auth.uid() AND NOT public.is_dashboard_admin()) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  v_wallet := public.resolve_verified_auth_user_wallet(p_user_id);
  IF v_wallet IS NULL THEN
    RETURN jsonb_build_object('cap', v_cap, 'wallet_address', NULL, 'plots', '[]'::jsonb);
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'plot_id', r.plot_id,
        'sale_rank', r.sale_rank,
        'eligible',
          (
            r.sale_rank <= v_cap
            AND public.plot_has_approved_residential_permit(r.plot_id, p_user_id)
            AND NOT EXISTS (
              SELECT 1 FROM public.basic_residential_unit_claims c
              WHERE c.plot_id = r.plot_id
            )
          ),
        'approved_residential_permit', public.plot_has_approved_residential_permit(r.plot_id, p_user_id),
        'claimed', EXISTS (
          SELECT 1 FROM public.basic_residential_unit_claims c
          WHERE c.plot_id = r.plot_id
        )
      )
      ORDER BY r.sale_rank ASC, r.plot_id ASC
    ),
    '[]'::jsonb
  )
  INTO v_plots
  FROM public.v_plot_sale_ranks r
  WHERE r.owner_wallet = v_wallet;

  RETURN jsonb_build_object(
    'cap', v_cap,
    'wallet_address', v_wallet,
    'plots', v_plots
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_basic_residential_unit(p_plot_id INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_wallet TEXT;
  v_id UUID;
  v_row JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated' USING ERRCODE = '42501';
  END IF;

  IF p_plot_id IS NULL OR NOT public.is_phase1_sellable_plot(p_plot_id) THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_plot_id');
  END IF;

  v_wallet := public.resolve_verified_auth_user_wallet(v_uid);
  IF v_wallet IS NULL THEN
    RAISE EXCEPTION 'basic_residential_ineligible' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.basic_residential_unit_claims (user_id, wallet_address, plot_id)
  VALUES (v_uid, v_wallet, p_plot_id)
  RETURNING id INTO v_id;

  SELECT public.get_basic_residential_eligibility(v_uid) INTO v_row;

  RETURN jsonb_build_object('success', true, 'claim_id', v_id, 'plot_id', p_plot_id, 'eligibility', v_row);
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success', false, 'error', 'already_claimed');
  WHEN SQLSTATE '23514' THEN
    RAISE;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_basic_residential_unit(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_basic_residential_unit(INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION public.set_plot_first_sale_at_if_null(p_plot_id INTEGER, p_at TIMESTAMPTZ)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.plots
  SET plot_first_sale_at = COALESCE(plot_first_sale_at, p_at)
  WHERE id = p_plot_id
    AND plot_first_sale_at IS NULL;
$$;

REVOKE ALL ON FUNCTION public.set_plot_first_sale_at_if_null(INTEGER, TIMESTAMPTZ) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_plot_first_sale_at_if_null(INTEGER, TIMESTAMPTZ) TO service_role;

CREATE OR REPLACE FUNCTION public.apply_plot_nft_transfer(
  p_plot_id INTEGER,
  p_from_wallet TEXT,
  p_to_wallet TEXT,
  p_block_number INTEGER,
  p_tx_hash TEXT,
  p_log_index INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from TEXT := lower(btrim(COALESCE(p_from_wallet, '')));
  v_to TEXT := lower(btrim(COALESCE(p_to_wallet, '')));
  v_hash TEXT := lower(btrim(COALESCE(p_tx_hash, '')));
  v_log INTEGER := COALESCE(p_log_index, -1);
  v_rows INTEGER;
  v_cached_block INT;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_dashboard_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'forbidden');
  END IF;

  IF public.sarakt_token_kind(p_plot_id::bigint) IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'token_outside_erc721_range', 'plot_id', p_plot_id);
  END IF;

  IF v_to = '' OR v_hash = '' OR v_log < 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_input');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.plot_nft_transfer_events e
    WHERE e.tx_hash = v_hash AND e.log_index = v_log
  ) THEN
    RETURN jsonb_build_object('success', true, 'duplicate', true, 'plot_id', p_plot_id);
  END IF;

  IF public.is_land_plot_id(p_plot_id) THEN
    SELECT block_number
    INTO v_cached_block
    FROM public.chain_plot_holdings
    WHERE plot_id = p_plot_id;

    IF v_cached_block IS NOT NULL
       AND p_block_number IS NOT NULL
       AND v_cached_block > p_block_number THEN
      RETURN jsonb_build_object(
        'success', true,
        'note', 'stale event skipped',
        'cached_block', v_cached_block,
        'event_block', p_block_number
      );
    END IF;

    UPDATE public.plots
    SET owner_wallet = v_to,
        booking_status = CASE WHEN v_to <> '' THEN 'purchased' ELSE booking_status END,
        updated_at = NOW()
    WHERE id = p_plot_id;

    GET DIAGNOSTICS v_rows = ROW_COUNT;

    IF v_rows = 0 THEN
      RETURN jsonb_build_object('success', false, 'error', 'plot not found', 'plot_id', p_plot_id);
    END IF;

    PERFORM public.set_plot_first_sale_at_if_null(p_plot_id, NOW());

    INSERT INTO public.chain_plot_holdings (plot_id, owner_wallet, tx_hash, block_number, updated_at)
    VALUES (p_plot_id, v_to, v_hash, p_block_number, NOW())
    ON CONFLICT (plot_id) DO UPDATE
      SET owner_wallet = EXCLUDED.owner_wallet,
          tx_hash = EXCLUDED.tx_hash,
          block_number = EXCLUDED.block_number,
          updated_at = NOW();

    UPDATE public.plot_activations
    SET deactivated_at = NOW()
    WHERE plot_id = p_plot_id
      AND deactivated_at IS NULL
      AND lower(btrim(wallet)) <> v_to;
  ELSE
    INSERT INTO public.nft_tokens (token_id, kind, serial, owner_wallet, first_minted_at)
    VALUES (
      p_plot_id::bigint,
      public.sarakt_token_kind(p_plot_id::bigint),
      (
        p_plot_id::bigint - (
          SELECT c.type_base FROM public.sarakt_nft_type_config c
          WHERE c.kind = public.sarakt_token_kind(p_plot_id::bigint)
        )
      )::integer,
      v_to,
      NOW()
    )
    ON CONFLICT (token_id) DO UPDATE
      SET owner_wallet = EXCLUDED.owner_wallet,
          updated_at = NOW(),
          first_minted_at = COALESCE(public.nft_tokens.first_minted_at, NOW());

    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows = 0 THEN
      RETURN jsonb_build_object('success', false, 'error', 'nft_token upsert failed', 'plot_id', p_plot_id);
    END IF;
  END IF;

  INSERT INTO public.plot_nft_transfer_events (
    tx_hash, log_index, plot_id, from_wallet, to_wallet, block_number
  ) VALUES (
    v_hash, v_log, p_plot_id, v_from, v_to, p_block_number
  );

  PERFORM public.refresh_ilo_stats_from_plot_sales();

  RETURN jsonb_build_object(
    'success', true,
    'plot_id', p_plot_id,
    'from_wallet', v_from,
    'to_wallet', v_to,
    'tx_hash', v_hash,
    'log_index', v_log,
    'block_number', p_block_number,
    'activations_reset', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) TO service_role;

COMMENT ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) IS
  'Indexer RPC: idempotent ERC-721 Transfer handler (tokenId = type_base + serial). Land updates plots; other kinds upsert nft_tokens. Deactivates prior plot_activations on land transfer.';

CREATE TABLE IF NOT EXISTS public.plot_nft_area_events (
  tx_hash TEXT NOT NULL,
  log_index INTEGER NOT NULL,
  plot_id INTEGER NOT NULL,
  area_m2 NUMERIC NOT NULL,
  block_number INTEGER,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tx_hash, log_index)
);

CREATE OR REPLACE FUNCTION public.apply_plot_area_extended(
  p_plot_id INTEGER,
  p_new_area_m2 NUMERIC,
  p_block_number INTEGER,
  p_tx_hash TEXT,
  p_log_index INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hash TEXT := lower(btrim(COALESCE(p_tx_hash, '')));
  v_log INTEGER := COALESCE(p_log_index, -1);
  v_area NUMERIC := p_new_area_m2;
  v_rows INTEGER;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_dashboard_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'forbidden');
  END IF;

  IF NOT public.is_land_plot_id(p_plot_id) THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_land_plot', 'plot_id', p_plot_id);
  END IF;

  IF v_area IS NULL OR v_area < 500 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_area_m2');
  END IF;

  IF v_hash = '' OR v_log < 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_input');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.plot_nft_area_events e
    WHERE e.tx_hash = v_hash AND e.log_index = v_log
  ) THEN
    RETURN jsonb_build_object('success', true, 'duplicate', true, 'plot_id', p_plot_id);
  END IF;

  UPDATE public.plots
  SET area_m2 = v_area,
      updated_at = NOW()
  WHERE id = p_plot_id;

  GET DIAGNOSTICS v_rows = ROW_COUNT;

  IF v_rows = 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'plot not found', 'plot_id', p_plot_id);
  END IF;

  INSERT INTO public.plot_nft_area_events (tx_hash, log_index, plot_id, area_m2, block_number)
  VALUES (v_hash, v_log, p_plot_id, v_area, p_block_number);

  RETURN jsonb_build_object(
    'success', true,
    'plot_id', p_plot_id,
    'area_m2', v_area,
    'tx_hash', v_hash,
    'log_index', v_log,
    'block_number', p_block_number
  );
END;
$$;

REVOKE ALL ON FUNCTION public.apply_plot_area_extended(INTEGER, NUMERIC, INTEGER, TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_plot_area_extended(INTEGER, NUMERIC, INTEGER, TEXT, INTEGER) TO service_role;

COMMENT ON FUNCTION public.apply_plot_area_extended(INTEGER, NUMERIC, INTEGER, TEXT, INTEGER) IS
  'Indexer RPC: idempotent land area sync from extendArea / areaOf (ERC-4906 MetadataUpdate on-chain).';

-- patch purchase_plot + sync_chain_plot_ownership to set plot_first_sale_at
CREATE OR REPLACE FUNCTION public.sync_chain_plot_ownership(
  p_plot_id      INTEGER,
  p_owner_wallet TEXT,
  p_tx_hash      TEXT,
  p_block_number INTEGER DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet      TEXT    := lower(trim(p_owner_wallet));
  v_hash        TEXT    := lower(trim(p_tx_hash));
  v_rows        INTEGER;
  v_cache_block INT;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_dashboard_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'forbidden');
  END IF;

  IF p_plot_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'plot_id required');
  END IF;

  IF NOT public.is_phase1_sellable_plot(p_plot_id) THEN
    RETURN jsonb_build_object('success', false, 'error', 'plot_outside_phase1_cap', 'plot_id', p_plot_id);
  END IF;

  IF v_wallet IS NULL OR v_wallet = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'owner_wallet required');
  END IF;
  IF v_hash IS NULL OR v_hash = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'tx_hash required');
  END IF;

  SELECT block_number
  INTO   v_cache_block
  FROM   public.chain_plot_holdings
  WHERE  plot_id = p_plot_id;

  IF v_cache_block IS NOT NULL
     AND p_block_number IS NOT NULL
     AND v_cache_block > p_block_number THEN
    RETURN jsonb_build_object(
      'success',      true,
      'note',         'stale event skipped',
      'cached_block', v_cache_block,
      'event_block',  p_block_number
    );
  END IF;

  UPDATE public.plots
  SET    owner_wallet = v_wallet,
         updated_at   = NOW()
  WHERE  id = p_plot_id;

  GET DIAGNOSTICS v_rows = ROW_COUNT;

  IF v_rows = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error',   'plot not found',
      'plot_id', p_plot_id
    );
  END IF;

  PERFORM public.set_plot_first_sale_at_if_null(p_plot_id, NOW());

  INSERT INTO public.chain_plot_holdings (
    plot_id, owner_wallet, tx_hash, block_number, updated_at
  ) VALUES (
    p_plot_id, v_wallet, v_hash, p_block_number, NOW()
  )
  ON CONFLICT (plot_id) DO UPDATE
    SET owner_wallet = EXCLUDED.owner_wallet,
        tx_hash      = EXCLUDED.tx_hash,
        block_number = EXCLUDED.block_number,
        updated_at   = NOW();

  PERFORM public.refresh_ilo_stats_from_plot_sales();

  RETURN jsonb_build_object(
    'success',      true,
    'plot_id',      p_plot_id,
    'new_wallet',   v_wallet,
    'tx_hash',      v_hash,
    'block_number', p_block_number
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- Seed land plots 201..land_plot_id_max() (idempotent; preserves existing 1..200)
-- ---------------------------------------------------------------------------
INSERT INTO public.plots (id, coord_x, coord_y, owner_wallet, area_m2)
OVERRIDING SYSTEM VALUE
SELECT
  gs,
  (gs % 20)::numeric,
  (gs / 20)::numeric,
  NULL,
  500
FROM generate_series(201, public.land_plot_id_max()) AS gs
ON CONFLICT (id) DO NOTHING;

DO $$
DECLARE
  v_seq text;
  v_max bigint;
BEGIN
  SELECT pg_get_serial_sequence('public.plots', 'id') INTO v_seq;
  IF v_seq IS NULL THEN
    RETURN;
  END IF;
  SELECT COALESCE(MAX(id), 0) INTO v_max FROM public.plots;
  IF v_max > 0 THEN
    PERFORM setval(v_seq::regclass, v_max, true);
  END IF;
END $$;