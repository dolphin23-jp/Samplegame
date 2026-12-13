/**
 * ボスと ぬしの 型（性格・努力値・特性・持ち物・技）の 点検。
 * - ボス（試練の主・幹部・首領・2 戦目からの ライバル・四天・王者）と うでききトレーナーは 全員 型を もつ
 * - 技は その レベルまでに おぼえる 技（進化まえの ものも ふくむ）か わざのまきもの の 技
 * - 特性は その 種族の もの、努力値は 1 つ 252 まで・ぜんぶで 510 まで
 */
import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../src/data/abilities';
import { ITEMS } from '../src/data/items';
import { canLearnTm, learnsetOf } from '../src/data/learnsets';
import { MOVES } from '../src/data/moves';
import { NATURE_BY_ID } from '../src/data/natures';
import { SPECIES } from '../src/data/species';
import { isBossTrainer } from '../src/game/difficulty';
import { ALL_MAPS } from '../src/world/maps';
import { NUSHI } from '../src/world/nushi';
import { ALL_TRAINERS } from '../src/world/trainers';
import type { SymbolBuild } from '../src/world/types';

/** その レベルで しっている はずの 技か（進化まえの 技・まきもの も よい） */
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

function check(where: string, species: string, level: number, b: SymbolBuild & { nature?: string }): void {
  const s = SPECIES[species];
  expect(s, `${where}: 種族 ${species}`).toBeTruthy();
  if (b.nature) expect(NATURE_BY_ID[b.nature], `${where}: 性格 ${b.nature}`).toBeTruthy();
  if (b.ability) {
    expect(ABILITIES[b.ability], `${where}: 特性 ${b.ability}`).toBeTruthy();
    expect([...s.abilities, s.hidden].includes(b.ability), `${where}: ${species} は ${b.ability} を もたない`).toBe(true);
  }
  if (b.item) {
    const it = ITEMS[b.item];
    expect(it, `${where}: 持ち物 ${b.item}`).toBeTruthy();
    expect(!!it.held, `${where}: ${b.item} は もたせる 道具では ない`).toBe(true);
  }
  const evs = Object.values(b.evs ?? {});
  for (const v of evs) expect(v >= 0 && v <= 252, `${where}: 努力値 ${v}`).toBe(true);
  expect(evs.reduce((a, v) => a + (v ?? 0), 0) <= 510, `${where}: 努力値の 合計`).toBe(true);
  const moves = b.moves ?? [];
  expect(new Set(moves).size, `${where}: 技が かぶる`).toBe(moves.length);
  for (const mv of moves) expect(learnable(species, mv, level), `${where}: ${species} Lv${level} は ${mv} を おぼえない`).toBe(true);
}

const ACE = /^(r4_ace|sr6_ace|yukimi_ace|sea7_ace|ruins_ace)$/;

describe('ボスの 型', () => {
  for (const t of ALL_TRAINERS.filter((t) => isBossTrainer(t) || ACE.test(t.id))) {
    it(t.id, () => {
      // 証の 数で かわる 段（tiers）の 手持ちも 型を もつ
      const parties: [string, typeof t.party][] = [['', t.party], ...Object.entries(t.tiers ?? {}).map(([k, v]) => [`（段 ${k}）`, v] as [string, typeof t.party])];
      for (const [tier, party] of parties) party.forEach((p, i) => {
        const where = `${t.id}${tier} の ${i + 1} 匹め ${p.species}`;
        expect(p.nature && p.evs && p.item && p.moves?.length === 4, `${where}: 型が ない（性格・努力値・持ち物・技 4 つ）`).toBe(true);
        check(where, p.species, p.level, p);
      });
    });
  }
});

describe('ぬしの 型', () => {
  const symbols = ALL_MAPS.flatMap((m) => (m.objects ?? []).filter((o) => o.kind === 'symbol').map((o) => ({ map: m.id, o })));
  it('シンボル 全員に 型が ある', () => {
    for (const { map, o } of symbols) if (o.kind === 'symbol') expect(o.build ?? NUSHI[o.flag], `${map} ${o.flag}`).toBeTruthy();
  });
  for (const { map, o } of symbols) {
    if (o.kind !== 'symbol') continue;
    it(`${map} ${o.flag}`, () => {
      const b = o.build ?? NUSHI[o.flag];
      expect(b.aura && Object.keys(b.aura).length > 0, 'オーラが ない').toBe(true);
      if (o.legend) expect(Object.keys(b.aura ?? {}).length >= 2, '伝説の オーラは 2 つ いじょう').toBe(true);
      check(`${map} ${o.flag}`, o.species, o.level, b);
    });
  }
});
