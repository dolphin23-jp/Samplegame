/**
 * バトル施設「かざしるべの やかた」の つよさを はかる（バランス調整用）。AI どうしで れんしょうを 何度も ためす。
 *
 * - ふつう: クリア時に ありそうな チーム（最終進化で 種族値 470 いじょうから ランダム、Lv62 で おぼえる わざ、
 *   どりょくちは ばらばらに 510、もちもの なし）を 50 に そろえる。プレイヤーの 側の AI は 2
 * - くみあわせ: その たたかいかたの あいてと おなじ 作りかたで ランク 3／5 の チームを つくる（AI 3）
 * - あるじ 単体: ランク 5 の チームで 銀（21 せんめ）・金（49 せんめ）に なんかい 勝つか
 *
 *   npx tsx tools/dev/facility_bench.mts                  （シングルと ダブル、各 80 回）
 *   FORMAT=double N=40 npx tsx tools/dev/facility_bench.mts
 *   ONLY=casual npx tsx tools/dev/facility_bench.mts      （casual / built / master）
 */
import { SPECIES_LIST } from '../../src/data/species';
import { FACILITY_BANNED } from '../../src/data/facility';
import { buildTrainerParty } from '../../src/battle/party';
import { simulateBattle } from '../../src/battle/engine/sim';
import {
  battleParty, FACILITY_FORMATS, FACILITY_RULES, flatLevelCopy, opponentFor, roundOpponents, seededRng,
  type FacilityFormat, type FacilityRules,
} from '../../src/game/facility';
import { createMonster, STAT_KEYS, type Monster } from '../../src/game/monster';
import type { AiLevel } from '../../src/battle/engine/ai';

const N = Number(process.env.N ?? 80);
const ONLY = process.env.ONLY ?? '';
const FORMATS: FacilityFormat[] = process.env.FORMAT ? [process.env.FORMAT as FacilityFormat] : [...FACILITY_FORMATS];

const bst = (s: { base: number[] }) => s.base.reduce((a, b) => a + b, 0);
const POOL = SPECIES_LIST.filter((s) => !s.evo?.length && !FACILITY_BANNED.includes(s.id) && bst(s) >= 470).map((s) => s.id);

/** クリア時の ふつうの チーム（Lv62・どりょくち ばらばら → 50） */
function casualTeam(rng: () => number, size: number): Monster[] {
  const ids = new Set<string>();
  while (ids.size < size) ids.add(POOL[Math.floor(rng() * POOL.length)]);
  return [...ids].map((id) => {
    const m = createMonster(id, 62, { rng });
    let left = 510;
    for (let guard = 0; left > 0 && guard < 1000; guard++) {
      const k = STAT_KEYS[Math.floor(rng() * 6)];
      const g = Math.min(left, 4 + Math.floor(rng() * 20), 252 - m.evs[k]);
      if (g <= 0) continue;
      m.evs[k] += g;
      left -= g;
    }
    return flatLevelCopy(m, 50);
  });
}

/** あいてと おなじ 作りかたの ランク t の チーム（ラウンド t-1 の さいしょの トレーナー。t>=3 は どりょくち ぜんぶ） */
function builtTeam(rng: () => number, tier: number, rules: FacilityRules): Monster[] {
  const o = roundOpponents(Math.floor(rng() * 1e9), tier - 1, rules).find((x) => !x.master)!;
  return buildTrainerParty(o.trainer).map((m) => flatLevelCopy(m, 50));
}

function fight(team: Monster[], seed: number, n: number, rules: FacilityRules, levelA: AiLevel): boolean {
  const opp = opponentFor(seed, n, rules);
  const r = simulateBattle(battleParty(team), buildTrainerParty(opp.trainer), {
    levelA, levelB: opp.trainer.ai as AiLevel, rng: seededRng(seed * 31 + n),
    battle: { noExp: true, noPrize: true, format: rules.format },
  });
  return r.winner === 0;
}

function streak(label: string, rules: FacilityRules, mk: (rng: () => number) => Monster[], maxBattles: number, levelA: AiLevel) {
  const streaks: number[] = [];
  for (let i = 0; i < N; i++) {
    const team = mk(seededRng(1000 + i));
    const seed = 77 + i * 13;
    let w = 0;
    while (w < maxBattles && fight(team, seed, w + 1, rules, levelA)) w++;
    streaks.push(w);
  }
  const p = (k: number) => `${Math.round((streaks.filter((s) => s >= k).length / N) * 100)}%`.padStart(4);
  const avg = (streaks.reduce((a, b) => a + b, 0) / N).toFixed(1);
  console.log(`${rules.format.padEnd(6)} ${label.padEnd(26)} N=${N} | 1せん ${p(1)} 7 ${p(7)} 14 ${p(14)} 21 ${p(21)} 28 ${p(28)} 49 ${p(49)} | 平均 ${avg.padStart(5)} さいこう ${Math.max(...streaks)}`);
}

function masters(rules: FacilityRules) {
  for (const [kind, no] of [['silver', 21], ['gold', 49]] as const) {
    let w = 0;
    for (let i = 0; i < N; i++) if (fight(builtTeam(seededRng(5000 + i), 5, rules), 991 + i, no, rules, 3)) w++;
    console.log(`${rules.format.padEnd(6)} あるじ ${kind.padEnd(6)} vs ランク5 (AI3)       N=${N} | ランク5が かつ ${Math.round((w / N) * 100)}%`);
  }
}

for (const f of FORMATS) {
  const rules = FACILITY_RULES[f];
  if (!ONLY || ONLY === 'casual') streak('ふつう Lv62→50 (AI2)', rules, (r) => casualTeam(r, rules.teamSize), 28, 2);
  if (!ONLY || ONLY === 'built') {
    streak('ランク3 くみあわせ (AI3)', rules, (r) => builtTeam(r, 3, rules), 56, 3);
    streak('ランク5 くみあわせ (AI3)', rules, (r) => builtTeam(r, 5, rules), 56, 3);
  }
  if (!ONLY || ONLY === 'master') masters(rules);
}
