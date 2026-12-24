import type { CanvasTexture } from "three";
import { RepeatWrapping } from "three";
import {
  canvasToTexture,
  createCanvas,
  getOrCreateProceduralTexture,
  type CanvasSize,
} from "@/lib/world/procedural/canvas-texture-factory";

const SIZE: CanvasSize = 512;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Leafy cluster with alpha cutout — SRGB albedo */
export function foliageLeafClusterTexture(): CanvasTexture {
  return getOrCreateProceduralTexture("sarakt-foliage-leaf-v2", () => {
    const canvas = createCanvas(SIZE);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, SIZE, SIZE);

    const rnd = seeded(31);
    const drawLeaf = (
      cx: number,
      cy: number,
      w: number,
      h: number,
      rot: number,
      hue: number,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const grad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      grad.addColorStop(0, `hsl(${hue}, 72%, 38%)`);
      grad.addColorStop(0.45, `hsl(${hue + 8}, 68%, 28%)`);
      grad.addColorStop(1, `hsl(${hue}, 55%, 18%)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.48);
      ctx.bezierCurveTo(w * 0.55, -h * 0.15, w * 0.42, h * 0.35, 0, h * 0.46);
      ctx.bezierCurveTo(-w * 0.42, h * 0.35, -w * 0.55, -h * 0.15, 0, -h * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `hsla(${hue + 20}, 40%, 55%, 0.35)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.42);
      ctx.lineTo(0, h * 0.4);
      ctx.stroke();
      for (let v = 0; v < 4; v++) {
        const vy = -h * 0.2 + v * h * 0.18;
        ctx.beginPath();
        ctx.moveTo(0, vy);
        ctx.lineTo(w * (0.25 + rnd() * 0.15), vy + h * 0.06);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, vy);
        ctx.lineTo(-w * (0.25 + rnd() * 0.15), vy + h * 0.06);
        ctx.stroke();
      }
      ctx.restore();
    };

    for (let i = 0; i < 14; i++) {
      drawLeaf(
        SIZE * (0.28 + rnd() * 0.44),
        SIZE * (0.28 + rnd() * 0.44),
        SIZE * (0.08 + rnd() * 0.06),
        SIZE * (0.14 + rnd() * 0.1),
        rnd() * Math.PI * 2,
        268 + rnd() * 18,
      );
    }

    const img = ctx.getImageData(0, 0, SIZE, SIZE);
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3]! < 8) {
        img.data[i] = 0;
        img.data[i + 1] = 0;
        img.data[i + 2] = 0;
        img.data[i + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
  }) as CanvasTexture;
}

export function silverBarkTextures(): {
  map: CanvasTexture;
  normalMap: CanvasTexture;
  roughnessMap: CanvasTexture;
} {
  const map = getOrCreateProceduralTexture("sarakt-bark-albedo-v2", () => {
    const canvas = createCanvas(SIZE);
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, SIZE, 0);
    grad.addColorStop(0, "#e4e0ee");
    grad.addColorStop(0.5, "#ece8f4");
    grad.addColorStop(1, "#ddd6ea");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SIZE, SIZE);
    const rnd = seeded(12);
    for (let x = 0; x < SIZE; x += 4) {
      const wobble = Math.sin(x * 0.04) * 2 + rnd() * 1.5;
      ctx.fillStyle = `rgba(190, 182, 210, ${0.08 + rnd() * 0.06})`;
      ctx.fillRect(x + wobble, 0, 2 + rnd() * 2, SIZE);
    }
    return canvasToTexture(canvas);
  }) as CanvasTexture;

  const normalMap = getOrCreateProceduralTexture("sarakt-bark-normal-v2", () => {
    const canvas = createCanvas(SIZE);
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const gx = Math.sin(x * 0.08) * 0.5 + Math.sin(y * 0.02) * 0.2;
        const gy = Math.cos(x * 0.05) * 0.15;
        const i = (y * SIZE + x) * 4;
        img.data[i] = Math.floor((gx * 0.5 + 0.5) * 255);
        img.data[i + 1] = Math.floor((gy * 0.5 + 0.5) * 255);
        img.data[i + 2] = 255;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas, { srgb: false });
  }) as CanvasTexture;

  const roughnessMap = getOrCreateProceduralTexture("sarakt-bark-rough-v2", () => {
    const canvas = createCanvas(SIZE);
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, SIZE);
    grad.addColorStop(0, "#b8b0c4");
    grad.addColorStop(1, "#9a92a8");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SIZE, SIZE);
    return canvasToTexture(canvas, { srgb: false });
  }) as CanvasTexture;

  return { map, normalMap, roughnessMap };
}

