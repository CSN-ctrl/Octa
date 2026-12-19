import { existsSync } from "node:fs";
import { join } from "node:path";
import wave1Manifest from "../../public/nft/wave1/manifest.json";
import type { SaraktTokenKind } from "./sarakt-tribal-token-catalog";
import { absoluteMetadataUrl, metadataPublicBaseUrl } from "./metadata-public-base";

export type Wave1ManifestKey = keyof typeof wave1Manifest.files;

const PLACEHOLDER_IMAGE = "/plot-preview.png";
const REPO_PUBLIC_WAVE1 = join(process.cwd(), "public/nft/wave1");

export function nftImagePublicBasePath(): string {
  return wave1Manifest.publicBasePath.replace(/\/$/, "");
}

export function nftImageBaseUrlOverride(): string | null {
  const raw =
    process.env.NFT_IMAGE_BASE_URL?.trim() || process.env.PLOT_NFT_IMAGE_BASE_URL?.trim();
  return raw ? raw.replace(/\/$/, "") : null;
}

function manifestRelativeFile(key: Wave1ManifestKey): string | undefined {
  return wave1Manifest.files[key];
}

function assetExistsOnDisk(relativeFile: string): boolean {
  return existsSync(join(REPO_PUBLIC_WAVE1, relativeFile));
}

export function resolveManifestImageUrl(
  key: Wave1ManifestKey,
  siteOrigin?: string,
): string {
  const relative = manifestRelativeFile(key);
  if (!relative) return absoluteMetadataUrl(PLACEHOLDER_IMAGE);

  const cdn = nftImageBaseUrlOverride();
  if (cdn) {
    return `${cdn}${nftImagePublicBasePath()}/${relative}`;
  }

  const publicPath = `${nftImagePublicBasePath()}/${relative}`;
  const origin = siteOrigin ?? metadataPublicBaseUrl();
  if (origin) {
    return `${origin.replace(/\/$/, "")}${publicPath}`;
  }

  if (!assetExistsOnDisk(relative)) {
    return absoluteMetadataUrl(PLACEHOLDER_IMAGE);
  }

  return publicPath;
}

export function manifestKeyForToken(
  kind: SaraktTokenKind,
  subtypeKey: string | null | undefined,
): Wave1ManifestKey {
  if (kind === "land_plot") return "land";
  if (kind === "permit_charter" && subtypeKey) {
    return `permit.${subtypeKey}` as Wave1ManifestKey;
  }
  if (kind === "building" && subtypeKey) {
    return `building.${subtypeKey}` as Wave1ManifestKey;
  }
  return "land";
}

export function resolveTokenImageForKind(
  kind: SaraktTokenKind,
  subtypeKey: string | null | undefined,
  siteOrigin?: string,
): string {
  const key = manifestKeyForToken(kind, subtypeKey);
  if (key in wave1Manifest.files) {
    return resolveManifestImageUrl(key, siteOrigin);
  }
  return PLACEHOLDER_IMAGE;
}

export function wave1MarketingCopy() {
  return wave1Manifest.copy;
}

export function governanceCopyFromManifest(): string[] {
  return [
    wave1Manifest.copy.collectionName,
    wave1Manifest.copy.collectionDescription,
  ];
}