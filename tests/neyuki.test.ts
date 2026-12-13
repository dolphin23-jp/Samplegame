/**
 * ネユキの もり（第2幕 東）の しかけ: こおりの 床・うすい こおり・こおりあなの しれん・こおった おがわ・みずうみの しま。
 * すべる きまりは game/ice.ts、うすい こおりは game/tide.ts（層の u）。マップは src/world/mihate/neyuki/。
 */
import { describe, expect, it } from 'vitest';
import { iceSolve, slideFrom, slideNext, thinIceFrozen, type IceGrid } from '../src/game/ice';
import { tideOverrides, tideTile } from '../src/game/tide';
import { parseMap, present, staticBlocked, tileAt } from '../src/overworld/map';
import { findPath, type PathGrid } from '../src/overworld/pathfind';
import { CHARS, RIDE_ONLY, SOLID, SURF, T } from '../src/overworld/tiles';
import type { Facing } from '../src/save/save';
import { NF } from '../src/world/mihate/neyuki/flags';
import { BANK_E, BANK_W, CREEK, GAUGE_AT, NEYUKI, POND } from '../src/world/mihate/neyuki/forest';
import { ISLAND, NEYUKI_LAKE } from '../src/world/mihate/neyuki/lake';
import { SOKUSEN10, S10_POND } from '../src/world/mihate/neyuki/sokusen10';
import { TRIAL_ENTRY, TRIAL_HOLES, TRIAL_SHIRAKABA, TRIAL_ZARAME } from '../src/world/mihate/neyuki/trial';
import type { MapDef } from '../src/world/types';

const DIRS: [Facing, number, number][] = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];

/** 文字の 絵から こおりの 格子（# かべ・i こおり・n ゆき・v 段差・* 踏むと 動く マス） */
function toy(rows: string[]): IceGrid {
  const at = (x: number, y: number) => rows[y]?.[x] ?? '#';
  return {
    tile: (x, y) => ({ i: T.ICE, n: T.SNOW, v: T.LEDGE, '*': T.ICE } as Record<string, number>)[at(x, y)] ?? T.WALL,
    blocked: (x, y) => at(x, y) === '#',
    trigger: (x, y) => at(x, y) === '*',
  };
}

interface Opts { frozen?: boolean; surf?: boolean; ride?: boolean; flags?: Record<string, boolean> }

/** マップの 格子（主人公が 歩く・すべる。人と 置き物で ふさがる。うすい こおりは frozen で きまる） */
function mapGrid(def: MapDef, o: Opts = {}): IceGrid & { w: number; h: number } {
  const m = parseMap(def);
  const flags = o.flags ?? {};
  const over = def.tides ? tideOverrides(def.tides, m.w, m.h, 'high', flags, !!o.frozen) : new Map<number, number>();
  const people = new Set<number>();
  const triggers = new Set<number>();
  for (const ob of def.objects ?? []) {
    if (!present(ob, flags)) continue;
    if (ob.kind === 'npc' || ob.kind === 'trainer') people.add(ob.y * m.w + ob.x);
    if (ob.kind === 'trigger') {
      for (let dy = 0; dy < (ob.h ?? 1); dy++) for (let dx = 0; dx < (ob.w ?? 1); dx++) triggers.add((ob.y + dy) * m.w + ob.x + dx);
    }
  }
  const tiles: number[] = [];
  const block: boolean[] = [];
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      const t = over.get(y * m.w + x) ?? tileAt(m, x, y);
      tiles.push(t);
      block.push(staticBlocked(m, x, y, flags, true) || people.has(y * m.w + x)
        || (SURF.has(t) ? !o.surf : RIDE_ONLY.has(t) ? !o.ride : SOLID.has(t)));
    }
  }
  const out = (x: number, y: number) => x < 0 || y < 0 || x >= m.w || y >= m.h;
  return {
    w: m.w, h: m.h,
    tile: (x, y) => (out(x, y) ? T.WALL : tiles[y * m.w + x]),
    blocked: (x, y) => out(x, y) || block[y * m.w + x],
    trigger: (x, y) => triggers.has(y * m.w + x),
  };
}

/** 歩く・すべる で とどく マス（段差は 下へ 飛びおりる） */
function reach(g: IceGrid & { w: number; h: number }, from: { x: number; y: number }): Set<number> {
  const k = (x: number, y: number) => y * g.w + x;
  const seen = new Set([k(from.x, from.y)]);
  const q: [number, number][] = [[from.x, from.y]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [d, dx, dy] of DIRS) {
      let to: { x: number; y: number } | null;
      if (g.tile(x + dx, y + dy) === T.LEDGE) to = d === 'down' && !g.blocked(x, y + 2) ? { x, y: y + 2 } : null;
      else to = slideFrom(g, x, y, d);
      if (!to || seen.has(k(to.x, to.y))) continue;
      seen.add(k(to.x, to.y));
      q.push([to.x, to.y]);
    }
  }
  return seen;
}

