import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, PointLight, Vector3 } from "three";
import type { HeightmapSampler } from "@/lib/planet-hud/heightmap-sampler";
import type { SamplePlotRecord } from "@/lib/planet-hud/types";

type PlotFocusFillLightProps = {
  focusPlotId: string | null;
  plots: SamplePlotRecord[];
  sampler: HeightmapSampler;
  enabled: boolean;
};

export function PlotFocusFillLight({
  focusPlotId,
  plots,
  sampler,
  enabled,
}: PlotFocusFillLightProps) {
  const lightRef = useRef<PointLight>(null);
  const targetPos = useMemo(() => new Vector3(), []);
  const normalScratch = useMemo(() => new Vector3(), []);

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    if (!enabled || !focusPlotId) {
      light.intensity = 0;
      return;
    }
    const plot = plots.find((p) => p.id === focusPlotId);
    if (!plot) {
      light.intensity = 0;
      return;
    }
    const { position, normal } = sampler.surfaceAtLatLon(plot.latDeg, plot.lonDeg);
    targetPos.set(position[0], position[1], position[2]);
    normalScratch.set(normal[0], normal[1], normal[2]).normalize();
    light.position.copy(targetPos).addScaledVector(normalScratch, 0.14);
    light.intensity = 0.85;
  });

  return (
    <pointLight
      ref={lightRef}
      color={new Color("#d8d4f0")}
      distance={0.65}
      decay={2}
      intensity={0}
    />
  );
}