export function fernFrondTexture(): CanvasTexture {
  return getOrCreateProceduralTexture("sarakt-fern-frond-v2", () => {
    const canvas = createCanvas(SIZE);
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, SIZE, SIZE);
    const cx = SIZE * 0.5;
    const stemGrad = ctx.createLinearGradient(cx, SIZE * 0.08, cx, SIZE * 0.92);
    stemGrad.addColorStop(0, "#4a2088");
    stemGrad.addColorStop(1, "#2a1248");
    ctx.strokeStyle = stemGrad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, SIZE * 0.92);
    ctx.quadraticCurveTo(cx - SIZE * 0.12, SIZE * 0.5, cx, SIZE * 0.08);
    ctx.stroke();

    const rnd = seeded(44);
    for (let side = -1; side <= 1; side += 2) {
      for (let k = 0; k < 22; k++) {
        const t = k / 22;
        const py = SIZE * (0.88 - t * 0.78);
        const px = cx + side * SIZE * (0.04 + t * 0.22 + rnd() * 0.04);
        const lw = SIZE * (0.055 - t * 0.02);
        const lh = SIZE * 0.04;
        ctx.fillStyle = `hsl(${268 + rnd() * 12}, 58%, ${28 + t * 12}%)`;
        ctx.beginPath();
        ctx.ellipse(px + side * lw * 0.35, py, lw, lh, side * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const img = ctx.getImageData(0, 0, SIZE, SIZE);
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3]! < 10 && img.data[i]! < 12) {
        img.data[i + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas);
  }) as CanvasTexture;
}

function terrainHeightAt(u: number, v: number): number {
  return (
    Math.sin(u * 38 + v * 17) * 0.35 +
    Math.sin(u * 71 - v * 53) * 0.22 +
    Math.cos(u * 19 + v * 41) * 0.18 +
    (Math.sin(u * 120) * Math.cos(v * 95) + 1) * 0.12
  );
}

function veinMask(u: number, v: number): number {
  const n =
    Math.sin(u * 14 + v * 9) * Math.cos(u * 7 - v * 11) +
    Math.sin(u * 31 + v * 23) * 0.5;
  return Math.max(0, smoothstep(0.25, 0.72, n * 0.5 + 0.5));
}

type TerrainMapBundle = {
  map: CanvasTexture;
  normalMap: CanvasTexture;
  roughnessMap: CanvasTexture;
  emissiveMap: CanvasTexture;
};

let terrainBundleCache: TerrainMapBundle | null = null;

