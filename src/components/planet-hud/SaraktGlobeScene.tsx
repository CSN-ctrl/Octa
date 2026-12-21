import { useEffect, useMemo, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Color, DirectionalLight, Vector3 } from "three";
import type {
  GraphicsTierId,
  GraphicsTierSettings,
  PlanetHudManifest,
  PlotBuildingsState,
  SamplePlotRecord,
} from "@/lib/planet-hud/types";
import { AtmosphereHalo } from "@/components/planet-hud/AtmosphereHalo";
import { ChaosStarDisc } from "@/components/planet-hud/ChaosStarDisc";
import { FrameBudgetMonitor } from "@/components/planet-hud/FrameBudgetMonitor";
import {
  PlotMarkersAndBuildings,
  preloadWave1Models,
} from "@/components/planet-hud/PlotMarkersAndBuildings";
import {
  PlotVegetationInstancer,
  preloadVegetationModels,
} from "@/components/planet-hud/PlotVegetationInstancer";
import { PlotFocusFillLight } from "@/components/planet-hud/PlotFocusFillLight";
import {
  preloadPlanetModel,
  SaraktPrimePlanet,
} from "@/components/planet-hud/SaraktPrimePlanet";
import { StarfieldBackdrop } from "@/components/planet-hud/StarfieldBackdrop";
import { overviewHeroFraming } from "@/lib/planet-hud/camera-framing";
import {
  advanceCyclePhase,
  ambientLightIntensity,
  directionalLightIntensity,
  hemisphereIntensities,
  snapshotDayNight,
} from "@/lib/planet-hud/day-night-cycle";
import {
  ORBIT_AZIMUTH_MAX,
  ORBIT_AZIMUTH_MIN,
  ORBIT_POLAR_MAX,
  ORBIT_POLAR_MIN,
  OVERVIEW_MAX_DISTANCE,
  overviewOrbitMinDistance,
  plotOrbitMinDistance,
} from "@/lib/planet-hud/orbit-camera";
import { plotPositionVec } from "@/lib/planet-hud/plot-surface";
import { usePlotZoomLod } from "@/lib/planet-hud/use-plot-zoom-lod";

export type CameraMode = "overview" | "plot-focus";

type SaraktGlobeSceneProps = {
  manifest: PlanetHudManifest;
  plots: SamplePlotRecord[];
  buildingState: PlotBuildingsState;
  selectedPlotId: string | null;
  onSelectPlot: (plotId: string) => void;
  cameraMode: CameraMode;
  focusPlotId: string | null;
  cameraRigToken: number;
  onUserInteract: () => void;
  idleSpinEnabled: boolean;
  graphicsTier: GraphicsTierSettings;
  graphicsTierId: GraphicsTierId;
  onAutoDowngrade: () => void;
  autoDowngradeEnabled: boolean;
  userHasInteracted: boolean;
  cyclePhase: number;
  autoCycleEnabled: boolean;
  onCyclePhaseChange: (phase: number) => void;
};

function CameraRig({
  cameraMode,
  focusPlotId,
  plots,
  controlsRef,
  cameraRigToken,
}: {
  cameraMode: CameraMode;
  focusPlotId: string | null;
  plots: SamplePlotRecord[];
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  cameraRigToken: number;
}) {
  const { camera, viewport } = useThree();
  const desiredCam = useRef(new Vector3());
  const desiredTarget = useRef(new Vector3());
  const rigActive = useRef(true);
  const lastToken = useRef(-1);

  useEffect(() => {
    if (lastToken.current === cameraRigToken) return;
    lastToken.current = cameraRigToken;
    rigActive.current = true;

    if (cameraMode === "overview") {
      const hero = overviewHeroFraming(viewport.aspect);
      desiredCam.current.copy(hero.camera);
      desiredTarget.current.copy(hero.target);
      return;
    }
    const plot = plots.find((p) => p.id === focusPlotId);
    if (!plot) return;
    const surf = plotPositionVec(plot, new Vector3());
    const n = new Vector3(...plot.surfaceNormal).normalize();
    const tangent = new Vector3().crossVectors(n, new Vector3(0, 1, 0));
    if (tangent.lengthSq() < 1e-6) tangent.set(1, 0, 0);
    tangent.normalize();
    const camPos = surf
      .clone()
      .add(n.clone().multiplyScalar(0.26))
      .add(tangent.multiplyScalar(0.05));
    desiredCam.current.copy(camPos);
    desiredTarget.current.copy(surf);
  }, [cameraMode, focusPlotId, plots, viewport.aspect, cameraRigToken]);

  useFrame(() => {
    if (!rigActive.current) return;
    const controls = controlsRef.current;
    camera.position.lerp(desiredCam.current, 0.06);
    if (controls) {
      controls.target.lerp(desiredTarget.current, 0.08);
      controls.update();
    }
    const posDelta = camera.position.distanceTo(desiredCam.current);
    const tgtDelta = controls ? controls.target.distanceTo(desiredTarget.current) : 0;
    if (posDelta < 0.008 && tgtDelta < 0.008) {
      rigActive.current = false;
    }
  });

  return null;
}

