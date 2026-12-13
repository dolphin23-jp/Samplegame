/**
 * 【開発用の 見本】かたまりに わける 前の 地面の 焼きかた（src/overworld/ground.ts の もと）。ゲームでは 使わない。
 * tools/dev/groundcheck.mjs（1 ドットも 変わらないかの 点検）と tools/dev/bigmapshot.mjs（前との 重さの くらべ）が 使う。
 *
 * 地面を 1 枚絵に焼く（マップを読み込んだときに 1 回だけ）。
 *  - 地面の種類（草・道・石畳・砂・雪・洞窟・土・灰・床…）ごとにテクスチャ（256×256、継ぎ目なし）を敷く。
 *  - 種類の境目は、タイルの形をぼかしてノイズで揺らし、いちばん強い種類をえらぶ → 角が丸く、ゆるく波打つ境界。
 *    屋内（床・タイル・壁）はぼかさず、格子どおりにくっきり。
 *  - 草地は 2 種類のテクスチャを大きなまだらで混ぜ、草むらの下・森の床を暗くする（v0.5 の村と同じ）。
 *  - 崖・洞窟の壁（X）は、上面と正面（南向きの壁面）を描き分けて立体に見せる。屋内の壁（|）も同じ考え方。
 *  - 水と溶岩は毎フレーム描く（drawLiquids）。テクスチャをゆらして形で切り抜き、岸の影・泡を重ねる。
 *  - 橋は水の上に描くので別の層（over）。
 */
import { H, W } from '../../src/engine/screen';
import type { Theme } from '../../src/world/types';
import { BUILDINGS } from '../../src/world/assets';
import { pixels, propImage, texture, type FieldArt, type Img } from '../../src/overworld/art';
import { type MapData, present, tileAt } from '../../src/overworld/map';
import { bayer, GROUND_OF, hash, T, TILE, valueNoise } from '../../src/overworld/tiles';

export interface Liquid {
  kind: 'water' | 'lava';
  mask: HTMLCanvasElement;
  /** 水面の上に重ねる浅瀬・岸の影・泡（泡の位置が違う 2 コマ） */
  shore: HTMLCanvasElement[];
  /** きらめきを描くタイル番号 */
  tiles: number[];
  tex: Img;
}

export interface Ground {
  base: HTMLCanvasElement;
  liquids: Liquid[];
  /** 水の上に描く層（橋） */
  over: HTMLCanvasElement | null;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** 端を引き伸ばすボックスぼかし（横→縦を passes 回） */
function blur(src: Float32Array<ArrayBuffer>, w: number, h: number, r: number, passes: number): Float32Array<ArrayBuffer> {
  if (r <= 0) return src;
  let a = src;
  let b = new Float32Array(src.length);
  const norm = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += a[o + Math.min(w - 1, Math.max(0, i))];
      for (let x = 0; x < w; x++) {
        b[o + x] = acc * norm;
        acc += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
      }
    }
    [a, b] = [b, a];
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += a[Math.min(h - 1, Math.max(0, i)) * w + x];
      for (let y = 0; y < h; y++) {
        b[y * w + x] = acc * norm;
        acc += a[Math.min(h - 1, y + r + 1) * w + x] - a[Math.max(0, y - r) * w + x];
      }
    }
    [a, b] = [b, a];
  }
  return a;
}

/** タイルの種類で 0/1 の画素マスクを作ってぼかす */
function tileField(m: MapData, test: (t: number, tx: number, ty: number) => boolean, r: number): Float32Array<ArrayBuffer> {
  const w = m.w * TILE;
  const h = m.h * TILE;
  const f = new Float32Array(w * h);
  for (let ty = 0; ty < m.h; ty++) {
    for (let tx = 0; tx < m.w; tx++) {
      if (!test(tileAt(m, tx, ty), tx, ty)) continue;
      for (let y = 0; y < TILE; y++) f.fill(1, (ty * TILE + y) * w + tx * TILE, (ty * TILE + y) * w + tx * TILE + TILE);
    }
  }
  return blur(f, w, h, r, 2);
}

/**
 * 低い周波数のノイズで読む位置をずらし、元の値との小さいほうを取る。
 * 形のふちが内側にだけゆるく波打つ（水がとなりの歩けるタイルにはみ出さない）。
 */
