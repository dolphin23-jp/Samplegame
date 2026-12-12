/**
 * フィールドのタイルと物体をコードで描く（1 タイル 24x24）。
 *  - 地面（草・道・水・草むら）は継ぎ目が出ないよう、周期 24px のノイズと 4x4 のディザで質感を付ける。
 *  - 道と水辺は隣のタイルを見て、草のはみ出し・岸・泡を描き足す（境界を自然につなぐ）。
 *  - 木・遺跡の柱・家は 1 タイルより大きい「物体」として、奥（上）から順に重ねて描く。
 * 光源は左上で統一する。
 */
export const TILE = 24;
/** 水面・草むら・花のアニメのコマ数 */
export const ANIM_FRAMES = 4;

export const T = {
  GRASS: 0, GRASS2: 1, FLOWERS: 2, TALL: 3, PATH: 4, WATER: 5, TREE: 6, FENCE: 7, SIGN: 8, ROCK: 9, RUIN: 10,
} as const;
export type TileId = (typeof T)[keyof typeof T];

export const SOLID = new Set<number>([T.WATER, T.TREE, T.FENCE, T.SIGN, T.ROCK, T.RUIN]);

/** 草の見た目の種類（同じ模様が並ばないよう、位置によって選ぶ） */
const GRASS_COLS = [T.GRASS, 11, 12, 13];
const PATH_COLS = [T.PATH, 14];
const SHEET_COLS = 15;

const P = {
  g: ['#4c8a3d', '#5fa24a', '#73b855', '#88ca62', '#a8dc7e'],
  t: ['#22552f', '#2e6f3a', '#3d8a42', '#56a64e', '#86ca68'],
  d: ['#9a7348', '#b5895a', '#caa16d', '#dbb987', '#ecd4a8'],
  w: ['#2a5ea6', '#3474c2', '#4890da', '#71b2ec', '#c4e8ff'],
  l: ['#163d27', '#215833', '#2d723f', '#40904b', '#64b05a', '#96d276'],
  bark: ['#3c2616', '#5c3c22', '#7c5430', '#9a6e42'],
  r: ['#3c4252', '#5a6272', '#7b8494', '#a2abb9', '#d0d6e0'],
  wood: ['#462c19', '#6b4829', '#916539', '#b88a51', '#d8ad71'],
  stone: ['#5c574a', '#827c6a', '#a8a18a', '#c9c3ab', '#e5e0ce'],
  rune: ['#2a8a9c', '#4cc8d6', '#9af6f6'],
  flower: {
    pink: ['#f28aa8', '#c65a7a'], yellow: ['#f8d84e', '#c8a02e'], white: ['#fbfaf2', '#c6c6be'], blue: ['#8eaaf8', '#5a72c8'],
  },
};

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** 座標から決まる 0〜1 の乱数（同じ座標なら毎回同じ値） */
export function hash(x: number, y: number, s = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

/** 周期 24px のなめらかなノイズ（-1〜1 程度）。タイルの端で継ぎ目が出ない */
function pnoise(x: number, y: number, seed: number): number {
  const a = hash(seed, 1) * TAU;
  const b = hash(seed, 2) * TAU;
  const c = hash(seed, 3) * TAU;
  return (Math.sin((TAU * x) / 24 + a) * Math.cos((TAU * y) / 24 + b)
    + 0.6 * Math.sin((TAU * (x + 2 * y)) / 24 + c)
    + 0.4 * Math.cos((TAU * (2 * x - y)) / 24 + a + b)) / 2;
}

function px(g: G, x: number, y: number, c: string, w = 1, h = 1): void {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

/** ノイズの値に応じて、基本色・明るい色・暗い色をディザで混ぜて塗る */
function textured(g: G, pal: string[], base: number, seed: number, hi = 0.35, lo = -0.4, shift = 0): void {
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = pnoise(x + shift, y, seed);
      let c = base;
      if (v > hi && bayer(x, y) < (v - hi) * 2.4) c = base + 1;
      else if (v < lo && bayer(x, y) < (lo - v) * 2.4) c = base - 1;
      px(g, x, y, pal[c]);
    }
  }
}

function tuft(g: G, x: number, y: number, pal: string[]): void {
  px(g, x - 1, y, pal[4]); px(g, x + 1, y - 1, pal[4]);
  px(g, x - 1, y + 1, pal[3]); px(g, x, y + 1, pal[3]); px(g, x + 1, y, pal[3]);
  px(g, x - 1, y + 2, pal[1]); px(g, x, y + 2, pal[1]); px(g, x + 1, y + 1, pal[1]);
}

