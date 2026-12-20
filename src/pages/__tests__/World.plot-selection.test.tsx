import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import World from "@/pages/World";
import type { HeightmapSampler } from "@/lib/planet-hud/heightmap-sampler";
import type { PlanetHudManifest, SamplePlotRecord } from "@/lib/planet-hud/types";

const plots: SamplePlotRecord[] = [
  {
    id: "SP-001",
    regionName: "Northern Alpine Reach",
    latDeg: 10,
    lonDeg: 20,
    status: "held-activated",
    permitTier: "freedman",
    buildingId: "yurt",
  },
  {
    id: "SP-002",
    regionName: "Violet Steppe",
    latDeg: 12,
    lonDeg: 25,
    status: "held-unactivated",
    permitTier: "artisan",
    buildingId: "corral",
  },
  {
    id: "SP-003",
    regionName: "Chaos Coast Shelf",
    latDeg: 8,
    lonDeg: 30,
    status: "available",
    permitTier: "bagatur",
    buildingId: null,
  },
];

const mockManifest = {
  version: "1.2.0",
  projection: "equirectangular",
  heightParams: { seaLevel: 0.48, planetRadius: 1, displacementScale: 0.06 },
  pbr: {
    displacementScale: 0.06,
    displacementBias: -0.03,
    normalScale: [1, 1],
    metalness: 0,
    emissiveColor: "#ffd27d",
    emissiveIntensity: 1.6,
  },
  atmosphere: {
    rimColorPrimary: "#4f5bd5",
    rimColorSecondary: "#8a46d8",
    opacity: 0.35,
    fresnelPower: 3,
    intensity: 0.55,
    haloScale: 1.025,
  },
  starLight: {
    direction: [0.55, 0.62, 0.56],
    color: "#e9e2ff",
    intensity: 1.6,
    ambientColor: "#1b1a41",
    ambientIntensity: 0.08,
  },
  maps: {
    albedo: { file: "sarakt-albedo-2048x1024.webp" },
    heightmap: { file: "sarakt-heightmap-2048x1024.png" },
    roughness: { file: "sarakt-roughness-2048x1024.webp" },
    normal: { file: "sarakt-normal-2048x1024.webp" },
    nightlights: { file: "sarakt-nightlights-2048x1024.webp" },
  },
  samplePlots: [],
  models: [{ id: "yurt", label: "Felt Yurt", file: "models/yurt.glb" }],
} as PlanetHudManifest;

vi.mock("@/components/planet-hud/PlanetHudCanvas", () => ({
  PlanetHudCanvas: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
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
    manifestTextureUrl: (m: PlanetHudManifest, key: keyof PlanetHudManifest["maps"]) =>
      `/planet-hud/${m.maps[key].file}`,
  };
});

vi.mock("@/lib/planet-hud/heightmap-sampler", () => ({
  loadHeightmapSamplerFromUrl: vi.fn(async () => ({}) as HeightmapSampler),
}));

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