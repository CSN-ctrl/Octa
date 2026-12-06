import { calculatePlotCoordinates, getPlotZoneType } from "./plot-geometry";
import {
  governanceCopyFromManifest,
  resolveManifestImageUrl,
  resolveTokenImageForKind,
  wave1MarketingCopy,
} from "./sarakt-nft-images";
import {
  DEFAULT_LAND_AREA_M2,
  descriptionForKind,
  displayTypeForKind,
  isWave1OpenKind,
  SARAKT_ISSUER,
  SARAKT_TRIBAL_STAGE,
  subtypeDefsForKind,
  type SaraktTokenKind,
  typeOf,
} from "./sarakt-tribal-token-catalog";

export type PlotRow = {
  id: number;
  coord_x?: number | string | null;
  coord_y?: number | string | null;
  zone_type?: string | null;
  display_label?: string | null;
  area_m2?: number | string | null;
};

export type NftTokenRow = {
  token_id: number | string;
  kind: string;
  subtype_key?: string | null;
};

export type PermitState = {
  hasApprovedResidential: boolean;
  permitRulesText: string;
};

const DEFAULT_PLANET = "Sarakt Prime";

const LAND_PERMIT_RULES =
  "Residential and other permits follow platform terms. An approved permit on this plot applies to the current verified title holder after activation. Permits do not convey income or financial rights.";

function tokenExternalUrl(tokenId: number): string {
  const base = process.env.SARAKT_NFT_EXTERNAL_URL_BASE?.trim() || wave1MarketingCopy().externalUrlBase;
  return `${base.replace(/\/$/, "")}/${tokenId}`;
}

function formatCoordinates(plotId: number, row?: PlotRow): string {
  if (row?.coord_x != null && row?.coord_y != null) {
    return `${row.coord_x}, ${row.coord_y}`;
  }
  const { x, y } = calculatePlotCoordinates(plotId);
  return `${x}, ${y}`;
}

function resolveSubtypeLabel(
  kind: SaraktTokenKind,
  subtypeKey: string | null | undefined,
): string | null {
  if (!subtypeKey) return null;
  const defs = subtypeDefsForKind(kind);
  return defs.find((d) => d.subtypeKey === subtypeKey)?.displayLabel ?? null;
}

export function buildLandPermitState(hasApproved: boolean): PermitState {
  return {
    hasApprovedResidential: hasApproved,
    permitRulesText: LAND_PERMIT_RULES,
  };
}

export function buildTokenMetadata(
  tokenId: number,
  opts: {
    plot?: PlotRow | null;
    nftToken?: NftTokenRow | null;
    permitState?: PermitState | null;
    siteOrigin?: string;
  } = {},
) {
  const kind = typeOf(tokenId);
  if (!kind || !isWave1OpenKind(kind)) return null;

  const typeLabel = displayTypeForKind(kind);
  const subtypeKey = opts.nftToken?.subtype_key ?? null;
  const subLabel = resolveSubtypeLabel(kind, subtypeKey);
  const nameSuffix = subLabel ?? typeLabel;

  const attributes: { trait_type: string; value: string | number }[] = [
    { trait_type: "Type", value: typeLabel },
    { trait_type: "Stage", value: SARAKT_TRIBAL_STAGE },
    { trait_type: "Issuer", value: SARAKT_ISSUER },
  ];

  if (subLabel) {
    attributes.push({ trait_type: "Sub-type", value: subLabel });
  }

  const image = resolveTokenImageForKind(kind, subtypeKey, opts.siteOrigin);
  const external_url = tokenExternalUrl(tokenId);

  if (kind === "land_plot") {
    const plotId = tokenId;
    attributes.push(
      { trait_type: "Plot Number", value: plotId },
      { trait_type: "Planet", value: DEFAULT_PLANET },
      {
        trait_type: "Zone",
        value: opts.plot?.zone_type?.toString() || getPlotZoneType(plotId),
      },
      { trait_type: "Coordinates", value: formatCoordinates(plotId, opts.plot ?? undefined) },
      {
        trait_type: "Area (m²)",
        value: Number(opts.plot?.area_m2 ?? DEFAULT_LAND_AREA_M2),
      },
    );
    if (opts.permitState) {
      attributes.push({
        trait_type: "Permit Rules",
        value: opts.permitState.permitRulesText,
      });
      attributes.push({
        trait_type: "Approved Residential Permit",
        value: opts.permitState.hasApprovedResidential ? "yes" : "no",
      });
    }
    return {
      name: `Sarakt Plot #${plotId}`,
      description: descriptionForKind(kind),
      image,
      external_url,
      attributes,
    };
  }

  attributes.push({ trait_type: "Token Number", value: tokenId });

  if (kind === "building") {
    attributes.push({
      trait_type: "Prerequisite",
      value: "Requires at least one Land Plot title in the same wallet",
    });
  }

  return {
    name: `Sarakt ${nameSuffix} #${tokenId}`,
    description: descriptionForKind(kind),
    image,
    external_url,
    attributes,
  };
}

export function buildContractMetadata(siteOrigin?: string) {
  const copy = wave1MarketingCopy();
  const feeRecipient = process.env.PLOT_NFT_ROYALTY_RECIPIENT?.trim();
  return {
    name: copy.collectionName,
    description: copy.collectionDescription,
    image: resolveManifestImageUrl("collection.logo", siteOrigin),
    banner_image: resolveManifestImageUrl("collection.banner", siteOrigin),
    featured_image: resolveManifestImageUrl("collection.featured", siteOrigin),
    seller_fee_basis_points: 1000,
    ...(feeRecipient ? { fee_recipient: feeRecipient } : {}),
  };
}

/** Governance-safe copy scan target strings for tests. */
export function allGovernanceCopyStrings(): string[] {
  const samples = [
    descriptionForKind("land_plot"),
    descriptionForKind("permit_charter"),
    descriptionForKind("building"),
    LAND_PERMIT_RULES,
    buildContractMetadata().description,
    ...governanceCopyFromManifest(),
    buildTokenMetadata(1, {
      plot: { id: 1, area_m2: 500 },
      permitState: buildLandPermitState(false),
    })?.description ?? "",
    buildTokenMetadata(1_000_001, {
      nftToken: { token_id: 1_000_001, kind: "permit_charter", subtype_key: "freedman_seal" },
    })?.description ?? "",
  ];
  return samples.filter(Boolean);
}