function grass(g: G, seed: number, tufts: number): void {
  textured(g, P.g, 2, seed);
  for (let i = 0; i < tufts; i++) {
    tuft(g, 2 + Math.floor(hash(seed, i, 7) * 20), 2 + Math.floor(hash(seed, i, 9) * 19), P.g);
  }
  for (let i = 0; i < 5; i++) px(g, Math.floor(hash(seed, i, 11) * 24), Math.floor(hash(seed, i, 13) * 24), P.g[4]);
}

function flowers(g: G, frame: number): void {
  grass(g, 7, 2);
  const spots: [number, number, keyof typeof P.flower][] = [
    [5, 5, 'pink'], [16, 4, 'yellow'], [10, 13, 'white'], [19, 16, 'pink'], [4, 18, 'blue'],
  ];
  spots.forEach(([x0, y0, col], i) => {
    const sway = frame === 1 ? (i % 2 ? 1 : -1) : frame === 3 ? (i % 2 ? -1 : 1) : 0;
    const x = x0 + sway;
    const [c, cd] = P.flower[col];
    px(g, x0, y0 + 2, P.g[0]); px(g, x0 + 1, y0 + 3, P.g[1]); // 茎と葉
    px(g, x - 1, y0, c); px(g, x + 1, y0, c); px(g, x, y0 - 1, c);
    px(g, x, y0 + 1, cd); px(g, x + 1, y0 + 1, cd);
    px(g, x, y0, '#f8e070');
  });
}

/** 草むら: 扇形に広がる草の株を、互い違いに 4 つ並べる */
function tall(g: G, frame: number): void {
  textured(g, P.t, 1, 21, 0.3, -0.5);
  const clump = (cx: number, by: number, i: number) => {
    const ph = (frame + i) % 4;
    const sway = ph === 1 ? 1 : ph === 3 ? -1 : 0;
    px(g, cx - 4, by, P.t[0], 9, 2);
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.3 + sway * 0.1;
      const len = 10 - Math.abs(k) - (k === 0 ? 0 : 1);
      for (let j = 0; j <= len; j++) {
        const x = cx + Math.round(Math.sin(a) * j * 0.9);
        const y = by - j;
        const c = j >= len - 1 ? 4 : j > len / 2 ? 3 : 2;
        px(g, x, y, P.t[k > 1 ? Math.max(1, c - 1) : c]);
        if (j < len - 1) px(g, x + 1, y, P.t[k >= 0 ? 1 : 2]);
      }
    }
  };
  const spots: [number, number][] = [[6, 11], [18, 11], [0, 23], [12, 23], [24, 23]];
  spots.forEach(([x, y], i) => clump(x, y, i));
}

function path(g: G, seed: number): void {
  textured(g, P.d, 2, seed, 0.3, -0.35);
  for (let i = 0; i < 4; i++) {
    const x = 2 + Math.floor(hash(seed, i, 3) * 19);
    const y = 2 + Math.floor(hash(seed, i, 5) * 19);
    px(g, x, y, P.d[4]); px(g, x + 1, y, P.d[3]);
    px(g, x, y + 1, P.d[0]); px(g, x + 1, y + 1, P.d[0]);
  }
  for (let i = 0; i < 12; i++) {
    px(g, Math.floor(hash(seed, i, 7) * 24), Math.floor(hash(seed, i, 9) * 24), hash(seed, i, 1) < 0.5 ? P.d[1] : P.d[3]);
  }
}

function water(g: G, frame: number): void {
  textured(g, P.w, 2, 31, 0.45, -0.45, frame * 6);
  const glints: [number, number][] = [[3, 4], [14, 9], [7, 16], [18, 20], [21, 2]];
  glints.forEach(([x0, y], i) => {
    if ((frame + i) % 4 === 3) return;
    const x = (x0 + frame * 2) % 24;
    px(g, x, y, P.w[4]); px(g, (x + 1) % 24, y, P.w[4]); px(g, (x + 2) % 24, y, P.w[3]);
    px(g, (x + 1) % 24, y + 1, P.w[1]);
  });
}

function shadow(g: G, cx: number, cy: number, rx: number, ry: number, a = 0.28): void {
  g.fillStyle = `rgba(16,40,24,${a})`;
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  g.fill();
}

