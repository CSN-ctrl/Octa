import wave1Target from "../../shared/sarakt-tribal-wave1-sale-target.json";
import type { SaraktTokenKind } from "./sarakt-tribal-token-catalog";

export type Wave1SubTypeTarget = (typeof wave1Target.subTypes)[number];

/** Off-chain reference only — `/api/sale/items` uses live chain state. */
export function wave1SaleTarget() {
  return wave1Target;
}

export function wave1SubTypeTarget(
  kind: SaraktTokenKind,
  subTypeId: number,
): Wave1SubTypeTarget | undefined {
  return wave1Target.subTypes.find((r) => r.kind === kind && r.subTypeId === subTypeId);
}