import { describe, expect, it } from 'vitest';
import font from '../public/fonts/dotgothic16.json';
import { MOVE_LIST, MOVES, MOVES_V2 } from '../src/data/moves';
import { TYPES } from '../src/data/types';

const PP_OK = new Set([5, 10, 15, 20, 25, 30, 35, 40]);
/** 威力 0 でもダメージを与える技（ダメージは特別な計算で決まる） */
const VARIABLE_POWER = new Set(['fixed_level', 'half_hp', 'super_fang', 'counter', 'mirror_coat', 'gyro_ball', 'reversal', 'random_power']);

describe('技データ（src/data/moves.ts）', () => {
  it('数はおよそ 200 で、id と名前が重複しない', () => {
    expect(MOVE_LIST.length).toBeGreaterThanOrEqual(190);
    expect(MOVE_LIST.length).toBeLessThanOrEqual(220);
    expect(new Set(MOVE_LIST.map((m) => m.id)).size).toBe(MOVE_LIST.length);
    expect(new Set(MOVE_LIST.map((m) => m.name)).size).toBe(MOVE_LIST.length);
    // MOVES は 本編の 技（MOVES_V2）も ふくむ。体験版の 技と id・名前が かさならない
    const all = [...MOVE_LIST, ...MOVES_V2];
    expect(new Set(all.map((m) => m.id)).size).toBe(all.length);
    expect(new Set(all.map((m) => m.name)).size).toBe(all.length);
    expect(Object.keys(MOVES).length).toBe(all.length);
  });

  it('id は英小文字のスネークケース、名前はかな（と漢字）で 8 文字以内', () => {
    for (const m of [...MOVE_LIST, ...MOVES_V2]) {
      expect(m.id, m.id).toMatch(/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/);
      expect([...m.name].length, m.name).toBeLessThanOrEqual(8);
      expect(m.name, m.id).toMatch(/^[ぁ-ゖァ-ヺー一-鿿]+$/);
    }
  });

  it('どのタイプにも 8 個以上の技がある', () => {
    for (const t of TYPES) {
      expect(MOVE_LIST.filter((m) => m.type === t).length, t).toBeGreaterThanOrEqual(8);
    }
  });

  it('わざマシンは 1〜44 が 1 つずつ（41〜44 は フィールドの技）', () => {
    const nums = MOVE_LIST.filter((m) => m.tm !== undefined).map((m) => m.tm!).sort((a, b) => a - b);
    expect(nums).toEqual(Array.from({ length: 44 }, (_, i) => i + 1));
    for (const n of [41, 42, 43, 44]) expect(MOVE_LIST.find((m) => m.tm === n)?.terrain, `tm${n}`).toBeDefined();
  });

  it('フィールドの技は 4 つ（いなずま・わかば・ゆめうつつ・あさもや）で、場に はたらく 変化技', () => {
    const t = MOVE_LIST.filter((m) => m.terrain);
    expect(t.map((m) => m.terrain).sort()).toEqual(['electric', 'grassy', 'misty', 'psychic']);
    for (const m of t) expect(m).toMatchObject({ cat: 'status', target: 'field', acc: 0 });
  });

  it('数値が現行世代の範囲に収まる', () => {
    for (const m of [...MOVE_LIST, ...MOVES_V2]) {
      if (m.id === 'struggle') expect(m.pp).toBe(1);
      else expect(PP_OK.has(m.pp), `${m.id} pp ${m.pp}`).toBe(true);
      expect(m.acc, m.id).toBeGreaterThanOrEqual(0);
      expect(m.acc, m.id).toBeLessThanOrEqual(100);
      expect(Number.isInteger(m.prio ?? 0) && (m.prio ?? 0) >= -7 && (m.prio ?? 0) <= 5, m.id).toBe(true);
      expect(m.special, m.id).not.toBe('ohko');
      if (m.cat === 'status') expect(m.power, m.id).toBe(0);
      else expect(m.power > 0 || VARIABLE_POWER.has(m.special ?? ''), `${m.id} power`).toBe(true);
      if (m.hits) expect([[2, 5], [2, 2]]).toContainEqual(m.hits);
      if (m.boostChance !== undefined) expect(m.boosts, m.id).toBeDefined();
      if (m.statusChance !== undefined) expect(m.status, m.id).toBeDefined();
      if (m.cat === 'status' && m.status) expect(m.statusChance, m.id).toBeUndefined();
      if (m.boosts) expect(m.boostSelf, `${m.id} boostSelf`).toBeDefined();
    }
  });

  it('説明文は「。」で終わり、長すぎない', () => {
    for (const m of [...MOVE_LIST, ...MOVES_V2]) {
      expect(m.desc.endsWith('。'), m.id).toBe(true);
      const len = [...m.desc.replace(/ /g, '')].length;
      expect(len, `${m.id}: ${m.desc}`).toBeGreaterThanOrEqual(10);
      expect(len, `${m.id}: ${m.desc}`).toBeLessThanOrEqual(42);
    }
  });

  it('名前と説明文の文字はすべてフォントにある', () => {
    const chars = new Set([...font.chars]);
    for (const m of [...MOVE_LIST, ...MOVES_V2]) {
      for (const ch of m.name + m.desc) expect(chars.has(ch), `${m.id}: ${ch}`).toBe(true);
    }
  });

  it('ゲームで使っている技は id・名前・性能が変わっていない', () => {
    expect(MOVES.wata_atari).toMatchObject({ name: 'わたあたり', type: 'normal', cat: 'phys', power: 40, acc: 100, pp: 35, flags: ['contact'] });
    expect(MOVES.shiofuki).toMatchObject({ name: 'うしおのいぶき', type: 'water', cat: 'spec', power: 50, acc: 100, pp: 25 });
    expect(MOVES.uzushio_kiba).toMatchObject({ name: 'うずしおのきば', type: 'dragon', cat: 'phys', power: 65, acc: 95, pp: 15, flinch: 10 });
    expect(MOVES.uzushio_kiba.flags).toEqual(expect.arrayContaining(['contact', 'bite']));
    expect(MOVES.ishi_manazashi).toMatchObject({ name: 'いしのまなざし', type: 'rock', cat: 'spec', power: 60, acc: 100, pp: 15, boosts: { acc: -1 }, boostSelf: false, boostChance: 30 });
    expect(MOVES.rune_hikari).toMatchObject({ name: 'ルーンのひかり', type: 'psychic', cat: 'spec', power: 70, acc: 100, pp: 15, boosts: { spd: -1 }, boostSelf: false, boostChance: 20 });
    expect(MOVES.struggle).toMatchObject({ type: 'normal', power: 50, acc: 0, pp: 1, special: 'struggle' });
  });
});
