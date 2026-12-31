import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Mesh, MeshBasicMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { SurfaceCameraPortal } from "@/components/world/surface/SurfaceCameraPortal";
import { buildHorizonRidgelineScreenProfile } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import {
  perspectiveCameraAspect,
  perspectiveCameraFovRad,
} from "@/lib/world/surface-perspective-camera";

type SurfaceHorizonRidgelinesProps = {
  cyclePhase: number;
};

function HorizonRidgelineBand({ cyclePhase }: SurfaceHorizonRidgelinesProps) {
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const n = nightBlend(cyclePhase);
  const nightColor = useMemo(() => new Color("#34315a"), []);

  const geo = useMemo(() => buildHorizonRidgelineScreenProfile(1, 0.5), []);

  const mat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: "#1a082e",
        fog: false,
        depthWrite: false,
        depthTest: false,
      }),
    [],
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dist = 55;
    const vFov = perspectiveCameraFovRad(camera);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * perspectiveCameraAspect(camera));
    const horizonScreen = 0.435;
    const bandTopScreen = horizonScreen + 0.095;
    const bandBotScreen = horizonScreen + 0.018;
    const centerScreen = (bandTopScreen + bandBotScreen) * 0.5;
    const thetaY = (centerScreen - 0.5) * vFov;
    const localY = Math.tan(thetaY) * dist;
    const planeW = Math.tan(hFov / 2) * dist * 2.85;
    const bandFrac = bandTopScreen - bandBotScreen;
    const planeH = Math.max(2.4, Math.tan(bandFrac * vFov) * dist * 1.25);

    mesh.position.set(0, localY, -dist);
    mesh.scale.set(planeW, planeH, 1);
    mat.color.set("#1a082e").lerp(nightColor, n * 0.88);
  });

  return (
    <mesh ref={meshRef} geometry={geo} material={mat} renderOrder={4} frustumCulled={false} />
  );
}

/** Jagged horizon band — darker than day lilac sky; drawn after sky dome. */
export function SurfaceHorizonRidgelines({ cyclePhase }: SurfaceHorizonRidgelinesProps) {
  return (
    <SurfaceCameraPortal>
      <HorizonRidgelineBand cyclePhase={cyclePhase} />
    </SurfaceCameraPortal>
  );
}