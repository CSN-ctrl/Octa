/**
 * CEO pass76: Day, Night, biome close-up (high), crystal pile, Orbital, Galaxy, Mobile.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const outDir = "/opt/cursor/artifacts";
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const tag = process.env.QA_TAG ?? "ceo-pass79-final";
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1 };
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true };
const SPAWN_X = 0.35;
const SPAWN_Z = 5.5;

function pathWanderX(along) {
  return Math.sin(along * 0.19 + 0.4) * 1.65;
}

const SHOWCASE = { x: SPAWN_X - 5.5, z: SPAWN_Z - 15.5 };
const SHOWCASE_THORN = { x: -8.05, z: -10.55 };
const BIOME_CAMERA = { x: SHOWCASE_THORN.x - 4.4, z: SHOWCASE_THORN.z - 1.6 };
const BIOME_POSE = {
  x: BIOME_CAMERA.x,
  z: BIOME_CAMERA.z,
  yaw: Math.atan2(
    (SHOWCASE.x + SHOWCASE_THORN.x) * 0.5 - BIOME_CAMERA.x,
    (SHOWCASE.z + SHOWCASE_THORN.z) * 0.5 - BIOME_CAMERA.z,
  ),
  pitch: -0.052,
};

const landmark = {
  x: SPAWN_X + pathWanderX(17) + 8.2,
  z: SPAWN_Z - 17,
};
/** Matches saraktCrystalLandmarkQaPose — crystal outcrop + pile in frame. */
const CRYSTAL_PILE_POSE = (() => {
  const camAlong = 3;
  const x = SPAWN_X + pathWanderX(camAlong) + 0.2;
  const z = SPAWN_Z - camAlong;
  return {
    x,
    z,
    yaw: Math.atan2(landmark.x - x, landmark.z - z),
    pitch: -0.092,
  };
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

async function expandHudIfNeeded(page) {
  await wakeMobileHud(page).catch(() => {});
  const expand = await page.$('[data-testid="world-hud-panel-expand"]');
  if (expand) await expand.click();
  await waitMs(400);
}

async function enterSurface(page) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
  await waitMs(6500);
  await page.evaluate(() => window.dispatchEvent(new Event("sarakt-surface-reset-camera")));
  await waitMs(600);
}

async function setPose(page, pose) {
  await page.evaluate((p) => {
    window.dispatchEvent(new CustomEvent("sarakt-surface-set-pose", { detail: p }));
  }, pose);
  await waitMs(1400);
}

async function hudClick(page, testId) {
  await expandHudIfNeeded(page);
  await page.evaluate((id) => {
    document.querySelector(`[data-testid="${id}"]`)?.click();
  }, testId);
}

async function setTier(page, tier) {
  await hudClick(page, `world-graphics-tier-${tier}`);
  await waitMs(900);
}

async function preset(page, key) {
  await hudClick(page, `day-night-preset-${key}`);
  await waitMs(key === "night" ? 2600 : 1600);
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(outDir, `sarakt-${name}-${tag}.png`) });
}

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
});

await mkdir(outDir, { recursive: true });

const desk = await browser.newPage();
await desk.setViewport(DESKTOP);
await enterSurface(desk);
await setTier(desk, "medium");
await preset(desk, "day");
await shot(desk, "surface-day-medium-default");
await preset(desk, "night");
await shot(desk, "surface-night-medium");
await setTier(desk, "high");
await preset(desk, "day");
await setPose(desk, BIOME_POSE);
await waitMs(4200);
await shot(desk, "surface-biome-assets-closeup");
await setPose(desk, CRYSTAL_PILE_POSE);
await waitMs(3000);
await shot(desk, "surface-crystal-silver-pile");
await desk.click('[data-testid="world-view-tab-orbital"]');
await waitMs(5500);
await shot(desk, "orbital-hud-planet");
await desk.click('[data-testid="world-view-tab-galaxy"]');
await waitMs(4500);
await shot(desk, "galaxy-view-planet");

const mobile = await browser.newPage();
await mobile.setViewport(MOBILE);
await enterSurface(mobile);
await wakeMobileHud(mobile);
await setTier(mobile, "medium");
await preset(mobile, "day");
await waitMs(2000);
await shot(mobile, "surface-day-mobile");

await browser.close();
console.log(JSON.stringify({ tag, outDir, biomePose: BIOME_POSE, crystalPilePose: CRYSTAL_PILE_POSE }));