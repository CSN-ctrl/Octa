import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import World from "@/pages/World";
import {
  FRAME_BUDGET_WARMUP_MS,
  shouldTriggerAutoDowngrade,
} from "@/lib/planet-hud/frame-budget";
import type { PlanetHudManifest, SamplePlotRecord } from "@/lib/planet-hud/types";

const plots: SamplePlotRecord[] = [
  {
    id: "SP-001",
    regionName: "Northern Alpine Reach",
    latDeg: 10,
    lonDeg: 20,
    surfacePosition: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    status: "held-activated",
    permitTier: "freedman",
    buildingId: "yurt",
  },
];

const mockManifest = {
  version: "1.5.0",
  projection: "equirectangular",
  planetModel: "sarakt-prime-planet.glb",
  atmosphere: {
    rimColorPrimary: "#4f5bd5",
    rimColorSecondary: "#8a46d8",
    opacity: 0.45,
    fresnelPower: 3,
    shellRadius: 1.04,
  },
  starLight: {
    direction: [0.55, 0.62, 0.56],
    color: "#e9e2ff",
    intensity: 1.6,
    ambientColor: "#1b1a41",
    ambientIntensity: 0.08,
  },
  graphicsTiers: {
    low: {
      pixelRatioCap: 1,
      normalMap: false,
      shadows: false,
      plotZoomTrees: 24,
      plotZoomGrassTufts: 0,
    },
    medium: {
      pixelRatioCap: 1.25,
      normalMap: true,
      shadows: false,
      plotZoomTrees: 60,
      plotZoomGrassTufts: 600,
    },
    high: {
      pixelRatioCap: 2,
      normalMap: true,
      shadows: "1024",
      plotZoomTrees: 140,
      plotZoomGrassTufts: 2000,
    },
  },
  vegetationModels: [
    { id: "tree", file: "models/sarakt-tree.glb" },
    { id: "grass", file: "models/sarakt-grass.glb" },
  ],
  samplePlots: [],
  models: [{ id: "yurt", label: "Felt Yurt", file: "models/yurt.glb" }],
} as PlanetHudManifest;

let autoDowngradeEnabled = true;

vi.mock("@/components/planet-hud/PlanetHudCanvas", () => ({
  PlanetHudCanvas: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/planet-hud/SaraktGlobeScene", () => ({
  SaraktGlobeScene: ({
    onAutoDowngrade,
    autoDowngradeEnabled: enabled,
  }: {
    onAutoDowngrade: () => void;
    autoDowngradeEnabled: boolean;
  }) => {
    autoDowngradeEnabled = enabled;
    return (
      <button type="button" data-testid="trigger-auto-downgrade" onClick={onAutoDowngrade}>
        Auto downgrade
      </button>
    );
  },
}));

vi.mock("@/lib/planet-hud/manifest", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/planet-hud/manifest")>();
  return {
    ...actual,
    fetchPlanetHudManifest: vi.fn(async () => mockManifest),
  };
});

vi.mock("@/lib/planet-hud/sample-plots", () => ({
  samplePlotsFromManifest: vi.fn(() => plots),
}));

describe("World graphics tier", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows Medium as the initial graphics tier", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => ({}) as unknown as CanvasRenderingContext2D,
    );
    render(<World />);
    expect(await screen.findByTestId("graphics-tier-badge")).toHaveTextContent("Medium");
  });

  it("keeps user-selected tier when auto-downgrade is invoked after manual pick", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => ({}) as unknown as CanvasRenderingContext2D,
    );
    const user = userEvent.setup();
    render(<World />);
    await screen.findByTestId("graphics-tier-select");
    await user.click(screen.getByTestId("graphics-tier-select"));
    await user.click(await screen.findByRole("option", { name: "High" }));
    expect(screen.getByTestId("graphics-tier-badge")).toHaveTextContent("High");
    expect(autoDowngradeEnabled).toBe(false);
    await user.click(screen.getByTestId("trigger-auto-downgrade"));
    expect(screen.getByTestId("graphics-tier-badge")).toHaveTextContent("High");
  });

  it("documents warm-up gate: auto-downgrade blocked under 5s", () => {
    expect(
      shouldTriggerAutoDowngrade({
        manualTierLocked: false,
        mountElapsedMs: FRAME_BUDGET_WARMUP_MS - 100,
        avgFrameMs: 40,
        sampleCount: 20,
      }),
    ).toBe(false);
  });
});