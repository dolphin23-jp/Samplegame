/**
 * 【開発用】前の 地面（マップ全体を 1 枚に 焼く。groundLegacy.ts）を、今の ground.ts と 同じ 形で 使えるように する つなぎ。
 * tools/dev/bigmapshot.mjs --legacy が vite の alias で src/overworld/ground.ts の かわりに 読ませ、
 * 前の やりかたの 重さ（読みこみの 止まり・1 コマの 時間・キャンバスの メモリ）を 本物の ゲームで はかる。
 * 描きかたは かたまりに わける 前の fieldRender.ts の drawGround と 同じ。
 */
import type { FieldArt } from '../../src/overworld/art';
import type { MapData } from '../../src/overworld/map';
import type { Rect } from '../../src/overworld/ground';
import { H, W } from '../../src/engine/screen';
import { TILE } from '../../src/overworld/tiles';
import { buildGround as buildLegacy, drawLiquids, type Ground as Legacy } from './groundLegacy';

export interface Ground {
  legacy: Legacy;
  cols: number;
  rows: number;
  /** 今の ground.ts の stats と 同じ 名前（bigmapshot が 読む）。焼くのは 読みこみの 1 回だけ */
  stats: { baked: number; sync: number; evicted: number; bakeMs: number; maxBakeMs: number; maxSliceMs: number; peak: number; pixels: number; peakPixels: number };
  chunks: Map<number, unknown>;
}

function canvases(l: Legacy): HTMLCanvasElement[] {
  const r = [l.base];
  for (const q of l.liquids) r.push(q.mask, ...q.shore);
  if (l.over) r.push(l.over);
  return r;
}

export async function buildGround(m: MapData, art: FieldArt): Promise<Ground> {
  const t = performance.now();
  const legacy = await buildLegacy(m, art);
  const ms = performance.now() - t;
  const px = canvases(legacy).reduce((n, c) => n + c.width * c.height, 0);
  return {
    legacy, cols: m.w, rows: m.h, chunks: new Map(),
    stats: { baked: 1, sync: 1, evicted: 0, bakeMs: ms, maxBakeMs: ms, maxSliceMs: ms, peak: 1, pixels: px, peakPixels: px },
  };
}

export function disposeGround(gr: Ground): void {
  for (const c of canvases(gr.legacy)) { c.width = 0; c.height = 0; }
}

export function prepareGround(_gr: Ground, _need: Rect): [] {
  return [];
}

export function pumpGround(_gr: Ground, _view: Rect, _budgetMs?: number): void {}

export function groundNeed(_gr: Ground, _offX: number, _offY: number, _cx: number, _cy: number): Rect {
  return { x: 0, y: 0, w: 0, h: 0 };
}

export function drawGroundLayers(ctx: CanvasRenderingContext2D, gr: Ground, scratch: HTMLCanvasElement,
  offX: number, offY: number, cx: number, cy: number, frame: number): void {
  const mw = gr.cols * TILE;
  const mh = gr.rows * TILE;
  ctx.save();
  ctx.translate(offX, offY);
  ctx.drawImage(gr.legacy.base, Math.max(0, cx), Math.max(0, cy), Math.min(W, mw), Math.min(H, mh), 0, 0, Math.min(W, mw), Math.min(H, mh));
  ctx.restore();
  drawLiquids(ctx, gr.legacy, scratch, cx, cy, frame, gr.cols, offX, offY);
  if (gr.legacy.over) ctx.drawImage(gr.legacy.over, -cx + offX, -cy + offY);
}
