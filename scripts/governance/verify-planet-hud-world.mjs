/**
 * Headless smoke test for /world against production build (dist/).
 */
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const previewPort = 4174;
const origin = `http://127.0.0.1:${previewPort}`;
const indexHtmlPath = path.join(repoRoot, "dist", "index.html");
const manifestPath = path.join(repoRoot, "public", "planet-hud", "manifest.json");
const PLANET_HUD_BASE = "/planet-hud";

async function waitForPreview(proc) {
  const start = Date.now();
  while (Date.now() - start < 120_000) {
    try {
      const res = await fetch(`${origin}/`);
      if (res.ok) return;
    } catch {
      // booting
    }
    await new Promise((r) => setTimeout(r, 400));
    if (proc.exitCode != null) throw new Error(`preview exited ${proc.exitCode}`);
  }
  throw new Error("preview timeout");
}

function assertHomepageDoesNotPreloadThree() {
  const html = readFileSync(indexHtmlPath, "utf8");
  const preloads = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+>/g)].map((m) => m[0]);
  const threePreload = preloads.find((tag) => /\/three-[^"']+\.js/.test(tag));
  if (threePreload) {
    throw new Error(`dist/index.html must not modulepreload three.js chunk: ${threePreload}`);
  }
  console.log("verify-planet-hud-world: homepage modulepreload tags (no three):");
  for (const tag of preloads) console.log(`  ${tag}`);
}

async function assertPlanetHudV160Assets(origin) {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.version !== "1.6.0") {
    throw new Error(`Expected manifest v1.6.0, got ${manifest.version}`);
  }
  const required = [
    manifest.planetModel,
    "models/sarakt-tree.glb",
    "models/sarakt-grass.glb",
  ];
  for (const file of required) {
    const res = await fetch(`${origin}${PLANET_HUD_BASE}/${file}`);
    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200 for ${file}, got ${res.status}`);
    }
  }
  console.log("verify-planet-hud-world: manifest v1.6.0 + planet GLB + vegetation GLBs OK");
}

async function selectPlotFromCombobox(page, labelSubstring) {
  await page.click("[data-testid=plot-select-trigger]");
  await new Promise((r) => setTimeout(r, 250));
  const options = await page.$$("[role=option]");
  for (const opt of options) {
    const text = await page.evaluate((el) => el.textContent ?? "", opt);
    if (text.includes(labelSubstring)) {
      await opt.click();
      return text;
    }
  }
  throw new Error(`Plot option not found: ${labelSubstring}`);
}

async function selectGraphicsTier(page, tierLabel) {
  await page.click("[data-testid=graphics-tier-select]");
  await new Promise((r) => setTimeout(r, 250));
  const options = await page.$$("[role=option]");
  for (const opt of options) {
    const text = await page.evaluate((el) => el.textContent ?? "", opt);
    if (text.trim() === tierLabel) {
      await opt.click();
      return;
    }
  }
  throw new Error(`Graphics tier option not found: ${tierLabel}`);
}

async function readHudPlotId(page) {
  return page.$eval("[data-testid=hud-plot-id]", (el) => el.textContent?.trim() ?? "");
}

function assertVercelCspAllowsGltfBlobTextures() {
  const vercel = JSON.parse(
    readFileSync(path.join(repoRoot, "vercel.json"), "utf8"),
  );
  const header =
    vercel.headers
      ?.find((b) => b.source === "/(.*)")
      ?.headers?.find((h) => h.key === "Content-Security-Policy")?.value ?? "";
  if (!/connect-src[^;]*\bblob:/.test(header)) {
    throw new Error("vercel.json CSP connect-src must include blob: for GLTF textures");
  }
  if (!/img-src[^;]*\bblob:/.test(header)) {
    throw new Error("vercel.json CSP img-src must include blob: for GLTF textures");
  }
  console.log("verify-planet-hud-world: vercel CSP allows blob: textures");
}

async function main() {
  assertHomepageDoesNotPreloadThree();
  assertVercelCspAllowsGltfBlobTextures();

  const preview = spawn(
    "npx",
    ["vite", "preview", "--host", "127.0.0.1", "--port", String(previewPort), "--strictPort"],
    { cwd: repoRoot, stdio: "pipe", env: { ...process.env, NODE_ENV: "production" } },
  );

  const errors = [];
  preview.stderr?.on("data", (c) => process.stderr.write(c));

  try {
    await waitForPreview(preview);
    await assertPlanetHudV160Assets(origin);
    const executablePath = await chromium.executablePath();
    const browser = await puppeteer.launch({
      args: chromium.args,
      executablePath,
      headless: true,
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.evaluateOnNewDocument(() => {
      window.__cspViolations = [];
      document.addEventListener("securitypolicyviolation", (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });
    page.on("pageerror", (err) => errors.push(`pageerror: ${err}`));
    page.on("console", (msg) => {
      const text = msg.text();
      if (text.includes("GLTFLoader") && text.includes("blob:")) {
        errors.push(`console: ${text}`);
      }
      if (text.includes("securitypolicyviolation") || text.includes("Content Security Policy")) {
        errors.push(`console: ${text}`);
      }
      if (
        /undeclared identifier|Shader Error|INVALID_OPERATION|program not valid|useProgram:/i.test(
          text,
        )
      ) {
        errors.push(`console: ${text}`);
      }
    });

    const response = await page.goto(`${origin}/world`, { waitUntil: "networkidle0", timeout: 90_000 });
    if (!response || response.status() !== 200) {
      throw new Error(`/world HTTP status ${response?.status() ?? "missing"}`);
    }

    await page.waitForFunction(
      () => document.body?.innerText.includes("Sarakt Prime"),
      { timeout: 60_000 },
    );

    await page.waitForSelector("[data-testid=planet-enter-sarakt-prime]", { timeout: 60_000 });
    await page.$eval("[data-testid=planet-enter-sarakt-prime]", (el) => {
      el.click();
    });
    for (const tier of ["low", "medium", "high"]) {
      await page.waitForSelector(`[data-testid=world-graphics-tier-${tier}]`, { timeout: 20_000 });
      await page.click(`[data-testid=world-graphics-tier-${tier}]`);
      await new Promise((r) => setTimeout(r, 1200));
    }
    await page.click("[data-testid=world-graphics-tier-medium]");
    await new Promise((r) => setTimeout(r, 600));

    await page.waitForSelector("[data-testid=world-view-tab-orbital]", { timeout: 30_000 });
    await page.$eval("[data-testid=world-view-tab-orbital]", (el) => {
      el.click();
    });
    await page.waitForSelector("[data-testid=hud-plot-id]", { timeout: 60_000 });

    const initialId = await readHudPlotId(page);
    if (!initialId.startsWith("SP-")) {
      throw new Error(`Expected initial plot id SP-* got ${initialId}`);
    }

    await page.waitForFunction(
      () =>
        document.querySelector("[data-testid=graphics-tier-badge]")?.textContent?.includes("Medium"),
      { timeout: 10_000 },
    );

    const cspViolations = await page.evaluate(() => window.__cspViolations ?? []);
    if (cspViolations.length) {
      throw new Error(`CSP violations on /world: ${cspViolations.join("; ")}`);
    }

    await selectGraphicsTier(page, "High");
    await page.waitForFunction(
      () => document.querySelector("[data-testid=graphics-tier-badge]")?.textContent?.includes("High"),
      { timeout: 10_000 },
    );

    await selectPlotFromCombobox(page, "SP-002");
    await page.waitForFunction(
      () => document.querySelector("[data-testid=hud-plot-id]")?.textContent?.includes("SP-002"),
      { timeout: 10_000 },
    );

    await selectPlotFromCombobox(page, "SP-003");
    await page.waitForFunction(
      () => document.querySelector("[data-testid=hud-plot-id]")?.textContent?.includes("SP-003"),
      { timeout: 10_000 },
    );

    const screenshotPath = path.join(repoRoot, "dist", "planet-hud-world-smoke.png");
    await page.screenshot({ path: screenshotPath, fullPage: false });

    const cspAfter = await page.evaluate(() => window.__cspViolations ?? []);
    if (cspAfter.length) {
      throw new Error(`CSP violations after interaction: ${cspAfter.join("; ")}`);
    }

    await browser.close();

    if (errors.length) {
      console.error("verify-planet-hud-world: console/page errors:");
      for (const e of errors) console.error(e);
      process.exit(1);
    }
    console.log(`verify-planet-hud-world: OK (screenshot ${screenshotPath})`);
  } finally {
    preview.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});