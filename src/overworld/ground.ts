/**
 * 地面を かたまり（16×16 マス = 512×512 ドット）ごとに 焼く（docs/v2/FEATURES.md §12）。
 *  - 地面の種類（草・道・石畳・砂・雪・洞窟・土・灰・床…）ごとにテクスチャ（256×256、継ぎ目なし）を敷く。
 *  - 種類の境目は、タイルの形をぼかしてノイズで揺らし、いちばん強い種類をえらぶ → 角が丸く、ゆるく波打つ境界。
 *    屋内（床・タイル・壁）はぼかさず、格子どおりにくっきり。
 *  - 草地は 2 種類のテクスチャを大きなまだらで混ぜ、草むらの下・森の床を暗くする（v0.5 の村と同じ）。
 *  - 崖・洞窟の壁（X）は、上面と正面（南向きの壁面）を描き分けて立体に見せる。屋内の壁（|）も同じ考え方。
 *  - 水と溶岩は毎フレーム描く（drawGroundLayers）。テクスチャをゆらして形で切り抜き、岸の影・泡を重ねる。
 *  - 橋は水の上に描くので別の層（over）。
 *
 * かたまり描き:
 *  - ぼかし・ノイズ・崖の正面の長さ・飾りの位置は、すべて「マップ全体の座標」で計算する。かたまりのまわりに
 *    余白（ぼかしの半径の 2 倍・水のゆらぎの幅・崖の正面の長さ・となりのマスからはみ出す飾り）をとって計算するので、
 *    マップを 1 枚で焼いていたころと 1 ドットも変わらず、つなぎ目は見えない
 *    （tests/groundChunks.test.ts・tools/dev/groundcheck.mjs で確かめる）。
 *  - 画面に入るかたまりはその場で焼く。まわり（PREFETCH）は動いている向きを先に、1 回の描画で数ミリ秒ずつ
 *    少しずつ焼く（焼く手順は generator で細かく区切ってある）。MAX_CHUNKS 枚をこえたら、いちばん長く使っていないものから捨てる。
 *  - 水・溶岩の形と岸の層、橋の層もかたまりごと（中身のある四角だけの大きさ）。マップ全体の大きさの絵は作らない。
 *  - 焼くときの大きな配列（ぼかした場など）は使いまわす（作って捨てるとガベージコレクションでコマが止まる）。
 *  - 重さは tools/dev/bigmapshot.mjs（開発用の 160×160 のマップを iPad に にせた画面で走る）で はかる。
 */
import { H, W } from '../engine/screen';
import type { Theme } from '../world/types';
import { BUILDINGS } from '../world/assets';
import { pixels, propImage, texture, type FieldArt, type Img } from './art';
import { type MapData, baseTileAt as tileAt } from './map';
import { bayer, GROUND_OF, hash, T, TILE, valueNoise } from './tiles';

/** かたまりの 1 辺（マス） */
export const CHUNK = 16;
/** かたまりの 1 辺（ドット） */
export const CHUNK_PX = CHUNK * TILE;
/** 残しておく かたまりの 数の 上限（こえたら いちばん 長く 使っていない ものから 捨てる） */
export const MAX_CHUNKS = 24;
/** 先読みする 画面の まわりの 幅（ドット） */
export const PREFETCH = CHUNK_PX;
/** 先読みに 1 回の 描画で 使ってよい 時間（ミリ秒） */
export const PREFETCH_MS = 4;

/** 画素の 四角（マップ全体の ドット座標） */
export interface Rect { x: number; y: number; w: number; h: number }

type LiquidKind = 'water' | 'lava';

/** 水・溶岩の 層（かたまりの 中で 中身の ある 四角だけ。x・y は マップの ドット） */
export interface ChunkLiquid {
  x: number;
  y: number;
  /** 水・溶岩の 形（不透明な ところ） */
  mask: HTMLCanvasElement;
  /** 水面の上に重ねる浅瀬・岸の影・泡（泡の位置が違う 2 コマ） */
  shore: HTMLCanvasElement[];
}

export interface Chunk {
  key: number;
  rect: Rect;
  base: HTMLCanvasElement;
  /** plan.liquids と 同じ 並び（その かたまりに 無ければ null） */
  liquids: (ChunkLiquid | null)[];
  /** 水の上に描く層（橋）。x・y は マップの ドット */
  over: { x: number; y: number; c: HTMLCanvasElement } | null;
}

/** 焼いた 回数・時間（開発用の 計測。tools/dev/bigmapshot.mjs が 読む） */
export interface GroundStats {
  baked: number;
  /** その場で 焼いた（先読みが 間に合わなかった）数 */
  sync: number;
  evicted: number;
  /** 1 かたまりを 焼く 時間（ミリ秒。区切った ぶんの 合計）: 合計・最大 */
  bakeMs: number;
  maxBakeMs: number;
  /** 先読みの 1 回の 区切りの 最大（ミリ秒。その場で 焼いた ぶんは 入らない） */
  maxSliceMs: number;
  /** 同時に 持っていた かたまりの 最大 */
  peak: number;
  /** いま 持っている かたまりの 画素の 数（地面・水・橋の 層の 合計。× 4 バイトが だいたいの メモリ） */
  pixels: number;
  peakPixels: number;
}

export interface Ground {
  plan: GroundPlan;
  art: FieldArt;
  /** 水・溶岩の テクスチャの 絵（plan.liquids と 同じ 並び） */
  liquidTex: Img[];
  cols: number;
  rows: number;
  /** 焼いた かたまり（Map の 並びが 使った 順。前ほど 古い） */
  chunks: Map<number, Chunk>;
  /** 残しておく かたまりの 数の 上限（ふつうは MAX_CHUNKS） */
  max: number;
  /** 先読みで 焼いている とちゅうの かたまり */
  job: { key: number; it: Generator<void, Chunk, void>; ms: number } | null;
  /** 前の 画面の まんなか と 動いている 向き（先読みの 順） */
  last: { x: number; y: number } | null;
  dir: [number, number];
  stats: GroundStats;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** 絵の メモリを すぐ 返す（Safari は 大きさを 0 に しないと なかなか 返さない） */
function release(c: HTMLCanvasElement): void {
  c.width = 0;
  c.height = 0;
}

function clip(r: Rect, pw: number, ph: number): Rect {
  const x = Math.max(0, r.x);
  const y = Math.max(0, r.y);
  return { x, y, w: Math.max(0, Math.min(pw, r.x + r.w) - x), h: Math.max(0, Math.min(ph, r.y + r.h) - y) };
}

function grow(r: Rect, d: number): Rect {
  return { x: r.x - d, y: r.y - d, w: r.w + 2 * d, h: r.h + 2 * d };
}

/**
 * valueNoise(x, y, cell, seed) を x = x0 … x0 + n - 1 の 1 行ぶん まとめて 計算する（out[i] が x0 + i）。
 * 計算の 式と 順番は valueNoise と 同じなので 値も 同じ。マスの 角の 乱数を 使いまわすぶん 速い。
 */
function noiseRow(out: Float64Array, x0: number, n: number, y: number, cell: number, seed: number): Float64Array {
  const fy = y / cell;
  const y0 = Math.floor(fy);
  const ty = fy - y0;
  const sy = ty * ty * (3 - 2 * ty);
  let cx = NaN;
  let a = 0, b = 0, c = 0, d = 0;
  for (let i = 0; i < n; i++) {
    const fx = (x0 + i) / cell;
    const xx = Math.floor(fx);
    if (xx !== cx) {
      cx = xx;
      a = hash(xx, y0, seed); b = hash(xx + 1, y0, seed); c = hash(xx, y0 + 1, seed); d = hash(xx + 1, y0 + 1, seed);
    }
    const tx = fx - xx;
    const sx = tx * tx * (3 - 2 * tx);
    out[i] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  }
  return out;
}

/**
 * 端を引き伸ばすボックスぼかし（横→縦を passes 回）。
 * 足し算（acc）は 誤差なしで 進む（値は 0/1 から 何回か 1/(2r+1) を かけた float32 で、どれも 細かい 2 の べきの 倍数。
 * 窓の 和は float64 の 桁に おさまる）。なので 結果は 窓の 中身だけで 決まり、足す 順番や 計算を 始める 場所に よらない。
 * 縦の ぼかしは 列ごとの 和を 配列に もって 行の 順に 進める（メモリを 順に 読むので 速い）。
 */
function* blur(src: Float32Array<ArrayBuffer>, w: number, h: number, r: number, passes: number): Generator<void, Float32Array<ArrayBuffer>, void> {
  if (r <= 0) return src;
  // 横の 結果は 使いまわしの 入れ物へ、縦で src に もどす（1 回の 横・縦の あいだでは 止まらないので 1 つを みんなで 使える。
  // 止まるのは 縦が おわって 値が src に もどってから）
  const a = src;
  const norm = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p++) {
    if (blurTmp.length < w * h) blurTmp = new Float32Array(w * h);
    if (blurAcc.length < w) blurAcc = new Float64Array(w);
    const b = blurTmp;
    const acc = blurAcc;
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let s = 0;
      for (let i = -r; i <= r; i++) s += a[o + Math.min(w - 1, Math.max(0, i))];
      for (let x = 0; x < w; x++) {
        b[o + x] = s * norm;
        s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
      }
    }
    acc.fill(0, 0, w);
    for (let i = -r; i <= r; i++) {
      const o = Math.min(h - 1, Math.max(0, i)) * w;
      for (let x = 0; x < w; x++) acc[x] += b[o + x];
    }
    for (let y = 0; y < h; y++) {
      const o = y * w;
      const add = Math.min(h - 1, y + r + 1) * w;
      const sub = Math.max(0, y - r) * w;
      for (let x = 0; x < w; x++) {
        a[o + x] = acc[x] * norm;
        acc[x] += b[add + x] - b[sub + x];
      }
    }
    if (p < passes - 1) yield;
  }
  return a;
}
let blurTmp = new Float32Array(0);
let blurAcc = new Float64Array(0);

