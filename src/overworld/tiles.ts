/**
 * フィールドのタイルをコードで描く（16x16）。地面は継ぎ目がないことが重要なので AI 生成ではなくコードで作る。
 */
export const TILE = 16;

export const T = {
  GRASS: 0, GRASS2: 1, FLOWERS: 2, TALL: 3, PATH: 4, WATER: 5, TREE: 6, FENCE: 7, SIGN: 8, ROCK: 9, RUIN: 10,
} as const;
export type TileId = (typeof T)[keyof typeof T];

export const SOLID = new Set<number>([T.WATER, T.TREE, T.FENCE, T.SIGN, T.ROCK, T.RUIN]);

const C = {
  grass: '#7ccf6a', grassL: '#9ee08a', grassD: '#5bae50',
  tall: '#4fa548', tallD: '#357a34', tallL: '#86d470',
  path: '#e8d39a', pathD: '#d2b878', pathL: '#f6e6b8', pebble: '#c3a368',
  water: '#5aa8f0', waterD: '#3f86d8', waterL: '#9ad0ff', foam: '#e6f4ff',
  canopy: '#3f9c4c', canopyD: '#2b7a3a', canopyL: '#6cc66a', treeLine: '#1d4f2a', trunk: '#8a5a34', trunkD: '#5e3a20',
  wood: '#d9a866', woodD: '#9a6a3a', woodLine: '#5a3a1e',
  rock: '#a8a8b0', rockD: '#78788a', rockL: '#d0d0d8', rockLine: '#4a4a58',
  ruin: '#cfc6ac', ruinD: '#968c74', ruinL: '#e8e2cc', rune: '#5fe0e8',
  flowerR: '#f06070', flowerY: '#f8d848', flowerW: '#f8f8f8',
};

type G = CanvasRenderingContext2D;

function rnd(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function px(g: G, x: number, y: number, c: string, w = 1, h = 1): void {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function grass(g: G, seed: number, tufts: boolean): void {
  px(g, 0, 0, C.grass, 16, 16);
  const r = rnd(seed);
  for (let i = 0; i < 10; i++) px(g, Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? C.grassL : C.grassD);
  if (tufts) {
    for (const [x, y] of [[3, 5], [10, 11]]) {
      px(g, x, y, C.grassD); px(g, x + 2, y, C.grassD); px(g, x + 1, y - 1, C.grassD);
      px(g, x + 1, y, C.grassL);
    }
  }
}

function flowers(g: G, frame: number): void {
  grass(g, 7, false);
  const spots: [number, number, string][] = [[3, 3, C.flowerR], [11, 5, C.flowerY], [6, 10, C.flowerW], [13, 12, C.flowerR]];
  for (const [x, y, c] of spots) {
    const dx = frame ? 1 : 0;
    px(g, x - 1 + dx, y, c); px(g, x + 1 + dx, y, c); px(g, x + dx, y - 1, c); px(g, x + dx, y + 1, c);
    px(g, x + dx, y, '#f8f0a0');
    px(g, x, y + 2, C.grassD);
  }
}

function tall(g: G, frame: number): void {
  px(g, 0, 0, C.tall, 16, 16);
  const blade = (x: number, y: number, h: number) => {
    const sway = frame && h > 5 ? 1 : 0;
    for (let i = 0; i < h; i++) px(g, x + (i < h / 2 ? sway : 0), y + i, i < 2 ? C.tallL : C.tallD);
  };
  for (const [x, y] of [[1, 2], [5, 0], [9, 2], [13, 0], [3, 8], [7, 6], [11, 8], [15, 6]]) {
    blade(x, y, 7); blade(x + 1, y + 1, 6);
  }
  px(g, 0, 15, C.tallD, 16, 1);
}

function path(g: G): void {
  px(g, 0, 0, C.path, 16, 16);
  const r = rnd(42);
  for (let i = 0; i < 9; i++) px(g, Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? C.pathD : C.pathL);
  px(g, 4, 10, C.pebble); px(g, 11, 3, C.pebble);
}

function water(g: G, frame: number): void {
  px(g, 0, 0, C.water, 16, 16);
  const off = frame * 4;
  for (const [x, y] of [[2, 3], [9, 7], [4, 12], [12, 13]]) {
    px(g, (x + off) % 16, y, C.waterL, 4, 1);
    px(g, (x + off + 1) % 16, y + 1, C.waterD, 3, 1);
  }
}

function tree(g: G): void {
  grass(g, 3, false);
  // 幹
  px(g, 6, 11, C.trunkD, 4, 4); px(g, 7, 11, C.trunk, 2, 4);
  // 丸い樹冠（輪郭→影→本体→ハイライト）
  const circle = (cx: number, cy: number, r: number, c: string) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) px(g, cx + x, cy + y, c);
  };
  circle(7.5, 6.5, 7, C.treeLine);
  circle(7.5, 6.5, 6, C.canopyD);
  circle(7, 6, 5, C.canopy);
  circle(5.5, 4.5, 2, C.canopyL);
  px(g, 10, 8, C.canopyD, 2, 1); px(g, 4, 9, C.canopyD, 2, 1);
  px(g, 0, 15, C.grassD, 16, 1);
}

function fence(g: G): void {
  grass(g, 5, false);
  px(g, 0, 6, C.woodLine, 16, 6);
  px(g, 0, 7, C.wood, 16, 1); px(g, 0, 10, C.wood, 16, 1);
  px(g, 0, 8, C.woodD, 16, 2);
  for (const x of [2, 12]) { px(g, x, 3, C.woodLine, 3, 11); px(g, x + 1, 4, C.wood, 1, 9); }
}

