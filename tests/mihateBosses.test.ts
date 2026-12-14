/**
 * ミハテの トレーナーの 型と レベルの 点検（docs/v2/BALANCE.md）。
 * - 全員: 種族・技（その レベルまでに おぼえるか まきもの）・特性・持ち物・努力値が ただしい
 * - ボス（しるべ守・幹部・団長・ケイ 2〜・四方守・院長・クリア後の 本気と 再戦）: むずかしさの ボス あつかい、
 *   AI 2 いじょう、全員 持ち物と 努力値を もち、技を 書く ときは 4 つ（おぼえられる だけ）
 * - しるべ守の エースは 段が あがるほど 高く、第1〜3幕の 同じ 段の しるべ守は 2 いないに そろう
 */
import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { ITEMS } from '../src/data/items';
import { canLearnTm, learnsetOf, movesAtLevel } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { NATURE_BY_ID } from '../src/data/natures';
import { SPECIES } from '../src/data/species';
import { adjustTrainerMon, isBossTrainer, isTrialTrainer, trainerLevelDelta } from '../src/game/difficulty';
import { MIHATE_TRAINERS } from '../src/world/mihate';
import type { TrainerDef, TrainerMon } from '../src/world/types';

function learnable(species: string, move: string, level: number): boolean {
  const mv = MOVES[move];
  if (!mv) return false;
  if (mv.tm && canLearnTm(SPECIES[species], move)) return true;
  for (let s = SPECIES[species]; s; s = s.prevo ? SPECIES[s.prevo] : (undefined as never)) {
    if (learnsetOf(s).some(([lv, id]) => id === move && lv <= level)) return true;
    if (!s.prevo) break;
  }
  return false;
}

const parties = (t: TrainerDef): [string, TrainerMon[]][] =>
  [['', t.party] as [string, TrainerMon[]], ...Object.entries(t.tiers ?? {}).map(([k, v]) => [`（段 ${k}）`, v] as [string, TrainerMon[]])];

describe('ミハテの トレーナーの 型', () => {
  for (const t of MIHATE_TRAINERS) {
    it(t.id, () => {
      const boss = isBossTrainer(t);
      if (boss) expect(t.ai ?? 1, `${t.id}: ボスの AI`).toBeGreaterThanOrEqual(2);
      for (const [tier, party] of parties(t)) party.forEach((p, i) => {
        const where = `${t.id}${tier} の ${i + 1} 匹め ${p.species} Lv${p.level}`;
        const s = SPECIES[p.species];
        expect(s, `${where}: 種族`).toBeTruthy();
        expect(p.level >= 2 && p.level <= 100, `${where}: レベル`).toBe(true);
        if (p.nature) expect(NATURE_BY_ID[p.nature], `${where}: 性格 ${p.nature}`).toBeTruthy();
        if (p.ability) {
          expect(ABILITIES[p.ability], `${where}: 特性 ${p.ability}`).toBeTruthy();
          expect([...s.abilities, s.hidden].includes(p.ability), `${where}: ${p.ability} を もたない`).toBe(true);
        }
        if (p.item) {
          expect(ITEMS[p.item], `${where}: 持ち物 ${p.item}`).toBeTruthy();
          expect(!!ITEMS[p.item].held, `${where}: ${p.item} は もたせる 道具では ない`).toBe(true);
        }
        const evs = Object.values(p.evs ?? {});
        for (const v of evs) expect(v >= 0 && v <= 252, `${where}: 努力値 ${v}`).toBe(true);
        expect(evs.reduce((a, v) => a + (v ?? 0), 0) <= 510, `${where}: 努力値の 合計`).toBe(true);
        const moves = p.moves ?? [];
        expect(new Set(moves).size, `${where}: 技が かぶる`).toBe(moves.length);
        for (const mv of moves) expect(learnable(p.species, mv, p.level), `${where}: ${mv} を おぼえない`).toBe(true);
        if (boss) {
          expect(p.evs, `${where}: ボスは 努力値を もつ`).toBeTruthy();
          if (p.moves) expect(moves.length, `${where}: ボスの 技は 4 つ`).toBeGreaterThanOrEqual(Math.min(4, movesAtLevel(s, p.level).length));
        }
      });
      if (boss) {
        // エース（さいごの 1 匹）は かならず 持ち物を もつ
        for (const [tier, party] of parties(t)) expect(party.at(-1)!.item, `${t.id}${tier}: エースの 持ち物`).toBeTruthy();
      }
    });
  }
});

