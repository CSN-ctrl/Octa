import { onboardingFetch } from "@/lib/onboarding-api-request";

export type NftMetadataAttribute = {
  trait_type: string;
  value: string | number;
};

/** OpenSea-style token JSON from GET /api/tokens/{id}/metadata (PR #29). */
export type NftTokenMetadata = {
  name?: string;
  description?: string;
  image?: string;
  external_url?: string;
  attributes?: NftMetadataAttribute[];
};

export async function fetchTokenMetadata(tokenId: string): Promise<NftTokenMetadata | null> {
  const id = tokenId.trim();
  if (!id) return null;
  try {
    return await onboardingFetch<NftTokenMetadata>(`/api/tokens/${encodeURIComponent(id)}/metadata`);
  } catch {
    return null;
  }
}