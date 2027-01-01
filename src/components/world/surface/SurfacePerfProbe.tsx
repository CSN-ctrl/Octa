import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import type { GraphicsTierId } from "@/lib/planet-hud/types";

type SurfacePerfProbeProps = {
  graphicsTierId: GraphicsTierId;
  active: boolean;
};

/** Exposes rolling fps + renderer stats on `window.__SARAKT_SURFACE_PERF__` for QA automation. */
export function SurfacePerfProbe({ graphicsTierId, active }: SurfacePerfProbeProps) {
  const gl = useThree((s) => s.gl);
  const frames = useRef(0);
  const acc = useRef(0);

  useFrame((_, dt) => {
    if (!active) return;
    frames.current += 1;
    acc.current += dt;
    const fps =
      frames.current >= 24 ? frames.current / Math.max(acc.current, 1e-4) : 1 / Math.max(dt, 1e-4);
    if (typeof window === "undefined") return;
  (
      window as unknown as {
        __SARAKT_SURFACE_PERF__?: {
          fps: number;
          drawCalls: number;
          triangles: number;
          tier: GraphicsTierId;
        };
      }
    ).__SARAKT_SURFACE_PERF__ = {
      fps: Math.round(fps * 10) / 10,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      tier: graphicsTierId,
    };
    if (frames.current >= 120) {
      frames.current = 0;
      acc.current = 0;
    }
  });

  return null;
}