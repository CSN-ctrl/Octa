import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed } from "../../http";
import { buildContractMetadata } from "../../sarakt-token-metadata";
import { metadataPublicBaseUrl } from "../../metadata-public-base";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }
  res.setHeader("Cache-Control", "public, max-age=300");
  const origin = metadataPublicBaseUrl() ?? undefined;
  res.status(200).json(buildContractMetadata(origin));
}