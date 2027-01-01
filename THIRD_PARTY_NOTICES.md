# Third-party notices

## Onyro Tools (MIT)

Portions of the Sarakt Prime surface vegetation pipeline use geometry generated offline with the **Onyro Tools** botany and alien-sheet engines.

- **Source:** https://github.com/Onyro/onyro-tools  
- **License:** MIT (see `vendor/onyro-botany/LICENSE`, `vendor/onyro-hybrid-petal-fungus/LICENSE`, and `vendor/onyro-hybrid-bulb-lantern/LICENSE`)  
- **Credit:** Anthony Kyriazis / Onyro — see `vendor/onyro-botany/CREDITS.md`  
- **Vendored code:** `vendor/onyro-botany/`, `vendor/onyro-hybrid-petal-fungus/`, `vendor/onyro-hybrid-bulb-lantern/` (copied via `node take.mjs` from upstream)  
- **Baked runtime assets:** `public/models/sarakt-world/onyro/` produced by `node scripts/bake-onyro-plants.mjs`  
- **Runtime:** WebGL `MeshStandardMaterial` in Octa; no WebGPU / TSL dependency in the client bundle.

## TRELLIS.2 (MIT) — base mesh geometry only

Base mesh geometry for selected Sarakt biome creatures was generated offline with **TRELLIS.2** (Microsoft Research), via the [gentipierrot/TRELLIS.2](https://huggingface.co/spaces/gentipierrot/TRELLIS.2) Hugging Face Space, then retopologised, rigged, and animated in Blender. **All textures, UVs, and materials were authored in Blender** — no TRELLIS textures, UVs, or materials ship in the client.

- **Affected runtime assets:** `public/models/biome/pack-beast.glb`, `public/models/biome/pack-beast-lod1.glb`, `public/models/biome/thornback-v2.glb`, `public/models/biome/thornback-v2-lod1.glb`
- **Upstream licence:** MIT — see [microsoft/TRELLIS.2 `LICENSE`](https://github.com/microsoft/TRELLIS.2/blob/main/LICENSE)