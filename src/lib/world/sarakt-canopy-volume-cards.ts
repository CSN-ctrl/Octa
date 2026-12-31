import { Vector3 } from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";

export type CanopyVolumeCard = {
  position: Vector3;
  rotation: [number, number, number];
  scale: number;
  shapeIndex: number;
};

const CARDS_PER_TREE: Record<"framing" | "hero" | "forest", [number, number]> = {
  framing: [16, 20],
  hero: [14, 18],
  forest: [12, 16],
};

/** v3c crowns — 12–20 overlapping atlas clumps in an irregular rounded volume. */
export function canopyVolumeCardsForTree(
  treeSeed: number,
  variant: "framing" | "hero" | "forest",
): CanopyVolumeCard[] {
  const rnd = seededRandom(4400 + Math.floor(treeSeed * 977) % 100000);
  const range = CARDS_PER_TREE[variant];
  const total = range[0] + Math.floor(rnd() * (range[1] - range[0] + 1));
  const cards: CanopyVolumeCard[] = [];
  const crownR =
    variant === "framing" ? 1.55 : variant === "hero" ? 1.22 : 0.95;

  const shapes = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = shapes.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shapes[i], shapes[j]] = [shapes[j]!, shapes[i]!];
  }

  for (let i = 0; i < total; i++) {
    const az = rnd() * Math.PI * 2;
    const el = (rnd() - 0.35) * 1.15;
    const shell = 0.22 + rnd() * 0.78;
    const r = shell * crownR * (0.85 + rnd() * 0.55);
    const pos = new Vector3(
      Math.cos(az) * Math.cos(el) * r,
      (0.08 + rnd() * 0.72) * crownR * 1.05,
      Math.sin(az) * Math.cos(el) * r,
    );
    const shapeIndex = shapes[i % shapes.length]!;
    const yaw = rnd() * Math.PI * 2;
    const roll = (rnd() - 0.5) * 0.62;
    const pitch = (rnd() - 0.5) * 0.38;
    cards.push({
      position: pos,
      rotation: [pitch, yaw, roll],
      scale: 0.6 + rnd() * 0.8,
      shapeIndex,
    });
  }
  return cards;
}