function forestFloor(g: G): void {
  textured(g, P.g, 1, 41, 0.4, -0.2);
  shadow(g, 12, 21, 11, 4, 0.35);
}

function sign(g: G): void {
  grass(g, 9, 1);
  shadow(g, 12, 21, 9, 3);
  const k = P.wood;
  px(g, 10, 13, k[0], 4, 10); px(g, 11, 13, k[2], 2, 9);
  px(g, 2, 3, k[0], 20, 12);
  px(g, 3, 4, k[3], 18, 10);
  px(g, 3, 4, k[4], 18, 1);
  px(g, 3, 13, k[2], 18, 1);
  px(g, 5, 7, k[1], 12, 1); px(g, 5, 10, k[1], 9, 1);
  px(g, 4, 5, k[1]); px(g, 19, 5, k[1]);
}

function rock(g: G): void {
  grass(g, 11, 1);
  shadow(g, 12, 20, 11, 4, 0.32);
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const dx = (x - 12) / 10;
      const dy = (y - 14) / 8;
      const bump = (x - 7) * (x - 7) / 25 + (y - 10) * (y - 10) / 16 < 1;
      if (dx * dx + dy * dy > 1 && !bump) continue;
      const l = -(dx * 0.65 + dy * 0.75) + (hash(x, y, 4) - 0.5) * 0.3;
      const c = l > 0.6 ? 4 : l > 0.2 ? 3 : l > -0.25 ? 2 : 1;
      px(g, x, y, P.r[c]);
    }
  }
  // 輪郭
  const inside = (x: number, y: number) => {
    const dx = (x - 12) / 10; const dy = (y - 14) / 8;
    return dx * dx + dy * dy <= 1 || (x - 7) * (x - 7) / 25 + (y - 10) * (y - 10) / 16 < 1;
  };
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      if (inside(x, y) && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1))) px(g, x, y, P.r[0]);
    }
  }
  px(g, 13, 12, P.r[1], 1, 3); px(g, 14, 15, P.r[1], 2, 1); // ひび
  px(g, 6, 7, P.l[4], 3, 1); px(g, 5, 8, P.l[3], 2, 1); // 苔
}

/** 全タイルを ANIM_FRAMES コマ分描いたシート（横に TILE ずつ並ぶ） */
export function buildTileset(): HTMLCanvasElement[] {
  const frames: HTMLCanvasElement[] = [];
  for (let frame = 0; frame < ANIM_FRAMES; frame++) {
    const c = document.createElement('canvas');
    c.width = TILE * SHEET_COLS;
    c.height = TILE;
    const g = c.getContext('2d')!;
    const at = (col: number, fn: () => void) => {
      g.save();
      g.translate(col * TILE, 0);
      g.beginPath(); g.rect(0, 0, TILE, TILE); g.clip();
      fn();
      g.restore();
    };
    at(T.GRASS, () => grass(g, 1, 2));
    at(T.GRASS2, () => grass(g, 2, 6));
    at(T.FLOWERS, () => flowers(g, frame));
    at(T.TALL, () => tall(g, frame));
    at(T.PATH, () => path(g, 42));
    at(T.WATER, () => water(g, frame));
    at(T.TREE, () => forestFloor(g));
    at(T.FENCE, () => grass(g, 5, 1));
    at(T.SIGN, () => sign(g));
    at(T.ROCK, () => rock(g));
    at(T.RUIN, () => { grass(g, 13, 1); shadow(g, 12, 21, 11, 4, 0.32); });
    at(11, () => grass(g, 3, 3));
    at(12, () => grass(g, 4, 1));
    at(13, () => grass(g, 6, 4));
    at(14, () => path(g, 43));
    frames.push(c);
  }
  return frames;
}

/** タイルの種類と位置から、シートのどの列を使うか */
export function tileColumn(id: number, tx: number, ty: number): number {
  if (id === T.GRASS) return GRASS_COLS[Math.floor(hash(tx, ty, 77) * GRASS_COLS.length)];
  if (id === T.PATH) return PATH_COLS[Math.floor(hash(tx, ty, 78) * PATH_COLS.length)];
  return id;
}

export interface Around { u: number; d: number; l: number; r: number; ul: number; ur: number; dl: number; dr: number }

