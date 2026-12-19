-- RLS + RPC grants hardening for Sarakt staging (security advisor follow-up).
-- COMMITTED ONLY — apply manually to octa-staging; do not apply from agents.

-- Fresh-DB fix: seat_of_power uses supply_cap = 0 (wave 1 closed).
ALTER TABLE public.sarakt_nft_type_config
  DROP CONSTRAINT IF EXISTS sarakt_nft_type_config_supply_cap_check;
ALTER TABLE public.sarakt_nft_type_config
  ADD CONSTRAINT sarakt_nft_type_config_supply_cap_check CHECK (supply_cap >= 0);

-- -----------------------------------------------------------------------------
-- System-only tables: RLS on, no anon/authenticated policies, revoke DML + SELECT
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'activation_platform_config',
    'plot_nft_indexer_checkpoints',
    'plot_nft_transfer_events',
    'plot_nft_area_events',
    'sarakt_nft_type_config',
    'sarakt_nft_subtype_defs',
    'deposit_conversion_failures',
    'expat_temp_units',
    'treasury_ingest_checkpoints',
    'treasury_ingest_failures'
  ]
  LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  EXECUTE format('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.%I FROM anon, authenticated', t);
  EXECUTE format('REVOKE SELECT ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- SECURITY DEFINER RPCs: service_role only (re-grant client-used below)
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.mint_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.burn_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.transfer_tokens(TEXT, TEXT, NUMERIC, TEXT, TEXT, JSONB) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_treasury_role(UUID, TEXT) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_set_treasury_role_by_email(TEXT, TEXT) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.staging_simulate_plots_sold(INTEGER) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.apply_plot_area_extended(INTEGER, NUMERIC, INTEGER, TEXT, INTEGER) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.complete_activation_task_manual(UUID, TEXT, JSONB) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.end_platform_activations_for_token_transfer(TEXT, TEXT, BIGINT, TEXT) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.auth_user_email_verified(UUID) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.current_activation_terms_version() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.current_sale_terms_version() FROM anon, authenticated;

GRANT EXECUTE ON FUNCTION public.mint_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.burn_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.transfer_tokens(TEXT, TEXT, NUMERIC, TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_treasury_role(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_treasury_role_by_email(TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.staging_simulate_plots_sold(INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.apply_plot_area_extended(INTEGER, NUMERIC, INTEGER, TEXT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_activation_task_manual(UUID, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.end_platform_activations_for_token_transfer(TEXT, TEXT, BIGINT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.auth_user_email_verified(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.current_activation_terms_version() TO service_role;
GRANT EXECUTE ON FUNCTION public.current_sale_terms_version() TO service_role;

-- Client/browser RPCs retained (grep src/ for supabase.rpc):
-- purchase_plot, get_ilo_stats, record_onchain_deposit, is_dashboard_admin,
-- admin_treasury_transfer, get_treasury_managers, admin_set_treasury_role*,
-- get_all_auth_users, get_expat_availability, permit/basic-residential/node RPCs.
REVOKE EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) TO service_role;

-- -----------------------------------------------------------------------------
-- search_path hardening: activation / indexer / wallet-adjacent DEFINER functions
-- -----------------------------------------------------------------------------
ALTER FUNCTION public.auth_user_email_verified(UUID) SET search_path = public, pg_temp;
ALTER FUNCTION public.current_activation_terms_version() SET search_path = public, pg_temp;
ALTER FUNCTION public.current_sale_terms_version() SET search_path = public, pg_temp;
ALTER FUNCTION public.end_platform_activations_for_token_transfer(TEXT, TEXT, BIGINT, TEXT) SET search_path = public, pg_temp;
ALTER FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) SET search_path = public, pg_temp;
ALTER FUNCTION public.apply_plot_area_extended(INTEGER, NUMERIC, INTEGER, TEXT, INTEGER) SET search_path = public, pg_temp;
ALTER FUNCTION public.complete_activation_task_manual(UUID, TEXT, JSONB) SET search_path = public, pg_temp;

-- -----------------------------------------------------------------------------
-- Views: prefer security_invoker (respect RLS) or revoke direct client SELECT
-- -----------------------------------------------------------------------------
ALTER VIEW public.plots_public SET (security_invoker = true);
-- Decision: keep GRANT SELECT — public plot map; invoker + plots_select_all RLS.

ALTER VIEW public.v_expat_availability SET (security_invoker = true);
REVOKE SELECT ON public.v_expat_availability FROM anon, authenticated;
-- Decision: reads via get_expat_availability() RPC only (SECURITY DEFINER).

ALTER VIEW public.v_plot_sale_ranks SET (security_invoker = true);
REVOKE SELECT ON public.v_plot_sale_ranks FROM anon, authenticated;
-- Decision: rank via get_plot_sale_rank() RPC only.

ALTER VIEW public.v_plot_owner_first_acquisition SET (security_invoker = true);
REVOKE SELECT ON public.v_plot_owner_first_acquisition FROM anon, authenticated;
-- Decision: internal eligibility; exposed through gated RPCs.

ALTER VIEW public.btc_award_eligibility SET (security_invoker = true);
REVOKE SELECT ON public.btc_award_eligibility FROM anon;
-- Decision: authenticated-only analytics; no anon leak.

ALTER VIEW public.v_phase1_funnel_daily SET (security_invoker = true);
REVOKE SELECT ON public.v_phase1_funnel_daily FROM anon;
-- Decision: admin funnel; authenticated retained for dashboard.

ALTER VIEW public.v_phase1_activation_rate SET (security_invoker = true);
REVOKE SELECT ON public.v_phase1_activation_rate FROM anon;
-- Decision: admin cohort view; authenticated only.

ALTER VIEW public.admin_treasury_ingest_failures SET (security_invoker = true);
-- Decision: already no PUBLIC grant; admin uses get_treasury_ingest_failures().