import catalogJson from "../../shared/sarakt-tribal-token-catalog.json";

export type SaraktTokenKind = "land_plot" | "permit_charter" | "building" | "seat_of_power";

export const SARAKT_TRIBAL_STAGE = catalogJson.stage;
export const SARAKT_ISSUER = catalogJson.issuer;
export const SARAKT_MINT_CURRENCY = catalogJson.mintCurrency;
export const DEFAULT_LAND_AREA_M2 = catalogJson.defaultLandAreaM2;

const TYPE_BASES: Record<SaraktTokenKind, number> = {
  land_plot: catalogJson.typeBases.land_plot,
  permit_charter: catalogJson.typeBases.permit_charter,
  building: catalogJson.typeBases.building,
  seat_of_power: catalogJson.typeBases.seat_of_power,
};

const DEFAULT_SUPPLY_CAPS: Record<SaraktTokenKind, number> = {
  land_plot: catalogJson.supplyCaps.land_plot,
  permit_charter: catalogJson.supplyCaps.permit_charter,
  building: catalogJson.supplyCaps.building,
  seat_of_power: catalogJson.supplyCaps.seat_of_power,
};

export const LAND_SERIAL_MAX = catalogJson.landSerialMax;
export const BUILDING_MIN_LAND_PLOTS = catalogJson.prerequisites.buildingMinLandPlots;
export const SEAT_MIN_LAND_PLOTS = catalogJson.prerequisites.seatMinLandPlots;

/** Mirror contract: tokenId = typeBase + serial (serial >= 1). Land base 0 => plot N is token N. */
export function tokenIdFromSerial(kind: SaraktTokenKind, serial: number): number | null {
  if (!Number.isInteger(serial) || serial < 1) return null;
  const cap = supplyCap(kind);
  if (serial > cap) return null;
  if (kind === "land_plot" && serial > LAND_SERIAL_MAX) return null;
  return TYPE_BASES[kind] + serial;
}

export function serialFromTokenId(tokenId: number, kind: SaraktTokenKind): number | null {
  const base = TYPE_BASES[kind];
  if (kind === "land_plot") {
    if (tokenId < 1 || tokenId > LAND_SERIAL_MAX) return null;
    return tokenId;
  }
  if (tokenId <= base) return null;
  return tokenId - base;
}

/** Contract-aligned serialOf: land serial equals token id; others tokenId - typeBase. */
export function serialOf(tokenId: number): number | null {
  const kind = typeOf(tokenId);
  if (!kind) return null;
  return serialFromTokenId(tokenId, kind);
}

function envCapOverride(kind: SaraktTokenKind): number | null {
  const key = `SARAKT_NFT_CAP_${kind.toUpperCase()}`;
  const raw = process.env[key]?.trim();
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function supplyCap(kind: SaraktTokenKind): number {
  return envCapOverride(kind) ?? DEFAULT_SUPPLY_CAPS[kind];
}

export function typeBase(kind: SaraktTokenKind): number {
  return TYPE_BASES[kind];
}

const NON_LAND_KIND_ORDER: SaraktTokenKind[] = [
  "seat_of_power",
  "building",
  "permit_charter",
];

/** Returns token kind when tokenId is valid under configured caps; otherwise null. */
export function typeOf(tokenId: number): SaraktTokenKind | null {
  if (!Number.isInteger(tokenId) || tokenId < 1) return null;

  for (const kind of NON_LAND_KIND_ORDER) {
    const base = TYPE_BASES[kind];
    if (tokenId <= base) continue;
    const serial = tokenId - base;
    if (serial < 1 || serial > supplyCap(kind)) return null;
    return kind;
  }

  if (tokenId <= supplyCap("land_plot") && tokenId <= LAND_SERIAL_MAX) {
    return "land_plot";
  }

  return null;
}

export function isLandTokenId(tokenId: number): boolean {
  return typeOf(tokenId) === "land_plot";
}

const WAVE1_MINTABLE: SaraktTokenKind[] = ["land_plot", "permit_charter", "building"];

export function isWave1MintableKind(kind: SaraktTokenKind): boolean {
  return WAVE1_MINTABLE.includes(kind);
}

export function isWave1OpenKind(kind: SaraktTokenKind): boolean {
  if (kind === "seat_of_power") return supplyCap("seat_of_power") > 0;
  return isWave1MintableKind(kind);
}

export function displayTypeForKind(kind: SaraktTokenKind): string {
  const row = catalogJson.types.find((t) => t.kind === kind);
  return row?.displayType ?? kind;
}

export function descriptionForKind(kind: SaraktTokenKind): string {
  const row = catalogJson.types.find((t) => t.kind === kind);
  return row?.description ?? "";
}

export function subtypeDefsForKind(kind: SaraktTokenKind) {
  return catalogJson.subtypes.filter((s) => s.kind === kind);
}

/** Exported for contract / Node Infra sync (bases + default caps). */
export function catalogContractConstants() {
  return {
    typeBases: TYPE_BASES,
    supplyCaps: Object.fromEntries(
      (Object.keys(TYPE_BASES) as SaraktTokenKind[]).map((k) => [k, supplyCap(k)]),
    ),
    landSerialMax: LAND_SERIAL_MAX,
    defaultLandAreaM2: DEFAULT_LAND_AREA_M2,
  };
}

export const GOVERNANCE_BANNED_WORD_PATTERNS = [
  /\binvest(?:ment|or)?\b/i,
  /\breturns?\b/i,
  /\bprofit\b/i,
  /\byield\b/i,
  /\bappreciation\b/i,
  /\breal[\s-]?estate\b/i,
  /\bland[\s-]?ownership\b/i,
  /\bproperty[\s-]?deed\b/i,
  /\bpassive\s+income\b/i,
  /\broi\b/i,
  /\bfloor\s+price\b/i,
] as const;

export function findGovernanceBannedTerms(text: string): string[] {
  const hits: string[] = [];
  const normalized = text.replace(/Octa Investment Group/gi, "Octa [Issuer]");
  for (const pattern of GOVERNANCE_BANNED_WORD_PATTERNS) {
    const match = normalized.match(pattern);
    if (match) hits.push(match[0]);
  }
  return hits;
}