import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createHeightmapSamplerFromRgba,
  displaceUnitSphereVertex,
} from "@/lib/planet-hud/heightmap-sampler";
import {
  displacementFromHeightSample,
  latLonToUv,
  radialDistanceForHeightSample,
} from "@/lib/planet-hud/geodesy";
import { generateSamplePlots, samplePlotsFromManifest } from "@/lib/planet-hud/sample-plots";
import {
  getPlotBuilding,
  initialBuildingStateFromPlots,
  setPlotBuilding,
} from "@/lib/planet-hud/plot-state";
import type { PlanetHudManifest } from "@/lib/planet-hud/types";

const DISPLACEMENT_PARAMS = {
  seaLevel: 0.48,
  planetRadius: 1.0,
  displacementScale: 0.06,
  displacementBias: -0.03,
};

function syntheticLandHeightmap(width = 128, height = 64) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const land = x > width * 0.15 && x < width * 0.85 && y > height * 0.2 && y < height * 0.75;
      const byte = land ? 220 : 80;
      data[i] = byte;
      data[i + 1] = byte;
      data[i + 2] = byte;
      data[i + 3] = 255;
    }
  }
  return createHeightmapSamplerFromRgba(data, width, height, DISPLACEMENT_PARAMS);
}

describe("planet-hud geodesy", () => {
  it("maps lat/lon to equirectangular UV", () => {
    const { u, v } = latLonToUv(0, 0);
    expect(u).toBeCloseTo(0.5);
    expect(v).toBeCloseTo(0.5);
  });

  it("applies Three.js displacement scale * sample + bias", () => {
    expect(displacementFromHeightSample(0.6, DISPLACEMENT_PARAMS)).toBeCloseTo(0.006, 4);
    expect(radialDistanceForHeightSample(0.6, DISPLACEMENT_PARAMS)).toBeCloseTo(1.006, 4);
  });
});

describe("heightmap sampler", () => {
  it("classifies land above sea level", () => {
    const sampler = syntheticLandHeightmap();
    expect(sampler.isLandAtLatLon(0, 0)).toBe(true);
    expect(sampler.elevationAtLatLon(0, 0)).toBeGreaterThan(DISPLACEMENT_PARAMS.seaLevel);
  });

  it("displaces sphere vertices consistently with surface sampling", () => {
    const sampler = syntheticLandHeightmap();
    const lat = 10;
    const lon = 40;
    const { position, normal } = sampler.surfaceAtLatLon(lat, lon);
    const [dx, dy, dz] = displaceUnitSphereVertex(normal[0], normal[1], normal[2], sampler);
    expect(dx).toBeCloseTo(position[0], 5);
    expect(dy).toBeCloseTo(position[1], 5);
    expect(dz).toBeCloseTo(position[2], 5);
  });
});

describe("sample plots", () => {
  it("places 12–16 procedural plots on land", () => {
    const sampler = syntheticLandHeightmap();
    const plots = generateSamplePlots(sampler, {
      targetCount: 14,
      seed: 20260901,
      minSeparationDeg: 4,
    });
    expect(plots.length).toBeGreaterThanOrEqual(12);
    expect(plots.length).toBeLessThanOrEqual(16);
    for (const plot of plots) {
      expect(sampler.isLandAtLatLon(plot.latDeg, plot.lonDeg, 0.025)).toBe(true);
    }
  });

  it("loads 14 manifest samplePlots with v1.2.0 coordinates", () => {
    const manifestPath = path.join(
      process.cwd(),
      "public/planet-hud/manifest.json",
    );
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as PlanetHudManifest;
    expect(manifest.version).toBe("1.6.0");
    expect(manifest.planetModel).toBe("sarakt-prime-planet.glb");
    const plots = samplePlotsFromManifest(manifest);
    expect(plots).toHaveLength(14);
    expect(plots[0]?.id).toBe("SP-001");
    expect(plots[0]?.regionName).toBe("Northern Alpine Reach");
    expect(plots[0]?.surfacePosition).toHaveLength(3);
    expect(plots[1]?.latDeg).toBeCloseTo(-16, 1);
  });
});

describe("plot state helpers", () => {
  it("tracks building swaps per plot", () => {
    const plots = [
      {
        id: "SP-001",
        regionName: "Test",
        latDeg: 0,
        lonDeg: 0,
        surfacePosition: [0, 1, 0] as [number, number, number],
        surfaceNormal: [0, 1, 0] as [number, number, number],
        status: "available" as const,
        permitTier: "freedman" as const,
        buildingId: "yurt" as const,
      },
    ];
    const initial = initialBuildingStateFromPlots(plots);
    expect(getPlotBuilding(initial, "SP-001")).toBe("yurt");
    const next = setPlotBuilding(initial, "SP-001", "forge");
    expect(getPlotBuilding(next, "SP-001")).toBe("forge");
  });
});