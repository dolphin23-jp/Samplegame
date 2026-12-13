/**
 * 証の 数で かわる 相手（TrainerDef.tiers・introByTier。docs/v2/FEATURES.md §11）。
 * 証の 数 n 以下で いちばん 大きい 段を つかい、無ければ party・intro。むずかしさの 補正は 段を えらんだ あと。
 */
import { describe, expect, it } from 'vitest';
import { buildTrainerParty, pickTier, trainerIntro, trainerPartyFor } from '../src/battle/party';
import { adjustTrainerMon } from '../src/game/difficulty';
import type { TrainerDef } from '../src/world/types';
import { ALL_TRAINERS } from '../src/world/trainers';

const base: TrainerDef = {
  id: 'leader_test', cls: 'しるべもり', name: 'テスト', sprite: 'hayate', ai: 2,
  party: [{ species: 'hokuchi', level: 10 }],
  intro: 'ふつうの ことば',
  lose: 'まけた', after: 'また こんど',
};

const tiered: TrainerDef = {
  ...base,
  tiers: {
    0: [{ species: 'kororin', level: 12 }],
    3: [{ species: 'kororin', level: 30 }, { species: 'hibanagiri', level: 32, evs: { atk: 252, spe: 252 }, nature: 'いじっぱり', moves: ['wata_atari'] }],
    6: [{ species: 'hibanagiri', level: 55 }, { species: 'narukamo', level: 54 }, { species: 'watahime', level: 56 }],
  },
  introByTier: { 2: 'しるしを 2つ もっているね', 5: 'もう 5つ！' },
};

describe('段の えらびかた', () => {
  it('n 以下で いちばん 大きい 段（無ければ null）', () => {
    expect(pickTier(undefined, 3)).toBeNull();
    expect(pickTier({}, 3)).toBeNull();
    const t = { 0: 'a', 3: 'b', 6: 'c' };
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => pickTier(t, n))).toEqual([0, 0, 0, 3, 3, 3, 6, 6, 6]);
    expect([0, 1, 2, 5, 8].map((n) => pickTier({ 2: 'x', 5: 'y' }, n))).toEqual([null, null, 2, 5, 5]);
  });

  it('手持ち: 段が なければ party', () => {
    expect(trainerPartyFor(base, 5)).toBe(base.party);
    expect(trainerPartyFor({ ...base, tiers: { 4: [{ species: 'kororin', level: 40 }] } }, 3)).toBe(base.party);
    expect(trainerPartyFor(tiered, 0)).toBe(tiered.tiers![0]);
    expect(trainerPartyFor(tiered, 4)).toBe(tiered.tiers![3]);
    expect(trainerPartyFor(tiered, 8)).toBe(tiered.tiers![6]);
    // 証の 数を わたさなければ 0 こ
    expect(trainerPartyFor(tiered)).toBe(tiered.tiers![0]);
  });

  it('ことば: introByTier から（無ければ intro）', () => {
    expect(trainerIntro(base, 7)).toBe('ふつうの ことば');
    expect(trainerIntro(tiered, 0)).toBe('ふつうの ことば');
    expect(trainerIntro(tiered, 1)).toBe('ふつうの ことば');
    expect(trainerIntro(tiered, 2)).toBe('しるしを 2つ もっているね');
    expect(trainerIntro(tiered, 4)).toBe('しるしを 2つ もっているね');
    expect(trainerIntro(tiered, 8)).toBe('もう 5つ！');
  });
});

describe('buildTrainerParty（段 → むずかしさ）', () => {
  it('段の 手持ちを つくる', () => {
    const p = buildTrainerParty(tiered, 'hard', 3);
    expect(p.map((m) => [m.species, m.level])).toEqual([['kororin', 30], ['hibanagiri', 32]]);
    expect(p[1].nature).toBe('いじっぱり');
    expect(p[1].moves.map((m) => m.id)).toEqual(['wata_atari']);
    expect(buildTrainerParty(tiered, 'hard', 7).map((m) => m.level)).toEqual([55, 54, 56]);
    expect(buildTrainerParty(base, 'hard', 7).map((m) => [m.species, m.level])).toEqual([['hokuchi', 10]]);
  });

  it('むずかしさの 補正は 段を えらんだ あとに かかる（いままでと おなじ 補正）', () => {
    for (const d of ['normal', 'hard', 'extreme'] as const) {
      const want = tiered.tiers![3].map((p) => adjustTrainerMon(p, tiered, d));
      const got = buildTrainerParty(tiered, d, 4);
      expect(got.map((m) => m.level)).toEqual(want.map((p) => p.level));
      expect(got[1].evs).toMatchObject(want[1].evs!);
    }
    // ふつう: レベル −3、ボスの 努力値は はんぶん
    const normal = buildTrainerParty(tiered, 'normal', 3);
    expect(normal.map((m) => m.level)).toEqual([27, 29]);
    expect(normal[1].evs).toMatchObject({ atk: 126, spe: 126 });
    // しんげき: +2
    expect(buildTrainerParty(tiered, 'extreme', 6).map((m) => m.level)).toEqual([57, 56, 58]);
  });

  it('段の ない トレーナー（体験版の 全員）は 証の 数に かかわらず いままでと おなじ', () => {
    for (const t of ALL_TRAINERS.slice(0, 40)) {
      expect(t.tiers).toBeUndefined();
      const a = buildTrainerParty(t, 'hard', 0).map((m) => [m.species, m.level, m.item, m.moves.map((x) => x.id).join()]);
      const b = buildTrainerParty(t, 'hard', 8).map((m) => [m.species, m.level, m.item, m.moves.map((x) => x.id).join()]);
      expect(b).toEqual(a);
    }
  });
});
