import { CanvasTexture, SRGBColorSpace } from "three";

/** Oval leaf alpha for grounded debris (not a full rectangle). */
export function createSurfaceLeafSpriteTexture(): CanvasTexture {
  const w = 48;
  const h = 64;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w * 0.38, h * 0.46, 0.15, 0, Math.PI * 2);
  ctx.fill();
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}