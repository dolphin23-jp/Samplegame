/**
 * マップの つながり（src/world/mapGraph.ts）の 点検: 目的地の 矢印の 道さがし（マップの 並び・出口の マス）、
 * 地図の 場所の まとめかた、踏破率。体験版の マップで たしかめる。
 */
import { describe, expect, it } from 'vitest';
import { recordVisit } from '../src/game/explore';
import { parseMap, staticBlocked, tileAt } from '../src/overworld/map';
import { findPath, type PathGrid } from '../src/overworld/pathfind';
import { newSave } from '../src/save/save';
import { CAMPAIGNS } from '../src/world';
import { GOALS } from '../src/world/goals';
import { ALL_MAPS, getMapDef } from '../src/world/maps';
import { discovery, mapExits, mapLinks, mapRoute, regionLayout } from '../src/world/mapGraph';
import type { MapDef } from '../src/world/types';

/** 地形と 物だけの 道さがしの 地図（人は いない ものと する） */
function staticGrid(def: MapDef, flags: Record<string, boolean> = {}): PathGrid {
  const m = parseMap(def);
  const warps = new Set((def.warps ?? []).map((w) => `${w.x},${w.y}`));
  return {
    w: m.w, h: m.h,
    tile: (x, y) => tileAt(m, x, y),
    blocked: (x, y) => staticBlocked(m, x, y, flags),
    warp: (x, y) => warps.has(`${x},${y}`),
    trigger: () => false,
  };
}

describe('マップの 道さがし', () => {
  it('さとやま → カザミし は 1ばんどうろ を とおる', () => {
    expect(mapRoute(ALL_MAPS, 'satoyama', 'kazami')).toEqual(['satoyama', 'route1', 'kazami']);
    expect(mapRoute(ALL_MAPS, 'kazami', 'satoyama')).toEqual(['kazami', 'route1', 'satoyama']);
  });

  it('家の 2かい から しれんの やかたまで（階段・扉・端を まぜて）', () => {
    expect(mapRoute(ALL_MAPS, 'home_2f', 'trial1')).toEqual(['home_2f', 'home_1f', 'satoyama', 'route1', 'kazami', 'trial1']);
  });

  it('おなじ マップは 1 つ、つながらない ところと 無い マップは null', () => {
    expect(mapRoute(ALL_MAPS, 'kazami', 'kazami')).toEqual(['kazami']);
    expect(mapRoute(ALL_MAPS, 'satoyama', 'kazashirube_hall')).toBeNull();
    expect(mapRoute(ALL_MAPS, 'satoyama', 'nowhere')).toBeNull();
  });

  it('フラグで 消えた 建物の 扉は とおらない', () => {
    const maps: MapDef[] = [
      { id: 'a', name: 'A', theme: 'field', bgm: '', rows: ['....', '....', '....', '....', '....', '....'],
        objects: [{ kind: 'building', x: 0, y: 0, sprite: 'house_red', to: 'b', hideIf: 'gone' }] },
      { id: 'b', name: 'B', theme: 'indoor', bgm: '', indoor: true, rows: ['...'] },
    ];
    expect(mapLinks(maps[0])).toEqual([{ to: 'b', kind: 'door' }]);
    expect(mapRoute(maps, 'a', 'b', {})).toEqual(['a', 'b']);
    expect(mapRoute(maps, 'a', 'b', { gone: true })).toBeNull();
    expect(mapExits(maps[0], 'b', { gone: true })).toEqual([]);
  });

  it('体験版の 目あての 行き先は みな さとやまから 行ける', () => {
    for (const g of GOALS) expect(mapRoute(ALL_MAPS, 'satoyama', g.target!), g.target).not.toBeNull();
  });
});

