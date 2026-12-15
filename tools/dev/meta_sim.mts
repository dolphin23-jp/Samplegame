/**
 * フロンティア向け メタバランス検証シミュレーター（AI 対 AI リーグ戦）。
 * 使い方:
 *   npx tsx tools/dev/meta_sim.mts [--tier 3] [--matches 12] [--mode open|standard|ubers] [--seed 42]
 *
 * 各セット（既定: ランク 3〜5）について、ランダムな相手と 1on1（または 3on3）の模擬戦を回し、
 * 勝率上位・下位・平均ターン・極端な偏り（勝率 68% 超 or 32% 未満）を一覧出力する。
 */
import { simulateBattle } from '../../src/battle/engine/sim';
import { FACILITY_SETS, FACILITY_UBER_SETS, type FacilitySet } from '../../src/data/facility';
import { SPECIES } from '../../src/data/species';
import { monsterFromSet, seededRng } from '../../src/game/facility';

const args = process.argv.slice(2);
const flag = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const minTier = Number(flag('tier', '3'));
const matchesPerSet = Number(flag('matches', '12'));
const mode = flag('mode', 'open');
const seed = Number(flag('seed', '2026'));

const bstOf = (id: string) => SPECIES[id]?.base.reduce((a, b) => a + b, 0) ?? 0;

const pool: FacilitySet[] = (mode === 'ubers' ? [...FACILITY_SETS, ...FACILITY_UBER_SETS] : FACILITY_SETS)
  .filter((s) => s.tier >= minTier)
  .filter((s) => mode !== 'standard' || bstOf(s.species) <= 574);

const rng = seededRng(seed);

interface Stat {
  set: FacilitySet;
  wins: number;
  losses: number;
  turns: number;
}

const stats: Stat[] = pool.map((set) => ({ set, wins: 0, losses: 0, turns: 0 }));

for (let i = 0; i < stats.length; i++) {
  for (let m = 0; m < matchesPerSet; m++) {
    let j = Math.floor(rng() * stats.length);
    if (j === i) j = (j + 1) % stats.length;
    const a = monsterFromSet(stats[i].set, 50, 1, seed + i * 97 + m);
    const b = monsterFromSet(stats[j].set, 50, 1, seed + j * 131 + m + 7);
    const res = simulateBattle([a], [b], {
      levelA: 3,
      levelB: 3,
      maxTurns: 40,
      rng: seededRng(seed + i * 1009 + j * 37 + m),
      battle: { noExp: true, noPrize: true, time: 'day' },
    });
    stats[i].turns += res.turns;
    stats[j].turns += res.turns;
    if (res.winner === 0) {
      stats[i].wins++;
      stats[j].losses++;
    } else if (res.winner === 1) {
      stats[j].wins++;
      stats[i].losses++;
    }
  }
}

const ranked = stats
  .map((st) => {
    const games = st.wins + st.losses;
    const wr = games > 0 ? st.wins / games : 0;
    const avgT = games > 0 ? st.turns / games : 0;
    return { ...st, games, wr, avgT };
  })
  .sort((a, b) => b.wr - a.wr);

const fmt = (r: (typeof ranked)[number]) =>
  `${(r.wr * 100).toFixed(1).padStart(5)}% (${String(r.wins).padStart(2)}W/${String(r.losses).padStart(2)}L)  T:${r.avgT.toFixed(1).padStart(4)}  ${r.set.species.padEnd(18)} [${r.set.ability}/${r.set.item}] BST:${bstOf(r.set.species)}`;

console.log(`=== Frontier Meta Simulator (mode=${mode}, tier>=${minTier}, sets=${pool.length}, matches/set=${matchesPerSet}) ===`);
console.log('\n--- Top 15 ---');
for (const r of ranked.slice(0, 15)) console.log(' ', fmt(r));
console.log('\n--- Bottom 15 ---');
for (const r of ranked.slice(-15).reverse()) console.log(' ', fmt(r));

const high = ranked.filter((r) => r.wr > 0.72);
const low = ranked.filter((r) => r.wr < 0.25);
console.log(`\nOutliers: >72% = ${high.length}, <25% = ${low.length}, Overall avg turns = ${(ranked.reduce((a, r) => a + r.avgT, 0) / ranked.length).toFixed(2)}`);