function biteInward(f: Float32Array, w: number, h: number, amp: number, cell: number, seed: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (f[i] <= 0) continue;
      const sx = Math.min(w - 1, Math.max(0, Math.round(x + (valueNoise(x, y, cell, seed) - 0.5) * 2 * amp)));
      const sy = Math.min(h - 1, Math.max(0, Math.round(y + (valueNoise(x, y, cell, seed + 1) - 0.5) * 2 * amp)));
      out[i] = Math.min(f[i], f[sy * w + sx]);
    }
  }
  return out;
}

/** ふちがくっきりした（ぼけない）楕円の影 */
function crispEllipse(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string): void {
  g.fillStyle = color;
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (half > 0) g.fillRect(Math.round(cx) - half, Math.round(cy) + dy, half * 2, 1);
  }
}

/** テーマのふつうの地面（木や岩の下、草むらの下など） */
export function themeGround(theme: Theme): string {
  switch (theme) {
    case 'beach': case 'sea': return 'sand';
    case 'snow': return 'snow';
    case 'cave': return 'cave';
    case 'volcano': return 'ash';
    case 'mountain': return 'grass';
    case 'ruins': return 'ruinfloor';
    case 'indoor': return 'floor';
    default: return 'grass';
  }
}

/** 崖（X）の上面の地面 */
function cliffTop(theme: Theme): string {
  switch (theme) {
    case 'snow': return 'snow';
    case 'village': case 'field': case 'forest': case 'mountain': case 'sky': case 'shrine': case 'city': return 'grass';
    case 'beach': case 'sea': return 'grass';
    default: return 'rock';
  }
}

const INDOOR_KINDS = new Set(['floor', 'tilef', 'iwall', 'void']);
/** 地面の種類を重ねる順（あとのものほど上。道や石畳は草や砂の上に） */
const LAYER = ['grass', 'snow', 'sand', 'dirt', 'ash', 'cave', 'ruinfloor', 'ice', 'path', 'pave', 'floor', 'tilef', 'cloud', 'void', 'iwall', 'wall'];
/** 中身の物が上にのるタイル（下の地面はテーマで決まる） */
const OBJECT_TILES = new Set<number>([T.TREE, T.ROCK, T.RUIN, T.SIGN, T.FENCE, T.TALL, T.PINE, T.PALM, T.WATER, T.DEEP, T.LAVA, T.BRIDGE]);

