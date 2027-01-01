import { Button } from "@/components/ui/button";
import {
  PHASE1_PLANETS,
  type Phase1PlanetId,
  ZYTHERA_PHASE1_LOCK_COPY,
} from "@/lib/world/phase1-planet-catalog";

type WorldEntryOverlayProps = {
  onEnterPlanet: (id: Phase1PlanetId) => void;
};

export function WorldEntryOverlay({ onEnterPlanet }: WorldEntryOverlayProps) {
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-[#09080c]/88 p-4 pt-[5.75rem] backdrop-blur-md sm:pt-[5.75rem]"
      data-testid="world-entry-overlay"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#282334] bg-[#100e16]/92 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
        <p className="text-xs font-medium uppercase tracking-wider text-[#aa84eb]">
          Octa Investment Group · Chaos Star Universe
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#f2eef8]">Open preview</h1>
        <p className="mt-2 text-sm text-[#bbb3cc]">
          Select a starting world. No wallet, sign-in, or purchase required.
        </p>

        <ul className="mt-6 space-y-3">
          {PHASE1_PLANETS.map((planet) => (
            <li key={planet.id}>
              {planet.locked ? (
                <div
                  className="rounded-xl border border-[#282334]/80 bg-[#09080c]/60 px-4 py-3"
                  data-testid={`planet-card-${planet.id}`}
                >
                  <p className="font-medium text-[#9087a1]">{planet.displayName}</p>
                  <p className="mt-1 text-xs text-[#7a7290]" data-testid="zythera-lock-copy">
                    {planet.lockReason ?? ZYTHERA_PHASE1_LOCK_COPY}
                  </p>
                </div>
              ) : (
                <Button
                  type="button"
                  className="h-auto w-full flex-col items-start gap-1 py-4 text-left"
                  data-testid={`planet-enter-${planet.id}`}
                  onClick={() => onEnterPlanet(planet.id)}
                >
                  <span className="text-base font-semibold">{planet.displayName}</span>
                  <span className="text-xs font-normal text-[#e8e3ee]/90">{planet.phaseLabel}</span>
                </Button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}