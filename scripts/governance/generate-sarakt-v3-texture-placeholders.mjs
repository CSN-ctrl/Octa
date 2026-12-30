/**
 * Painted-style placeholder WebPs for Sarakt surface v3 (512²).
 * Run: node scripts/governance/generate-sarakt-v3-texture-placeholders.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../../public/textures/sarakt-world-v3");
const SIZE = 512;

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function paintSoil(buf) {
  const rnd = seeded(11);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const n = rnd() * 0.12;
      const vein = Math.abs(Math.sin(x * 0.09 + y * 0.07)) > 0.82 ? 0.22 : 0;
      const r = 28 + n * 40 + vein * 55;
      const g = 22 + n * 28 + vein * 18;
      const b = 48 + n * 55 + vein * 95;
      const shade = 0.85 + (y / SIZE) * 0.18;
      buf[i] = Math.min(255, r * shade);
      buf[i + 1] = Math.min(255, g * shade);
      buf[i + 2] = Math.min(255, b * shade);
      buf[i + 3] = 255;
    }
  }
}

function paintMoss(buf) {
  const rnd = seeded(23);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const blob = Math.sin(x * 0.05) * Math.cos(y * 0.06);
      const lit = 0.78 + blob * 0.12 + rnd() * 0.08;
      buf[i] = 52 * lit;
      buf[i + 1] = 38 * lit;
      buf[i + 2] = 92 * lit;
      buf[i + 3] = 255;
    }
  }
}

function paintPath(buf) {
  const rnd = seeded(37);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const wear = rnd() * 0.1;
      const r = 42 + wear * 80;
      const g = 36 + wear * 60;
      const b = 58 + wear * 70;
      buf[i] = r;
      buf[i + 1] = g;
      buf[i + 2] = b;
      buf[i + 3] = 255;
    }
  }
}

function paintRock(buf) {
  const rnd = seeded(51);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const facet = Math.floor((x * 0.08 + y * 0.11 + rnd() * 2) % 3);
      const base = [72, 68, 98][facet];
      const shade = 0.75 + (x + y) / (SIZE * 4);
      buf[i] = base * shade;
      buf[i + 1] = base * 0.95 * shade;
      buf[i + 2] = (base + 35) * shade;
      buf[i + 3] = 255;
    }
  }
}

function paintBark(buf) {
  const rnd = seeded(61);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      const stripe = Math.sin(y * 0.12) * 0.08;
      const lit = 0.88 + stripe + rnd() * 0.05;
      buf[i] = 232 * lit;
      buf[i + 1] = 227 * lit;
      buf[i + 2] = 238 * lit;
      buf[i + 3] = 255;
    }
  }
}

function paintFoliageAtlas(buf) {
  const rnd = seeded(79);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      buf[i] = 0;
      buf[i + 1] = 0;
      buf[i + 2] = 0;
      buf[i + 3] = 0;
    }
  }
  for (let k = 0; k < 28; k++) {
    const cx = SIZE * (0.15 + rnd() * 0.7);
    const cy = SIZE * (0.15 + rnd() * 0.7);
    const rw = SIZE * (0.08 + rnd() * 0.14);
    const rh = SIZE * (0.12 + rnd() * 0.2);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const dx = (x - cx) / rw;
        const dy = (y - cy) / rh;
        if (dx * dx + dy * dy > 1) continue;
        const i = (y * SIZE + x) * 4;
        const tip = 1 - Math.min(1, Math.max(0, (y - (cy - rh)) / (rh * 2)));
        const r = 72 + tip * 55;
        const g = 42 + tip * 35;
        const b = 168 + tip * 40;
        buf[i] = r;
        buf[i + 1] = g;
        buf[i + 2] = b;
        buf[i + 3] = 230;
      }
    }
  }
}

async function writeWebp(name, paintFn) {
  const buf = Buffer.alloc(SIZE * SIZE * 4);
  paintFn(buf);
  const webp = await sharp(buf, { raw: { width: SIZE, height: SIZE, channels: 4 } })
    .webp({ quality: 82 })
    .toBuffer();
  const file = path.join(outDir, name);
  await writeFile(file, webp);
  return webp.length;
}

await mkdir(outDir, { recursive: true });
const sizes = {};
for (const [name, fn] of [
  ["soil.webp", paintSoil],
  ["moss.webp", paintMoss],
  ["path.webp", paintPath],
  ["rock.webp", paintRock],
  ["bark.webp", paintBark],
  ["foliage-atlas.webp", paintFoliageAtlas],
]) {
  sizes[name] = await writeWebp(name, fn);
}
console.log("[sarakt-v3 textures]", sizes);