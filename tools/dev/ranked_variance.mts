/**
 * レート戦 AI4 の「ばらつき」実験: 同じ 組み合わせを 何度も 戦わせて、結果・選出・行動が どれだけ 変わるかを はかる。
 *
 *   - 同じ 2 構築を シードだけ 変えて N 回 戦わせ、勝敗が 毎回 同じか（決定的か）を 調べる
 *   - 選出（3 体と 先発）が どれだけ 変わるか、試合の 流れ（両者の 技の 列）が 何通り あるか
 *   - 同じ 先発どうしの 1 ターン目に、同じ 技を えらぶか（AI4 は 同じ 局面なら 同じ 手を えらぶか）
 *   - 同じ シードで やりなおすと 完全に 同じ 試合に なるか（再現性）
 *   - 勝率の ばらつきを「組み合わせの ちがい」と「同じ 組み合わせ内の 運」に 分ける
 *
 * 実行: npx rolldown tools/dev/ranked_variance.mts --platform=node --format=esm -o tmp/ranked_variance.mjs
 *       node tmp/ranked_variance.mjs [--pairs 400] [--reps 32] [--out tmp/ranked-variance]
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { simulateBattle } from '../../src/battle/engine/sim';
import { Battle } from '../../src/battle/engine/battle';
import { chooseActionTactical } from '../../src/battle/engine/aiTactical';
import type { Action } from '../../src/battle/engine/state';
import { ALL_RANKED_TEAMS } from '../../src/data/rankedTeams';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';

interface Job { pair: number; rep: number; a: number; b: number; seed: number }
interface Out {
  pair: number; rep: number; seed: number; scoreA: number; turns: number;
  trioA: string; trioB: string; firstA: string; firstB: string; traj: string; replayOk?: boolean;
  /** 1 ターン目の 局面で AI4 が「えらんだ」行動（実際に 技が 出たかとは 別） */
  decA: string; decB: string;
}

const actKey = (a: Action): string => (a.kind === 'move' ? `m${a.slot}` : a.kind === 'switch' ? `s${a.to}` : a.kind);

function play(j: Job, rosters: ReturnType<typeof buildSampleRoster>[], checkReplay: boolean): Out {
  const teamA = ALL_RANKED_TEAMS[j.a];
  const teamB = ALL_RANKED_TEAMS[j.b];
  const once = () => {
    const pickA = selectCpuThree(teamA, rosters[j.b], j.seed ^ 0x1111, 1880);
    const pickB = selectCpuThree(teamB, rosters[j.a], j.seed ^ 0x2222, 1880);
    const monsA = pickA.map((m, idx) => monsterFromSet(m, 50, 1, ((j.seed + idx * 31) >>> 0) || 1));
    const monsB = pickB.map((m, idx) => monsterFromSet(m, 50, 1, ((j.seed + idx * 73 + 9) >>> 0) || 1));
    // 1 ターン目の 判断だけを 取り出す（simulateBattle と 同じ 条件で 局面を 作る）
    const probe = new Battle({
      player: structuredClone(monsA), enemy: structuredClone(monsB), kind: 'trainer', playerName: 'A', trainerName: 'B',
      aiLevel: 4, rng: seededRng(j.seed ^ 0x3333),
      noExp: true, noPrize: true, time: 'day', previewRoster: [teamA.team.map((m) => m.species), teamB.team.map((m) => m.species)],
    });
    probe.start();
    const decA = probe.phase === 'action' ? actKey(chooseActionTactical(probe, 0)) : '-';
    const decB = probe.phase === 'action' ? actKey(chooseActionTactical(probe, 1)) : '-';
    const uses: string[] = [];
    let firstA = '';
    let firstB = '';
    const res = simulateBattle(monsA, monsB, {
      levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(j.seed ^ 0x3333),
      battle: { noExp: true, noPrize: true, time: 'day', previewRoster: [teamA.team.map((m) => m.species), teamB.team.map((m) => m.species)] },
      onEvents: (events, turn) => {
        for (const e of events) {
          if (e.t === 'use') {
            uses.push(`${e.side}${e.move}`);
            if (turn === 1 && e.side === 0 && !firstA) firstA = e.move;
            if (turn === 1 && e.side === 1 && !firstB) firstB = e.move;
          } else if (e.t === 'send' && turn > 0) uses.push(`${e.side}>${e.snap.species}`);
        }
      },
    });
    return {
      scoreA: res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5,
      turns: res.turns,
      trioA: pickA.map((m) => m.species).join('/'),
      trioB: pickB.map((m) => m.species).join('/'),
      firstA, firstB, traj: uses.join(' '), decA, decB,
    };
  };
  const r = once();
  const out: Out = { pair: j.pair, rep: j.rep, seed: j.seed, ...r };
  if (checkReplay) {
    const r2 = once();
    out.replayOk = JSON.stringify(r2) === JSON.stringify(r);
  }
  return out;
}

