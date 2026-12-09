import { describe, expect, it } from "vitest";
import {
  manifestKeyForToken,
  resolveManifestImageUrl,
  resolveTokenImageForKind,
} from "../sarakt-nft-images";

describe("sarakt wave1 nft images", () => {
  it("maps kinds to manifest keys", () => {
    expect(manifestKeyForToken("land_plot", null)).toBe("land");
    expect(manifestKeyForToken("permit_charter", "freedman_seal")).toBe("permit.freedman_seal");
    expect(manifestKeyForToken("building", "felt_yurt")).toBe("building.felt_yurt");
  });

  it("resolves wave1 land art when present in public/nft/wave1", () => {
    expect(resolveManifestImageUrl("land")).toBe("/nft/wave1/land.png");
    expect(resolveTokenImageForKind("land_plot", null)).toBe("/nft/wave1/land.png");
  });

  it("uses NFT_IMAGE_BASE_URL when set", () => {
    const prev = process.env.NFT_IMAGE_BASE_URL;
    process.env.NFT_IMAGE_BASE_URL = "https://cdn.example.com";
    try {
      expect(resolveManifestImageUrl("land")).toBe("https://cdn.example.com/nft/wave1/land.png");
    } finally {
      if (prev === undefined) delete process.env.NFT_IMAGE_BASE_URL;
      else process.env.NFT_IMAGE_BASE_URL = prev;
    }
  });
});