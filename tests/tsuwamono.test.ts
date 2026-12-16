/**
 * つわもの（#383〜#387）: データの 整合性・いっぱんせんに 出られる 強さ・絵・うつろいの いせきでの 出かた・施設の 型。
 */
import { describe, expect, it } from 'vitest';
import font from '../public/fonts/dotgothic16.json';
import { ABILITIES } from '../src/data/abilities';
import { FACILITY_BANNED, FACILITY_SETS } from '../src/data/facility';
import { TSUWAMONO_FACILITY_SETS } from '../src/data/facilityTsuwamono';
import { canLearnTm, eggMovesOf, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { NATURES } from '../src/data/natures';
import { SIZE_CLASS } from '../src/data/sizes';
import { ALL_SPECIES_LIST, SPECIES } from '../src/data/species';
import { TSUWAMONO_DEX, TSUWAMONO_SPECIES_LIST } from '../src/data/speciesTsuwamono';
import { floorEncounters, TSUWAMONO_FLOOR, UTSUROI_RULES } from '../src/game/utsuroi';

const bst = (b: readonly number[]) => b.reduce((a, x) => a + x, 0);
/** public/ の ファイルの 一覧（中身は 読まない） */
const PUBLIC = new Set(Object.keys(import.meta.glob('../public/sprites/**/*.png')).map((k) => k.replace('../', '')));

describe('つわもの 5 種', () => {
  it('#383〜#387 の 進化しない 種族で、名前・図鑑・特性・技が ととのっている', () => {
    expect(TSUWAMONO_SPECIES_LIST.length).toBe(5);
    const glyphs = new Set<string>([...font.chars]);
    const names = new Set(ALL_SPECIES_LIST.filter((s) => !TSUWAMONO_DEX.includes(s.id)).map((s) => s.name));
    TSUWAMONO_SPECIES_LIST.forEach((s, i) => {
      expect(s.num, s.id).toBe(383 + i);
      expect(SPECIES[s.id]).toBe(s);
      expect(names.has(s.name), `${s.id} の 名前が かぶる`).toBe(false);
      expect(s.name, s.id).toMatch(/^[ァ-ヴー]{1,6}$/);
      expect(s.evo ?? [], s.id).toEqual([]);
      expect(s.prevo, s.id).toBeUndefined();
      for (const ch of s.name + s.dex.category + s.dex.text) if (ch !== ' ') expect(glyphs.has(ch), `${s.id} glyph ${ch}`).toBe(true);
      for (const a of [...s.abilities, ...(s.hidden ? [s.hidden] : [])]) expect(ABILITIES[a], `${s.id} ability ${a}`).toBeDefined();
      // 覚える技は どれも ある 技で、ほかの 種族の 専用技は かりない
      for (const [, mv] of learnsetOf(s)) {
        expect(MOVES[mv], `${s.id} ${mv}`).toBeDefined();
        expect(MOVES[mv].exclusive, `${s.id} ${mv} は 専用技`).toBeFalsy();
      }
      expect(eggMovesOf(s).length, s.id).toBeGreaterThanOrEqual(4);
      for (const mv of eggMovesOf(s)) expect(MOVES[mv], `${s.id} egg ${mv}`).toBeDefined();
    });
  });

  it('いっぱんせん（合計 574 まで）に 出られ、伝説より 弱い', () => {
    for (const s of TSUWAMONO_SPECIES_LIST) {
      expect(bst(s.base), s.id).toBeLessThanOrEqual(574);
      expect(bst(s.base), s.id).toBeGreaterThanOrEqual(500);
      expect(FACILITY_BANNED.includes(s.id), s.id).toBe(false);
    }
  });

  it('戦闘の 絵（正面・背面）と つれあるきの 絵が あり、サイズクラスが きまっている', () => {
    for (const id of TSUWAMONO_DEX) {
      for (const f of [`public/sprites/monsters/${id}_front.png`, `public/sprites/monsters/${id}_back.png`, `public/sprites/follow/${id}.png`]) {
        expect(PUBLIC.has(f), f).toBe(true);
      }
      expect(SIZE_CLASS[id], id).toBeDefined();
    }
  });

  it('うつろいの いせきの 40 階から つわもの枠が 1 つ ふえ、39 階までは 出ない', () => {
    const seen = new Set<string>();
    for (const rule of UTSUROI_RULES) {
      for (let k = 0; k < 200; k++) {
        const below = floorEncounters(k * 31 + 7, TSUWAMONO_FLOOR - 1, rule);
        expect(below.some((e) => TSUWAMONO_DEX.includes(e.species)), `${rule} ${k}`).toBe(false);
        const at = floorEncounters(k * 31 + 7, TSUWAMONO_FLOOR, rule).filter((e) => TSUWAMONO_DEX.includes(e.species));
        expect(at.length, `${rule} ${k}`).toBe(1);
        expect(at[0].min).toBe(at[0].max);
        seen.add(at[0].species);
      }
    }
    // シードが かわれば 5 種 すべてに であえる
    expect([...seen].sort()).toEqual([...TSUWAMONO_DEX].sort());
  });

  it('バトル施設の 型は 覚えられる 技・ある 道具と 性格だけで、施設の 型に まざっている', () => {
    for (const set of TSUWAMONO_FACILITY_SETS) {
      expect(FACILITY_SETS).toContain(set);
      const sp = SPECIES[set.species];
      const can = new Set([...learnsetOf(sp).map(([, m]) => m), ...eggMovesOf(sp)]);
      for (const mv of set.moves) expect(can.has(mv) || canLearnTm(sp, mv), `${set.species} ${mv}`).toBe(true);
      expect([...sp.abilities, sp.hidden]).toContain(set.ability);
      expect(Object.values(NATURES).some((n) => n.name === set.nature), set.nature).toBe(true);
    }
    expect(new Set(TSUWAMONO_FACILITY_SETS.map((s) => s.species))).toEqual(new Set(TSUWAMONO_DEX));
  });
});
