/**
 * 世界のデータ（マップ・トレーナー・出現表）の点検。マップを書いたら、まずこれを通す。
 * - 文字・建物・置き物・人の絵の名前が正しいか
 * - 出入口・端のつながり・入口の名前の行き先があるか、着く場所が歩けるか
 * - トレーナーや出現表のモンスター・技・道具があるか
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../src/data/items';
import { MOVES } from '../src/data/moves';
import { SPECIES } from '../src/data/species';
import { parseMap, staticBlocked, tileAt } from '../src/overworld/map';
import { SURF, T } from '../src/overworld/tiles';
import { BUILDINGS, DECOR, NPC_SPRITES, TRAINER_SPRITES } from '../src/world/assets';
import { ALL_MAPS, getMapDef, hasMap } from '../src/world/maps';
import { ALL_TRAINERS, TRAINERS } from '../src/world/trainers';
import { BATTLE_BGS } from '../src/world/assets';
import { allEncounters } from '../src/world/encounters';

const npcSprites = new Set<string>(NPC_SPRITES);
const decor = new Set<string>(DECOR);
const trainerSprites = new Set<string>(TRAINER_SPRITES);
const bgs = new Set<string>(BATTLE_BGS);

/** 着く場所として歩けるか（フラグなしの状態で） */
function landable(mapId: string, x: number, y: number): string | null {
  if (!hasMap(mapId)) return `マップ ${mapId} が ない`;
  const m = parseMap(getMapDef(mapId));
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return `${mapId} (${x},${y}) は マップの外`;
  const t = tileAt(m, x, y);
  if (SURF.has(t)) return null; // 水の上に着く（うしおボード）
  if (staticBlocked(m, x, y, {})) return `${mapId} (${x},${y}) は 通れない マス（${t}）`;
  return null;
}

