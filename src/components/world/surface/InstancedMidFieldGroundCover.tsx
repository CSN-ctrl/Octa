import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import type { GraphicsTierId } from "@/lib/planet-hud/types";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { floraCrimsonEmissiveHex } from "@/lib/world/canonical-alien-fire";
import { applyInstancedGroundCoverShaders } from "@/lib/planet-hud/vegetation-grass-shader";
import { groundCoverEmissiveForTier } from "@/lib/world/surface-ground-cover-emissive";
import { useSaraktWorldTextures } from "@/components/world/surface/SaraktWorldTextureContext";
import { buildAtlasFernRosetteGeometry, buildAtlasGrassTuftGeometry } from "@/lib/world/surface-flora-atlas-geometry";
import { seededRandom } from "@/lib/world/surface-seeded-random";
import { SURFACE_SPAWN_X, SURFACE_SPAWN_Z, distXZFromSpawn } from "@/lib/world/surface-spawn-anchor";
import { surfaceTerrainHeight } from "@/lib/world/surface-terrain";
import { isOnSpawnPath } from "@/lib/world/surface-path-utils";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { isInHousePlotExclusion } from "@/lib/world/sarakt-house-plot-exclusion";

type InstancedMidFieldGroundCoverProps = {
  graphicsTierId: GraphicsTierId;
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function countsForTier(tier: GraphicsTierId): { grass: number; fern: number } {
  if (tier === "high") return { grass: 88, fern: 58 };
  if (tier === "medium") return { grass: 112, fern: 76 };
  return { grass: 38, fern: 26 };
}

function placeMidFieldMatrices(count: number, seed: number, species: "grass" | "fern"): Matrix4[] {
  const rnd = seededRandom(seed);
  const tmp = new Matrix4();
  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  const up = new Vector3(0, 1, 0);
  const out: Matrix4[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 60) {
    guard += 1;
    const ang = rnd() * Math.PI * 2;
    const dist = 14 + rnd() * 38;
    const x = SURFACE_SPAWN_X + Math.cos(ang) * dist;
    const z = SURFACE_SPAWN_Z + Math.sin(ang) * dist;
  const d = distXZFromSpawn(x, z);
    if (d < 12 || d > 52) continue;
    if (isOnSpawnPath(x, z, 1.15)) continue;
    const fade = 1 - smoothstep(38, 54, d);
    if (rnd() > 0.28 + fade * 0.62) continue;
    const clump = Math.floor(rnd() * 5);
    for (let c = 0; c < clump + 1 && out.length < count; c++) {
      const ox = (rnd() - 0.5) * 1.8;
      const oz = (rnd() - 0.5) * 1.8;
      const cx = x + ox;
      const cz = z + oz;
      if (isOnSpawnPath(cx, cz, 0.95)) continue;
      if (isInHousePlotExclusion(cx, cz)) continue;
      const y = surfaceTerrainHeight(cx, cz);
      const distScale = 1.45 + (d / 48) * 1.15;
      const base = species === "grass" ? 1.05 : 0.95;
      const sy = base * distScale * (0.92 + rnd() * 0.38);
      const sx = sy * (0.88 + rnd() * 0.22);
      pos.set(cx, y, cz);
      quat.setFromAxisAngle(up, rnd() * Math.PI * 2);
      scl.set(sx, sy, sx);
      tmp.compose(pos, quat, scl);
      out.push(tmp.clone());
    }
  }
  return out;
}

export function InstancedMidFieldGroundCover({ graphicsTierId }: InstancedMidFieldGroundCoverProps) {
  const textures = useSaraktWorldTextures();
  const grassRef = useRef<InstancedMesh>(null);
  const fernRef = useRef<InstancedMesh>(null);
  const { grass, fern } = countsForTier(graphicsTierId);

  const grassGeo = useMemo(() => buildAtlasGrassTuftGeometry(), []);
  const fernGeo = useMemo(() => buildAtlasFernRosetteGeometry(), []);

  const grassMat = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: "#a898d8",
      roughness: 1,
      metalness: 0,
      transparent: true,
      alphaTest: 0.05,
      side: DoubleSide,
      depthWrite: false,
    });
    const atlas = textures?.v3?.grassFernAtlas ?? textures?.fernGrass.albedo;
    if (atlas) mat.map = atlas;
    applyInstancedGroundCoverShaders(mat);
    return mat;
  }, [textures]);

  const fernMat = useMemo(() => {
    const mat = grassMat.clone();
    mat.color.set("#b090e8");
    return mat;
  }, [grassMat]);

  const grassMatrices = useMemo(
    () => placeMidFieldMatrices(grass, 4411, "grass"),
    [grass],
  );
  const fernMatrices = useMemo(
    () => placeMidFieldMatrices(fern, 4413, "fern"),
    [fern],
  );

  useLayoutEffect(() => {
    const mesh = grassRef.current;
    if (!mesh || grassMatrices.length === 0) return;
    grassMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = grassMatrices.length;
    mesh.computeBoundingSphere();
  }, [grassMatrices]);

  useLayoutEffect(() => {
    const mesh = fernRef.current;
    if (!mesh || fernMatrices.length === 0) return;
    fernMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = fernMatrices.length;
    mesh.computeBoundingSphere();
  }, [fernMatrices]);

  useFrame((state) => {
    const phase = readSurfaceFrameCyclePhase();
    const n = nightBlend(phase);
    const emissiveHex = floraCrimsonEmissiveHex(phase);
    const { emissiveIntensity } = groundCoverEmissiveForTier(phase, graphicsTierId);
    const tick = (mat: MeshStandardMaterial) => {
      mat.color.set("#b8a0e8").lerp(new Color("#8a5888"), n * 0.28).lerp(new Color("#9a5068"), n * 0.32);
      mat.emissive.set(emissiveHex);
      mat.emissiveIntensity = emissiveIntensity * (0.32 + n * 0.42);
      const shader = mat.userData.shader as { uniforms: { uTime?: { value: number } } } | undefined;
      if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime;
    };
    tick(grassMat);
    tick(fernMat);
  });

  if (!textures) return null;

  return (
    <group frustumCulled={false}>
      <instancedMesh
        ref={grassRef}
        args={[grassGeo, grassMat, 0]}
        name="SaraktMidFieldGrass"
        frustumCulled={false}
      />
      <instancedMesh
        ref={fernRef}
        args={[fernGeo, fernMat, 0]}
        name="SaraktMidFieldFern"
        frustumCulled={false}
      />
    </group>
  );
}