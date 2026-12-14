/**
 * 調査道具の 地形の 絵（コードで 描く ドット絵。地面の テクスチャは いまある 砂・雪・草・岩を そのまま 使う）:
 *  - 平らな もの（地面の 上・人の 下）: やわらかい すなの 波もよう、ふかい ゆきの ふきだまり、つたの かべ、のぼり場の 足場、
 *    とびだし台の 板、もぐれる ふちの うず
 *  - 立っている もの（足もとの y 順）: とげの しげみ、ひびの いわ、内側の 門、とびだし台の 吹き流し
 *  - 画面に かける もの: はじけとぶ 葉・いわの かけら・あわ、水の底の 青さと 光、滑空する 主人公
 * 絵は はじめて 使う ときに 作って とっておく。フィールドの 状態は さわらない（fieldTools.ts が もつ）。
 */
import { H, W } from '../engine/screen';
import type { Facing } from '../save/save';
import { gateAt, gateFlag } from '../game/tools';
import { type FieldArt, type Img, pixels, playerSheet, propImage, texture } from './art';
import type { FieldScene } from './field';
import { actorPos } from './fieldActor';
import type { Drawable } from './fieldSprites';
import { drawBoard, drawChar } from './fieldSprites';
import { isDiveSpot, terrainOpenAt, type TerrainFx } from './fieldTools';
import { type MapData, tileAt } from './map';
import { bayer, hash, T, TILE, valueNoise } from './tiles';
import { CHAR_H, CHAR_W, frameIndex } from './characters';

/** 平らな ものを 立っている ものより 先に 描く */
const FLAT = -1e7;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function px(g: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1): void {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}

/** 決まった 並びの 乱数 */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------ とげの しげみ
const bushCache = new Map<number, HTMLCanvasElement>();

/** とげの しげみ（ふつうの しげみの 絵を 濃い 緑に して、とげの ある つると 赤い 実を からめる）。32×32、足もとは 下の はし */
function thornBush(art: FieldArt, variant: number): HTMLCanvasElement {
  const hit = bushCache.get(variant);
  if (hit) return hit;
  const [c, g] = canvas(32, 34);
  // 影
  g.fillStyle = 'rgba(8,28,12,0.32)';
  for (let y = -4; y <= 4; y++) {
    const w = Math.round(15 * Math.sqrt(1 - (y * y) / 20));
    g.fillRect(17 - w, 30 + y * 0.6, w * 2, 1);
  }
  const r = rng(91 + variant * 7);
  const vines: [number, number][][] = [];
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1;
    const sx = 16 + side * (2 + r() * 5);
    const p0: [number, number] = [sx, 30];
    const p1: [number, number] = [16 + side * (10 + r() * 8), 4 + r() * 10];
    const p2: [number, number] = [16 + side * (6 + r() * 10), 12 + r() * 14];
    const pts: [number, number][] = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      const x = (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0];
      const y = (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1];
      pts.push([Math.round(x), Math.round(y)]);
    }
    vines.push(pts);
  }
  const drawVine = (pts: [number, number][]) => {
    for (const [x, y] of pts) px(g, x - 1, y - 1, '#2a120a', 3, 3);
    pts.forEach(([x, y], k) => {
      px(g, x, y, k % 7 < 4 ? '#8a3e2a' : '#9a4a30');
      if (k % 5 === 0) px(g, x, y - 1, '#c46a48');
    });
    // とげ（外がわに つきでる 白っぽい 先）
    for (let k = 4; k < pts.length - 2; k += 6) {
      const [x, y] = pts[k];
      const [nx, ny] = pts[k + 1];
      const dx = nx - x;
      const dy = ny - y;
      const ox = dy !== 0 ? Math.sign(dy) : 0;
      const oy = dx !== 0 ? -Math.sign(dx) : -1;
      px(g, x + ox, y + oy, '#5a2414');
      px(g, x + ox * 2, y + oy * 2, '#f0dcb0');
    }
  };
  // うしろの つる → しげみ → まえの つる
  drawVine(vines[0]);
  drawVine(vines[1]);
  const bush = art.props.bush;
  const d = pixels(bush);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i] * 0.5 + 6;
    d.data[i + 1] = d.data[i + 1] * 0.74 + 4;
    d.data[i + 2] = d.data[i + 2] * 0.62 + 18;
  }
  const [bc, bg] = canvas(bush.width, bush.height);
  bg.putImageData(d, 0, 0);
  if (variant % 2) { g.save(); g.translate(32, 0); g.scale(-1, 1); }
  g.drawImage(bc, 2, 31 - bush.height);
  if (variant % 2) g.restore();
  drawVine(vines[2]);
  drawVine(vines[3]);
  // 赤い 実
  for (let i = 0; i < 3; i++) {
    const x = 7 + Math.floor(r() * 18);
    const y = 11 + Math.floor(r() * 12);
    px(g, x - 1, y - 1, '#3a0a10', 4, 4);
    px(g, x, y, '#d83040', 2, 2);
    px(g, x, y, '#ff9aa0');
  }
  bushCache.set(variant, c);
  return c;
}

// ------------------------------------------------------------ ひびの いわ
let crackedCache: { src: Img; img: HTMLCanvasElement } | null = null;

