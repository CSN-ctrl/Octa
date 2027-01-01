import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import {
  housePlotHouseScale,
  housePlotLogPileScale,
  saraktHousePlotPlacement,
} from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { useBiomeLod1Visible } from "@/lib/world/sarakt-biome-lod";
import { tuneBiomeGlbEmissiveMaterials } from "@/lib/world/sarakt-biome-glb-materials";
import { useGLTF } from "@/lib/world/sarakt-biome-glb";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type Props = { graphicsTierId: GraphicsTierId };

function HouseGlbMesh({ hiUrl, lod1Url, placement }: { hiUrl: string; lod1Url: string; placement: ReturnType<typeof saraktHousePlotPlacement> }) {
  const root = useRef<Group>(null);
  const lod1 = useBiomeLod1Visible(root);
  const hi = useGLTF(hiUrl);
  const lo = useGLTF(lod1Url);
  const hiScene = useMemo(() => hi.scene.clone(true), [hi.scene]);
  const loScene = useMemo(() => lo.scene.clone(true), [lo.scene]);
  const scale = housePlotHouseScale();
  const y = surfaceTerrainHeight(placement.houseX, placement.houseZ);

  useFrame(() => {
    const n = nightBlend(readSurfaceFrameCyclePhase());
    tuneBiomeGlbEmissiveMaterials(lod1 ? loScene : hiScene, n);
  });

  return (
    <group
      ref={root}
      name="SaraktHousePlot"
      position={[placement.houseX, y, placement.houseZ]}
      rotation={[0, placement.houseYaw, 0]}
      scale={scale}
    >
      {!lod1 ? <primitive object={hiScene} /> : <primitive object={loScene} />}
    </group>
  );
}

function LogPileMesh({ url, placement }: { url: string; placement: ReturnType<typeof saraktHousePlotPlacement> }) {
  const { scene } = useGLTF(url);
  const pile = useMemo(() => scene.clone(true), [scene]);
  const scale = housePlotLogPileScale();
  const y = surfaceTerrainHeight(placement.pileX, placement.pileZ);

  useFrame(() => {
    tuneBiomeGlbEmissiveMaterials(pile, nightBlend(readSurfaceFrameCyclePhase()));
  });

  return (
    <group
      name="SaraktHousePlotLogPile"
      position={[placement.pileX, y, placement.pileZ]}
      rotation={[0, placement.pileYaw, 0]}
      scale={scale}
    >
      <primitive object={pile} />
    </group>
  );
}

export function SaraktHousePlot({ graphicsTierId }: Props) {
  const houseHi = saraktBiomeGlbPath("houseStoneTrunk");
  const houseLo = saraktBiomeGlbPath("houseStoneTrunkLod1");
  const pileUrl = saraktBiomeGlbPath("whiteTrunkLogPile");
  if (graphicsTierId === "low" || !houseHi || !houseLo || !pileUrl) return null;
  const placement = saraktHousePlotPlacement();
  return (
    <group name="SaraktHousePlotGroup">
      <HouseGlbMesh hiUrl={houseHi} lod1Url={houseLo} placement={placement} />
      <LogPileMesh url={pileUrl} placement={placement} />
    </group>
  );
}