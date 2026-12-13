/**
 * 地面の かたまり描き（docs/v2/FEATURES.md §12）の 点検。
 * - かたまり（16×16 マス）ごとに 焼いた 画素を つなぐと、マップ全体を 1 度に 焼いた 画素と 1 ドットも 変わらない
 *   （地面の 色・水と 溶岩の 形・岸の影と 泡の 2 コマ）。ぼかし・ノイズ・崖の 正面・岸の 影が かたまりの はしを
 *   またいでも つなぎ目が 出ないこと
 * - 先読みは 動いている 向きの 先から 焼き、持っている かたまりは 上限を こえない（画面に 映る ものは 捨てない）
 * 本物の テクスチャの かわりに 座標から 決まる 色を 使う（画面の ない Node で 動かす）。
 * 本物の 絵と 前の 1 枚絵との くらべは tools/dev/groundcheck.mjs（ブラウザ）。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bakePixels, CHUNK_PX, disposeGround, groundTextures, makePlan, MAX_CHUNKS, newGround, prepareGround, PREFETCH, pumpGround,
  type ChunkPixels, type GroundPlan, type Rect,
} from '../src/overworld/ground';
import { parseMap } from '../src/overworld/map';
import { hash } from '../src/overworld/tiles';
import { getMapDef } from '../src/world/maps';
import type { MapDef, Theme } from '../src/world/types';
import type { FieldArt } from '../src/overworld/art';

/** 座標から 決まる テクスチャ（256×256） */
function fakeTexture(name: string): Uint8ClampedArray {
  const seed = [...name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) & 0xffff;
  const d = new Uint8ClampedArray(256 * 256 * 4);
  for (let i = 0; i < 256 * 256; i++) {
    d[i * 4] = hash(i & 255, i >> 8, seed) * 255;
    d[i * 4 + 1] = hash(i & 255, i >> 8, seed + 1) * 255;
    d[i * 4 + 2] = hash(i & 255, i >> 8, seed + 2) * 255;
    d[i * 4 + 3] = 255;
  }
  return d;
}

function planFor(def: MapDef): GroundPlan {
  const m = parseMap(def);
  const tex: Record<string, Uint8ClampedArray> = {};
  for (const k of groundTextures(m)) tex[k] = fakeTexture(k);
  return makePlan(m, tex);
}

function run<T>(it: Generator<void, T, void>): T {
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}

/** かたまりごとに 焼いて、マップの 大きさに つなぐ */
function stitched(p: GroundPlan): { rgba: Uint8ClampedArray; at: Uint8Array[]; shore: Uint8ClampedArray[][] } {
  const rgba = new Uint8ClampedArray(p.pw * p.ph * 4);
  const at = p.liquids.map(() => new Uint8Array(p.pw * p.ph));
  const shore = p.liquids.map(() => [new Uint8ClampedArray(p.pw * p.ph * 4), new Uint8ClampedArray(p.pw * p.ph * 4)]);
  for (let y = 0; y < p.ph; y += CHUNK_PX) {
    for (let x = 0; x < p.pw; x += CHUNK_PX) {
      const rect: Rect = { x, y, w: Math.min(CHUNK_PX, p.pw - x), h: Math.min(CHUNK_PX, p.ph - y) };
      const c = run(bakePixels(p, rect));
      for (let r = 0; r < rect.h; r++) rgba.set(c.rgba.subarray(r * rect.w * 4, (r + 1) * rect.w * 4), ((y + r) * p.pw + x) * 4);
      paste(c, p.pw, at, shore);
    }
  }
  return { rgba, at, shore };
}

/** 水・溶岩の 層を マップの 大きさの 配列に 写す */
function paste(c: ChunkPixels, pw: number, at: Uint8Array[], shore: Uint8ClampedArray[][]): void {
  c.liquids.forEach((l, li) => {
    if (!l) return;
    for (let r = 0; r < l.box.h; r++) {
      for (let k = 0; k < l.box.w; k++) {
        const i = (l.box.y + r) * pw + l.box.x + k;
        const j = r * l.box.w + k;
        if (l.at[j]) at[li][i] = 1;
        for (let fr = 0; fr < 2; fr++) for (let ch = 0; ch < 4; ch++) if (l.shore[fr][j * 4 + ch]) shore[li][fr][i * 4 + ch] = l.shore[fr][j * 4 + ch];
      }
    }
  });
}

