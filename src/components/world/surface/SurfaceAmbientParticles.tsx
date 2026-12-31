import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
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
import { createSurfaceSoftSpriteTexture } from "@/lib/world/surface-soft-sprite-texture";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

type SurfaceAmbientParticlesProps = {
  cyclePhase: number;
  graphicsTierId: GraphicsTierId;
};

/** World-space point size — ~2–4 px spores, ~3–6 px fireflies at typical view distances. */
const SPORE_WORLD_SIZE = 0.028;
const FIREFLY_WORLD_SIZE = 0.068;

function particleCount(tier: GraphicsTierId, kind: "spore" | "firefly"): number {
  if (tier === "low") return 0;
  if (tier === "medium") return kind === "spore" ? 48 : 52;
  return kind === "spore" ? 120 : 60;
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
    const crimson = new Color("#c04890");
  const rnd = seededRandom(992);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = SURFACE_SPAWN_X + (rnd() - 0.5) * 42;
    positions[i * 3 + 1] = 0.5 + rnd() * 4.5;
    positions[i * 3 + 2] = SURFACE_SPAWN_Z + (rnd() - 0.5) * 42;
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

export function SurfaceAmbientParticles({ cyclePhase, graphicsTierId }: SurfaceAmbientParticlesProps) {
  const reducedMotion = usePrefersReducedMotion();
  const sporeRef = useRef<Points>(null);
  const flyRef = useRef<Points>(null);
  const n = nightBlend(cyclePhase);
  const sporeN = particleCount(graphicsTierId, "spore");
  const flyN = particleCount(graphicsTierId, "firefly");
  const spriteMap = useMemo(() => createSurfaceSoftSpriteTexture(), []);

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

  const sporeMat = useMemo(
    () =>
      new PointsMaterial({
        map: spriteMap,
        color: "#d8c8f8",
        size: SPORE_WORLD_SIZE,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        sizeAttenuation: true,
        alphaTest: 0.08,
        blending: AdditiveBlending,
      }),
    [spriteMap],
  );

  const flyMat = useMemo(
    () =>
      new PointsMaterial({
        map: spriteMap,
        vertexColors: true,
        size: FIREFLY_WORLD_SIZE,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        sizeAttenuation: true,
        alphaTest: 0.08,
        blending: AdditiveBlending,
      }),
    [spriteMap],
  );

  useFrame((state) => {
    const staticFireflies = reducedMotion || graphicsTierId === "low";
    if (staticFireflies && n < 0.42) return;
    const t = state.clock.elapsedTime;
    const cam = state.camera.position;
    const clampSize = (material: PointsMaterial, base: number, maxPx: number) => {
      const mesh = material === sporeMat ? sporeRef.current : flyRef.current;
      if (!mesh) return;
      const attr = mesh.geometry.getAttribute("position") as BufferAttribute;
      const i = Math.min(1, attr.count - 1);
      const dx = attr.getX(i) - cam.x;
      const dy = attr.getY(i) - cam.y;
      const dz = attr.getZ(i) - cam.z;
      const dist = Math.hypot(dx, dy, dz);
      const cap = (dist * maxPx) / 420;
      material.size = Math.min(base, Math.max(base * 0.35, cap));
    };

    if (sporeRef.current && sporeN > 0 && n < 0.55) {
      const attr = sporeRef.current.geometry.getAttribute("position") as BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < sporeN; i++) {
        arr[i * 3] = basePos[i * 3]! + Math.sin(t * 0.35 + i) * 0.4;
        arr[i * 3 + 1] = basePos[i * 3 + 1]! + Math.sin(t * 0.5 + i * 1.3) * 0.25 + t * 0.04;
        arr[i * 3 + 2] = basePos[i * 3 + 2]! + Math.cos(t * 0.32 + i) * 0.35;
      }
      attr.needsUpdate = true;
      sporeMat.opacity = 0.5 * (1 - n);
      clampSize(sporeMat, SPORE_WORLD_SIZE, 4);
    }
    if (flyRef.current && flyN > 0 && n > 0.32) {
      const attr = flyRef.current.geometry.getAttribute("position") as BufferAttribute;
      const arr = attr.array as Float32Array;
      if (!staticFireflies) {
        for (let i = 0; i < flyN; i++) {
          arr[i * 3] = flyBase[i * 3]! + Math.sin(t * 1.1 + i * 0.7) * 0.55;
          arr[i * 3 + 1] = flyBase[i * 3 + 1]! + Math.sin(t * 2.2 + i) * 0.35;
          arr[i * 3 + 2] = flyBase[i * 3 + 2]! + Math.cos(t * 0.9 + i) * 0.5;
        }
        attr.needsUpdate = true;
      }
      flyMat.opacity = staticFireflies
        ? 0.72 * Math.min(1, n * 1.15)
        : 0.78 * Math.min(1, n * 1.12) + Math.sin(t * 3) * 0.06 * n;
      clampSize(flyMat, FIREFLY_WORLD_SIZE, 10);
    }
  });

  if (graphicsTierId === "low" && n > 0.42) {
    return flyN > 0 ? (
      <points ref={flyRef} geometry={flyGeo} material={flyMat} frustumCulled={false} />
    ) : null;
  }
  if (reducedMotion && sporeN === 0 && flyN === 0) return null;
  if (sporeN === 0 && flyN === 0) return null;

  return (
    <group>
      {sporeN > 0 ? (
        <points ref={sporeRef} geometry={sporeGeo} material={sporeMat} frustumCulled={false} />
      ) : null}
      {flyN > 0 ? (
        <points ref={flyRef} geometry={flyGeo} material={flyMat} frustumCulled={false} />
      ) : null}
    </group>
  );
}