/** 道と水辺の縁取り、柵のつながり（隣のタイルを見て描き足す） */
export function drawEdges(g: G, id: number, sx: number, sy: number, tx: number, ty: number, n: Around, frame: number): void {
  if (id === T.PATH) pathEdges(g, sx, sy, tx, ty, n);
  else if (id === T.WATER) waterEdges(g, sx, sy, tx, ty, n, frame);
  else if (id === T.FENCE) fenceOverlay(g, sx, sy, n.l === T.FENCE, n.r === T.FENCE);
}

/** 草が道にかぶさる縁。深さは世界座標から決めるので、タイルをまたいでもつながる */
function pathEdges(g: G, sx: number, sy: number, tx: number, ty: number, n: Around): void {
  const other = (t: number) => t !== T.PATH;
  const depth = (k: number, line: number) => 2 + Math.floor(hash(k, line, 61) * 2.99);
  const wx = tx * TILE;
  const wy = ty * TILE;
  if (other(n.u)) {
    for (let x = 0; x < TILE; x++) {
      const d = depth(wx + x, wy);
      px(g, sx + x, sy, P.g[2], 1, d - 1); px(g, sx + x, sy + d - 1, P.g[3]); px(g, sx + x, sy + d, P.d[1]);
    }
  }
  if (other(n.d)) {
    for (let x = 0; x < TILE; x++) {
      const d = depth(wx + x, wy + TILE);
      px(g, sx + x, sy + TILE - d, P.g[3]); px(g, sx + x, sy + TILE - d + 1, P.g[2], 1, d - 1);
    }
  }
  if (other(n.l)) {
    for (let y = 0; y < TILE; y++) {
      const d = depth(wy + y, wx + 7);
      px(g, sx, sy + y, P.g[2], d - 1, 1); px(g, sx + d - 1, sy + y, P.g[3]); px(g, sx + d, sy + y, P.d[1]);
    }
  }
  if (other(n.r)) {
    for (let y = 0; y < TILE; y++) {
      const d = depth(wy + y, wx + TILE + 7);
      px(g, sx + TILE - d, sy + y, P.g[3]); px(g, sx + TILE - d + 1, sy + y, P.g[2], d - 1, 1);
    }
  }
  // 内側の角（縦横は道、斜めだけ草）に小さな草のかたまり
  const blob = (cx: number, cy: number, fx: number, fy: number) => {
    for (const [ax, ay] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]]) px(g, cx + ax * fx, cy + ay * fy, P.g[2]);
    px(g, cx + 3 * fx, cy, P.g[3]); px(g, cx + 2 * fx, cy + fy, P.g[3]); px(g, cx, cy + 3 * fy, P.g[3]);
  };
  if (!other(n.u) && !other(n.l) && other(n.ul)) blob(sx, sy, 1, 1);
  if (!other(n.u) && !other(n.r) && other(n.ur)) blob(sx + TILE - 1, sy, -1, 1);
  if (!other(n.d) && !other(n.l) && other(n.dl)) blob(sx, sy + TILE - 1, 1, -1);
  if (!other(n.d) && !other(n.r) && other(n.dr)) blob(sx + TILE - 1, sy + TILE - 1, -1, -1);
}