function sign(g: G): void {
  grass(g, 9, false);
  px(g, 7, 9, C.woodLine, 2, 6);
  px(g, 2, 2, C.woodLine, 12, 9);
  px(g, 3, 3, C.wood, 10, 7);
  px(g, 4, 5, C.woodD, 8, 1); px(g, 4, 7, C.woodD, 6, 1);
}

function rock(g: G): void {
  grass(g, 11, false);
  px(g, 3, 5, C.rockLine, 10, 9); px(g, 2, 7, C.rockLine, 12, 6);
  px(g, 4, 6, C.rock, 8, 7); px(g, 3, 8, C.rock, 10, 4);
  px(g, 5, 7, C.rockL, 3, 2); px(g, 8, 11, C.rockD, 4, 1);
}

function ruin(g: G, frame: number): void {
  grass(g, 13, false);
  px(g, 4, 0, C.ruinD, 8, 15);
  px(g, 5, 1, C.ruin, 6, 13);
  px(g, 5, 1, C.ruinL, 2, 13);
  px(g, 3, 13, C.ruinD, 10, 3);
  const glow = frame ? C.rune : '#3aa8b8';
  px(g, 7, 4, glow, 2, 1); px(g, 8, 5, glow, 1, 2); px(g, 7, 7, glow, 2, 1); px(g, 7, 9, glow, 1, 2);
}

/** 全タイルを 2 フレーム分（揺れ・水面などのアニメ用）描いたシート */
export function buildTileset(): HTMLCanvasElement[] {
  const ids = Object.values(T) as number[];
  return [0, 1].map((frame) => {
    const c = document.createElement('canvas');
    c.width = TILE * ids.length;
    c.height = TILE;
    const g = c.getContext('2d')!;
    for (const id of ids) {
      g.save();
      g.translate(id * TILE, 0);
      g.beginPath(); g.rect(0, 0, TILE, TILE); g.clip();
      switch (id) {
        case T.GRASS: grass(g, 1, false); break;
        case T.GRASS2: grass(g, 2, true); break;
        case T.FLOWERS: flowers(g, frame); break;
        case T.TALL: tall(g, frame); break;
        case T.PATH: path(g); break;
        case T.WATER: water(g, frame); break;
        case T.TREE: tree(g); break;
        case T.FENCE: fence(g); break;
        case T.SIGN: sign(g); break;
        case T.ROCK: rock(g); break;
        case T.RUIN: ruin(g, frame); break;
      }
      g.restore();
    }
    return c;
  });
}

/** 水辺・道の縁取り（隣が違う地形のときに境界線を描く） */
export function drawEdges(g: G, id: number, x: number, y: number, n: { up: number; down: number; left: number; right: number }): void {
  if (id === T.WATER) {
    const land = (t: number) => t !== T.WATER;
    g.fillStyle = C.foam;
    if (land(n.up)) g.fillRect(x, y, 16, 2);
    if (land(n.left)) g.fillRect(x, y, 2, 16);
    if (land(n.right)) g.fillRect(x + 14, y, 2, 16);
    g.fillStyle = C.waterD;
    if (land(n.down)) g.fillRect(x, y + 14, 16, 2);
  } else if (id === T.PATH) {
    const other = (t: number) => t !== T.PATH;
    g.fillStyle = C.pathD;
    if (other(n.up)) g.fillRect(x, y, 16, 1);
    if (other(n.down)) g.fillRect(x, y + 15, 16, 1);
    if (other(n.left)) g.fillRect(x, y, 1, 16);
    if (other(n.right)) g.fillRect(x + 15, y, 1, 16);
  }
}

/** 草むらの手前側（キャラクターの足元に重ねて描く部分） */
export function drawTallGrassFront(g: G, tileset: HTMLCanvasElement, x: number, y: number): void {
  g.drawImage(tileset, T.TALL * TILE, 9, TILE, 7, x, y + 9, TILE, 7);
}

/** 家（4x3 タイル）。door は扉の列（0〜3） */
export function drawHouse(g: G, x: number, y: number, roof: string, roofD: string, door = 1): void {
  const line = '#4a3426';
  // 屋根
  g.fillStyle = line; g.fillRect(x - 2, y + 2, 68, 30);
  g.fillStyle = roofD; g.fillRect(x - 1, y + 3, 66, 28);
  g.fillStyle = roof;
  for (let i = 0; i < 6; i++) g.fillRect(x, y + 4 + i * 4, 64, 3);
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x, y + 4, 64, 1);
  // 煙突
  g.fillStyle = line; g.fillRect(x + 46, y - 4, 10, 10);
  g.fillStyle = '#b8b0a0'; g.fillRect(x + 47, y - 3, 8, 8);
  // 壁
  g.fillStyle = line; g.fillRect(x, y + 31, 64, 17);
  g.fillStyle = '#f4e6c8'; g.fillRect(x + 1, y + 32, 62, 15);
  g.fillStyle = '#cdb58e'; g.fillRect(x + 1, y + 45, 62, 2);
  // 扉
  const dx = x + door * 16;
  g.fillStyle = line; g.fillRect(dx + 3, y + 33, 10, 15);
  g.fillStyle = '#8a5a34'; g.fillRect(dx + 4, y + 34, 8, 14);
  g.fillStyle = '#f8d848'; g.fillRect(dx + 10, y + 41, 1, 2);
  // 窓
  for (const col of [0, 1, 2, 3]) {
    if (col === door) continue;
    const wx = x + col * 16 + 3;
    g.fillStyle = line; g.fillRect(wx, y + 35, 10, 8);
    g.fillStyle = '#9fd4f8'; g.fillRect(wx + 1, y + 36, 8, 6);
    g.fillStyle = '#e6f4ff'; g.fillRect(wx + 1, y + 36, 3, 2);
  }
}
