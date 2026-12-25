/**
 * Phase 1 world catalog — guest-first planet selection copy (no wallet gates).
 */

export const PHASE1_SARAKT_PRIME_PLOT_CAP = 10_000;

export type Phase1PlanetId = "sarakt-prime" | "zythera";

export type Phase1PlanetEntry = {
  id: Phase1PlanetId;
  displayName: string;
  phaseLabel: string;
  locked: boolean;
  lockReason?: string;
};

export const ZYTHERA_PHASE1_LOCK_COPY =
  "Unlocks after Phase 1 — 10,000 Sarakt Prime plots" as const;

export const PHASE1_PLANETS: readonly Phase1PlanetEntry[] = [
  {
    id: "sarakt-prime",
    displayName: "Sarakt Prime",
    phaseLabel: `Phase 1 — ${PHASE1_SARAKT_PRIME_PLOT_CAP.toLocaleString("en-US")} Sarakt Prime plots`,
    locked: false,
  },
  {
    id: "zythera",
    displayName: "Zythera",
    phaseLabel: "Upcoming world",
    locked: true,
    lockReason: ZYTHERA_PHASE1_LOCK_COPY,
  },
] as const;

export function getPhase1Planet(id: Phase1PlanetId): Phase1PlanetEntry | undefined {
  return PHASE1_PLANETS.find((p) => p.id === id);
}

export function activePhase1Planets(): Phase1PlanetEntry[] {
  return PHASE1_PLANETS.filter((p) => !p.locked);
}