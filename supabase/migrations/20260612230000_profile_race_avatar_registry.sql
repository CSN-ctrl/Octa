-- Server-configurable profile races and avatar presets (commit-only).
CREATE TABLE IF NOT EXISTS public.profile_races (
  race_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  enabled_default BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profile_avatars (
  avatar_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  image_path TEXT NOT NULL,
  enabled_default BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT profile_avatars_image_path_nonempty CHECK (length(btrim(image_path)) > 0)
);

ALTER TABLE public.profile_races ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_avatars ENABLE ROW LEVEL SECURITY;

CREATE POLICY profile_races_select_all ON public.profile_races
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY profile_avatars_select_all ON public.profile_avatars
  FOR SELECT TO anon, authenticated
  USING (true);

INSERT INTO public.profile_races (race_id, label, enabled_default, sort_order)
VALUES
  ('dulo_rider', 'Dulo Rider', true, 1),
  ('zytherian_shadow_reaper', 'Later phase', false, 2)
ON CONFLICT (race_id) DO UPDATE
SET label = EXCLUDED.label,
    enabled_default = EXCLUDED.enabled_default,
    sort_order = EXCLUDED.sort_order;

INSERT INTO public.profile_avatars (avatar_id, label, image_path, enabled_default, sort_order)
VALUES
  ('avatar_preset_01', 'Preset 01', 'avatar-preset-01.png', true, 1),
  ('avatar_preset_02', 'Preset 02', 'avatar-preset-02.png', true, 2),
  ('avatar_preset_03', 'Preset 03', 'avatar-preset-03.png', true, 3),
  ('avatar_preset_04', 'Preset 04', 'avatar-preset-04.png', true, 4),
  ('avatar_preset_05', 'Preset 05', 'avatar-preset-05.png', true, 5),
  ('avatar_preset_06', 'Preset 06', 'avatar-preset-06.png', false, 6),
  ('avatar_preset_07', 'Preset 07', 'avatar-preset-07.png', false, 7),
  ('avatar_preset_08', 'Preset 08', 'avatar-preset-08.png', false, 8),
  ('avatar_preset_09', 'Preset 09', 'avatar-preset-09.png', false, 9),
  ('avatar_preset_10', 'Preset 10', 'avatar-preset-10.png', false, 10),
  ('avatar_preset_11', 'Preset 11', 'avatar-preset-11.png', false, 11)
ON CONFLICT (avatar_id) DO UPDATE
SET label = EXCLUDED.label,
    image_path = EXCLUDED.image_path,
    enabled_default = EXCLUDED.enabled_default,
    sort_order = EXCLUDED.sort_order;

ALTER TABLE public.user_game_profiles
  DROP CONSTRAINT IF EXISTS user_game_profiles_race_enum;

COMMENT ON TABLE public.profile_races IS
  'Selectable races; effective enabled may be overridden by PROFILE_ENABLED_RACES env at runtime.';
COMMENT ON TABLE public.profile_avatars IS
  'Avatar presets; image_path is resolved under /profile/avatars unless PROFILE_AVATAR_IMAGE_BASE_URL is set.';