function whole(p: GroundPlan): { rgba: Uint8ClampedArray; at: Uint8Array[]; shore: Uint8ClampedArray[][] } {
  const c = run(bakePixels(p, { x: 0, y: 0, w: p.pw, h: p.ph }));
  const at = p.liquids.map(() => new Uint8Array(p.pw * p.ph));
  const shore = p.liquids.map(() => [new Uint8ClampedArray(p.pw * p.ph * 4), new Uint8ClampedArray(p.pw * p.ph * 4)]);
  paste(c, p.pw, at, shore);
  return { rgba: c.rgba, at, shore };
}

/** ちがう 画素の 数（最初の 場所も） */
function diff(a: ArrayLike<number>, b: ArrayLike<number>, stride: number, pw: number): string {
  let n = 0;
  let first = '';
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    if (!n) { const px = Math.floor(i / stride); first = ` 最初は (${px % pw}, ${Math.floor(px / pw)})`; }
    n++;
  }
  return n ? `${n} ちがう${first}` : 'ok';
}

function expectSame(p: GroundPlan): void {
  const a = whole(p);
  const b = stitched(p);
  expect(diff(a.rgba, b.rgba, 4, p.pw), '地面の 色').toBe('ok');
  p.liquids.forEach((lq, li) => {
    expect(a.at[li].some((v) => v), `${lq.kind} が ある`).toBe(true);
    expect(diff(a.at[li], b.at[li], 1, p.pw), `${lq.kind} の 形`).toBe('ok');
    for (let fr = 0; fr < 2; fr++) expect(diff(a.shore[li][fr], b.shore[li][fr], 4, p.pw), `${lq.kind} の 岸 ${fr}`).toBe('ok');
  });
}

/**
 * かたまりの はし（16・32 マス目）を またぐ ように 地形を おいた テスト用の マップ（40×36）。
 * 崖は 下の かたまりまで のびる・マップの 下の はしまで 続く ものも ある。
 */
function testRows(): string[] {
  const w = 40;
  const h = 36;
  const g: string[][] = [];
  for (let y = 0; y < h; y++) g.push([...'.'.repeat(w)].map((_, x) => (hash(x, y, 1) < 0.2 ? ',' : hash(x, y, 2) < 0.05 ? '*' : '.')));
  const fill = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c;
  };
  fill(12, 10, 20, 19, '~'); // 池（かたまりの 角を またぐ）
  fill(14, 12, 17, 17, 'w');
  fill(10, 15, 22, 15, 'b'); // 横の 橋
  fill(16, 8, 16, 21, 'b'); // たての 橋
  fill(0, 14, 39, 14, '='); // 道（たて・よこの はしを またぐ）
  fill(31, 0, 32, 35, '=');
  fill(3, 24, 13, 28, 'X'); // 崖（下の はしが かたまりの はし 32 を こえる）
  fill(5, 29, 9, 35, 'X'); // 崖（マップの 下の はしまで）
  fill(20, 22, 29, 33, '"'); // 草むら
  fill(33, 2, 38, 9, 'T'); // 森
  fill(24, 2, 29, 6, 's');
  fill(24, 7, 29, 9, 'n');
  fill(34, 18, 38, 22, 'L'); // 溶岩（かたまりの はし 32 を またぐ）
  fill(34, 24, 38, 30, 'c');
  fill(18, 30, 23, 35, 'g');
  fill(36, 32, 39, 35, 'C'); // 雲（浮島の ふち）
  fill(0, 0, 2, 2, 'p');
  fill(26, 18, 27, 21, 'o');
  fill(2, 31, 2, 33, 'v');
  return g.map((r) => r.join(''));
}

function testMap(theme: Theme, rows = testRows()): MapDef {
  return { id: `__ground_test_${theme}`, name: 'テスト', theme, bgm: 'route1', rows };
}

