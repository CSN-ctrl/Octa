import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  fetchWalletOwnedTokens,
  parsePlotTokenIdInput,
} from "@/lib/plot-activation-api";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: "tok" } } }),
    },
  },
}));

function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    text: async () => JSON.stringify(body),
  };
}

describe("parsePlotTokenIdInput", () => {
  it("accepts positive integers without upper cap", () => {
    expect(parsePlotTokenIdInput("1")).toBe("1");
    expect(parsePlotTokenIdInput("999999")).toBe("999999");
    expect(parsePlotTokenIdInput("2500000")).toBe("2500000");
  });

  it("rejects zero, negative, decimals, and empty", () => {
    expect(parsePlotTokenIdInput("0")).toBeNull();
    expect(parsePlotTokenIdInput("-1")).toBeNull();
    expect(parsePlotTokenIdInput("1.5")).toBeNull();
    expect(parsePlotTokenIdInput("")).toBeNull();
    expect(parsePlotTokenIdInput("abc")).toBeNull();
  });
});

describe("fetchWalletOwnedTokens", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("parses tokenId string, areaM2, and active from /api/tokens/mine", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          items: [
            {
              tokenId: "42",
              type: "Land Plot",
              subType: "Frontier",
              areaM2: 500,
              active: true,
            },
            {
              tokenId: "1000001",
              type: "Permit",
              subType: "Freedman Seal",
            },
          ],
        }),
      ),
    );

    const items = await fetchWalletOwnedTokens();
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      tokenId: "42",
      type: "Land Plot",
      subType: "Frontier",
      areaM2: 500,
      active: true,
    });
    expect(items[1].areaM2).toBeUndefined();
    expect(items[1].active).toBeUndefined();
  });

  it("throws on API error (no 404 fallback)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "unauthorized" }, false, 401)),
    );
    await expect(fetchWalletOwnedTokens()).rejects.toMatchObject({ code: "unauthorized" });
  });
});