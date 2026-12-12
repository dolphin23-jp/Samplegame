/**
 * フィールドのタイルの種類と、地面づくりに使う乱数・ノイズ。
 * 1 タイルは 32×32 ドット。見た目は ground.ts（地面を 1 枚絵に焼く）と art.ts（木・家などの絵）が担当し、
 * タイルはおもに「歩けるか」「何が生えているか」を表す。
 */
export const TILE = 32;

export const T = {
  GRASS: 0, GRASS2: 1, FLOWERS: 2, TALL: 3, PATH: 4, WATER: 5, TREE: 6, FENCE: 7, SIGN: 8, ROCK: 9, RUIN: 10,
} as const;
export type TileId = (typeof T)[keyof typeof T];

export const SOLID = new Set<number>([T.WATER, T.TREE, T.FENCE, T.SIGN, T.ROCK, T.RUIN]);

/** 座標から決まる 0〜1 の乱数（同じ座標なら毎回同じ値） */
export function hash(x: number, y: number, s = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** なめらかな値ノイズ（0〜1）。cell は模様の大きさ（ドット） */
export function valueNoise(x: number, y: number, cell: number, seed: number): number {
  const fx = x / cell;
  const fy = y / cell;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = hash(x0, y0, seed);
  const b = hash(x0 + 1, y0, seed);
  const c = hash(x0, y0 + 1, seed);
  const d = hash(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

/** 4×4 の組織的ディザの閾値（0〜1） */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)];
