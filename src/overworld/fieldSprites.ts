/**
 * フィールドの 小さな 絵の 部品（描画の 順は fieldRender.ts が きめる）:
 * 木・草むらの株の えらびかたと ゆらぎ、草むらの揺れ、木の柵、人（キャラクターの コマ）・うしおボード・びっくりマーク・
 * 落ちている道具（カプセル）・シンボルの モンスター。どれも FieldScene の 状態を 直接は さわらない。
 */
import { monsterSprite } from '../game/sprites';
import type { Facing } from '../save/save';
import type { SymbolObj } from '../world/types';
import type { Img } from './art';
import { CHAR_H, CHAR_W, frameIndex } from './characters';
import { type MapData, tileAt } from './map';
import { hash, T, TILE } from './tiles';

/** 足もとの y で 並べて 描く 1 つの 絵 */
export type Drawable = { y: number; draw: () => void };

/** 草むらに立つと、足元からこの高さまでが手前の草に隠れる */
export const GRASS_FRONT = 20;

/** 木の種類と、森の奥の木の位置のゆらぎ（当たり判定には影響しない） */
export function treeAt(m: MapData, trees: Record<string, Img>, tx: number, ty: number): [Img, number, number] {
  const h = hash(tx, ty, 3);
  const border = tx < 2 || ty < 2 || tx >= m.w - 2 || ty >= m.h - 2;
  let kind = h < 0.22 ? 'pine' : h < 0.47 ? 'oak' : 'round';
  const theme = m.def.theme;
  if (!border && hash(tx, ty, 4) < 0.5 && (theme === 'village' || theme === 'shrine' || theme === 'sky')) kind = 'sakura';
  if (theme === 'forest' && h < 0.5) kind = 'pine';
  if (theme === 'mountain' || theme === 'snow') kind = h < 0.7 ? 'pine' : 'oak';
  if (theme === 'canyon') kind = h < 0.6 ? 'pine' : 'round';
  if (theme === 'desert') kind = 'round';
  if (theme === 'fog_sea') kind = h < 0.65 ? 'pine' : 'round';
  if (theme === 'highland') kind = h < 0.75 ? 'pine' : 'round';
  const inner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => tileAt(m, tx + dx, ty + dy) === T.TREE);
  const jx = inner ? Math.floor(hash(tx, ty, 13) * 9) - 4 : 0;
  const jy = inner ? Math.floor(hash(tx, ty, 14) * 5) - 2 : 0;
  return [trees[kind], jx, jy];
}

/** 草むらの株の種類と、置く位置のゆらぎ（格子に並んで見えないように） */
export function clumpAt(tall: Img[], tx: number, ty: number): [Img, number, number] {
  const img = tall[Math.floor(hash(tx, ty, 11) * tall.length)];
  return [img, Math.floor(hash(tx, ty, 12) * 7) - 3, Math.floor(hash(tx, ty, 15) * 3) - 1];
}

/** 草むらを通ったときの揺れ（ドット単位）。shaking は タイル番号 → 残りフレーム */
export function wobble(shaking: Map<number, number>, tile: number): number {
  const v = shaking.get(tile);
  if (!v) return 0;
  return Math.round(Math.sin(v * 0.9) * (v / 9));
}