// ------------------------------------------------------------ 使いまわす 入れ物
/**
 * 焼くときの 大きな 配列（ぼかした 場など。1 つ 1MB ほど）は 使いまわす。1 かたまりごとに 何十 MB も 作って 捨てると、
 * ガベージコレクションで ときどき コマが 止まる。返されなかった ものは ふつうに 捨てられるだけ。
 */
const spare: ArrayBuffer[] = [];
const SPARE_MAX = 12;

function takeBuf(bytes: number): ArrayBuffer {
  let best = -1;
  for (let i = 0; i < spare.length; i++) {
    if (spare[i].byteLength >= bytes && (best < 0 || spare[i].byteLength < spare[best].byteLength)) best = i;
  }
  return best < 0 ? new ArrayBuffer(bytes) : spare.splice(best, 1)[0];
}

/** 0 で うめた 配列（長さ n。使いまわしの 入れ物から） */
function f32(n: number): Float32Array<ArrayBuffer> {
  return new Float32Array(takeBuf(n * 4), 0, n).fill(0);
}

function f64(n: number): Float64Array<ArrayBuffer> {
  return new Float64Array(takeBuf(n * 8), 0, n).fill(0);
}

/** 使いおわった 配列を 返す（同じ ものを 2 回 返さない こと） */
function give(a: { buffer: ArrayBufferLike }): void {
  if (spare.length < SPARE_MAX) spare.push(a.buffer as ArrayBuffer);
}

/** 使いおわった 場を 返す（何も ない 場は 返さない。2 回 よんでも よい） */
function drop(f: Field | null): void {
  if (!f?.own) return;
  f.own = false;
  give(f.d);
}

/** 四角の 中の 値（マップ全体の 座標 (x, y) は d[(y - y0) * w + (x - x0)]） */
export interface Field {
  d: Float32Array; x0: number; y0: number; w: number;
  /** 使いまわしの 入れ物を 使っている（drop で 返す）。false なら 何も ない 場（0 ばかり） */
  own: boolean;
}

/** 何も ない 場（0 ばかり。書きこまない） */
let zeros = new Float32Array(0);

/**
 * タイルの種類で 0/1 の画素マスクを作ってぼかした場の、want の中の値。
 * ぼかしは 横・縦を 2 回ずつ（半径 r）なので、まわりに 2r の 余白を とって 計算すれば、want の中は
 * マップ全体で 計算したときと 同じ 値になる（足し算は 誤差なしで 進む: 値は 細かい 2 の べきの 倍数で、
 * float64 の 桁に おさまる）。マップの はしでは 余白を マップで 切るので、はしを 引き伸ばす ところも 同じ。
 */
function* fieldIn(p: GroundPlan, test: (t: number) => boolean, r: number, want: Rect): Generator<void, Field, void> {
  const pad = r > 0 ? 2 * r : 0;
  const x0 = Math.max(0, want.x - pad);
  const y0 = Math.max(0, want.y - pad);
  const x1 = Math.min(p.pw, want.x + want.w + pad);
  const y1 = Math.min(p.ph, want.y + want.h + pad);
  const w = x1 - x0;
  const h = y1 - y0;
  const m = p.m;
  let f: Float32Array<ArrayBuffer> | null = null;
  for (let ty = Math.floor(y0 / TILE); ty < Math.ceil(y1 / TILE); ty++) {
    for (let tx = Math.floor(x0 / TILE); tx < Math.ceil(x1 / TILE); tx++) {
      if (!test(m.tiles[ty * m.w + tx])) continue;
      f ??= f32(w * h);
      const a = Math.max(x0, tx * TILE) - x0;
      const b = Math.min(x1, tx * TILE + TILE) - x0;
      for (let y = Math.max(y0, ty * TILE); y < Math.min(y1, ty * TILE + TILE); y++) f.fill(1, (y - y0) * w + a, (y - y0) * w + b);
    }
  }
  if (!f) {
    if (zeros.length < w * h) zeros = new Float32Array(w * h);
    return { d: zeros, x0, y0, w, own: false };
  }
  return { d: yield* blur(f, w, h, r, 2), x0, y0, w, own: true };
}

/**
 * 低い周波数のノイズで読む位置をずらし、元の値との小さいほうを取る（rect の中だけ。f は rect ＋ amp の広さがいる）。
 * 形のふちが内側にだけゆるく波打つ（水がとなりの歩けるタイルにはみ出さない）。
 */
function* biteInward(f: Field, rect: Rect, amp: number, cell: number, seed: number, pw: number, ph: number): Generator<void, Float32Array, void> {
  const out = f32(rect.w * rect.h);
  const nx = new Float64Array(rect.w);
  const ny = new Float64Array(rect.w);
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    if ((y - rect.y) % (BAND * 4) === BAND * 4 - 1) yield;
    const fo = (y - f.y0) * f.w - f.x0;
    const o = (y - rect.y) * rect.w - rect.x;
    let ready = false;
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      const v = f.d[fo + x];
      if (v <= 0) continue;
      if (!ready) { noiseRow(nx, rect.x, rect.w, y, cell, seed); noiseRow(ny, rect.x, rect.w, y, cell, seed + 1); ready = true; }
      const sx = Math.min(pw - 1, Math.max(0, Math.round(x + (nx[x - rect.x] - 0.5) * 2 * amp)));
      const sy = Math.min(ph - 1, Math.max(0, Math.round(y + (ny[x - rect.x] - 0.5) * 2 * amp)));
      out[o + x] = Math.min(v, f.d[(sy - f.y0) * f.w + sx - f.x0]);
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
    case 'beach': case 'sea': case 'desert': case 'fog_sea': return 'sand';
    case 'snow': return 'snow';
    case 'cave': return 'cave';
    case 'volcano': return 'ash';
    case 'canyon': return 'dirt';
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
    case 'village': case 'field': case 'forest': case 'mountain': case 'sky': case 'shrine': case 'city': case 'highland': return 'grass';
    case 'beach': case 'sea': case 'fog_sea': return 'grass';
    default: return 'rock'; // canyon も あかい いわ（谷底の 土と みわける）
  }
}

const INDOOR_KINDS = new Set(['floor', 'tilef', 'iwall', 'void']);
/** 地面の種類を重ねる順（あとのものほど上。道や石畳は草や砂の上に） */
const LAYER = ['grass', 'snow', 'sand', 'dirt', 'ash', 'cave', 'ruinfloor', 'ice', 'path', 'pave', 'floor', 'tilef', 'cloud', 'void', 'iwall', 'wall'];
/** 中身の物が上にのるタイル（下の地面はテーマで決まる） */
const OBJECT_TILES = new Set<number>([T.TREE, T.ROCK, T.RUIN, T.SIGN, T.FENCE, T.TALL, T.PINE, T.PALM, T.WATER, T.DEEP, T.LAVA, T.BRIDGE]);

