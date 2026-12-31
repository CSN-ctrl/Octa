import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Mesh, MeshBasicMaterial, Vector3 } from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { buildHorizonRidgelineStrip } from "@/lib/world/sarakt-horizon-ridgeline-geometry";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";

type SurfaceHorizonRidgelinesProps = {
  cyclePhase: number;
};

/** Far-world jagged ridge band — depth-tested behind foreground terrain and trees. */
export function SurfaceHorizonRidgelines({ cyclePhase }: SurfaceHorizonRidgelinesProps) {
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const n = nightBlend(cyclePhase);
  const nightColor = useMemo(() => new Color("#34315a"), []);
  const forward = useMemo(() => new Vector3(), []);

  const geo = useMemo(() => buildHorizonRidgelineStrip(240, 12), []);

  const mat = useMemo(
    () =>
      new MeshBasicMaterial({
        color: "#07031a",
        fog: true,
        depthWrite: true,
        depthTest: true,
        transparent: true,
        opacity: 0.97,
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
    const dist = 78;
    const x = camera.position.x + forward.x * dist;
    const z = camera.position.z + forward.z * dist;
    const groundY = surfaceTerrainHeight(x, z);
    mesh.position.set(x, groundY + 0.35, z);
    mesh.rotation.set(0, Math.atan2(forward.x, forward.z) + Math.PI, 0);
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