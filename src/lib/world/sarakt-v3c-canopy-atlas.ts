/**
 * v3c painted foliage canopy atlas — 1024² RGBA, 4×2 grid of 256×512 cells.
 * Cell index = row * 4 + column. Rows are top → bottom in source art; UVs use GL flipY (v=1 top).
 */
export type AtlasUvRect = { u0: number; u1: number; v0: number; v1: number };

export function foliageCanopyV3cCellUv(cellIndex: number): AtlasUvRect {
  const clamped = Math.max(0, Math.min(7, Math.floor(cellIndex)));
  const c = clamped % 4;
  const r = Math.floor(clamped / 4);
  return {
    u0: c / 4,
    u1: (c + 1) / 4,
    v0: 1 - (r + 1) / 2,
    v1: 1 - r / 2,
  };
}

/** 0 round, 1 wide oval, 2 tall, 3 irregular, 4 oval/pear, 5 layered shelf, 6 drooping, 7 bushy rounded */
export const FOLIAGE_CANOPY_V3C_CELL_UVS = [
  foliageCanopyV3cCellUv(0),
  foliageCanopyV3cCellUv(1),
  foliageCanopyV3cCellUv(2),
  foliageCanopyV3cCellUv(3),
  foliageCanopyV3cCellUv(4),
  foliageCanopyV3cCellUv(5),
  foliageCanopyV3cCellUv(6),
  foliageCanopyV3cCellUv(7),
] as const;