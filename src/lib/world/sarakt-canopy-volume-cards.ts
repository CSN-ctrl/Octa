import { Vector3 } from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";

export type CanopyVolumeCard = {
  position: Vector3;
  rotation: [number, number, number];
  scale: number;
  tint: number;
  shapeIndex: number;
};

const CLUMPS_PER_TREE: Record<"framing" | "hero" | "forest", [number, number]> = {
  framing: [5, 6],
  hero: [4, 6],
  forest: [4, 5],
};

/** v3c crowns — 4–6 atlas clumps per tree (varied shapes 0–7). */
export function canopyVolumeCardsForTree(
  treeSeed: number,
  _clumpCount: number,
  variant: "framing" | "hero" | "forest",
): CanopyVolumeCard[] {
  const rnd = seededRandom(4400 + Math.floor(treeSeed * 977) % 100000);
  const range = CLUMPS_PER_TREE[variant];
  const total = range[0] + Math.floor(rnd() * (range[1] - range[0] + 1));
  const cards: CanopyVolumeCard[] = [];
  const crownR =
    variant === "framing" ? 1.35 : variant === "hero" ? 1.05 : 0.82;

  const shapes = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = shapes.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shapes[i], shapes[j]] = [shapes[j]!, shapes[i]!];
  }

  for (let i = 0; i < total; i++) {
    const az = rnd() * Math.PI * 2;
    const el = (rnd() - 0.2) * 0.95;
    const r = (0.28 + rnd() * 0.52) * crownR;
    const pos = new Vector3(
      Math.cos(az) * Math.cos(el) * r,
      (0.18 + rnd() * 0.55) * crownR * 0.9,
      Math.sin(az) * Math.cos(el) * r,
    );
    const shapeIndex = shapes[i % shapes.length]!;
    cards.push({
      position: pos,
      rotation: [0, 0, 0],
      scale: 0.82 + rnd() * 0.38,
      tint: 0.92 + rnd() * 0.14,
      shapeIndex,
    });
  }
  return cards;
}