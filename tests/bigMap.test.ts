/**
 * 開発用の 大きな マップ（src/dev/bigMap.ts）の 点検。
 * - 体験版の 世界（ALL_MAPS・MAP_IDS）には 入っていない（addDevMap で 足した ときだけ 引ける）
 * - 160×160 で、草むら・道・川（ふかみ・はし）・すなはま・木・崖・だんさ・岩が そろう
 * - 物は マップの 中の 歩ける マスに、重ならずに 置かれ、はじめの 場所から 道を 歩ける
 */
import { describe, expect, it } from 'vitest';
import { BIG_MAP_ID, makeBigMap } from '../src/dev/bigMap';
import { SPECIES } from '../src/data/species';
import { inside, parseMap, staticBlocked, tileAt } from '../src/overworld/map';
import { SOLID, T } from '../src/overworld/tiles';
import { BUILDINGS, DECOR, NPC_SPRITES } from '../src/world/assets';
import { addDevMap, ALL_MAPS, getMapDef, hasMap, MAP_IDS } from '../src/world/maps';
import { allEncounters, encountersAt } from '../src/world/encounters';

describe('開発用の 大きな マップ', () => {
  const def = makeBigMap();
  const m = parseMap(def);

  it('体験版の 世界には 入っていない', () => {
    expect(MAP_IDS).not.toContain(BIG_MAP_ID);
    expect(ALL_MAPS.some((d) => d.id === BIG_MAP_ID)).toBe(false);
    expect(hasMap(BIG_MAP_ID)).toBe(false);
    addDevMap(def);
    expect(getMapDef(BIG_MAP_ID)).toBe(def);
    expect(MAP_IDS).not.toContain(BIG_MAP_ID);
  });

  it('160×160 で、いろいろな 地面が そろう。いつ 作っても 同じ', () => {
    expect(def.rows.length).toBe(160);
    for (const r of def.rows) expect(r.length).toBe(160);
    const have = new Set(m.tiles);
    for (const t of [T.GRASS, T.GRASS2, T.TALL, T.PATH, T.WATER, T.DEEP, T.BRIDGE, T.SAND, T.TREE, T.PINE, T.WALL, T.LEDGE, T.ROCK, T.PAVE, T.DIRT]) {
      expect(have.has(t), `タイル ${t}`).toBe(true);
    }
    expect(makeBigMap().rows).toEqual(def.rows);
    expect(makeBigMap(64).rows.length).toBe(64);
  });

  it('物は 歩ける マスに 重ならずに 置く', () => {
    const objs = def.objects ?? [];
    expect(objs.length).toBeGreaterThan(400);
    const seen = new Set<number>();
    for (const o of objs) {
      const [w, h] = o.kind === 'building' ? [BUILDINGS[o.sprite].w, BUILDINGS[o.sprite].h] : [1, 1];
      for (let y = o.y; y < o.y + h; y++) {
        for (let x = o.x; x < o.x + w; x++) {
          expect(inside(m, x, y)).toBe(true);
          expect(SOLID.has(tileAt(m, x, y)), `${o.kind} (${x},${y})`).toBe(false);
          expect(seen.has(y * m.w + x), `重なり (${x},${y})`).toBe(false);
          seen.add(y * m.w + x);
        }
      }
      if (o.kind === 'npc') expect(NPC_SPRITES).toContain(o.sprite);
      if (o.kind === 'decor') expect(DECOR).toContain(o.sprite);
    }
  });

  it('はじめの 場所から 道を たどって 遠くまで 歩ける', () => {
    const st = def.entries!.start;
    expect(staticBlocked(m, st.x, st.y, {})).toBe(false);
    // 歩ける マスを 数える（水・崖を こえない）
    const seen = new Uint8Array(m.w * m.h);
    const q = [st.y * m.w + st.x];
    seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop()!;
      const x = i % m.w;
      const y = Math.floor(i / m.w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inside(m, nx, ny) || seen[ny * m.w + nx]) continue;
        const t = tileAt(m, nx, ny);
        if (t === T.WATER || t === T.DEEP || t === T.LEDGE || staticBlocked(m, nx, ny, {})) continue;
        seen[ny * m.w + nx] = 1;
        q.push(ny * m.w + nx);
      }
    }
    const n = seen.reduce((a, b) => a + b, 0);
    expect(n).toBeGreaterThan(m.w * m.h * 0.4);
  });

  it('場所ごとの 出現表', () => {
    for (const z of def.zones ?? []) {
      expect(z.x + z.w).toBeLessThanOrEqual(m.w);
      expect(z.y + z.h).toBeLessThanOrEqual(m.h);
    }
    for (const e of allEncounters(def)) for (const s of [...(e.grass ?? []), ...(e.water ?? [])]) expect(SPECIES[s.species]).toBeTruthy();
    const nw = encountersAt(def, 10, 10).encounters;
    const ne = encountersAt(def, 150, 10).encounters;
    const s = encountersAt(def, 10, 150);
    expect(nw).toBe(def.encounters);
    expect(ne).not.toBe(nw);
    expect(s.encounters).not.toBe(nw);
    expect(s.rate).toBe(1 / 16);
  });
});
