/**
 * タッチの 部品の点検: ジェスチャー（タップ・長押し・ドラッグ・ダブルタップ）、タップ領域（Hits）、
 * スクロール（Scroller）、クライアント座標から ゲーム座標への 変換。
 */
import { describe, expect, it } from 'vitest';
import { clientToGame, GestureTracker, LONG_PRESS_MS, type GestureEvent } from '../src/engine/gesture';
import { expandRect, Hits, MIN_TARGET, Scroller, type GestureSource } from '../src/engine/hits';

/** 1 フレームぶん 進めて、そのフレームの ジェスチャーの 種類を かえす */
function frame(g: GestureTracker, t: number): string[] {
  g.tick(t);
  return g.events.map((e) => e.kind);
}

function source(g: GestureTracker): GestureSource {
  return { gestures: g.events, pointer: g.state, claimLong: () => g.claimLong() };
}

describe('GestureTracker', () => {
  it('みじかく押して はなすと tap', () => {
    const g = new GestureTracker();
    g.down(1, 100, 100, 0);
    expect(frame(g, 16)).toEqual(['down']);
    g.up(1, 101, 100, 120);
    expect(frame(g, 132)).toEqual(['tap', 'up']);
  });

  it('長押しは 1 回だけ long。うけとられたら はなしても tap に ならない', () => {
    const g = new GestureTracker();
    g.down(1, 50, 50, 0);
    frame(g, 0);
    expect(frame(g, LONG_PRESS_MS + 1)).toEqual(['long']);
    expect(frame(g, LONG_PRESS_MS + 100)).toEqual([]);
    g.claimLong();
    g.up(1, 50, 50, 900);
    expect(frame(g, 916)).toEqual(['up']);
  });

  it('長押しを だれも うけとらなければ はなしたときに tap', () => {
    const g = new GestureTracker();
    g.down(1, 50, 50, 0);
    frame(g, LONG_PRESS_MS + 1);
    g.up(1, 50, 50, 700);
    expect(frame(g, 716)).toEqual(['tap', 'up']);
  });

  it('slop より 動かすと ドラッグ（はなすと 速さつきの dragEnd）', () => {
    const g = new GestureTracker();
    g.down(1, 100, 100, 0, 6);
    g.move(1, 100, 104, 16);
    expect(frame(g, 16)).toEqual(['down']);
    g.move(1, 100, 130, 32);
    expect(frame(g, 32)).toEqual(['dragStart', 'drag']);
    g.move(1, 100, 160, 48);
    g.up(1, 100, 190, 64);
    g.tick(64);
    const kinds = g.events.map((e) => e.kind);
    expect(kinds).toEqual(['drag', 'drag', 'dragEnd', 'up']);
    const end = g.events.find((e) => e.kind === 'dragEnd') as Extract<GestureEvent, { kind: 'dragEnd' }>;
    expect(end.vy).toBeGreaterThan(10);
    expect(kinds).not.toContain('tap');
  });

  it('すぐに 同じ所を 2 回 タップすると 2 回目が double', () => {
    const g = new GestureTracker();
    g.down(1, 10, 10, 0);
    g.up(1, 10, 10, 80);
    g.tick(80);
    expect((g.events.find((e) => e.kind === 'tap') as { double: boolean }).double).toBe(false);
    g.down(1, 12, 10, 200);
    g.up(1, 12, 10, 260);
    g.tick(260);
    expect((g.events.find((e) => e.kind === 'tap') as { double: boolean }).double).toBe(true);
  });

  it('consume した 指は はなしても tap に ならない', () => {
    const g = new GestureTracker();
    g.down(1, 10, 10, 0);
    frame(g, 16);
    g.consume();
    g.up(1, 10, 10, 50);
    expect(frame(g, 66)).toEqual(['up']);
  });

  it('2 本目の 指は 見ない', () => {
    const g = new GestureTracker();
    g.down(1, 10, 10, 0);
    g.down(2, 200, 200, 5);
    g.up(2, 200, 200, 30);
    expect(frame(g, 30)).toEqual(['down']);
    expect(g.state.down).toBe(true);
  });
});

