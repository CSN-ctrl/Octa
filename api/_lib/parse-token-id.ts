export function parsePositiveIntId(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isInteger(raw) && raw > 0) return raw;
  if (typeof raw === "string") {
    const t = raw.trim();
    if (/^\d+$/.test(t)) {
      const n = Number.parseInt(t, 10);
      return Number.isSafeInteger(n) && n > 0 ? n : null;
    }
  }
  return null;
}