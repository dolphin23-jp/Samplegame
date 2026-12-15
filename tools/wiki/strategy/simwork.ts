/**
 * 攻略ページの シミュレーションの 1 つぶんの しごと（npm run wiki:sim が ワーカーで まわす。src/battle/engine/sim.ts を つかう）。
 * しごとは ただの JSON（モンスターの 型の ならび）なので、どの ワーカーで まわしても おなじ シードなら おなじ 結果に なる。
 */
import { simulateBattle } from '../../../src/battle/engine/sim';
import { seededRng } from '../../../src/game/facility';
import { createMonster, fullHeal, type Monster } from '../../../src/game/monster';

export interface MonSpec { sp: string; level: number; ability: string; item: string | null; nature: string; evs: Record<string, number>; moves: string[] }

export type Job =
  /** a が opps の 1 ぴきずつと seeds かい ずつ 1 たい 1 */
  | { k: 'duel'; id: string; a: MonSpec; opps: MonSpec[]; seeds: number }
  /** pool から でたらめに 3 たい 3（size）を n かい。だれが かったか かぞえる */
  | { k: 'meta'; id: string; pool: MonSpec[]; n: number; seed: number; size: number }
  /** team が pool から でたらめに えらんだ チームと n かい */
  | { k: 'team'; id: string; team: MonSpec[]; pool: MonSpec[]; n: number; seed: number }
  /** ものがたりの パーティーが ボスと n かい（AI は じぶん 2・あいては ボスの AI） */
  | { k: 'boss'; id: string; party: MonSpec[]; enemy: MonSpec[]; aiB: 0 | 1 | 2 | 3; itemsA: string[]; itemsB: string[]; double: boolean; n: number; seed: number };

export type JobResult =
  | { k: 'duel'; id: string; w: number; l: number; d: number }
  | { k: 'meta'; id: string; w: number[]; g: number[] }
  | { k: 'team'; id: string; w: number; l: number; d: number }
  | { k: 'boss'; id: string; w: number; n: number; left: number };

function mon(s: MonSpec, rng: () => number): Monster {
  const m = createMonster(s.sp, s.level, { rng, nature: s.nature, item: s.item, moves: s.moves, evs: s.evs, shinyChance: 0 });
  m.ability = s.ability;
  fullHeal(m);
  return m;
}

const FAC = { noExp: true, noPrize: true, time: 'day' } as const;

function pickN(rng: () => number, n: number, k: number, not: Set<number> = new Set()): number[] {
  const out: number[] = [];
  for (let guard = 0; out.length < k && guard < 1000; guard++) {
    const i = Math.floor(rng() * n);
    if (!out.includes(i) && !not.has(i)) out.push(i);
  }
  return out;
}

export function runJob(job: Job): JobResult {
  switch (job.k) {
    case 'duel': {
      let w = 0, l = 0, d = 0;
      job.opps.forEach((o, j) => {
        for (let s = 0; s < job.seeds; s++) {
          const rng = seededRng(hashStr(job.id) + j * 7919 + s * 104729);
          const r = simulateBattle([mon(job.a, rng)], [mon(o, rng)], { levelA: 3, levelB: 3, maxTurns: 40, rng, battle: FAC });
          if (r.winner === 0) w++; else if (r.winner === 1) l++; else d++;
        }
      });
      return { k: 'duel', id: job.id, w, l, d };
    }
    case 'meta': {
      const w = job.pool.map(() => 0), g = job.pool.map(() => 0);
      const rng = seededRng(job.seed);
      for (let i = 0; i < job.n; i++) {
        const a = pickN(rng, job.pool.length, job.size);
        const b = pickN(rng, job.pool.length, job.size, new Set(a));
        const r = simulateBattle(a.map((x) => mon(job.pool[x], rng)), b.map((x) => mon(job.pool[x], rng)), { levelA: 3, levelB: 3, maxTurns: 80, rng, battle: FAC });
        for (const x of a) g[x]++;
        for (const x of b) g[x]++;
        if (r.winner === 0) for (const x of a) w[x]++;
        else if (r.winner === 1) for (const x of b) w[x]++;
        else for (const x of [...a, ...b]) w[x] += 0.5;
      }
      return { k: 'meta', id: job.id, w, g };
    }
    case 'team': {
      let w = 0, l = 0, d = 0;
      const rng = seededRng(job.seed);
      const mine = new Set(job.team.map((t) => t.sp));
      const others = job.pool.map((p, i) => (mine.has(p.sp) ? -1 : i)).filter((i) => i >= 0);
      for (let i = 0; i < job.n; i++) {
        const b = pickN(rng, others.length, job.team.length).map((x) => job.pool[others[x]]);
        const side = i % 2;
        const A = job.team.map((x) => mon(x, rng)), B = b.map((x) => mon(x, rng));
        const r = simulateBattle(side ? B : A, side ? A : B, { levelA: 3, levelB: 3, maxTurns: 80, rng, battle: FAC });
        const won = r.winner === null ? null : (r.winner === 0) !== !!side;
        if (won === true) w++; else if (won === false) l++; else d++;
      }
      return { k: 'team', id: job.id, w, l, d };
    }
    case 'boss': {
      let w = 0, left = 0;
      for (let i = 0; i < job.n; i++) {
        const rng = seededRng(job.seed + i * 7907);
        const r = simulateBattle(job.party.map((x) => mon(x, rng)), job.enemy.map((x) => mon(x, rng)), {
          levelA: 2, levelB: job.aiB, rng, itemsA: [...job.itemsA], itemsB: [...job.itemsB], maxTurns: 150,
          battle: { noExp: true, noPrize: true, time: 'day', format: job.double ? 'double' : 'single' },
        });
        if (r.winner === 0) { w++; left += r.left[0]; }
      }
      return { k: 'boss', id: job.id, w, n: job.n, left };
    }
  }
}

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
