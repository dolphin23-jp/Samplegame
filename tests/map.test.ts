import { describe, expect, it } from 'vitest';
import { PILOT_SPECIES } from '../src/data/pilotSpecies';
import { buildTestVillage, doorStep, HOUSE_H, HOUSE_W, isBlocked, objectAt, tileAt, type MapData } from '../src/overworld/map';
import { newSave } from '../src/save/save';
import { T } from '../src/overworld/tiles';

/** フィールドと同じ当たり判定 */
const blocked = (m: MapData, x: number, y: number) => isBlocked(m, x, y);

function reachable(m: MapData, sx: number, sy: number): Set<string> {
  const seen = new Set([`${sx},${sy}`]);
  const q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (!seen.has(k) && !blocked(m, nx, ny)) { seen.add(k); q.push([nx, ny]); }
    }
  }
  return seen;
}

const adj = (set: Set<string>, x: number, y: number) =>
  [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => set.has(`${x + dx},${y + dy}`));

describe('テスト用の村マップ', () => {
  const m = buildTestVillage();
  const start = newSave().player;
  const reach = reachable(m, start.x, start.y);

  it('初期位置は歩ける場所', () => {
    expect(blocked(m, start.x, start.y)).toBe(false);
  });

  it('オブジェクトはすべてマップ内', () => {
    for (const o of m.objects) {
      expect(o.x).toBeGreaterThanOrEqual(0);
      expect(o.y).toBeGreaterThanOrEqual(0);
      expect(o.x).toBeLessThan(m.w);
      expect(o.y).toBeLessThan(m.h);
    }
  });

  it('草むらに歩いて行ける', () => {
    expect([...reach].some((k) => { const [x, y] = k.split(',').map(Number); return tileAt(m, x, y) === T.TALL; })).toBe(true);
  });

  it('看板・NPC・シンボル・置き物・家の扉に隣接して話しかけられる', () => {
    for (const o of m.objects) {
      if (o.kind === 'house') {
        const [x, y] = doorStep(o);
        expect(reach.has(`${x},${y}`)).toBe(true);
        expect(objectAt(m, x, y - 1)).toBe(o);
      } else expect(adj(reach, o.x, o.y)).toBe(true);
    }
  });

  it('家どうし・家と地形が重ならない', () => {
    const houses = m.objects.filter((o) => o.kind === 'house');
    for (const h of houses) {
      for (let y = h.y; y < h.y + HOUSE_H; y++) {
        for (let x = h.x; x < h.x + HOUSE_W; x++) {
          expect(tileAt(m, x, y)).toBe(T.GRASS);
          expect(objectAt(m, x, y)).toBe(h);
        }
      }
    }
  });

  it('出現モンスターとシンボルの種族データがある', () => {
    for (const e of m.encounters) expect(PILOT_SPECIES[e.species]).toBeDefined();
    for (const o of m.objects) if (o.kind === 'symbol') expect(PILOT_SPECIES[o.species]).toBeDefined();
  });
});
