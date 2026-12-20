import { afterEach, describe, expect, it } from "vitest";
import {
  SEO_JSONLD_ATTR,
  analyzeJsonLdInHtml,
  buildSeoJsonLdBlocks,
  countJsonLdByType,
  injectSeoJsonLdBlocks,
  removeManagedSeoJsonLd,
  syncSeoJsonLdForRoute,
} from "@/lib/seo-jsonld";

const ORIGIN = "https://www.sarakt.com";

afterEach(() => {
  removeManagedSeoJsonLd();
});

describe("buildSeoJsonLdBlocks", () => {
  it("returns 4 blocks on the homepage", () => {
    const blocks = buildSeoJsonLdBlocks("/", ORIGIN);
    expect(blocks.map((b) => b.key)).toEqual(["organization", "website", "webpage", "breadcrumb"]);
  });

  it("returns 4 blocks on /docs without homepage-only FAQ", () => {
    const blocks = buildSeoJsonLdBlocks("/docs", ORIGIN);
    expect(blocks).toHaveLength(4);
    expect(blocks.some((b) => b.key === "faq")).toBe(false);
    const page = blocks.find((b) => b.key === "webpage")?.payload as { url?: string; name?: string };
    expect(page?.url).toBe("https://www.sarakt.com/docs");
    expect(page?.name).toBe("Documentation");
  });

  it("returns exactly one FAQPage block on /faq", () => {
    const blocks = buildSeoJsonLdBlocks("/faq", ORIGIN);
    expect(blocks).toHaveLength(5);
    expect(blocks.filter((b) => b.key === "faq")).toHaveLength(1);
    expect((blocks.find((b) => b.key === "faq")?.payload as { "@type"?: string })["@type"]).toBe("FAQPage");
  });
});

describe("syncSeoJsonLdForRoute", () => {
  it("replaces stale prerender JSON-LD instead of duplicating on hydrate", () => {
    const stale = document.createElement("script");
    stale.type = "application/ld+json";
    stale.id = "structured-data-organization";
    stale.text = JSON.stringify({ "@type": "Organization", url: ORIGIN, name: "Stale" });
    document.head.appendChild(stale);

    syncSeoJsonLdForRoute("/docs", ORIGIN);
    syncSeoJsonLdForRoute("/docs", ORIGIN);

    expect(document.querySelectorAll("script[type='application/ld+json']")).toHaveLength(4);
    expect(countJsonLdByType(document, "Organization")).toBe(1);
    const page = document.querySelector(`script[${SEO_JSONLD_ATTR}="webpage"]`);
    expect(JSON.parse(page?.textContent ?? "").url).toBe("https://www.sarakt.com/docs");
  });

  it("does not leave homepage WebPage on non-root routes", () => {
    syncSeoJsonLdForRoute("/", ORIGIN);
    syncSeoJsonLdForRoute("/ilo", ORIGIN);

    const pages = [...document.querySelectorAll("script[type='application/ld+json']")].map((node) =>
      JSON.parse((node as HTMLScriptElement).textContent ?? ""),
    );
    const homeWebPages = pages.filter(
      (p) => p["@type"] === "WebPage" && p.url === "https://www.sarakt.com" && p.name === "Sarakt",
    );
    expect(homeWebPages).toHaveLength(0);
    expect(pages.filter((p) => p["@type"] === "WebPage" && p.url === "https://www.sarakt.com/ilo")).toHaveLength(1);
  });

  it("keeps strictly one FAQPage on /faq across repeated sync", () => {
    syncSeoJsonLdForRoute("/faq", ORIGIN);
    syncSeoJsonLdForRoute("/faq", ORIGIN);
    expect(countJsonLdByType(document, "FAQPage")).toBe(1);
    expect(document.querySelectorAll("script[type='application/ld+json']")).toHaveLength(5);
  });
});

describe("analyzeJsonLdInHtml", () => {
  it("counts blocks in serialized HTML", () => {
    injectSeoJsonLdBlocks(buildSeoJsonLdBlocks("/faq", ORIGIN));
    const html = `<!doctype html><html><head>${document.head.innerHTML}</head><body></body></html>`;
    const stats = analyzeJsonLdInHtml(html);
    expect(stats.total).toBe(5);
    expect(stats.faqPage).toBe(1);
    expect(stats.homeWebPageDuplicates).toBe(0);
  });
});