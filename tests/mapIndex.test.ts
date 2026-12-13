/**
 * 物の 場所の 索引（overworld/map.ts。大きな マップでも 物を 全部 なめない）の 点検。
 * - 当たり判定（staticBlocked）は、物を 全部 なめていた ころと 全マップ・全マスで 同じ 答え
 * - そのマスの 物（objectsAt）・まわりの 物（objectsNear）は もれなく、番号の 小さい 順
 */
import { describe, expect, it } from 'vitest';
import { doorOf, inside, objectsAt, objectsMaxH, objectsNear, parseMap, present, staticBlocked, type MapData } from '../src/overworld/map';
import { SOLID, TILE } from '../src/overworld/tiles';
import { BUILDINGS } from '../src/world/assets';
import { ALL_MAPS } from '../src/world/maps';

/** 索引を 使う 前の 当たり判定（物を 全部 なめる） */
function oldBlocked(m: MapData, x: number, y: number, flags: Record<string, boolean>, overTile = false): boolean {
  if (!inside(m, x, y)) return true;
  const t = m.tiles[y * m.w + x];
  if (!overTile && SOLID.has(t)) return true;
  if (m.blockers[y * m.w + x]) {
    const b = (m.def.objects ?? []).find((o) => o.kind === 'building' && x >= o.x && y >= o.y
      && x < o.x + BUILDINGS[o.sprite].w && y < o.y + BUILDINGS[o.sprite].h);
    if (b && present(b, flags)) return true;
  }
  for (const o of m.def.objects ?? []) {
    if (o.kind === 'decor' && o.solid && (o.w || o.h)) {
      if (x >= o.x && y >= o.y && x < o.x + (o.w ?? 1) && y < o.y + (o.h ?? 1) && present(o, flags)) return true;
      continue;
    }
    if (o.x !== x || o.y !== y || !present(o, flags)) continue;
    if (o.kind === 'decor' && o.solid) return true;
    if (o.kind === 'sign' && o.style !== 'none') return true;
    if (o.kind === 'item' && !o.hidden) return true;
    if (o.kind === 'symbol') return true;
  }
  return false;
}

describe('物の 索引', () => {
  it('当たり判定が 前と 同じ（全マップ・全マス・フラグ なし／ぜんぶ）', () => {
    for (const def of ALL_MAPS) {
      const m = parseMap(def);
      const all: Record<string, boolean> = {};
      for (const o of def.objects ?? []) {
        if (o.hideIf) all[o.hideIf] = true;
        if (o.showIf) all[o.showIf] = true;
        if (o.kind === 'item' || o.kind === 'symbol') all[o.flag] = true;
      }
      for (const flags of [{}, all]) {
        for (let y = -1; y <= m.h; y++) {
          for (let x = -1; x <= m.w; x++) {
            for (const over of [false, true]) {
              if (staticBlocked(m, x, y, flags, over) !== oldBlocked(m, x, y, flags, over)) {
                expect.fail(`${def.id} (${x},${y}) over=${over} flags=${Object.keys(flags).length}`);
              }
            }
          }
        }
      }
    }
  });

  it('そのマスの 物は もれなく、番号の 小さい 順（建物は 扉の マスも）', () => {
    for (const def of ALL_MAPS) {
      const m = parseMap(def);
      (def.objects ?? []).forEach((o, i) => {
        if (inside(m, o.x, o.y)) expect(objectsAt(m, o.x, o.y), `${def.id} ${i}`).toContain(i);
        if (o.kind === 'building') {
          const [dx, dy] = doorOf(o);
          if (inside(m, dx, dy)) expect(objectsAt(m, dx, dy)).toContain(i);
          const b = BUILDINGS[o.sprite];
          expect(objectsAt(m, o.x + b.w - 1, o.y + b.h - 1)).toContain(i);
        }
      });
      for (let y = 0; y < m.h; y++) {
        for (let x = 0; x < m.w; x++) {
          const l = objectsAt(m, x, y);
          expect([...l].sort((a, b) => a - b)).toEqual(l);
        }
      }
    }
  });

  it('まわりの 物は もれなく、番号の 小さい 順', () => {
    for (const id of ['minato', 'trial2', 'tsukimiya']) {
      const def = ALL_MAPS.find((d) => d.id === id)!;
      const m = parseMap(def);
      for (const [x0, y0, x1, y1] of [[0, 0, m.w, m.h], [5, 3, 12, 9], [-4, -4, 3, 3], [m.w - 6, m.h - 5, m.w + 4, m.h + 4]]) {
        const near = objectsNear(m, x0, y0, x1, y1);
        expect([...near].sort((a, b) => a - b)).toEqual(near);
        (def.objects ?? []).forEach((o, i) => {
          if (o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1) expect(near, `${id} ${i}`).toContain(i);
        });
      }
      const tallest = Math.max(...(def.objects ?? []).map((o) => (o.kind === 'building' ? BUILDINGS[o.sprite].h : o.kind === 'decor' ? o.h ?? 1 : 1)));
      expect(objectsMaxH(m)).toBe(tallest * TILE);
    }
  });
});
