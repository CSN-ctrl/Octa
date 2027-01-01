import { useFrame, useThree } from "@react-three/fiber";
import { useRef, useState, type RefObject } from "react";
import type { Group } from "three";
import { Vector3 } from "three";
import { BIOME_LOD1_DISTANCE_M } from "@/lib/world/sarakt-biome-asset-manifest";

/** Distance from camera to `root` world position — swap to LOD1 beyond threshold. */
export function useBiomeLod1Visible(root: RefObject<Group | null>): boolean {
  const camera = useThree((s) => s.camera);
  const [lod1, setLod1] = useState(false);
  const world = useRef(new Vector3());

  useFrame(() => {
    const g = root.current;
    if (!g) return;
    g.getWorldPosition(world.current);
    const d = camera.position.distanceTo(world.current);
    const next = d > BIOME_LOD1_DISTANCE_M;
    if (next !== lod1) setLod1(next);
  });

  return lod1;
}