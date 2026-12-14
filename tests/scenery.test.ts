/**
 * 見るだけの 置き物（MapDef.scenery）と 区域の 見た目（MapDef.look）の 点検。
 * 見た目だけの ものなので 当たり判定は かわらない。立つ 絵（flat で ない もの）は もともと 歩けない マス
 * （木・岩・かべ・水・建物）だけに 置く（歩ける マスに 立つ 絵が あると、ぶつかりそうで ぶつからない）。
 */
import { describe, expect, it } from 'vitest';
import { parseMap, staticBlocked } from '../src/overworld/map';
import { ALL_MAPS } from '../src/world/maps';
import { MIHATE_MAPS } from '../src/world/mihate';

const maps = [...new Map([...ALL_MAPS, ...MIHATE_MAPS].map((m) => [m.id, m])).values()];

describe('見るだけの 置き物', () => {
  for (const def of maps.filter((d) => d.scenery?.length)) {
    it(`${def.id}: 立つ 絵は 歩けない マスだけ・マップの 中`, () => {
      const m = parseMap(def);
      for (const d of def.scenery!) {
        const where = `${def.id} ${d.sprite} (${d.x},${d.y})`;
        for (let y = d.y; y < d.y + (d.h ?? 1); y++) {
          for (let x = d.x; x < d.x + (d.w ?? 1); x++) {
            expect(x >= 0 && y >= 0 && x < m.w && y < m.h, `${where}: マップの外`).toBe(true);
            if (!d.flat) expect(staticBlocked(m, x, y, {}), `${where}: (${x},${y}) は 歩ける マス`).toBe(true);
          }
        }
      }
    });
  }

  it('look の 木・岩の 名前が ある', () => {
    for (const def of maps) {
      for (const n of [...(def.look?.trees ?? []), ...(def.look?.rocks ?? [])]) expect(n.length, `${def.id}`).toBeGreaterThan(0);
    }
  });
});
