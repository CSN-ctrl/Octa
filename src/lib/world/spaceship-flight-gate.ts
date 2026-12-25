/**
 * Guest-first spaceflight gate — informational lock until a spaceship exists in-world.
 */

export const SPACEFLIGHT_LOCKED_TITLE = "Spaceflight Locked" as const;

export const SPACEFLIGHT_LOCKED_BODY =
  "Spaceflight unlocks once you buy or produce a spaceship." as const;

export type SpaceflightGateState = {
  unlocked: boolean;
  hasSpaceship: boolean;
};

export const DEFAULT_SPACEFLIGHT_GATE: SpaceflightGateState = {
  unlocked: false,
  hasSpaceship: false,
};

export type SpaceflightPrompt =
  | { kind: "blocked"; title: string; body: string }
  | { kind: "allowed" };

export function spaceflightPromptForGate(state: SpaceflightGateState): SpaceflightPrompt {
  if (state.unlocked && state.hasSpaceship) {
    return { kind: "allowed" };
  }
  return {
    kind: "blocked",
    title: SPACEFLIGHT_LOCKED_TITLE,
    body: SPACEFLIGHT_LOCKED_BODY,
  };
}

export function shouldShowSpaceflightModal(
  state: SpaceflightGateState,
  userRequestedLaunch: boolean,
): boolean {
  return userRequestedLaunch && spaceflightPromptForGate(state).kind === "blocked";
}