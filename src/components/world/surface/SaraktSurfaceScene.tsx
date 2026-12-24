import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, Vector3 } from "three";
import { SurfaceNightStarDome } from "@/components/world/surface/SurfaceNightStarDome";
import { DayNightDriver } from "@/components/world/DayNightDriver";
import {
  ambientLightIntensity,
  cosmicBackdropColor,
  directionalLightIntensity,
  hemisphereIntensities,
  snapshotDayNight,
  sunDirectionFromPhase,
} from "@/lib/planet-hud/day-night-cycle";
import { AlienCampfire } from "@/components/world/surface/AlienCampfire";
import { SurfaceFloraAndRocks } from "@/components/world/surface/SurfaceFloraAndRocks";
import { SurfaceTerrainMesh } from "@/components/world/surface/SurfaceTerrainMesh";
import { useGroundedSurfaceControls } from "@/components/world/surface/useGroundedSurfaceControls";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SaraktSurfaceSceneProps = {
  cyclePhase: number;
  autoCycleEnabled: boolean;
  onCyclePhaseChange: (phase: number) => void;
  active: boolean;
};

export function SaraktSurfaceScene({
  cyclePhase,
  autoCycleEnabled,
  onCyclePhaseChange,
  active,
}: SaraktSurfaceSceneProps) {
  const { camera, scene } = useThree();
  const { pose, pointerHandlers } = useGroundedSurfaceControls(active);
  const dayNight = useMemo(() => snapshotDayNight(cyclePhase), [cyclePhase]);
  const hemi = useMemo(() => hemisphereIntensities(cyclePhase), [cyclePhase]);
  const sunDir = useMemo(() => sunDirectionFromPhase(cyclePhase), [cyclePhase]);

  useFrame(() => {
    if (!active) return;
    const look = new Vector3(
      pose.x + Math.sin(pose.yaw) * Math.cos(pose.pitch),
      pose.y + Math.sin(pose.pitch),
      pose.z + Math.cos(pose.yaw) * Math.cos(pose.pitch),
    );
    camera.position.set(pose.x, pose.y, pose.z);
    camera.lookAt(look);
    scene.background = new Color(cosmicBackdropColor(cyclePhase));
  });

  useEffect(() => {
    scene.background = new Color(cosmicBackdropColor(cyclePhase));
  }, [cyclePhase, scene]);

  const campfires: [number, number, number][] = useMemo(
    () => [
      [2.5, surfaceTerrainHeight(2.5, -4), -4],
      [-3, surfaceTerrainHeight(-3, 2), 2],
      [0.5, surfaceTerrainHeight(0.5, -2), -2],
    ],
    [],
  );

  if (!active) return null;

  return (
    <group {...pointerHandlers}>
      <DayNightDriver
        autoCycleEnabled={autoCycleEnabled}
        cyclePhase={cyclePhase}
        onCyclePhaseChange={onCyclePhaseChange}
      />
      <color attach="background" args={[dayNight.backdropColor]} />
      <fog attach="fog" args={[cosmicBackdropColor(cyclePhase), 18, 120]} />
      <SurfaceNightStarDome cyclePhase={cyclePhase} />
      <ambientLight intensity={ambientLightIntensity(cyclePhase)} />
      <hemisphereLight
        args={[hemi.skyColor, hemi.groundColor, hemi.intensity]}
        position={[0, 50, 0]}
      />
      <directionalLight
        position={[sunDir[0] * 40, sunDir[1] * 40, sunDir[2] * 40]}
        intensity={directionalLightIntensity(cyclePhase)}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <SurfaceTerrainMesh cyclePhase={cyclePhase} />
      <SurfaceFloraAndRocks cyclePhase={cyclePhase} />
      {campfires.map((pos, i) => (
        <AlienCampfire key={`fire-${i}`} position={pos} cyclePhase={cyclePhase} />
      ))}
    </group>
  );
}