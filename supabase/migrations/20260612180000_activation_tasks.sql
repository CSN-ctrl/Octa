-- Activation task catalog + per-user completion (platform collectible → free activation gate).
-- COMMITTED ONLY — do not apply from agents.

CREATE TABLE IF NOT EXISTS public.activation_tasks (
  task_key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  required BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  verification TEXT NOT NULL CHECK (verification IN ('auto', 'manual')),
  applies_to TEXT CHECK (
    applies_to IS NULL
    OR applies_to IN ('land_plot', 'permit_charter', 'building', 'seat_of_power')
  )
);

CREATE TABLE IF NOT EXISTS public.user_activation_tasks (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  task_key TEXT NOT NULL REFERENCES public.activation_tasks (task_key) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT NOT NULL DEFAULT 'manual',
  evidence JSONB,
  PRIMARY KEY (user_id, task_key)
);

CREATE INDEX IF NOT EXISTS idx_user_activation_tasks_user
  ON public.user_activation_tasks (user_id, completed_at DESC);

ALTER TABLE public.activation_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activation_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY activation_tasks_select_active ON public.activation_tasks
  FOR SELECT TO authenticated, anon
  USING (active = true);

CREATE POLICY user_activation_tasks_select_own ON public.user_activation_tasks
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Inserts/updates only via service_role (API + RPC), not end-user JWT.
REVOKE INSERT, UPDATE, DELETE ON public.user_activation_tasks FROM authenticated, anon;
GRANT SELECT ON public.user_activation_tasks TO authenticated;

INSERT INTO public.activation_tasks (
  task_key, title, description, required, active, sort_order, verification, applies_to
)
VALUES
  (
    'wallet_linked',
    '[PLACEHOLDER] Link wallet',
    '[PLACEHOLDER] Verify and link an EVM wallet to your account (auto-checked via wallet_links). Onboarding will replace this copy.',
    true,
    true,
    1,
    'auto',
    NULL
  ),
  (
    'profile_complete',
    '[PLACEHOLDER] Complete profile',
    '[PLACEHOLDER] Profile completeness reviewed by the onboarding team (manual). Onboarding will replace this task.',
    true,
    true,
    2,
    'manual',
    NULL
  ),
  (
    'terms_accepted',
    '[PLACEHOLDER] Accept checkout terms',
    '[PLACEHOLDER] Accept USDC checkout and withdrawal-waiver terms (auto-checked via sale_consents). Onboarding will replace this copy.',
    true,
    true,
    3,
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

CREATE OR REPLACE FUNCTION public.complete_activation_task_manual(
  p_user_id UUID,
  p_task_key TEXT,
  p_evidence JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key TEXT := btrim(COALESCE(p_task_key, ''));
  v_task RECORD;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_dashboard_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'forbidden');
  END IF;

  IF p_user_id IS NULL OR v_key = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_input');
  END IF;

  SELECT * INTO v_task FROM public.activation_tasks t WHERE t.task_key = v_key AND t.active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'unknown_task', 'task_key', v_key);
  END IF;

  IF v_task.verification <> 'manual' THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_manual_task', 'task_key', v_key);
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_activation_tasks u
    WHERE u.user_id = p_user_id AND u.task_key = v_key
  ) THEN
    UPDATE public.user_activation_tasks u
    SET evidence = COALESCE(u.evidence, p_evidence)
    WHERE u.user_id = p_user_id AND u.task_key = v_key;

    RETURN jsonb_build_object(
      'success', true,
      'duplicate', true,
      'user_id', p_user_id,
      'task_key', v_key
    );
  END IF;

  INSERT INTO public.user_activation_tasks (user_id, task_key, completed_at, source, evidence)
  VALUES (p_user_id, v_key, NOW(), 'manual_rpc', p_evidence);

  RETURN jsonb_build_object(
    'success', true,
    'duplicate', false,
    'user_id', p_user_id,
    'task_key', v_key
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_activation_task_manual(UUID, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_activation_task_manual(UUID, TEXT, JSONB) TO service_role;

COMMENT ON FUNCTION public.complete_activation_task_manual(UUID, TEXT, JSONB) IS
  'Service_role: idempotent manual activation-task completion for onboarding ops.';