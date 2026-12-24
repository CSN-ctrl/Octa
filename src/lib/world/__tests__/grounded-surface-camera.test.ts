import { describe, expect, it } from "vitest";
import {
  DEFAULT_AMBIENT_AUDIO_STATE,
  readAmbientAudioState,
} from "@/lib/world/ambient-audio-controller";
import {
  applyGroundedMove,
  DEFAULT_GROUNDED_POSE,
  syncGroundedHeight,
  terrainHeightAtPose,
} from "@/lib/world/grounded-surface-camera";
import { groundedCameraY, surfaceTerrainHeight } from "@/lib/world/surface-terrain";

describe("grounded-surface-camera", () => {
  it("clamps camera Y to terrain height plus eye offset", () => {
    const x = 4;
    const z = -3;
    const ground = surfaceTerrainHeight(x, z);
    const pose = { ...DEFAULT_GROUNDED_POSE, x, z, y: 999 };
    const synced = syncGroundedHeight(pose);
    expect(synced.y).toBeCloseTo(groundedCameraY(x, z), 3);
    expect(terrainHeightAtPose(synced)).toBeCloseTo(ground, 3);
  });

  it("keeps grounded Y after forward move", () => {
    const moved = applyGroundedMove(
      DEFAULT_GROUNDED_POSE,
      { forward: 1, strafe: 0 },
      0.5,
    );
    expect(moved.y).toBeCloseTo(groundedCameraY(moved.x, moved.z), 3);
  });
});

describe("ambient-audio-controller", () => {
  it("defaults muted before user gesture", () => {
    expect(DEFAULT_AMBIENT_AUDIO_STATE.muted).toBe(true);
    expect(readAmbientAudioState().muted).toBe(true);
  });
});