// ------------------------------------------------------------ マップごとの 用意（テクスチャ・種類の 並び）
interface LiquidPlan { kind: LiquidKind; test: (t: number) => boolean; bank: Uint8ClampedArray }

/** マップに 1 つ。どの かたまりを 焼くときも 同じ もの（マップ全体で 決まる 種類の 並び など）を 使う */
export interface GroundPlan {
  m: MapData;
  theme: Theme;
  /** マップの 大きさ（ドット） */
  pw: number;
  ph: number;
  dflt: string;
  topKind: string;
  kindOf: (t: number) => string;
  /** 境目を 決める 地面の 種類（マップ全体に 出てくる もの。重ねる 順） */
  layerKinds: string[];
  tex: Record<string, Uint8ClampedArray>;
  dfTex: Uint8ClampedArray;
  hasGrass: boolean;
  hasCloud: boolean;
  hasWall: boolean;
  hasBridge: boolean;
  liquids: LiquidPlan[];
}

function kindOfFn(theme: Theme, dflt: string): (t: number) => string {
  return (t) => {
    if (OBJECT_TILES.has(t)) return dflt;
    if (t === T.MAT || t === T.COUNTER || t === T.STAIRS) return theme === 'indoor' ? 'floor' : dflt;
    const k = GROUND_OF[t] ?? dflt;
    if (k === 'grass' && dflt !== 'grass' && t !== T.GRASS && t !== T.GRASS2 && t !== T.FLOWERS) return dflt;
    return k;
  };
}

function mapKinds(m: MapData): Set<string> {
  const theme = m.def.theme;
  const kindOf = kindOfFn(theme, themeGround(theme));
  const kinds = new Set<string>();
  for (const t of m.tiles) kinds.add(kindOf(t));
  if (kinds.has('wall')) kinds.add(cliffTop(theme));
  if (m.tiles.includes(T.WATER) || m.tiles.includes(T.DEEP)) kinds.add('path');
  return kinds;
}

/** そのマップで 読む テクスチャの 名前（無いものは art.ts の texture がコードで作る） */
export function groundTextures(m: MapData): string[] {
  const kinds = mapKinds(m);
  const texNames = new Set<string>([...kinds].filter((k) => k !== 'void' && k !== 'wall' && k !== 'cloud'));
  if (kinds.has('grass')) { texNames.add('grassDark'); texNames.add('path'); }
  if (kinds.has('wall')) texNames.add('rock');
  if (kinds.has('cloud')) texNames.add('cloud');
  if (kinds.has('iwall')) texNames.add('floor');
  // 水の きしと 雲の 上の 島の 断面の 絵（書いた マップだけ）
  if (m.def.groundTex?.soil) texNames.add('soil');
  return [...texNames];
}

/** マップの 用意（tex は groundTextures の 名前 → 256×256 の 画素） */
export function makePlan(m: MapData, tex: Record<string, Uint8ClampedArray>): GroundPlan {
  const theme = m.def.theme;
  const dflt = themeGround(theme);
  const kinds = mapKinds(m);
  const pa = tex.path;
  const dfTex = tex[dflt] ?? tex.grass ?? pa;
  const liquids: LiquidPlan[] = [];
  const waterTiles = new Set<number>([T.WATER, T.DEEP, T.BRIDGE]);
  if (m.tiles.some((t) => t === T.WATER || t === T.DEEP)) {
    liquids.push({ kind: 'water', test: (t) => waterTiles.has(t), bank: tex.soil ?? shoreTex(theme, tex, pa, dfTex) });
  }
  if (m.tiles.includes(T.LAVA)) liquids.push({ kind: 'lava', test: (t) => t === T.LAVA, bank: tex.ash ?? dfTex });
  return {
    m, theme, pw: m.w * TILE, ph: m.h * TILE, dflt, topKind: cliffTop(theme), kindOf: kindOfFn(theme, dflt),
    layerKinds: LAYER.filter((k) => kinds.has(k) && k !== 'wall'),
    tex, dfTex,
    hasGrass: kinds.has('grass'),
    hasCloud: kinds.has('cloud'),
    hasWall: m.tiles.includes(T.WALL) || m.tiles.includes(T.IWALL),
    hasBridge: m.tiles.includes(T.BRIDGE),
    liquids,
  };
}

function shoreTex(theme: Theme, tex: Record<string, Uint8ClampedArray>, pa: Uint8ClampedArray | undefined, dflt: Uint8ClampedArray): Uint8ClampedArray {
  if (theme === 'beach' || theme === 'sea' || theme === 'fog_sea') return tex.sand ?? dflt;
  if (theme === 'cave') return tex.cave ?? dflt;
  if (theme === 'snow') return tex.snow ?? dflt;
  return pa ?? dflt;
}

// ------------------------------------------------------------ かたまりの 画素（画面を 使わない。テストでも 動く）
/** 水・溶岩の ある 四角（マップの ドット）と、その中の 形・岸の 層 */
export interface LiquidPixels {
  box: Rect;
  /** box の 中: 1 = 水・溶岩 */
  at: Uint8Array;
  /** box の 中の 岸の影・泡（2 コマ。RGBA） */
  shore: Uint8ClampedArray<ArrayBuffer>[];
}

export interface ChunkPixels {
  rect: Rect;
  /** 地面の 色（RGBA） */
  rgba: Uint8ClampedArray<ArrayBuffer>;
  /** plan.liquids と 同じ 並び（その かたまりに 無ければ null） */
  liquids: (LiquidPixels | null)[];
  /** 飾り（decorate）で 使う 道の 場（かたまり ＋ 1 マス）。道の 無い マップは null */
  pathF: Field | null;
}

/** 一度に 計算する 行の 数（この ごとに 区切る） */
const BAND = 32;

/**
 * rect（マップの ドット）の 地面の 画素を 作る。yield の ところで 区切って よい（先読みで 少しずつ 進める）。
 * マップ全体を rect に すれば、1 枚で 焼いていたころと 同じ 計算に なる。
 */
