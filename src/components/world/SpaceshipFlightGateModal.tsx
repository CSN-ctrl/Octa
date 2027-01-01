import { Button } from "@/components/ui/button";
import {
  SPACEFLIGHT_LOCKED_BODY,
  SPACEFLIGHT_LOCKED_TITLE,
} from "@/lib/world/spaceship-flight-gate";

type SpaceshipFlightGateModalProps = {
  open: boolean;
  onDismiss: () => void;
};

export function SpaceshipFlightGateModal({ open, onDismiss }: SpaceshipFlightGateModalProps) {
  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#050409]/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spaceflight-gate-title"
      data-testid="spaceflight-gate-modal"
    >
      <div className="w-full max-w-md rounded-xl border border-[#282334] bg-[#100e16]/95 p-5 shadow-[0_16px_48px_rgba(0,0,0,0.55)]">
        <h2 id="spaceflight-gate-title" className="text-lg font-semibold text-[#f2eef8]">
          {SPACEFLIGHT_LOCKED_TITLE}
        </h2>
        <p className="mt-2 text-sm text-[#bbb3cc]" data-testid="spaceflight-gate-body">
          {SPACEFLIGHT_LOCKED_BODY}
        </p>
        <Button
          type="button"
          className="mt-4 w-full"
          data-testid="spaceflight-gate-dismiss"
          onClick={onDismiss}
        >
          Dismiss
        </Button>
      </div>
    </div>
  );
}