export async function buildGround(m: MapData, art: FieldArt): Promise<Ground> {
  const theme = m.def.theme;
  const w = m.w * TILE;
  const h = m.h * TILE;
  const dflt = themeGround(theme);
  const kindOf = (t: number): string => {
    if (OBJECT_TILES.has(t)) return dflt;
    if (t === T.MAT || t === T.COUNTER || t === T.STAIRS) return theme === 'indoor' ? 'floor' : dflt;
    const k = GROUND_OF[t] ?? dflt;
    if (k === 'grass' && dflt !== 'grass' && t !== T.GRASS && t !== T.GRASS2 && t !== T.FLOWERS) return dflt;
    return k;
  };
  const kinds = new Set<string>();
  for (const t of m.tiles) kinds.add(kindOf(t));
  const topKind = cliffTop(theme);
  if (kinds.has('wall')) kinds.add(topKind);
  if (m.tiles.includes(T.WATER) || m.tiles.includes(T.DEEP)) kinds.add('path');
  // テクスチャを読む（無いものはコードで作る）
  const texNames = new Set<string>([...kinds].filter((k) => k !== 'void' && k !== 'wall' && k !== 'cloud'));
  if (kinds.has('grass')) { texNames.add('grassDark'); texNames.add('path'); }
  if (kinds.has('wall')) texNames.add('rock');
  if (kinds.has('cloud')) texNames.add('cloud');
  if (kinds.has('iwall')) texNames.add('floor');
  const texList = [...texNames];
  const texData = await Promise.all(texList.map((k) => texture(k)));
  const tex: Record<string, Uint8ClampedArray> = {};
  texList.forEach((k, i) => { tex[k] = texData[i].data; });

  const layerKinds = LAYER.filter((k) => kinds.has(k) && k !== 'wall');
  const fields: Record<string, Float32Array> = {};
  for (const k of layerKinds) {
    const crisp = INDOOR_KINDS.has(k) || theme === 'indoor';
    fields[k] = tileField(m, (t) => kindOf(t) === k || (k === topKind && t === T.WALL), crisp ? 0 : k === 'path' ? 8 : 7);
  }
  const tallF = kinds.has('grass') ? tileField(m, (t) => t === T.TALL, 6) : null;
  const treeF = tileField(m, (t) => t === T.TREE || t === T.PINE, 10);
  const wallMask = buildWallMask(m, theme);

  const out = new ImageData(w, h);
  const o = out.data;
  const ga = tex.grass;
  const gb = tex.grassDark;
  const pa = tex.path;
  const rock = tex.rock;
  const dfTex = tex[dflt] ?? ga ?? pa;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ti = (((y & 255) << 8) | (x & 255)) << 2;
      const n1 = valueNoise(x, y, 11, 21) - 0.5;
      const n2 = valueNoise(x, y, 4, 22) - 0.5;
      // どの地面か: ぼかした場＋ノイズがいちばん強い種類（屋内はノイズなし）
      let best = layerKinds[0];
      let bestV = -9;
      let second = -9;
      for (const k of layerKinds) {
        const indoor = INDOOR_KINDS.has(k) || theme === 'indoor';
        const v = fields[k][i] + (indoor ? 0 : n1 * 0.18 + n2 * 0.07) + LAYER.indexOf(k) * 0.0001;
        if (v > bestV) { second = bestV; bestV = v; best = k; } else if (v > second) second = v;
      }
      let r = 0, g = 0, b = 0;
      if (best === 'grass' && ga && gb) {
        const patch = valueNoise(x, y, 88, 7) + (valueNoise(x, y, 21, 8) - 0.5) * 0.3;
        const dark = patch > 0.63 + (bayer(x, y) - 0.5) * 0.1;
        const src = dark ? gb : ga;
        r = src[ti]; g = src[ti + 1]; b = src[ti + 2];
        const lum = 1 + (valueNoise(x, y, 150, 9) - 0.5) * 0.12;
        r *= lum; g *= lum; b *= lum;
        const tv = treeF[i] + n1 * 0.2;
        if (tv > 0.55) { r = gb[ti] * 0.7; g = gb[ti + 1] * 0.72; b = gb[ti + 2] * 0.7; }
        if (tallF) {
          const tl = tallF[i] + n1 * 0.34 + n2 * 0.1;
          if (tl > 0.5) { r = gb[ti] * 0.78; g = gb[ti + 1] * 0.82; b = gb[ti + 2] * 0.78; }
          else if (tl > 0.38 && bayer(x, y) < (tl - 0.38) / 0.12) { r = gb[ti] * 0.9; g = gb[ti + 1] * 0.94; b = gb[ti + 2] * 0.9; }
        }
      } else if (best === 'void') {
        r = 8; g = 8; b = 12;
      } else if (best === 'cloud') {
        const c = tex.cloud;
        const sky = valueNoise(x, y, 40, 77) + (valueNoise(x, y, 12, 78) - 0.5) * 0.3;
        if (c && sky > 0.56) { r = c[ti]; g = c[ti + 1]; b = c[ti + 2]; }
        else { const t = Math.min(1, y / Math.max(1, h)); r = 112 + t * 40; g = 168 + t * 30; b = 232; }
      } else {
        const src = tex[best] ?? dfTex;
        r = src[ti]; g = src[ti + 1]; b = src[ti + 2];
        if (theme !== 'indoor' && !INDOOR_KINDS.has(best)) {
          const lum = 1 + (valueNoise(x, y, 150, 9) - 0.5) * 0.1;
          r *= lum; g *= lum; b *= lum;
          if (tallF === null && treeF[i] + n1 * 0.2 > 0.55) { r *= 0.8; g *= 0.8; b *= 0.8; }
        }
      }
      // 境目の縁（屋外だけ。差が小さいところを少し暗く）
      if (theme !== 'indoor' && bestV - second < 0.05 && !INDOOR_KINDS.has(best)) { r *= 0.86; g *= 0.86; b *= 0.85; }
      // 崖・壁
      const wm = wallMask[i];
      if (wm) {
        const c = wallColor(wm, x, y, ti, rock ?? dfTex, tex, theme, topKind);
        if (c) { r = c[0]; g = c[1]; b = c[2]; }
      }
      const p = i << 2;
      o[p] = r; o[p + 1] = g; o[p + 2] = b; o[p + 3] = 255;
    }
  }
  // 浮島のふち（雲の上の地面の下側に、土の断面）
  if (kinds.has('cloud')) islandUnderside(o, m, w, pa ?? dfTex);

  const liquids: Liquid[] = [];
  const waterTiles = new Set<number>([T.WATER, T.DEEP, T.BRIDGE]);
  if (m.tiles.some((t) => t === T.WATER || t === T.DEEP)) {
    liquids.push(buildLiquid(m, o, (t) => waterTiles.has(t), 'water', art.water, shoreTex(theme, tex, pa, dfTex)));
  }
  if (m.tiles.includes(T.LAVA)) {
    const lavaTex = await texture('lava');
    const lc = document.createElement('canvas');
    lc.width = lavaTex.width; lc.height = lavaTex.height;
    lc.getContext('2d')!.putImageData(lavaTex, 0, 0);
    liquids.push(buildLiquid(m, o, (t) => t === T.LAVA, 'lava', lc, tex.ash ?? dfTex));
  }

  const [base, g] = canvas(w, h);
  g.putImageData(out, 0, 0);
  decorate(g, m, art, theme, fields.path);
  let over: HTMLCanvasElement | null = null;
  if (m.tiles.includes(T.BRIDGE)) over = drawBridges(m);
  return { base, liquids, over };
}