describe('地面の かたまり描き: つなぎ目が ない', () => {
  for (const theme of ['village', 'beach', 'volcano', 'snow', 'cave', 'sky'] as Theme[]) {
    it(`テスト用の マップ（${theme}）`, () => expectSame(planFor(testMap(theme))));
  }

  it('屋内（くっきりした 床と 壁・2 マスの 壁の 正面）', () => {
    const rows = testRows().map((r, y) => r.replace(/[^~wb]/g, (c) => (y % 9 === 0 ? '|' : c === 'X' ? '|' : 'f')));
    expectSame(planFor(testMap('indoor', rows)));
  });

  it('マップの 大きさが かたまりの 倍数でない（はしの かたまりが 小さい）', () => {
    const rows = testRows().slice(0, 21).map((r) => r.slice(0, 19));
    expectSame(planFor(testMap('field', rows)));
  });

  for (const id of ['homura', 'route2']) {
    it(`体験版の マップ ${id}`, () => expectSame(planFor(getMapDef(id))));
  }
});

// ------------------------------------------------------------ 先読み・捨てる（画面の かわりに 小さな にせもの）
class FakeCtx {
  fillStyle: unknown = '';
  globalCompositeOperation = 'source-over';
  putImageData(): void {}
  drawImage(): void {}
  fillRect(): void {}
  clearRect(): void {}
  translate(): void {}
  save(): void {}
  restore(): void {}
  createPattern(): object { return {}; }
}
class FakeCanvas {
  width = 0;
  height = 0;
  getContext(): FakeCtx { return new FakeCtx(); }
}

describe('地面の かたまり描き: 先読みと 捨てかた', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** 草原（cols×rows かたまり） */
  function bigGround(cols: number, rows: number) {
    vi.stubGlobal('document', { createElement: () => new FakeCanvas() });
    vi.stubGlobal('ImageData', class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} });
    const tiles = Array.from({ length: rows * 16 }, (_, y) => [...Array(cols * 16)].map((__, x) => (hash(x, y, 3) < 0.1 ? '"' : '.')).join(''));
    const plan = planFor({ id: `__ground_big_${cols}_${rows}`, name: 'ひろい', theme: 'field', bgm: 'route1', rows: tiles });
    return newGround(plan, { props: {} } as unknown as FieldArt, []);
  }

  it('画面に 映る かたまりは その場で 焼き、まわりは 動く 向きの 先から 少しずつ', () => {
    const gr = bigGround(6, 5);
    const view = { x: CHUNK_PX * 2 + 100, y: CHUNK_PX * 2 + 100, w: 640, h: 360 };
    const vis = prepareGround(gr, view);
    expect(vis.map((c) => c.key).sort()).toEqual([2 * 6 + 2, 2 * 6 + 3]);
    expect(gr.stats.sync).toBe(2);
    // 右へ 動いている
    pumpGround(gr, { ...view, x: view.x - 8 }, 0);
    pumpGround(gr, view, 1000);
    const order = [...gr.chunks.keys()].slice(2);
    expect(order.length).toBeGreaterThan(0);
    // 最初に 焼いた 先読みは 右の かたまり
    expect(order[0] % 6).toBeGreaterThanOrEqual(4);
    disposeGround(gr);
  }, 60000);

  it('持っている かたまりは 上限を こえず、画面に 映る ものは 捨てない', () => {
    const gr = bigGround(5, 4);
    gr.max = 6;
    for (let y = 0; y <= gr.plan.ph - 360; y += 600) {
      for (let x = 0; x <= gr.plan.pw - 640; x += 300) {
        const view = { x, y, w: 640, h: 360 };
        const vis = prepareGround(gr, view);
        pumpGround(gr, view, 1);
        expect(gr.chunks.size).toBeLessThanOrEqual(gr.max);
        for (const c of vis) expect(gr.chunks.get(c.key)).toBe(c);
      }
    }
    expect(gr.stats.evicted).toBeGreaterThan(0);
    expect(gr.stats.peak).toBeLessThanOrEqual(gr.max);
    disposeGround(gr);
    expect(gr.chunks.size).toBe(0);
    expect(gr.stats.pixels).toBe(0);
  }, 120000);

  it('上限は 画面の まわりの 先読みより 大きい', () => {
    // 先読みの 広さ（画面 ＋ まわり PREFETCH）に かかる かたまりの 数（いちばん 多い とき）
    const across = (view: number) => Math.ceil((view + 2 * PREFETCH) / CHUNK_PX) + 1;
    expect(across(640) * across(360)).toBeLessThanOrEqual(MAX_CHUNKS);
  });
});
