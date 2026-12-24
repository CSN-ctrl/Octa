import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
} from "three";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";

type SurfaceNightStarDomeProps = {
  cyclePhase: number;
};

const STAR_COLORS = ["#e8e3ee", "#d0a2ea", "#b8d0ff"] as const;

function buildStarGeometry(count: number, radius: number): BufferGeometry {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cA = new Color(STAR_COLORS[0]);
  const cB = new Color(STAR_COLORS[1]);
  const cC = new Color(STAR_COLORS[2]);
  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = radius * (0.82 + Math.random() * 0.18);
    const sx = r * Math.sin(phi) * Math.cos(theta);
    const sy = r * Math.cos(phi);
    const sz = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3] = sx;
    positions[i * 3 + 1] = sy;
    positions[i * 3 + 2] = sz;
    const pick = Math.random();
    const col = pick < 0.45 ? cA : pick < 0.8 ? cB : cC;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("color", new BufferAttribute(colors, 3));
  return geo;
}

export function SurfaceNightStarDome({ cyclePhase }: SurfaceNightStarDomeProps) {
  const pointsRef = useRef<Points>(null);
  const { camera } = useThree();
  const n = nightBlend(cyclePhase);
  const geometry = useMemo(() => buildStarGeometry(4800, 72), []);

  const opacity = useMemo(() => 0.18 + n * 0.77, [n]);
  const size = useMemo(() => 2 + n * 1.6, [n]);

  useFrame(() => {
    const pts = pointsRef.current;
    if (!pts) return;
    pts.position.copy(camera.position);
  });

  if (opacity < 0.2) return null;

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false} renderOrder={-2}>
      <pointsMaterial
        vertexColors
        size={size}
        sizeAttenuation={false}
        transparent
        opacity={opacity}
        depthWrite={false}
        fog={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}