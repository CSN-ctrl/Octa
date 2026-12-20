import { describe, it, expect } from "vitest";
import { isAllowedPrerenderRequest } from "./prerender-request-policy.mjs";

const preview = { host: "127.0.0.1", port: 4173 };

describe("isAllowedPrerenderRequest", () => {
  it("allows local vite preview assets", () => {
    expect(isAllowedPrerenderRequest("http://127.0.0.1:4173/", preview)).toBe(true);
    expect(isAllowedPrerenderRequest("http://127.0.0.1:4173/assets/index-abc.js", preview)).toBe(true);
    expect(isAllowedPrerenderRequest("http://localhost:4173/world", preview)).toBe(true);
  });

  it("blocks external fonts, APIs, and wallet RPCs", () => {
    expect(isAllowedPrerenderRequest("https://fonts.googleapis.com/css2?family=foo", preview)).toBe(false);
    expect(isAllowedPrerenderRequest("https://fonts.gstatic.com/s/foo.woff2", preview)).toBe(false);
    expect(isAllowedPrerenderRequest("https://example.supabase.co/rest/v1/foo", preview)).toBe(false);
    expect(isAllowedPrerenderRequest("wss://relay.walletconnect.org", preview)).toBe(false);
    expect(isAllowedPrerenderRequest("https://mainnet.base.org", preview)).toBe(false);
  });

  it("allows data and blob URLs", () => {
    expect(isAllowedPrerenderRequest("data:text/plain,hello", preview)).toBe(true);
    expect(isAllowedPrerenderRequest("blob:http://127.0.0.1:4173/uuid", preview)).toBe(true);
  });
});