/** ひびの いわ（大きな 岩の 絵に ひびを 入れる。岩の 絵が 読めたら 作りなおす） */
function crackedRock(art: FieldArt): HTMLCanvasElement {
  const src = propImage(art, 'boulder');
  if (crackedCache && crackedCache.src === src) return crackedCache.img;
  const d = pixels(src);
  const w = src.width;
  const h = src.height;
  const a = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < h ? d.data[(y * w + x) * 4 + 3] : 0);
  // 少し あたたかい 色（ふつうの 岩と みわける）
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = Math.min(255, d.data[i] * 1.06 + 6);
    d.data[i + 1] = d.data[i + 1] * 0.98;
    d.data[i + 2] = d.data[i + 2] * 0.88;
  }
  const crack = new Set<number>();
  const r = rng(7);
  const walk = (x: number, y: number, n: number, dx: number) => {
    for (let k = 0; k < n; k++) {
      if (a(x, y) > 200 && a(x - 2, y) > 200 && a(x + 2, y) > 200 && a(x, y + 2) > 200) crack.add(y * w + x);
      y += 1;
      x += r() < 0.45 ? dx : r() < 0.3 ? -dx : 0;
    }
    return [x, y];
  };
  const cx = Math.floor(w / 2) + 1;
  const [mx, my] = walk(cx - 2, Math.floor(h * 0.18), Math.floor(h * 0.42), 1);
  walk(mx, my, Math.floor(h * 0.3), -1);
  walk(cx - 3, Math.floor(h * 0.36), Math.floor(h * 0.25), -1);
  walk(mx + 1, my - 2, Math.floor(h * 0.22), 1);
  for (const i of crack) {
    const x = i % w;
    const y = Math.floor(i / w);
    const set = (xx: number, yy: number, c: [number, number, number]) => {
      if (a(xx, yy) < 200 || crack.has(yy * w + xx)) return;
      const j = (yy * w + xx) * 4;
      d.data[j] = c[0]; d.data[j + 1] = c[1]; d.data[j + 2] = c[2];
    };
    set(x + 1, y, [226, 214, 222]);
    set(x - 1, y, [96, 84, 92]);
  }
  for (const i of crack) {
    const j = i * 4;
    d.data[j] = 36; d.data[j + 1] = 28; d.data[j + 2] = 36;
  }
  const [c, g] = canvas(w, h + 2);
  g.putImageData(d, 0, 0);
  // 足もとの 小石
  for (const [x, y, col] of [[4, h - 2, '#8a8478'], [w - 7, h - 1, '#a8a090'], [9, h, '#6a6258'], [w - 12, h, '#8a8478']] as const) {
    px(g, x, y, '#3a342e', 3, 2);
    px(g, x, y, col, 2, 1);
  }
  crackedCache = { src, img: c };
  return c;
}

// ------------------------------------------------------------ つたの かべ
const rockTex: { data: ImageData | null; loading: boolean } = { data: null, loading: false };
const vineCache = new Map<string, HTMLCanvasElement>();

function isCliff(m: MapData, x: number, y: number): boolean {
  const t = tileAt(m, x, y);
  return t === T.WALL || t === T.VINE;
}

/** つたの かべの マス（崖の 岩はだを 地面の 崖と おなじ 岩の 絵で 描き、つたを たらす）。地面の 崖の 形に あわせて 作る */
function vineTile(m: MapData, tx: number, ty: number, theme: string): HTMLCanvasElement | null {
  const key = `${m.id}:${tx},${ty}`;
  const hit = vineCache.get(key);
  if (hit) return hit;
  if (!rockTex.data) {
    if (!rockTex.loading) { rockTex.loading = true; void texture('rock').then((d) => { rockTex.data = d; }); }
    return null;
  }
  const rock = rockTex.data.data;
  const [c, g] = canvas(TILE + 8, TILE + 8);
  const img = g.createImageData(TILE + 8, TILE + 8);
  const o = img.data;
  // 下に つづく 崖の マスの 数（崖の 下の はしからの 距離で 明るさを かえる）
  let below = 0;
  while (isCliff(m, tx, ty + below + 1) && below < 4) below++;
  const above = isCliff(m, tx, ty - 1);
  const tint = theme === 'snow' ? [0.92, 0.96, 1.05] : theme === 'volcano' ? [0.85, 0.66, 0.6] : [1, 0.94, 0.86];
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const wx = tx * TILE + x;
      const wy = ty * TILE + y;
      const d = below * TILE + (TILE - 1 - y);
      if (d >= 26 && !above) continue; // 上面（地面の 絵を そのまま）
      const ti = (((wy & 255) << 8) | (wx & 255)) << 2;
      const streak = valueNoise(wx * 3, wy * 0.4, 6, 33) - 0.5;
      let k = d >= 24 ? 1.05 : 0.5 + (Math.min(d, 26) / 26) * 0.32 + streak * 0.16 - (d < 2 ? 0.18 : 0);
      if (d === 25 && !above) k = 0.22;
      if ((x === 0 && !isCliff(m, tx - 1, ty)) || (x === TILE - 1 && !isCliff(m, tx + 1, ty))) k *= 0.45;
      const p = ((y + 4) * (TILE + 8) + x + 4) << 2;
      o[p] = rock[ti] * k * tint[0];
      o[p + 1] = rock[ti + 1] * k * tint[1];
      o[p + 2] = rock[ti + 2] * k * tint[2];
      o[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // つた（上から たれる 数本。葉は 左右に 互いちがい）
  const r = rng(tx * 31 + ty * 17);
  const top = above ? 0 : 6;
  const strands = 4;
  for (let i = 0; i < strands; i++) {
    const x0 = 4 + Math.round((i + 0.5) * (TILE / strands) + (r() - 0.5) * 4);
    const len = TILE - top + (below > 0 ? 4 : 0) - Math.floor(r() * 6) + 2;
    const ph = r() * 6;
    for (let y = 0; y < len; y++) {
      const x = x0 + Math.round(Math.sin((y + ph * 5) / 5) * 1.5);
      const yy = top + y + 4;
      px(g, x - 1, yy, '#163a14', 3, 1);
      px(g, x, yy, y % 6 < 3 ? '#3c8a2c' : '#347a26');
      if (y % 4 === 2) {
        const side = (y >> 2) % 2 ? 1 : -2;
        px(g, x + side - (side < 0 ? 1 : 0), yy - 1, '#163a14', 4, 3);
        px(g, x + side, yy, '#5cb83c', 2, 1);
        px(g, x + side + (side < 0 ? 0 : 1), yy - 1, '#9ae070');
      }
    }
  }
  // 上の ふちに かかる 葉の かたまり
  if (!above) {
    for (let i = 0; i < 6; i++) {
      const x = 5 + Math.floor(r() * (TILE - 2));
      const y = 4 + Math.floor(r() * 5);
      px(g, x - 1, y, '#163a14', 5, 3);
      px(g, x, y, '#4ca834', 3, 2);
      px(g, x, y, '#8ad860');
    }
  }
  vineCache.set(key, c);
  return c;
}

// ------------------------------------------------------------ やわらかい すな・ふかい ゆき（となりの 同じ 地形で ふちを ぼかす）
const groundCache = new Map<string, HTMLCanvasElement>();

/** となり（上・右・下・左）が 同じ 地形か の 4 ビット */
function sameMask(m: MapData, tx: number, ty: number, t: number): number {
  return (tileAt(m, tx, ty - 1) === t ? 1 : 0) | (tileAt(m, tx + 1, ty) === t ? 2 : 0)
    | (tileAt(m, tx, ty + 1) === t ? 4 : 0) | (tileAt(m, tx - 1, ty) === t ? 8 : 0);
}

/** ふちからの 近さ（0 = ふち、1 = 中）。同じ 地形の となりには ふちを 作らない */
function edgeFade(x: number, y: number, mask: number, span: number): number {
  let f = 1;
  if (!(mask & 1)) f = Math.min(f, y / span);
  if (!(mask & 2)) f = Math.min(f, (TILE - 1 - x) / span);
  if (!(mask & 4)) f = Math.min(f, (TILE - 1 - y) / span);
  if (!(mask & 8)) f = Math.min(f, x / span);
  return Math.max(0, Math.min(1, f));
}

/** やわらかい すな（砂の 地面に 濃い 色むらと 風の 波もよう。マスを こえて つながる 周期の もよう） */
function softSand(mask: number): HTMLCanvasElement {
  const key = `sand${mask}`;
  const hit = groundCache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(TILE, TILE);
  const img = g.createImageData(TILE, TILE);
  const o = img.data;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const f = edgeFade(x, y, mask, 6);
      const p = (y * TILE + x) << 2;
      const wave = (y + 2 * Math.sin((2 * Math.PI * x) / TILE) + 1.2 * Math.sin((4 * Math.PI * x) / TILE + 1) + 64) % 8;
      let col: [number, number, number, number] = [150, 96, 40, 0.2];
      if (wave < 1.2) col = [128, 78, 30, 0.42];
      else if (wave < 2.2) col = [255, 236, 196, 0.34];
      const dith = ((x * 7 + y * 13) % 5) / 5;
      if (f < 1 && dith > f) continue;
      o[p] = col[0]; o[p + 1] = col[1]; o[p + 2] = col[2]; o[p + 3] = Math.round(col[3] * 255);
    }
  }
  g.putImageData(img, 0, 0);
  groundCache.set(key, c);
  return c;
}