/** 木の柵（左右に柵が続くときは横木をつなぐ）。作った絵は cache に とっておく */
export function fenceImage(cache: Map<string, HTMLCanvasElement>, left: boolean, right: boolean): HTMLCanvasElement {
  const key = `${+left}${+right}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = TILE;
  c.height = TILE;
  const g = c.getContext('2d')!;
  const rail = (y: number) => {
    const xa = left ? 0 : 12;
    const xb = right ? TILE : 20;
    g.fillStyle = '#3a2414';
    g.fillRect(xa, y - 1, xb - xa, 6);
    g.fillStyle = '#9a6838';
    g.fillRect(xa, y, xb - xa, 4);
    g.fillStyle = '#c89058';
    g.fillRect(xa, y, xb - xa, 1);
    g.fillStyle = '#6a4424';
    g.fillRect(xa, y + 3, xb - xa, 1);
  };
  rail(10);
  rail(19);
  g.fillStyle = '#3a2414';
  g.fillRect(12, 4, 8, 26);
  g.fillStyle = '#8a5a30';
  g.fillRect(13, 5, 6, 24);
  g.fillStyle = '#b88250';
  g.fillRect(13, 5, 2, 23);
  g.fillStyle = '#d8a868';
  g.fillRect(13, 5, 6, 2);
  g.fillStyle = '#5a3a1e';
  g.fillRect(18, 7, 1, 22);
  cache.set(key, c);
  return c;
}

export function drawChar(ctx: CanvasRenderingContext2D, sheet: Img, x: number, y: number, f: Facing, step: 0 | 1 | 2, shadow: boolean): void {
  const i = frameIndex(f, step);
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (shadow) {
    ctx.fillStyle = 'rgba(8,24,12,0.3)';
    ctx.fillRect(rx + 8, ry + TILE - 4, 16, 3);
    ctx.fillRect(rx + 10, ry + TILE - 5, 12, 5);
  }
  ctx.drawImage(sheet, i * CHAR_W, 0, CHAR_W, CHAR_H, rx + ((TILE - CHAR_W) >> 1), ry + TILE - CHAR_H, CHAR_W, CHAR_H);
}

export function drawBoard(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  const bob = Math.round(Math.sin(frame / 12));
  const rx = Math.round(x);
  const ry = Math.round(y) + bob;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(rx + 2, ry + 28, 28, 2);
  ctx.fillStyle = '#183858';
  ctx.fillRect(rx + 3, ry + 18, 26, 10);
  ctx.fillStyle = '#e8f0f8';
  ctx.fillRect(rx + 4, ry + 19, 24, 8);
  ctx.fillStyle = '#48a8e8';
  ctx.fillRect(rx + 4, ry + 22, 24, 2);
}

export function drawExclaim(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const rx = Math.round(x) + 10;
  const ry = Math.round(y) - 34;
  ctx.fillStyle = '#283048';
  ctx.fillRect(rx - 1, ry - 1, 14, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rx, ry, 12, 16);
  ctx.fillStyle = '#e84838';
  ctx.fillRect(rx + 5, ry + 2, 3, 8);
  ctx.fillRect(rx + 5, ry + 12, 3, 2);
}

/** 落ちている道具（カプセル） */
export function drawCapsule(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const rx = Math.round(x) + 9;
  const ry = Math.round(y) + 12;
  ctx.fillStyle = 'rgba(8,24,12,0.3)';
  ctx.fillRect(rx + 1, ry + 13, 14, 3);
  ctx.fillStyle = '#283048';
  ctx.fillRect(rx + 2, ry, 10, 14);
  ctx.fillRect(rx, ry + 2, 14, 10);
  ctx.fillStyle = '#e85848';
  ctx.fillRect(rx + 2, ry + 1, 10, 6);
  ctx.fillRect(rx + 1, ry + 2, 12, 5);
  ctx.fillStyle = '#f8f8f0';
  ctx.fillRect(rx + 2, ry + 7, 10, 6);
  ctx.fillRect(rx + 1, ry + 7, 12, 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rx + 3, ry + 2, 3, 2);
  ctx.fillStyle = '#283048';
  ctx.fillRect(rx + 1, ry + 7, 12, 1);
}

export function drawSymbol(ctx: CanvasRenderingContext2D, o: SymbolObj, x: number, y: number, frame: number): void {
  const img = monsterSprite(o.species, 'front');
  const t = frame / 10;
  const mx = x + TILE / 2;
  ctx.fillStyle = o.legend ? 'rgba(255,220,120,0.3)' : 'rgba(120,240,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(mx, y + TILE - 4, 20 + Math.sin(t) * 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = t * 0.6 + (i * Math.PI * 2) / 7;
    const sx = mx + Math.cos(a) * 22;
    const sy = y + 6 + Math.sin(a * 1.3) * 12 - ((frame + i * 15) % 60) / 3;
    ctx.fillStyle = o.legend ? (i % 2 ? '#fff4c0' : '#f8d060') : i % 2 ? '#c8ffff' : '#78e8f8';
    ctx.fillRect(Math.round(sx), Math.round(sy), i % 3 ? 1 : 2, i % 3 ? 1 : 2);
  }
  const bob = Math.round(Math.sin(t * 0.8) * 1.5);
  // 戦闘の絵の半分（1 ドット = 1px）。絵の大きさは種族のサイズクラスで変わる（伝説はもとから大きい）
  const scale = 0.5;
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  ctx.drawImage(img, Math.round(mx - w / 2), y + TILE - 2 - h + bob, w, h);
}
