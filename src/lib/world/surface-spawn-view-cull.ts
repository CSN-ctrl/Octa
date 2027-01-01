import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";

const LEFT_SCREEN_FRAC = 0.14;
const CROWN_RADIUS_M = 3.4;

/** Drop trees whose crown centre would sit in the left ~8% of the default spawn frustum. */
export function treeVisibleFromDefaultSpawnView(t: TreePlacement): boolean {
  const pose = DEFAULT_GROUNDED_POSE;
  const dx = t.x - pose.x;
  const dz = t.z - pose.z;
  const sinY = Math.sin(pose.yaw);
  const cosY = Math.cos(pose.yaw);
  const forward = dx * sinY + dz * cosY;
  const left = dx * cosY - dz * sinY;
  if (forward < 1.5) return true;
  const halfFovTan = Math.tan((68 * Math.PI) / 180 / 2);
  const ndcX = left / (forward * halfFovTan);
  const crownEdge = (CROWN_RADIUS_M * (t.scale ?? 1)) / (forward * halfFovTan);
  const margin = -1 + LEFT_SCREEN_FRAC * 2;
  if (t.sizeVariant === "framing") {
    return ndcX + crownEdge * 1.15 > margin + 0.06;
  }
  return ndcX + crownEdge > margin;
}

export function filterTreesForDefaultSpawnView(trees: TreePlacement[]): TreePlacement[] {
  return trees.filter(treeVisibleFromDefaultSpawnView);
}