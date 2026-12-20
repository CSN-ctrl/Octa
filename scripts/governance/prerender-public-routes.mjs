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

    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    page.setDefaultNavigationTimeout(90_000);
    page.setDefaultTimeout(45_000);

    await page.setRequestInterception(true);
    page.on("request", (req) => {
      const url = req.url();
      if (url.includes("supabase.co") && req.resourceType() !== "document") {
        void req.respond({
          status: 200,
          contentType: "application/json",
          body: req.resourceType() === "fetch" ? "{}" : "[]",
        });
        return;
      }
      void req.continue();
    });

    for (const route of PUBLIC_PRERENDER_ROUTES) {
      const target = `${previewOrigin}${route === "/" ? "/" : route}`;
      process.stdout.write(`[prerender] ${route}\n`);
      await page.goto(target, { waitUntil: "networkidle2" });
      await page.waitForSelector("#main-content", { timeout: 60_000 }).catch(() => undefined);
      await page.waitForSelector("#main-content h1", { timeout: 30_000 }).catch(() => undefined);
      const expectedPageUrl =
        route === "/" ? `${canonicalOrigin}` : `${canonicalOrigin}${route}`;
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
      const html = await page.content();
      await writeHtmlForRoute(route, html);
    }

    process.stdout.write(`[prerender] 404 shell ${NOT_FOUND_PROBE}\n`);
    await page.goto(`${previewOrigin}${NOT_FOUND_PROBE}`, { waitUntil: "networkidle2" });
    await page.waitForSelector("#main-content h1", { timeout: 30_000 });
    const notFoundHtml = await page.content();
    await writeFile(path.join(distDir, "404.html"), normalizePrerenderedHtml(notFoundHtml), "utf8");

    const indexHtml = await readFile(path.join(distDir, "index.html"), "utf8");
    if (!indexHtml.includes("<div id=\"root\">") || indexHtml.length < 500) {
      throw new Error("Prerendered index.html looks too small or missing #root markup");
    }
  } finally {
    if (browser) await browser.close();
    preview.kill("SIGTERM");
  }

  process.stdout.write("[prerender] done\n");
}

await main();