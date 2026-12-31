import { Vector3 } from "three";
import { seededRandom } from "@/lib/world/surface-seeded-random";

export type CanopyVolumeCard = {
  /** Unit direction × shell distance (shell in ~0.62–0.9, length ≤ 0.95). */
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

/** Card placements on a unit sphere shell (world scale = × crown radius R). */
export function canopyVolumeCardsForTree(
  treeSeed: number,
  variant: "framing" | "hero" | "forest",
): CanopyVolumeCard[] {
  const rnd = seededRandom(4400 + Math.floor(treeSeed * 977) % 100000);
  const range = CARDS_PER_TREE[variant];
  const total = range[0] + Math.floor(rnd() * (range[1] - range[0] + 1));
  const cards: CanopyVolumeCard[] = [];

  const shapes = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = shapes.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shapes[i], shapes[j]] = [shapes[j]!, shapes[i]!];
  }

  for (let i = 0; i < total; i++) {
    const az = rnd() * Math.PI * 2;
    const el = (rnd() - 0.5) * 1.05;
    const shell = 0.62 + rnd() * 0.28;
    const cosEl = Math.cos(el);
    const pos = new Vector3(
      Math.cos(az) * cosEl * shell,
      Math.sin(el) * shell * 0.72,
      Math.sin(az) * cosEl * shell,
    );
    if (pos.length() > 0.94) pos.multiplyScalar(0.94 / pos.length());
    const shapeIndex = shapes[i % shapes.length]!;
    const yaw = rnd() * Math.PI * 2;
    const roll = (rnd() - 0.5) * 0.45;
    const pitch = (rnd() - 0.5) * 0.32;
    cards.push({
      position: pos,
      rotation: [pitch, yaw, roll],
      scale: 0.72 + rnd() * 0.22,
      shapeIndex,
    });
  }
  return cards;
}