if (!isMainThread && parentPort) {
  const { jobs } = workerData as { jobs: Job[] };
  const rosters = ALL_RANKED_TEAMS.map((t, i) => buildSampleRoster(t, 100 + i * 17));
  parentPort.postMessage(jobs.map((j, k) => play(j, rosters, k % 40 === 0)));
} else {
  const args = process.argv.slice(2);
  const val = (n: string, d: string) => { const k = args.indexOf(n); return k !== -1 && args[k + 1] ? args[k + 1] : d; };
  const nPairs = Number(val('--pairs', '400'));
  const reps = Number(val('--reps', '32'));
  const outDir = path.resolve(val('--out', 'tmp/ranked-variance'));
  const total = ALL_RANKED_TEAMS.length;
  const rng = seededRng(20261219);
  const jobs: Job[] = [];
  for (let p = 0; p < nPairs; p++) {
    const a = Math.floor(rng() * total);
    let b = Math.floor(rng() * (total - 1));
    if (b >= a) b++;
    for (let r = 0; r < reps; r++) {
      const seed = ((((p + 1) * 2654435761) ^ ((r + 1) * 40503) ^ 0x5bd1e995) >>> 0) || 1;
      jobs.push({ pair: p, rep: r, a, b, seed });
    }
  }
  const nW = Math.max(1, Math.min(os.cpus().length, 8));
  const t0 = Date.now();
  console.log(`variance: ${nPairs} pairs × ${reps} reps = ${jobs.length} battles on ${nW} workers`);
  const buckets: Job[][] = Array.from({ length: nW }, () => []);
  jobs.forEach((j, k) => buckets[k % nW].push(j));
  const parts = await Promise.all(buckets.map((bk) => new Promise<Out[]>((res, rej) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { jobs: bk } });
    w.on('message', res); w.on('error', rej);
  })));
  const outs = parts.flat().sort((x, y) => x.pair - y.pair || x.rep - y.rep);
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  // ---- 集計 ----
  const byPair = new Map<number, Out[]>();
  for (const o of outs) { const l = byPair.get(o.pair) ?? []; l.push(o); byPair.set(o.pair, l); }
  let allSame = 0; let decisive = 0;
  let trioCombosSum = 0; let trajSum = 0; let trajAllDistinct = 0;
  let sameLeadGroups = 0; let sameLeadSameFirst = 0; let sameDecision = 0;
  let withinVar = 0; let n = 0; let sumS = 0; let sumS2 = 0;
  const pHist = new Array<number>(11).fill(0);
  const pairRows: string[] = ['pair,a_id,b_id,games,winrate_a,trio_combos,distinct_trajectories,same_lead_turn1_identical_pct'];
  for (const [p, l] of byPair) {
    const s = l.map((o) => o.scoreA);
    const mean = s.reduce((x, y) => x + y, 0) / s.length;
    if (s.every((x) => x === s[0])) allSame++;
    if (mean <= 0.1 || mean >= 0.9) decisive++;
    pHist[Math.min(10, Math.floor(mean * 10 + 1e-9))]++;
    // 同じ 組み合わせ内の 分散（不偏）
    withinVar += s.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (s.length - 1);
    for (const x of s) { sumS += x; sumS2 += x * x; n++; }
    const trios = new Set(l.map((o) => `${o.trioA}|${o.trioB}`));
    trioCombosSum += trios.size;
    const trajs = new Set(l.map((o) => o.traj));
    trajSum += trajs.size;
    if (trajs.size === l.length) trajAllDistinct++;
    // 同じ 先発どうし（＝1 ターン目の 局面が 同じ）での 1 ターン目の 行動
    const byLead = new Map<string, Set<string>>();
    const byLeadDec = new Map<string, Set<string>>();
    const cnt = new Map<string, number>();
    for (const o of l) {
      const k = `${o.trioA.split('/')[0]}|${o.trioB.split('/')[0]}|${o.trioA}|${o.trioB}`;
      const st = byLead.get(k) ?? new Set();
      st.add(`${o.firstA}|${o.firstB}`);
      byLead.set(k, st);
      const sd = byLeadDec.get(k) ?? new Set();
      sd.add(`${o.decA}|${o.decB}`);
      byLeadDec.set(k, sd);
      cnt.set(k, (cnt.get(k) ?? 0) + 1);
    }
    let g = 0; let same = 0;
    for (const [k, st] of byLead) {
      if ((cnt.get(k) ?? 0) < 2) continue;
      g++; if (st.size === 1) same++;
      if (byLeadDec.get(k)!.size === 1) sameDecision++;
    }
    sameLeadGroups += g; sameLeadSameFirst += same;
    const j = jobs[p * reps];
    pairRows.push([p, ALL_RANKED_TEAMS[j.a].id, ALL_RANKED_TEAMS[j.b].id, l.length, mean.toFixed(3), trios.size, trajs.size, g ? ((100 * same) / g).toFixed(0) : ''].join(','));
  }
  const pairs = byPair.size;
  const totalVar = sumS2 / n - (sumS / n) ** 2;
  const within = withinVar / pairs;
  const replays = outs.filter((o) => o.replayOk !== undefined);
  const report = {
    pairs, repsPerPair: reps, battles: outs.length,
    replayIdentical: `${replays.filter((o) => o.replayOk).length}/${replays.length}`,
    pairsWithIdenticalResultEveryTime: allSame,
    pairsDecisive_le10_or_ge90pct: decisive,
    winrateHistogram_by10pct: pHist,
    avgDistinctTrioCombosPerPair: +(trioCombosSum / pairs).toFixed(2),
    avgDistinctTrajectoriesPerPair: +(trajSum / pairs).toFixed(2),
    pairsWhereEveryGameDiffered: trajAllDistinct,
    sameStartStateGroups: sameLeadGroups,
    sameStartStateIdenticalTurn1ActionsPct: +((100 * sameLeadSameFirst) / Math.max(1, sameLeadGroups)).toFixed(1),
    sameStartStateIdenticalTurn1DecisionsPct: +((100 * sameDecision) / Math.max(1, sameLeadGroups)).toFixed(1),
    varianceTotal: +totalVar.toFixed(4),
    varianceWithinPair: +within.toFixed(4),
    withinPairShareOfVariance: +(within / totalVar).toFixed(3),
  };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(outDir, 'pairs.csv'), pairRows.join('\n') + '\n');
  fs.writeFileSync(path.join(outDir, 'games.csv'), ['pair,rep,seed,score_a,turns,trio_a,trio_b,turn1_used_a,turn1_used_b,turn1_decision_a,turn1_decision_b']
    .concat(outs.map((o) => [o.pair, o.rep, o.seed, o.scoreA, o.turns, o.trioA, o.trioB, o.firstA, o.firstB, o.decA, o.decB].join(','))).join('\n') + '\n');
  console.log(JSON.stringify(report, null, 2));
}
