import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed } from "../../http";
import { listAvatarsForApi } from "../../profile-wave1-config";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }

  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).json({ avatars: listAvatarsForApi() });
}