describe('Hits', () => {
  it('あとから 登録した 領域が 上', () => {
    const h = new Hits();
    h.add('under', { x: 0, y: 0, w: 100, h: 100 });
    h.add('over', { x: 10, y: 10, w: 20, h: 20 });
    expect(h.find(15, 15)?.id).toBe('over');
    expect(h.find(50, 50)?.id).toBe('under');
  });

  it('小さい 的は MIN_TARGET まで ひろげて 当てる（ちょうど 入る的が 先）', () => {
    const h = new Hits();
    h.add('small', { x: 100, y: 100, w: 10, h: 10 });
    expect(h.find(95, 95)?.id).toBe('small');
    expect(h.find(100 - MIN_TARGET, 100)).toBeNull();
    const r = expandRect({ x: 100, y: 100, w: 10, h: 10 }, MIN_TARGET);
    expect(r).toEqual({ x: 90, y: 90, w: 30, h: 30 });
  });

  it('dispatch: tap は 当たった領域へ、どこにも 当たらなければ onMiss', () => {
    const g = new GestureTracker();
    const h = new Hits();
    const got: string[] = [];
    h.add('btn', { x: 0, y: 0, w: 50, h: 50 }, { tap: () => got.push('btn') });
    g.down(1, 10, 10, 0);
    g.up(1, 10, 10, 50);
    g.tick(50);
    h.dispatch(source(g), () => got.push('miss'));
    g.down(1, 300, 300, 1000);
    g.up(1, 300, 300, 1050);
    g.tick(1050);
    h.dispatch(source(g), () => got.push('miss'));
    expect(got).toEqual(['btn', 'miss']);
  });

  it('dispatch: long は 押しはじめた 領域へ（tap には ならない）', () => {
    const g = new GestureTracker();
    const h = new Hits();
    const got: string[] = [];
    const opts = { tap: () => got.push('tap'), long: () => got.push('long') };
    h.add('a', { x: 0, y: 0, w: 50, h: 50 }, opts);
    g.down(1, 10, 10, 0);
    g.tick(0);
    h.dispatch(source(g));
    expect(h.pressed(g.state)?.id).toBe('a');
    g.tick(LONG_PRESS_MS + 10);
    h.dispatch(source(g));
    g.up(1, 10, 10, 700);
    g.tick(700);
    h.dispatch(source(g));
    expect(got).toEqual(['long']);
  });

  it('dispatch: ドラッグは はじめた 領域が さいごまで うけとる', () => {
    const g = new GestureTracker();
    const h = new Hits();
    const phases: string[] = [];
    h.add('list', { x: 0, y: 0, w: 100, h: 100 }, { drag: (d) => phases.push(d.phase) });
    h.add('other', { x: 0, y: 100, w: 100, h: 100 }, { tap: () => phases.push('other') });
    g.down(1, 50, 50, 0, 6);
    g.move(1, 50, 80, 16);
    g.move(1, 50, 150, 32);
    g.up(1, 50, 160, 48);
    g.tick(48);
    h.dispatch(source(g));
    expect(phases[0]).toBe('start');
    expect(phases.at(-1)).toBe('end');
    expect(phases).not.toContain('other');
  });
});

describe('Scroller', () => {
  it('ドラッグで 動き、はなすと 慣性で すべって 行に そろう', () => {
    const s = new Scroller(30);
    s.setRows(20, 6);
    expect(s.max).toBe(14 * 30);
    s.drag({ phase: 'start', x: 0, y: 100, sx: 0, sy: 110, dx: 0, dy: -10, vx: 0, vy: 0 });
    s.drag({ phase: 'move', x: 0, y: 60, sx: 0, sy: 110, dx: 0, dy: -40, vx: 0, vy: 0 });
    expect(s.pos).toBe(50);
    s.drag({ phase: 'end', x: 0, y: 60, sx: 0, sy: 110, dx: 0, dy: 0, vx: 0, vy: -20 });
    expect(s.moving).toBe(true);
    for (let i = 0; i < 300; i++) s.update();
    expect(s.moving).toBe(false);
    expect(s.pos % 30).toBe(0);
    expect(s.pos).toBeGreaterThan(50);
    expect(s.pos).toBeLessThanOrEqual(s.max);
  });

  it('はみださない', () => {
    const s = new Scroller(30);
    s.setRows(5, 6);
    expect(s.max).toBe(0);
    s.drag({ phase: 'start', x: 0, y: 0, sx: 0, sy: 0, dx: 0, dy: -200, vx: 0, vy: 0 });
    expect(s.pos).toBe(0);
    s.setRows(10, 6);
    s.index = 99;
    expect(s.index).toBe(4);
  });
});

describe('clientToGame', () => {
  it('キャンバスの 位置と 大きさから ゲーム座標へ（レターボックスの ぶん ずらす）', () => {
    // 1194×834 の 画面に 1.5 倍（960×540）で まんなかに 置いた キャンバス
    const rect = { left: 117, top: 0, width: 960, height: 540 };
    expect(clientToGame(117, 0, rect, 640, 360)).toEqual({ x: 0, y: 0 });
    expect(clientToGame(117 + 480, 270, rect, 640, 360)).toEqual({ x: 320, y: 180 });
    const out = clientToGame(50, 600, rect, 640, 360);
    expect(out.x).toBeLessThan(0);
    expect(out.y).toBeGreaterThan(360);
  });
});
