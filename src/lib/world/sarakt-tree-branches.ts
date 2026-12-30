import { Vector3 } from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";

export type TreeBranchDef = {
  start: Vector3;
  dir: Vector3;
  len: number;
  radius: number;
};

export type CanopyClumpAnchor = {
  position: Vector3;
  rotation: [number, number, number];
  shapeIndex: number;
  scale: number;
};

/** Visible forks off the white trunk — tips stay separated for multi-clump crowns. */
export function branchDefinitionsForVariant(
  variant: "framing" | "hero" | "forest",
): TreeBranchDef[] {
  const h = variant === "framing" ? 2.35 : variant === "hero" ? 2.05 : 1.22;
  const main: TreeBranchDef[] = [
    { start: new Vector3(0, h, 0), dir: new Vector3(0.58, 0.36, 0.14), len: 0.78, radius: 0.058 },
    { start: new Vector3(0, h + 0.18, 0), dir: new Vector3(-0.52, 0.4, -0.2), len: 0.72, radius: 0.052 },
    { start: new Vector3(0, h + 0.38, 0), dir: new Vector3(0.14, 0.48, 0.5), len: 0.66, radius: 0.048 },
    { start: new Vector3(0, h + 0.55, 0), dir: new Vector3(-0.26, 0.44, -0.44), len: 0.6, radius: 0.045 },
  ];
  if (variant === "framing" || variant === "hero") {
    main.push(
      { start: new Vector3(0, h + 0.72, 0), dir: new Vector3(-0.38, 0.38, 0.48), len: 0.58, radius: 0.042 },
      { start: new Vector3(0, h + 0.28, 0), dir: new Vector3(0.44, 0.35, -0.5), len: 0.55, radius: 0.04 },
    );
    if (variant === "framing") {
      main.push(
        { start: new Vector3(0, h + 0.9, 0), dir: new Vector3(0.12, 0.42, -0.56), len: 0.62, radius: 0.04 },
      );
    }
    return main;
  }
  return main.slice(0, 4);
}

export function branchTipWorld(def: TreeBranchDef): Vector3 {
  return def.start.clone().add(def.dir.clone().normalize().multiplyScalar(def.len));
}

/** 3–6 clump anchors at branch tips; shape index and scale vary per tree seed. */
export function canopyClumpAnchorsForTree(
  branches: TreeBranchDef[],
  variant: "framing" | "hero" | "forest",
  treeSeed: number,
): CanopyClumpAnchor[] {
  const rnd = seededRandom(901 + Math.floor(treeSeed * 1000) % 5000);
  const minC = 3;
  const maxC = 6;
  const desired =
    variant === "framing"
      ? 5 + Math.floor(rnd() * 2)
      : variant === "hero"
        ? minC + Math.floor(rnd() * (maxC - minC + 1))
        : minC + Math.floor(rnd() * (maxC - minC));
  const picked = [...branches]
    .sort((a, b) => b.len - a.len)
    .slice(0, Math.min(desired, branches.length));

  return picked.map((def, i) => {
    const tip = branchTipWorld(def);
    const dir = def.dir.clone().normalize();
    tip.add(dir.multiplyScalar(0.12));
    const shapeIndex = Math.floor(rnd() * 4) % 4;
    const yawJitter = (rnd() - 0.5) * 0.55;
    const pitchJitter = 0.22 + rnd() * 0.28;
    const baseYaw = Math.atan2(def.dir.x, def.dir.z) + yawJitter;
    const scale =
      (variant === "framing" ? 1.38 : variant === "hero" ? 1.12 : 0.88) * (0.88 + rnd() * 0.28);
    return {
      position: tip,
      rotation: [pitchJitter, baseYaw + i * 0.08, (rnd() - 0.5) * 0.18] as [number, number, number],
      shapeIndex,
      scale,
    };
  });
}