function waterEdges(g: G, sx: number, sy: number, tx: number, ty: number, n: Around, frame: number): void {
  const land = (t: number) => t !== T.WATER;
  const foam = (x: number, y: number, k: number) => { if ((k + frame) % 4 !== 0) px(g, x, y, P.w[4]); };
  if (land(n.u)) {
    // 岸の草がかぶさり、その下の水面に影が落ちる
    for (let x = 0; x < TILE; x++) {
      const d = 2 + Math.floor(hash(tx * TILE + x, ty, 63) * 2);
      px(g, sx + x, sy, P.g[2], 1, d); px(g, sx + x, sy + d, P.g[0]);
      px(g, sx + x, sy + d + 1, P.w[0], 1, 2);
      if (bayer(x, d + 3) < 0.5) px(g, sx + x, sy + d + 3, P.w[1]);
    }
  }
  if (land(n.d)) {
    for (let x = 0; x < TILE; x++) {
      px(g, sx + x, sy + TILE - 4, P.w[3]);
      foam(sx + x, sy + TILE - 3, x + tx * 3);
      px(g, sx + x, sy + TILE - 2, P.g[3]); px(g, sx + x, sy + TILE - 1, P.g[2]);
    }
  }
  if (land(n.l)) {
    for (let y = 0; y < TILE; y++) {
      px(g, sx, sy + y, P.g[2], 2, 1); px(g, sx + 2, sy + y, P.g[0]);
      px(g, sx + 3, sy + y, P.w[3]);
      foam(sx + 4, sy + y, y + ty * 3);
    }
  }
  if (land(n.r)) {
    for (let y = 0; y < TILE; y++) {
      px(g, sx + TILE - 2, sy + y, P.g[2], 2, 1); px(g, sx + TILE - 3, sy + y, P.g[3]);
      px(g, sx + TILE - 4, sy + y, P.w[3]);
      foam(sx + TILE - 5, sy + y, y + ty * 3 + 1);
    }
  }
  // 外側の角は丸める
  const corner = (cx: number, cy: number, fx: number, fy: number) => {
    const R = 9;
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
      const d = Math.hypot(R - 0.5 - i, R - 0.5 - j);
      if (d > R - 0.5) px(g, cx + i * fx, cy + j * fy, P.g[2]);
      else if (d > R - 1.6) px(g, cx + i * fx, cy + j * fy, P.g[0]);
      else if (d > R - 2.8) px(g, cx + i * fx, cy + j * fy, P.w[3]);
    }
  };
  if (land(n.u) && land(n.l)) corner(sx, sy, 1, 1);
  if (land(n.u) && land(n.r)) corner(sx + TILE - 1, sy, -1, 1);
  if (land(n.d) && land(n.l)) corner(sx, sy + TILE - 1, 1, -1);
  if (land(n.d) && land(n.r)) corner(sx + TILE - 1, sy + TILE - 1, -1, -1);
  if (!land(n.u) && !land(n.l) && land(n.ul)) { px(g, sx, sy, P.g[2], 3, 2); px(g, sx, sy + 2, P.g[0], 2, 1); }
  if (!land(n.u) && !land(n.r) && land(n.ur)) { px(g, sx + TILE - 3, sy, P.g[2], 3, 2); px(g, sx + TILE - 2, sy + 2, P.g[0], 2, 1); }
}

function fenceOverlay(g: G, sx: number, sy: number, left: boolean, right: boolean): void {
  const k = P.wood;
  const x0 = left ? 0 : 9;
  const x1 = right ? TILE : 15;
  // 横木の影
  g.fillStyle = 'rgba(16,40,24,0.25)';
  g.fillRect(sx + x0, sy + 17, x1 - x0, 2);
  for (const ry of [7, 13]) {
    px(g, sx + x0, sy + ry - 1, k[0], x1 - x0, 4);
    px(g, sx + x0, sy + ry, k[4], x1 - x0, 1);
    px(g, sx + x0, sy + ry + 1, k[3], x1 - x0, 1);
  }
  // 支柱
  px(g, sx + 9, sy + 3, k[0], 6, 18);
  px(g, sx + 10, sy + 4, k[4], 1, 16);
  px(g, sx + 11, sy + 4, k[3], 2, 16);
  px(g, sx + 13, sy + 4, k[2], 1, 16);
  px(g, sx + 10, sy + 3, k[4], 4, 1);
  g.fillStyle = 'rgba(16,40,24,0.25)';
  g.fillRect(sx + 9, sy + 21, 7, 2);
}

/** 草むらの手前側（キャラクターの足元に重ねて描く部分） */
export const TALL_FRONT_Y = 12;
export function drawTallGrassFront(g: G, tileset: HTMLCanvasElement, x: number, y: number): void {
  g.drawImage(tileset, T.TALL * TILE, TALL_FRONT_Y, TILE, TILE - TALL_FRONT_Y, x, y + TALL_FRONT_Y, TILE, TILE - TALL_FRONT_Y);
}

// ---------------------------------------------------------------- 大きな物体

