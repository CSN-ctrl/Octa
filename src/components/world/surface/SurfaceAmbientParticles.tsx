import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  PointsMaterial,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z } from "@/lib/world/surface-spawn-anchor";

type SurfaceAmbientParticlesProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

function particleCount(tier: GraphicsTierId, kind: "spore" | "firefly"): number {
  if (tier === "low") return kind === "spore" ? 0 : 0;
  if (tier === "medium") return kind === "spore" ? 48 : 36;
  return kind === "spore" ? 120 : 90;
}

function buildSpores(count: number): BufferGeometry {
  const positions = new Float32Array(count * 3);
  const rnd = seededRandom(441);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = SURFACE_SPAWN_X + (rnd() - 0.5) * 48;
    positions[i * 3 + 1] = 0.8 + rnd() * 6.5;
    positions[i * 3 + 2] = SURFACE_SPAWN_Z + (rnd() - 0.5) * 48;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  return geo;
}

function buildFireflies(count: number): BufferGeometry {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const lilac = new Color("#c8a8f0");
  const crimson = new Color("#e04068");
  const rnd = seededRandom(992);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = SURFACE_SPAWN_X + (rnd() - 0.5) * 38;
    positions[i * 3 + 1] = 0.35 + rnd() * 3.2;
    positions[i * 3 + 2] = SURFACE_SPAWN_Z + (rnd() - 0.5) * 38;
    const c = rnd() > 0.35 ? lilac : crimson;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(positions, 3));
  geo.setAttribute("color", new BufferAttribute(colors, 3));
  return geo;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function SurfaceAmbientParticles({ cyclePhase, graphicsTierId }: SurfaceAmbientParticlesProps) {
  const reducedMotion = usePrefersReducedMotion();
  const sporeRef = useRef<Points>(null);
  const flyRef = useRef<Points>(null);
  const n = nightBlend(cyclePhase);
  const sporeN = particleCount(graphicsTierId, "spore");
  const flyN = particleCount(graphicsTierId, "firefly");
  const sporeGeo = useMemo(() => buildSpores(Math.max(sporeN, 1)), [sporeN]);
  const flyGeo = useMemo(() => buildFireflies(Math.max(flyN, 1)), [flyN]);
  const basePos = useMemo(() => {
    const attr = sporeGeo.getAttribute("position") as BufferAttribute;
    return new Float32Array(attr.array);
  }, [sporeGeo]);
  const flyBase = useMemo(() => {
    const attr = flyGeo.getAttribute("position") as BufferAttribute;
    return new Float32Array(attr.array);
  }, [flyGeo]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (sporeRef.current && sporeN > 0 && n < 0.55) {
      const attr = sporeRef.current.geometry.getAttribute("position") as BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < sporeN; i++) {
        arr[i * 3] = basePos[i * 3]! + Math.sin(t * 0.35 + i) * 0.4;
        arr[i * 3 + 1] = basePos[i * 3 + 1]! + Math.sin(t * 0.5 + i * 1.3) * 0.25 + t * 0.04;
        arr[i * 3 + 2] = basePos[i * 3 + 2]! + Math.cos(t * 0.32 + i) * 0.35;
      }
      attr.needsUpdate = true;
    }
    if (flyRef.current && flyN > 0 && n > 0.42) {
      const attr = flyRef.current.geometry.getAttribute("position") as BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < flyN; i++) {
        arr[i * 3] = flyBase[i * 3]! + Math.sin(t * 1.1 + i * 0.7) * 0.55;
        arr[i * 3 + 1] = flyBase[i * 3 + 1]! + Math.sin(t * 2.2 + i) * 0.35;
        arr[i * 3 + 2] = flyBase[i * 3 + 2]! + Math.cos(t * 0.9 + i) * 0.5;
      }
      attr.needsUpdate = true;
      const mat = flyRef.current.material as PointsMaterial;
      mat.opacity = 0.35 + Math.sin(t * 3) * 0.08;
    }
  });

  if (reducedMotion || (sporeN === 0 && flyN === 0)) return null;

  return (
    <group>
      {sporeN > 0 ? (
        <points ref={sporeRef} geometry={sporeGeo} frustumCulled={false}>
          <pointsMaterial
            color="#d8c8f8"
            size={2.2}
            transparent
            opacity={0.42 * (1 - n)}
            depthWrite={false}
            sizeAttenuation
            blending={AdditiveBlending}
          />
        </points>
      ) : null}
      {flyN > 0 ? (
        <points ref={flyRef} geometry={flyGeo} frustumCulled={false}>
          <pointsMaterial
            vertexColors
            size={2.8}
            transparent
            opacity={0.38 * n}
            depthWrite={false}
            sizeAttenuation
            blending={AdditiveBlending}
          />
        </points>
      ) : null}
    </group>
  );
}