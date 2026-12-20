import { useFrame, useThree } from "@react-three/fiber";
import { useRef, useState } from "react";
import { Vector3 } from "three";
import { PLOT_ZOOM_LOD_ENTER, PLOT_ZOOM_LOD_EXIT } from "@/lib/planet-hud/types";

export type PlotZoomLod = "LOD0" | "LOD1";

/**
 * Hysteresis: enter plot zoom at ≤1.5, exit at >1.7 (camera distance to orbit target).
 */
export function usePlotZoomLod(): PlotZoomLod {
  const { camera } = useThree();
  const target = useRef(new Vector3());
  const [lod, setLod] = useState<PlotZoomLod>("LOD0");

  useFrame((state) => {
    const controls = state.controls as { target?: Vector3 } | null;
    if (controls?.target) {
      target.current.copy(controls.target);
    }
    const dist = camera.position.distanceTo(target.current);
    setLod((prev) => {
      if (prev === "LOD0" && dist <= PLOT_ZOOM_LOD_ENTER) return "LOD1";
      if (prev === "LOD1" && dist > PLOT_ZOOM_LOD_EXIT) return "LOD0";
      return prev;
    });
  });

  return lod;
}

export function useCameraTargetDistance(): number {
  const { camera } = useThree();
  const target = useRef(new Vector3());
  const distRef = useRef(3.35);

  useFrame((state) => {
    const controls = state.controls as { target?: Vector3 } | null;
    if (controls?.target) target.current.copy(controls.target);
    distRef.current = camera.position.distanceTo(target.current);
  });

  return distRef.current;
}