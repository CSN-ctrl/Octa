# Sarakt surface ambient audio

## Loading

- **Default:** muted; no `AudioContext` and no `/world` audio code path until the user clicks **Audio on** (`ambient-audio-toggle`).
- **Lazy module:** `surface-ambient-audio.ts` loads only when `loadSurfaceAudioFromUserGesture()` runs (Audio toggle click). No static imports; the driver mounts only while audio is enabled.
- **Home `/`:** unchanged — no audio assets or context on the marketing shell.

## Sources

All procedural **Web Audio API** (oscillators + filtered noise buffers). **No sample files**; **0 MB** download; nothing added to `THIRD_PARTY_NOTICES.md` for audio.

| Layer | Day | Night |
|--------|-----|--------|
| Bed | Band-pass + low-pass noise (wind / forest) | Triangle chirp bursts (crickets) + low sine drone |
| Details | Occasional synthesized bird chirps | `PannerNode` fire crackle at campfire world positions |
| Movement | Footstep noise bursts on spawn path when WASD moving | Same rule at night if on path |

Cross-fade uses `nightBlend` and `duskHorizonStrength` from the day/night cycle.

## Accessibility

- `prefers-reduced-motion: reduce` lowers master level and disables bird/cricket/footstep/fire one-shots.
- Toggle **off** or leaving `/world` ramps master gain to 0 and disposes the context on unmount.