function makeCanvas(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** 木（32x40）。タイルの左上から (-4, -16) の位置に描く */
export const TREE_OFF = { x: -4, y: -16 };
export function buildTree(): HTMLCanvasElement {
  const [c, g] = makeCanvas(32, 40);
  const b = P.bark;
  // 幹と根元
  px(g, 12, 26, b[0], 8, 12);
  px(g, 13, 26, b[3], 1, 11); px(g, 14, 26, b[2], 3, 11); px(g, 17, 26, b[1], 2, 11);
  px(g, 10, 36, b[0], 12, 2); px(g, 11, 36, b[2], 4, 1); px(g, 17, 36, b[1], 4, 1);
  // 樹冠: 葉のかたまり（上から順に重ね、下のものほど手前）
  const cl: [number, number, number][] = [[16, 7, 7], [10, 11, 7], [22, 11, 7], [16, 15, 10], [8, 19, 7], [24, 19, 7], [16, 22, 9]];
  const idx = new Int8Array(32 * 40).fill(-1);
  cl.forEach(([cx, cy, r], i) => {
    for (let y = 0; y < 40; y++) for (let x = 0; x < 32; x++) {
      const rr = r + (hash(x, y, i) - 0.5) * 1.6;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= rr * rr) idx[y * 32 + x] = i;
    }
  });
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= 32 || y >= 40 ? -1 : idx[y * 32 + x]);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 32; x++) {
    const i = at(x, y);
    if (i < 0) continue;
    const [cx, cy, r] = cl[i];
    const dx = (x - cx) / r;
    const dy = (y - cy) / r;
    const l = -(dx * 0.6 + dy * 0.8) + (hash(x, y, 9) - 0.5) * 0.35 - (y - 4) / 80;
    const lv = l > 0.55 ? 5 : l > 0.2 ? 4 : l > -0.15 ? 3 : l > -0.5 ? 2 : 1;
    const frac = l * 3 - Math.floor(l * 3);
    let col = lv;
    if (lv < 5 && frac > 0.75 && bayer(x, y) < 0.5) col = lv + 1;
    // 手前のかたまりのすぐ上は影になる
    const below = at(x, y + 1);
    if (below > i) col = 1;
    if (at(x - 1, y) < 0 || at(x + 1, y) < 0 || at(x, y - 1) < 0 || below < 0) col = 0;
    px(g, x, y, P.l[col]);
  }
  return c;
}

/** 遺跡の柱（24x42）。タイルの左上から (0, -18) の位置に描く */
export const PILLAR_OFF = { x: 0, y: -18 };
export function buildPillar(frame: number): HTMLCanvasElement {
  const [c, g] = makeCanvas(24, 42);
  const s = P.stone;
  // 台座
  px(g, 2, 34, s[0], 20, 8); px(g, 3, 35, s[3], 18, 2); px(g, 3, 37, s[2], 18, 4); px(g, 3, 40, s[1], 18, 1);
  // 柱身
  px(g, 5, 6, s[0], 14, 29);
  px(g, 6, 6, s[4], 2, 28); px(g, 8, 6, s[3], 6, 28); px(g, 14, 6, s[2], 3, 28); px(g, 17, 6, s[1], 1, 28);
  for (const y of [13, 22]) px(g, 6, y, s[1], 12, 1); // 石の継ぎ目
  // 柱頭
  px(g, 3, 0, s[0], 18, 7); px(g, 4, 1, s[4], 16, 2); px(g, 4, 3, s[2], 16, 3);
  // ひびと苔
  px(g, 15, 9, s[0], 1, 3); px(g, 14, 12, s[0], 1, 2); px(g, 7, 26, s[1], 1, 4);
  px(g, 4, 0, P.l[4], 5, 1); px(g, 5, 1, P.l[3], 3, 1); px(g, 16, 33, P.l[3], 4, 1); px(g, 3, 34, P.l[4], 3, 1);
  // 光る紋様（ゆっくり明滅）
  const glow = P.rune[[0, 1, 2, 1][frame % 4]];
  px(g, 10, 9, glow, 4, 1); px(g, 11, 10, glow, 2, 3); px(g, 9, 14, glow, 6, 1);
  px(g, 10, 17, glow, 1, 3); px(g, 13, 17, glow, 1, 3); px(g, 10, 20, glow, 4, 1);
  px(g, 11, 25, glow, 2, 2); px(g, 9, 28, glow, 6, 1);
  return c;
}

