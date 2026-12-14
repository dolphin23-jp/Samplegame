/**
 * 区域の 見た目の こまかい えらび（MapDef.look）と 見るだけの 置き物（MapDef.scenery）を 描く。
 * どれも 書いた マップだけ（省略した マップは いままで どおり）。当たり判定には かかわらない。
 *  - look.trees・rocks: 木（T）・岩（o）の 絵を 名前の 中から マスごとに えらぶ（'round' などは theme の 木）
 *  - look.ruin 'masonry': 遺跡の 柱（R）を くずれた 石垣に（よこに ならぶと つながる）
 *  - look.tall: 草むらの 色 / look.buildings: 建物の 色（art.ts の buildingImage）
 *  - look.props: 置き物の 絵の さしかえ（lookSprite。当たり判定・しらべる ことは もとの まま）
 *  - look.haze: 画面に うすく ながれる もや
 *  - scenery: 立つ 絵は 足もとの y で ならべ、flat は 地面に はりつく。cover なら その マスの 木・岩・柱は 描かない
 * 地面の 絵（groundTex の soil・look.path・look.pave・look.flowers）は ground.ts。
 */
import { H, W } from '../engine/screen';
import type { MapDef } from '../world/types';
import { propImage, type FieldArt, type Img } from './art';
import { tint } from './fallback';
import type { MapData } from './map';
import { masonryTile } from './mihateArtLook';
import type { Drawable } from './fieldSprites';
import { hash, T, TILE } from './tiles';

/** この マップで 描く 置き物の 絵の 名前（look.props の さしかえ。なければ もとの 名前） */
export function lookSprite(def: MapDef, sprite: string): string {
  return def.look?.props?.[sprite] ?? sprite;
}

const tallCache = new Map<string, Img[]>();

/** 草むらの 株（look.tall の 色。なければ theme の もの） */
export function lookTall(def: MapDef, tall: Img[]): Img[] {
  const mode = def.look?.tall;
  if (!mode) return tall;
  let hit = tallCache.get(mode);
  if (!hit || hit.length !== tall.length) {
    hit = tall.map((t) => tint(t, mode));
    tallCache.set(mode, hit);
  }
  return hit;
}

const treeCache = new Map<string, { src: Record<string, Img>; out: Record<string, Img> }>();

/** theme の 木（look.treeTint の 色。なければ そのまま） */
export function lookTrees(def: MapDef, trees: Record<string, Img>): Record<string, Img> {
  const mode = def.look?.treeTint;
  if (!mode) return trees;
  const hit = treeCache.get(mode);
  if (hit && hit.src === trees) return hit.out;
  const out = Object.fromEntries(Object.entries(trees).map(([k, v]) => [k, tint(v, mode)]));
  treeCache.set(mode, { src: trees, out });
  return out;
}

function pick(list: readonly string[], tx: number, ty: number, seed: number): string {
  return list[Math.floor(hash(tx, ty, seed) * list.length) % list.length];
}

/** 木（T）の 絵（look.trees。なければ null）。名前が theme の 木の 種類なら その 絵 */
export function lookTree(art: FieldArt, def: MapDef, trees: Record<string, Img>, tx: number, ty: number): Img | null {
  const list = def.look?.trees;
  if (!list?.length) return null;
  const name = pick(list, tx, ty, 17);
  return trees[name] ?? propImage(art, name);
}

/** 岩（o）の 絵（look.rocks。なければ null） */
export function lookRock(art: FieldArt, def: MapDef, tx: number, ty: number): Img | null {
  const list = def.look?.rocks;
  if (!list?.length) return null;
  const name = pick(list, tx, ty, 19);
  return name === 'rock' ? art.props.rock : propImage(art, name);
}

const masonry = new Map<string, HTMLCanvasElement>();

/** 遺跡の 柱（R）の 絵（look.ruin。なければ null） */
export function lookRuin(m: MapData, tx: number, ty: number, at: (x: number, y: number) => number): Img | null {
  if (m.def.look?.ruin !== 'masonry') return null;
  const left = at(tx - 1, ty) === T.RUIN;
  const right = at(tx + 1, ty) === T.RUIN;
  const seed = Math.floor(hash(tx, ty, 23) * 6);
  const key = `${+left}${+right}${seed}`;
  let c = masonry.get(key);
  if (!c) { c = masonryTile(left, right, seed + 1); masonry.set(key, c); }
  return c;
}

