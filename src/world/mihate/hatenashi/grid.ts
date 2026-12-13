/**
 * 広い マップの 地形を コードで 描く 道具（ハテナシの はら など）。
 * 1 文字 1 マス（overworld/tiles.ts の CHARS）。乱数は 座標から きまる（毎回 おなじ 形）。
 */

/** 座標から きまる 0〜1 */
export function noise(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** なめらかな ゆらぎ（格子 size の 点を まぜる。0〜1） */
export function smooth(x: number, y: number, size: number, seed = 0): number {
  const gx = Math.floor(x / size);
  const gy = Math.floor(y / size);
  const fx = (x / size) - gx;
  const fy = (y / size) - gy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = noise(gx, gy, seed);
  const b = noise(gx + 1, gy, seed);
  const c = noise(gx, gy + 1, seed);
  const d = noise(gx + 1, gy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export class Grid {
  readonly cells: string[][];
  constructor(readonly w: number, readonly h: number, fill = '.') {
    this.cells = Array.from({ length: h }, () => Array.from({ length: w }, () => fill));
  }

  get(x: number, y: number): string {
    return this.cells[y]?.[x] ?? ' ';
  }

  set(x: number, y: number, c: string): this {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y][x] = c;
    return this;
  }

  /** 四角を ぬる（only が あれば その 文字の マスだけ） */
  rect(x: number, y: number, w: number, h: number, c: string, only?: string): this {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!only || only.includes(this.get(i, j))) this.set(i, j, c);
    return this;
  }

  /** 四角の ふち */
  frame(x: number, y: number, w: number, h: number, c: string): this {
    for (let i = x; i < x + w; i++) { this.set(i, y, c); this.set(i, y + h - 1, c); }
    for (let j = y; j < y + h; j++) { this.set(x, j, c); this.set(x + w - 1, j, c); }
    return this;
  }

  /** だ円を ぬる */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string, only?: string): this {
    for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
      for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
        const dx = (i - cx) / rx;
        const dy = (j - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!only || only.includes(this.get(i, j)))) this.set(i, j, c);
      }
    }
    return this;
  }

  /** 道（点を つないで、たて・よこに 歩く 線。太さ width） */
  path(points: [number, number][], c: string, width = 1, only?: string): this {
    for (let k = 1; k < points.length; k++) {
      let [x, y] = points[k - 1];
      const [tx, ty] = points[k];
      const put = () => this.rect(x, y, width, width, c, only);
      put();
      while (x !== tx || y !== ty) {
        // ななめは 階段に（よこ と たてを こうごに）
        if (x !== tx && (y === ty || Math.abs(tx - x) >= Math.abs(ty - y))) x += Math.sign(tx - x);
        else y += Math.sign(ty - y);
        put();
      }
    }
    return this;
  }

  /** f(x, y) が true の マスを c に（only の 文字の マスだけ） */
  paint(c: string, f: (x: number, y: number) => boolean, only?: string): this {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if ((!only || only.includes(this.get(x, y))) && f(x, y)) this.set(x, y, c);
    return this;
  }

  /** 文字列の 小さな 図を (x, y) に はる（' ' は そのまま） */
  stamp(x: number, y: number, rows: string[]): this {
    rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ' ') this.set(x + i, y + j, c); }));
    return this;
  }

  rows(): string[] {
    return this.cells.map((r) => r.join(''));
  }
}
