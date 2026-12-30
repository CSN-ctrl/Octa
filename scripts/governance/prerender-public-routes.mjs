/**
 * Post-build SSG: render public routes with Puppeteer and write HTML under dist/.
 * Must run after `vite build`; uses `vite preview` locally (no live Supabase required).
 */
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { handlePrerenderRequest } from "./prerender-request-policy.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const distDir = path.join(repoRoot, "dist");
const previewHost = "127.0.0.1";
const canonicalOrigin = "https://www.sarakt.com";

async function reserveLocalPort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, previewHost, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close((closeError) => {
        if (closeError) reject(closeError);
        else resolve(port);
      });
    });
  });
}

const previewPort = await reserveLocalPort();
const previewOrigin = `http://${previewHost}:${previewPort}`;
const previewNet = { host: previewHost, port: previewPort };

const NAV_TIMEOUT_MS = 30_000;
const SEO_READY_TIMEOUT_MS = 15_000;
const PRERENDER_ROUTE_TIMEOUT_MS = Number(process.env.PRERENDER_ROUTE_TIMEOUT_MS ?? 45_000);
const PRERENDER_TOTAL_TIMEOUT_MS = Number(process.env.PRERENDER_TOTAL_TIMEOUT_MS ?? 180_000);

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

function canonicalUrlForRoute(route) {
  return route === "/" ? `${canonicalOrigin}/` : `${canonicalOrigin}${route}`;
}

/** WebPage JSON-LD uses origin + path (homepage omits trailing slash). */
function webpageJsonLdUrlForRoute(route) {
  return route === "/" ? canonicalOrigin : `${canonicalOrigin}${route}`;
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

async function settlePaint(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );
}

/**
 * @param {import("puppeteer-core").Page} page
 * @param {string} expectedPageUrl
 */
async function waitForRouteSeoReady(page, route, expectedCanonicalUrl, expectedWebPageJsonUrl) {
  const normalizedRoute = route === "/" ? "/" : route.replace(/\/$/, "");

  await page.waitForFunction(
    (expectedPath) => {
      const path = window.location.pathname.replace(/\/$/, "") || "/";
      return path === expectedPath;
    },
    { timeout: SEO_READY_TIMEOUT_MS },
    normalizedRoute,
  );

  await page.waitForSelector("#main-content h1", { timeout: SEO_READY_TIMEOUT_MS });

  await page.waitForFunction(
    (canonicalUrl, webpageUrl) => {
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical?.getAttribute("href") !== canonicalUrl) return false;
      if (!document.title?.trim()) return false;
      const desc = document.querySelector('meta[name="description"]')?.getAttribute("content");
      if (!desc?.trim()) return false;

      const webpage = document.querySelector('script[data-seo-jsonld="webpage"]');
      if (!webpage?.textContent) {
        // e.g. /world: route meta is set but WebPage JSON-LD is omitted (non-indexable schema config).
        return true;
      }
      try {
        return JSON.parse(webpage.textContent).url === webpageUrl;
      } catch {
        return false;
      }
    },
    { timeout: SEO_READY_TIMEOUT_MS },
    expectedCanonicalUrl,
    expectedWebPageJsonUrl,
  );

  await settlePaint(page);
}

/**
 * @param {import("puppeteer-core").Page} page
 * @param {string} targetUrl
 * @param {string} expectedPageUrl
 */
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`Timed out after ${ms}ms: ${label}`)), ms);
    }),
  ]);
}

async function prerenderUrl(page, targetUrl, route) {
  await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT_MS });
  await waitForRouteSeoReady(
    page,
    route,
    canonicalUrlForRoute(route),
    webpageJsonLdUrlForRoute(route),
  );
  return page.content();
}

async function main() {
  const prerenderStarted = Date.now();
  const deadline = prerenderStarted + PRERENDER_TOTAL_TIMEOUT_MS;

  const preview = spawn(
    "npx",
    ["vite", "preview", "--host", previewHost, "--port", String(previewPort), "--strictPort"],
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

    const chromiumArgs = [
      ...chromium.args,
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--disable-sync",
      "--disable-translate",
    ];
    if (process.env.CI === "true") {
      chromiumArgs.push("--single-process", "--no-zygote", "--disable-gpu");
    }
    browser = await withTimeout(
      puppeteer.launch({
        args: chromiumArgs,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
        headless: chromium.headless,
      }),
      90_000,
      "puppeteer.launch",
    );

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    page.setDefaultNavigationTimeout(NAV_TIMEOUT_MS);
    page.setDefaultTimeout(SEO_READY_TIMEOUT_MS);

    await page.evaluateOnNewDocument(() => {
      window.__OCTA_PRERENDER__ = true;
    });

    await page.setRequestInterception(true);
    page.on("request", (req) => handlePrerenderRequest(req, previewNet));

    for (const route of PUBLIC_PRERENDER_ROUTES) {
      if (Date.now() > deadline) {
        throw new Error(
          `Prerender exceeded total budget ${PRERENDER_TOTAL_TIMEOUT_MS}ms before route ${route}`,
        );
      }
      const routeStarted = Date.now();
      const target = `${previewOrigin}${route === "/" ? "/" : route}`;
      process.stdout.write(`[prerender] ${route} …\n`);
      const html = await withTimeout(
        prerenderUrl(page, target, route),
        PRERENDER_ROUTE_TIMEOUT_MS,
        route,
      );
      await writeHtmlForRoute(route, html);
      const elapsedSec = ((Date.now() - routeStarted) / 1000).toFixed(2);
      process.stdout.write(`[prerender] ${route} done in ${elapsedSec}s\n`);
    }

    const notFoundStarted = Date.now();
    process.stdout.write(`[prerender] 404 shell ${NOT_FOUND_PROBE} …\n`);
    await page.goto(`${previewOrigin}${NOT_FOUND_PROBE}`, {
      waitUntil: "domcontentloaded",
      timeout: NAV_TIMEOUT_MS,
    });
    await page.waitForSelector("#main-content h1", { timeout: SEO_READY_TIMEOUT_MS });
    await settlePaint(page);
    const notFoundHtml = await page.content();
    await writeFile(path.join(distDir, "404.html"), normalizePrerenderedHtml(notFoundHtml), "utf8");
    process.stdout.write(
      `[prerender] 404 shell done in ${((Date.now() - notFoundStarted) / 1000).toFixed(2)}s\n`,
    );

    const indexHtml = await readFile(path.join(distDir, "index.html"), "utf8");
    if (!indexHtml.includes('<div id="root">') || indexHtml.length < 500) {
      throw new Error("Prerendered index.html looks too small or missing #root markup");
    }

    const totalSec = ((Date.now() - prerenderStarted) / 1000).toFixed(2);
    process.stdout.write(`[prerender] all routes done in ${totalSec}s\n`);
  } finally {
    if (browser) {
      try {
        await withTimeout(browser.close(), 5_000, "browser.close");
      } catch {
        browser.process()?.kill("SIGKILL");
      }
    }
    preview.stdout?.removeAllListeners();
    preview.stderr?.removeAllListeners();
    preview.stdout?.destroy();
    preview.stderr?.destroy();
    if (preview.exitCode == null) {
      preview.kill("SIGKILL");
    }
  }
}

try {
  await main();
  process.exit(0);
} catch (err) {
  console.error(err);
  process.exit(1);
}