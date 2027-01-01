import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { forbiddenAltarPlacement } from "@/lib/world/sarakt-biome-asset-placement";
import {
  FORBIDDEN_ALTAR_GLB_SCALE,
  saraktBiomeGlbPath,
} from "@/lib/world/sarakt-biome-asset-manifest";
import { tuneBiomeGlbEmissiveMaterials } from "@/lib/world/sarakt-biome-glb-materials";
import { useGLTF } from "@/lib/world/sarakt-biome-glb";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type Props = { graphicsTierId: GraphicsTierId };

export function ForbiddenTechniqueAltar({ graphicsTierId }: Props) {
  const url = saraktBiomeGlbPath("forbiddenTechniqueAltar");
  if (graphicsTierId === "low" || !url) return null;
  return <ForbiddenTechniqueAltarGlb url={url} />;
}

function ForbiddenTechniqueAltarGlb({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const altar = useMemo(() => scene.clone(true), [scene]);
  const place = forbiddenAltarPlacement();
  const y = surfaceTerrainHeight(place.x, place.z);

  useFrame(() => {
    tuneBiomeGlbEmissiveMaterials(altar, nightBlend(readSurfaceFrameCyclePhase()));
  });

  return (
    <group
      name="SaraktForbiddenTechniqueAltar"
      position={[place.x, y, place.z]}
      rotation={[0, place.yaw, 0]}
      scale={FORBIDDEN_ALTAR_GLB_SCALE}
    >
      <primitive object={altar} />
    </group>
  );
}