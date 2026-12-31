import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, FogExp2, Object3D, Vector3, type DirectionalLight, type PointLight } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { SurfaceSkyAtmosphere } from "@/components/world/surface/SurfaceSkyAtmosphere";
import { SurfaceSkyPlanetSprite } from "@/components/world/surface/SurfaceSkyPlanetSprite";
import { DayNightDriver } from "@/components/world/DayNightDriver";
import { WorldRendererTone } from "@/components/world/WorldRendererTone";
import { WorldScenePostProcessing } from "@/components/world/WorldScenePostProcessing";
import {
  ambientLightIntensity,
  directionalLightIntensity,
  hemisphereIntensities,
  nightBlend,
  surfaceMoonFillLightIntensity,
  sunDirectionFromPhase,
} from "@/lib/planet-hud/day-night-cycle";
import { SilverRockEnvironmentProvider } from "@/components/world/surface/SilverRockEnvironmentContext";
import { AlienCampfire } from "@/components/world/surface/AlienCampfire";
import { SurfaceFloraAndRocks } from "@/components/world/surface/SurfaceFloraAndRocks";
import { SurfacePmremEnvironment } from "@/components/world/surface/SurfacePmremEnvironment";
import { SaraktWorldTextureProvider } from "@/components/world/surface/SaraktWorldTextureContext";
import { SurfaceTerrainMesh } from "@/components/world/surface/SurfaceTerrainMesh";
import { useGroundedSurfaceControls } from "@/components/world/surface/useGroundedSurfaceControls";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { SurfaceAmbientAudioDriver } from "@/components/world/surface/SurfaceAmbientAudioDriver";
import { SurfaceDistantMountains } from "@/components/world/surface/SurfaceDistantMountains";
import {
  SaraktSurfaceHorizonDebugProvider,
  useSaraktHorizonLayerVisible,
} from "@/components/world/surface/SaraktSurfaceHorizonDebugContext";

type SaraktSurfaceSceneProps = {
  cyclePhase: number;
  autoCycleEnabled: boolean;
  onCyclePhaseChange: (phase: number) => void;
  active: boolean;
  graphicsTierId: GraphicsTierId;
  surfaceEntered: boolean;
  ambientAudioEnabled?: boolean;
};

