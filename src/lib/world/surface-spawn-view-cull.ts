import { DEFAULT_GROUNDED_POSE } from "@/lib/world/grounded-surface-camera";
import type { TreePlacement } from "@/components/world/surface/BranchingSilverTrees";

const LEFT_SCREEN_FRAC = 0.08;
const CROWN_RADIUS_M = 2.8;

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
  return ndcX + crownEdge > -1 + LEFT_SCREEN_FRAC * 2;
}

export function filterTreesForDefaultSpawnView(trees: TreePlacement[]): TreePlacement[] {
  return trees.filter(treeVisibleFromDefaultSpawnView);
}