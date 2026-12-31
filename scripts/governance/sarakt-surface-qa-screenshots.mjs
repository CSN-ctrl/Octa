/**
 * Surface QA captures (Day / Dusk / Night / High night / mobile / close-up).
 * Run after `vite build` + `vite preview`.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = "/opt/cursor/artifacts";
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const tag = process.env.QA_TAG ?? "latest";

const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1 };
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true };

const DEFAULT_POSE = {
  x: 0.35,
  z: 5.5,
  yaw: Math.PI * 0.998,
  pitch: -0.068,
};

const NIGHT_PATH_CLOSEUP_POSE = {
  x: 2.05,
  z: 3.55,
  yaw: Math.PI * 0.87,
  pitch: -0.31,
};

/** West of left framing giant — side angle on crown edge vs night sky (not under trunk). */
const NIGHT_CROWN_RIM_CLOSEUP_POSE = {
  x: -4.2,
  z: -6.8,
  yaw: Math.PI * 0.78,
  pitch: 0.2,
};

/** Matches `saraktCrystalLandmarkQaPose()` in sarakt-crystal-landmark-pose.ts */
const NIGHT_CRYSTAL_LANDMARK_POSE = (() => {
  const landmarkAlong = 17;
  const wander = Math.sin(landmarkAlong * 0.19 + 0.4) * 1.65;
  const lx = DEFAULT_POSE.x + wander + 8.2;
  const lz = DEFAULT_POSE.z - landmarkAlong;
  const camAlong = 3;
  const wanderPath = Math.sin(camAlong * 0.19 + 0.4) * 1.65;
  const x = DEFAULT_POSE.x + wanderPath + 0.2;
  const z = DEFAULT_POSE.z - camAlong;
  return { x, z, yaw: Math.atan2(lx - x, lz - z), pitch: -0.092 };
})();

