import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import World from "@/pages/World";
import type { PlanetHudManifest, SamplePlotRecord } from "@/lib/planet-hud/types";

const plots: SamplePlotRecord[] = [
  {
    id: "SP-001",
    regionName: "Northern Alpine Reach",
    latDeg: 10,
    lonDeg: 20,
    surfacePosition: [0.1, 0.9, 0.1],
    surfaceNormal: [0, 1, 0],
    status: "held-activated",
    permitTier: "freedman",
    buildingId: "yurt",
  },
  {
    id: "SP-002",
    regionName: "Violet Steppe",
    latDeg: 12,
    lonDeg: 25,
    surfacePosition: [0.2, 0.8, 0.2],
    surfaceNormal: [0, 1, 0],
    status: "held-unactivated",
    permitTier: "artisan",
    buildingId: "corral",
  },
  {
    id: "SP-003",
    regionName: "Chaos Coast Shelf",
    latDeg: 8,
    lonDeg: 30,
    surfacePosition: [0.3, 0.7, 0.3],
    surfaceNormal: [0, 1, 0],
    status: "available",
    permitTier: "bagatur",
    buildingId: null,
  },
];

const mockManifest = {
  version: "1.6.0",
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
      grassWind: "yes",
    },
  },
  vegetationModels: [
    { id: "tree", file: "models/sarakt-tree.glb" },
    { id: "grass", file: "models/sarakt-grass.glb" },
  ],
  samplePlots: [],
  models: [{ id: "yurt", label: "Felt Yurt", file: "models/yurt.glb" }],
} as PlanetHudManifest;

vi.mock("@/components/planet-hud/PlanetHudCanvas", () => ({
  PlanetHudCanvas: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/world/surface/SaraktSurfaceScene", () => ({
  SaraktSurfaceScene: () => null,
}));

vi.mock("@/components/world/galaxy/SaraktGalaxyViewScene", () => ({
  SaraktGalaxyViewScene: () => null,
}));

vi.mock("@/components/planet-hud/SaraktGlobeScene", () => ({
  SaraktGlobeScene: ({
    onSelectPlot,
  }: {
    onSelectPlot: (id: string) => void;
  }) => (
    <div>
      <button type="button" data-testid="mock-pin-sp-002" onClick={() => onSelectPlot("SP-002")}>
        Pin SP-002
      </button>
      <button type="button" data-testid="mock-pin-sp-003" onClick={() => onSelectPlot("SP-003")}>
        Pin SP-003
      </button>
    </div>
  ),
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

describe("World plot selection HUD", () => {
  it("updates HUD when canvas pins select SP-002 and SP-003", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => ({}) as unknown as CanvasRenderingContext2D,
    );

    const user = userEvent.setup();
    render(<World />);

    await user.click(await screen.findByTestId("planet-enter-sarakt-prime"));
    await user.click(await screen.findByTestId("world-view-tab-orbital"));
    await screen.findByTestId("hud-plot-id");
    expect(screen.getByTestId("hud-plot-id")).toHaveTextContent("SP-001");

    await user.click(screen.getByTestId("mock-pin-sp-002"));
    await waitFor(() => expect(screen.getByTestId("hud-plot-id")).toHaveTextContent("SP-002"));
    expect(screen.getByTestId("hud-plot-region")).toHaveTextContent("Violet Steppe");

    await user.click(screen.getByTestId("mock-pin-sp-003"));
    await waitFor(() => expect(screen.getByTestId("hud-plot-id")).toHaveTextContent("SP-003"));
    expect(screen.getByTestId("hud-plot-region")).toHaveTextContent("Chaos Coast Shelf");
  });
});