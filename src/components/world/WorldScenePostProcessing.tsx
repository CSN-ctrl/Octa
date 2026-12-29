import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import {
  surfaceBloomEnabledForTier,
  surfaceBloomIntensityForTier,
} from "@/lib/world/surface-visual-quality";

type WorldScenePostProcessingProps = {
  enabled: boolean;
  graphicsTierId: GraphicsTierId;
};

export function WorldScenePostProcessing({
  enabled,
  graphicsTierId,
}: WorldScenePostProcessingProps) {
  if (!enabled || !surfaceBloomEnabledForTier(graphicsTierId)) return null;
  const bloomIntensity = surfaceBloomIntensityForTier(graphicsTierId);
  const bloomThreshold = graphicsTierId === "high" ? 0.52 : 0.42;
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