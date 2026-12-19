import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RouteMetadata } from "./App";

vi.mock("@/lib/app-origin", () => ({
  getAppOrigin: () => "https://www.sarakt.com",
}));

function renderRoute(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <RouteMetadata />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  document.title = "";
  const canonical = document.head.querySelector('link[rel="canonical"]');
  canonical?.remove();
  const robots = document.head.querySelector('meta[name="robots"]');
  robots?.remove();
});

describe("RouteMetadata SEO policy", () => {
  it("sets indexable metadata and canonical for /universe", () => {
    renderRoute("/universe");

    expect(document.title).toContain("Universe Map");
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("index");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.sarakt.com/universe");
  });

  it("applies noindex policy for private routes", () => {
    renderRoute("/dashboard");

    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.sarakt.com/dashboard");
  });

  it("keeps docs subroutes indexable with per-route canonical", () => {
    renderRoute("/docs/features");

    expect(document.title).toBe("Platform Features | Sarakt Genesis Docs");
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("index");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.sarakt.com/docs/features");
  });

  it("sets 1200×630 Open Graph and Twitter images on public routes", () => {
    renderRoute("/business");

    expect(document.head.querySelector('meta[property="og:image"]')?.getAttribute("content")).toBe(
      "https://www.sarakt.com/og-sarakt-1200x630.png",
    );
    expect(document.head.querySelector('meta[property="og:image:width"]')?.getAttribute("content")).toBe("1200");
    expect(document.head.querySelector('meta[property="og:image:height"]')?.getAttribute("content")).toBe("630");
    expect(document.head.querySelector('meta[name="twitter:card"]')?.getAttribute("content")).toBe("summary_large_image");
    expect(document.head.querySelector('meta[name="twitter:image"]')?.getAttribute("content")).toBe(
      "https://www.sarakt.com/og-sarakt-1200x630.png",
    );
  });

  it("forces noindex for auth entry routes", () => {
    renderRoute("/login");

    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.sarakt.com/login");

    cleanup();
    renderRoute("/signup");

    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("https://www.sarakt.com/signup");
  });
});
