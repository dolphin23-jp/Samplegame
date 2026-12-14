/**
 * 証の 数で 野生の レベルが あがる 区域（MapDef.wildLift・world/mihate/wildLift.ts。docs/v2/BALANCE.md §5）と
 * しんげき の がくしゅうのわ（game/difficulty.ts の expShareRate）の 点検。
 */
import { describe, expect, it } from 'vitest';
import { expShareRate, trainerBattleOpts, wildBattleOpts } from '../src/game/difficulty';
import { liftWild, WILD_EVO_GRACE, wildLiftAt } from '../src/world/encounters';
import { MIHATE_MAPS } from '../src/world/mihate';
import { ACT1_LIFT, ACT2_LIFT, ACT3_LIFT } from '../src/world/mihate/wildLift';

const map = (id: string) => MIHATE_MAPS.find((m) => m.id === id)!;

describe('証の 数で あがる 野生', () => {
  it('証の 数 いかで いちばん 大きい キーの ぶん あがる', () => {
    const def = { wildLift: { 4: 7, 5: 14 } };
    expect([2, 3, 4, 5, 8].map((b) => wildLiftAt(def, b))).toEqual([0, 0, 7, 14, 14]);
    expect(wildLiftAt({}, 8)).toBe(0);
  });

  it('あげた ことで 進化の レベル ＋ ゆとり に とどいた 種族は 進化した すがた', () => {
    // スナオヨギ（32 で カナトカゲ）
    expect(liftWild('sunaoyogi', 30, 0)).toEqual({ species: 'sunaoyogi', level: 30 });
    expect(liftWild('sunaoyogi', 30, 7)).toEqual({ species: 'sunaoyogi', level: 37 });
    expect(liftWild('sunaoyogi', 30, 14)).toEqual({ species: 'kanatokage', level: 44 });
    expect(liftWild('sunaoyogi', 30, 32 + WILD_EVO_GRACE - 30 - 1).species).toBe('sunaoyogi');
    // 大量発生の 種族（evolve: false）は レベルだけ
    expect(liftWild('sunaoyogi', 30, 14, false)).toEqual({ species: 'sunaoyogi', level: 44 });
    // もとの 表で すでに こえて いる 種族は 表の とおり（その 地の 種族を のこす）
    expect(liftWild('momoppa', 54, 6).species).toBe('momoppa');
  });

  it('順番 自由の 幕の 区域に つく。幕の あとで とおる 道には つかない', () => {
    for (const id of ['hatenashi', 'sokusen2', 'benigara_mine_b1']) expect(map(id).wildLift, id).toBe(ACT1_LIFT);
    for (const id of ['isago', 'sokusen8', 'neyuki_lake', 'sokozora_deep']) expect(map(id).wildLift, id).toBe(ACT2_LIFT);
    for (const id of ['mishirazu', 'amanofuchi_peak']) expect(map(id).wildLift, id).toBe(ACT3_LIFT);
    for (const id of ['niihari', 'sokusen6', 'sokusen11', 'noroshi', 'kiri_no_ne', 'toomi', 'kumo_kayoiji']) expect(map(id).wildLift, id).toBeUndefined();
  });
});

describe('しんげき の がくしゅうのわ', () => {
  it('ミハテは 0.4、体験版は 4 ぶんの 1、ほかの むずかしさは はんぶん', () => {
    expect(expShareRate('extreme', 'mihate')).toBe(0.4);
    expect(expShareRate('extreme', 'soratsugi')).toBe(0.25);
    expect(expShareRate('extreme')).toBe(0.25);
    expect(expShareRate('hard', 'mihate')).toBe(0.5);
    expect(expShareRate('normal')).toBe(0.5);
    expect(wildBattleOpts('extreme', 'mihate').expShareRate).toBe(0.4);
    expect(trainerBattleOpts({ id: 'mh_leader_abumi' }, 'extreme', { battleStyle: 'set' }, 'mihate').expShareRate).toBe(0.4);
  });
});
