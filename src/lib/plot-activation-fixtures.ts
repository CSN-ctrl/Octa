import {
  WAVE1_BUILDING_SUBTYPES,
  WAVE1_PERMIT_SUBTYPES,
} from "@/content/plot-activation-copy";

/** Test fixtures aligned with Wave 1 sub-types (not used in production UI logic). */
export const PLOT_ACTIVATION_TEST_FIXTURES = {
  landPlot: {
    tokenId: "42",
    type: "Land Plot",
    subType: undefined,
    areaM2: 500,
    active: false,
    metadata: {
      name: "Sarakt Land Plot #42",
      image: "https://example.com/plot-42.png",
      attributes: [
        { trait_type: "Type", value: "Land Plot" },
        { trait_type: "Area (m²)", value: 500 },
      ],
    },
  },
  permit: {
    tokenId: "1000001",
    type: "Permit",
    subType: WAVE1_PERMIT_SUBTYPES[0],
    metadata: {
      name: "Sarakt Permit #1",
      image: "https://example.com/permit-1.png",
      attributes: [
        { trait_type: "Type", value: "Permit" },
        { trait_type: "Sub-Type", value: WAVE1_PERMIT_SUBTYPES[0] },
      ],
    },
  },
  building: {
    tokenId: "2000001",
    type: "Building",
    subType: WAVE1_BUILDING_SUBTYPES[0],
    metadata: {
      name: "Sarakt Building #1",
      image: "https://example.com/building-1.png",
      attributes: [
        { trait_type: "Type", value: "Building" },
        { trait_type: "Sub-Type", value: WAVE1_BUILDING_SUBTYPES[0] },
      ],
    },
  },
} as const;