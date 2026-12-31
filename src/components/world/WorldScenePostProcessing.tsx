import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { useCyclePhaseRef } from "@/lib/planet-hud/use-cycle-phase-ref";
import {
  surfaceBloomEnabledForTier,
  surfaceBloomIntensityForTier,
} from "@/lib/world/surface-visual-quality";

type WorldScenePostProcessingProps = {
  enabled: boolean;
  graphicsTierId: GraphicsTierId;
  cyclePhase: number;
};

export function WorldScenePostProcessing({
  enabled,
  graphicsTierId,
  cyclePhase,
}: WorldScenePostProcessingProps) {
  const cyclePhaseRef = useCyclePhaseRef(cyclePhase);
  if (!enabled || !surfaceBloomEnabledForTier(graphicsTierId)) return null;
  const n = nightBlend(cyclePhaseRef.current);
  const baseBloom = surfaceBloomIntensityForTier(graphicsTierId);
  const bloomIntensity =
    baseBloom *
    Math.max(
      0.04,
      1 - n * (graphicsTierId === "high" ? 0.88 : 0.96),
    );
  const bloomThreshold =
    (graphicsTierId === "high" ? 0.52 : 0.48) + n * (graphicsTierId === "high" ? 0.24 : 0.28);
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        luminanceThreshold={bloomThreshold}
        luminanceSmoothing={0.32}
        intensity={bloomIntensity}
        mipmapBlur
      />
    </EffectComposer>
  );
}