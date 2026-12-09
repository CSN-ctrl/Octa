import type { SiweMessage } from "siwe";
import { siweDomainAndUri } from "./node-siwe";

function parseHost(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    return u.host;
  } catch {
    return trimmed.split("/")[0] ?? null;
  }
}

/** Comma-separated hosts/domains in SARAKT_SIWE_ALLOWED_DOMAINS; always includes www.sarakt.com + sarakt.com when set. */
export function saraktSiweAllowedHosts(): Set<string> {
  const hosts = new Set<string>();
  const defaults = ["www.sarakt.com", "sarakt.com"];
  for (const d of defaults) hosts.add(d);

  const raw = process.env.SARAKT_SIWE_ALLOWED_DOMAINS?.trim();
  if (raw) {
    for (const part of raw.split(",")) {
      const h = parseHost(part);
      if (h) hosts.add(h);
    }
  }

  for (const key of ["VERCEL_URL", "VERCEL_BRANCH_URL"] as const) {
    const v = process.env[key]?.trim();
    if (!v) continue;
    const h = parseHost(v.startsWith("http") ? v : `https://${v}`);
    if (h) hosts.add(h);
  }

  const previewProject = process.env.NODE_JOIN_PREVIEW_PROJECT_SLUG?.trim().toLowerCase();
  const previewTeam = process.env.NODE_JOIN_PREVIEW_TEAM_SLUG?.trim().toLowerCase();
  if (previewProject && previewTeam) {
    hosts.add(`${previewProject}-git-main-${previewTeam}.vercel.app`);
  }

  return hosts;
}

export function isSiweDomainAllowed(domain: string): boolean {
  const d = domain.trim().toLowerCase();
  const allowed = saraktSiweAllowedHosts();
  if (allowed.has(d)) return true;
  const withoutPort = d.split(":")[0];
  return allowed.has(withoutPort);
}

export function validateSiweDomainAndUri(
  parsed: SiweMessage,
  expectedJoinDomain: string,
): { ok: true } | { ok: false; message: string } {
  const { domain: expectedDomain, uri: expectedUri } = siweDomainAndUri(expectedJoinDomain);

  if (!isSiweDomainAllowed(parsed.domain)) {
    return { ok: false, message: "SIWE domain not allowed" };
  }

  if (parsed.domain.toLowerCase() !== expectedDomain.toLowerCase()) {
    return { ok: false, message: "SIWE domain mismatch" };
  }

  const parsedUri = parsed.uri?.replace(/\/$/, "") ?? "";
  if (parsedUri && parsedUri !== expectedUri.replace(/\/$/, "")) {
    return { ok: false, message: "SIWE uri mismatch" };
  }

  return { ok: true };
}