function ChaosStarKeyLight({
  sunDirection,
  intensity,
  color,
  castShadow,
}: {
  sunDirection: Vector3;
  intensity: number;
  color: string;
  castShadow: boolean;
}) {
  const lightRef = useRef<DirectionalLight>(null);
  const position = useMemo(
    () => sunDirection.clone().multiplyScalar(8).toArray() as [number, number, number],
    [sunDirection],
  );

  useEffect(() => {
    const light = lightRef.current;
    if (!light) return;
    light.castShadow = castShadow;
    if (castShadow) {
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.bias = -0.0002;
    }
  }, [castShadow]);

  return (
    <directionalLight
      ref={lightRef}
      position={position}
      intensity={intensity}
      color={new Color(color)}
    />
  );
}

function DayNightDriver({
  autoCycleEnabled,
  cyclePhase,
  onCyclePhaseChange,
}: {
  autoCycleEnabled: boolean;
  cyclePhase: number;
  onCyclePhaseChange: (phase: number) => void;
}) {
  const phaseRef = useRef(cyclePhase);
  phaseRef.current = cyclePhase;

  useFrame((_, delta) => {
    if (!autoCycleEnabled) return;
    const next = advanceCyclePhase(phaseRef.current, delta);
    if (Math.abs(next - phaseRef.current) > 1e-5) {
      onCyclePhaseChange(next);
    }
  });

  return null;
}