function buildTerrainPbrTextures(): TerrainMapBundle {
  const mapCanvas = createCanvas(SIZE);
  const normalCanvas = createCanvas(SIZE);
  const roughCanvas = createCanvas(SIZE);
  const emCanvas = createCanvas(SIZE);
  const mapCtx = mapCanvas.getContext("2d")!;
  const nImg = normalCanvas.getContext("2d")!.createImageData(SIZE, SIZE);
  const rImg = roughCanvas.getContext("2d")!.createImageData(SIZE, SIZE);
  const eImg = emCanvas.getContext("2d")!.createImageData(SIZE, SIZE);
  const mapImg = mapCtx.createImageData(SIZE, SIZE);

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE;
      const v = y / SIZE;
      const h = terrainHeightAt(u, v);
      const vein = veinMask(u, v);
      const grit = (Math.sin(x * 0.7 + y * 1.1) + 1) * 0.5;

      const soilR = 19 + grit * 12 + h * 8;
      const soilG = 12 + grit * 8 + h * 4;
      const soilB = 29 + grit * 14 + h * 10;
      const vi = (y * SIZE + x) * 4;
      mapImg.data[vi] = soilR + vein * 55;
      mapImg.data[vi + 1] = soilG + vein * 22;
      mapImg.data[vi + 2] = soilB + vein * 48;

      const hu = terrainHeightAt(u + 1 / SIZE, v) - terrainHeightAt(u - 1 / SIZE, v);
      const hv = terrainHeightAt(u, v + 1 / SIZE) - terrainHeightAt(u, v - 1 / SIZE);
      nImg.data[vi] = Math.floor((-hu * 0.5 + 0.5) * 255);
      nImg.data[vi + 1] = Math.floor((-hv * 0.5 + 0.5) * 255);
      nImg.data[vi + 2] = 255;
      nImg.data[vi + 3] = 255;

      const rough = 225 - vein * 140 - grit * 25;
      rImg.data[vi] = rough;
      rImg.data[vi + 1] = rough;
      rImg.data[vi + 2] = rough;
      rImg.data[vi + 3] = 255;

      const em = vein * (100 + grit * 40);
      eImg.data[vi] = em * 0.55;
      eImg.data[vi + 1] = em * 0.2;
      eImg.data[vi + 2] = em;
      eImg.data[vi + 3] = 255;
    }
  }
  mapCtx.putImageData(mapImg, 0, 0);
  normalCanvas.getContext("2d")!.putImageData(nImg, 0, 0);
  roughCanvas.getContext("2d")!.putImageData(rImg, 0, 0);
  emCanvas.getContext("2d")!.putImageData(eImg, 0, 0);

  const wrap = (tex: CanvasTexture) => {
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.repeat.set(12, 12);
    return tex;
  };
  return {
    map: wrap(canvasToTexture(mapCanvas)),
    normalMap: wrap(canvasToTexture(normalCanvas, { srgb: false })),
    roughnessMap: wrap(canvasToTexture(roughCanvas, { srgb: false })),
    emissiveMap: wrap(canvasToTexture(emCanvas, { srgb: false })),
  };
}

export function terrainPbrTextures(): TerrainMapBundle {
  if (!terrainBundleCache) {
    terrainBundleCache = buildTerrainPbrTextures();
    getOrCreateProceduralTexture("sarakt-terrain-albedo-v2", () => terrainBundleCache!.map);
  }
  return terrainBundleCache;
}

export function metallicRockFacetTextures(): {
  normalMap: CanvasTexture;
  roughnessMap: CanvasTexture;
} {
  const normalMap = getOrCreateProceduralTexture("sarakt-rock-normal-v2", () => {
    const canvas = createCanvas(SIZE);
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(SIZE, SIZE);
    const facet = 12;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const fx = Math.floor(x / facet);
        const fy = Math.floor(y / facet);
        const h = Math.sin(fx * 2.1 + fy * 1.7) * 0.6 + Math.cos(fx * 0.9 - fy * 1.3) * 0.4;
        const i = (y * SIZE + x) * 4;
        img.data[i] = Math.floor((h * 0.35 + 0.5) * 255);
        img.data[i + 1] = Math.floor((Math.sin(h * 3) * 0.2 + 0.5) * 255);
        img.data[i + 2] = 255;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas, { srgb: false });
  }) as CanvasTexture;

  const roughnessMap = getOrCreateProceduralTexture("sarakt-rock-rough-v2", () => {
    const canvas = createCanvas(SIZE);
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(SIZE, SIZE);
    const facet = 12;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const fx = Math.floor(x / facet);
        const fy = Math.floor(y / facet);
        const f = (Math.sin(fx * 1.3 + fy * 2.2) + 1) * 0.5;
        const v = Math.floor(40 + f * 120);
        const i = (y * SIZE + x) * 4;
        img.data[i] = v;
        img.data[i + 1] = v;
        img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvasToTexture(canvas, { srgb: false });
  }) as CanvasTexture;

  return { normalMap, roughnessMap };
}