describe('マップ', () => {
  it('id が重ならない', () => {
    const ids = ALL_MAPS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const def of ALL_MAPS) {
    describe(def.id, () => {
      it('地形が読める（行の長さがそろっている）', () => {
        const widths = new Set(def.rows.map((r) => [...r].length));
        expect([...widths], `${def.id} の行の長さ`).toHaveLength(1);
        expect(() => parseMap(def)).not.toThrow();
      });

      it('オブジェクトの名前が正しい', () => {
        for (const o of def.objects ?? []) {
          const where = `${def.id} ${o.kind} (${o.x},${o.y})`;
          if (o.kind === 'npc' || o.kind === 'trainer') expect(npcSprites.has(o.sprite), `${where}: 歩く絵 ${o.sprite}`).toBe(true);
          if (o.kind === 'decor') expect(decor.has(o.sprite), `${where}: 置き物 ${o.sprite}`).toBe(true);
          if (o.kind === 'building') {
            expect(BUILDINGS[o.sprite], `${where}: 建物 ${o.sprite}`).toBeTruthy();
            if (o.to) {
              const err = landable(o.to, o.tx ?? 0, o.ty ?? 0);
              expect(err, `${where}: 建物の行き先`).toBeNull();
            }
          }
          if (o.kind === 'item') expect(ITEMS[o.item], `${where}: 道具 ${o.item}`).toBeTruthy();
          if (o.kind === 'symbol') {
            expect(SPECIES[o.species], `${where}: シンボル ${o.species}`).toBeTruthy();
            for (const mv of o.moves ?? []) expect(MOVES[mv], `${where}: 技 ${mv}`).toBeTruthy();
          }
          if (o.kind === 'trainer') expect(TRAINERS[o.trainer], `${where}: トレーナー ${o.trainer}`).toBeTruthy();
          const m = parseMap(def);
          expect(o.x >= 0 && o.y >= 0 && o.x < m.w && o.y < m.h, `${where}: マップの外`).toBe(true);
        }
      });

      it('人・道具・看板が壁や木に埋まっていない', () => {
        const m = parseMap(def);
        for (const o of def.objects ?? []) {
          if (o.kind !== 'npc' && o.kind !== 'trainer' && o.kind !== 'item' && o.kind !== 'symbol' && o.kind !== 'sign') continue;
          const t = tileAt(m, o.x, o.y);
          const ok = ![T.TREE, T.WALL, T.IWALL, T.VOID, T.PINE, T.PALM, T.ROCK, T.FENCE].includes(t as never) || (o.kind === 'item' && o.hidden);
          expect(ok, `${def.id} ${o.kind} (${o.x},${o.y}) が 地形 ${t} の上`).toBe(true);
        }
      });

      it('出入口の行き先がある', () => {
        for (const w of def.warps ?? []) {
          const where = `${def.id} warp (${w.x},${w.y}) → ${w.to}`;
          expect(hasMap(w.to), where).toBe(true);
          if (w.entry) {
            const e = getMapDef(w.to).entries?.[w.entry];
            expect(e, `${where}#${w.entry}`).toBeTruthy();
            if (e) expect(landable(w.to, e.x, e.y), where).toBeNull();
          } else {
            expect(landable(w.to, w.tx, w.ty), where).toBeNull();
          }
        }
        for (const [dir, e] of Object.entries(def.edges ?? {})) {
          if (!e) continue;
          expect(hasMap(e.to), `${def.id} edge ${dir} → ${e.to}`).toBe(true);
        }
        for (const [name, e] of Object.entries(def.entries ?? {})) {
          expect(landable(def.id, e.x, e.y), `${def.id} entry ${name}`).toBeNull();
        }
        if (def.fly) expect(landable(def.id, def.fly.x, def.fly.y), `${def.id} fly`).toBeNull();
      });

      it('出現表のモンスターがいる', () => {
        // マップの 表と 出現の 範囲（zones）の 表
        for (const enc of allEncounters(def)) {
          for (const list of Object.values(enc)) {
            for (const e of list ?? []) {
              expect(SPECIES[e.species], `${def.id}: ${e.species}`).toBeTruthy();
              expect(e.min <= e.max && e.min >= 1 && e.max <= 100, `${def.id}: ${e.species} Lv`).toBe(true);
            }
          }
        }
        const m = parseMap(def);
        for (const z of def.zones ?? []) {
          expect(z.w > 0 && z.h > 0 && z.x >= 0 && z.y >= 0 && z.x + z.w <= m.w && z.y + z.h <= m.h, `${def.id}: 出現の 範囲 (${z.x},${z.y}) が マップの 外`).toBe(true);
        }
        if (def.battleBg) expect(bgs.has(def.battleBg), `${def.id}: 戦闘背景 ${def.battleBg}`).toBe(true);
      });
    });
  }

  it('端のつながりは相手側からも戻れる', () => {
    const opposite = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
    for (const def of ALL_MAPS) {
      for (const [dir, e] of Object.entries(def.edges ?? {}) as [keyof typeof opposite, { to: string; offset?: number }][]) {
        if (!e || !hasMap(e.to)) continue;
        const back = getMapDef(e.to).edges?.[opposite[dir]];
        expect(back?.to, `${def.id} ${dir} → ${e.to} の戻り`).toBe(def.id);
        expect((back?.offset ?? 0) + (e.offset ?? 0), `${def.id} ↔ ${e.to} の offset は逆向き`).toBe(0);
      }
    }
  });
});

describe('トレーナー', () => {
  it('id が重ならない', () => {
    const ids = ALL_TRAINERS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  for (const t of ALL_TRAINERS) {
    it(t.id, () => {
      expect(trainerSprites.has(t.sprite) || npcSprites.has(t.sprite), `${t.id}: 絵 ${t.sprite}`).toBe(true);
      // 証の 数で かわる 段（tiers）も おなじ きまり。段の 数は 0〜8（証の 数）
      for (const k of [...Object.keys(t.tiers ?? {}), ...Object.keys(t.introByTier ?? {})]) {
        expect(Number.isInteger(Number(k)) && Number(k) >= 0 && Number(k) <= 8, `${t.id}: 段 ${k}`).toBe(true);
      }
      for (const party of [t.party, ...Object.values(t.tiers ?? {})]) {
        expect(party.length).toBeGreaterThan(0);
        expect(party.length).toBeLessThanOrEqual(6);
        for (const m of party) {
          expect(SPECIES[m.species], `${t.id}: ${m.species}`).toBeTruthy();
          for (const mv of m.moves ?? []) expect(MOVES[mv], `${t.id}: 技 ${mv}`).toBeTruthy();
          if (m.item) expect(ITEMS[m.item], `${t.id}: 道具 ${m.item}`).toBeTruthy();
        }
      }
      for (const it of t.items ?? []) expect(ITEMS[it], `${t.id}: 道具 ${it}`).toBeTruthy();
    });
  }
});
