/**
 * Keeps /world HUD chrome below the fixed site navbar (nav ≈ 81px tall on desktop).
 */

/** Root inset below fixed navbar (~92px) — shared world HUD chrome. */
export const WORLD_HUD_ROOT_NAV_CLASS =
  "pointer-events-none absolute inset-x-0 bottom-0 top-0 z-20 flex flex-col px-3 pb-3 pt-[5.75rem] sm:px-5 sm:pb-5 sm:pt-[5.75rem]";

/** Orbital-only HUD before world entry (no stacked top chrome). */
export const WORLD_HUD_ROOT_DEFAULT_CLASS =
  "pointer-events-none absolute inset-0 z-10 flex flex-col p-3 pt-4 sm:p-5 sm:pt-6";

export const WORLD_HUD_ROOT_CLASS = WORLD_HUD_ROOT_NAV_CLASS;

/** Bottom HUD panel max-height accounting for navbar + top chrome. */
export const WORLD_HUD_PANEL_MAX_H =
  "max-h-[min(100%,calc(100vh-5rem-6.5rem))] sm:max-h-[min(100%,calc(100vh-5rem-7rem))]";