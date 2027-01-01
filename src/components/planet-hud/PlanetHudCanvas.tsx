import { Suspense, useCallback, useMemo, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { PCFSoftShadowMap, type WebGLRenderer } from "three";
import { Loader2 } from "lucide-react";
import { OVERVIEW_HERO_CAMERA } from "@/lib/planet-hud/camera-framing";
import type { GraphicsTierSettings } from "@/lib/planet-hud/types";

type PlanetHudCanvasProps = {
  children: ReactNode;
  className?: string;
  graphicsTier: GraphicsTierSettings;
};

function CanvasFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#09080c] text-[#aa84eb]">
      <Loader2 className="h-10 w-10 animate-spin" aria-hidden />
      <span className="sr-only">Loading Sarakt Prime preview…</span>
    </div>
  );
}

export function PlanetHudCanvas({ children, className, graphicsTier }: PlanetHudCanvasProps) {
  const dpr = useMemo(() => {
    if (typeof window === "undefined") return 1;
    return Math.min(window.devicePixelRatio, graphicsTier.pixelRatioCap);
  }, [graphicsTier.pixelRatioCap]);

  const onCreated = useCallback(({ gl }: { gl: WebGLRenderer }) => {
    gl.setClearColor("#09080c", 1);
    if (graphicsTier.shadows) {
      gl.shadowMap.type = PCFSoftShadowMap;
    }
    const canvas = gl.domElement;
    const onContextLost = (e: Event) => e.preventDefault();
    canvas.addEventListener("webglcontextlost", onContextLost, false);
  }, [graphicsTier.shadows]);

  return (
    <div className={className ?? "relative h-full w-full"}>
      <Suspense fallback={<CanvasFallback />}>
        <Canvas
          dpr={dpr}
          shadows={graphicsTier.shadows}
          camera={{
            position: OVERVIEW_HERO_CAMERA.toArray(),
            fov: 45,
            near: 0.05,
            far: 200,
          }}
          gl={{
            antialias: graphicsTier.pixelRatioCap > 1,
            alpha: false,
            powerPreference: "high-performance",
            preserveDrawingBuffer: true,
          }}
          onCreated={onCreated}
        >
          {children}
        </Canvas>
      </Suspense>
    </div>
  );
}