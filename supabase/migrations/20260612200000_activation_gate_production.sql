-- Production activation eligibility + platform token activations (collectible → free platform slot).
-- COMMITTED ONLY — do not apply from agents.

-- ---------------------------------------------------------------------------
-- Platform config (terms version, etc.)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activation_platform_config (
  config_key TEXT PRIMARY KEY,
  config_value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.activation_platform_config (config_key, config_value)
VALUES ('activation_terms_current_version', 'sarakt-activation-2026-06-w1')
ON CONFLICT (config_key) DO UPDATE
SET config_value = EXCLUDED.config_value,
    updated_at = NOW();

-- ---------------------------------------------------------------------------
-- User profile (Onboarding: race enum TBD — text column until Georgi finalizes list)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_game_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT '',
  race TEXT NOT NULL DEFAULT '',
  avatar_id TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT user_game_profiles_display_name_nonempty CHECK (length(btrim(display_name)) > 0),
  CONSTRAINT user_game_profiles_race_nonempty CHECK (length(btrim(race)) > 0),
  CONSTRAINT user_game_profiles_avatar_nonempty CHECK (length(btrim(avatar_id)) > 0)
);

COMMENT ON COLUMN public.user_game_profiles.race IS
  'Player race/culture selection. Allowed values TBD with Onboarding; stored as text until catalog is finalized.';

ALTER TABLE public.user_game_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_game_profiles_select_own ON public.user_game_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY user_game_profiles_upsert_own ON public.user_game_profiles
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Activation terms (separate from sale_consents)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activation_terms_acceptances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  terms_version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_hash TEXT,
  CONSTRAINT activation_terms_acceptances_unique UNIQUE (user_id, terms_version)
);

CREATE INDEX IF NOT EXISTS idx_activation_terms_user ON public.activation_terms_acceptances (user_id, accepted_at DESC);

ALTER TABLE public.activation_terms_acceptances ENABLE ROW LEVEL SECURITY;

CREATE POLICY activation_terms_select_own ON public.activation_terms_acceptances
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT ON public.activation_terms_acceptances FROM authenticated, anon;

-- ---------------------------------------------------------------------------
-- Walkthrough + quiz (answers server-side only)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activation_walkthrough_completions (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.activation_walkthrough_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY activation_walkthrough_select_own ON public.activation_walkthrough_completions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
REVOKE INSERT ON public.activation_walkthrough_completions FROM authenticated, anon;

CREATE TABLE IF NOT EXISTS public.activation_quiz_questions (
  question_key TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL,
  prompt TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_option_key TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.activation_quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answers JSONB NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_activation_quiz_attempts_user_time
  ON public.activation_quiz_attempts (user_id, submitted_at DESC);

ALTER TABLE public.activation_quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_quiz_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY activation_quiz_questions_select_prompt ON public.activation_quiz_questions
  FOR SELECT TO authenticated
  USING (active = true);

CREATE POLICY activation_quiz_attempts_select_own ON public.activation_quiz_attempts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

REVOKE INSERT ON public.activation_quiz_attempts FROM authenticated, anon;

INSERT INTO public.activation_quiz_questions (question_key, sort_order, prompt, options, correct_option_key)
VALUES
  (
    'collectible_meaning',
    1,
    '[DRAFT — Onboarding to finalize] What does your Tribal Stage collectible represent?',
    '[
      {"key":"a","label":"A fictional Sarakt universe collectible title, not a financial product"},
      {"key":"b","label":"A share of profits from the platform"},
      {"key":"c","label":"Legal title to physical land"}
    ]'::jsonb,
    'a'
  ),
  (
    'activation_reward',
    2,
    '[DRAFT — Onboarding to finalize] After required platform tasks, what can you activate at no extra mint cost?',
    '[
      {"key":"a","label":"A matching free Sarakt platform plot, permit, or building slot"},
      {"key":"b","label":"Automatic USDC payouts"},
      {"key":"c","label":"Guaranteed map coordinates in the real world"}
    ]'::jsonb,
    'a'
  ),
  (
    'wallet_rules',
    3,
    '[DRAFT — Onboarding to finalize] How must your wallet be linked before activation?',
    '[
      {"key":"a","label":"Through a server-verified signature (SIWE) stored in wallet_links"},
      {"key":"b","label":"By typing any address in profile settings"},
      {"key":"c","label":"By pasting a screenshot in chat"}
    ]'::jsonb,
    'a'
  )
ON CONFLICT (question_key) DO UPDATE
SET prompt = EXCLUDED.prompt,
    options = EXCLUDED.options,
    correct_option_key = EXCLUDED.correct_option_key,
    sort_order = EXCLUDED.sort_order,
    active = EXCLUDED.active;

-- ---------------------------------------------------------------------------
-- Replace placeholder activation task catalog
-- ---------------------------------------------------------------------------
DELETE FROM public.activation_tasks WHERE task_key IN ('terms_accepted');

