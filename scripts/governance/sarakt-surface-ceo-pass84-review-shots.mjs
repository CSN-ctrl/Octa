/**
 * CEO pass84: spawn, house, altar day/night, mobile.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const outDir = "/opt/cursor/artifacts";
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const tag = process.env.QA_TAG ?? "ceo-pass84-review";
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 };

const SPAWN_X = 0.35;
const SPAWN_Z = 5.5;
function pathWanderX(along) {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

const landmark = { x: SPAWN_X + pathWanderX(17) + 8.2, z: SPAWN_Z - 17 };
const ALTAR_POSE = (() => {
  const x = landmark.x - 5.2;
  const z = landmark.z + 3.8;
  const lookX = landmark.x + 1.2;
  const lookZ = landmark.z - 0.6;
  return { x, z, yaw: Math.atan2(lookX - x, lookZ - z), pitch: -0.078 };
})();

const HOUSE_PLOT = (() => {
  const along = 30;
  const z = SPAWN_Z - along;
  const pathX = SPAWN_X + pathWanderX(along);
  const houseX = pathX + 8;
  const houseZ = z + 0.2;
  const houseYaw =
    Math.atan2(SPAWN_X - houseX, SPAWN_Z - houseZ) + Math.PI * 0.28;
  const x = houseX + Math.sin(houseYaw) * 8.5;
  const camZ = houseZ + Math.cos(houseYaw) * 8.5;
  return { x, z: camZ, yaw: Math.atan2(houseX - x, houseZ - camZ), pitch: -0.038 };
})();

async function waitMs(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function wakeMobileHud(page) {
  await page.evaluate(() => {
    window.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true }));
    window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  });
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="world-hud-root"]')?.getAttribute("data-mobile-hud-faded") ===
      "false",
    { timeout: 5000 },
  );
  await waitMs(200);
}

async function enterSurface(page) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
  await waitMs(7500);
  await page.evaluate(() => window.dispatchEvent(new Event("sarakt-surface-reset-camera")));
  await waitMs(600);
}

async function hudClick(page, id) {
  await page.evaluate((testId) => {
    document.querySelector(`[data-testid="${testId}"]`)?.click();
  }, id);
}

async function setPose(page, pose) {
  await page.evaluate((p) => {
    window.dispatchEvent(new CustomEvent("sarakt-surface-set-pose", { detail: p }));
  }, pose);
  await waitMs(2500);
}

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
});

await mkdir(outDir, { recursive: true });
const page = await browser.newPage();
await page.setViewport(DESKTOP);
await enterSurface(page);
await hudClick(page, "world-graphics-tier-medium");
await hudClick(page, "day-night-preset-day");
await waitMs(2000);
await page.screenshot({ path: path.join(outDir, `sarakt-surface-day-medium-default-${tag}.png`) });
await setPose(page, HOUSE_PLOT);
await page.screenshot({ path: path.join(outDir, `sarakt-surface-house-plot-closeup-${tag}.png`) });
await setPose(page, ALTAR_POSE);
await hudClick(page, "day-night-preset-day");
await waitMs(2000);
const altarDebug = await page.evaluate(() => window.__SARAKT_ALTAR_DEBUG__?.() ?? null);
await page.screenshot({ path: path.join(outDir, `sarakt-surface-altar-day-${tag}.png`) });
await hudClick(page, "day-night-preset-night");
await waitMs(2800);
await page.screenshot({ path: path.join(outDir, `sarakt-surface-altar-night-${tag}.png`) });

const mobile = await browser.newPage();
await mobile.setViewport(MOBILE);
await enterSurface(mobile);
await wakeMobileHud(mobile).catch(() => {});
await hudClick(mobile, "world-graphics-tier-medium");
await hudClick(mobile, "day-night-preset-day");
await waitMs(2000);
await mobile.screenshot({ path: path.join(outDir, `sarakt-surface-day-mobile-${tag}.png`) });

await browser.close();
console.log(JSON.stringify({ tag, outDir, altarDebug, landmark, ALTAR_POSE }));