/** ふかい ゆき（雪の 地面に ふきだまりの こぶ。光は 左上から: 上の 面は 白く、下の 面は 青い かげ。ふちは もりあがった ゆきの へり）。
 *  こぶは マップの ドットの ノイズなので マスを こえて つながる（マスごとに 作って とっておく） */
function deepSnow(m: MapData, tx: number, ty: number): HTMLCanvasElement {
  const mask = sameMask(m, tx, ty, T.DEEPSNOW);
  const key = `snow${m.id}:${tx},${ty}`;
  const hit = groundCache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(TILE, TILE);
  const img = g.createImageData(TILE, TILE);
  const o = img.data;
  const hgt = (x: number, y: number) => valueNoise(x, y, 14, 51) * 0.65 + valueNoise(x, y, 6, 77) * 0.35;
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const wx = tx * TILE + x;
      const wy = ty * TILE + y;
      const p = (y * TILE + x) << 2;
      const slope = hgt(wx - 1, wy - 1) - hgt(wx + 1, wy + 1);
      const d = bayer(wx, wy);
      let col: [number, number, number, number] | null = null;
      if (slope < -0.05 - d * 0.04) col = [255, 255, 255, 0.75];
      else if (slope > 0.09 + d * 0.04) col = [112, 138, 204, 0.42];
      else if (slope > 0.04 + d * 0.04) col = [150, 174, 226, 0.3];
      const f = edgeFade(x, y, mask, 3);
      if (f < 1) {
        if (!(mask & 4) && y >= TILE - 3) col = [104, 128, 190, 0.5];
        else if (f < 0.5) col = [255, 255, 255, 0.9];
        else col = [232, 240, 255, 0.8];
      }
      if (hash(wx, wy, 5) < 0.006) col = [255, 255, 255, 1];
      if (!col) continue;
      o[p] = col[0]; o[p + 1] = col[1]; o[p + 2] = col[2]; o[p + 3] = Math.round(col[3] * 255);
    }
  }
  g.putImageData(img, 0, 0);
  groundCache.set(key, c);
  return c;
}

// ------------------------------------------------------------ のぼり場・とびだし台
const climbCache = new Map<string, HTMLCanvasElement>();

/** のぼり場（段差の 帯に 石の 足場。となりの 段差と つなぐ） */
function climbSpot(left: boolean, right: boolean, snow: boolean): HTMLCanvasElement {
  const key = `${+left}${+right}${+snow}`;
  const hit = climbCache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(TILE + 6, TILE);
  const x0 = left ? 0 : 6;
  const x1 = right ? TILE + 6 : TILE;
  // 段差の 帯（ground.ts の 段差と おなじ 色）
  g.fillStyle = 'rgba(30,50,20,0.55)';
  g.fillRect(x0, 20, x1 - x0, 10);
  g.fillStyle = snow ? '#dce8f4' : '#9ac070';
  g.fillRect(x0, 18, x1 - x0, 3);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x0, 29, x1 - x0, 2);
  // 石の 足場（下から 上へ 3 つ）
  const stone = (x: number, y: number, w: number, h: number) => {
    px(g, x - 1, y - 1, '#3a342c', w + 2, h + 2);
    px(g, x, y, '#a8a090', w, h);
    px(g, x, y, '#d8d0bc', w, 1);
    px(g, x, y + h - 1, '#7a7264', w, 1);
    px(g, x + w - 1, y + 1, '#8a8274', 1, h - 1);
  };
  stone(14, 25, 10, 4);
  stone(17, 19, 9, 4);
  stone(13, 13, 8, 4);
  // 草の 房
  for (const [x, y] of [[11, 27], [27, 23], [12, 18]]) {
    px(g, x, y - 2, '#3a7a28', 1, 3);
    px(g, x + 1, y - 3, '#5aa03a', 1, 4);
    px(g, x + 2, y - 1, '#3a7a28', 1, 2);
  }
  climbCache.set(key, c);
  return c;
}