function SaraktSurfaceSceneInner({
  cyclePhase,
  autoCycleEnabled,
  onCyclePhaseChange,
  active,
  graphicsTierId,
  surfaceEntered,
  ambientAudioEnabled = false,
}: SaraktSurfaceSceneProps) {
  const skyHorizonStrip = useSaraktHorizonLayerVisible("skyHorizonStrip");
  const { camera, scene } = useThree();
  const { pose, pointerHandlers } = useGroundedSurfaceControls(active);
  const hemi = useMemo(() => hemisphereIntensities(cyclePhase), [cyclePhase]);
  const sunDir = useMemo(() => sunDirectionFromPhase(cyclePhase), [cyclePhase]);
  const n = nightBlend(cyclePhase);
  const sunLightRef = useRef<DirectionalLight>(null);
  const sunTargetRef = useRef<Object3D>(null);
  const moonLightRef = useRef<PointLight>(null);
  const moonFill = surfaceMoonFillLightIntensity(cyclePhase);

  const fogColor = useMemo(
    () => new Color("#c8a8e8").lerp(new Color("#1a1430"), n * 0.92),
    [n],
  );

  useFrame(() => {
    if (!active) return;
    const look = new Vector3(
      pose.x + Math.sin(pose.yaw) * Math.cos(pose.pitch),
      pose.y + Math.sin(pose.pitch),
      pose.z + Math.cos(pose.yaw) * Math.cos(pose.pitch),
    );
    camera.position.set(pose.x, pose.y, pose.z);
    camera.lookAt(look);
    const daySkyBg = new Color("#9b72d8");
    const nightSkyBg = new Color("#08070d");
    scene.background = daySkyBg.clone().lerp(nightSkyBg, n * 0.94);
    if (scene.fog instanceof FogExp2) {
      scene.fog.color.copy(fogColor);
      const dayDensity = 0.0034;
      const nightDensity = 0.0085;
      scene.fog.density = dayDensity + n * (nightDensity - dayDensity);
    }
    const sun = sunLightRef.current;
    const sunTarget = sunTargetRef.current;
    if (sun && sunTarget) {
      sun.color.set("#fff8f0").lerp(new Color("#b8c8ff"), n * 0.72);
      const ty = surfaceTerrainHeight(pose.x, pose.z) + 0.2;
      sunTarget.position.set(
        pose.x + Math.sin(pose.yaw) * 22,
        ty,
        pose.z + Math.cos(pose.yaw) * 22,
      );
      sun.position.set(
        sunTarget.position.x + sunDir[0] * 38,
        sunTarget.position.y + Math.max(12, sunDir[1] * 38),
        sunTarget.position.z + sunDir[2] * 38,
      );
      sun.target.updateMatrixWorld();
      sun.shadow.camera.updateProjectionMatrix();
    }
    const moon = moonLightRef.current;
    if (moon) {
      moon.position.set(pose.x + 6, pose.y + 24, pose.z - 16);
      moon.intensity = moonFill;
    }
  });

  useEffect(() => {
    if (!active) return;
    const dayDensity = 0.0034;
    const nightDensity = 0.0085;
    scene.fog = new FogExp2(fogColor.getHex(), dayDensity + n * (nightDensity - dayDensity));
    return () => {
      scene.fog = null;
    };
  }, [active, fogColor, n, scene]);

  const campfires: [number, number, number][] = useMemo(
    () => [
      [0.5, surfaceTerrainHeight(0.5, -2), -2],
      [2.5, surfaceTerrainHeight(2.5, -4), -4],
      [-3, surfaceTerrainHeight(-3, 2), 2],
    ],
    [],
  );

  if (!active) return null;

  return (
    <>
      {ambientAudioEnabled ? (
        <SurfaceAmbientAudioDriver
          active={active}
          audioEnabled
          cyclePhase={cyclePhase}
          pose={pose}
        />
      ) : null}
      <WorldRendererTone active={active} cyclePhase={cyclePhase} />
      <SurfacePmremEnvironment active={active} cyclePhase={cyclePhase} />
      <WorldScenePostProcessing enabled={active} graphicsTierId={graphicsTierId} />
      <SaraktWorldTextureProvider active={active && surfaceEntered}>
        <SilverRockEnvironmentProvider active={active && surfaceEntered}>
        <group {...pointerHandlers}>
          <DayNightDriver
            autoCycleEnabled={autoCycleEnabled}
            cyclePhase={cyclePhase}
            onCyclePhaseChange={onCyclePhaseChange}
          />
          <SurfaceSkyAtmosphere
            cyclePhase={cyclePhase}
            horizonStripMix={skyHorizonStrip ? 1 : 0}
          />
          <SurfaceSkyPlanetSprite cyclePhase={cyclePhase} />
          <ambientLight intensity={ambientLightIntensity(cyclePhase)} />
          <hemisphereLight
            args={[hemi.skyColor, hemi.groundColor, hemi.intensity]}
            position={[0, 50, 0]}
          />
          <directionalLight
            ref={sunLightRef}
            position={[sunDir[0] * 40, sunDir[1] * 40, sunDir[2] * 40]}
            intensity={directionalLightIntensity(cyclePhase) * (n < 0.2 ? 1.12 : 1)}
            castShadow={graphicsTierId !== "low"}
            shadow-mapSize-width={graphicsTierId === "high" ? 1024 : 512}
            shadow-mapSize-height={graphicsTierId === "high" ? 1024 : 512}
            shadow-camera-left={-52}
            shadow-camera-right={52}
            shadow-camera-top={52}
            shadow-camera-bottom={-52}
            shadow-camera-near={0.5}
            shadow-camera-far={120}
            shadow-bias={-0.00012}
            shadow-normalBias={0.04}
          >
            <object3D ref={sunTargetRef} position={[0, 0, -12]} />
          </directionalLight>
          <pointLight
            ref={moonLightRef}
            position={[6, 24, -16]}
            intensity={moonFill}
            color="#c8b8ff"
            distance={90}
            decay={1.5}
          />
          <SurfaceDistantMountains cyclePhase={cyclePhase} />
          <SurfaceTerrainMesh cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
          <SurfaceFloraAndRocks
            cyclePhase={cyclePhase}
            graphicsTierId={graphicsTierId}
            surfaceEntered={surfaceEntered}
          />
          {campfires.map((pos, i) => (
            <AlienCampfire key={`fire-${i}`} position={pos} cyclePhase={cyclePhase} />
          ))}
        </group>
        </SilverRockEnvironmentProvider>
      </SaraktWorldTextureProvider>
    </>
  );
}

export function SaraktSurfaceScene(props: SaraktSurfaceSceneProps) {
  return (
    <SaraktSurfaceHorizonDebugProvider>
      <SaraktSurfaceSceneInner {...props} />
    </SaraktSurfaceHorizonDebugProvider>
  );
}