function shoreTex(theme: Theme, tex: Record<string, Uint8ClampedArray>, pa: Uint8ClampedArray | undefined, dflt: Uint8ClampedArray): Uint8ClampedArray {
  if (theme === 'beach' || theme === 'sea') return tex.sand ?? dflt;
  if (theme === 'cave') return tex.cave ?? dflt;
  if (theme === 'snow') return tex.snow ?? dflt;
  return pa ?? dflt;
}

/**
 * 崖・壁のマスク。0 = 壁でない、1 = 上面、2〜 = 正面（値 - 2 が下のふちからの距離）、
 * 255 = 上のふち（輪郭）、254 = 横のふち。
 */
function buildWallMask(m: MapData, theme: Theme): Uint8Array {
  const w = m.w * TILE;
  const h = m.h * TILE;
  const mask = new Uint8Array(w * h);
  const has = m.tiles.includes(T.WALL) || m.tiles.includes(T.IWALL);
  if (!has) return mask;
  const indoor = theme === 'indoor';
  const isWall = (t: number) => t === T.WALL || t === T.IWALL;
  const f = tileField(m, isWall, indoor ? 0 : 4);
  const inW = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = indoor ? f[i] : f[i] + (valueNoise(x, y, 14, 31) - 0.5) * 0.3 + (valueNoise(x, y, 5, 32) - 0.5) * 0.1;
      if (v > 0.5) inW[i] = 1;
    }
  }
  const FACE = indoor ? TILE * 2 : 26;
  for (let x = 0; x < w; x++) {
    let below = 9999; // 下のふちまでの距離
    for (let y = h - 1; y >= 0; y--) {
      const i = y * w + x;
      if (!inW[i]) { below = 0; continue; }
      below = below === 9999 ? 9999 : below + 1;
      if (below <= FACE) mask[i] = 2 + Math.min(250, below);
      else mask[i] = 1;
      if (y > 0 && !inW[i - w]) mask[i] = 255;
      else if ((x > 0 && !inW[i - 1]) || (x < w - 1 && !inW[i + 1])) mask[i] = mask[i] === 1 ? 254 : mask[i];
    }
  }
  return mask;
}

function wallColor(v: number, x: number, y: number, ti: number, rock: Uint8ClampedArray, tex: Record<string, Uint8ClampedArray>, theme: Theme, topKind: string): [number, number, number] | null {
  const indoor = theme === 'indoor';
  const tint: [number, number, number] = theme === 'cave' ? [0.9, 0.82, 0.78] : theme === 'volcano' ? [0.85, 0.66, 0.6]
    : theme === 'snow' ? [0.92, 0.96, 1.05] : theme === 'ruins' ? [0.92, 0.98, 0.9] : [1, 0.94, 0.86];
  if (indoor) {
    const wp = tex.iwall ?? rock;
    const fl = tex.floor ?? rock;
    if (v === 1 || v === 254 || v === 255) return [44, 38, 40];
    const d = v - 2; // 下のふちからの距離
    if (d < 6) return [fl[ti] * 0.55, fl[ti + 1] * 0.5, fl[ti + 2] * 0.48];
    if (d < 7) return [fl[ti] * 0.9, fl[ti + 1] * 0.85, fl[ti + 2] * 0.8];
    if (d > TILE * 2 - 4) return [wp[ti] * 0.7, wp[ti + 1] * 0.7, wp[ti + 2] * 0.72];
    return [wp[ti], wp[ti + 1], wp[ti + 2]];
  }
  if (v === 255) return [32, 26, 26];
  if (v === 254) return [rock[ti] * 0.45 * tint[0], rock[ti + 1] * 0.45 * tint[1], rock[ti + 2] * 0.45 * tint[2]];
  if (v === 1) {
    // 上面: テーマの地面（草・雪・岩）
    const top = tex[topKind] ?? rock;
    const k = topKind === 'rock' ? 0.92 : 1;
    return [top[ti] * k, top[ti + 1] * k, top[ti + 2] * k];
  }
  const d = v - 2;
  if (d >= 24) return [rock[ti] * 1.05 * tint[0], rock[ti + 1] * 1.05 * tint[1], rock[ti + 2] * 1.05 * tint[2]]; // 崖の肩（明るい）
  const streak = valueNoise(x * 3, y * 0.4, 6, 33) - 0.5;
  const k = 0.5 + (d / 26) * 0.32 + streak * 0.16 - (d < 2 ? 0.18 : 0);
  return [rock[ti] * k * tint[0], rock[ti + 1] * k * tint[1], rock[ti + 2] * k * tint[2]];
}

