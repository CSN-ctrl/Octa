import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildHorizonRidgelineStrip } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SurfaceHorizonRidgelinesProps = {
  cyclePhase: number;
};

const HORIZON_DIST = 108;
const RIDGE_LIFT = 7.8;

/** Far-world jagged ridge — above local ground, fog-exempt, depth-tested. */
export function SurfaceHorizonRidgelines({ cyclePhase }: SurfaceHorizonRidgelinesProps) {
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const n = nightBlend(cyclePhase);
  const nightColor = useMemo(() => new Color("#34315a"), []);
  const forward = useMemo(() => new Vector3(), []);

  const geo = useMemo(() => buildHorizonRidgelineStrip(280, 26), []);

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
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
    forward.normalize();
    const x = camera.position.x + forward.x * HORIZON_DIST;
    const z = camera.position.z + forward.z * HORIZON_DIST;
    const groundY = surfaceTerrainHeight(x, z);
    mesh.position.set(x, groundY + RIDGE_LIFT, z);
    mesh.rotation.set(0, Math.atan2(forward.x, forward.z) + Math.PI, 0);
    mesh.scale.set(1.15, 1.35, 1);
    mat.color.set("#07031a").lerp(nightColor, n * 0.88);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geo}
      material={mat}
      frustumCulled={false}
      renderOrder={0}
    />
  );
}