function nextTo(set: Set<number>, w: number, x: number, y: number): boolean {
  return DIRS.some(([, dx, dy]) => set.has((y + dy) * w + x + dx));
}

describe('こおりの 床の きまり', () => {
  const g = toy([
    '#######',
    '#iiiin#',
    '#i#iii#',
    '#iiv*i#',
    '#######',
  ]);
  it('かべか こおりで ない マスまで すべる', () => {
    expect(slideFrom(g, 2, 1, 'down')).toBeNull(); // かべには ふみだせない
    expect(slideFrom(g, 1, 1, 'right')).toMatchObject({ x: 5, y: 1 }); // ゆきで とまる
    expect(slideFrom(g, 1, 3, 'up')).toMatchObject({ x: 1, y: 1 });
    expect(slideFrom(g, 3, 1, 'down')).toMatchObject({ x: 3, y: 2 }); // 段差の 前で とまる
    expect(slideFrom(g, 5, 1, 'down')).toMatchObject({ x: 5, y: 3 });
  });
  it('踏むと 動く マスで とまる', () => {
    expect(slideFrom(g, 5, 3, 'left')).toMatchObject({ x: 4, y: 3 });
    expect(slideNext(g, 4, 3, 'left')).toBeNull();
  });
  it('うすい こおりは よると あさ だけ こおる', () => {
    expect(thinIceFrozen('night')).toBe(true);
    expect(thinIceFrozen('morning')).toBe(true);
    expect(thinIceFrozen('day')).toBe(false);
    expect(thinIceFrozen('evening')).toBe(false);
    expect(tideTile('u', 'high', true)).toBeNull();
    expect(tideTile('u', 'high', false)).toBe(T.WATER);
    expect(tideTile('u', 'low', false)).toBe(T.WATER);
    expect(CHARS['i']).toBe(T.ICE);
  });
  it('タップの 道さがしも すべって かぞえる', () => {
    const rows = ['#####', '#n###', '#iii#', '###n#', '#####'];
    const at = (x: number, y: number) => rows[y]?.[x] ?? '#';
    const pg: PathGrid = {
      w: 5, h: 5,
      tile: (x, y) => (at(x, y) === 'i' ? T.ICE : at(x, y) === 'n' ? T.SNOW : T.WALL),
      blocked: (x, y) => at(x, y) === '#',
      warp: () => false,
      trigger: () => false,
    };
    // (1,1) → 下へ (1,2)（こおり）→ 右へ すべって (3,2) → 下 (3,3)
    const r = findPath(pg, { x: 1, y: 1 }, [{ x: 3, y: 3, last: null }]);
    expect(r?.dirs).toEqual(['down', 'right', 'down']);
  });
});

describe('こおりあなの しれん', () => {
  const flags = { [NF.trialGuide]: true };
  const g = mapGrid(TRIAL_SHIRAKABA, { flags });
  const holes = new Set(TRIAL_HOLES.map(([x, y]) => y * g.w + x));
  const isHole = (x: number, y: number) => holes.has(y * g.w + x);
  const atZarame = (x: number, y: number) => Math.abs(x - TRIAL_ZARAME.x) + Math.abs(y - TRIAL_ZARAME.y) === 1;

  it('つりあなを よけて ザラメの 前まで すべれる', () => {
    const dirs = iceSolve(g, TRIAL_ENTRY, atZarame, g.w, isHole);
    expect(dirs, 'とける 手').not.toBeNull();
    expect(dirs!.length).toBeGreaterThan(8);
  });

  it('どこで とまっても やりなおせる（あなに おちたら 入口。とじこめられない）', () => {
    // あなに おちると 入口へ もどる として、入口から とどく とまり場 すべてから ザラメか 入口へ 行ける
    const k = (x: number, y: number) => y * g.w + x;
    const seen = new Set([k(TRIAL_ENTRY.x, TRIAL_ENTRY.y)]);
    const q: [number, number][] = [[TRIAL_ENTRY.x, TRIAL_ENTRY.y]];
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const [d] of DIRS) {
        let r = slideFrom(g, x, y, d);
        if (!r) continue;
        if (isHole(r.x, r.y)) r = { ...TRIAL_ENTRY, tiles: 0 };
        if (seen.has(k(r.x, r.y))) continue;
        seen.add(k(r.x, r.y));
        q.push([r.x, r.y]);
      }
    }
    expect(seen.size).toBeGreaterThan(40);
    for (const c of seen) {
      const x = c % g.w;
      const y = Math.floor(c / g.w);
      const back = iceSolve(g, { x, y }, (ax, ay) => atZarame(ax, ay) || isHole(ax, ay) || (ax === TRIAL_ENTRY.x && ay === TRIAL_ENTRY.y), g.w);
      expect(back, `(${x},${y}) から ぬけられない`).not.toBeNull();
    }
  });

  it('ザラメの 前から 出口まで もどれる', () => {
    const start = { x: TRIAL_ZARAME.x - 1, y: TRIAL_ZARAME.y };
    const out = iceSolve(g, start, (x, y) => (x === TRIAL_ENTRY.x && y === TRIAL_ENTRY.y) || isHole(x, y), g.w);
    expect(out).not.toBeNull();
  });

  it('つりあなは すべて こおりの 上で、 入口へ もどる できごとが ある', () => {
    for (const [x, y] of TRIAL_HOLES) {
      expect(g.tile(x, y), `(${x},${y})`).toBe(T.ICE);
      expect(TRIAL_SHIRAKABA.objects!.some((o) => o.kind === 'trigger' && o.x === x && o.y === y)).toBe(true);
    }
  });
});

