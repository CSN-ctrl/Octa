import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, type BufferGeometry, InstancedMesh, MeshStandardMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildEmberfruitInstanceMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { bufferGeometryFromGlbRoot, useGLTF } from "@/lib/world/sarakt-biome-glb";
import { buildEmberfruitGeometry } from "@/lib/world/sarakt-emberfruit-geometry";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedEmberfruitProps = {
  trees: TreePlacement[];
};

const DAY_CRIMSON = new Color("#c8283a");
const DAY_HIGHLIGHT = new Color("#e62c1a");
const NIGHT_EMISSIVE = new Color("#e62c1a");

function InstancedEmberfruitMesh({
  trees,
  geo,
}: {
  trees: TreePlacement[];
  geo: BufferGeometry;
}) {
  const ref = useRef<InstancedMesh>(null);
  const matRef = useRef<MeshStandardMaterial | null>(null);
  const material = useMemo(() => {
    const mat = new MeshStandardMaterial({
      color: DAY_CRIMSON.clone(),
      roughness: 0.42,
      metalness: 0.04,
      emissive: new Color("#4a1018"),
      emissiveIntensity: 0.1,
    });
    matRef.current = mat;
    return mat;
  }, []);

  const matrices = useMemo(() => buildEmberfruitInstanceMatrices(trees), [trees]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh || matrices.length === 0) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
    expandInstancedMeshBounds(mesh, matrices.length, 2.2);
  }, [matrices]);

  useFrame(() => {
    const mat = matRef.current;
    if (!mat) return;
    const n = nightBlend(readSurfaceFrameCyclePhase());
    mat.color.copy(DAY_CRIMSON).lerp(DAY_HIGHLIGHT, 0.38 + (1 - n) * 0.22);
    mat.emissive.set("#3a0a10").lerp(NIGHT_EMISSIVE, n * 0.95);
    mat.emissiveIntensity = 0.08 + n * 0.82;
  });

  const capacity = matrices.length;
  if (capacity === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[geo, material, capacity]}
      name="SaraktEmberfruit"
      frustumCulled={false}
      castShadow
      receiveShadow
    />
  );
}

function InstancedEmberfruitPlaceholder(props: InstancedEmberfruitProps) {
  const geo = useMemo(() => buildEmberfruitGeometry(), []);
  return <InstancedEmberfruitMesh trees={props.trees} geo={geo} />;
}

function InstancedEmberfruitFromGlb({ url, trees }: InstancedEmberfruitProps & { url: string }) {
  const { scene } = useGLTF(url);
  const geo = useMemo(
    () => bufferGeometryFromGlbRoot(scene, "sarakt-emberfruit") ?? buildEmberfruitGeometry(),
    [scene],
  );
  return <InstancedEmberfruitMesh trees={trees} geo={geo} />;
}

/** Placeholder lathe berries today; set `SARAKT_BIOME_GLB_PATHS.emberfruit` for Blender GLB. */
export function InstancedEmberfruit(props: InstancedEmberfruitProps) {
  const glb = saraktBiomeGlbPath("emberfruit");
  if (glb) return <InstancedEmberfruitFromGlb url={glb} {...props} />;
  return <InstancedEmberfruitPlaceholder {...props} />;
}