import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Group, Mesh, MeshBasicMaterial } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildHorizonRidgelineScreenProfile } from "@/lib/world/sarakt-horizon-ridgeline-geometry";

type SurfaceHorizonRidgelinesProps = {
  cyclePhase: number;
};

/** Screen-locked horizon band — unlit, no fog, renderOrder below terrain. */
export function SurfaceHorizonRidgelines({ cyclePhase }: SurfaceHorizonRidgelinesProps) {
  const rigRef = useRef<Group>(null);
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const n = nightBlend(cyclePhase);

  const geo = useMemo(() => buildHorizonRidgelineScreenProfile(1, 0.5), []);

  const mat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: "#1b1a41",
        fog: false,
        depthWrite: true,
        depthTest: true,
      }),
    [],
  );

  useFrame(() => {
    const rig = rigRef.current;
    const mesh = meshRef.current;
    if (!rig || !mesh) return;
    const dist = 94;
    const vFov = (camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const horizonScreen = 0.41;
    const bandTopScreen = horizonScreen + 0.07;
    const bandBotScreen = horizonScreen + 0.025;
    const centerScreen = (bandTopScreen + bandBotScreen) * 0.5;
    const thetaY = (centerScreen - 0.5) * vFov;
    const localY = Math.tan(thetaY) * dist;
    const planeW = Math.tan(hFov / 2) * dist * 2.5;
    const bandFrac = bandTopScreen - bandBotScreen;
    const planeH = Math.tan(bandFrac * vFov) * dist * 0.95;

    rig.position.copy(camera.position);
    rig.quaternion.copy(camera.quaternion);
    mesh.position.set(0, localY, -dist);
    mesh.scale.set(planeW, planeH, 1);
    mat.color.set("#1b1a41").lerp(new Color("#2d2a52"), n * 0.95);
  });

  return (
    <group ref={rigRef}>
      <mesh ref={meshRef} geometry={geo} material={mat} renderOrder={-1} frustumCulled={false} />
    </group>
  );
}