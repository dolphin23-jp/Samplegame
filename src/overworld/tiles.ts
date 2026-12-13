/**
 * フィールドのタイルの種類と、地面づくりに使う乱数・ノイズ。
 * 1 タイルは 32×32 ドット。見た目は ground.ts（地面を 1 枚絵に焼く）と art.ts（木・家などの絵）が担当し、
 * タイルはおもに「歩けるか」「何が生えているか」を表す。
 *
 * 本編（v2）の 調査道具の 地形（docs/v2/FEATURES.md §5。体験版の マップには 出てこない）:
 *   B とげの しげみ   … 通れない。やぶきりナタで 向いて A → 切ると 草地（マップを 出入りすると もどる）
 *   d やわらかい すな … のりくらで 乗っている ときだけ 通れる（地面は 砂）
 *   N ふかい ゆき     … のりくらで 乗っている ときだけ 通れる（地面は 雪）
 *   k ひびの いわ     … 通れない。いわわりづちで 向いて A → こわす（たまに 道具。マップを 出入りすると もどる）
 *   Z つたの かべ     … よじのぼりづなで 下から 上へ 歩くと 登る（上へ だけ。1〜2 マス）
 *   W もぐれる ふち   … 深い水（w と おなじ タイル）。もぐりめんで A → MapDef.dives の 行き先へ
 *   G とびだし台      … 歩ける 台。かざうけの ほで 上に 立って A → MapDef.glides の 着地点へ 滑空
 *   M 内側の 門       … MapDef.gates の inside の 側から A で ひらく（フラグ gate_<マップ>_<x>_<y> で ずっと ひらく）
 *   V のぼり場        … 段差（v）の 列に おく 崖の 手がかり。下から 上へ 1 段 のぼれる（下へは 段差と おなじく とびおりる）
 * 切った しげみ・こわした いわは マップを 読みなおすと もどる（フィールドの その場の 状態。セーブしない）。
 */
export const TILE = 32;

export const T = {
  GRASS: 0, GRASS2: 1, FLOWERS: 2, TALL: 3, PATH: 4, WATER: 5, TREE: 6, FENCE: 7, SIGN: 8, ROCK: 9, RUIN: 10,
  PAVE: 11, SAND: 12, SNOW: 13, CAVE: 14, DIRT: 15, ASH: 16, FLOOR: 17, TILEF: 18, MAT: 19, BRIDGE: 20, DEEP: 21,
  PINE: 22, PALM: 23, WALL: 24, LEDGE: 25, LAVA: 26, COUNTER: 27, IWALL: 28, CLOUD: 29, VOID: 30, STAIRS: 31,
  ICE: 32,
  // ---- 本編の 調査道具の 地形（上の 説明を 見る）
  THORN: 33, SOFTSAND: 34, DEEPSNOW: 35, CRACKED: 36, VINE: 37, GLIDE: 38, GATE: 39, CLIMB: 40,
} as const;
export type TileId = (typeof T)[keyof typeof T];

/** マップの文字 → タイル */
export const CHARS: Record<string, number> = {
  '.': T.GRASS, ',': T.GRASS2, '*': T.FLOWERS, '"': T.TALL, '=': T.PATH, '~': T.WATER, 'T': T.TREE, '#': T.FENCE,
  'S': T.SIGN, 'o': T.ROCK, 'R': T.RUIN, 'p': T.PAVE, 's': T.SAND, 'n': T.SNOW, 'c': T.CAVE, 'g': T.DIRT, 'a': T.ASH,
  'f': T.FLOOR, 't': T.TILEF, 'm': T.MAT, 'b': T.BRIDGE, 'w': T.DEEP, 'P': T.PINE, 'Y': T.PALM, 'X': T.WALL,
  'v': T.LEDGE, 'L': T.LAVA, 'K': T.COUNTER, '|': T.IWALL, 'C': T.CLOUD, ' ': T.VOID, '^': T.STAIRS, 'i': T.ICE,
  // 本編の 調査道具の 地形（W は 深い水 w と おなじ タイル。もぐれる 所は MapDef.dives に 書く）
  'B': T.THORN, 'd': T.SOFTSAND, 'N': T.DEEPSNOW, 'k': T.CRACKED, 'Z': T.VINE, 'W': T.DEEP, 'G': T.GLIDE, 'M': T.GATE,
  'V': T.CLIMB,
};

export const SOLID = new Set<number>([
  T.WATER, T.TREE, T.FENCE, T.SIGN, T.ROCK, T.RUIN, T.DEEP, T.PINE, T.PALM, T.WALL, T.LAVA, T.COUNTER, T.IWALL, T.CLOUD, T.VOID,
  // 道具で ひらく 地形（切った・こわした・ひらいた ものは フィールドの 当たり判定で 通す。fieldMove.ts の blocked）
  T.THORN, T.CRACKED, T.VINE, T.GATE,
]);
/** のりくらで 乗っている ときだけ 通れる（歩きでは 押しもどされる） */
export const RIDE_ONLY = new Set<number>([T.SOFTSAND, T.DEEPSNOW]);
/** うしおボードで進める */
export const SURF = new Set<number>([T.WATER, T.DEEP]);
/** 木のように上にのびる物（y 順に描く） */
export const TALL_THINGS = new Set<number>([T.TREE, T.PINE, T.PALM]);
/** 地面の種類（テクスチャの系統）。同じ系統どうしは境目を作らない */
export const GROUND_OF: Record<number, string> = {
  [T.GRASS]: 'grass', [T.GRASS2]: 'grass', [T.FLOWERS]: 'grass', [T.TALL]: 'grass', [T.TREE]: 'grass', [T.FENCE]: 'grass',
  [T.SIGN]: 'grass', [T.ROCK]: 'grass', [T.RUIN]: 'grass', [T.LEDGE]: 'grass',
  [T.PATH]: 'path', [T.PAVE]: 'pave', [T.SAND]: 'sand', [T.PALM]: 'sand', [T.SNOW]: 'snow', [T.PINE]: 'snow', [T.ICE]: 'ice',
  [T.CAVE]: 'cave', [T.DIRT]: 'dirt', [T.ASH]: 'ash', [T.LAVA]: 'ash', [T.FLOOR]: 'floor', [T.TILEF]: 'tilef', [T.MAT]: 'floor',
  [T.COUNTER]: 'floor', [T.STAIRS]: 'floor', [T.BRIDGE]: 'grass', [T.WATER]: 'grass', [T.DEEP]: 'grass',
  [T.WALL]: 'wall', [T.IWALL]: 'iwall', [T.CLOUD]: 'cloud', [T.VOID]: 'void',
  // 本編の 地形は いまある 地面の 絵に のせる（しげみ・岩・つた・台・門は その上に 置き物として 描く。terrainArt.ts）
  [T.THORN]: 'grass', [T.SOFTSAND]: 'sand', [T.DEEPSNOW]: 'snow', [T.CLIMB]: 'grass', [T.GLIDE]: 'grass', [T.GATE]: 'grass',
};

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