let deckImg: HTMLCanvasElement | null = null;

/** とびだし台の 板（崖の ふちに つきだした 板の 台） */
function glideDeck(): HTMLCanvasElement {
  if (deckImg) return deckImg;
  const [c, g] = canvas(TILE, TILE + 4);
  g.fillStyle = 'rgba(8,20,8,0.35)';
  g.fillRect(4, 29, 26, 4);
  for (let k = 0; k < 4; k++) {
    const y = 3 + k * 6;
    px(g, 2, y, '#4a2c18', 28, 6);
    px(g, 3, y + 1, k % 2 ? '#a87444' : '#b8844e', 26, 4);
    px(g, 3, y + 1, '#d4a068', 26, 1);
    px(g, 3 + ((k * 11) % 20), y + 2, '#8a5a30', 3, 1);
    px(g, 5, y + 2, '#3a2414');
    px(g, 26, y + 2, '#3a2414');
  }
  // 台の あつみと 足
  px(g, 2, 27, '#3a2414', 28, 3);
  px(g, 3, 27, '#7a4a28', 26, 1);
  px(g, 5, 30, '#3a2414', 3, 3);
  px(g, 24, 30, '#3a2414', 3, 3);
  deckImg = c;
  return c;
}

/** とびだし台の 吹き流し（風を うける 向き。ゆれる） */
function drawPennant(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1, frame: number): void {
  // ポール
  px(ctx, x - 1, y - 22, '#2a1a0c', 3, 26);
  px(ctx, x, y - 21, '#8a5a30', 1, 24);
  px(ctx, x - 1, y - 24, '#f8d878', 3, 2);
  // 布（3 だんの しま。先ほど ゆれる）
  for (let i = 0; i < 14; i++) {
    const wave = Math.round(Math.sin(frame / 6 - i * 0.6) * (i / 6));
    const h = Math.max(2, 7 - Math.floor(i / 2.5));
    const xx = x + dir * (i + 1);
    const yy = y - 21 + wave + (7 - h) / 2;
    px(ctx, xx, Math.round(yy) - 1, '#3a1a14', 1, h + 2);
    px(ctx, xx, Math.round(yy), i % 6 < 3 ? '#e84838' : '#f8f0e0', 1, h);
  }
}

// ------------------------------------------------------------ 内側の 門
const gateCache = new Map<string, HTMLCanvasElement>();

/** 内側の 門（よこ向き: 2 まいの とびら。open は 0〜1 で ひらく。bar: かんぬきが 見える 側） */
function gateImage(open: number, bar: boolean, left: boolean, right: boolean): HTMLCanvasElement {
  const step = Math.round(open * 6);
  const key = `${step}${+bar}${+left}${+right}`;
  const hit = gateCache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(TILE + 24, TILE + 10);
  const o = 12; // 左に はみだす 横木の ぶん
  const top = 10;
  // となりの 柵へ つなぐ 横木
  const rail = (xa: number, xb: number, y: number) => {
    px(g, xa, y - 1, '#3a2414', xb - xa, 6);
    px(g, xa, y, '#9a6838', xb - xa, 4);
    px(g, xa, y, '#c89058', xb - xa, 1);
    px(g, xa, y + 3, '#6a4424', xb - xa, 1);
  };
  if (left) { rail(0, o + 2, top + 10); rail(0, o + 2, top + 19); }
  if (right) { rail(o + TILE - 2, TILE + 24, top + 10); rail(o + TILE - 2, TILE + 24, top + 19); }
  // 柱
  const post = (x: number) => {
    px(g, x, top - 8, '#3a2414', 6, 38);
    px(g, x + 1, top - 7, '#8a5a30', 4, 36);
    px(g, x + 1, top - 7, '#b88250', 1, 35);
    px(g, x, top - 9, '#d8a868', 6, 2);
  };
  // とびら
  const leafW = Math.max(3, Math.round(11 - open * 8));
  const leaf = (x: number, w: number, flipX: boolean) => {
    px(g, x, top + 2, '#3a2414', w, 27);
    for (let i = 0; i < w - 2; i++) {
      const col = open > 0.5 ? (i % 2 ? '#6a4424' : '#7a5030') : (Math.floor(i / 3) % 2 ? '#9a6838' : '#a87444');
      px(g, x + 1 + i, top + 3, col, 1, 25);
    }
    if (open < 0.5) {
      px(g, x + 1, top + 3, '#c89058', w - 2, 1);
      for (const yy of [top + 7, top + 21]) {
        px(g, x + 1, yy, '#4a4a52', w - 2, 2);
        px(g, flipX ? x + w - 3 : x + 2, yy, '#a8a8b8');
      }
    }
  };
  const lx = o + 5;
  const rx = o + TILE - 5;
  // 門の 下の 地面（ひらくと 見える かげ）
  if (open > 0) { g.fillStyle = `rgba(20,14,8,${0.15 * open})`; g.fillRect(lx, top + 26, rx - lx, 4); }
  leaf(lx, leafW, false);
  leaf(rx - leafW, leafW, true);
  if (open < 0.5) px(g, o + 15, top + 3, '#2a1a0c', 2, 25);
  // かんぬき（内がわから 見える とき）
  if (bar && open === 0) {
    px(g, lx - 1, top + 13, '#2a1a0c', rx - lx + 2, 6);
    px(g, lx, top + 14, '#7a5030', rx - lx, 4);
    px(g, lx, top + 14, '#b08048', rx - lx, 1);
    for (const x of [lx + 3, rx - 6]) { px(g, x, top + 12, '#3a3a44', 3, 8); px(g, x + 1, top + 13, '#9898a8', 1, 6); }
  }
  post(o);
  post(o + TILE - 6);
  gateCache.set(key, c);
  return c;
}

