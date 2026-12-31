import {
  BackSide,
  CanvasTexture,
  CubeUVReflectionMapping,
  EquirectangularReflectionMapping,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  type WebGLRenderer,
} from "three";

const EQ_W = 512;
const EQ_H = 256;

function paintEquirectDay(ctx: CanvasRenderingContext2D): void {
  const grad = ctx.createLinearGradient(0, 0, 0, EQ_H);
  grad.addColorStop(0, "#3a1a5e");
  grad.addColorStop(0.35, "#7b3ccc");
  grad.addColorStop(0.62, "#c8b8f8");
  grad.addColorStop(1, "#2a1638");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, EQ_W, EQ_H);

  for (let i = 0; i < 6; i++) {
    const x = EQ_W * (0.12 + i * 0.14);
    const y = EQ_H * (0.12 + (i % 3) * 0.1);
    if (y > EQ_H * 0.42) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, EQ_W * 0.2);
    g.addColorStop(0, "rgba(220, 205, 245, 0.55)");
    g.addColorStop(0.45, "rgba(180, 160, 220, 0.22)");
    g.addColorStop(1, "rgba(100, 70, 160, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, EQ_W, EQ_H);
  }
}

function paintEquirectNight(ctx: CanvasRenderingContext2D): void {
  const grad = ctx.createLinearGradient(0, 0, 0, EQ_H);
  grad.addColorStop(0, "#050218");
  grad.addColorStop(0.55, "#12082a");
  grad.addColorStop(0.88, "#1a0818");
  grad.addColorStop(1, "#2a0610");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, EQ_W, EQ_H);

  let s = 77;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 280; i++) {
    const x = rnd() * EQ_W;
    const y = rnd() * EQ_H * 0.75;
    const br = rnd();
    ctx.fillStyle = `rgba(${220 + br * 35}, ${210 + br * 40}, ${255}, ${0.35 + br * 0.55})`;
    const r = 0.5 + br * 1.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const bounce = ctx.createRadialGradient(EQ_W * 0.5, EQ_H, EQ_W * 0.08, EQ_W * 0.5, EQ_H, EQ_W * 0.28);
  bounce.addColorStop(0, "rgba(42, 22, 58, 0.06)");
  bounce.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = bounce;
  ctx.fillRect(0, 0, EQ_W, EQ_H);
}

function equirectTexture(paint: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = EQ_W;
  canvas.height = EQ_H;
  const ctx = canvas.getContext("2d")!;
  paint(ctx);
  const tex = new CanvasTexture(canvas);
  tex.mapping = EquirectangularReflectionMapping;
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export type CosmicPmremPair = {
  day: Texture;
  night: Texture;
  dispose: () => void;
};

let cachedPair: CosmicPmremPair | null = null;

export function buildCosmicPmremEnvironment(renderer: WebGLRenderer): CosmicPmremPair {
  if (cachedPair) return cachedPair;

  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const bake = (paint: (ctx: CanvasRenderingContext2D) => void) => {
    const eq = equirectTexture(paint);
    const rt = pmrem.fromEquirectangular(eq);
    eq.dispose();
    return rt.texture;
  };

  const day = bake(paintEquirectDay);
  const night = bake(paintEquirectNight);
  day.mapping = CubeUVReflectionMapping;
  night.mapping = CubeUVReflectionMapping;

  pmrem.dispose();

  cachedPair = {
    day,
    night,
    dispose: () => {
      day.dispose();
      night.dispose();
      cachedPair = null;
    },
  };
  return cachedPair;
}

/** Fallback probe scene if equirect path fails — same palette */
export function buildFallbackProbeScene(night: boolean): Scene {
  const scene = new Scene();
  const geo = new SphereGeometry(50, 32, 16);
  const mat = new MeshBasicMaterial({
    color: night ? 0x12082a : 0x7b3ccc,
    side: BackSide,
  });
  scene.add(new Mesh(geo, mat));
  return scene;
}