export function* bakePixels(p: GroundPlan, rect: Rect): Generator<void, ChunkPixels, void> {
  const { theme, tex } = p;
  // 道の 場は 飾り（となりの マスまで）でも 使う
  const deco = clip(grow(rect, TILE), p.pw, p.ph);
  const fields: Field[] = [];
  for (const k of p.layerKinds) {
    const crisp = INDOOR_KINDS.has(k) || theme === 'indoor';
    fields.push(yield* fieldIn(p, (t) => p.kindOf(t) === k || (k === p.topKind && t === T.WALL), crisp ? 0 : k === 'path' ? 8 : 7, k === 'path' ? deco : rect));
    yield;
  }
  const tallF = p.hasGrass ? yield* fieldIn(p, (t) => t === T.TALL, 6, rect) : null;
  yield;
  const treeF = yield* fieldIn(p, (t) => t === T.TREE || t === T.PINE, 10, rect);
  yield;
  const wallMask = yield* wallMaskIn(p, rect);
  yield;

  const nk = p.layerKinds.length;
  const kindIndoor = p.layerKinds.map((k) => INDOOR_KINDS.has(k) || theme === 'indoor');
  const kindOrder = p.layerKinds.map((k) => LAYER.indexOf(k) * 0.0001);
  const fo = new Int32Array(nk);
  const rgba = new Uint8ClampedArray(rect.w * rect.h * 4);
  const o = rgba;
  const ga = tex.grass;
  const gb = tex.grassDark;
  const pa = tex.path;
  const rock = tex.rock;
  const dfTex = p.dfTex;
  const ph = p.ph;
  // ノイズは 1 行ずつ まとめて（valueNoise と 同じ 値）
  const rw = rect.w;
  const nA = new Float64Array(rw), nB = new Float64Array(rw), nPatch = new Float64Array(rw), nPatch2 = new Float64Array(rw);
  const nLum = new Float64Array(rw), nSky = new Float64Array(rw), nSky2 = new Float64Array(rw);
  const hasCloud = p.layerKinds.includes('cloud');
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let k = 0; k < nk; k++) fo[k] = (y - fields[k].y0) * fields[k].w - fields[k].x0;
    const treeO = (y - treeF.y0) * treeF.w - treeF.x0;
    const tallO = tallF ? (y - tallF.y0) * tallF.w - tallF.x0 : 0;
    const row = (y - rect.y) * rect.w - rect.x;
    noiseRow(nA, rect.x, rw, y, 11, 21);
    noiseRow(nB, rect.x, rw, y, 4, 22);
    noiseRow(nLum, rect.x, rw, y, 150, 9);
    if (ga && gb) { noiseRow(nPatch, rect.x, rw, y, 88, 7); noiseRow(nPatch2, rect.x, rw, y, 21, 8); }
    if (hasCloud) { noiseRow(nSky, rect.x, rw, y, 40, 77); noiseRow(nSky2, rect.x, rw, y, 12, 78); }
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      const ti = (((y & 255) << 8) | (x & 255)) << 2;
      const xi = x - rect.x;
      const n1 = nA[xi] - 0.5;
      const n2 = nB[xi] - 0.5;
      // どの地面か: ぼかした場＋ノイズがいちばん強い種類（屋内はノイズなし）
      let bi = 0;
      let bestV = -9;
      let second = -9;
      for (let k = 0; k < nk; k++) {
        const v = fields[k].d[fo[k] + x] + (kindIndoor[k] ? 0 : n1 * 0.18 + n2 * 0.07) + kindOrder[k];
        if (v > bestV) { second = bestV; bestV = v; bi = k; } else if (v > second) second = v;
      }
      const best = p.layerKinds[bi];
      const treeV = treeF.d[treeO + x];
      let r = 0, g = 0, b = 0;
      if (best === 'grass' && ga && gb) {
        const patch = nPatch[xi] + (nPatch2[xi] - 0.5) * 0.3;
        const dark = patch > 0.63 + (bayer(x, y) - 0.5) * 0.1;
        const src = dark ? gb : ga;
        r = src[ti]; g = src[ti + 1]; b = src[ti + 2];
        const lum = 1 + (nLum[xi] - 0.5) * 0.12;
        r *= lum; g *= lum; b *= lum;
        const tv = treeV + n1 * 0.2;
        if (tv > 0.55) { r = gb[ti] * 0.7; g = gb[ti + 1] * 0.72; b = gb[ti + 2] * 0.7; }
        if (tallF) {
          const tl = tallF.d[tallO + x] + n1 * 0.34 + n2 * 0.1;
          if (tl > 0.5) { r = gb[ti] * 0.78; g = gb[ti + 1] * 0.82; b = gb[ti + 2] * 0.78; }
          else if (tl > 0.38 && bayer(x, y) < (tl - 0.38) / 0.12) { r = gb[ti] * 0.9; g = gb[ti + 1] * 0.94; b = gb[ti + 2] * 0.9; }
        }
      } else if (best === 'void') {
        r = 8; g = 8; b = 12;
      } else if (best === 'cloud') {
        const c = tex.cloud;
        const sky = nSky[xi] + (nSky2[xi] - 0.5) * 0.3;
        if (c && sky > 0.56) { r = c[ti]; g = c[ti + 1]; b = c[ti + 2]; }
        else { const t = Math.min(1, y / Math.max(1, ph)); r = 112 + t * 40; g = 168 + t * 30; b = 232; }
      } else {
        const src = tex[best] ?? dfTex;
        r = src[ti]; g = src[ti + 1]; b = src[ti + 2];
        if (theme !== 'indoor' && !INDOOR_KINDS.has(best)) {
          const lum = 1 + (nLum[xi] - 0.5) * 0.1;
          r *= lum; g *= lum; b *= lum;
          if (tallF === null && treeV + n1 * 0.2 > 0.55) { r *= 0.8; g *= 0.8; b *= 0.8; }
        }
      }
      // 境目の縁（屋外だけ。差が小さいところを少し暗く）
      if (theme !== 'indoor' && bestV - second < 0.05 && !INDOOR_KINDS.has(best)) { r *= 0.86; g *= 0.86; b *= 0.85; }
      // 崖・壁
      const i = row + x;
      const wm = wallMask ? wallMask[i] : 0;
      if (wm) {
        const c = wallColor(wm, x, y, ti, rock ?? dfTex, tex, theme, p.topKind);
        if (c) { r = c[0]; g = c[1]; b = c[2]; }
      }
      const q = i << 2;
      o[q] = r; o[q + 1] = g; o[q + 2] = b; o[q + 3] = 255;
    }
    if ((y - rect.y) % BAND === BAND - 1) yield;
  }
  // 浮島のふち（雲の上の地面の下側に、土の断面）
  if (p.hasCloud) islandUnderside(o, p, rect, tex.soil ?? pa ?? dfTex);

  const pathF = p.layerKinds.includes('path') ? fields[p.layerKinds.indexOf('path')] : null;
  for (const f of fields) if (f !== pathF) drop(f);
  drop(tallF);
  drop(treeF);

  const liquids: (LiquidPixels | null)[] = [];
  for (const lq of p.liquids) liquids.push(yield* liquidPixels(p, lq, rect, o));
  return { rect, rgba, liquids, pathF };
}

/**
 * 崖・壁のマスク（rect の中）。0 = 壁でない、1 = 上面、2〜 = 正面（値 - 2 が下のふちからの距離）、
 * 255 = 上のふち（輪郭）、254 = 横のふち。
 * 正面の長さは 下へ FACE ドットまでしか 数えないので、下に FACE + 1 ドットの 余白を とれば マップ全体と 同じに なる。
 */
function* wallMaskIn(p: GroundPlan, rect: Rect): Generator<void, Uint8Array | null, void> {
  if (!p.hasWall) return null;
  const indoor = p.theme === 'indoor';
  // 谷（canyon）は がけが たかい（2 行の がけの ほとんどが 正面）
  const FACE = indoor ? TILE * 2 : p.theme === 'canyon' ? 40 : 26;
  const x0 = Math.max(0, rect.x - 1);
  const y0 = Math.max(0, rect.y - 1);
  const x1 = Math.min(p.pw, rect.x + rect.w + 1);
  const y1 = Math.min(p.ph, rect.y + rect.h + FACE + 1);
  const rw = x1 - x0;
  const f = yield* fieldIn(p, (t) => t === T.WALL || t === T.IWALL, indoor ? 0 : 4, { x: x0, y: y0, w: rw, h: y1 - y0 });
  const inW = new Uint8Array(rw * (y1 - y0));
  for (let y = y0; y < y1; y++) {
    const fo = (y - f.y0) * f.w - f.x0;
    for (let x = x0; x < x1; x++) {
      const fv = f.d[fo + x];
      // ノイズは ±0.2 より 小さいので、場が 0.29 以下なら 壁で なく、0.71 以上なら 壁（計算しなくて よい）
      const v = indoor || fv <= 0.29 || fv >= 0.71 ? fv : fv + (valueNoise(x, y, 14, 31) - 0.5) * 0.3 + (valueNoise(x, y, 5, 32) - 0.5) * 0.1;
      if (v > 0.5) inW[(y - y0) * rw + x - x0] = 1;
    }
  }
  drop(f);
  const mask = new Uint8Array(rect.w * rect.h);
  for (let x = rect.x; x < rect.x + rect.w; x++) {
    let below = 9999; // 下のふちまでの距離
    for (let y = y1 - 1; y >= rect.y; y--) {
      const i = (y - y0) * rw + x - x0;
      if (!inW[i]) { below = 0; continue; }
      below = below === 9999 ? 9999 : below + 1;
      if (y >= rect.y + rect.h) continue; // 下の 余白は 距離を 数える だけ
      let v = below <= FACE ? 2 + Math.min(250, below) : 1;
      if (y > 0 && !inW[i - rw]) v = 255;
      else if ((x > 0 && !inW[i - 1]) || (x < p.pw - 1 && !inW[i + 1])) v = v === 1 ? 254 : v;
      mask[(y - rect.y) * rect.w + x - rect.x] = v;
    }
  }
  return mask;
}

function wallColor(v: number, x: number, y: number, ti: number, rock: Uint8ClampedArray, tex: Record<string, Uint8ClampedArray>, theme: Theme, topKind: string): [number, number, number] | null {
  const indoor = theme === 'indoor';
  const tint: [number, number, number] = theme === 'cave' ? [0.9, 0.82, 0.78] : theme === 'volcano' ? [0.85, 0.66, 0.6]
    : theme === 'canyon' ? [1.04, 0.94, 0.88]
    : theme === 'desert' ? [1.1, 0.98, 0.8]
    : theme === 'fog_sea' ? [0.9, 0.96, 1.0]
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
  const face = theme === 'canyon' ? 40 : 26;
  if (d >= face - 2) return [rock[ti] * 1.05 * tint[0], rock[ti + 1] * 1.05 * tint[1], rock[ti + 2] * 1.05 * tint[2]]; // 崖の肩（明るい）
  const streak = valueNoise(x * 3, y * 0.4, 6, 33) - 0.5;
  const k = 0.5 + (d / face) * 0.32 + streak * 0.16 - (d < 2 ? 0.18 : 0);
  return [rock[ti] * k * tint[0], rock[ti + 1] * k * tint[1], rock[ti + 2] * k * tint[2]];
}

