-- Checkout (sale) terms version gate — commit-only.
INSERT INTO public.activation_platform_config (config_key, config_value)
VALUES ('sale_terms_current_version', 'wave1-terms-draft-2026-12-06b')
ON CONFLICT (config_key) DO UPDATE
SET config_value = EXCLUDED.config_value,
    updated_at = NOW();

CREATE OR REPLACE FUNCTION public.current_sale_terms_version()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT config_value FROM public.activation_platform_config WHERE config_key = 'sale_terms_current_version';
$$;

REVOKE ALL ON FUNCTION public.current_sale_terms_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_sale_terms_version() TO service_role, authenticated;