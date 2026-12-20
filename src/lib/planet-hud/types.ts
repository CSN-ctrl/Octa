export const PLANET_HUD_ASSET_BASE = "/planet-hud";

export type GraphicsTierId = "low" | "medium" | "high";

export type GraphicsTierSettings = {
  pixelRatioCap: number;
  normalMap: boolean;
  shadows: boolean;
  plotZoomTrees: number;
  plotZoomGrassTufts: number;
  grassWind: boolean;
};

export type PlanetHudManifest = {
  version: string;
  projection: string;
  planetModel: string;
  heightParams?: {
    seaLevel: number;
    planetRadius: number;
    displacementScale: number;
  };
  pbr?: {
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
    shellRadius: number;
    intensity?: number;
    haloScale?: number;
  };
  starLight: {
    direction: [number, number, number];
    color: string;
    intensity: number;
    ambientColor: string;
    ambientIntensity: number;
  };
  lighting?: {
    chaosStar: {
      color: string;
      intensity: number;
      direction: [number, number, number];
    };
    hemisphere: {
      skyColor: string;
      groundColor: string;
      intensity: number;
    };
    plotZoomFill: {
      color: string;
      intensity: number;
      enableBelowCameraDistance: number;
    };
  };
  graphicsTiers: Record<
    GraphicsTierId,
    {
      pixelRatioCap: number;
      normalMap: boolean;
      shadows: boolean | string;
      plotZoomTrees: number;
      plotZoomGrassTufts: number;
      grassWind?: string;
    }
  >;
  vegetationModels: { id: string; file: string }[];
  samplePlots: ManifestSamplePlot[];
  models: PlanetHudModelDef[];
};

export type ManifestSamplePlot = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  position: [number, number, number];
  normal: [number, number, number];
  surfaceRadius: number;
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
  surfacePosition: [number, number, number];
  surfaceNormal: [number, number, number];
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

/** Camera distance thresholds for plot-zoom LOD (with ±0.1 hysteresis). */
export const PLOT_ZOOM_LOD_ENTER = 1.5;
export const PLOT_ZOOM_LOD_EXIT = 1.7;