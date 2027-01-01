/**
 * CEO pass82: Day medium default + High biome close-up.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const outDir = "/opt/cursor/artifacts";
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const tag = process.env.QA_TAG ?? "ceo-pass82-fixes";
const SHOWCASE_THORN = { x: -8.05, z: -10.55 };
const BIOME_POSE = {
  x: SHOWCASE_THORN.x - 4.2,
  z: SHOWCASE_THORN.z - 1.8,
  yaw: Math.atan2(4.2, 1.8),
  pitch: -0.048,
};

async function waitMs(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function enterSurface(page) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
  await waitMs(6500);
  await page.evaluate(() => window.dispatchEvent(new Event("sarakt-surface-reset-camera")));
  await waitMs(600);
}

async function hudClick(page, id) {
  await page.evaluate((testId) => {
    document.querySelector(`[data-testid="${testId}"]`)?.click();
  }, id);
}

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
});

await mkdir(outDir, { recursive: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await enterSurface(page);
await hudClick(page, "world-graphics-tier-medium");
await hudClick(page, "day-night-preset-day");
await waitMs(2000);
await page.screenshot({ path: path.join(outDir, `sarakt-surface-day-medium-default-${tag}.png`) });
await hudClick(page, "world-graphics-tier-high");
await page.evaluate((p) => {
  window.dispatchEvent(new CustomEvent("sarakt-surface-set-pose", { detail: p }));
}, BIOME_POSE);
await waitMs(4500);
await page.screenshot({ path: path.join(outDir, `sarakt-surface-biome-assets-closeup-${tag}.png`) });
await browser.close();
console.log(JSON.stringify({ tag, outDir }));