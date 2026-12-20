import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { getAppOrigin } from "@/lib/app-origin";

describe("getAppOrigin", () => {
  const originalLocation = window.location;

  beforeEach(() => {
    Object.defineProperty(window, "__OCTA_PRERENDER__", {
      value: undefined,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      value: originalLocation,
      configurable: true,
    });
  });

  it("uses production origin during post-build prerender", () => {
    Object.defineProperty(window, "location", {
      value: { hostname: "127.0.0.1", origin: "http://127.0.0.1:4173" },
      configurable: true,
    });
    (window as Window & { __OCTA_PRERENDER__?: boolean }).__OCTA_PRERENDER__ = true;
    expect(getAppOrigin()).toBe("https://www.sarakt.com");
  });

  it("keeps localhost origin for local dev", () => {
    Object.defineProperty(window, "location", {
      value: { hostname: "127.0.0.1", origin: "http://127.0.0.1:5173" },
      configurable: true,
    });
    expect(getAppOrigin()).toBe("http://127.0.0.1:5173");
  });
});