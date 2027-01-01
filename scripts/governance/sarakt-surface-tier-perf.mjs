/**
 * Measure /world surface fps + WebGL draw calls per graphics tier.
 * Run with vite preview on QA_BASE_URL (default http://127.0.0.1:4173).
 */
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";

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
  ).catch(() => {});
  await waitMs(200);
}

async function expandHud(page, { mobile = false } = {}) {
  if (mobile) await wakeMobileHud(page);
  const expand = await page.$('[data-testid="world-hud-panel-expand"]');
  if (expand) await expand.click();
  await waitMs(400);
  if (mobile) {
    await page
      .waitForSelector('[data-testid="day-night-preset-day"]', { visible: true, timeout: 8000 })
      .catch(() => {});
  }
}

async function enterSurface(page, tierId) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('[data-testid="planet-enter-sarakt-prime"]');
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
  const isMobile = tierId === "medium" && (await page.viewport()?.width) < 500;
  await expandHud(page, { mobile: isMobile });
  const tierBtn = `[data-testid="world-graphics-tier-${tierId}"]`;
  await page.waitForSelector(tierBtn, { timeout: 15_000 }).catch(() => null);
  await page.click(tierBtn).catch(() => {});
  await waitMs(6500);
}

async function measureTier(page, tierId) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await enterSurface(page, tierId);
  const b = await page.evaluate(() => window.__THREE_CAMERA__?.position.x ?? null);
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent("sarakt-surface-set-pose", { detail: { x: 6.5, z: -4.2, yaw: 0.8, pitch: -0.15 } }),
    ),
  );
  await waitMs(1500);
  const a = await page.evaluate(() => window.__THREE_CAMERA__?.position.x ?? null);
  await page.click('[data-testid="ambient-audio-toggle"]').catch(() => {});
  await waitMs(800);
  await page.click('[data-testid="ambient-audio-toggle"]').catch(() => {});
  if (b != null && a != null && Math.abs(a - b) < 0.2) errors.push("camera_frozen");

  const perf = await page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 8000));
    for (let i = 0; i < 60; i++) {
      const snap = window.__SARAKT_SURFACE_PERF__;
      if (snap && snap.drawCalls > 8 && snap.fps > 3) return snap;
      await new Promise((r) => setTimeout(r, 300));
    }
    const canvas = document.querySelector("canvas");
    const gl = canvas?.__r3f?.root?.store?.getState?.()?.gl;
    const calls = gl?.info?.render?.calls ?? null;
    const tris = gl?.info?.render?.triangles ?? null;
    if (calls != null) {
      return {
        fps: window.__SARAKT_SURFACE_PERF__?.fps ?? null,
        drawCalls: calls,
        triangles: tris,
        tier: window.__SARAKT_SURFACE_PERF__?.tier ?? null,
      };
    }
    return window.__SARAKT_SURFACE_PERF__ ?? { fps: null, drawCalls: null, triangles: null };
  });

  return { tierId, ...perf, errors };
}

const browser = await puppeteer.launch({
  args: [
    ...chromium.args,
    "--no-sandbox",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
  executablePath: await chromium.executablePath(),
  headless: true,
});

const results = [];
for (const tier of ["low", "medium", "high"]) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  results.push(await measureTier(page, tier));
  await page.close();
}

const mobile = await browser.newPage();
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
results.push(await measureTier(mobile, "medium"));
await mobile.close();

await browser.close();
console.log(JSON.stringify({ ok: results.every((r) => r.errors.length === 0), results }, null, 2));
const missingPerf = results.some((r) => r.drawCalls == null || r.drawCalls < 8);
process.exit(results.some((r) => r.errors.length) || missingPerf ? 1 : 0);