function islandUnderside(o: Uint8ClampedArray, m: MapData, w: number, soil: Uint8ClampedArray): void {
  for (let ty = 1; ty < m.h; ty++) {
    for (let tx = 0; tx < m.w; tx++) {
      if (tileAt(m, tx, ty) !== T.CLOUD || tileAt(m, tx, ty - 1) === T.CLOUD) continue;
      for (let x = tx * TILE; x < tx * TILE + TILE; x++) {
        const depth = 10 + Math.floor(valueNoise(x, ty, 6, 61) * 18);
        for (let d = 0; d < depth; d++) {
          const y = ty * TILE + d;
          const i = (y * w + x) << 2;
          const ti = (((y & 255) << 8) | (x & 255)) << 2;
          const k = 0.75 - (d / depth) * 0.4;
          o[i] = soil[ti] * k; o[i + 1] = soil[ti + 1] * k * 0.95; o[i + 2] = soil[ti + 2] * k * 0.9;
        }
      }
    }
  }
}

/** 水・溶岩の層を作り、下の地面に岸を描き込む */
function buildLiquid(m: MapData, o: Uint8ClampedArray, test: (t: number) => boolean, kind: 'water' | 'lava', img: Img, bank: Uint8ClampedArray): Liquid {
  const w = m.w * TILE;
  const h = m.h * TILE;
  const f = biteInward(tileField(m, test, 11), w, h, 18, 52, 41);
  const mask = new ImageData(w, h);
  const sh = [new ImageData(w, h), new ImageData(w, h)];
  const at = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (f[i] <= 0.3) continue;
      const ti = (((y & 255) << 8) | (x & 255)) << 2;
      const wv = f[i] + (valueNoise(x, y, 26, 23) - 0.5) * 0.3 + (valueNoise(x, y, 11, 21) - 0.5) * 0.08 + (valueNoise(x, y, 4, 22) - 0.5) * 0.04;
      const p = i << 2;
      if (wv > 0.5) {
        at[i] = 1;
        mask.data[p + 3] = 255;
      } else if (wv > 0.37) {
        const k = wv > 0.47 ? 0.56 : wv > 0.42 ? 0.7 : 0.8;
        const lava = kind === 'lava';
        o[p] = bank[ti] * k * (lava ? 0.7 : 0.95); o[p + 1] = bank[ti + 1] * k * (lava ? 0.55 : 0.92); o[p + 2] = bank[ti + 2] * k * (lava ? 0.5 : 0.86);
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!at[i]) continue;
      const wv = f[i] + (valueNoise(x, y, 26, 23) - 0.5) * 0.3 + (valueNoise(x, y, 11, 21) - 0.5) * 0.08 + (valueNoise(x, y, 4, 22) - 0.5) * 0.04;
      const landAbove = y < 4 || !at[i - w] || !at[i - 2 * w] || !at[i - 3 * w] || !at[i - 4 * w];
      const landLeft = x < 2 || !at[i - 1] || !at[i - 2];
      for (let fr = 0; fr < 2; fr++) {
        const d = sh[fr].data;
        const p = i << 2;
        let c: [number, number, number, number] | null = null;
        if (kind === 'lava') {
          if (landAbove) c = [40, 10, 4, 140];
          else if (wv < 0.54 + fr * 0.02 && wv >= 0.5 + fr * 0.02) c = [255, 230, 140, 200];
          else if (wv > 0.8) c = [255, 200, 90, 60];
        } else {
          if (landAbove) c = [10, 34, 60, 110];
          else if (landLeft) c = [16, 44, 76, 70];
          else if (wv < 0.53 + fr * 0.025 && wv >= 0.5 + fr * 0.025) c = [236, 250, 255, 200];
          else if (wv < 0.6) c = [176, 232, 250, 80];
          else if (wv > 0.84) c = [12, 40, 104, 56];
        }
        if (c) { d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = c[3]; }
      }
    }
  }
  const [mc, mg] = canvas(w, h);
  mg.putImageData(mask, 0, 0);
  const shore = sh.map((d) => { const [sc, sg] = canvas(w, h); sg.putImageData(d, 0, 0); return sc; });
  const tiles: number[] = [];
  m.tiles.forEach((t, i) => { if (test(t) && t !== T.BRIDGE) tiles.push(i); });
  return { kind, mask: mc, shore, tiles, tex: img };
}