/** たて向きの 門（とびらを 横から 見た 細い 板） */
function drawGateSide(ctx: CanvasRenderingContext2D, x: number, y: number, open: number, barSide: -1 | 1): void {
  px(ctx, x + 12, y - 8, '#3a2414', 8, 8);
  px(ctx, x + 13, y - 7, '#8a5a30', 6, 6);
  px(ctx, x + 12, y + 24, '#3a2414', 8, 8);
  px(ctx, x + 13, y + 25, '#8a5a30', 6, 6);
  if (open >= 1) return;
  const len = Math.round(26 * (1 - open));
  px(ctx, x + 13, y, '#3a2414', 6, len);
  px(ctx, x + 14, y, '#a87444', 4, len);
  px(ctx, x + 14, y, '#d4a068', 1, len);
  if (open === 0) {
    const bx = barSide < 0 ? x + 8 : x + 19;
    px(ctx, bx, y + 10, '#2a1a0c', 5, 6);
    px(ctx, bx + 1, y + 11, '#9a6838', 3, 4);
  }
}

// ------------------------------------------------------------ 描く（renderField から）
/**
 * 道具の 地形の 絵を list に 入れる（画面の まわりの マスだけ）と、滑空中の 主人公。
 * cx, cy は 画面の 左上に 来る マップの ドット、ox, oy は マップの ドット → 画面の ずれ。
 */
export function terrainDrawables(s: FieldScene, ctx: CanvasRenderingContext2D, list: Drawable[], art: FieldArt,
  cx: number, cy: number, ox: number, oy: number, frame: number): void {
  if (s.terrain.glide) list.push({ y: 1e9, draw: () => drawGlider(s, ctx, playerSheet(art, s.game.save.campaign), ox, oy, frame) });
  if (!s.terrain.any) return;
  const m = s.map;
  const def = m.def;
  const snow = def.theme === 'snow';
  const x0 = Math.max(0, Math.floor(cx / TILE) - 2);
  const x1 = Math.min(m.w - 1, Math.floor((cx + W) / TILE) + 2);
  const y0 = Math.max(0, Math.floor(cy / TILE) - 1);
  const y1 = Math.min(m.h - 1, Math.floor((cy + H) / TILE) + 2);
  const wob = s.terrain.wobble;
  const ga = s.terrain.gateAnim;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(m, tx, ty);
      const sx = tx * TILE + ox;
      const sy = ty * TILE + oy;
      const foot = ty * TILE + TILE - 1;
      const idx = ty * m.w + tx;
      switch (t) {
        case T.THORN: {
          if (terrainOpenAt(s, tx, ty, t)) break;
          const img = thornBush(art, Math.floor(hash(tx, ty, 17) * 3));
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx, sy + TILE - img.height + 2) });
          break;
        }
        case T.CRACKED: {
          if (terrainOpenAt(s, tx, ty, t)) break;
          const img = crackedRock(art);
          const age = wob && wob.idx === idx ? frame - wob.t0 : -1;
          const jx = age >= 0 ? Math.round(Math.sin(age * 1.9) * (age < 12 ? 2 : 1)) : 0;
          list.push({ y: foot, draw: () => ctx.drawImage(img, sx + 16 - (img.width >> 1) + jx, sy + TILE - img.height + 1) });
          break;
        }
        case T.VINE: {
          const img = vineTile(m, tx, ty, def.theme);
          if (img) list.push({ y: FLAT + ty * TILE, draw: () => ctx.drawImage(img, sx - 4, sy - 4) });
          break;
        }
        case T.SOFTSAND: {
          const img = softSand(sameMask(m, tx, ty, t));
          list.push({ y: FLAT, draw: () => ctx.drawImage(img, sx, sy) });
          break;
        }
        case T.DEEPSNOW: {
          const img = deepSnow(m, tx, ty);
          list.push({ y: FLAT, draw: () => ctx.drawImage(img, sx, sy) });
          break;
        }
        case T.CLIMB: {
          const img = climbSpot(tileAt(m, tx - 1, ty) === T.LEDGE, tileAt(m, tx + 1, ty) === T.LEDGE, snow);
          list.push({ y: FLAT + ty * TILE, draw: () => ctx.drawImage(img, sx - 6, sy) });
          break;
        }
        case T.GLIDE: {
          const img = glideDeck();
          list.push({ y: FLAT + ty * TILE, draw: () => ctx.drawImage(img, sx, sy) });
          const gl = def.glides?.find((v) => v.x === tx && v.y === ty);
          const dir: 1 | -1 = gl?.facing === 'left' ? -1 : 1;
          list.push({ y: foot - 30, draw: () => drawPennant(ctx, sx + (dir > 0 ? 4 : 28), sy + 6, dir, frame) });
          break;
        }
        case T.GATE: {
          const g = gateAt(def, tx, ty);
          const opened = !!s.game.save.flags[gateFlag(m.id, tx, ty)];
          const open = opened ? 1 : ga && ga.idx === idx ? Math.min(1, (frame - ga.t0) / 18) : 0;
          if (!g || g.inside === 'up' || g.inside === 'down') {
            const img = gateImage(open, g?.inside === 'down', tileAt(m, tx - 1, ty) === T.FENCE, tileAt(m, tx + 1, ty) === T.FENCE);
            list.push({ y: foot - 4, draw: () => ctx.drawImage(img, sx - 12, sy - 10) });
          } else list.push({ y: foot - 4, draw: () => drawGateSide(ctx, sx, sy, open, g.inside === 'left' ? -1 : 1) });
          break;
        }
        case T.DEEP: {
          if (isDiveSpot(s, tx, ty)) list.push({ y: FLAT, draw: () => drawDiveSpot(ctx, sx, sy, frame) });
          break;
        }
      }
    }
  }
}

