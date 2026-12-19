/**
 * データの 少ない 型（セット）を ねらって 集める 対照実験（ペア比較）。
 *
 * 大規模リーグ（sim_ranked_500.mts の ログ）で 選出回数が 少ない 型を「対象」に えらび、
 * 対象の 型を 構築（ホスト）に 組みこんだ 版と、組みこむ 前の 版を、同じ 相手・同じ 先後・同じ シードで 戦わせる。
 * 運の 要素が 両方に 同じだけ かかるので、差（Δ勝率）は 少ない 試合数でも 安定する。
 *
 * ホスト（対象を 組みこむ 構築）は 2 種類:
 *   - context: もともと その 種族が いる 構築（その 種族の 枠を 対象の 型に 入れかえる → 同じ 種族の 型どうしの 比較）
 *   - generic: アーキタイプごとの 上位構築から 選んだ 構築（同じ 役割の うち いちばん 選ばれていない メンバーと 入れかえる）
 *
 * 2 つの 選出モード:
 *   - natural: ふだんどおり AI が 選出する（選出率・自然な 勝率・入れかえ前との Δ）
 *   - forced : 入れかえた 枠を かならず 選出に 入れる（ほとんど 選ばれない 型でも「出したら どうなるか」が わかる）。
 *              比較対象は 入れかえ前の メンバーを かならず 選出に 入れた 版
 *
 * 実行:
 *   npx rolldown tools/dev/ranked_probe.mts --platform=node --format=esm -o tmp/ranked_probe.mjs
 *   node tmp/ranked_probe.mjs --ref tmp/ranked-logs/<リーグの ログ> [--max-picks 1000] [--opponents 60] [--seeds 1]
 *                            [--context-hosts 6] [--generic-hosts 6] [--limit N] [--out tmp/ranked-probe]
 *   --ref の ディレクトリの matches.csv / ratings.csv / teams.json を 使う（teams.json は 今の 構築データと 一致する 必要が ある）
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { execSync } from 'node:child_process';
import { simulateBattle } from '../../src/battle/engine/sim';
import { EXTRA_COMPETITIVE_SETS } from '../../src/data/rankedSets';
import { ALL_RANKED_TEAMS, type RankedMember, type RankedOpponentTeam } from '../../src/data/rankedTeams';
import { SPECIES } from '../../src/data/species';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';

const setKey = (m: RankedMember): string =>
  [m.species, m.ability, m.item, m.nature, m.ev, [...m.moves].sort().join('+'), m.customEvs ? JSON.stringify(m.customEvs) : ''].join('|');

/** 1 試合ぶんの 仕事（数字だけ。ワーカーで 組み立てる） */
interface Job {
  /** -1 = 入れかえなし（基準） */
  target: number;
  host: number;
  /** 入れかえる / 強制選出する 枠（natural の 基準は -1） */
  slot: number;
  forced: boolean;
  opp: number;
  /** 0: ホストが A 側 / 1: ホストが B 側 */
  side: 0 | 1;
  rep: number;
}
/** picks: ホストが 選出した 枠の 番号（先頭が 先発） */
interface Res { score: number; picks: number[]; turns: number }

