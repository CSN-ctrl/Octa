import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { plotOrientationQuaternion, plotPositionVec } from "@/lib/planet-hud/plot-surface";
import type { PlanetHudManifest, SamplePlotRecord, Wave1ModelId } from "@/lib/planet-hud/types";
import { manifestModelUrl } from "@/lib/planet-hud/manifest";
import type { PlotBuildingsState } from "@/lib/planet-hud/types";

type PlotMarkersAndBuildingsProps = {
  plots: SamplePlotRecord[];
  buildingState: PlotBuildingsState;
  manifest: PlanetHudManifest;
  selectedPlotId: string | null;
  onSelectPlot: (plotId: string) => void;
  showBuildings: boolean;
};

const SCALE = 0.038;

function BuildingInstance({
  modelUrl,
  position,
  quaternion,
}: {
  modelUrl: string;
  position: [number, number, number];
  quaternion: [number, number, number, number];
}) {
  const { scene } = useGLTF(modelUrl);
  const clone = useMemo(() => scene.clone(), [scene]);
  return (
    <primitive
      object={clone}
      position={position}
      quaternion={quaternion}
      scale={[SCALE, SCALE, SCALE]}
    />
  );
}

export function PlotMarkersAndBuildings({
  plots,
  buildingState,
  manifest,
  selectedPlotId,
  onSelectPlot,
  showBuildings,
}: PlotMarkersAndBuildingsProps) {
  const modelUrlById = useMemo(() => {
    const map = new Map<Wave1ModelId, string>();
    for (const m of manifest.models) {
      map.set(m.id, manifestModelUrl(manifest, m.file));
    }
    return map;
  }, [manifest]);

  return (
    <group>
      {plots.map((plot) => {
        const position = plotPositionVec(plot).toArray() as [number, number, number];
        const q = plotOrientationQuaternion(plot);
        const buildingId = buildingState[plot.id] ?? null;
        const selected = plot.id === selectedPlotId;
        const pinScale = selected ? 1.35 : 1;

        return (
          <group key={plot.id}>
            <mesh
              position={position}
              scale={[0.018 * pinScale, 0.018 * pinScale, 0.018 * pinScale]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlot(plot.id);
              }}
            >
              <sphereGeometry args={[1, 12, 12]} />
              <meshStandardMaterial
                color={selected ? "#d0a2ea" : "#7f47e1"}
                emissive={selected ? "#8a46d8" : "#3a1968"}
                emissiveIntensity={selected ? 1.2 : 0.65}
              />
            </mesh>
            {showBuildings && buildingId ? (
              <BuildingInstance
                modelUrl={modelUrlById.get(buildingId)!}
                position={position}
                quaternion={[q.x, q.y, q.z, q.w]}
              />
            ) : null}
          </group>
        );
      })}
    </group>
  );
}

export function preloadWave1Models(manifest: PlanetHudManifest) {
  for (const model of manifest.models) {
    useGLTF.preload(manifestModelUrl(manifest, model.file));
  }
}