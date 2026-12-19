-- Allow any Sarakt wave-1 token id on activation challenges; optional land attachment for building/permit.
-- COMMITTED ONLY — do not apply from agents.

ALTER TABLE public.plot_activation_challenges
  DROP CONSTRAINT IF EXISTS plot_activation_challenges_plot_range;

COMMENT ON COLUMN public.plot_activation_challenges.plot_id IS
  'ERC721 token id being activated (land, permit, or building).';

ALTER TABLE public.plot_activation_challenges
  ADD COLUMN IF NOT EXISTS attached_land_plot_id INTEGER REFERENCES public.plots (id) ON DELETE SET NULL;

COMMENT ON COLUMN public.plot_activation_challenges.attached_land_plot_id IS
  'For building/permit activation: user''s actively activated land plot token id.';

ALTER TABLE public.user_game_profiles
  DROP CONSTRAINT IF EXISTS user_game_profiles_race_enum;

ALTER TABLE public.user_game_profiles
  ADD CONSTRAINT user_game_profiles_race_enum CHECK (
    race IN ('dulo_rider', 'zytherian_shadow_reaper')
  );