const hash = (...xs: number[]): number => {
  let h = 0x811c9dc5;
  for (const x of xs) { h ^= x + 0x9e3779b9 + (h << 6) + (h >>> 2); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0 || 1;
};

function hostTeam(host: number, slot: number, target: RankedMember | null): RankedOpponentTeam {
  const t = ALL_RANKED_TEAMS[host];
  if (!target || slot < 0) return t;
  const team = t.team.map((m, i) => (i === slot ? target : m)) as unknown as RankedOpponentTeam['team'];
  return { ...t, id: `${t.id}+probe`, team };
}

function play(job: Job, targets: RankedMember[], oppRosters: Map<number, ReturnType<typeof buildSampleRoster>>): Res {
  const hostT = hostTeam(job.host, job.slot, job.target >= 0 ? targets[job.target] : null);
  const oppT = ALL_RANKED_TEAMS[job.opp];
  // シードは 対象に よらない（対象あり／なしで 同じ 運に なる ＝ ペア比較）
  const seed = hash(job.host, job.opp, job.side, job.rep, 0x51ed);
  const hostRoster = buildSampleRoster(hostT, hash(job.host, 7));
  const oppRoster = oppRosters.get(job.opp)!;
  const hostPick = selectCpuThree(hostT, oppRoster, seed ^ 0x1111, 1880, job.forced ? job.slot : undefined);
  const oppPick = selectCpuThree(oppT, hostRoster, seed ^ 0x2222, 1880);
  const [teamA, teamB, pickA, pickB] = job.side === 0 ? [hostT, oppT, hostPick, oppPick] : [oppT, hostT, oppPick, hostPick];
  const monsA = pickA.map((m, idx) => monsterFromSet(m, 50, 1, ((seed + idx * 31) >>> 0) || 1));
  const monsB = pickB.map((m, idx) => monsterFromSet(m, 50, 1, ((seed + idx * 73 + 9) >>> 0) || 1));
  const res = simulateBattle(monsA, monsB, {
    levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(seed ^ 0x3333),
    battle: { noExp: true, noPrize: true, time: 'day', previewRoster: [teamA.team.map((m) => m.species), teamB.team.map((m) => m.species)] },
  });
  const scoreA = res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5;
  return {
    score: job.side === 0 ? scoreA : 1 - scoreA,
    picks: hostPick.map((m) => hostT.team.findIndex((x) => x.species === m.species)),
    turns: res.turns,
  };
}

if (!isMainThread && parentPort) {
  const { jobs, targets, workerId } = workerData as { jobs: Job[]; targets: RankedMember[]; workerId: number };
  const oppRosters = new Map<number, ReturnType<typeof buildSampleRoster>>();
  for (const j of jobs) if (!oppRosters.has(j.opp)) oppRosters.set(j.opp, buildSampleRoster(ALL_RANKED_TEAMS[j.opp], hash(j.opp, 7)));
  const out: Res[] = [];
  const t0 = Date.now();
  for (const j of jobs) {
    out.push(play(j, targets, oppRosters));
    if (out.length % 20000 === 0) {
      const sec = (Date.now() - t0) / 1000;
      console.log(`[worker ${workerId}] ${out.length.toLocaleString()}/${jobs.length.toLocaleString()} in ${sec.toFixed(0)}s (ETA ${((sec / out.length) * (jobs.length - out.length) / 60).toFixed(1)} min)`);
    }
  }
  parentPort.postMessage(out);
} else {
  const args = process.argv.slice(2);
  const val = (n: string, d: string | null = null) => { const k = args.indexOf(n); return k !== -1 && args[k + 1] && !args[k + 1].startsWith('--') ? args[k + 1] : d; };
  const refDir = val('--ref');
  if (!refDir) throw new Error('--ref <リーグの ログ ディレクトリ> が 必要');
  const maxPicks = Number(val('--max-picks', '1000'));
  const nOpp = Number(val('--opponents', '60'));
  const seeds = Number(val('--seeds', '1'));
  const nCtx = Number(val('--context-hosts', '6'));
  const nGen = Number(val('--generic-hosts', '6'));
  const limit = val('--limit') ? Number(val('--limit')) : Infinity;
  const outDir = path.resolve(val('--out', 'tmp/ranked-probe')!);
  const total = ALL_RANKED_TEAMS.length;
  const t0 = Date.now();

  // ---- 参照リーグの 読みこみ ----
  const refTeams = JSON.parse(fs.readFileSync(path.join(refDir, 'teams.json'), 'utf8')) as { id: string }[];
  if (refTeams.length !== total || refTeams.some((t, i) => t.id !== ALL_RANKED_TEAMS[i].id)) {
    throw new Error('参照ログの teams.json が 今の 構築データと 一致しない（--ref を 作りなおす）');
  }
  const rating = new Array<number>(total).fill(1600);
  const bucket = new Array<string>(total).fill('');
  for (const line of fs.readFileSync(path.join(refDir, 'ratings.csv'), 'utf8').trim().split('\n').slice(1)) {
    const c = line.split(',');
    const idx = Number(c[1]);
    rating[idx] = Number(c[c.length - 2]);
    bucket[idx] = c[4];
  }
  // 構築の メンバーごとの 選出回数（matches.csv: a_idx=1, b_idx=3, a_lead..b_back2 = 10..15）
  const memberPicks: number[][] = ALL_RANKED_TEAMS.map((t) => t.team.map(() => 0));
  const teamGames = new Array<number>(total).fill(0);
  const rl = readline.createInterface({ input: fs.createReadStream(path.join(refDir, 'matches.csv')), crlfDelay: Infinity });
  let header = true;
  let refMatches = 0;
  for await (const line of rl) {
    if (header) { header = false; continue; }
    if (!line) continue;
    const c = line.split(',');
    const a = Number(c[1]);
    const b = Number(c[3]);
    refMatches++;
    teamGames[a]++; teamGames[b]++;
    for (let k = 10; k < 13; k++) { const i = ALL_RANKED_TEAMS[a].team.findIndex((m) => m.species === c[k]); if (i >= 0) memberPicks[a][i]++; }
    for (let k = 13; k < 16; k++) { const i = ALL_RANKED_TEAMS[b].team.findIndex((m) => m.species === c[k]); if (i >= 0) memberPicks[b][i]++; }
  }
  console.log(`ref: ${refMatches.toLocaleString()} matches from ${refDir}`);

  // ---- 対象の 型 ----
  const setPicks = new Map<string, number>();
  const setTeams = new Map<string, number>();
  const setOffered = new Map<string, number>();
  const setObj = new Map<string, RankedMember>();
  ALL_RANKED_TEAMS.forEach((t, ti) => t.team.forEach((m, mi) => {
    const k = setKey(m);
    setObj.set(k, setObj.get(k) ?? m);
    setPicks.set(k, (setPicks.get(k) ?? 0) + memberPicks[ti][mi]);
    setTeams.set(k, (setTeams.get(k) ?? 0) + 1);
    setOffered.set(k, (setOffered.get(k) ?? 0) + teamGames[ti]);
  }));
  for (const m of EXTRA_COMPETITIVE_SETS) {
    const k = setKey(m);
    if (!setObj.has(k)) { setObj.set(k, m); setPicks.set(k, 0); setTeams.set(k, 0); setOffered.set(k, 0); }
  }
  const targetKeys = [...setObj.keys()]
    .filter((k) => (setPicks.get(k) ?? 0) < maxPicks && SPECIES[setObj.get(k)!.species])
    .sort((x, y) => (setPicks.get(x)! - setPicks.get(y)!) || (x < y ? -1 : 1))
    .slice(0, limit);
  const targets = targetKeys.map((k) => setObj.get(k)!);
  console.log(`sets: ${setObj.size} (teams + library) / targets (< ${maxPicks} picks): ${targets.length}`);

  // ---- 相手の パネル（実測レート順に 等間隔） ----
  const byRating = ALL_RANKED_TEAMS.map((_, i) => i).sort((x, y) => rating[y] - rating[x] || x - y);
  const opps = Array.from({ length: nOpp }, (_, k) => byRating[Math.floor(((k + 0.5) * total) / nOpp)]);

  // ---- ホスト ----
  const bucketTop = new Map<string, number[]>();
  for (const i of byRating) {
    const l = bucketTop.get(bucket[i]) ?? [];
    if (l.length < 4) l.push(i);
    bucketTop.set(bucket[i], l);
  }
  const genericPool = [...bucketTop.values()].flat();
  interface HostUse { host: number; slot: number; kind: 'context' | 'generic' | 'self' }
  const hostsOf: HostUse[][] = targets.map((t, ti) => {
    const uses: HostUse[] = [];
    // context: その 種族が いる 構築（レート順）
    const withSp = byRating.filter((i) => ALL_RANKED_TEAMS[i].team.some((m) => m.species === t.species));
    for (const i of withSp.slice(0, nCtx)) {
      const slot = ALL_RANKED_TEAMS[i].team.findIndex((m) => m.species === t.species);
      uses.push({ host: i, slot, kind: setKey(ALL_RANKED_TEAMS[i].team[slot]) === targetKeys[ti] ? 'self' : 'context' });
    }
    // generic: その 種族が いない 上位構築から 決まった 順に
    const rng = seededRng(hash(ti, 0x9e37, targetKeys[ti].length));
    const pool = genericPool.filter((i) => !ALL_RANKED_TEAMS[i].team.some((m) => m.species === t.species));
    for (let k = pool.length - 1; k > 0; k--) { const r = Math.floor(rng() * (k + 1)); [pool[k], pool[r]] = [pool[r], pool[k]]; }
    for (const i of pool.slice(0, nGen)) {
      const team = ALL_RANKED_TEAMS[i].team;
      const sameRole = team.map((m, mi) => mi).filter((mi) => team[mi].role === t.role);
      const cands = sameRole.length ? sameRole : team.map((_, mi) => mi);
      const slot = cands.reduce((best, mi) => (memberPicks[i][mi] < memberPicks[i][best] ? mi : best), cands[0]);
      uses.push({ host: i, slot, kind: 'generic' });
    }
    return uses;
  });

  // ---- 仕事を 作る（基準は 重複を のぞく） ----
  const jobs: Job[] = [];
  const baseIdx = new Map<string, number>();
  const baseJob = (host: number, slot: number, forced: boolean, opp: number, side: 0 | 1, rep: number): number => {
    const k = `${host}|${forced ? slot : -1}|${forced ? 1 : 0}|${opp}|${side}|${rep}`;
    let i = baseIdx.get(k);
    if (i === undefined) {
      i = jobs.length;
      jobs.push({ target: -1, host, slot: forced ? slot : -1, forced, opp, side, rep });
      baseIdx.set(k, i);
    }
    return i;
  };
  interface Pairing { target: number; use: number; forced: boolean; opp: number; side: 0 | 1; rep: number; job: number; base: number }
  const pairs: Pairing[] = [];
  targets.forEach((_, ti) => hostsOf[ti].forEach((u, ui) => {
    for (const opp of opps) {
      if (opp === u.host) continue;
      for (const side of [0, 1] as const) {
        for (let rep = 0; rep < seeds; rep++) {
          for (const forced of [false, true]) {
            const job = jobs.length;
            jobs.push({ target: ti, host: u.host, slot: u.slot, forced, opp, side, rep });
            // natural の 基準は 入れかえなし・強制なし（slot は 「その 枠の メンバーが 選ばれたか」を 見るため 残す）
            const base = baseJob(u.host, u.slot, forced, opp, side, rep);
            pairs.push({ target: ti, use: ui, forced, opp, side, rep, job, base });
          }
        }
      }
    }
  }));
  const nBase = baseIdx.size;
  console.log(`jobs: ${jobs.length.toLocaleString()} battles (${(jobs.length - nBase).toLocaleString()} probe + ${nBase.toLocaleString()} baseline)`);

  // ---- 実行 ----
  const nW = Math.max(1, Math.min(os.cpus().length, 8));
  const chunk = Math.ceil(jobs.length / nW);
  const parts = await Promise.all(Array.from({ length: nW }, (_, w) => new Promise<Res[]>((res, rej) => {
    const wk = new Worker(new URL(import.meta.url), { workerData: { jobs: jobs.slice(w * chunk, (w + 1) * chunk), targets, workerId: w } });
    wk.on('message', res); wk.on('error', rej);
  })));
  const results = parts.flat();
  const elapsed = (Date.now() - t0) / 1000;
  console.log(`done: ${results.length.toLocaleString()} battles in ${(elapsed / 60).toFixed(1)} min`);

  // ---- 集計 ----
  interface Agg { n: number; win: number; picked: number; lead: number; baseWin: number; basePicked: number; d: number; d2: number; winWhenPicked: number }
  const blank = (): Agg => ({ n: 0, win: 0, picked: 0, lead: 0, baseWin: 0, basePicked: 0, d: 0, d2: 0, winWhenPicked: 0 });
  const slotOf = (p: Pairing) => hostsOf[p.target][p.use].slot;
  const add = (a: Agg, p: Pairing) => {
    const r = results[p.job];
    const b = results[p.base];
    const s = slotOf(p);
    a.n++; a.win += r.score; a.baseWin += b.score;
    if (r.picks.includes(s)) { a.picked++; a.winWhenPicked += r.score; }
    if (r.picks[0] === s) a.lead++;
    if (b.picks.includes(s)) a.basePicked++;
    const d = r.score - b.score;
    a.d += d; a.d2 += d * d;
  };
  const per = targets.map(() => ({ nat: blank(), forced: blank(), natCtx: blank(), forcedCtx: blank(), natGen: blank(), forcedGen: blank() }));
  for (const p of pairs) {
    const kind = hostsOf[p.target][p.use].kind;
    const g = per[p.target];
    if (p.forced) { add(g.forced, p); add(kind === 'generic' ? g.forcedGen : g.forcedCtx, p); } else { add(g.nat, p); add(kind === 'generic' ? g.natGen : g.natCtx, p); }
  }
  const pct = (x: number, n: number) => (n ? ((100 * x) / n).toFixed(1) : '');
  const delta = (a: Agg) => {
    if (!a.n) return { d: '', ci: '' };
    const m = a.d / a.n;
    const v = a.n > 1 ? (a.d2 - a.n * m * m) / (a.n - 1) : 0;
    const se = Math.sqrt(Math.max(0, v) / a.n);
    return { d: (100 * m).toFixed(1), ci: (196 * se).toFixed(1) };
  };
  const csvCell = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows: unknown[][] = [[
    'species', 'species_name', 'ability', 'item', 'nature', 'ev', 'moves', 'role',
    'ref_teams', 'ref_offered', 'ref_picks', 'ref_pick_rate_pct',
    'hosts_context', 'hosts_generic',
    'nat_games', 'nat_pick_rate_pct', 'nat_base_pick_rate_pct', 'nat_lead_rate_pct', 'nat_wr_pct', 'nat_base_wr_pct', 'nat_delta_pct', 'nat_delta_ci95', 'nat_wr_when_picked_pct',
    'forced_games', 'forced_wr_pct', 'forced_base_wr_pct', 'forced_delta_pct', 'forced_delta_ci95', 'forced_lead_rate_pct',
    'ctx_forced_delta_pct', 'ctx_forced_delta_ci95', 'gen_forced_delta_pct', 'gen_forced_delta_ci95',
  ]];
  targets.forEach((t, ti) => {
    const g = per[ti];
    const k = targetKeys[ti];
    const dn = delta(g.nat); const df = delta(g.forced); const dc = delta(g.forcedCtx); const dg = delta(g.forcedGen);
    rows.push([
      t.species, SPECIES[t.species]?.name ?? t.species, t.ability, t.item, t.nature, t.customEvs ? JSON.stringify(t.customEvs) : t.ev, t.moves.join(' '), t.role,
      setTeams.get(k), setOffered.get(k), setPicks.get(k), pct(setPicks.get(k) ?? 0, setOffered.get(k) ?? 0),
      hostsOf[ti].filter((u) => u.kind !== 'generic').length, hostsOf[ti].filter((u) => u.kind === 'generic').length,
      g.nat.n, pct(g.nat.picked, g.nat.n), pct(g.nat.basePicked, g.nat.n), pct(g.nat.lead, g.nat.n), pct(g.nat.win, g.nat.n), pct(g.nat.baseWin, g.nat.n), dn.d, dn.ci, pct(g.nat.winWhenPicked, g.nat.picked),
      g.forced.n, pct(g.forced.win, g.forced.n), pct(g.forced.baseWin, g.forced.n), df.d, df.ci, pct(g.forced.lead, g.forced.n),
      dc.d, dc.ci, dg.d, dg.ci,
    ]);
  });
  // 種族ごと（対象の 型を まとめる）
  const spAgg = new Map<string, { nat: Agg; forced: Agg; sets: number }>();
  targets.forEach((t, ti) => {
    const e = spAgg.get(t.species) ?? { nat: blank(), forced: blank(), sets: 0 };
    e.sets++;
    for (const key of ['n', 'win', 'picked', 'lead', 'baseWin', 'basePicked', 'd', 'd2', 'winWhenPicked'] as const) {
      e.nat[key] += per[ti].nat[key]; e.forced[key] += per[ti].forced[key];
    }
    spAgg.set(t.species, e);
  });
  const spRows: unknown[][] = [['species', 'species_name', 'target_sets', 'nat_games', 'nat_pick_rate_pct', 'nat_wr_pct', 'nat_delta_pct', 'nat_delta_ci95', 'nat_wr_when_picked_pct', 'forced_games', 'forced_wr_pct', 'forced_delta_pct', 'forced_delta_ci95']];
  for (const [sp, e] of [...spAgg.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const dn = delta(e.nat); const df = delta(e.forced);
    spRows.push([sp, SPECIES[sp]?.name ?? sp, e.sets, e.nat.n, pct(e.nat.picked, e.nat.n), pct(e.nat.win, e.nat.n), dn.d, dn.ci, pct(e.nat.winWhenPicked, e.nat.picked), e.forced.n, pct(e.forced.win, e.forced.n), df.d, df.ci]);
  }
  const csv = (r: unknown[][]) => r.map((x) => x.map(csvCell).join(',')).join('\n') + '\n';
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'probe_sets.csv'), csv(rows));
  fs.writeFileSync(path.join(outDir, 'probe_species.csv'), csv(spRows));
  // 生の 試合（ペア単位）
  const gameRows: string[] = ['target_idx,species,host_id,host_kind,slot,mode,opp_id,host_side,rep,score,base_score,picked,base_picked,lead'];
  for (const p of pairs) {
    const u = hostsOf[p.target][p.use];
    const r = results[p.job]; const b = results[p.base];
    gameRows.push([p.target, targets[p.target].species, ALL_RANKED_TEAMS[u.host].id, u.kind, u.slot, p.forced ? 'forced' : 'natural', ALL_RANKED_TEAMS[p.opp].id, p.side === 0 ? 'A' : 'B', p.rep, r.score, b.score, r.picks.includes(u.slot) ? 1 : 0, b.picks.includes(u.slot) ? 1 : 0, r.picks[0] === u.slot ? 1 : 0].join(','));
  }
  fs.writeFileSync(path.join(outDir, 'games.csv'), gameRows.join('\n') + '\n');
  let commit: string | null = null;
  try { commit = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim(); } catch { /* なし */ }
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({
    generatedAt: new Date().toISOString(), generator: 'tools/dev/ranked_probe.mts', commit,
    ref: path.resolve(refDir), refMatches,
    settings: { maxPicks, opponents: nOpp, seeds, contextHosts: nCtx, genericHosts: nGen, level: 50, ai: 4, maxTurns: 60 },
    counts: { setsInUniverse: setObj.size, targets: targets.length, battles: jobs.length, baselineBattles: nBase },
    elapsedMin: +(elapsed / 60).toFixed(1),
  }, null, 2));
  console.log(`wrote ${outDir}/probe_sets.csv (${targets.length} sets), probe_species.csv (${spAgg.size} species), games.csv`);
}
