import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { surfaceBloomEnabledForTier } from "@/lib/world/surface-visual-quality";

type WorldScenePostProcessingProps = {
  enabled: boolean;
  graphicsTierId: GraphicsTierId;
};

export function WorldScenePostProcessing({
  enabled,
  graphicsTierId,
}: WorldScenePostProcessingProps) {
  if (!enabled || !surfaceBloomEnabledForTier(graphicsTierId)) return null;
  return (
    <EffectComposer multisampling={0}>
      <Bloom
        luminanceThreshold={0.42}
        luminanceSmoothing={0.32}
        intensity={0.62}
        mipmapBlur
      />
    </EffectComposer>
  );
}