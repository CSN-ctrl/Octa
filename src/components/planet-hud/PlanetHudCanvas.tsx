import { Suspense, useCallback, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import type { WebGLRenderer } from "three";
import { Loader2 } from "lucide-react";

type PlanetHudCanvasProps = {
  children: ReactNode;
  className?: string;
};

function CanvasFallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#09080c] text-[#aa84eb]">
      <Loader2 className="h-10 w-10 animate-spin" aria-hidden />
      <span className="sr-only">Loading Sarakt Prime preview…</span>
    </div>
  );
}

export function PlanetHudCanvas({ children, className }: PlanetHudCanvasProps) {
  const onCreated = useCallback(({ gl }: { gl: WebGLRenderer }) => {
    gl.setClearColor("#09080c", 1);
    const canvas = gl.domElement;
    const onContextLost = (e: Event) => e.preventDefault();
    canvas.addEventListener("webglcontextlost", onContextLost, false);
  }, []);

  return (
    <div className={className ?? "relative h-full w-full"}>
      <Suspense fallback={<CanvasFallback />}>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.35, 3.05], fov: 45, near: 0.05, far: 80 }}
          gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
          onCreated={onCreated}
        >
          <color attach="background" args={["#09080c"]} />
          {children}
        </Canvas>
      </Suspense>
    </div>
  );
}