/** 浮島のふち（雲の マスの 上が 地面なら、その マスの 上の ほうに 土の 断面）。rect の 中の マスだけ */
function islandUnderside(o: Uint8ClampedArray, p: GroundPlan, rect: Rect, soil: Uint8ClampedArray): void {
  const m = p.m;
  for (let ty = Math.max(1, rect.y / TILE); ty < (rect.y + rect.h) / TILE; ty++) {
    for (let tx = rect.x / TILE; tx < (rect.x + rect.w) / TILE; tx++) {
      if (tileAt(m, tx, ty) !== T.CLOUD || tileAt(m, tx, ty - 1) === T.CLOUD) continue;
      for (let x = tx * TILE; x < tx * TILE + TILE; x++) {
        const depth = 10 + Math.floor(valueNoise(x, ty, 6, 61) * 18);
        for (let d = 0; d < depth; d++) {
          const y = ty * TILE + d;
          const i = ((y - rect.y) * rect.w + x - rect.x) << 2;
          const ti = (((y & 255) << 8) | (x & 255)) << 2;
          const k = 0.75 - (d / depth) * 0.4;
          o[i] = soil[ti] * k; o[i + 1] = soil[ti + 1] * k * 0.95; o[i + 2] = soil[ti + 2] * k * 0.9;
        }
      }
    }
  }
}

/** 岸の 層の 色（RGBA）: 岸の 影・左の 岸・泡・浅瀬・深み */
const WATER_ABOVE = [10, 34, 60, 110] as const;
const WATER_LEFT = [16, 44, 76, 70] as const;
const WATER_FOAM = [236, 250, 255, 200] as const;
const WATER_SHALLOW = [176, 232, 250, 80] as const;
const WATER_DEEP = [12, 40, 104, 56] as const;
const LAVA_EDGE = [40, 10, 4, 140] as const;
const LAVA_FOAM = [255, 230, 140, 200] as const;
const LAVA_HOT = [255, 200, 90, 60] as const;

/**
 * 水・溶岩の形と岸の層を作り、下の地面（o）に岸を描き込む（rect の 中）。
 * 岸の影は 上 4 ドット・左 2 ドットの 水を 見るので、その 余白も 計算する。
 */
function* liquidPixels(p: GroundPlan, lq: LiquidPlan, rect: Rect, o: Uint8ClampedArray): Generator<void, LiquidPixels | null, void> {
  const ra = clip({ x: rect.x - 2, y: rect.y - 4, w: rect.w + 2, h: rect.h + 4 }, p.pw, p.ph);
  const raw = yield* fieldIn(p, lq.test, 11, clip(grow(ra, 18), p.pw, p.ph));
  if (!raw.own) return null;
  yield;
  const f = yield* biteInward(raw, ra, 18, 52, 41, p.pw, p.ph);
  drop(raw);
  yield;
  const at = new Uint8Array(ra.w * ra.h);
  const wvs = f64(ra.w * ra.h);
  const lava = lq.kind === 'lava';
  const bank = lq.bank;
  let bx0 = Infinity, by0 = Infinity, bx1 = -1, by1 = -1;
  const nA = new Float64Array(ra.w), nB = new Float64Array(ra.w), nC = new Float64Array(ra.w);
  for (let y = ra.y; y < ra.y + ra.h; y++) {
    if ((y - ra.y) % (BAND * 4) === BAND * 4 - 1) yield;
    let ready = false;
    for (let x = ra.x; x < ra.x + ra.w; x++) {
      const i = (y - ra.y) * ra.w + x - ra.x;
      if (f[i] <= 0.3) continue;
      if (!ready) { noiseRow(nA, ra.x, ra.w, y, 26, 23); noiseRow(nB, ra.x, ra.w, y, 11, 21); noiseRow(nC, ra.x, ra.w, y, 4, 22); ready = true; }
      const xi = x - ra.x;
      const wv = f[i] + (nA[xi] - 0.5) * 0.3 + (nB[xi] - 0.5) * 0.08 + (nC[xi] - 0.5) * 0.04;
      const mine = x >= rect.x && y >= rect.y;
      if (wv > 0.5) {
        at[i] = 1;
        wvs[i] = wv;
        if (mine) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
      } else if (wv > 0.37 && mine) {
        const ti = (((y & 255) << 8) | (x & 255)) << 2;
        const q = ((y - rect.y) * rect.w + x - rect.x) << 2;
        const k = wv > 0.47 ? 0.56 : wv > 0.42 ? 0.7 : 0.8;
        o[q] = bank[ti] * k * (lava ? 0.7 : 0.95); o[q + 1] = bank[ti + 1] * k * (lava ? 0.55 : 0.92); o[q + 2] = bank[ti + 2] * k * (lava ? 0.5 : 0.86);
      }
    }
  }
  give(f);
  if (bx1 < 0) { give(wvs); return null; }
  yield;
  const box = { x: bx0, y: by0, w: bx1 - bx0 + 1, h: by1 - by0 + 1 };
  const boxAt = new Uint8Array(box.w * box.h);
  const sh = [new Uint8ClampedArray(box.w * box.h * 4), new Uint8ClampedArray(box.w * box.h * 4)];
  for (let y = box.y; y < box.y + box.h; y++) {
    if ((y - box.y) % (BAND * 4) === BAND * 4 - 1) yield;
    for (let x = box.x; x < box.x + box.w; x++) {
      const i = (y - ra.y) * ra.w + x - ra.x;
      if (!at[i]) continue;
      const bi = (y - box.y) * box.w + x - box.x;
      boxAt[bi] = 1;
      const wv = wvs[i];
      const w = ra.w;
      const landAbove = y < 4 || !at[i - w] || !at[i - 2 * w] || !at[i - 3 * w] || !at[i - 4 * w];
      const landLeft = x < 2 || !at[i - 1] || !at[i - 2];
      for (let fr = 0; fr < 2; fr++) {
        const d = sh[fr];
        const q = bi << 2;
        let c: readonly number[] | null = null;
        if (lava) {
          if (landAbove) c = LAVA_EDGE;
          else if (wv < 0.54 + fr * 0.02 && wv >= 0.5 + fr * 0.02) c = LAVA_FOAM;
          else if (wv > 0.8) c = LAVA_HOT;
        } else {
          if (landAbove) c = WATER_ABOVE;
          else if (landLeft) c = WATER_LEFT;
          else if (wv < 0.53 + fr * 0.025 && wv >= 0.5 + fr * 0.025) c = WATER_FOAM;
          else if (wv < 0.6) c = WATER_SHALLOW;
          else if (wv > 0.84) c = WATER_DEEP;
        }
        if (c) { d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = c[3]; }
      }
    }
  }
  give(wvs);
  return { box, at: boxAt, shore: sh };
}

// ------------------------------------------------------------ かたまりの 絵（画素 → 画面の 絵、飾り・橋）
function chunkRect(gr: Ground, key: number): Rect {
  const cx = key % gr.cols;
  const cy = Math.floor(key / gr.cols);
  const x = cx * CHUNK_PX;
  const y = cy * CHUNK_PX;
  return { x, y, w: Math.min(CHUNK_PX, gr.plan.pw - x), h: Math.min(CHUNK_PX, gr.plan.ph - y) };
}

function* bakeChunk(gr: Ground, key: number): Generator<void, Chunk, void> {
  const rect = chunkRect(gr, key);
  const px = yield* bakePixels(gr.plan, rect);
  const [base, g] = canvas(rect.w, rect.h);
  g.putImageData(new ImageData(px.rgba, rect.w, rect.h), 0, 0);
  g.translate(-rect.x, -rect.y);
  decorate(g, gr, rect, px.pathF);
  drop(px.pathF);
  yield;
  const liquids = px.liquids.map((l): ChunkLiquid | null => {
    if (!l) return null;
    const { box } = l;
    const md = new Uint8ClampedArray(box.w * box.h * 4);
    for (let i = 0; i < l.at.length; i++) if (l.at[i]) md[(i << 2) + 3] = 255;
    const [mask, mg] = canvas(box.w, box.h);
    mg.putImageData(new ImageData(md, box.w, box.h), 0, 0);
    const shore = l.shore.map((d) => { const [sc, sg] = canvas(box.w, box.h); sg.putImageData(new ImageData(d, box.w, box.h), 0, 0); return sc; });
    return { x: box.x, y: box.y, mask, shore };
  });
  const over = gr.plan.hasBridge ? drawBridges(gr.plan.m, rect) : null;
  return { key, rect, base, liquids, over };
}