function drawBridges(m: MapData): HTMLCanvasElement {
  const [c, g] = canvas(m.w * TILE, m.h * TILE);
  for (let ty = 0; ty < m.h; ty++) {
    for (let tx = 0; tx < m.w; tx++) {
      if (tileAt(m, tx, ty) !== T.BRIDGE) continue;
      const x = tx * TILE;
      const y = ty * TILE;
      const vertical = tileAt(m, tx, ty - 1) === T.BRIDGE || tileAt(m, tx, ty + 1) === T.BRIDGE;
      g.fillStyle = 'rgba(10,30,50,0.35)';
      g.fillRect(x + 2, y + 4, TILE, TILE);
      if (vertical) {
        for (let k = 0; k < 4; k++) {
          g.fillStyle = '#5a3a20'; g.fillRect(x + 2, y + k * 8, 28, 8);
          g.fillStyle = k % 2 ? '#a87444' : '#b8844e'; g.fillRect(x + 3, y + k * 8 + 1, 26, 6);
          g.fillStyle = '#d4a068'; g.fillRect(x + 3, y + k * 8 + 1, 26, 1);
        }
        g.fillStyle = '#4a2c18'; g.fillRect(x, y, 3, TILE); g.fillRect(x + 29, y, 3, TILE);
      } else {
        for (let k = 0; k < 4; k++) {
          g.fillStyle = '#5a3a20'; g.fillRect(x + k * 8, y + 4, 8, 24);
          g.fillStyle = k % 2 ? '#a87444' : '#b8844e'; g.fillRect(x + k * 8 + 1, y + 5, 6, 22);
          g.fillStyle = '#d4a068'; g.fillRect(x + k * 8 + 1, y + 5, 1, 22);
        }
        g.fillStyle = '#4a2c18'; g.fillRect(x, y + 2, TILE, 3); g.fillRect(x, y + 27, TILE, 3);
      }
    }
  }
  return c;
}

