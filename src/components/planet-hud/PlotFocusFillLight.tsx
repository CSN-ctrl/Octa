import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, DirectionalLight, Object3D, Vector3 } from "three";
import { plotPositionVec } from "@/lib/planet-hud/plot-surface";
import type { PlanetHudManifest, SamplePlotRecord } from "@/lib/planet-hud/types";

type PlotFocusFillLightProps = {
  focusPlotId: string | null;
  plots: SamplePlotRecord[];
  manifest: PlanetHudManifest;
};

export function PlotFocusFillLight({ focusPlotId, plots, manifest }: PlotFocusFillLightProps) {
  const lightRef = useRef<DirectionalLight>(null);
  const targetObj = useRef(new Object3D());
  const { camera } = useThree();
  const target = useRef(new Vector3());
  const fill = manifest.lighting?.plotZoomFill;
  const color = fill?.color ?? "#d0a2ea";
  const maxIntensity = fill?.intensity ?? 0.5;
  const distanceThreshold = fill?.enableBelowCameraDistance ?? 1.6;
  const plotNormal = useMemo(() => new Vector3(), []);

  useFrame((state) => {
    const light = lightRef.current;
    if (!light) return;
    const controls = state.controls as { target?: Vector3 } | null;
    if (controls?.target) target.current.copy(controls.target);
    const dist = camera.position.distanceTo(target.current);

    if (!focusPlotId || dist >= distanceThreshold) {
      light.intensity = 0;
      return;
    }

    const plot = plots.find((p) => p.id === focusPlotId);
    if (!plot) {
      light.intensity = 0;
      return;
    }

    const surf = plotPositionVec(plot, new Vector3());
    plotNormal.set(...plot.surfaceNormal).normalize();
    light.position.copy(surf).addScaledVector(plotNormal, 0.35);
    light.target.position.copy(surf);
    light.target.updateMatrixWorld();
    light.intensity = maxIntensity;
  });

  useEffect(() => {
    const light = lightRef.current;
    if (light) light.target = targetObj.current;
  }, []);

  return (
    <>
      <directionalLight ref={lightRef} color={new Color(color)} intensity={0} />
      <primitive object={targetObj.current} />
    </>
  );
}