/** もぐれる ふち（深い 水の 上の こい うずと ひろがる 波の 輪） */
function drawDiveSpot(ctx: CanvasRenderingContext2D, sx: number, sy: number, frame: number): void {
  const cx = sx + 16;
  const cy = sy + 16;
  for (let y = -13; y <= 13; y++) {
    for (let x = -14; x <= 14; x++) {
      const d = Math.hypot(x, y * 1.15);
      if (d > 14) continue;
      const dith = ((x + 20) * 3 + (y + 20) * 5) % 4 / 4;
      if (d > 9 && (d - 9) / 5 > dith) continue;
      const swirl = Math.sin(Math.atan2(y, x) * 2 + d * 0.5 - frame / 14) > 0.55 && d > 3;
      ctx.fillStyle = swirl ? 'rgba(40,90,160,0.5)' : 'rgba(4,14,44,0.5)';
      ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
  for (let i = 0; i < 2; i++) {
    const k = ((frame + i * 40) % 80) / 80;
    const r = 6 + k * 10;
    ctx.fillStyle = `rgba(210,244,255,${0.55 * (1 - k)})`;
    for (let a = 0; a < 28; a++) {
      const ang = (a / 28) * Math.PI * 2;
      ctx.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r * 0.8), 1, 1);
    }
  }
  const b = (frame % 50) / 50;
  if (b < 0.7) {
    ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - b)})`;
    ctx.fillRect(cx - 3 + Math.round(Math.sin(frame / 5) * 2), Math.round(cy - b * 10), 2, 2);
  }
}

// ------------------------------------------------------------ 主人公の 特別な 絵（滑空・もぐる・のぼる）
/** 主人公を ふつうとは ちがう 絵で 描いたら true（fieldRender の 主人公の 絵の かわり） */
export function drawPlayerSpecial(s: FieldScene, ctx: CanvasRenderingContext2D, sheet: Img, sx: number, sy: number, oy: number, frame: number): boolean {
  const tr = s.terrain;
  if (tr.glide) return true; // 滑空は いちばん 上に 描く（drawGlider）
  if (tr.sink) { drawSink(s, ctx, sheet, sx, sy, frame); return true; }
  if (tr.climbing) {
    // のぼる 綱（つたの いちばん 上から 主人公の 手まで）
    const p = s.player;
    let top = p.y;
    while (tileAt(s.map, p.x, top - 1) === T.VINE) top--;
    const rx = Math.round(sx) + 15;
    const y0 = (top - 1) * TILE + oy + 26;
    const y1 = Math.round(sy) + 6;
    if (y1 > y0) {
      px(ctx, rx - 1, y0, '#3a2414', 4, y1 - y0);
      for (let y = y0; y < y1; y++) px(ctx, rx + ((y >> 1) % 2), y, y % 4 < 2 ? '#d8b878' : '#b08848', 1, 1);
      px(ctx, rx - 2, y0 - 1, '#5a5a64', 6, 3);
    }
    const step: 0 | 1 | 2 = p.progress > 0 ? (Math.floor(p.progress / 8) % 2 ? 1 : 2) : 0;
    drawChar(ctx, sheet, sx, sy, 'up', step, false);
    return true;
  }
  return false;
}

/** もぐる（水面から しずむ）・うきあがって きた（水面へ 出る／水の底へ おりてくる） */
function drawSink(s: FieldScene, ctx: CanvasRenderingContext2D, sheet: Img, sx: number, sy: number, frame: number): void {
  const sk = s.terrain.sink!;
  const k = Math.max(0, Math.min(1, (frame - sk.t0) / sk.dur));
  const p = s.player;
  const fi = frameIndex(p.facing, 0);
  const rx = Math.round(sx) + ((TILE - CHAR_W) >> 1);
  const water = Math.round(sy) + TILE - 4;
  if (s.map.def.underwater && sk.mode === 'up') {
    // 水の底へ ゆっくり おりてくる
    const lift = Math.round((1 - k) * 26);
    ctx.globalAlpha = Math.min(1, 0.3 + k);
    ctx.drawImage(sheet, fi * CHAR_W, 0, CHAR_W, CHAR_H, rx, Math.round(sy) + TILE - CHAR_H - lift, CHAR_W, CHAR_H);
    ctx.globalAlpha = 1;
    return;
  }
  const down = sk.mode === 'down' ? k : 1 - k;
  const depth = Math.round(down * 40);
  if (s.surfing && sk.mode === 'down') drawBoard(ctx, sx, sy, frame);
  ctx.save();
  ctx.beginPath();
  ctx.rect(rx - 8, water - CHAR_H - 20, CHAR_W + 16, CHAR_H + 20);
  ctx.clip();
  ctx.globalAlpha = 1 - down * 0.5;
  ctx.drawImage(sheet, fi * CHAR_W, 0, CHAR_W, CHAR_H, rx, Math.round(sy) + TILE - CHAR_H + depth, CHAR_W, CHAR_H);
  ctx.restore();
  ctx.globalAlpha = 1;
  // 水面の 輪
  const r = 8 + (1 - down) * 2 + Math.sin(frame / 4) * 1;
  ctx.fillStyle = 'rgba(230,250,255,0.75)';
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2;
    ctx.fillRect(Math.round(sx + 16 + Math.cos(ang) * r * 1.4), Math.round(water + Math.sin(ang) * r * 0.45), 2, 1);
  }
}

/** 滑空する 主人公（ほを ひろげて 向いている ほうへ。影は 地面に） */
function drawGlider(s: FieldScene, ctx: CanvasRenderingContext2D, sheet: Img, ox: number, oy: number, frame: number): void {
  const gl = s.terrain.glide!;
  const p = s.player;
  const [ax, ay] = actorPos(p);
  const sx = ax + ox;
  const sy = ay + oy;
  const age = frame - gl.t0;
  const total = gl.dist * TILE;
  const flying = age >= gl.unfurl;
  const k = flying ? 1 - p.progress / total : 0;
  const open = Math.min(1, age / gl.unfurl);
  const h = flying ? Math.round(Math.sin(Math.PI * k) * (22 + gl.dist * 1.5) + Math.sin(frame / 6) * 1.5) : open > 0.8 ? Math.round((open - 0.8) * 20) : 0;
  // 影（高いほど 小さく うすい）
  const sw = Math.max(8, 18 - Math.round(h / 3));
  ctx.fillStyle = `rgba(8,24,12,${0.32 - Math.min(0.18, h / 160)})`;
  ctx.fillRect(Math.round(sx + 16 - sw / 2), Math.round(sy + TILE - 4), sw, 3);
  ctx.fillRect(Math.round(sx + 16 - sw / 2 + 2), Math.round(sy + TILE - 5), sw - 4, 5);
  const by = Math.round(sy - h);
  // 風の すじ（うしろへ ながれる）
  if (flying) {
    const [dx, dy] = gl.facing === 'left' ? [1, 0] : gl.facing === 'right' ? [-1, 0] : gl.facing === 'up' ? [0, 1] : [0, -1];
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 4; i++) {
      const a = ((frame * 2 + i * 9) % 36) / 36;
      const bx = Math.round(sx + 16 + dx * (10 + a * 30) + (dy ? (i - 1.5) * 12 : 0));
      const yy = Math.round(by + 6 + dy * (10 + a * 30) + (dx ? (i - 1.5) * 7 : 0));
      if (dx) ctx.fillRect(bx, yy, 8 - Math.round(a * 6), 1);
      else ctx.fillRect(bx, yy, 1, 8 - Math.round(a * 6));
    }
  }
  // 下向き（こちらを 向く）は 帆が 背中の うしろ。ほかは 帆が 手前に かかる
  const behind = gl.facing === 'down';
  const stripe = s.game.save.flags[SAIL_BLUE_FLAG] ? '#3a78c8' : '#d04a3a';
  if (behind) drawSail(ctx, sx + 16, by - 24, gl.facing, open, frame, stripe);
  drawChar(ctx, sheet, sx, by, p.facing, 0, false);
  if (!behind) drawSail(ctx, sx + 16, by - 24, gl.facing, open, frame, stripe);
}

/** 帆の しまが あおく なる しるし（あまのふちの 依頼 Q56 の ごほうび） */
export const SAIL_BLUE_FLAG = 'mh_am_sail_blue';

/** かざうけの ほ（三角の 帆。cx は 真ん中、y は 帆の 下の ふち。stripe は しまの 色） */
function drawSail(ctx: CanvasRenderingContext2D, cx: number, y: number, facing: Facing, open: number, frame: number, stripe = '#d04a3a'): void {
  const side = facing === 'left' || facing === 'right';
  const half = Math.round((side ? 18 : 30) * open);
  if (half < 2) return;
  const tilt = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
  const apexY = y - Math.round(16 * open);
  const flutter = Math.round(Math.sin(frame / 4) * open);
  // 持ち手の 棒（手もとまで）と 両はしの つな
  px(ctx, Math.round(cx) - 1, y, '#3a2414', 3, 26);
  px(ctx, Math.round(cx), y, '#a87444', 1, 25);
  for (const side2 of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const k = i / 12;
      px(ctx, Math.round(cx + side2 * half * (1 - k) * 0.9), Math.round(y + 2 + k * 22), 'rgba(60,40,24,0.7)');
    }
  }
  for (let x = -half; x <= half; x++) {
    const f = Math.abs(x) / half;
    const topY = Math.round(apexY + f * (y - apexY) - tilt * x * 0.25);
    const botY = Math.round(y + 2 - f * 3 + (Math.abs(x) === half ? flutter : 0) - tilt * x * 0.25);
    if (botY <= topY) continue;
    const xx = Math.round(cx + x);
    px(ctx, xx, topY - 1, '#3a2a20', 1, botY - topY + 2);
    const band = Math.abs(x) % 10 < 4;
    px(ctx, xx, topY, band ? stripe : '#f4ecd8', 1, botY - topY);
    if (x < 0 && !band) px(ctx, xx, topY, '#ffffff', 1, 1);
  }
  // 骨
  px(ctx, Math.round(cx) - half, y + 1, '#6a4424', half * 2 + 1, 1);
}

// ------------------------------------------------------------ 画面に かける もの
/** はじけとぶ 絵・水の底の 青さと 光（drawSky の 前に よぶ） */
export function drawTerrainScreen(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const def = s.map.def;
  if (def.underwater) drawUnderwater(s, ctx, ox, oy, frame);
  const fx = s.terrain.fx;
  if (!fx.length) return;
  for (const f of fx) {
    const age = frame - f.t0;
    if (age < 0 || age >= f.dur) continue;
    drawFx(ctx, f, f.x + ox, f.y + oy, age);
  }
}

function drawFx(ctx: CanvasRenderingContext2D, f: TerrainFx, x: number, y: number, age: number): void {
  const r = rng(f.seed);
  const fade = Math.min(1, (f.dur - age) / (f.dur * 0.35));
  const cx = x + 16;
  const cy = y + 16;
  switch (f.kind) {
    case 'slash': {
      // 2 本の 切りあと（ドットで えがく 弧）
      for (let n = 0; n < 2; n++) {
        const a0 = age - n * 4;
        if (a0 < 0) continue;
        const sweep = Math.min(1, a0 / 4);
        const alpha = a0 < 6 ? 1 : Math.max(0, 1 - (a0 - 6) / 6);
        if (alpha <= 0) continue;
        const dir = n ? -1 : 1;
        for (let i = 0; i <= 18 * sweep; i++) {
          const t = -2.3 + (i / 18) * 2.1;
          const xx = Math.round(cx + Math.cos(t) * 15 * dir);
          const yy = Math.round(cy + 2 + Math.sin(t) * 13 + i * 0.6);
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.fillRect(xx, yy, 2, 2);
          ctx.fillStyle = `rgba(150,220,255,${alpha * 0.8})`;
          ctx.fillRect(xx, yy + 2, 2, 1);
        }
      }
      return;
    }
    case 'leaves': {
      for (let i = 0; i < 16; i++) {
        const vx = (r() - 0.5) * 3.4;
        const vy = -1.4 - r() * 2.4;
        const g = 0.16;
        const lx = cx + (r() - 0.5) * 14 + vx * age;
        const ly = cy + 4 + (r() - 0.5) * 8 + vy * age + 0.5 * g * age * age;
        const col = i % 5 === 0 ? '#8a3e2a' : i % 3 === 0 ? '#245a1e' : i % 2 ? '#6cc040' : '#3c8a2c';
        ctx.globalAlpha = fade;
        ctx.fillStyle = col;
        const flutter = Math.floor((age + i) / 3) % 2;
        ctx.fillRect(Math.round(lx), Math.round(ly), flutter ? 2 : 3, flutter ? 2 : 1);
      }
      ctx.globalAlpha = 1;
      return;
    }
    case 'rubble': {
      for (let i = 0; i < 14; i++) {
        const vx = (r() - 0.5) * 4;
        const vy = -1.8 - r() * 2.6;
        const floor = cy + 10 + r() * 8;
        const g = 0.26;
        const t = age;
        let ly = cy + vy * t + 0.5 * g * t * t;
        let lx = cx + (r() - 0.5) * 10 + vx * Math.min(t, 14);
        if (ly > floor) { ly = floor; lx = cx + vx * 14; }
        const col = i % 3 === 0 ? '#5a5248' : i % 3 === 1 ? '#8a8478' : '#b8b0a0';
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#2a2420';
        ctx.fillRect(Math.round(lx) - 1, Math.round(ly) - 1, 4, 3);
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(lx), Math.round(ly), 2 + (i % 2), 2);
      }
      ctx.globalAlpha = 1;
      return;
    }
    case 'dust':
    case 'land': {
      const n = f.kind === 'land' ? 8 : 7;
      for (let i = 0; i < n; i++) {
        const ang = f.kind === 'land' ? (i / n) * Math.PI * 2 : -Math.PI / 2 + (r() - 0.5) * 2.6;
        const sp = f.kind === 'land' ? 0.9 : 0.4 + r() * 0.5;
        const d = 4 + age * sp;
        const lx = cx + Math.cos(ang) * d * (f.kind === 'land' ? 1.3 : 1);
        const ly = (f.kind === 'land' ? cy + 12 : cy + 8) + Math.sin(ang) * d * (f.kind === 'land' ? 0.45 : 0.6) - (f.kind === 'dust' ? age * 0.2 : 0);
        const rad = 2 + age * 0.18;
        ctx.globalAlpha = 0.6 * fade;
        ctx.fillStyle = '#e0d4b8';
        ctx.beginPath();
        ctx.arc(Math.round(lx), Math.round(ly), rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    }
    case 'bubbles': {
      for (let i = 0; i < 10; i++) {
        const delay = Math.floor(r() * 14);
        const a = age - delay;
        if (a < 0) continue;
        const sp = 0.5 + r() * 0.6;
        const bx = cx + (r() - 0.5) * 18 + Math.sin(a / 5 + i) * 2;
        const by = cy + 10 - a * sp;
        const size = 1 + (i % 3 === 0 ? 1 : 0);
        ctx.globalAlpha = fade;
        ctx.fillStyle = '#e8fcff';
        ctx.fillRect(Math.round(bx), Math.round(by), size + 1, size + 1);
        ctx.fillStyle = '#7ad0f0';
        ctx.fillRect(Math.round(bx) + 1, Math.round(by) + 1, size, size);
      }
      ctx.globalAlpha = 1;
      return;
    }
    case 'splash': {
      for (let i = 0; i < 12; i++) {
        const ang = -Math.PI / 2 + (r() - 0.5) * 2.4;
        const sp = 1.6 + r() * 1.6;
        const lx = cx + Math.cos(ang) * sp * age;
        const ly = cy + 10 + Math.sin(ang) * sp * age + 0.12 * age * age;
        ctx.globalAlpha = fade;
        ctx.fillStyle = i % 2 ? '#ffffff' : '#a8e4ff';
        ctx.fillRect(Math.round(lx), Math.round(ly), 2, 2);
      }
      ctx.globalAlpha = 1;
      return;
    }
  }
}

/** 水の底: 青く して、ゆれる 光の すじと のぼる あわ。うきあがる 所には 上から 光が さす */
function drawUnderwater(s: FieldScene, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  ctx.fillStyle = 'rgba(10,52,120,0.34)';
  ctx.fillRect(0, 0, W, H);
  // ゆれる 光の すじ
  ctx.fillStyle = 'rgba(170,230,255,0.07)';
  for (let i = 0; i < 9; i++) {
    for (let x = 0; x < W; x += 2) {
      const y = ((i * 47 + frame * 0.15) % (H + 40)) - 20 + Math.sin(x / 37 + frame / 40 + i) * 8 + Math.sin(x / 13 + i * 2) * 2;
      ctx.fillRect(x, Math.round(y), 2, 2);
    }
  }
  // 光の さす 所
  for (const d of s.map.def.dives ?? []) {
    if (!d.up) continue;
    const cx = d.x * TILE + ox + 16;
    const by = d.y * TILE + oy + TILE;
    if (cx < -60 || cx > W + 60) continue;
    for (let y = Math.max(0, by - 260); y < by; y++) {
      const k = 1 - (by - y) / 260;
      const w = 12 + (1 - k) * 14 + Math.sin(y / 9 + frame / 12) * 2;
      ctx.fillStyle = `rgba(210,245,255,${0.05 + k * 0.2})`;
      ctx.fillRect(Math.round(cx - w), y, Math.round(w * 2), 1);
    }
    for (let i = 0; i < 6; i++) {
      const a = ((frame + i * 23) % 120) / 120;
      ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - a)})`;
      ctx.fillRect(Math.round(cx + Math.sin(i * 2.1 + frame / 30) * 10), Math.round(by - 8 - a * 70), 1, 1);
    }
  }
  // のぼる あわ
  for (let i = 0; i < 18; i++) {
    const sp = 0.35 + (i % 5) * 0.08;
    const x = ((i * 97) % W) + Math.sin(frame / 20 + i) * 4;
    const y = H - ((frame * sp + i * 61) % (H + 20));
    ctx.fillStyle = 'rgba(220,250,255,0.55)';
    ctx.fillRect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
  }
}
