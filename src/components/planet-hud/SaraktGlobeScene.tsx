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
  onUserInteract: () => void;
  idleSpinEnabled: boolean;
  graphicsTier: GraphicsTierSettings;
  graphicsTierId: GraphicsTierId;
  onAutoDowngrade: () => void;
  autoDowngradeEnabled: boolean;
  userHasInteracted: boolean;
};

function CameraRig({
  cameraMode,
  focusPlotId,
  plots,
  controlsRef,
}: {
  cameraMode: CameraMode;
  focusPlotId: string | null;
  plots: SamplePlotRecord[];
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera, viewport } = useThree();
  const desiredCam = useRef(new Vector3());
  const desiredTarget = useRef(new Vector3());

  useEffect(() => {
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
  }, [cameraMode, focusPlotId, plots, viewport.aspect]);

  useFrame(() => {
    const controls = controlsRef.current;
    camera.position.lerp(desiredCam.current, 0.06);
    if (controls) {
      controls.target.lerp(desiredTarget.current, 0.08);
      controls.update();
    }
  });

  return null;
}

function ChaosStarKeyLight({
  manifest,
  castShadow,
}: {
  manifest: PlanetHudManifest;
  castShadow: boolean;
}) {
  const lightRef = useRef<DirectionalLight>(null);
  const chaos = manifest.lighting?.chaosStar;
  const direction = chaos?.direction ?? manifest.starLight.direction;
  const color = chaos?.color ?? manifest.starLight.color;
  const intensity = chaos?.intensity ?? manifest.starLight.intensity;
  const sunDirection = useMemo(() => new Vector3(...direction).normalize(), [direction]);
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

export function SaraktGlobeScene(props: SaraktGlobeSceneProps) {
  const {
    manifest,
    plots,
    buildingState,
    selectedPlotId,
    onSelectPlot,
    cameraMode,
    focusPlotId,
    onUserInteract,
    idleSpinEnabled,
    graphicsTier,
    graphicsTierId,
    onAutoDowngrade,
    autoDowngradeEnabled,
    userHasInteracted,
  } = props;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const plotZoomLod = usePlotZoomLod();
  const focusedPlot = plots.find((p) => p.id === (focusPlotId ?? selectedPlotId)) ?? null;

  const hemisphere = manifest.lighting?.hemisphere;
  const shadowsOn =
    graphicsTier.shadows && plotZoomLod === "LOD1" && cameraMode === "plot-focus";

  useEffect(() => {
    preloadPlanetModel(manifest);
    preloadVegetationModels(manifest);
    preloadWave1Models(manifest);
  }, [manifest]);

  const atmoIntensity = manifest.atmosphere.intensity ?? 0.55;

  return (
    <>
      <ambientLight
        intensity={manifest.starLight.ambientIntensity}
        color={new Color(manifest.starLight.ambientColor)}
      />
      <hemisphereLight
        args={[
          hemisphere?.skyColor ?? "#4f5bd5",
          hemisphere?.groundColor ?? "#09080c",
          hemisphere?.intensity ?? 0.3,
        ]}
        position={[0, 1, 0]}
      />

      <ChaosStarKeyLight manifest={manifest} castShadow={shadowsOn} />

      <StarfieldBackdrop />
      <ChaosStarDisc
        direction={manifest.lighting?.chaosStar?.direction ?? manifest.starLight.direction}
      />

      <SaraktPrimePlanet manifest={manifest} normalMapsEnabled={graphicsTier.normalMap} />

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
        <PlotVegetationInstancer manifest={manifest} plot={focusedPlot} tier={graphicsTier} />
      ) : null}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        minDistance={1.45}
        maxDistance={6}
        autoRotate={idleSpinEnabled}
        autoRotateSpeed={0.35}
        onStart={onUserInteract}
      />

      <CameraRig
        cameraMode={cameraMode}
        focusPlotId={focusPlotId}
        plots={plots}
        controlsRef={controlsRef}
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