function mix(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  const r = f(n >> 16), gg = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1)}`;
}

/** 家（4x3 タイル＝96x72）。屋根のはみ出しと煙突を含めて 104x90 の絵にし、(-4, -14) の位置に描く */
export const HOUSE_OFF = { x: -4, y: -14 };
const houseCache = new Map<string, HTMLCanvasElement>();
export function buildHouse(roof: string, door: number): HTMLCanvasElement {
  const key = `${roof}/${door}`;
  const hit = houseCache.get(key);
  if (hit) return hit;
  const [c, g] = makeCanvas(104, 90);
  const ox = 4;
  const oy = 14;
  const line = '#3a2a22';
  const rf = [mix(roof, -0.45), mix(roof, -0.25), roof, mix(roof, 0.18), mix(roof, 0.38)];
  // 煙突（屋根の奥）
  px(g, 70, 0, line, 12, 22); px(g, 71, 1, '#c26a4a', 10, 20); px(g, 71, 1, '#d88a64', 10, 2);
  for (let y = 5; y < 21; y += 4) px(g, 71, y, '#9a4a34', 10, 1);
  // 屋根（瓦の段）
  const top = oy - 6;
  const bot = oy + 44;
  px(g, 0, top, line, 104, bot - top + 2);
  for (let y = top + 1; y < bot; y++) {
    const band = Math.floor((y - top - 1) / 5);
    const yy = (y - top - 1) % 5;
    const tone = y < top + 12 ? 3 : y < top + 30 ? 2 : 2;
    for (let x = 1; x < 103; x++) {
      let col = yy === 4 ? 0 : yy === 0 ? tone + 1 : tone;
      if (yy > 0 && yy < 4 && (x + (band % 2) * 4) % 8 === 0) col = 1;
      if (x < 3 && yy !== 4) col = Math.min(4, col + 1);
      px(g, x, y, rf[col]);
    }
  }
  px(g, 1, top + 1, rf[4], 102, 2); // 棟
  // 壁
  const wallTop = oy + 45;
  const wallBot = oy + 72;
  px(g, ox, wallTop, line, 96, wallBot - wallTop);
  px(g, ox + 1, wallTop, '#f3e8d0', 94, wallBot - wallTop - 1);
  px(g, ox + 1, wallTop, '#d6c5a2', 94, 3); // 軒下の影
  px(g, ox + 1, wallTop + 3, '#8a5d36', 94, 2); // 梁
  px(g, ox + 1, wallTop, '#8a5d36', 3, wallBot - wallTop - 1); px(g, ox + 92, wallTop, '#7a4f2c', 3, wallBot - wallTop - 1);
  px(g, ox + 1, wallBot - 6, '#b6ac96', 94, 5); // 土台の石
  for (let x = ox + 4; x < ox + 94; x += 8) px(g, x, wallBot - 6, '#968c78', 1, 5);
  px(g, ox + 1, wallBot - 4, '#968c78', 94, 1);
  // 窓と扉
  for (let col = 0; col < 4; col++) {
    const cx = ox + col * 24;
    if (col === door) {
      const dx = cx + 5;
      const dy = wallTop + 5;
      px(g, dx - 1, dy - 1, line, 16, wallBot - dy + 1);
      px(g, dx, dy, '#9a6a3c', 14, wallBot - dy);
      px(g, dx, dy, '#b4824c', 14, 1);
      px(g, dx + 2, dy + 3, '#7e5530', 4, 7); px(g, dx + 8, dy + 3, '#7e5530', 4, 7);
      px(g, dx + 2, dy + 12, '#7e5530', 4, 6); px(g, dx + 8, dy + 12, '#7e5530', 4, 6);
      px(g, dx + 11, dy + 11, '#f8d848', 2, 2);
    } else {
      const wx = cx + 5;
      const wy = wallTop + 8;
      px(g, wx - 1, wy - 1, '#6b4a2c', 16, 13);
      px(g, wx, wy, '#a6d6f6', 14, 11);
      px(g, wx, wy, '#d8f0ff', 5, 2); px(g, wx, wy + 2, '#d8f0ff', 2, 2); px(g, wx + 9, wy + 7, '#c8e8fc', 3, 1);
      px(g, wx + 6, wy, '#6b4a2c', 2, 11); px(g, wx, wy + 5, '#6b4a2c', 14, 1);
      px(g, wx - 2, wy + 11, '#d8c8a8', 18, 2); // 窓台
      // 花箱
      px(g, wx - 1, wy + 13, '#8a5d36', 16, 3);
      for (let i = 0; i < 5; i++) px(g, wx + i * 3, wy + 12, i % 2 ? '#f8d84e' : '#f28aa8', 2, 1);
    }
  }
  houseCache.set(key, c);
  return c;
}

/** 足元の影（キャラクターや物の下に置く） */
export function drawShadow(g: G, cx: number, cy: number, rx: number, ry: number, a = 0.22): void {
  shadow(g, cx, cy, rx, ry, a);
}