/** 橋（rect に かかる ぶん。影は 右下へ はみ出すので、左上の となりの マスからも 描く） */
function drawBridges(m: MapData, rect: Rect): { x: number; y: number; c: HTMLCanvasElement } | null {
  const tx0 = Math.max(0, rect.x / TILE - 1);
  const ty0 = Math.max(0, rect.y / TILE - 1);
  const tx1 = Math.min(m.w, (rect.x + rect.w) / TILE);
  const ty1 = Math.min(m.h, (rect.y + rect.h) / TILE);
  // 描く ところの 四角（板は マスの 中、影は 右へ 2・下へ 4 ドット はみ出す）
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let ty = ty0; ty < ty1; ty++) {
    for (let tx = tx0; tx < tx1; tx++) {
      if (tileAt(m, tx, ty) !== T.BRIDGE) continue;
      x0 = Math.min(x0, tx * TILE); y0 = Math.min(y0, ty * TILE);
      x1 = Math.max(x1, tx * TILE + TILE + 2); y1 = Math.max(y1, ty * TILE + TILE + 4);
    }
  }
  const bx0 = Math.max(x0, rect.x);
  const by0 = Math.max(y0, rect.y);
  const bx1 = Math.min(x1, rect.x + rect.w);
  const by1 = Math.min(y1, rect.y + rect.h);
  if (!(bx1 > bx0 && by1 > by0)) return null;
  const [c, g] = canvas(bx1 - bx0, by1 - by0);
  g.translate(-bx0, -by0);
  for (let ty = ty0; ty < ty1; ty++) {
    for (let tx = tx0; tx < tx1; tx++) {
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
  return { x: bx0, y: by0, c };
}

/** 草地の 小さな 花の 色（MapDef.look.flowers で かえられる） */
const FLOWERS: [string, string][] = [['#fbf8ee', '#d8d4c4'], ['#f8d850', '#c8a030'], ['#f49ab8', '#c86a88'], ['#a8c0ff', '#7088d0']];

/**
 * 板の みち（MapDef.look.path 'boardwalk' は 道の マス、look.pave 'pier' は 石だたみの マスに 板を はる）。
 * 道が よこに つづく マスは たての 板（あるく 向きに よこぎる）、ほかは よこの 板。となりの 同じ マスへは すきま なく つなぐ
 */
function boardwalk(g: CanvasRenderingContext2D, m: MapData, tx: number, ty: number, kind: number = T.PATH): void {
  const isP = (x: number, y: number) => tileAt(m, x, y) === kind;
  const l = isP(tx - 1, ty), r = isP(tx + 1, ty), u = isP(tx, ty - 1), d = isP(tx, ty + 1);
  const across = (l || r) && !(u || d);
  const x0 = tx * TILE + (l ? 0 : 3);
  const x1 = tx * TILE + TILE - (r ? 0 : 3);
  const y0 = ty * TILE + (u ? 0 : 3);
  const y1 = ty * TILE + TILE - (d ? 0 : 3);
  // した の 影
  g.fillStyle = 'rgba(30,36,34,0.45)';
  g.fillRect(x0 + 1, y0 + 2, x1 - x0, y1 - y0);
  const plank = (i: number) => {
    const k = hash(tx * 7 + i, ty, 81);
    return k < 0.33 ? ['#9a8266', '#b89e7e', '#5a4636'] : k < 0.66 ? ['#8a7460', '#a68e74', '#4e3e32'] : ['#a68e70', '#c4aa88', '#604c3a'];
  };
  const N = 4;
  for (let i = 0; i < N; i++) {
    const [mid, hi, lo] = plank(i);
    if (across) {
      // たての 板（よこに ならべる）。8 ドット はば
      const px = tx * TILE + i * 8;
      const a = Math.max(x0, px), b = Math.min(x1, px + 8);
      if (b - a < 2) continue;
      g.fillStyle = mid; g.fillRect(a, y0, b - a - 1, y1 - y0);
      g.fillStyle = hi; g.fillRect(a, y0, 1, y1 - y0);
      g.fillStyle = lo; g.fillRect(b - 2, y0, 1, y1 - y0);
      g.fillStyle = '#2e241c'; g.fillRect(b - 1, y0, 1, y1 - y0);
      g.fillStyle = 'rgba(40,32,26,0.8)'; g.fillRect(a + 3, y0 + 3, 1, 1); g.fillRect(a + 3, y1 - 4, 1, 1);
    } else {
      const py = ty * TILE + i * 8;
      const a = Math.max(y0, py), b = Math.min(y1, py + 8);
      if (b - a < 2) continue;
      g.fillStyle = mid; g.fillRect(x0, a, x1 - x0, b - a - 1);
      g.fillStyle = hi; g.fillRect(x0, a, x1 - x0, 1);
      g.fillStyle = lo; g.fillRect(x0, b - 2, x1 - x0, 1);
      g.fillStyle = '#2e241c'; g.fillRect(x0, b - 1, x1 - x0, 1);
      g.fillStyle = 'rgba(40,32,26,0.8)'; g.fillRect(x0 + 3, a + 3, 1, 1); g.fillRect(x1 - 4, a + 3, 1, 1);
    }
  }
  // 板の すりきれと しみ
  if (hash(tx, ty, 82) < 0.4) { g.fillStyle = 'rgba(60,80,70,0.35)'; g.fillRect(x0 + 4 + Math.floor(hash(tx, ty, 83) * 16), y0 + 6 + Math.floor(hash(tx, ty, 84) * 14), 5, 3); }
  // ふちの はしら・ふちどり（となりが 道で ない がわ）
  g.fillStyle = '#3e342c';
  if (!u) g.fillRect(x0, y0, x1 - x0, 1);
  if (!d) g.fillRect(x0, y1 - 1, x1 - x0, 1);
  if (!l) g.fillRect(x0, y0, 1, y1 - y0);
  if (!r) g.fillRect(x1 - 1, y0, 1, y1 - y0);
}

/**
 * 影・草の株・花・小石・段差・階段・カウンター・マットなどを焼き込む（g は マップの ドットで 描ける ように ずらしてある）。
 * 飾りは となりの マスへ 少し はみ出すので、rect の まわり 1 マスも 描く（はみ出した ぶんだけ 絵に のこる）。
 * 描く 順は マップ全体の ときと 同じ（マスは 行ごと、そのあと 物）。
 */
function decorate(g: CanvasRenderingContext2D, gr: Ground, rect: Rect, pathF: Field | null): void {
  const { m, theme } = gr.plan;
  const art = gr.art;
  const pf = (x: number, y: number) => pathF!.d[(y - pathF!.y0) * pathF!.w + x - pathF!.x0];
  const open = (x: number, y: number) => !pathF || pf(x, y) < 0.4;
  const look = m.def.look;
  const flowers = look?.flowers ?? FLOWERS;
  const shadow = theme === 'snow' ? 'rgba(40,60,100,0.22)' : theme === 'canyon' ? 'rgba(60,20,8,0.3)' : theme === 'cave' || theme === 'volcano' ? 'rgba(0,0,0,0.35)' : 'rgba(8,28,12,0.26)';
  const tx0 = Math.max(0, rect.x / TILE - 1);
  const ty0 = Math.max(0, rect.y / TILE - 1);
  const tx1 = Math.min(m.w, (rect.x + rect.w) / TILE + 1);
  const ty1 = Math.min(m.h, (rect.y + rect.h) / TILE + 1);
  for (let ty = ty0; ty < ty1; ty++) {
    for (let tx = tx0; tx < tx1; tx++) {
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
      if ((t === T.GRASS || t === T.GRASS2) && flowers.length) {
        const n = hr < 0.1 ? 2 : hr < 0.3 ? 1 : 0;
        for (let k = 0; k < n; k++) {
          const fx = x + 4 + Math.floor(hash(tx, ty, 20 + k) * 24);
          const fy = y + 4 + Math.floor(hash(tx, ty, 30 + k) * 24);
          if (!open(fx, fy)) continue;
          const pal = flowers[Math.floor(hash(tx, ty, 40 + k) * flowers.length)];
          g.fillStyle = pal[0];
          g.fillRect(fx, fy - 1, 1, 3);
          g.fillRect(fx - 1, fy, 3, 1);
          g.fillStyle = pal[1];
          g.fillRect(fx, fy, 1, 1);
          g.fillStyle = 'rgba(20,60,20,0.35)';
          g.fillRect(fx, fy + 2, 1, 1);
        }
      }
      if ((t === T.PATH && !look?.path) || t === T.DIRT || t === T.CAVE || t === T.SAND || t === T.ASH) {
        const pebble = t === T.SAND ? ['#f0e0c8', '#fff8e8'] : t === T.CAVE || t === T.ASH ? ['#80746c', '#a09488'] : ['#c8b090', '#e8d8b8'];
        for (let k = 0; k < 3; k++) {
          if (hash(tx, ty, 50 + k) > 0.55) continue;
          const sx = x + 2 + Math.floor(hash(tx, ty, 60 + k) * 28);
          const sy = y + 2 + Math.floor(hash(tx, ty, 70 + k) * 28);
          if (t === T.PATH && pathF && pf(sx, sy) < 0.62) continue;
          g.fillStyle = pebble[0];
          g.fillRect(sx, sy, 2, 1);
          g.fillStyle = pebble[1];
          g.fillRect(sx, sy, 1, 1);
          g.fillStyle = 'rgba(40,24,12,0.45)';
          g.fillRect(sx, sy + 1, 2, 1);
        }
      }
      if (t === T.PATH && look?.path === 'boardwalk') boardwalk(g, m, tx, ty);
      if (t === T.PAVE && look?.pave === 'pier') boardwalk(g, m, tx, ty, T.PAVE);
      if (t === T.SNOW && hr < 0.08) { g.fillStyle = '#ffffff'; g.fillRect(x + Math.floor(hash(tx, ty, 9) * 30), y + Math.floor(hash(tx, ty, 10) * 30), 1, 1); }
      // 段差（下向き。下の段へ飛び降りられる）
      if (t === T.LEDGE) {
        const left = tileAt(m, tx - 1, ty) === T.LEDGE;
        const right = tileAt(m, tx + 1, ty) === T.LEDGE;
        g.fillStyle = theme === 'canyon' ? 'rgba(70,28,12,0.55)' : theme === 'desert' ? 'rgba(96,66,30,0.5)' : 'rgba(30,50,20,0.55)';
        g.fillRect(x + (left ? 0 : 3), y + 20, TILE - (left ? 0 : 3) - (right ? 0 : 3), 10);
        g.fillStyle = theme === 'snow' ? '#dce8f4' : theme === 'canyon' ? '#d8946a' : theme === 'desert' ? '#e8c890' : '#9ac070';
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
  // 建物・固い置き物の影（フラグで消える物は描かない。消えたあとに残らないように）
  const hit = (x: number, y: number, w: number, h: number) => x < rect.x + rect.w && x + w > rect.x && y < rect.y + rect.h && y + h > rect.y;
  for (const o of m.def.objects ?? []) {
    const x = o.x * TILE;
    const y = o.y * TILE;
    if (o.kind === 'building' && !o.hideIf && !o.showIf) {
      const b = BUILDINGS[o.sprite];
      if (!hit(x - 8, y - 8, b.w * TILE + 16, Math.max(b.h * TILE, 46) + 16)) continue;
      g.fillStyle = shadow;
      g.fillRect(x + 4, y + b.h * TILE - 3, b.w * TILE - 2, 6);
      g.fillRect(x + b.w * TILE - 4, y + 46, 8, b.h * TILE - 46);
    } else if (o.kind === 'decor' && o.solid && !o.hideIf && !o.showIf) {
      const img = propImage(art, o.sprite);
      const cx = x + Math.max(16, img.width / 2) + 1;
      const rx = Math.min(30, img.width / 2 - 2);
      if (!hit(Math.round(cx) - 31, y + 24, 62, 9)) continue;
      crispEllipse(g, cx, y + 28, rx, 4, shadow);
    }
  }
}

/** テーマで 色の ちがう 地面の 絵（あかい たにの 土・砂・岩など）。無ければ ふつうの 絵 */
const THEME_TEX: Partial<Record<Theme, Record<string, string>>> = {
  canyon: { dirt: 'reddirt', sand: 'redsand', rock: 'redrock' },
  // 雲より 上の 高原（あまのふち）: みじかい 黄みどりの 草
  highland: { grass: 'alpine' },
};
export function themeTexture(theme: Theme, kind: string): string {
  return THEME_TEX[theme]?.[kind] ?? kind;
}

// ------------------------------------------------------------ マップを 読みこんだ とき・毎フレーム
export async function buildGround(m: MapData, art: FieldArt): Promise<Ground> {
  const names = groundTextures(m);
  const data = await Promise.all(names.map((k) => texture(m.def.groundTex?.[k] ?? themeTexture(m.def.theme, k))));
  const tex: Record<string, Uint8ClampedArray> = {};
  names.forEach((k, i) => { tex[k] = data[i].data; });
  const plan = makePlan(m, tex);
  const liquidTex: Img[] = [];
  for (const lq of plan.liquids) liquidTex.push(lq.kind === 'water' ? art.water : texCanvas(await texture('lava')));
  return newGround(plan, art, liquidTex);
}

/** 用意（plan）から まだ 何も 焼いていない 地面を 作る */
export function newGround(plan: GroundPlan, art: FieldArt, liquidTex: Img[]): Ground {
  return {
    plan, art, liquidTex,
    cols: Math.ceil(plan.pw / CHUNK_PX),
    rows: Math.ceil(plan.ph / CHUNK_PX),
    chunks: new Map(),
    max: MAX_CHUNKS,
    job: null,
    last: null,
    dir: [0, 0],
    stats: { baked: 0, sync: 0, evicted: 0, bakeMs: 0, maxBakeMs: 0, maxSliceMs: 0, peak: 0, pixels: 0, peakPixels: 0 },
  };
}

function chunkPixels(c: Chunk): number {
  let n = c.rect.w * c.rect.h;
  for (const l of c.liquids) if (l) n += l.mask.width * l.mask.height * 3;
  if (c.over) n += c.over.c.width * c.over.c.height;
  return n;
}

function freeChunk(gr: Ground, c: Chunk): void {
  gr.stats.pixels -= chunkPixels(c);
  release(c.base);
  for (const l of c.liquids) if (l) { release(l.mask); l.shore.forEach(release); }
  if (c.over) release(c.over.c);
}

/** マップを はなれる: かたまりの 絵を ぜんぶ 返す */
export function disposeGround(gr: Ground): void {
  for (const c of gr.chunks.values()) freeChunk(gr, c);
  gr.chunks.clear();
  gr.job = null;
  // 使いまわしの 入れ物も 手ばなす（つぎの マップで また 作る）
  spare.length = 0;
  blurTmp = new Float32Array(0);
}

/** r（マップの ドット）に かかる かたまりの 番号（行ごと） */
function keysIn(gr: Ground, r: Rect): number[] {
  const c = clip(r, gr.plan.pw, gr.plan.ph);
  const out: number[] = [];
  if (c.w <= 0 || c.h <= 0) return out;
  for (let cy = Math.floor(c.y / CHUNK_PX); cy <= Math.floor((c.y + c.h - 1) / CHUNK_PX); cy++) {
    for (let cx = Math.floor(c.x / CHUNK_PX); cx <= Math.floor((c.x + c.w - 1) / CHUNK_PX); cx++) out.push(cy * gr.cols + cx);
  }
  return out;
}

/** limit 枚に なるまで、keep に ない ものを 古い（長く 使っていない）順に 捨てる */
function evict(gr: Ground, keep: Set<number>, limit: number): void {
  for (const [k, old] of gr.chunks) {
    if (gr.chunks.size <= limit) break;
    if (keep.has(k)) continue;
    freeChunk(gr, old);
    gr.chunks.delete(k);
    gr.stats.evicted++;
  }
}

function addChunk(gr: Ground, c: Chunk, ms: number, keep: Set<number>): void {
  const s = gr.stats;
  gr.chunks.set(c.key, c);
  s.baked++;
  s.bakeMs += ms;
  s.maxBakeMs = Math.max(s.maxBakeMs, ms);
  s.pixels += chunkPixels(c);
  evict(gr, keep, gr.max);
  s.peak = Math.max(s.peak, gr.chunks.size);
  s.peakPixels = Math.max(s.peakPixels, s.pixels);
}

/** そのかたまりを すぐに 用意する（無ければ その場で 焼く。先読みの とちゅうなら 最後まで） */
function ensure(gr: Ground, key: number, keep: Set<number>): Chunk {
  const hit = gr.chunks.get(key);
  if (hit) return hit;
  const t0 = performance.now();
  let it: Generator<void, Chunk, void>;
  let ms = 0;
  if (gr.job?.key === key) { it = gr.job.it; ms = gr.job.ms; gr.job = null; } else it = bakeChunk(gr, key);
  let r = it.next();
  while (!r.done) r = it.next();
  const dt = performance.now() - t0;
  gr.stats.sync++;
  addChunk(gr, r.value, ms + dt, keep);
  return r.value;
}

/**
 * 描くのに いる かたまり（need の 四角に かかるもの）を そろえて、使った 順を 新しくする。
 * 先に あるものを 新しくしてから 足りない ものを 焼く（焼いた ときに 捨てられないように）。
 */
export function prepareGround(gr: Ground, need: Rect): Chunk[] {
  const keys = keysIn(gr, need);
  const keep = new Set(keys);
  for (const k of keys) {
    const c = gr.chunks.get(k);
    if (c) { gr.chunks.delete(k); gr.chunks.set(k, c); }
  }
  return keys.map((k) => ensure(gr, k, keep));
}

/**
 * 先読み: view（画面に 映る マップの 四角）の まわり PREFETCH の かたまりを、動いている 向きの 先から
 * budgetMs まで 少しずつ 焼く。
 */
export function pumpGround(gr: Ground, view: Rect, budgetMs = PREFETCH_MS): void {
  const mx = view.x + view.w / 2;
  const my = view.y + view.h / 2;
  if (gr.last && (gr.last.x !== mx || gr.last.y !== my)) gr.dir = [Math.sign(mx - gr.last.x), Math.sign(my - gr.last.y)];
  gr.last = { x: mx, y: my };
  const zone = keysIn(gr, grow(view, PREFETCH));
  const keep = new Set(zone);
  if (gr.job && !keep.has(gr.job.key)) gr.job = null;
  const t0 = performance.now();
  while (performance.now() - t0 < budgetMs) {
    if (!gr.job) {
      // 動いている 向きの 先（画面の まんなかから PREFETCH 先）に 近い ものから
      const fx = mx + gr.dir[0] * PREFETCH;
      const fy = my + gr.dir[1] * PREFETCH;
      let pick = -1;
      let pickD = Infinity;
      for (const k of zone) {
        if (gr.chunks.has(k)) continue;
        const r = chunkRect(gr, k);
        const d = (r.x + r.w / 2 - fx) ** 2 + (r.y + r.h / 2 - fy) ** 2;
        if (d < pickD) { pickD = d; pick = k; }
      }
      if (pick < 0) return;
      // いっぱいなら 先読みの 外の 古い ものを 捨てて あける（あけられなければ 先読みしない）
      evict(gr, keep, gr.max - 1);
      if (gr.chunks.size >= gr.max) return;
      gr.job = { key: pick, it: bakeChunk(gr, pick), ms: 0 };
    }
    const job = gr.job;
    const s = performance.now();
    const r = job.it.next();
    const dt = performance.now() - s;
    job.ms += dt;
    gr.stats.maxSliceMs = Math.max(gr.stats.maxSliceMs, dt);
    if (r.done) {
      gr.job = null;
      addChunk(gr, r.value, job.ms, keep);
    }
  }
}

/** 描くのに いる マップの 四角（地面の 四角と、画面に 映る 四角を あわせたもの） */
export function groundNeed(gr: Ground, offX: number, offY: number, cx: number, cy: number): Rect {
  const bx = Math.max(0, cx);
  const by = Math.max(0, cy);
  const x = Math.min(bx, cx - offX);
  const y = Math.min(by, cy - offY);
  return {
    x, y,
    w: Math.max(Math.min(gr.plan.pw, bx + Math.min(W, gr.plan.pw)), cx - offX + W) - x,
    h: Math.max(Math.min(gr.plan.ph, by + Math.min(H, gr.plan.ph)), cy - offY + H) - y,
  };
}

/**
 * 地面 → 水・溶岩 → 橋 を 描く。offX・offY は マップが 画面より 小さいときの 寄せ、cx・cy は 画面の 左上に 来る マップの ドット。
 * 地面は 前と 同じく 左上を 0 で 止めて 描く（ゆれの ときも 動かない）。水・溶岩・橋は カメラどおり。
 */
export function drawGroundLayers(ctx: CanvasRenderingContext2D, gr: Ground, scratch: HTMLCanvasElement,
  offX: number, offY: number, cx: number, cy: number, frame: number): void {
  const p = gr.plan;
  const bx = Math.max(0, cx);
  const by = Math.max(0, cy);
  const bx1 = Math.min(p.pw, bx + Math.min(W, p.pw));
  const by1 = Math.min(p.ph, by + Math.min(H, p.ph));
  const sx0 = cx - offX;
  const sy0 = cy - offY;
  const list = prepareGround(gr, groundNeed(gr, offX, offY, cx, cy));
  // 地面
  for (const c of list) {
    const r = c.rect;
    const x0 = Math.max(bx, r.x);
    const y0 = Math.max(by, r.y);
    const x1 = Math.min(bx1, r.x + r.w);
    const y1 = Math.min(by1, r.y + r.h);
    if (x1 <= x0 || y1 <= y0) continue;
    ctx.drawImage(c.base, x0 - r.x, y0 - r.y, x1 - x0, y1 - y0, offX + x0 - bx, offY + y0 - by, x1 - x0, y1 - y0);
  }
  // 水・溶岩: ゆらした テクスチャを 形で 切り抜く → 岸の影・泡 → きらめき
  const s = scratch.getContext('2d')!;
  p.liquids.forEach((lq, li) => {
    const layers = list.map((c) => c.liquids[li]).filter((l): l is ChunkLiquid => !!l);
    if (layers.length) {
      const slow = lq.kind === 'lava' ? 2.2 : 1;
      const ox = Math.round(Math.sin(frame / (70 * slow)) * 3);
      const oy = Math.round(Math.cos(frame / (93 * slow)) * 2);
      s.globalCompositeOperation = 'source-over';
      s.clearRect(0, 0, W, H);
      for (const l of layers) s.drawImage(l.mask, l.x - cx, l.y - cy);
      s.globalCompositeOperation = 'source-in';
      s.save();
      s.translate(-cx + ox, -cy + oy);
      s.fillStyle = s.createPattern(gr.liquidTex[li], 'repeat')!;
      s.fillRect(cx - ox, cy - oy, W, H);
      s.restore();
      s.globalCompositeOperation = 'source-over';
      ctx.drawImage(scratch, offX, offY);
      const fr = Math.floor(frame / 40) % 2;
      for (const l of layers) ctx.drawImage(l.shore[fr], l.x - cx + offX, l.y - cy + offY);
    }
    // きらめき（溶岩は泡）。画面の まわりの マスだけ
    const m = p.m;
    const tx0 = Math.max(0, Math.floor((sx0 - TILE) / TILE));
    const ty0 = Math.max(0, Math.floor((sy0 - TILE) / TILE));
    const tx1 = Math.min(m.w - 1, Math.floor((sx0 + W) / TILE));
    const ty1 = Math.min(m.h - 1, Math.floor((sy0 + H) / TILE));
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = m.tiles[ty * m.w + tx];
        if (!lq.test(t) || t === T.BRIDGE) continue;
        const sx = tx * TILE - cx + offX;
        const sy = ty * TILE - cy + offY;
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
  });
  // 橋
  for (const c of list) if (c.over) ctx.drawImage(c.over.c, c.over.x - cx + offX, c.over.y - cy + offY);
}

/** テクスチャの画像（ImageData → canvas）。テストや UI で使う */
export function texCanvas(d: ImageData): HTMLCanvasElement {
  const [c, g] = canvas(d.width, d.height);
  g.putImageData(d, 0, 0);
  return c;
}

export { pixels };
