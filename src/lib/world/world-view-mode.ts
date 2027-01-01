export type WorldViewMode = "surface" | "orbital" | "galaxy";

export const WORLD_VIEW_MODES: readonly { id: WorldViewMode; label: string }[] = [
  { id: "surface", label: "Surface" },
  { id: "orbital", label: "Orbital HUD" },
  { id: "galaxy", label: "Galaxy View" },
] as const;