describe('むずかしさの ボス あつかい', () => {
  const ids = new Set(MIHATE_TRAINERS.map((t) => t.id));
  it('しるべ守・幹部・団長・ケイ・四方守・院長は ボス。道の トレーナーと したっぱは ちがう', () => {
    for (const id of ['mh_leader_abumi', 'mh_leader_touge', 'mh_admin_kasure_to', 'mh_boss_usuzumi', 'mh_kei2_a', 'mh_kei5_c', 'mh_shiho_kochi', 'mh_kuga_final']) {
      expect(ids.has(id), id).toBe(true);
      expect(isBossTrainer({ id }), id).toBe(true);
    }
    for (const t of MIHATE_TRAINERS.filter((t) => /^mh_(grunt_|mi_t_|am_t_)/.test(t.id))) expect(isBossTrainer(t), t.id).toBe(false);
    expect(isBossTrainer({ id: 'mh_kei1_a' })).toBe(false);
    expect(isTrialTrainer({ id: 'mh_tr_isago_1' })).toBe(true);
  });
  it('ふつう では ボスの 努力値が はんぶん・レベル -3', () => {
    const t = MIHATE_TRAINERS.find((x) => x.id === 'mh_leader_yasuri')!;
    const p = t.tiers![3].at(-1)!;
    const n = adjustTrainerMon(p, t, 'normal');
    expect(n.level).toBe(p.level - 3);
    expect(n.evs!.hp).toBe(Math.floor(p.evs!.hp! / 2));
  });
  it('しんげき では ミハテの レベルは そのまま（体験版は +2）', () => {
    const t = MIHATE_TRAINERS.find((x) => x.id === 'mh_leader_yasuri')!;
    const p = t.tiers![3].at(-1)!;
    expect(adjustTrainerMon(p, t, 'extreme').level).toBe(p.level);
    expect(trainerLevelDelta('extreme', t)).toBe(0);
    expect(trainerLevelDelta('extreme', { id: 'leader_1' })).toBe(2);
    expect(trainerLevelDelta('extreme')).toBe(2);
  });
});

describe('しるべ守の エースの ならび', () => {
  const ace = (id: string, tier: number) => Math.max(...MIHATE_TRAINERS.find((t) => t.id === id)!.tiers![tier].map((m) => m.level));
  const acts: [string[], number[]][] = [
    [['mh_leader_abumi', 'mh_leader_hishi', 'mh_leader_hani'], [0, 1, 2]],
    [['mh_leader_yasuri', 'mh_leader_zarame', 'mh_leader_yumeji'], [3, 4, 5]],
    [['mh_leader_otogi', 'mh_leader_touge'], [6, 7]],
  ];
  it('どの 幕も 段が あがると エースが 4 いじょう 高い。同じ 段の しるべ守は 2 いないの ちがい', () => {
    for (const [ids, tiers] of acts) {
      for (const tier of tiers) {
        const a = ids.map((id) => ace(id, tier));
        expect(Math.max(...a) - Math.min(...a), `段 ${tier}: ${a}`).toBeLessThanOrEqual(2);
      }
      for (const id of ids) for (let i = 1; i < tiers.length; i++) expect(ace(id, tiers[i]) - ace(id, tiers[i - 1]), id).toBeGreaterThanOrEqual(4);
    }
  });
});
