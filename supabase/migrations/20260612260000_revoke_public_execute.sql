-- Close PUBLIC EXECUTE hole after 20260612250000 (PostgREST anon inherits PUBLIC).
-- COMMITTED ONLY — apply manually to octa-staging after 20260612250000.

-- -----------------------------------------------------------------------------
-- Lock-down RPCs: no PUBLIC (anon cannot call via =X on PUBLIC)
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.mint_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.burn_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.transfer_tokens(TEXT, TEXT, NUMERIC, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_set_treasury_role(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_set_treasury_role_by_email(TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.staging_simulate_plots_sold(INTEGER) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.apply_plot_area_extended(INTEGER, NUMERIC, INTEGER, TEXT, INTEGER) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.complete_activation_task_manual(UUID, TEXT, JSONB) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.end_platform_activations_for_token_transfer(TEXT, TEXT, BIGINT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.auth_user_email_verified(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.current_activation_terms_version() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.current_sale_terms_version() FROM PUBLIC;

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

REVOKE EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) TO service_role;

-- Browser-legitimate RPCs (explicit grants; do not rely on PUBLIC)
GRANT EXECUTE ON FUNCTION public.get_ilo_stats() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_onchain_deposit(TEXT, TEXT, INTEGER, NUMERIC, NUMERIC, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_dashboard_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_treasury_transfer(TEXT, NUMERIC, TEXT, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_treasury_managers() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_all_auth_users() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_expat_availability() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_treasury_ingest_failures(TEXT, TEXT, INTEGER) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mark_treasury_ingest_failure_for_replay(TEXT, TEXT, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.resolve_treasury_ingest_failure(TEXT, TEXT, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reconcile_balance_by_wallet(TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_plot_sale_rank(INTEGER) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_basic_residential_eligibility(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_basic_residential_unit(INTEGER) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_plot_permit_application(INTEGER, public.permit_plot_type) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.list_my_plot_permit_applications() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_plot_permit_location(UUID, INTEGER, NUMERIC, NUMERIC, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.review_plot_permit_application(UUID, TEXT, public.permit_plot_type, TEXT) TO authenticated, service_role;

-- New functions created by migration role: do not auto-grant EXECUTE to PUBLIC
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
    EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC';
  END IF;
END $$;

-- Admin ingest failure view: no anon/PUBLIC direct SELECT
REVOKE ALL ON TABLE public.admin_treasury_ingest_failures FROM PUBLIC, anon;