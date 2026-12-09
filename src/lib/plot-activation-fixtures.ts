import {
  WAVE1_BUILDING_SUBTYPES,
  WAVE1_PERMIT_SUBTYPES,
} from "@/content/plot-activation-copy";
import { TOKEN_ATTR_ACTIVATION_REWARD } from "@/lib/plot-token-metadata";

/** PR #29 numeric token ids — tests only. */
export const PLOT_ACTIVATION_TEST_FIXTURES = {
  landPlot: {
    tokenId: 42,
    type: "Land Plot",
    subType: undefined,
    active: false,
    metadata: {
      name: "Sarakt Land Plot #42",
      image: "https://example.com/plot-42.png",
      attributes: [
        { trait_type: "Type", value: "Land Plot" },
        { trait_type: TOKEN_ATTR_ACTIVATION_REWARD, value: "Matching plot on Sarakt" },
      ],
    },
  },
  permit: {
    tokenId: 1_000_001,
    type: "Permit",
    subType: WAVE1_PERMIT_SUBTYPES[0],
    metadata: {
      name: "Sarakt Permit #1",
      image: "https://example.com/permit-1.png",
      attributes: [
        { trait_type: "Type", value: "Permit" },
        { trait_type: "Sub-Type", value: WAVE1_PERMIT_SUBTYPES[0] },
        { trait_type: TOKEN_ATTR_ACTIVATION_REWARD, value: "Matching permit on Sarakt" },
      ],
    },
  },
  building: {
    tokenId: 2_000_001,
    type: "Building",
    subType: WAVE1_BUILDING_SUBTYPES[0],
    metadata: {
      name: "Sarakt Building #1",
      image: "https://example.com/building-1.png",
      attributes: [
        { trait_type: "Type", value: "Building" },
        { trait_type: "Sub-Type", value: WAVE1_BUILDING_SUBTYPES[0] },
        { trait_type: TOKEN_ATTR_ACTIVATION_REWARD, value: "Matching building on Sarakt" },
      ],
    },
  },
} as const;