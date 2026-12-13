import { describe, expect, it } from 'vitest';
import { ALL_SPECIES_LIST, SPECIES, SPECIES_LIST } from '../src/data/species';
import { ABILITIES } from '../src/data/abilities';
import { TYPES, type TypeId } from '../src/data/types';
import type { SpeciesData } from '../src/data/schema';

const EVO_ITEMS = [
  'fire_stone', 'water_stone', 'thunder_stone', 'leaf_stone', 'moon_stone', 'sun_stone',
  'ice_stone', 'dusk_stone', 'dawn_stone', 'shiny_stone', 'rune_stone',
];
const bst = (s: SpeciesData) => s.base.reduce((a, b) => a + b, 0);

describe('種族データ（150 種）', () => {
  it('ちょうど 150 種で、図鑑番号が 1〜150 の順に並ぶ', () => {
    expect(SPECIES_LIST.length).toBe(150);
    SPECIES_LIST.forEach((s, i) => expect(s.num, s.id).toBe(i + 1));
    expect(new Set(SPECIES_LIST.map((s) => s.num)).size).toBe(150);
  });

  it('id と名前が重複せず、名前はカタカナ 6 文字以内', () => {
    expect(new Set(SPECIES_LIST.map((s) => s.id)).size).toBe(150);
    expect(new Set(SPECIES_LIST.map((s) => s.name)).size).toBe(150);
    // SPECIES は 本編の 種族も ふくむ（本編の 点検は tests/mihate.test.ts）
    expect(Object.keys(SPECIES).length).toBe(ALL_SPECIES_LIST.length);
    for (const s of SPECIES_LIST) expect(SPECIES[s.id], s.id).toBe(s);
    for (const s of SPECIES_LIST) {
      expect(s.id, s.id).toMatch(/^[a-z]+$/);
      expect([...s.name].length, s.name).toBeLessThanOrEqual(6);
      expect(s.name, s.name).toMatch(/^[ァ-ヶー]+$/);
    }
  });

  it('特性と隠れ特性は abilities.ts にあるものだけ', () => {
    for (const s of SPECIES_LIST) {
      expect(s.abilities.length, s.id).toBeGreaterThanOrEqual(1);
      expect(s.abilities.length, s.id).toBeLessThanOrEqual(2);
      for (const a of s.abilities) expect(ABILITIES[a], `${s.id}: ${a}`).toBeDefined();
      expect(s.hidden, s.id).toBeDefined();
      expect(ABILITIES[s.hidden!], `${s.id}: ${s.hidden}`).toBeDefined();
    }
  });

  it('進化先が存在し、進化先の prevo が戻ってくる。道具は決められた石だけ', () => {
    for (const s of SPECIES_LIST) {
      for (const e of s.evo ?? []) {
        const to = SPECIES[e.to];
        expect(to, `${s.id} -> ${e.to}`).toBeDefined();
        expect(to.prevo, `${e.to}.prevo`).toBe(s.id);
        expect(to.num, `${e.to} は ${s.id} の後ろに並ぶ`).toBeGreaterThan(s.num);
        expect('trade' in e, `${s.id}: 交換進化は使わない`).toBe(false);
        if ('item' in e) expect(EVO_ITEMS, `${s.id}: ${e.item}`).toContain(e.item);
        if ('level' in e) expect(e.level, s.id).toBeGreaterThan(1);
      }
      if (s.prevo) {
        const pre = SPECIES[s.prevo];
        expect(pre, `${s.id}.prevo`).toBeDefined();
        expect(pre.evo?.some((e) => e.to === s.id), `${s.prevo} -> ${s.id}`).toBe(true);
      }
    }
  });

  it('18 タイプすべてが 5〜22 種に現れる', () => {
    const count = Object.fromEntries(TYPES.map((t) => [t, 0])) as Record<TypeId, number>;
    for (const s of SPECIES_LIST) {
      if (s.types.length === 2) expect(s.types[0], s.id).not.toBe(s.types[1]);
      for (const t of s.types) count[t]++;
    }
    for (const t of TYPES) {
      expect(count[t], t).toBeGreaterThanOrEqual(5);
      expect(count[t], t).toBeLessThanOrEqual(22);
    }
  });

  it('画像の決まっている 3 種はそのまま', () => {
    expect(SPECIES.watabo?.name).toBe('ワタボウシ');
    expect(SPECIES.watabo?.types).toEqual(['grass']);
    expect(SPECIES.shiokaze?.name).toBe('シオカゼ');
    expect(SPECIES.shiokaze?.types).toEqual(['water', 'dragon']);
    expect(SPECIES.runemask?.name).toBe('ルーンマスク');
    expect(SPECIES.runemask?.types).toEqual(['rock', 'psychic']);
  });

  it('序盤（村・草原・森）に種族値 320 以下が 12 種以上いる', () => {
    const early = SPECIES_LIST.filter(
      (s) => s.habitat.some((h) => h === 'village' || h === 'field' || h === 'forest') && bst(s) <= 320,
    );
    expect(early.length).toBeGreaterThanOrEqual(12);
  });

  it('数値と文章が決まりの範囲に収まる', () => {
    for (const s of SPECIES_LIST) {
      expect(s.catchRate, s.id).toBeGreaterThanOrEqual(3);
      expect(s.catchRate, s.id).toBeLessThanOrEqual(255);
      for (const v of s.base) expect(v, s.id).toBeGreaterThan(0);
      expect(bst(s), s.id).toBeGreaterThanOrEqual(250);
      expect(bst(s), s.id).toBeLessThanOrEqual(680);
      const ev = Object.values(s.evYield).reduce((a, b) => a + (b ?? 0), 0);
      expect(ev, s.id).toBeGreaterThanOrEqual(1);
      expect(ev, s.id).toBeLessThanOrEqual(3);
      expect((s.coverage ?? []).length, s.id).toBeLessThanOrEqual(2);
      expect(s.habitat.length, s.id).toBeGreaterThan(0);
      expect(s.learnset, s.id).toBeUndefined();
      expect(s.dex.category.endsWith('モンスター'), s.id).toBe(true);
      expect(s.dex.text.endsWith('。'), s.id).toBe(true);
      const kana = [...s.dex.text.replace(/ /g, '')].length;
      expect(kana, `${s.id}: ${s.dex.text}`).toBeGreaterThanOrEqual(30);
      expect(kana, `${s.id}: ${s.dex.text}`).toBeLessThanOrEqual(60);
      expect(s.art.length, s.id).toBeGreaterThan(40);
      expect(s.art, s.id).not.toMatch(/'/);
    }
  });

  it('伝説と幻は 1 段階で、図鑑の最後に並ぶ', () => {
    const legends: [string, TypeId[], number][] = [
      ['amakakeru', ['dragon', 'flying'], 680],
      ['tsuchinomiya', ['ground', 'rock'], 680],
      ['kakehashi', ['psychic', 'steel'], 600],
    ];
    for (const [id, types, total] of legends) {
      const s = SPECIES[id];
      expect(s, id).toBeDefined();
      expect(s.types).toEqual(types);
      expect(bst(s), id).toBe(total);
      expect(s.rarity).toBe('special');
      expect(s.habitat).toEqual(['special']);
      expect(s.evo).toBeUndefined();
      expect(s.prevo).toBeUndefined();
      expect(s.num).toBeGreaterThanOrEqual(141);
    }
    expect(SPECIES.amakakeru.abilities).toContain('sky_sovereign');
    expect(SPECIES.kakehashi.abilities).toContain('rune_ward');
  });
});
