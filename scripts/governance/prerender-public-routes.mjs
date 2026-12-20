/**
 * Post-build SSG: render public routes with Puppeteer and write HTML under dist/.
 * Must run after `vite build`; uses `vite preview` locally (no live Supabase required).
 */
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const distDir = path.join(repoRoot, "dist");
const previewPort = 4173;
const previewOrigin = `http://127.0.0.1:${previewPort}`;
const canonicalOrigin = "https://www.sarakt.com";

/** Puppeteer navigation: wait for load, not network idle (wallet / 3D routes never go idle). */
const NAV_WAIT_UNTIL = "load";
const NAV_TIMEOUT_MS = 120_000;

function normalizePrerenderedHtml(html) {
  return html.split(previewOrigin).join(canonicalOrigin);
}

async function loadRoutesFromSitemap() {
  const xml = await readFile(path.join(repoRoot, "public/sitemap.xml"), "utf8");
  const paths = [...xml.matchAll(/<loc>https:\/\/www\.sarakt\.com(\/?[^<]*)<\/loc>/g)].map((match) => {
    const p = match[1] ?? "/";
    return p === "" ? "/" : p.replace(/\/$/, "") || "/";
  });
  return [...new Set(paths)];
}

const PUBLIC_PRERENDER_ROUTES = await loadRoutesFromSitemap();

const NOT_FOUND_PROBE = "/cursor-seo-404-probe-path-do-not-index";

function routeToDistRelative(route) {
  if (route === "/") {
    return "index.html";
  }
  return `${route.replace(/^\//, "")}/index.html`;
}

function shouldAbortPrerenderRequest(url, resourceType) {
  if (resourceType === "websocket") return true;
  if (/walletconnect|reown\.com|pulse\.walletconnect|wss:\/\//i.test(url)) return true;
  if (/\/_vercel\/(insights|speed-insights)/i.test(url)) return true;
  if (/\/planet-hud\//i.test(url) && !/\/planet-hud\/manifest\.json(\?|$)/i.test(url)) {
    return /\.(glb|gltf|ktx2|hdr|bin)(\?|$)/i.test(url) || /\/(maps|models|textures)\//i.test(url);
  }
  return false;
}

async function configurePrerenderPage(page) {
  await page.setViewport({ width: 1280, height: 720 });
  page.setDefaultNavigationTimeout(NAV_TIMEOUT_MS);
  page.setDefaultTimeout(45_000);

  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    const resourceType = req.resourceType();

    if (shouldAbortPrerenderRequest(url, resourceType)) {
      void req.abort("blockedbyclient");
      return;
    }

    if (url.includes("supabase.co") && resourceType !== "document") {
      void req.respond({
        status: 200,
        contentType: "application/json",
        body: resourceType === "fetch" ? "{}" : "[]",
      });
      return;
    }
    void req.continue();
  });
}

async function waitForPreviewReady(proc, timeoutMs = 120_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${previewOrigin}/`, { redirect: "manual" });
      if (res.ok || res.status === 304) return;
    } catch {
      // preview still booting
    }
    await new Promise((r) => setTimeout(r, 400));
    if (proc.exitCode != null) {
      throw new Error(`vite preview exited early with code ${proc.exitCode}`);
    }
  }
  throw new Error("Timed out waiting for vite preview");
}

async function writeHtmlForRoute(route, html) {
  const rel = routeToDistRelative(route);
  const outPath = path.join(distDir, rel);
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, normalizePrerenderedHtml(html), "utf8");
}

async function captureRouteHtml(browser, route) {
  const page = await browser.newPage();
  try {
    await configurePrerenderPage(page);
    const target = `${previewOrigin}${route === "/" ? "/" : route}`;
    process.stdout.write(`[prerender] ${route}\n`);
    await page.goto(target, { waitUntil: NAV_WAIT_UNTIL, timeout: NAV_TIMEOUT_MS });
    await page.waitForSelector("#main-content", { timeout: 60_000 }).catch(() => undefined);
    await page.waitForSelector("#main-content h1", { timeout: 30_000 }).catch(() => undefined);
    const expectedPageUrl = route === "/" ? `${canonicalOrigin}` : `${canonicalOrigin}${route}`;
    await page
      .waitForFunction(
        (url) => {
          const el = document.querySelector('script[data-seo-jsonld="webpage"]');
          if (!el?.textContent) return false;
          try {
            const json = JSON.parse(el.textContent);
            return json.url === url;
          } catch {
            return false;
          }
        },
        { timeout: 45_000 },
        expectedPageUrl,
      )
      .catch(() => undefined);
    return await page.content();
  } finally {
    await page.close();
  }
}

async function main() {
  const preview = spawn(
    "npx",
    ["vite", "preview", "--host", "127.0.0.1", "--port", String(previewPort), "--strictPort"],
    {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production" },
    },
  );

  preview.stdout?.on("data", (chunk) => process.stdout.write(chunk));
  preview.stderr?.on("data", (chunk) => process.stderr.write(chunk));

  let browser;
  try {
    await waitForPreviewReady(preview);

    browser = await puppeteer.launch({
      args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });

    for (const route of PUBLIC_PRERENDER_ROUTES) {
      const html = await captureRouteHtml(browser, route);
      await writeHtmlForRoute(route, html);
    }

    process.stdout.write(`[prerender] 404 shell ${NOT_FOUND_PROBE}\n`);
    const notFoundPage = await browser.newPage();
    try {
      await configurePrerenderPage(notFoundPage);
      await notFoundPage.goto(`${previewOrigin}${NOT_FOUND_PROBE}`, {
        waitUntil: NAV_WAIT_UNTIL,
        timeout: NAV_TIMEOUT_MS,
      });
      await notFoundPage.waitForSelector("#main-content h1", { timeout: 30_000 });
      const notFoundHtml = await notFoundPage.content();
      await writeFile(path.join(distDir, "404.html"), normalizePrerenderedHtml(notFoundHtml), "utf8");
    } finally {
      await notFoundPage.close();
    }

    const indexHtml = await readFile(path.join(distDir, "index.html"), "utf8");
    if (!indexHtml.includes('<div id="root">') || indexHtml.length < 500) {
      throw new Error("Prerendered index.html looks too small or missing #root markup");
    }

    const worldHtmlPath = path.join(distDir, "world/index.html");
    try {
      const worldHtml = await readFile(worldHtmlPath, "utf8");
      if (!worldHtml.includes(canonicalOrigin) || worldHtml.length < 500) {
        throw new Error("Prerendered world/index.html looks invalid");
      }
    } catch (err) {
      if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") {
        throw new Error("Missing dist/world/index.html after prerender");
      }
      throw err;
    }
  } finally {
    if (browser) await browser.close();
    preview.kill("SIGTERM");
  }

  process.stdout.write("[prerender] done\n");
}

await main();