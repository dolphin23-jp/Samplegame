/**
 * 調査道具と その 地形（game/tools.ts・docs/v2/FEATURES.md §5）。
 * 通れるか（道具・乗る・ひらいた）、門の フラグと 内側、いわの 落とし物（シードで きまる）、
 * つた・とびだし台、開発用の 試しの マップ（dev_tools）の つじつま、体験版の マップに 本編の 地形が 出ないこと。
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import {
  diveAt, fromInside, gateAt, gateFlag, glideFrom, hasToolFor, ROCK_DROP_CHANCE, ROCK_DROPS, rockDrop, rockSeed, seededRandom,
  SURF_ITEMS, surfItem, terrainKind, terrainPassable, TOOL, TOOL_FOR, TOOL_HINT, TOOL_USE_TEXT, vineTop,
} from '../src/game/tools';
import { addItem } from '../src/game/state';
import { migrate, newSave } from '../src/save/save';
import { parseMap, staticBlocked, tileAt } from '../src/overworld/map';
import { CHARS, GROUND_OF, RIDE_ONLY, SOLID, SURF, T } from '../src/overworld/tiles';
import { ALL_MAPS, getMapDef, hasMap, MAP_IDS } from '../src/world/maps';
import { DEV_MAPS } from '../src/world/maps/dev';
import type { MapDef } from '../src/world/types';

const NEW_CHARS = ['B', 'd', 'N', 'k', 'Z', 'W', 'G', 'M', 'V'];
const NEW_TILES = [T.THORN, T.SOFTSAND, T.DEEPSNOW, T.CRACKED, T.VINE, T.GLIDE, T.GATE, T.CLIMB];

describe('道具の だいじなもの', () => {
  it('道具は ぜんぶ だいじなもの', () => {
    for (const id of [...Object.values(TOOL), 'harikobako']) {
      expect(ITEMS[id], id).toBeTruthy();
      expect(ITEMS[id].pocket, id).toBe('key');
    }
    expect(ITEMS.kazauke.name).toBe('かざうけのほ');
    expect(ITEMS.kazenori).toBeUndefined();
  });

  it('道具を もっている ＝ バッグに ある', () => {
    const s = newSave();
    expect(hasToolFor(s, 'thorn')).toBe(false);
    addItem(s, TOOL.cut);
    expect(hasToolFor(s, 'thorn')).toBe(true);
    expect(hasToolFor(s, 'cracked')).toBe(false);
    // 門と のぼり場は 道具が いらない
    expect(hasToolFor(s, 'gate')).toBe(true);
    expect(hasToolFor(s, 'climb')).toBe(true);
  });

  it('うきぐは うしおボードと おなじ（どちらでも 水の上を すすめる）', () => {
    expect(SURF_ITEMS).toEqual(['tide_board', 'ukigu']);
    const s = newSave();
    expect(surfItem(s)).toBeNull();
    addItem(s, 'ukigu');
    expect(surfItem(s)).toBe('ukigu');
    addItem(s, 'tide_board');
    expect(surfItem(s)).toBe('tide_board');
  });

  it('ヒントと バッグの ことばが そろっている', () => {
    for (const k of Object.keys(TOOL_FOR) as (keyof typeof TOOL_FOR)[]) expect(TOOL_HINT[k], k).toBeTruthy();
    expect(TOOL_HINT.gate).toBe('むこうがわから かんぬきが かかっている。');
    for (const id of ['yabukiri', 'iwawari', 'yojinobori', 'mogurimen', 'kazauke']) expect(TOOL_USE_TEXT[id], id).toBeTruthy();
  });
});

describe('地形の 文字と タイル', () => {
  it('本編の 文字は それぞれ 1 つの タイル（W は 深い水）', () => {
    expect(NEW_CHARS.map((c) => CHARS[c])).toEqual([T.THORN, T.SOFTSAND, T.DEEPSNOW, T.CRACKED, T.VINE, T.DEEP, T.GLIDE, T.GATE, T.CLIMB]);
    for (const t of NEW_TILES) expect(terrainKind(t), String(t)).toBeTruthy();
    expect(terrainKind(T.GRASS)).toBeNull();
  });

  it('地面の 絵は いまある 地面に のせる（新しい 地面は ない）', () => {
    const known = new Set(Object.entries(GROUND_OF).filter(([t]) => !NEW_TILES.includes(Number(t) as never)).map(([, g]) => g));
    for (const t of NEW_TILES) if (GROUND_OF[t]) expect(known.has(GROUND_OF[t]), String(t)).toBe(true);
  });

  it('体験版の マップには 本編の 地形が 出てこない', () => {
    for (const def of ALL_MAPS) {
      for (const row of def.rows) for (const c of NEW_CHARS) expect(row.includes(c), `${def.id}: ${c}`).toBe(false);
      expect(def.dives ?? [], def.id).toEqual([]);
      expect(def.glides ?? [], def.id).toEqual([]);
      expect(def.gates ?? [], def.id).toEqual([]);
    }
  });
});

describe('通れるか', () => {
  it('とげの しげみ・ひびの いわ・門は ひらくまで 通れない', () => {
    for (const t of [T.THORN, T.CRACKED, T.GATE]) {
      expect(terrainPassable(t, {}), String(t)).toBe(false);
      expect(terrainPassable(t, { riding: true }), String(t)).toBe(false);
      expect(terrainPassable(t, { open: true }), String(t)).toBe(true);
    }
  });

  it('やわらかい すな・ふかい ゆきは 乗っている ときだけ', () => {
    for (const t of RIDE_ONLY) {
      expect(terrainPassable(t, {})).toBe(false);
      expect(terrainPassable(t, { surfing: true })).toBe(false);
      expect(terrainPassable(t, { riding: true })).toBe(true);
      expect(SOLID.has(t)).toBe(false);
    }
  });

  it('つたの かべは 歩いては 通れない（のぼる うごきで こえる）。のぼり場・とびだし台は 歩ける', () => {
    expect(terrainPassable(T.VINE, {})).toBe(false);
    expect(terrainPassable(T.VINE, { riding: true, open: true })).toBe(false);
    expect(terrainPassable(T.CLIMB, {})).toBe(true);
    expect(terrainPassable(T.GLIDE, {})).toBe(true);
  });

  it('ふつうの 地形は いままで どおり', () => {
    expect(terrainPassable(T.GRASS, {})).toBe(true);
    expect(terrainPassable(T.GRASS, { riding: true })).toBe(true);
    expect(terrainPassable(T.TREE, { riding: true, open: true })).toBe(false);
    expect(terrainPassable(T.DEEP, {})).toBe(false);
    expect(terrainPassable(T.DEEP, { surfing: true })).toBe(true);
    expect(terrainPassable(T.WATER, { riding: true })).toBe(false);
  });
});

describe('内側の 門', () => {
  const g = { x: 4, y: 17, inside: 'down' as const };

  it('フラグの 名前', () => {
    expect(gateFlag('dev_tools', 4, 17)).toBe('gate_dev_tools_4_17');
  });

  it('内側に 立って 門を 向いた ときだけ ひらける', () => {
    expect(fromInside(g, 4, 18, 'up')).toBe(true);
    expect(fromInside(g, 4, 18, 'left')).toBe(false);
    expect(fromInside(g, 4, 16, 'down')).toBe(false); // そとがわ
    expect(fromInside(g, 3, 17, 'right')).toBe(false);
    const side = { x: 5, y: 5, inside: 'left' as const };
    expect(fromInside(side, 4, 5, 'right')).toBe(true);
    expect(fromInside(side, 6, 5, 'left')).toBe(false);
  });

  it('ひらいた 門は セーブに のこる（読みこみなおしても ひらいた まま）', () => {
    const s = newSave();
    s.flags[gateFlag('dev_tools', 4, 17)] = true;
    const back = migrate(JSON.parse(JSON.stringify(s)));
    expect(back.flags[gateFlag('dev_tools', 4, 17)]).toBe(true);
    expect(terrainPassable(T.GATE, { open: !!back.flags[gateFlag('dev_tools', 4, 17)] })).toBe(true);
    expect(back.flags[gateFlag('dev_tools', 23, 17)]).toBeUndefined();
  });
});

describe('ひびの いわの 落とし物', () => {
  it('おなじ シードなら おなじ 結果', () => {
    for (let n = 0; n < 50; n++) {
      const seed = rockSeed('dev_tools', 17, 20, n);
      expect(rockDrop(seededRandom(seed))).toBe(rockDrop(seededRandom(seed)));
    }
    expect(rockSeed('a', 1, 2, 3)).toBe(rockSeed('a', 1, 2, 3));
    expect(rockSeed('a', 1, 2, 3)).not.toBe(rockSeed('a', 1, 2, 4));
  });

  it('ときどき（約 3 割）表の 道具が 出る', () => {
    let hit = 0;
    const seen = new Map<string, number>();
    const N = 20000;
    const rand = seededRandom(12345);
    for (let i = 0; i < N; i++) {
      const it = rockDrop(rand);
      if (!it) continue;
      hit++;
      seen.set(it, (seen.get(it) ?? 0) + 1);
    }
    expect(hit / N).toBeGreaterThan(ROCK_DROP_CHANCE - 0.02);
    expect(hit / N).toBeLessThan(ROCK_DROP_CHANCE + 0.02);
    for (const d of ROCK_DROPS) {
      expect(ITEMS[d.item], d.item).toBeTruthy();
      expect(seen.get(d.item) ?? 0, d.item).toBeGreaterThan(0);
    }
    // 重みの 大きい ものほど よく 出る
    expect(seen.get('drop_m')!).toBeGreaterThan(seen.get('fire_stone')!);
  });
});

describe('つたの かべ・とびだし台', () => {
  const grid = (rows: string[]) => (x: number, y: number) => CHARS[rows[y]?.[x] ?? 'T'] ?? T.TREE;

  it('つたは 1〜2 マス。のぼった 先は つたの 上', () => {
    expect(vineTop(grid(['.', 'Z', '.']), 0, 2)).toEqual({ x: 0, y: 0, vines: 1 });
    expect(vineTop(grid(['.', 'Z', 'Z', '.']), 0, 3)).toEqual({ x: 0, y: 0, vines: 2 });
    expect(vineTop(grid(['.', 'Z', 'Z', 'Z', '.']), 0, 4)).toBeNull();
    expect(vineTop(grid(['.', '.']), 0, 1)).toBeNull();
  });

  it('とびだし台は 向きが あうときだけ', () => {
    const def = { glides: [{ x: 3, y: 2, facing: 'down', tx: 3, ty: 8 }] } as unknown as MapDef;
    expect(glideFrom(def, 3, 2, 'down')).toEqual({ tx: 3, ty: 8, dist: 6, lifts: 0 });
    expect(glideFrom(def, 3, 2, 'left')).toBeNull();
    expect(glideFrom(def, 4, 2, 'down')).toBeNull();
  });
});

describe('開発用の 試しの マップ', () => {
  it('ALL_MAPS には 入らないが id では 読める', () => {
    for (const def of DEV_MAPS) {
      expect(MAP_IDS.includes(def.id), def.id).toBe(false);
      expect(hasMap(def.id), def.id).toBe(true);
      expect(getMapDef(def.id)).toBe(def);
    }
  });

  it('本編の 地形が ぜんぶ ある', () => {
    const rows = getMapDef('dev_tools').rows.join('');
    for (const c of NEW_CHARS) expect(rows.includes(c), c).toBe(true);
  });

  for (const def of DEV_MAPS) {
    describe(def.id, () => {
      const m = parseMap(def);

      it('文字が ぜんぶ わかる・行の 長さが そろう', () => {
        for (const row of def.rows) {
          expect(row.length).toBe(def.rows[0].length);
          for (const c of row) expect(CHARS[c], `${def.id}: '${c}'`).toBeDefined();
        }
      });

      it('W と dives が 1 対 1。行き先に 着ける', () => {
        const ws: string[] = [];
        def.rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'W') ws.push(`${x},${y}`); }));
        const downs = (def.dives ?? []).filter((d) => !d.up);
        expect(downs.map((d) => `${d.x},${d.y}`).sort()).toEqual(ws.sort());
        for (const d of def.dives ?? []) {
          expect(hasMap(d.to), d.to).toBe(true);
          const to = getMapDef(d.to);
          const e = d.entry ? to.entries?.[d.entry] : { x: d.tx!, y: d.ty! };
          expect(e, `${d.to}#${d.entry}`).toBeTruthy();
          const tm = parseMap(to);
          const t = tileAt(tm, e!.x, e!.y);
          expect(SURF.has(t) || !staticBlocked(tm, e!.x, e!.y, {}), `${d.to} (${e!.x},${e!.y})`).toBe(true);
          if (d.up) expect(staticBlocked(m, d.x, d.y, {}), 'うきあがる 所は 歩ける').toBe(false);
          else expect(SURF.has(tileAt(m, d.x, d.y))).toBe(true);
          expect(diveAt(def, d.x, d.y)).toBe(d);
        }
      });

      it('とびだし台は G の 上・着地点は まっすぐ 先で 歩ける', () => {
        const gs: string[] = [];
        def.rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'G') gs.push(`${x},${y}`); }));
        for (const g of def.glides ?? []) {
          expect(gs.includes(`${g.x},${g.y}`), `${g.x},${g.y}`).toBe(true);
          const dx = Math.sign(g.tx - g.x);
          const dy = Math.sign(g.ty - g.y);
          expect(dx === 0 || dy === 0).toBe(true);
          const dir = g.facing === 'up' ? [0, -1] : g.facing === 'down' ? [0, 1] : g.facing === 'left' ? [-1, 0] : [1, 0];
          expect([dx, dy]).toEqual(dir);
          expect(staticBlocked(m, g.tx, g.ty, {}), `${g.tx},${g.ty}`).toBe(false);
        }
        for (const p of gs) expect((def.glides ?? []).some((g) => `${g.x},${g.y}` === p), p).toBe(true);
      });

      it('M には gates が ある・内側に 立てる', () => {
        def.rows.forEach((row, y) => [...row].forEach((c, x) => {
          if (c !== 'M') return;
          const g = gateAt(def, x, y);
          expect(g, `${x},${y}`).toBeTruthy();
          const d = g!.inside === 'up' ? [0, -1] : g!.inside === 'down' ? [0, 1] : g!.inside === 'left' ? [-1, 0] : [1, 0];
          expect(staticBlocked(m, x + d[0], y + d[1], {}), `${x},${y} の 内側`).toBe(false);
        }));
      });

      it('入口は 歩ける', () => {
        for (const [k, e] of Object.entries(def.entries ?? {})) {
          const t = tileAt(m, e.x, e.y);
          expect(SURF.has(t) || !staticBlocked(m, e.x, e.y, {}), k).toBe(true);
        }
      });

      it('道具は ある', () => {
        for (const o of def.objects ?? []) if (o.kind === 'item') expect(ITEMS[o.item], o.item).toBeTruthy();
      });
    });
  }
});
