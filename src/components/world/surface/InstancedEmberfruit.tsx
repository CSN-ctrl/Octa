import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, type BufferGeometry, InstancedMesh, MeshStandardMaterial } from "three";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";
import { nightBlend } from "@/lib/planet-hud/day-night-cycle";
import { readSurfaceFrameCyclePhase } from "@/lib/world/sarakt-surface-cycle-phase-frame";
import { buildEmberfruitInstanceMatrices } from "@/lib/world/sarakt-biome-asset-placement";
import { saraktBiomeEmissiveIntensity, saraktBiomeGlbPath } from "@/lib/world/sarakt-biome-asset-manifest";
import { firstStandardMaterialFromGlb, mergedGeometryFromGlbRoot, useGLTF } from "@/lib/world/sarakt-biome-glb";
import { buildEmberfruitGeometry } from "@/lib/world/sarakt-emberfruit-geometry";
import { expandInstancedMeshBounds } from "@/lib/world/sarakt-instanced-mesh-bounds";

type InstancedEmberfruitProps = {
  trees: TreePlacement[];
};

const DAY_CRIMSON = new Color("#c8283a");

function InstancedEmberfruitMesh({
  trees,
  geo,
  material,
}: {
  trees: TreePlacement[];
  geo: BufferGeometry;
  material: MeshStandardMaterial;
}) {
  const ref = useRef<InstancedMesh>(null);
  const matRef = useRef(material);
  matRef.current = material;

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
    mat.emissiveIntensity = saraktBiomeEmissiveIntensity(n);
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
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: DAY_CRIMSON.clone(),
        roughness: 0.42,
        metalness: 0.04,
        emissive: new Color("#e62c1a"),
        emissiveIntensity: 0.3,
      }),
    [],
  );
  return <InstancedEmberfruitMesh trees={props.trees} geo={geo} material={material} />;
}

function InstancedEmberfruitFromGlb({ url, trees }: InstancedEmberfruitProps & { url: string }) {
  const { scene } = useGLTF(url);
  const geo = useMemo(
    () => mergedGeometryFromGlbRoot(scene, "sarakt-emberfruit") ?? buildEmberfruitGeometry(),
    [scene],
  );
  const material = useMemo(
    () => firstStandardMaterialFromGlb(scene) ?? new MeshStandardMaterial({ color: "#c8283a" }),
    [scene],
  );
  return <InstancedEmberfruitMesh trees={trees} geo={geo} material={material} />;
}

export function InstancedEmberfruit(props: InstancedEmberfruitProps) {
  const glb = saraktBiomeGlbPath("emberfruit");
  if (glb) return <InstancedEmberfruitFromGlb url={glb} {...props} />;
  return <InstancedEmberfruitPlaceholder {...props} />;
}