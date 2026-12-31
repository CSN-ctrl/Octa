import { describe, expect, it } from "vitest";
import {
  canopyCentroidMaxReach,
  canopyShapeHasViableCoverage,
  pruneCanopyVolumeCards,
} from "@/lib/world/sarakt-canopy-card-cull";
import type { CanopyVolumeCard } from "@/lib/world/sarakt-canopy-volume-cards";
import { Vector3 } from "three";

describe("sarakt-canopy-card-cull", () => {
  it("rejects sparse atlas shapes and tiny filler cards", () => {
    expect(canopyShapeHasViableCoverage(3)).toBe(false);
    expect(canopyShapeHasViableCoverage(6)).toBe(false);
    expect(canopyShapeHasViableCoverage(0)).toBe(true);
    const cards: CanopyVolumeCard[] = [
      {
        position: new Vector3(0.8, 0.1, 0.2),
        rotation: [0, 0, 0],
        scale: 0.55,
        shapeIndex: 0,
      },
      {
        position: new Vector3(0.7, 0.1, 0.2),
        rotation: [0, 0, 0],
        scale: 0.72,
        shapeIndex: 6,
      },
      {
        position: new Vector3(0.7, 0.1, 0.2),
        rotation: [0, 0, 0],
        scale: 0.74,
        shapeIndex: 1,
      },
    ];
    expect(pruneCanopyVolumeCards(cards)).toHaveLength(1);
    expect(pruneCanopyVolumeCards(cards)[0]!.shapeIndex).toBe(1);
  });

  it("shrinks centroid reach so shell geometry fits 1.0R", () => {
    const R = 1.3;
    const cardSize = 1.0;
    const reach = canopyCentroidMaxReach(R, cardSize, 1.0);
    expect(reach).toBeLessThan(R);
    expect(reach + cardSize * 0.58).toBeLessThanOrEqual(R + 0.001);
  });
});