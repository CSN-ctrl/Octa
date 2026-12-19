import type { ApiResponse } from "./types";

export function plotJsonError(
  res: ApiResponse,
  status: number,
  error: string,
  message?: string,
  extra?: Record<string, unknown>,
): void {
  res.status(status).json({
    error,
    ...(message ? { message } : {}),
    ...extra,
  });
}

export function plotUnauthorized(res: ApiResponse): void {
  plotJsonError(res, 401, "unauthorized", "Missing or invalid bearer token");
}