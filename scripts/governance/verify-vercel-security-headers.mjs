#!/usr/bin/env node
/**
 * Validates production security headers and apex redirect in vercel.json (SEC-02 / SEC-03).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const vercelPath = path.join(repoRoot, "vercel.json");

const raw = fs.readFileSync(vercelPath, "utf8");
let config;
try {
  config = JSON.parse(raw);
} catch (err) {
  console.error(`vercel.json is not valid JSON: ${err.message}`);
  process.exit(1);
}

const globalHeaders =
  config.headers?.find((block) => block.source === "/(.*)")?.headers ?? [];

function headerValue(key) {
  return globalHeaders.find((h) => h.key === key)?.value ?? "";
}

const csp = headerValue("Content-Security-Policy");
const hsts = headerValue("Strict-Transport-Security");

const forbiddenInProdCsp = [
  "https://vercel.live",
  "api.avax-test.network",
  "subnets-test.avax.network",
];

let failed = false;

if (!csp) {
  console.error("Missing Content-Security-Policy on /(.*) in vercel.json");
  failed = true;
} else {
  for (const token of forbiddenInProdCsp) {
    if (csp.includes(token)) {
      console.error(`CSP must not include ${token} in production (vercel.json)`);
      failed = true;
    }
  }
  if (!/connect-src[^;]*\bblob:/.test(csp)) {
    console.error("CSP connect-src must include blob: (embedded GLTF textures)");
    failed = true;
  }
  if (!/img-src[^;]*\bblob:/.test(csp)) {
    console.error("CSP img-src must include blob: (embedded GLTF textures)");
    failed = true;
  }
  for (const required of [
    "https://*.supabase.co",
    "https://*.g.alchemy.com",
    "https://api.avax.network",
    "upgrade-insecure-requests",
  ]) {
    if (!csp.includes(required)) {
      console.error(`CSP missing expected allowlist entry: ${required}`);
      failed = true;
    }
  }
}

const expectedHsts = "max-age=63072000; includeSubDomains; preload";
if (hsts !== expectedHsts) {
  console.error(`HSTS must be exactly: ${expectedHsts}`);
  console.error(`Found: ${hsts || "(missing)"}`);
  failed = true;
}

const apexRedirect = config.redirects?.find(
  (r) =>
    r.has?.some((h) => h.type === "host" && h.value === "sarakt.com") &&
    r.destination?.includes("www.sarakt.com"),
);

if (!apexRedirect?.permanent) {
  console.error(
    "Expected permanent (308) host redirect from sarakt.com to https://www.sarakt.com",
  );
  failed = true;
}

if (failed) {
  process.exit(1);
}

console.log("vercel.json security headers OK (SEC-02 / SEC-03 checks passed)");