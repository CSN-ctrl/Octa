import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Mesh, MeshBasicMaterial } from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { SurfaceCameraPortal } from "@/components/world/surface/SurfaceCameraPortal";
import { buildHorizonRidgelineScreenProfile } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import {
  perspectiveCameraAspect,
  perspectiveCameraFovRad,
} from "@/lib/world/surface-perspective-camera";

type SurfaceHorizonRidgelinesProps = {
  cyclePhase: number;
  graphicsTierId?: GraphicsTierId;
};

function HorizonRidgelineBand({
  cyclePhase,
  graphicsTierId = "medium",
}: SurfaceHorizonRidgelinesProps) {
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const n = nightBlend(cyclePhase);
  const nightColor = useMemo(() => new Color("#34315a"), []);

  const peakY = graphicsTierId === "high" ? 0.48 : 0.36;
  const geo = useMemo(() => buildHorizonRidgelineScreenProfile(1, peakY), [peakY]);

  const mat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: "#07031a",
        fog: false,
        depthWrite: true,
        depthTest: true,
        transparent: true,
        opacity: 0.98,
      }),
    [],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dist = 96;
    const vFov = perspectiveCameraFovRad(camera);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * perspectiveCameraAspect(camera));
    const horizonScreen = 0.405;
    const bandHeight = graphicsTierId === "high" ? 0.14 : 0.09;
    const bandTopScreen = horizonScreen + bandHeight;
    const bandBotScreen = horizonScreen - 0.02;
    const centerScreen = (bandTopScreen + bandBotScreen) * 0.5;
    const thetaY = (centerScreen - 0.5) * vFov;
    const localY = Math.tan(thetaY) * dist;
    const planeW = Math.tan(hFov / 2) * dist * 2.95;
    const bandFrac = bandTopScreen - bandBotScreen;
    const planeHScale = graphicsTierId === "high" ? 1.35 : 1.05;
    const planeH = Math.max(2.8, Math.tan(bandFrac * vFov) * dist * planeHScale);

    mesh.position.set(0, localY, -dist);
    mesh.scale.set(planeW, planeH, 1);
    mat.color.set("#07031a").lerp(nightColor, n * 0.88);
  });

  return (
    <mesh ref={meshRef} geometry={geo} material={mat} frustumCulled={false} renderOrder={1} />
  );
}

/** Jagged horizon band at the painted sky line — depth-tested vs terrain/trees. */
export function SurfaceHorizonRidgelines({
  cyclePhase,
  graphicsTierId = "medium",
}: SurfaceHorizonRidgelinesProps) {
  return (
    <SurfaceCameraPortal>
      <HorizonRidgelineBand cyclePhase={cyclePhase} graphicsTierId={graphicsTierId} />
    </SurfaceCameraPortal>
  );
}