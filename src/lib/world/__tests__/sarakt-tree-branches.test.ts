import { describe, expect, it } from "vitest";
import {
  branchDefinitionsForVariant,
  canopyClumpAnchorsForTree,
} from "@/lib/world/sarakt-tree-branches";

describe("sarakt-tree-branches", () => {
  it("places 3–6 canopy clumps on distinct branch tips for heroes", () => {
    const branches = branchDefinitionsForVariant("hero");
    expect(branches.length).toBeGreaterThanOrEqual(5);
    const anchors = canopyClumpAnchorsForTree(branches, "hero", 1.25);
    expect(anchors.length).toBeGreaterThanOrEqual(3);
    expect(anchors.length).toBeLessThanOrEqual(6);
    const positions = anchors.map((a) => `${a.position.x.toFixed(2)},${a.position.y.toFixed(2)}`);
    expect(new Set(positions).size).toBe(anchors.length);
  });

  it("places 5–6 clumps for framing heroes", () => {
    const branches = branchDefinitionsForVariant("framing");
    const anchors = canopyClumpAnchorsForTree(branches, "framing", 2.1);
    expect(anchors.length).toBeGreaterThanOrEqual(5);
    expect(anchors.length).toBeLessThanOrEqual(6);
  });

  it("varies atlas shape index per clump", () => {
    const branches = branchDefinitionsForVariant("hero");
    const a = canopyClumpAnchorsForTree(branches, "hero", 0.2);
    const b = canopyClumpAnchorsForTree(branches, "hero", 3.7);
    const shapesA = a.map((x) => x.shapeIndex).sort().join(",");
    const shapesB = b.map((x) => x.shapeIndex).sort().join(",");
    expect(shapesA).not.toBe(shapesB);
  });
});