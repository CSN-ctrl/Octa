export const PLANET_HUD_ASSET_BASE = "/planet-hud";

export type PlanetHudMapKey =
  | "albedo"
  | "heightmap"
  | "roughness"
  | "normal"
  | "nightlights";

export type PlanetHudManifest = {
  version: string;
  projection: string;
  heightParams: {
    seaLevel: number;
    planetRadius: number;
    displacementScale: number;
  };
  pbr: {
    displacementScale: number;
    displacementBias: number;
    normalScale: [number, number];
    metalness: number;
    emissiveColor: string;
    emissiveIntensity: number;
  };
  atmosphere: {
    rimColorPrimary: string;
    rimColorSecondary: string;
    opacity: number;
    fresnelPower: number;
    intensity: number;
    haloScale: number;
  };
  starLight: {
    direction: [number, number, number];
    color: string;
    intensity: number;
    ambientColor: string;
    ambientIntensity: number;
  };
  maps: Record<PlanetHudMapKey, { file: string; width?: number; height?: number }>;
  samplePlots: ManifestSamplePlot[];
  models: PlanetHudModelDef[];
};

export type ManifestSamplePlot = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  u: number;
  v: number;
  biome: string;
  isLand: boolean;
};

export type Wave1ModelId =
  | "yurt"
  | "corral"
  | "granary"
  | "tannery"
  | "forge"
  | "barracks"
  | "palisade"
  | "waystation";

export type PlanetHudModelDef = {
  id: Wave1ModelId;
  label: string;
  file: string;
};

export type PlotActivationStatus = "held-activated" | "held-unactivated" | "available";

export type PermitTierId = "freedman" | "artisan" | "bagatur";

export type SamplePlotRecord = {
  id: string;
  regionName: string;
  latDeg: number;
  lonDeg: number;
  status: PlotActivationStatus;
  permitTier: PermitTierId;
  buildingId: Wave1ModelId | null;
};

export type PlotBuildingsState = Record<string, Wave1ModelId | null>;

export type DisplacementParams = {
  planetRadius: number;
  displacementScale: number;
  displacementBias: number;
  seaLevel: number;
};