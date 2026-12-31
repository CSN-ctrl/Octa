/**
 * Raycast from default spawn camera through a viewport pixel (1024×640 frame).
 * Usage: QA_BASE_URL=http://127.0.0.1:4173 node scripts/governance/sarakt-surface-spawn-raycast.mjs
 */
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const FRAME_W = 1024;
const FRAME_H = 640;
const PX = Number(process.env.RAYCAST_PX ?? 460);
const PY = Number(process.env.RAYCAST_PY ?? 400);

async function main() {
  const browser = await puppeteer.launch({
    args: [...chromium.args, "--no-sandbox"],
    executablePath: await chromium.executablePath(),
    headless: true,
    defaultViewport: { width: FRAME_W, height: FRAME_H },
  });
  const page = await browser.newPage();
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="day-night-preset-day"]', { timeout: 45_000 });
  await new Promise((r) => setTimeout(r, 6500));
  await page.evaluate(() => window.dispatchEvent(new Event("sarakt-surface-reset-camera")));
  await new Promise((r) => setTimeout(r, 800));
  await page.click('[data-testid="world-graphics-tier-medium"]');
  await page.click('[data-testid="day-night-preset-day"]');
  await new Promise((r) => setTimeout(r, 2800));

  const result = await page.evaluate(
    ({ px, py, frameW, frameH }) => {
      const fn = window.__SARAKT_SURFACE_RAYCAST_PX__;
      if (!fn) return { error: "raycast hook missing" };
      return fn(px, py, frameW, frameH);
    },
    { px: PX, py: PY, frameW: FRAME_W, frameH: FRAME_H },
  );

  console.log(JSON.stringify({ frame: { w: FRAME_W, h: FRAME_H, px: PX, py: PY }, result }, null, 2));
  await browser.close();
  process.exit(result?.error ? 1 : 0);
}

await main();