/** Parse OpenSea-style token metadata from GET /api/tokens/{id}/metadata */

export const TOKEN_ATTR_TYPE = "Type";
export const TOKEN_ATTR_SUB_TYPE = "Sub-Type";
/** Wave 1 metadata: holder-benefit trait (no area trait). */
export const TOKEN_ATTR_HOLDER_BENEFIT = "Holder benefit";
/** @deprecated Use TOKEN_ATTR_HOLDER_BENEFIT */
export const TOKEN_ATTR_ACTIVATION_REWARD = TOKEN_ATTR_HOLDER_BENEFIT;

export type TokenMetadataAttribute = {
  trait_type?: string;
  value?: string | number | boolean | null;
};

export type TokenMetadata = {
  name?: string;
  description?: string;
  image?: string;
  attributes?: TokenMetadataAttribute[];
};

export function normalizeTraitType(traitType: string): string {
  return traitType.trim().toLowerCase();
}

export function findAttributeValue(
  attributes: TokenMetadataAttribute[] | undefined,
  traitType: string,
): string | undefined {
  if (!attributes?.length) return undefined;
  const needle = normalizeTraitType(traitType);
  const hit = attributes.find((a) => a.trait_type && normalizeTraitType(a.trait_type) === needle);
  if (hit?.value === undefined || hit.value === null) return undefined;
  return String(hit.value);
}

export function parseTokenMetadata(raw: unknown): TokenMetadata | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const attributes = Array.isArray(o.attributes)
    ? (o.attributes as TokenMetadataAttribute[])
    : undefined;
  return {
    name: typeof o.name === "string" ? o.name : undefined,
    description: typeof o.description === "string" ? o.description : undefined,
    image: typeof o.image === "string" ? o.image : undefined,
    attributes,
  };
}

export function tokenDisplayType(meta: TokenMetadata | null | undefined): string | undefined {
  return findAttributeValue(meta?.attributes, TOKEN_ATTR_TYPE);
}

export function tokenDisplaySubType(meta: TokenMetadata | null | undefined): string | undefined {
  return findAttributeValue(meta?.attributes, TOKEN_ATTR_SUB_TYPE);
}

export function tokenDisplayActivationReward(
  meta: TokenMetadata | null | undefined,
): string | undefined {
  return findAttributeValue(meta?.attributes, TOKEN_ATTR_ACTIVATION_REWARD);
}