describe('出口の マス', () => {
  it('さとやまの 北の 端から 1ばんどうろへ。スタートの 場所から 歩いて 行ける', () => {
    const def = getMapDef('satoyama');
    const exits = mapExits(def, 'route1');
    expect(exits.length).toBeGreaterThan(0);
    for (const e of exits) {
      expect(e.kind).toBe('edge');
      expect(e.y).toBe(0);
      expect(e.dir).toBe('up');
    }
    const start = CAMPAIGNS.soratsugi.respawn;
    const res = findPath(staticGrid(def), start, exits.map((e) => ({ x: e.x, y: e.y, last: e.dir ?? null })));
    expect(res).not.toBeNull();
    expect(exits.some((e) => e.x === res!.end[0] && e.y === res!.end[1])).toBe(true);
  });

  it('研究所へは 建物の 扉、家の 中からは 出入口', () => {
    expect(mapExits(getMapDef('satoyama'), 'lab_in')).toEqual([expect.objectContaining({ kind: 'door' })]);
    const out = mapExits(getMapDef('lab_in'), 'satoyama');
    expect(out).toEqual([{ x: 7, y: 8, kind: 'warp' }]);
    const res = findPath(staticGrid(getMapDef('lab_in')), { x: 7, y: 5 }, out.map((e) => ({ x: e.x, y: e.y, last: null })));
    expect(res?.end).toEqual([7, 8]);
  });

  it('道の 先の マップへの 出口が かならず ある（体験版の すべての つながり）', () => {
    for (const def of ALL_MAPS) {
      for (const l of mapLinks(def)) expect(mapExits(def, l.to).length, `${def.id} → ${l.to}`).toBeGreaterThan(0);
    }
  });
});

describe('地図の 場所', () => {
  const layout = regionLayout(ALL_MAPS);

  it('屋内で ない マップは 場所に なり、家や 館は まわりの 町に まとまる', () => {
    const outdoor = ALL_MAPS.filter((m) => !m.indoor || m.townMap).map((m) => m.id);
    expect(layout.places.map((p) => p.id).sort()).toEqual(outdoor.sort());
    expect(layout.placeOf.get('lab_in')).toBe('satoyama');
    expect(layout.placeOf.get('home_2f')).toBe('satoyama');
    expect(layout.placeOf.get('trial1')).toBe('kazami');
    expect(layout.placeOf.get('minato_warehouse')).toBe('minato');
    // 台本だけで 行く ところは どこにも のらない
    expect(layout.placeOf.has('kazashirube_hall')).toBe(false);
  });

  it('町は townMap の 位置、ほかは 地図の 中', () => {
    for (const p of layout.places) {
      const def = getMapDef(p.id);
      if (def.townMap) expect([p.x, p.y]).toEqual([def.townMap.x, def.townMap.y]);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(1);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(1);
    }
    // 1ばんどうろ は さとやまと カザミしの あいだ
    const r1 = layout.byId.get('route1')!;
    expect(r1.y).toBeLessThan(0.78);
    expect(r1.y).toBeGreaterThan(0.55);
    // かさならない（地図の 上で 4 ドット 以上 はなれる）
    for (const a of layout.places) {
      for (const b of layout.places) {
        if (a === b) continue;
        expect(Math.hypot((a.x - b.x) * 624, (a.y - b.y) * 288), `${a.id} ${b.id}`).toBeGreaterThan(4);
      }
    }
  });

  it('踏破率は 入った 場所（中の 家も）÷ 場所の 数', () => {
    const s = newSave();
    const total = layout.places.length;
    expect(discovery(layout, s)).toEqual({ visited: 0, total, pct: 0 });
    recordVisit(s, 'home_2f'); // 家の 中 → さとやま
    expect(discovery(layout, s).visited).toBe(1);
    recordVisit(s, 'satoyama');
    recordVisit(s, 'route1');
    s.flags.visited_kazami = true; // むかしの セーブの フラグ
    expect(discovery(layout, s)).toEqual({ visited: 3, total, pct: Math.floor(300 / total) });
    // 名所も 数える
    expect(discovery(layout, s, ['tree', 'falls'])).toEqual({ visited: 3, total: total + 2, pct: Math.floor(300 / (total + 2)) });
    s.landmarks = ['tree'];
    expect(discovery(layout, s, ['tree', 'falls']).visited).toBe(4);
    for (const m of ALL_MAPS) recordVisit(s, m.id);
    expect(discovery(layout, s).pct).toBe(100);
  });
});
