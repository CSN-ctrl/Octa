import { describe, expect, it } from "vitest";
import { buildContractMetadata, buildTokenMetadata } from "../sarakt-token-metadata";
import {
  ACTIVATION_REWARD_TRAIT_TYPE,
  ACTIVATION_REWARD_TRAIT_VALUE,
} from "../sarakt-collectible-copy";
import { findGovernanceBannedTerms } from "../sarakt-tribal-token-catalog";

describe("collectible sale-facing metadata", () => {
  it("includes activation reward trait and no area m² on land collectibles", () => {
    const meta = buildTokenMetadata(42, { plot: { id: 42 } });
    expect(meta).not.toBeNull();
    const traits = meta!.attributes.map((a) => a.trait_type);
    expect(traits).toContain(ACTIVATION_REWARD_TRAIT_TYPE);
    expect(traits.some((t) => /m²|area/i.test(t))).toBe(false);
    expect(meta!.attributes.some((a) => a.value === ACTIVATION_REWARD_TRAIT_VALUE)).toBe(true);
    expect(meta!.name).toMatch(/Collectible/i);
  });

  it("contractURI description matches collectible + activation model", () => {
    const contract = buildContractMetadata();
    expect(contract.description).toMatch(/Collectible/i);
    expect(contract.description).toMatch(/activate/i);
    expect(contract.description.toLowerCase()).not.toMatch(/real[\s-]?estate/);
  });

  it("governance scan passes without real-estate or m² sale claims", () => {
    const land = buildTokenMetadata(1, { plot: { id: 1 } });
    const permit = buildTokenMetadata(1_000_001, {
      nftToken: { token_id: 1_000_001, kind: "permit_charter", subtype_key: "freedman_seal" },
    });
    const blob = [land, permit, buildContractMetadata()]
      .map((m) => JSON.stringify(m))
      .join("\n");
    expect(findGovernanceBannedTerms(blob)).toEqual([]);
    expect(blob).not.toMatch(/m²/);
  });
});