async function waitMs(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function resetCamera(page) {
  await page.evaluate(() => {
    window.dispatchEvent(new Event("sarakt-surface-reset-camera"));
  });
  await waitMs(550);
}

async function setCameraPose(page, pose) {
  await page.evaluate((p) => {
    window.dispatchEvent(new CustomEvent("sarakt-surface-set-pose", { detail: p }));
  }, pose);
  await page.waitForFunction(
    (p) => {
      const cam = window.__THREE_CAMERA__;
      if (!cam) return false;
      return Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < 0.35;
    },
    { timeout: 12_000 },
    pose,
  );
  await waitMs(900);
}

async function enterSurface(page) {
  await page.waitForSelector('[data-testid="planet-enter-sarakt-prime"]', { timeout: 30_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
  await page.waitForSelector('[data-testid="day-night-hud"]', { timeout: 45_000 });
  await waitMs(6500);
  await resetCamera(page);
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
  await wakeMobileHud(page);
  const expand = await page.$('[data-testid="world-hud-panel-expand"]');
  if (expand) await expand.click();
  await waitMs(400);
}

async function waitForPhaseLabel(page, label) {
  await page.waitForFunction(
    (l) => {
      const text = document.querySelector('[data-testid="day-night-phase-badge"]')?.textContent ?? "";
      return text.toLowerCase().includes(l);
    },
    { timeout: 20_000 },
    label,
  );
  await waitMs(label === "night" ? 3200 : 2200);
}

async function clickPreset(page, key) {
  await expandHudIfNeeded(page);
  await page.waitForSelector(`[data-testid="day-night-preset-${key}"]`, { timeout: 15_000 });
  await page.click(`[data-testid="day-night-preset-${key}"]`);
  await waitForPhaseLabel(page, key);
}

async function verifyDayNightToggle(page) {
  await clickPreset(page, "day");
  await clickPreset(page, "night");
  await clickPreset(page, "day");
  await clickPreset(page, "night");
}

async function setGraphicsTier(page, tier) {
  await expandHudIfNeeded(page);
  await page.waitForSelector(`[data-testid="world-graphics-tier-${tier}"]`, { timeout: 20_000 });
  await page.click(`[data-testid="world-graphics-tier-${tier}"]`);
  await waitMs(800);
}

async function captureScene(page, suffix) {
  await page.screenshot({ path: path.join(outDir, `sarakt-${suffix}-${tag}.png`) });
}

async function surfaceFlow(page) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await enterSurface(page);
  await setGraphicsTier(page, "medium");
  await waitMs(1200);
  await resetCamera(page);
  await clickPreset(page, "day");
  await waitMs(1500);
  await captureScene(page, "surface-day-medium-default");
  await resetCamera(page);
  await clickPreset(page, "dusk");
  await waitMs(1200);
  await captureScene(page, "surface-dusk");
  await resetCamera(page);
  await clickPreset(page, "night");
  await waitMs(1800);
  await captureScene(page, "surface-night-medium");

  await setCameraPose(page, NIGHT_CRYSTAL_LANDMARK_POSE);
  await waitMs(2600);
  await captureScene(page, "surface-night-crystal-landmark-medium");

  await setCameraPose(page, NIGHT_PATH_CLOSEUP_POSE);
  await waitMs(2200);
  await captureScene(page, "surface-night-closeup");

  await setGraphicsTier(page, "high");
  await waitMs(3200);
  await verifyDayNightToggle(page);
  await resetCamera(page);
  await clickPreset(page, "day");
  await captureScene(page, "surface-day-high-default");
  await resetCamera(page);
  await clickPreset(page, "dusk");
  await waitMs(1600);
  await captureScene(page, "surface-dusk-high");
  await resetCamera(page);
  await clickPreset(page, "night");
  await waitMs(2200);
  await captureScene(page, "surface-night-high-default");

  const { x: cx, z: cz, yaw: cyaw, pitch: cpitch } = NIGHT_CROWN_RIM_CLOSEUP_POSE;
  await page.goto(
    `${baseUrl}/world?saraktQaPose=${cx},${cz},${cyaw},${cpitch}`,
    { waitUntil: "networkidle2", timeout: 60_000 },
  );
  await enterSurface(page);
  await setGraphicsTier(page, "high");
  await waitMs(2000);
  await clickPreset(page, "night");
  await waitMs(4200);
  await captureScene(page, "surface-night-crown-rim-closeup");

  await page.goto(`${baseUrl}/world?saraktRimDebug=1`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.evaluate(() => {
    sessionStorage.setItem("saraktRimDebug", "1");
    document.documentElement.dataset.saraktRimDebug = "1";
  });
  await enterSurface(page);
  await setGraphicsTier(page, "high");
  await waitMs(2800);
  await resetCamera(page);
  await clickPreset(page, "night");
  await waitMs(2400);
  await captureScene(page, "surface-night-high-rim-debug-red");
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const shaderErrors = [];

  const browser = await puppeteer.launch({
    args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,900"],
    defaultViewport: DESKTOP,
    executablePath: await chromium.executablePath(),
    headless: chromium.headless ?? true,
  });

  const desktop = await browser.newPage();
  desktop.on("console", (msg) => {
    const t = msg.text();
    if (/Shader Error|VALIDATE_STATUS false|undeclared identifier/i.test(t)) shaderErrors.push(t);
  });
  await desktop.setViewport(DESKTOP);
  await surfaceFlow(desktop);

  if (shaderErrors.length > 0) {
    console.error(JSON.stringify({ shaderErrors }, null, 2));
    await browser.close();
    process.exit(1);
  }

  const mobile = await browser.newPage();
  await mobile.setViewport(MOBILE);
  await mobile.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await enterSurface(mobile);
  await wakeMobileHud(mobile);
  await setGraphicsTier(mobile, "medium");
  await waitMs(2400);
  await resetCamera(mobile);
  await clickPreset(mobile, "day");
  await waitMs(2800);
  await captureScene(mobile, "surface-day-mobile");
  await wakeMobileHud(mobile);
  await mobile.click('[data-testid="world-hud-panel-expand"]');
  await mobile.waitForSelector('[data-testid="world-hud-panel-collapse"]', { visible: true, timeout: 8000 });
  await waitMs(500);
  await captureScene(mobile, "surface-mobile-controls-visible");
  await waitMs(4200);
  await captureScene(mobile, "surface-mobile-controls-faded");
  await waitMs(4200);
  await captureScene(mobile, "surface-day-mobile-faded");

  await browser.close();
  console.log(JSON.stringify({ tag, outDir, defaultPose: DEFAULT_POSE }));
}

await main();