export function SaraktGlobeScene(props: SaraktGlobeSceneProps) {
  const {
    manifest,
    plots,
    buildingState,
    selectedPlotId,
    onSelectPlot,
    cameraMode,
    focusPlotId,
    cameraRigToken,
    onUserInteract,
    idleSpinEnabled,
    graphicsTier,
    graphicsTierId,
    onAutoDowngrade,
    autoDowngradeEnabled,
    userHasInteracted,
    cyclePhase,
    autoCycleEnabled,
    onCyclePhaseChange,
  } = props;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const plotZoomLod = usePlotZoomLod();
  const focusedPlot = plots.find((p) => p.id === (focusPlotId ?? selectedPlotId)) ?? null;

  const dayNight = useMemo(() => snapshotDayNight(cyclePhase), [cyclePhase]);
  const sunDir = useMemo(
    () => new Vector3(...dayNight.sunDirection),
    [dayNight.sunDirection],
  );
  const hemisphere = useMemo(() => hemisphereIntensities(cyclePhase), [cyclePhase]);

  const shadowsOn =
    graphicsTier.shadows && plotZoomLod === "LOD1" && cameraMode === "plot-focus";

  useEffect(() => {
    preloadPlanetModel(manifest);
    preloadVegetationModels(manifest);
    preloadWave1Models(manifest);
  }, [manifest]);

  const atmoIntensity = manifest.atmosphere.intensity ?? 0.55;

  const orbitMinDistance = useMemo(() => {
    if (cameraMode === "plot-focus" && focusedPlot) {
      const plotRecord = manifest.samplePlots.find((p) => p.id === focusedPlot.id);
      const surfaceR = plotRecord?.surfaceRadius ?? 1.026;
      return plotOrbitMinDistance(surfaceR);
    }
    return overviewOrbitMinDistance(manifest.atmosphere.shellRadius);
  }, [cameraMode, focusedPlot, manifest.atmosphere.shellRadius, manifest.samplePlots]);

  const orbitTarget = useMemo(() => {
    if (cameraMode === "plot-focus" && focusedPlot) {
      return plotPositionVec(focusedPlot, new Vector3());
    }
    return overviewHeroFraming(1).target;
  }, [cameraMode, focusedPlot]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.copy(orbitTarget);
    controls.minDistance = orbitMinDistance;
    controls.maxDistance = OVERVIEW_MAX_DISTANCE;
    controls.update();
  }, [orbitTarget, orbitMinDistance, cameraMode, cameraRigToken]);

  const sunColor = manifest.lighting?.chaosStar?.color ?? manifest.starLight.color;
  const dirIntensity =
    directionalLightIntensity(cyclePhase, manifest.lighting?.chaosStar?.intensity ?? 2.6) *
    (dayNight.nightBlend < 0.5 ? 1 : 0.85 + dayNight.nightBlend * 0.25);

  const skyBg = useMemo(() => {
    const n = dayNight.nightBlend;
    const r = 0.035 + (1 - n) * 0.02;
    const g = 0.03 + (1 - n) * 0.02;
    const b = 0.05 + n * 0.07;
    return new Color(r, g, b);
  }, [dayNight.nightBlend]);

  return (
    <>
      <color attach="background" args={[skyBg]} />

      <DayNightDriver
        autoCycleEnabled={autoCycleEnabled}
        cyclePhase={cyclePhase}
        onCyclePhaseChange={onCyclePhaseChange}
      />

      <ambientLight
        intensity={ambientLightIntensity(cyclePhase)}
        color={new Color(manifest.starLight.ambientColor)}
      />
      <hemisphereLight
        args={[hemisphere.skyColor, hemisphere.groundColor, hemisphere.intensity]}
        position={[0, 1, 0]}
      />

      <ChaosStarKeyLight
        sunDirection={sunDir}
        intensity={dirIntensity}
        color={sunColor}
        castShadow={shadowsOn}
      />

      <StarfieldBackdrop intensity={dayNight.starfield} />

      <ChaosStarDisc direction={dayNight.sunDirection} />

      <SaraktPrimePlanet
        manifest={manifest}
        normalMapsEnabled={graphicsTier.normalMap}
        cityEmissiveIntensity={dayNight.cityEmissive}
        surfaceEmissiveIntensity={0.25 + dayNight.nightBlend * 0.9}
      />

      <AtmosphereHalo
        shellRadius={manifest.atmosphere.shellRadius}
        rimColorPrimary={manifest.atmosphere.rimColorPrimary}
        rimColorSecondary={manifest.atmosphere.rimColorSecondary}
        opacity={manifest.atmosphere.opacity}
        fresnelPower={manifest.atmosphere.fresnelPower}
        intensity={atmoIntensity}
      />

      <PlotFocusFillLight focusPlotId={focusPlotId} plots={plots} manifest={manifest} />

      <PlotMarkersAndBuildings
        plots={plots}
        buildingState={buildingState}
        manifest={manifest}
        selectedPlotId={selectedPlotId}
        onSelectPlot={onSelectPlot}
        showBuildings={plotZoomLod === "LOD1"}
      />

      {plotZoomLod === "LOD1" ? (
        <PlotVegetationInstancer
          manifest={manifest}
          plot={focusedPlot}
          tier={graphicsTier}
          floraEmissiveIntensity={dayNight.floraEmissive}
        />
      ) : null}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={orbitMinDistance}
        maxDistance={OVERVIEW_MAX_DISTANCE}
        minAzimuthAngle={ORBIT_AZIMUTH_MIN}
        maxAzimuthAngle={ORBIT_AZIMUTH_MAX}
        minPolarAngle={ORBIT_POLAR_MIN}
        maxPolarAngle={ORBIT_POLAR_MAX}
        autoRotate={idleSpinEnabled}
        autoRotateSpeed={0.35}
        onStart={onUserInteract}
      />

      <CameraRig
        cameraMode={cameraMode}
        focusPlotId={focusPlotId}
        plots={plots}
        controlsRef={controlsRef}
        cameraRigToken={cameraRigToken}
      />

      <FrameBudgetMonitor
        key={graphicsTierId}
        autoDowngradeEnabled={autoDowngradeEnabled}
        userHasInteracted={userHasInteracted}
        onSuggestDowngrade={onAutoDowngrade}
      />
    </>
  );
}