/** scenery の cover が かかる マス（マスの 番号）。マップごとに 1 回 */
const covered = new WeakMap<MapData, Set<number>>();
export function coveredTiles(m: MapData): Set<number> {
  let s = covered.get(m);
  if (s) return s;
  s = new Set();
  for (const d of m.def.scenery ?? []) {
    if (!d.cover) continue;
    for (let y = d.y; y < d.y + (d.h ?? 1); y++) for (let x = d.x; x < d.x + (d.w ?? 1); x++) if (x >= 0 && y >= 0 && x < m.w && y < m.h) s.add(y * m.w + x);
  }
  covered.set(m, s);
  return s;
}

/** 見るだけの 置き物を 描く 順の 列に 足す（画面の まわりだけ） */
export function sceneryDrawables(m: MapData, ctx: CanvasRenderingContext2D, list: Drawable[], art: FieldArt, ox: number, oy: number): void {
  for (const d of m.def.scenery ?? []) {
    const fw = d.w ?? 1;
    const fh = d.h ?? 1;
    const sx = d.x * TILE + ox;
    const sy = d.y * TILE + oy;
    if (sx < -320 || sx > W + 64 || sy + fh * TILE < -64 || sy > H + 320) continue;
    const img = propImage(art, d.sprite);
    const y = d.flat ? d.y * TILE - 1 : (d.y + fh) * TILE - 1;
    const dx = sx + ((fw * TILE) >> 1) - (img.width >> 1) + (d.dx ?? 0);
    const dy = sy + fh * TILE - 2 - img.height + (d.flat ? 2 : 0) + (d.dy ?? 0);
    list.push({ y, draw: () => ctx.drawImage(img, dx, dy) });
  }
}

// ------------------------------------------------------------ もや
let hazeTex: HTMLCanvasElement | null = null;

/** つながる もやの 絵（256×256。白の こさだけ。ゆっくり ながして 2 まい かさねる） */
function hazeCanvas(): HTMLCanvasElement {
  if (hazeTex) return hazeTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d')!;
  const id = g.createImageData(S, S);
  const cell = 64;
  const n = S / cell;
  const val = (ix: number, iy: number) => hash(((ix % n) + n) % n, ((iy % n) + n) % n, 91);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const fx = x / cell, fy = y / cell;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const sx = (fx - x0) * (fx - x0) * (3 - 2 * (fx - x0));
      const sy = (fy - y0) * (fy - y0) * (3 - 2 * (fy - y0));
      const a = val(x0, y0), b = val(x0 + 1, y0), cc = val(x0, y0 + 1), d = val(x0 + 1, y0 + 1);
      const v = (a + (b - a) * sx) * (1 - sy) + (cc + (d - cc) * sx) * sy;
      const q = (y * S + x) * 4;
      id.data[q] = 255; id.data[q + 1] = 255; id.data[q + 2] = 255;
      id.data[q + 3] = Math.round(Math.max(0, Math.min(1, (v - 0.3) * 1.6)) * 255);
    }
  }
  g.putImageData(id, 0, 0);
  hazeTex = c;
  return c;
}

const tinted = new Map<string, HTMLCanvasElement>();

/** look.haze: 画面に うすい もやを ながす（マップの 座標に ついて ゆっくり 西から 東へ） */
export function drawHaze(def: MapDef, ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number): void {
  const hz = def.look?.haze;
  if (!hz) return;
  let tex = tinted.get(hz.color);
  if (!tex) {
    const base = hazeCanvas();
    tex = document.createElement('canvas');
    tex.width = base.width * 2;
    tex.height = base.height * 2;
    const g = tex.getContext('2d')!;
    g.imageSmoothingEnabled = true;
    g.drawImage(base, 0, 0, tex.width, tex.height);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = hz.color;
    g.fillRect(0, 0, tex.width, tex.height);
    tinted.set(hz.color, tex);
  }
  const S = tex.width;
  ctx.save();
  for (const [speed, alpha, off] of [[0.12, hz.alpha, 0], [0.2, hz.alpha * 0.7, 173]] as [number, number, number][]) {
    ctx.globalAlpha = alpha;
    const px = ((((ox + off - frame * speed) % S) + S) % S) - S;
    const py = ((((oy + off * 0.6) % S) + S) % S) - S;
    for (let y = py; y < H; y += S) for (let x = px; x < W; x += S) ctx.drawImage(tex, Math.round(x), Math.round(y));
  }
  ctx.restore();
}
