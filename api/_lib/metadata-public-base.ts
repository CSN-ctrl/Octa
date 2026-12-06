/** Absolute origin for OpenSea-facing metadata (images, external_url, API base hints). */
export function metadataPublicBaseUrl(): string | null {
  const raw = process.env.METADATA_PUBLIC_BASE_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}

export function absoluteMetadataUrl(path: string): string {
  const base = metadataPublicBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (base) return `${base}${normalizedPath}`;
  return normalizedPath;
}

/** On-chain baseURI should end with `/`; tokenURI = baseURI + tokenId + suffix (contract-specific). */
export function contractBaseUriRecommendation(): string {
  const base = metadataPublicBaseUrl() ?? "https://www.sarakt.com";
  return `${base}/api/metadata/`;
}

export function contractUriRecommendation(): string {
  const base = metadataPublicBaseUrl() ?? "https://www.sarakt.com";
  return `${base}/api/metadata/contract`;
}