INSERT INTO public.activation_tasks (
  task_key, title, description, required, active, sort_order, verification, applies_to
)
VALUES
  (
    'email_verified',
    'Verify email',
    'Confirm the email address on your Sarakt account.',
    true,
    true,
    1,
    'auto',
    NULL
  ),
  (
    'wallet_linked',
    'Link wallet (SIWE)',
    'Connect a wallet with a verified Sign-In With Ethereum signature.',
    true,
    true,
    2,
    'auto',
    NULL
  ),
  (
    'activation_terms_accepted',
    'Accept activation terms',
    'Accept the current Sarakt platform activation terms (separate from USDC checkout consent).',
    true,
    true,
    3,
    'auto',
    NULL
  ),
  (
    'walkthrough_quiz_passed',
    'Complete walkthrough & quiz',
    'Finish the platform walkthrough and pass the three-question onboarding quiz.',
    true,
    true,
    4,
    'auto',
    NULL
  ),
  (
    'profile_complete',
    'Complete profile',
    'Set display name, race, and avatar on your Sarakt profile.',
    true,
    true,
    5,
    'auto',
    NULL
  )
ON CONFLICT (task_key) DO UPDATE
SET title = EXCLUDED.title,
    description = EXCLUDED.description,
    required = EXCLUDED.required,
    active = EXCLUDED.active,
    sort_order = EXCLUDED.sort_order,
    verification = EXCLUDED.verification,
    applies_to = EXCLUDED.applies_to;

-- ---------------------------------------------------------------------------
-- Platform token activations (one active row per chain/contract/token_id)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_token_activations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chain_id TEXT NOT NULL,
  contract_address TEXT NOT NULL,
  token_id BIGINT NOT NULL,
  token_kind TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  wallet TEXT NOT NULL,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  end_reason TEXT,
  plot_activation_id UUID REFERENCES public.platform_token_activations (id) ON DELETE SET NULL,
  land_plot_id INTEGER REFERENCES public.plots (id) ON DELETE SET NULL,
  CONSTRAINT platform_token_activations_wallet_lower CHECK (wallet = lower(btrim(wallet))),
  CONSTRAINT platform_token_activations_contract_lower CHECK (contract_address = lower(btrim(contract_address)))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_platform_token_activations_one_active
  ON public.platform_token_activations (chain_id, contract_address, token_id)
  WHERE ended_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_platform_token_activations_user_active
  ON public.platform_token_activations (user_id)
  WHERE ended_at IS NULL;

ALTER TABLE public.platform_token_activations ENABLE ROW LEVEL SECURITY;

CREATE POLICY platform_token_activations_select_own ON public.platform_token_activations
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_dashboard_admin());

-- ---------------------------------------------------------------------------
-- Auth email verified (service_role / security definer)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_user_email_verified(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(
    (SELECT u.email_confirmed_at IS NOT NULL FROM auth.users u WHERE u.id = p_user_id),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.auth_user_email_verified(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_user_email_verified(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.current_activation_terms_version()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT config_value FROM public.activation_platform_config WHERE config_key = 'activation_terms_current_version';
$$;

REVOKE ALL ON FUNCTION public.current_activation_terms_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_activation_terms_version() TO service_role, authenticated;

-- End active platform activations on NFT transfer (all token kinds).
CREATE OR REPLACE FUNCTION public.end_platform_activations_for_token_transfer(
  p_chain_id TEXT,
  p_contract TEXT,
  p_token_id BIGINT,
  p_reason TEXT DEFAULT 'transferred'
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE public.platform_token_activations a
  SET ended_at = NOW(),
      end_reason = COALESCE(p_reason, 'transferred')
  WHERE a.chain_id = p_chain_id
    AND a.contract_address = lower(btrim(p_contract))
    AND a.token_id = p_token_id
    AND a.ended_at IS NULL;

  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- Building attachments tied to a plot activation that ended.
  UPDATE public.platform_token_activations b
  SET ended_at = NOW(),
      end_reason = 'plot_activation_ended'
  WHERE b.ended_at IS NULL
    AND b.plot_activation_id IN (
      SELECT id FROM public.platform_token_activations p
      WHERE p.chain_id = p_chain_id
        AND p.contract_address = lower(btrim(p_contract))
        AND p.token_id = p_token_id
    );

  UPDATE public.plot_activations pa
  SET deactivated_at = NOW()
  WHERE pa.plot_id = p_token_id::integer
    AND pa.deactivated_at IS NULL
    AND public.is_land_plot_id(p_token_id::integer);

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.end_platform_activations_for_token_transfer(TEXT, TEXT, BIGINT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.end_platform_activations_for_token_transfer(TEXT, TEXT, BIGINT, TEXT) TO service_role;

-- Patch indexer transfer hook to end platform activations.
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
  v_chain TEXT;
  v_contract TEXT;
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

  SELECT config_value INTO v_chain FROM public.activation_platform_config WHERE config_key = 'plot_nft_chain_id';
  SELECT config_value INTO v_contract FROM public.activation_platform_config WHERE config_key = 'plot_nft_contract_address';

  IF v_chain IS NOT NULL AND v_contract IS NOT NULL THEN
    PERFORM public.end_platform_activations_for_token_transfer(v_chain, v_contract, p_plot_id::bigint, 'transferred');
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