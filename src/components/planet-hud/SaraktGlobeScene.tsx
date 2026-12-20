import { useEffect, useMemo, useRef, useState } from "react";
import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Color, NoColorSpace, SRGBColorSpace, TextureLoader, Vector3 } from "three";
import type { HeightmapSampler } from "@/lib/planet-hud/heightmap-sampler";
import type { PlanetHudManifest, PlotBuildingsState, SamplePlotRecord } from "@/lib/planet-hud/types";
import { manifestTextureUrl } from "@/lib/planet-hud/manifest";
import { AtmosphereHalo } from "@/components/planet-hud/AtmosphereHalo";
import { ChaosStarDisc } from "@/components/planet-hud/ChaosStarDisc";
import { PlotMarkersAndBuildings, preloadWave1Models } from "@/components/planet-hud/PlotMarkersAndBuildings";
import {
  SaraktPlanetMesh,
  type PlanetPbrTextures,
} from "@/components/planet-hud/SaraktPlanetMesh";
import { PlotFocusFillLight } from "@/components/planet-hud/PlotFocusFillLight";
import { StarfieldBackdrop } from "@/components/planet-hud/StarfieldBackdrop";

export type CameraMode = "overview" | "plot-focus";

type SaraktGlobeSceneProps = {
  manifest: PlanetHudManifest;
  sampler: HeightmapSampler;
  plots: SamplePlotRecord[];
  buildingState: PlotBuildingsState;
  selectedPlotId: string | null;
  onSelectPlot: (plotId: string) => void;
  cameraMode: CameraMode;
  focusPlotId: string | null;
  onUserInteract: () => void;
  idleSpinEnabled: boolean;
};

/** Pulled back and lowered so the globe clears the fixed site header on desktop. */
const OVERVIEW_CAMERA = new Vector3(0, 0.12, 3.35);
const OVERVIEW_TARGET = new Vector3(0, -0.06, 0);

function usePlanetPbrTextures(manifest: PlanetHudManifest) {
  const [textures, setTextures] = useState<PlanetPbrTextures | null>(null);

  useEffect(() => {
    const loader = new TextureLoader();
    let cancelled = false;
    Promise.all([
      loader.loadAsync(manifestTextureUrl(manifest, "albedo")),
      loader.loadAsync(manifestTextureUrl(manifest, "roughness")),
      loader.loadAsync(manifestTextureUrl(manifest, "normal")),
      loader.loadAsync(manifestTextureUrl(manifest, "nightlights")),
    ]).then(([albedo, roughness, normal, night]) => {
      if (cancelled) return;
      albedo.colorSpace = SRGBColorSpace;
      night.colorSpace = SRGBColorSpace;
      roughness.colorSpace = NoColorSpace;
      normal.colorSpace = NoColorSpace;
      setTextures({ albedo, roughness, normal, night });
    });
    return () => {
      cancelled = true;
    };
  }, [manifest]);

  return textures;
}

function CameraRig({
  cameraMode,
  focusPlotId,
  plots,
  sampler,
  controlsRef,
}: {
  cameraMode: CameraMode;
  focusPlotId: string | null;
  plots: SamplePlotRecord[];
  sampler: HeightmapSampler;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const desiredCam = useRef(new Vector3());
  const desiredTarget = useRef(new Vector3());

  useEffect(() => {
    if (cameraMode === "overview") {
      desiredCam.current.copy(OVERVIEW_CAMERA);
      desiredTarget.current.copy(OVERVIEW_TARGET);
      return;
    }
    const plot = plots.find((p) => p.id === focusPlotId);
    if (!plot) return;
    const { position, normal } = sampler.surfaceAtLatLon(plot.latDeg, plot.lonDeg);
    const surf = new Vector3(...position);
    const n = new Vector3(...normal).normalize();
    const tangent = new Vector3().crossVectors(n, new Vector3(0, 1, 0));
    if (tangent.lengthSq() < 1e-6) tangent.set(1, 0, 0);
    tangent.normalize();
    const camPos = surf
      .clone()
      .add(n.clone().multiplyScalar(0.26))
      .add(tangent.multiplyScalar(0.05));
    desiredCam.current.copy(camPos);
    desiredTarget.current.copy(surf);
  }, [cameraMode, focusPlotId, plots, sampler]);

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

export function SaraktGlobeScene(props: SaraktGlobeSceneProps) {
  const {
    manifest,
    sampler,
    plots,
    buildingState,
    selectedPlotId,
    onSelectPlot,
    cameraMode,
    focusPlotId,
    onUserInteract,
    idleSpinEnabled,
  } = props;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const textures = usePlanetPbrTextures(manifest);
  const sunDirection = useMemo(
    () => new Vector3(...manifest.starLight.direction).normalize(),
    [manifest.starLight.direction],
  );
  const directionalPosition = useMemo(
    () => sunDirection.clone().multiplyScalar(8).toArray() as [number, number, number],
    [sunDirection],
  );

  useEffect(() => {
    preloadWave1Models(manifest);
  }, [manifest]);

  if (!textures) return null;

  return (
    <>
      <ambientLight
        intensity={manifest.starLight.ambientIntensity}
        color={new Color(manifest.starLight.ambientColor)}
      />
      <hemisphereLight args={["#2a2450", "#09080c", 0.18]} position={[0, 1, 0]} />

      <directionalLight
        position={directionalPosition}
        intensity={manifest.starLight.intensity}
        color={new Color(manifest.starLight.color)}
      />

      <StarfieldBackdrop />
      <ChaosStarDisc direction={manifest.starLight.direction} />

      <SaraktPlanetMesh
        sampler={sampler}
        manifest={manifest}
        textures={textures}
        sunDirection={sunDirection}
      />
      <AtmosphereHalo
        haloScale={manifest.atmosphere.haloScale}
        rimColorPrimary={manifest.atmosphere.rimColorPrimary}
        rimColorSecondary={manifest.atmosphere.rimColorSecondary}
        opacity={manifest.atmosphere.opacity}
        fresnelPower={manifest.atmosphere.fresnelPower}
        intensity={manifest.atmosphere.intensity}
      />

      <PlotFocusFillLight
        focusPlotId={focusPlotId}
        plots={plots}
        sampler={sampler}
        enabled={cameraMode === "plot-focus"}
      />

      <PlotMarkersAndBuildings
        plots={plots}
        buildingState={buildingState}
        sampler={sampler}
        manifest={manifest}
        selectedPlotId={selectedPlotId}
        onSelectPlot={onSelectPlot}
      />

      <OrbitControls
        ref={controlsRef}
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
        sampler={sampler}
        controlsRef={controlsRef}
      />
    </>
  );
}