/** 影・草の株・花・小石・段差・階段・カウンター・マットなどを焼き込む */
function decorate(g: CanvasRenderingContext2D, m: MapData, art: FieldArt, theme: Theme, pathF: Float32Array | undefined): void {
  const w = m.w * TILE;
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < m.h * TILE ? y * w + x : 0);
  const open = (x: number, y: number) => !pathF || pathF[at(x, y)] < 0.4;
  const shadow = theme === 'snow' ? 'rgba(40,60,100,0.22)' : theme === 'cave' || theme === 'volcano' ? 'rgba(0,0,0,0.35)' : 'rgba(8,28,12,0.26)';
  for (let ty = 0; ty < m.h; ty++) {
    for (let tx = 0; tx < m.w; tx++) {
      const t = tileAt(m, tx, ty);
      const x = tx * TILE;
      const y = ty * TILE;
      const hr = hash(tx, ty, 5);
      if (t === T.FLOWERS) {
        const f = art.props.flowers;
        g.drawImage(f, x + 3 + Math.floor(hash(tx, ty, 6) * 6), y + 4 + Math.floor(hash(tx, ty, 7) * 6));
      } else if (t === T.GRASS2 && hr < 0.3 && open(x + 16, y + 16)) {
        const f = art.props.tufts;
        g.drawImage(f, x + Math.floor(hash(tx, ty, 8) * 4) - 1, y + 4 + Math.floor(hash(tx, ty, 9) * 4));
      }
      if (t === T.GRASS || t === T.GRASS2) {
        const n = hr < 0.1 ? 2 : hr < 0.3 ? 1 : 0;
        for (let k = 0; k < n; k++) {
          const fx = x + 4 + Math.floor(hash(tx, ty, 20 + k) * 24);
          const fy = y + 4 + Math.floor(hash(tx, ty, 30 + k) * 24);
          if (!open(fx, fy)) continue;
          const pal = [['#fbf8ee', '#d8d4c4'], ['#f8d850', '#c8a030'], ['#f49ab8', '#c86a88'], ['#a8c0ff', '#7088d0']][Math.floor(hash(tx, ty, 40 + k) * 4)];
          g.fillStyle = pal[0];
          g.fillRect(fx, fy - 1, 1, 3);
          g.fillRect(fx - 1, fy, 3, 1);
          g.fillStyle = pal[1];
          g.fillRect(fx, fy, 1, 1);
          g.fillStyle = 'rgba(20,60,20,0.35)';
          g.fillRect(fx, fy + 2, 1, 1);
        }
      }
      if (t === T.PATH || t === T.DIRT || t === T.CAVE || t === T.SAND || t === T.ASH) {
        const pebble = t === T.SAND ? ['#f0e0c8', '#fff8e8'] : t === T.CAVE || t === T.ASH ? ['#80746c', '#a09488'] : ['#c8b090', '#e8d8b8'];
        for (let k = 0; k < 3; k++) {
          if (hash(tx, ty, 50 + k) > 0.55) continue;
          const sx = x + 2 + Math.floor(hash(tx, ty, 60 + k) * 28);
          const sy = y + 2 + Math.floor(hash(tx, ty, 70 + k) * 28);
          if (t === T.PATH && pathF && pathF[at(sx, sy)] < 0.62) continue;
          g.fillStyle = pebble[0];
          g.fillRect(sx, sy, 2, 1);
          g.fillStyle = pebble[1];
          g.fillRect(sx, sy, 1, 1);
          g.fillStyle = 'rgba(40,24,12,0.45)';
          g.fillRect(sx, sy + 1, 2, 1);
        }
      }
      if (t === T.SNOW && hr < 0.08) { g.fillStyle = '#ffffff'; g.fillRect(x + Math.floor(hash(tx, ty, 9) * 30), y + Math.floor(hash(tx, ty, 10) * 30), 1, 1); }
      // 段差（下向き。下の段へ飛び降りられる）
      if (t === T.LEDGE) {
        const left = tileAt(m, tx - 1, ty) === T.LEDGE;
        const right = tileAt(m, tx + 1, ty) === T.LEDGE;
        g.fillStyle = 'rgba(30,50,20,0.55)';
        g.fillRect(x + (left ? 0 : 3), y + 20, TILE - (left ? 0 : 3) - (right ? 0 : 3), 10);
        g.fillStyle = theme === 'snow' ? '#dce8f4' : '#9ac070';
        g.fillRect(x + (left ? 0 : 3), y + 18, TILE - (left ? 0 : 3) - (right ? 0 : 3), 3);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(x + (left ? 0 : 3), y + 29, TILE - (left ? 0 : 3) - (right ? 0 : 3), 2);
      }
      if (t === T.STAIRS) {
        for (let k = 0; k < 4; k++) {
          g.fillStyle = k % 2 ? '#8a7a6a' : '#a89888';
          g.fillRect(x + 2, y + k * 8, 28, 7);
          g.fillStyle = '#5a4a3a';
          g.fillRect(x + 2, y + k * 8 + 7, 28, 1);
        }
      }
      if (t === T.COUNTER) {
        const below = tileAt(m, tx, ty + 1) !== T.COUNTER;
        g.fillStyle = '#5a3a24';
        g.fillRect(x, y + 2, TILE, below ? 28 : 30);
        g.fillStyle = '#c89058';
        g.fillRect(x, y + 3, TILE, 14);
        g.fillStyle = '#e0b07a';
        g.fillRect(x, y + 3, TILE, 2);
        if (below) { g.fillStyle = '#a06c3c'; g.fillRect(x, y + 17, TILE, 12); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 29, TILE, 3); }
      }
      if (t === T.MAT) {
        g.fillStyle = '#7a2a28'; g.fillRect(x + 1, y + 6, 30, 22);
        g.fillStyle = '#c84a40'; g.fillRect(x + 3, y + 8, 26, 18);
        g.fillStyle = '#e8b060'; g.fillRect(x + 5, y + 10, 22, 1); g.fillRect(x + 5, y + 23, 22, 1);
      }
      // 物の影（光は左上から。影は右下へ少しずらす）
      if (t === T.TREE || t === T.PINE) crispEllipse(g, x + 18, y + 28, 21, 6, shadow);
      else if (t === T.PALM) crispEllipse(g, x + 20, y + 28, 18, 5, shadow);
      else if (t === T.ROCK) crispEllipse(g, x + 18, y + 27, 14, 4, shadow);
      else if (t === T.SIGN) crispEllipse(g, x + 17, y + 28, 9, 3, shadow);
      else if (t === T.RUIN) crispEllipse(g, x + 19, y + 28, 16, 5, shadow);
      else if (t === T.FENCE) { g.fillStyle = shadow; g.fillRect(x, y + 27, TILE, 3); }
    }
  }
  for (const o of m.def.objects ?? []) {
    if (!present(o, {})) { /* フラグで消える物も影は描かない（消えたあとに残らないように） */ }
    const x = o.x * TILE;
    const y = o.y * TILE;
    if (o.kind === 'building' && !o.hideIf && !o.showIf) {
      const b = BUILDINGS[o.sprite];
      g.fillStyle = shadow;
      g.fillRect(x + 4, y + b.h * TILE - 3, b.w * TILE - 2, 6);
      g.fillRect(x + b.w * TILE - 4, y + 46, 8, b.h * TILE - 46);
    } else if (o.kind === 'decor' && o.solid && !o.hideIf && !o.showIf) {
      const img = propImage(art, o.sprite);
      crispEllipse(g, x + Math.max(16, img.width / 2) + 1, y + 28, Math.min(30, img.width / 2 - 2), 4, shadow);
    }
  }
}