describe('ネユキの もり', () => {
  const flags = { [NF.thinSeen]: true, [NF.asked]: true };

  it('うすい こおりの かわ: ひるは うきぐで、 よるは すべって、 どちらの 岸からも わたれる', () => {
    const y = 44;
    for (const o of [{ frozen: false, surf: true }, { frozen: true }] as Opts[]) {
      const g = mapGrid(NEYUKI, { ...o, flags });
      expect(reach(g, { x: BANK_W, y }).has(y * g.w + BANK_E), `西 → 東 ${JSON.stringify(o)}`).toBe(true);
      expect(reach(g, { x: BANK_E, y }).has(y * g.w + BANK_W), `東 → 西 ${JSON.stringify(o)}`).toBe(true);
    }
    // ひるに うきぐ なしでは わたれない（水）
    const day = mapGrid(NEYUKI, { frozen: false, flags });
    expect(day.tile(BANK_W + 1, y)).toBe(T.WATER);
    expect(reach(day, { x: BANK_W, y }).has(y * day.w + BANK_E)).toBe(false);
  });

  it('こおった おがわ: 3つの めもりの となりへ すべって 行けて、 岸へ もどれる', () => {
    const g = mapGrid(NEYUKI, { flags });
    const bank = { x: CREEK.x - 1, y: CREEK.y + 4 };
    const r = reach(g, bank);
    for (const [x, y] of GAUGE_AT) expect(nextTo(r, g.w, x, y), `めもり (${x},${y})`).toBe(true);
    for (const c of r) {
      const back = reach(g, { x: c % g.w, y: Math.floor(c / g.w) });
      expect(back.has(bank.y * g.w + bank.x), `(${c % g.w},${Math.floor(c / g.w)}) から 岸へ`).toBe(true);
    }
  });

  it('こおった いけの しま: 北の 岸から すべって とどき、 もどれる', () => {
    const g = mapGrid(NEYUKI, { flags });
    const bank = { x: POND.x + 11, y: POND.y - 1 };
    const isle = { x: POND.x + 11, y: POND.y + 9 };
    const r = reach(g, bank);
    expect(nextTo(r, g.w, isle.x, isle.y), 'しまの いし').toBe(true);
    for (const c of r) {
      expect(reach(g, { x: c % g.w, y: Math.floor(c / g.w) }).has(bank.y * g.w + bank.x)).toBe(true);
    }
  });
});

describe('こおりの みずうみ・しらかばみち', () => {
  const flags = { [NF.kasureBeaten]: true, [NF.iceChecked]: true, [NF.st1]: true, [NF.thinSeen]: true };
  it('みずうみの しま: ひるも よるも 西の 岸から とどく', () => {
    for (const frozen of [false, true]) {
      const g = mapGrid(NEYUKI_LAKE, { frozen, flags });
      const r = reach(g, { x: 1, y: 20 });
      const on = [...Array(ISLAND.w * ISLAND.h).keys()].some((i) => r.has((ISLAND.y + Math.floor(i / ISLAND.w)) * g.w + ISLAND.x + (i % ISLAND.w)));
      expect(on, `しま frozen=${frozen}`).toBe(true);
    }
  });
  it('しらかばみちの こおった いけの むこうの 道具に とどく', () => {
    const g = mapGrid(SOKUSEN10);
    const r = reach(g, { x: S10_POND.x + 5, y: S10_POND.y - 1 });
    const it = SOKUSEN10.objects!.find((o) => o.kind === 'item' && o.flag === 'item_sokusen10_1')!;
    expect(nextTo(r, g.w, it.x, it.y)).toBe(true);
  });
});