/** 水・溶岩を描く（見えている範囲だけ）。scratch は画面と同じ大きさの作業用キャンバス */
export function drawLiquids(ctx: CanvasRenderingContext2D, gr: Ground, scratch: HTMLCanvasElement,
  camX: number, camY: number, frame: number, mapW: number, offX = 0, offY = 0): void {
  for (const lq of gr.liquids) {
    const s = scratch.getContext('2d')!;
    const pattern = s.createPattern(lq.tex, 'repeat')!;
    const slow = lq.kind === 'lava' ? 2.2 : 1;
    const ox = Math.round(Math.sin(frame / (70 * slow)) * 3);
    const oy = Math.round(Math.cos(frame / (93 * slow)) * 2);
    s.globalCompositeOperation = 'copy';
    s.save();
    s.translate(-camX + ox, -camY + oy);
    s.fillStyle = pattern;
    s.fillRect(camX - ox, camY - oy, W, H);
    s.restore();
    s.globalCompositeOperation = 'destination-in';
    s.drawImage(lq.mask, -camX, -camY);
    s.globalCompositeOperation = 'source-over';
    ctx.drawImage(scratch, offX, offY);
    ctx.drawImage(lq.shore[Math.floor(frame / 40) % 2], -camX + offX, -camY + offY);
    // きらめき（溶岩は泡）
    for (const ti of lq.tiles) {
      const tx = ti % mapW;
      const ty = Math.floor(ti / mapW);
      const sx = tx * TILE - camX + offX;
      const sy = ty * TILE - camY + offY;
      if (sx < -TILE || sy < -TILE || sx > W || sy > H) continue;
      for (let k = 0; k < 2; k++) {
        const phase = (frame / 6 + hash(tx, ty, 80 + k) * 64) % 64;
        if (phase > 6) continue;
        const px = sx + 4 + Math.floor(hash(tx, ty, 90 + k) * 24);
        const py = sy + 6 + Math.floor(hash(tx, ty, 95 + k) * 20);
        const big = phase > 2 && phase < 4;
        ctx.fillStyle = lq.kind === 'lava' ? '#ffe080' : '#f4fcff';
        ctx.fillRect(px, py, 1, 1);
        if (big) { ctx.fillRect(px - 1, py, 3, 1); ctx.fillRect(px, py - 1, 1, 3); }
      }
    }
  }
}

/** テクスチャの画像（ImageData → canvas）。テストや UI で使う */
export function texCanvas(d: ImageData): HTMLCanvasElement {
  const [c, g] = canvas(d.width, d.height);
  g.putImageData(d, 0, 0);
  return c;
}

export { pixels };
