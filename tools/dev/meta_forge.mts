/**
 * 超大規模 型発掘・選別（メタ鍛造）: 1 世代ぶんの パイプライン。
 *
 * ねらい: 選出 AI が 選ばない／まだ 誰も 使っていない 型を 大量に 試し、強い 型を 統計的に 確かめてから
 * 構築に 組みこんで、ランク戦の CPU 構築として 自然に 追加していく（構築数の 上限は 設けない）。
 *
 * 段階（すべて 再開できる。途中で 止まっても 同じ コマンドで つづきから 走る）:
 *   1. candidates : 全 最終進化種（禁止種を のぞく）ごとに 型の 候補を つくる
 *                   既存の 型（全構築＋拡張セット）・既存の 型の 変異・ゼロからの 新型
 *   2. screen     : 段階的 ふるい落とし（successive halving）。候補の 型を ホスト構築の 1 枠に 入れて かならず 選出させ、
 *                   入れかえ前の メンバーを かならず 選出させた 版と 同じ 相手・先後・シードで 比べる（ペア比較の Δ勝率）
 *   3. holdout    : 生き残りを 新しい シード・別の 相手パネルで 測りなおす（勝者の 呪い＝選抜時の 水増しを のぞく）
 *   4. variants   : 確かめられた 型を ホスト構築に 組みこんだ 新構築（1 枠入れかえ／複数枠の 組み合わせ）を つくり、
 *                   ふだんどおりの 選出（ゲーム内と 同じ）で 親構築と ペア比較
 *   5. confirm    : 有望な 新構築を 新しい シードで 再確認し、親より 強いと いえる ものを 採用
 *   6. emit       : 採用した 構築を src/data/rankedDiscovered.ts に 追記し、docs/ranked-sim/forge/gen-N/ に 報告を 書く
 *   （この あと sim_ranked_500 の 完全総当たりで 全構築の レートと AI の 参照データを 更新する: tools/dev/forge_loop.sh）
 *
 * 実行:
 *   npx rolldown tools/dev/meta_forge.mts --platform=node --format=esm -o tmp/meta_forge.mjs --log-level=warn
 *   node tmp/meta_forge.mjs --gen 1 [--dir tmp/forge] [--stage all|candidates|screen|holdout|variants|confirm|emit]
 *        [--per-species 64] [--hosts 4] [--panel 48] [--rounds 32,96,224,480,992,2016] [--keep 0.5]
 *        [--holdout-games 1024] [--variant-panel 64] [--variant-games 1024] [--confirm-games 2048]
 *        [--min-gain 0.01] [--max-children 2] [--species-limit N] [--no-write-src] [--docs-dir docs/ranked-sim/forge]
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { simulateBattle } from '../../src/battle/engine/sim';
import { RANKED_DISCOVERED_RAW } from '../../src/data/rankedDiscovered';
import { EXTRA_COMPETITIVE_SETS } from '../../src/data/rankedSets';
import { RANKED_SIM_META, RANKED_TEAM_STATS } from '../../src/data/rankedSimStats';
import { ALL_RANKED_TEAMS, type RankedMember, type RankedOpponentTeam } from '../../src/data/rankedTeams';
import { SPECIES } from '../../src/data/species';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';
import {
  FINAL_EVO_IDS, finalizeMember, generateMember, memberIsLegal, mutateMember, setKey, teamPassesBasicSanity,
} from './lib/setgen.mts';

const ALL = ALL_RANKED_TEAMS;

const hash = (...xs: number[]): number => {
  let h = 0x811c9dc5;
  for (const x of xs) { h ^= (x >>> 0) + 0x9e3779b9 + (h << 6) + (h >>> 2); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0 || 1;
};

// =============================================================================
// ワーカー: 1 試合を 打つ
// =============================================================================
/** 1 試合 = 9 個の 整数: h（ホスト構築の 添字）, v（新構築の 添字 / -1）, s（入れかえ枠 / -1）, m（候補の 型 / -1）,
 *  f（s を 強制選出 1/0）, o（相手構築）, sd（0: ホストが A 側 / 1: B 側）, r（くりかえし番号）, k（シードの もと） */
const J = 9;
interface WorkerCtx { members: RankedMember[]; variants: RankedOpponentTeam[]; salt: number }

function playOne(jobs: Int32Array, q: number, ctx: WorkerCtx, oppRosters: Map<number, ReturnType<typeof buildSampleRoster>>): number {
  const b = q * J;
  const h = jobs[b]; const v = jobs[b + 1]; const s = jobs[b + 2]; const m = jobs[b + 3]; const f = jobs[b + 4];
  const o = jobs[b + 5]; const sd = jobs[b + 6]; const r = jobs[b + 7]; const k = jobs[b + 8];
  const base = v >= 0 ? ctx.variants[v] : ALL[h];
  const hostT: RankedOpponentTeam = m >= 0
    ? { ...base, id: `${base.id}+c`, team: base.team.map((x, i) => (i === s ? ctx.members[m] : x)) as unknown as RankedOpponentTeam['team'] }
    : base;
  const oppT = ALL[o];
  const seed = hash(k, o, sd, r, ctx.salt);
  let oppRoster = oppRosters.get(o);
  if (!oppRoster) { oppRoster = buildSampleRoster(oppT, hash(o, 7)); oppRosters.set(o, oppRoster); }
  const hostRoster = buildSampleRoster(hostT, hash(k, 7));
  const hostPick = selectCpuThree(hostT, oppRoster, seed ^ 0x1111, 1880, f && s >= 0 ? s : undefined);
  const oppPick = selectCpuThree(oppT, hostRoster, seed ^ 0x2222, 1880);
  const [teamA, teamB, pickA, pickB] = sd === 0 ? [hostT, oppT, hostPick, oppPick] : [oppT, hostT, oppPick, hostPick];
  const monsA = pickA.map((x, idx) => monsterFromSet(x, 50, 1, ((seed + idx * 31) >>> 0) || 1));
  const monsB = pickB.map((x, idx) => monsterFromSet(x, 50, 1, ((seed + idx * 73 + 9) >>> 0) || 1));
  const res = simulateBattle(monsA, monsB, {
    levelA: 4, levelB: 4, maxTurns: 60, rng: seededRng(seed ^ 0x3333),
    battle: { noExp: true, noPrize: true, time: 'day', previewRoster: [teamA.team.map((x) => x.species), teamB.team.map((x) => x.species)] },
  });
  const scoreA2 = res.winner === 0 ? 2 : res.winner === 1 ? 0 : 1;
  const score2 = sd === 0 ? scoreA2 : 2 - scoreA2;
  const slotSp = s >= 0 ? hostT.team[s].species : '';
  const picked = s >= 0 && hostPick.some((x) => x.species === slotSp) ? 1 : 0;
  const lead = s >= 0 && hostPick[0].species === slotSp ? 1 : 0;
  return score2 | (picked << 2) | (lead << 3);
}

if (!isMainThread && parentPort) {
  const { jobs, ctx, workerId } = workerData as { jobs: Int32Array; ctx: WorkerCtx; workerId: number };
  const n = jobs.length / J;
  const out = new Int8Array(n);
  const oppRosters = new Map<number, ReturnType<typeof buildSampleRoster>>();
  for (let q = 0; q < n; q++) out[q] = playOne(jobs, q, ctx, oppRosters);
  void workerId;
  parentPort.postMessage(out);
} else {
  await main();
}

// =============================================================================
// メイン
// =============================================================================
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const val = (n: string, d: string | null = null) => { const k = args.indexOf(n); return k !== -1 && args[k + 1] && !args[k + 1].startsWith('--') ? args[k + 1] : d; };
  const flag = (n: string) => args.includes(n);
  const gen = Number(val('--gen'));
  if (!Number.isInteger(gen) || gen < 1) throw new Error('--gen <世代番号 1..> が 必要');
  const root = path.resolve(val('--dir', 'tmp/forge')!);
  const dir = path.join(root, `gen-${gen}`);
  const stage = val('--stage', 'all')!;
  const cfg = {
    perSpecies: Number(val('--per-species', '64')),
    hosts: Number(val('--hosts', '4')),
    hostList: 6,
    panel: Number(val('--panel', '48')),
    rounds: val('--rounds', '32,96,224,480,992,2016')!.split(',').map(Number),
    keep: Number(val('--keep', '0.5')),
    keepPerSpecies: Number(val('--keep-per-species', '2')),
    holdoutGames: Number(val('--holdout-games', '1024')),
    variantPanel: Number(val('--variant-panel', '64')),
    variantGames: Number(val('--variant-games', '1024')),
    confirmGames: Number(val('--confirm-games', '2048')),
    minGain: Number(val('--min-gain', '0.01')),
    maxChildren: Number(val('--max-children', '2')),
    confirmZ: Number(val('--confirm-z', '1.645')),
    maxSwapsPerVariant: 3,
    speciesLimit: val('--species-limit') ? Number(val('--species-limit')) : Infinity,
    workers: Number(val('--workers', String(Math.max(1, Math.min(os.cpus().length, 8))))),
    chunk: Number(val('--chunk', '96000')),
  };
  const writeSrc = !flag('--no-write-src');
  const docsDir = path.resolve(val('--docs-dir', 'docs/ranked-sim/forge')!, `gen-${gen}`);
  fs.mkdirSync(path.join(dir, 'ckpt'), { recursive: true });
  const cfgPath = path.join(dir, 'config.json');
  if (fs.existsSync(cfgPath)) {
    const prev = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const own = ALL.filter((t) => t.id.startsWith(`dsc_g${gen}_`)).length;
    if (prev.teams !== ALL.length - own) throw new Error(`この 世代の 途中データは ${prev.teams} 構築で 作られた（いまは ${ALL.length - own}）。--dir か --gen を かえる`);
  } else {
    fs.writeFileSync(cfgPath, JSON.stringify({ gen, teams: ALL.length, cfg, startedAt: new Date().toISOString(), commit: gitHead() }, null, 2));
  }
  const log = (msg: string) => {
    const line = `[${new Date().toISOString().slice(0, 19)}Z gen${gen}] ${msg}`;
    console.log(line);
    fs.appendFileSync(path.join(dir, 'forge.log'), line + '\n');
  };
  const ledger = loadJson<Record<string, number>>(path.join(dir, 'battles.json'), {});
  const addBattles = (k: string, n: number) => { ledger[k] = (ledger[k] ?? 0) + n; saveJson(path.join(dir, 'battles.json'), ledger); };

  // ---- 共通: レート順・相手パネル ----
  const byRating = ALL.map((_, i) => i).sort((x, y) => ALL[y].rating - ALL[x].rating || x - y);
  const panelOf = (size: number, offset: number): number[] => {
    const out: number[] = [];
    for (let k = 0; k < size; k++) out.push(byRating[Math.min(ALL.length - 1, Math.floor(((k + offset) * ALL.length) / size))]);
    return [...new Set(out)];
  };
  /** ホスト自身と 当たる ときは レート順で となりの 構築に かえる */
  const oppFor = (panel: number[], oi: number, host: number): number => {
    const o = panel[oi];
    if (o !== host) return o;
    const pos = byRating.indexOf(o);
    return byRating[pos + 1 < byRating.length ? pos + 1 : pos - 1];
  };

  // ---- 試合の 実行（チャンクごとに 保存して 再開できる） ----
  const runJobs = async (name: string, jobs: Int32Array, ctx: WorkerCtx): Promise<Int8Array> => {
    const n = jobs.length / J;
    const out = new Int8Array(n);
    const nChunks = Math.ceil(n / cfg.chunk);
    const t0 = Date.now();
    let fresh = 0;
    for (let c = 0; c < nChunks; c++) {
      const lo = c * cfg.chunk; const hi = Math.min(n, lo + cfg.chunk);
      const file = path.join(dir, 'ckpt', `${name}-${String(c).padStart(4, '0')}-${hi - lo}.bin`);
      if (fs.existsSync(file)) { const buf = fs.readFileSync(file); out.set(new Int8Array(buf.buffer, buf.byteOffset, buf.length), lo); continue; }
      const part = jobs.subarray(lo * J, hi * J);
      const per = Math.ceil((hi - lo) / cfg.workers);
      const res = await Promise.all(Array.from({ length: cfg.workers }, (_, w) => new Promise<Int8Array>((resolve, reject) => {
        const sub = part.slice(w * per * J, Math.min(hi - lo, (w + 1) * per) * J);
        if (sub.length === 0) { resolve(new Int8Array(0)); return; }
        const wk = new Worker(new URL(import.meta.url), { workerData: { jobs: sub, ctx, workerId: w } });
        wk.on('message', resolve); wk.on('error', reject);
        wk.on('exit', (code: number) => { if (code !== 0) reject(new Error(`worker exit ${code}`)); });
      })));
      let p = lo;
      for (const r of res) { out.set(r, p); p += r.length; }
      fs.writeFileSync(file + '.tmp', Buffer.from(out.buffer, lo, hi - lo));
      fs.renameSync(file + '.tmp', file);
      fresh += hi - lo;
      addBattles(name.replace(/-r\d+$/, ''), hi - lo);
      const sec = (Date.now() - t0) / 1000;
      log(`${name}: ${hi.toLocaleString()}/${n.toLocaleString()} 試合（${(fresh / sec).toFixed(0)} 試合/秒、のこり 約 ${(((n - hi) / Math.max(1, fresh / sec)) / 60).toFixed(0)} 分）`);
    }
    return out;
  };

  // =========================================================================
  // 1. 候補
  // =========================================================================
  interface HostUse { host: number; slot: number; kind: 'context' | 'generic' }
  interface Cand { id: number; sp: string; member: RankedMember; origin: 'incumbent' | 'mutant' | 'fresh'; hosts: HostUse[]; key: string; usage: number }
  interface CandFile { species: string[]; cands: Cand[] }
  const candPath = path.join(dir, 'candidates.json');
  const buildCandidates = (): CandFile => {
    // 既存の 型
    const incumbents = new Map<string, Map<string, { m: RankedMember; usage: number }>>();
    const reg = (m: RankedMember, used: number) => {
      const k = setKey(m);
      const e = incumbents.get(m.species) ?? new Map();
      const cur = e.get(k);
      if (cur) cur.usage += used; else e.set(k, { m, usage: used });
      incumbents.set(m.species, e);
    };
    for (const t of ALL) for (const m of t.team) reg(m, 1);
    for (const m of EXTRA_COMPETITIVE_SETS) reg(m, 0);
    const speciesAll = [...new Set([...FINAL_EVO_IDS, ...incumbents.keys()])].filter((sp) => SPECIES[sp]).sort();
    const species = speciesAll.slice(0, cfg.speciesLimit);

    // 汎用ホスト（その 種族が いない 構築）: アーキタイプごとの レート上位
    const bucketOf = (i: number) => RANKED_TEAM_STATS[ALL[i].id]?.bucket ?? 'other';
    const genericPool: number[] = [];
    const perBucket = new Map<string, number>();
    for (const i of byRating) {
      const b = bucketOf(i);
      if ((perBucket.get(b) ?? 0) >= 4) continue;
      perBucket.set(b, (perBucket.get(b) ?? 0) + 1);
      genericPool.push(i);
    }
    const hostsOfSpecies = (sp: string, si: number): HostUse[] => {
      const out: HostUse[] = [];
      // context: その 種族が いる 構築（レート上位から、同じ アーキタイプに かたよらないよう 2 巡）
      const withSp = byRating.filter((i) => ALL[i].team.some((m) => m.species === sp));
      const seenB = new Set<string>();
      for (const pass of [0, 1]) {
        for (const i of withSp) {
          if (out.length >= cfg.hostList) break;
          if (out.some((u) => u.host === i)) continue;
          if (pass === 0 && seenB.has(bucketOf(i))) continue;
          seenB.add(bucketOf(i));
          out.push({ host: i, slot: ALL[i].team.findIndex((m) => m.species === sp), kind: 'context' });
        }
      }
      // generic: 足りない ぶんを 上位構築から（選出されにくい メンバーの 枠）
      if (out.length < cfg.hostList) {
        const rng = seededRng(hash(si, 0x6e57));
        const pool = genericPool.filter((i) => !ALL[i].team.some((m) => m.species === sp));
        for (let k = pool.length - 1; k > 0; k--) { const r = Math.floor(rng() * (k + 1)); [pool[k], pool[r]] = [pool[r], pool[k]]; }
        for (const i of pool) {
          if (out.length >= cfg.hostList) break;
          const st = RANKED_TEAM_STATS[ALL[i].id];
          const trio = new Set(st?.topTrio ?? []);
          const team = ALL[i].team;
          let slot = team.findIndex((m) => !trio.has(m.species) && m.species !== st?.topLead);
          if (slot < 0) slot = team.length - 1;
          out.push({ host: i, slot, kind: 'generic' });
        }
      }
      return out;
    };

    const cands: Cand[] = [];
    species.forEach((sp, si) => {
      const hl = hostsOfSpecies(sp, si);
      const rng = seededRng(hash(gen, si, 0xc4d));
      const seen = new Set<string>();
      const list: { m: RankedMember; origin: Cand['origin']; usage: number }[] = [];
      const inc = [...(incumbents.get(sp)?.values() ?? [])].sort((a, b) => b.usage - a.usage);
      for (const e of inc) { const k = setKey(e.m); if (!seen.has(k)) { seen.add(k); list.push({ m: e.m, origin: 'incumbent', usage: e.usage }); } }
      const target = Math.max(cfg.perSpecies, list.length + Math.ceil(cfg.perSpecies / 2));
      const parents = inc.map((e) => e.m);
      const nFresh0 = parents.length ? Math.ceil((target - list.length) * 0.35) : Math.ceil((target - list.length) * 0.5);
      let attempts = 0;
      while (list.length < target && attempts++ < target * 12) {
        let m: RankedMember;
        let origin: Cand['origin'];
        const freshCount = list.filter((x) => x.origin === 'fresh').length;
        if (freshCount < nFresh0 || list.length === 0) {
          m = generateMember(sp, new Set(), rng); origin = 'fresh';
        } else {
          const pool = parents.length ? parents : list.map((x) => x.m);
          const p = pool[Math.floor(rng() * pool.length)];
          m = mutateMember(p, new Set(), rng);
          if (rng() < 0.35) m = mutateMember(m, new Set(), rng);
          origin = 'mutant';
        }
        const fm = finalizeMember(m);
        if (!memberIsLegal(fm)) continue;
        const k = setKey(fm);
        if (seen.has(k)) continue;
        seen.add(k);
        list.push({ m: fm, origin, usage: 0 });
      }
      for (const e of list) {
        // 持ち物が ホストの ほかの メンバーと かぶらない ホストだけ 使う
        const hosts = hl.filter((u) => !ALL[u.host].team.some((x, i) => i !== u.slot && x.item === e.m.item)).slice(0, cfg.hosts);
        if (!hosts.length) continue;
        cands.push({ id: cands.length, sp, member: e.m, origin: e.origin, hosts, key: setKey(e.m), usage: e.usage });
      }
    });
    return { species, cands };
  };

  let C: CandFile;
  if (fs.existsSync(candPath)) C = JSON.parse(fs.readFileSync(candPath, 'utf8'));
  else {
    C = buildCandidates();
    saveJson(candPath, C);
    const by = (o: string) => C.cands.filter((c) => c.origin === o).length;
    log(`候補: ${C.cands.length.toLocaleString()} 型（${C.species.length} 種族／既存 ${by('incumbent')}・変異 ${by('mutant')}・新型 ${by('fresh')}）`);
  }
  if (stage === 'candidates') return;
  const members = C.cands.map((c) => c.member);

  // =========================================================================
  // 共通: ペア比較の 集計
  // =========================================================================
  interface Agg { n: number; d: number; d2: number; win: number; base: number; lead: number }
  const blank = (): Agg => ({ n: 0, d: 0, d2: 0, win: 0, base: 0, lead: 0 });
  const meanOf = (a: Agg) => (a.n ? a.d / a.n : 0);
  const seOf = (a: Agg) => {
    if (a.n < 2) return 1;
    const m = a.d / a.n;
    return Math.sqrt(Math.max(0, (a.d2 - a.n * m * m) / (a.n - 1)) / a.n);
  };
  /** 1 ブロック（ホスト×相手×先後）を 決まった 順に シャッフルした 対戦表。n 番目の 試合 → (ホスト, 相手, 先後, くりかえし) */
  const makeSchedule = (H: number, P: number, salt: number) => {
    const block = H * P * 2;
    const cache = new Map<number, Int32Array>();
    return (n: number): [number, number, number, number] => {
      const rep = Math.floor(n / block);
      let perm = cache.get(rep);
      if (!perm) {
        perm = new Int32Array(block);
        for (let i = 0; i < block; i++) perm[i] = i;
        const rng = seededRng(hash(rep, salt, 0x5ced));
        for (let i = block - 1; i > 0; i--) { const r = Math.floor(rng() * (i + 1)); const t = perm[i]; perm[i] = perm[r]; perm[r] = t; }
        cache.set(rep, perm);
      }
      const x = perm[n % block];
      return [x % H, Math.floor(x / H) % P, Math.floor(x / (H * P)) % 2, rep];
    };
  };

  /**
   * 型の 対照試合（強制選出）を n 番目 lo..hi まで 打って 集計に 足す。基準（入れかえ前の メンバーを 強制）は 同じ 試合を 1 回だけ 打つ。
   */
  const setRound = async (name: string, active: number[], lo: number[], hi: number[], panel: number[], salt: number, aggs: Agg[]) => {
    const sched = makeSchedule(cfg.hosts, panel.length, salt);
    const jobsArr: number[] = [];
    const baseIdx = new Map<string, number>();
    const pairs: number[] = []; // [cand, jobIdx, baseIdx]
    active.forEach((ci, ai) => {
      const c = C.cands[ci];
      for (let n = lo[ai]; n < hi[ai]; n++) {
        const [hi0, oi, sd, rep] = sched(n);
        const u = c.hosts[hi0 % c.hosts.length];
        const o = oppFor(panel, oi, u.host);
        const k = u.host;
        const bk = `${u.host}|${u.slot}|${o}|${sd}|${rep}`;
        let bj = baseIdx.get(bk);
        if (bj === undefined) {
          bj = jobsArr.length / J;
          jobsArr.push(u.host, -1, u.slot, -1, 1, o, sd, rep, k);
          baseIdx.set(bk, bj);
        }
        const jj = jobsArr.length / J;
        jobsArr.push(u.host, -1, u.slot, ci, 1, o, sd, rep, k);
        pairs.push(ci, jj, bj);
      }
    });
    const res = await runJobs(name, Int32Array.from(jobsArr), { members, variants: [], salt });
    for (let p = 0; p < pairs.length; p += 3) {
      const a = aggs[pairs[p]];
      const r = res[pairs[p + 1]]; const b = res[pairs[p + 2]];
      const d = ((r & 3) - (b & 3)) / 2;
      a.n++; a.d += d; a.d2 += d * d; a.win += (r & 3) / 2; a.base += (b & 3) / 2; a.lead += (r >> 3) & 1;
    }
    return { battles: jobsArr.length / J, baselines: baseIdx.size };
  };

  // =========================================================================
  // 2. ふるい落とし
  // =========================================================================
  const screenPanel = panelOf(cfg.panel, 0.5);
  const screenSalt = hash(gen, 0x5c12);
  const screenFinal = path.join(dir, 'screen.json');
  interface ScreenFile { aggs: Agg[]; active: number[]; reached: number[]; rounds: { round: number; active: number; games: number; battles: number }[] }
  let S: ScreenFile;
  if (fs.existsSync(screenFinal)) S = JSON.parse(fs.readFileSync(screenFinal, 'utf8'));
  else {
    S = { aggs: C.cands.map(blank), active: C.cands.map((c) => c.id), reached: C.cands.map(() => 0), rounds: [] };
    for (let r = 0; r < cfg.rounds.length; r++) {
      const rp = path.join(dir, `screen-r${r}.json`);
      if (fs.existsSync(rp)) { S = JSON.parse(fs.readFileSync(rp, 'utf8')); continue; }
      const goal = cfg.rounds[r];
      const lo = S.active.map((ci) => S.reached[ci]);
      const hi = S.active.map(() => goal);
      log(`ふるい ${r + 1}/${cfg.rounds.length}: ${S.active.length.toLocaleString()} 型 × ${goal} 試合まで`);
      const st = await setRound(`screen-r${r}`, S.active, lo, hi, screenPanel, screenSalt, S.aggs);
      for (const ci of S.active) S.reached[ci] = goal;
      S.rounds.push({ round: r, active: S.active.length, games: goal, battles: st.battles });
      // 生き残り: 全体の 上位 keep ＋ 種族ごとの 上位 keepPerSpecies
      if (r < cfg.rounds.length - 1) {
        const sorted = [...S.active].sort((x, y) => meanOf(S.aggs[y]) - meanOf(S.aggs[x]) || x - y);
        const keep = new Set(sorted.slice(0, Math.ceil(sorted.length * cfg.keep)));
        const perSp = new Map<string, number>();
        for (const ci of sorted) {
          const sp = C.cands[ci].sp;
          if ((perSp.get(sp) ?? 0) < cfg.keepPerSpecies) { keep.add(ci); perSp.set(sp, (perSp.get(sp) ?? 0) + 1); }
        }
        S.active = sorted.filter((ci) => keep.has(ci));
      }
      saveJson(rp, S);
      log(`ふるい ${r + 1} 完了: ${st.battles.toLocaleString()} 試合（基準 ${st.baselines.toLocaleString()}）→ のこり ${S.active.length.toLocaleString()} 型`);
    }
    saveJson(screenFinal, S);
  }
  if (stage === 'screen') return;

  // =========================================================================
  // 3. 再検証（新しい シード・別の 相手パネル）
  // =========================================================================
  const holdPath = path.join(dir, 'holdout.json');
  interface HoldFile { ids: number[]; aggs: Agg[] }
  let Hd: HoldFile;
  if (fs.existsSync(holdPath)) Hd = JSON.parse(fs.readFileSync(holdPath, 'utf8'));
  else {
    const ids = S.active.filter((ci) => meanOf(S.aggs[ci]) > 0 && C.cands[ci].hosts.some((u) => setKey(ALL[u.host].team[u.slot]) !== C.cands[ci].key));
    const aggs = C.cands.map(blank);
    log(`再検証: ${ids.length.toLocaleString()} 型 × ${cfg.holdoutGames} 試合（新しい シード・別パネル）`);
    await setRound('holdout', ids, ids.map(() => 0), ids.map(() => cfg.holdoutGames), panelOf(cfg.panel, 0.2), hash(gen, 0x401d), aggs);
    Hd = { ids, aggs };
    saveJson(holdPath, Hd);
  }
  const validated = Hd.ids
    .filter((ci) => meanOf(Hd.aggs[ci]) - 1.645 * seOf(Hd.aggs[ci]) > 0)
    .sort((x, y) => meanOf(Hd.aggs[y]) - meanOf(Hd.aggs[x]) || x - y);
  log(`確定型: ${validated.length} / ${Hd.ids.length}（再検証で Δ の 片側 95% 下限 > 0）`);
  if (stage === 'holdout') return;

  // =========================================================================
  // 4. 新構築（ふだんの 選出で 親と ペア比較）
  // =========================================================================
  interface Swap { slot: number; cand: number }
  interface Variant { parent: number; swaps: Swap[]; team: RankedOpponentTeam }
  const varPath = path.join(dir, 'variants.json');
  interface VarFile { variants: Variant[]; aggs: Agg[] }
  // 構築の 同一判定は tests/ranked.test.ts の「完全クローン構築なし」と 同じ キー（性格・customEvs を 含まない）。
  // setKey（性格 込み）で 判定すると、性格だけ ちがう 構築が すりぬけて テストに 落ちる。
  const teamSig = (ms: readonly RankedMember[]): string =>
    ms.map((m) => `${m.species}|${m.ability}|${m.item}|${m.ev}|${[...m.moves].sort().join(',')}`).sort().join('##');
  const existingSigs = new Set(ALL.filter((t) => !t.id.startsWith(`dsc_g${gen}_`)).map((t) => teamSig(t.team as unknown as RankedMember[])));
  const naturalRound = async (name: string, ids: number[], vs: Variant[], games: number, panel: number[], salt: number, aggs: Agg[]) => {
    const sched = makeSchedule(1, panel.length, salt);
    const jobsArr: number[] = [];
    const baseIdx = new Map<string, number>();
    const pairs: number[] = [];
    for (const vi of ids) {
      const v = vs[vi];
      for (let n = 0; n < games; n++) {
        const [, oi, sd, rep] = sched(n);
        const o = oppFor(panel, oi, v.parent);
        const bk = `${v.parent}|${o}|${sd}|${rep}`;
        let bj = baseIdx.get(bk);
        if (bj === undefined) { bj = jobsArr.length / J; jobsArr.push(v.parent, -1, -1, -1, 0, o, sd, rep, v.parent); baseIdx.set(bk, bj); }
        const jj = jobsArr.length / J;
        jobsArr.push(v.parent, vi, -1, -1, 0, o, sd, rep, v.parent);
        pairs.push(vi, jj, bj);
      }
    }
    const res = await runJobs(name, Int32Array.from(jobsArr), { members: [], variants: vs.map((v) => v.team), salt });
    for (let p = 0; p < pairs.length; p += 3) {
      const a = aggs[pairs[p]];
      const r = res[pairs[p + 1]]; const b = res[pairs[p + 2]];
      const d = ((r & 3) - (b & 3)) / 2;
      a.n++; a.d += d; a.d2 += d * d; a.win += (r & 3) / 2; a.base += (b & 3) / 2;
    }
  };
  let V: VarFile;
  if (fs.existsSync(varPath)) V = JSON.parse(fs.readFileSync(varPath, 'utf8'));
  else {
    const variants: Variant[] = [];
    const sigs = new Set<string>();
    const mk = (parent: number, swaps: Swap[]): void => {
      const p = ALL[parent];
      const team = p.team.map((m) => m) as RankedMember[];
      for (const s of swaps) team[s.slot] = C.cands[s.cand].member;
      if (new Set(team.map((m) => m.species)).size !== 6 || new Set(team.map((m) => m.item)).size !== 6) return;
      if (!teamPassesBasicSanity(team)) return;
      const sig = teamSig(team);
      if (sigs.has(sig) || existingSigs.has(sig)) return;
      sigs.add(sig);
      variants.push({ parent, swaps, team: { ...p, id: `${p.id}+v${variants.length}`, team: team as unknown as RankedOpponentTeam['team'] } });
    };
    // 1 枠入れかえ（確定型 × その ホスト）
    const byParent = new Map<number, Swap[]>();
    for (const ci of validated) {
      for (const u of C.cands[ci].hosts) {
        if (setKey(ALL[u.host].team[u.slot]) === C.cands[ci].key) continue;
        const l = byParent.get(u.host) ?? [];
        l.push({ slot: u.slot, cand: ci });
        byParent.set(u.host, l);
      }
    }
    for (const [parent, swaps] of byParent) {
      // 枠ごとに いちばん 良い 型（validated は Δ 順）
      const bestPerSlot = new Map<number, Swap>();
      for (const s of swaps) if (!bestPerSlot.has(s.slot)) bestPerSlot.set(s.slot, s);
      for (const s of swaps.slice(0, 4)) mk(parent, [s]);
      // 組み合わせ（ちがう 枠の 最良型を 上から 2〜3 個）
      const combo = [...bestPerSlot.values()];
      for (let n = 2; n <= Math.min(cfg.maxSwapsPerVariant, combo.length); n++) mk(parent, combo.slice(0, n));
    }
    V = { variants, aggs: variants.map(blank) };
    log(`新構築の 候補: ${variants.length.toLocaleString()}（親 ${byParent.size} 構築）× ${cfg.variantGames} 試合（ふだんの 選出）`);
    await naturalRound('variants', variants.map((_, i) => i), variants, cfg.variantGames, panelOf(cfg.variantPanel, 0.5), hash(gen, 0x7a41), V.aggs);
    saveJson(varPath, V);
  }
  if (stage === 'variants') return;

  // =========================================================================
  // 5. 再確認と 採用
  // =========================================================================
  const confPath = path.join(dir, 'confirm.json');
  interface ConfFile { ids: number[]; aggs: Agg[] }
  let Cf: ConfFile;
  if (fs.existsSync(confPath)) Cf = JSON.parse(fs.readFileSync(confPath, 'utf8'));
  else {
    const ids = V.variants.map((_, i) => i).filter((i) => meanOf(V.aggs[i]) - seOf(V.aggs[i]) > 0);
    const aggs = V.variants.map(blank);
    log(`再確認: ${ids.length.toLocaleString()} 構築 × ${cfg.confirmGames} 試合（新しい シード・別パネル）`);
    await naturalRound('confirm', ids, V.variants, cfg.confirmGames, panelOf(cfg.variantPanel, 0.2), hash(gen, 0xc0f1), aggs);
    Cf = { ids, aggs };
    saveJson(confPath, Cf);
  }
  const passing = Cf.ids
    .filter((i) => meanOf(Cf.aggs[i]) >= cfg.minGain && meanOf(Cf.aggs[i]) - cfg.confirmZ * seOf(Cf.aggs[i]) > 0)
    .sort((x, y) => meanOf(Cf.aggs[y]) - meanOf(Cf.aggs[x]) || x - y);
  const perParent = new Map<number, number>();
  const admitted: number[] = [];
  const admittedSigs = new Set<string>();
  // 同じ 6 種族の 構築は 全体で 6 つまで（tests/ranked.test.ts の 多様性 条件）。同種族の 型入れかえは 親と 同じ 顔ぶれに なるため。
  const rosterOf = (ms: readonly { species: string }[]): string => ms.map((m) => m.species).sort().join('|');
  const rosterCount = new Map<string, number>();
  for (const t of ALL) if (!t.id.startsWith(`dsc_g${gen}_`)) rosterCount.set(rosterOf(t.team), (rosterCount.get(rosterOf(t.team)) ?? 0) + 1);
  for (const i of passing) {
    const p = V.variants[i].parent;
    if ((perParent.get(p) ?? 0) >= cfg.maxChildren) continue;
    const sig = teamSig(V.variants[i].team.team as unknown as RankedMember[]);
    if (existingSigs.has(sig) || admittedSigs.has(sig)) continue;
    const roster = rosterOf(V.variants[i].team.team);
    if ((rosterCount.get(roster) ?? 0) >= 6) continue;
    rosterCount.set(roster, (rosterCount.get(roster) ?? 0) + 1);
    admittedSigs.add(sig);
    perParent.set(p, (perParent.get(p) ?? 0) + 1);
    admitted.push(i);
  }
  log(`採用: ${admitted.length} 構築（基準を 満たした ${passing.length} のうち 親ごと 最大 ${cfg.maxChildren}）`);
  if (stage === 'confirm') return;

  // =========================================================================
  // 6. 書き出し
  // =========================================================================
  const NAMES = ['アカリ', 'イブキ', 'ウルハ', 'エニシ', 'オボロ', 'カガリ', 'キリエ', 'クレハ', 'ケイト', 'コトネ', 'サギリ', 'シズク', 'スバル', 'セナ', 'ソウマ', 'タケル', 'チハヤ', 'ツカサ', 'テンマ', 'トキワ', 'ナユタ', 'ニチカ', 'ヌイ', 'ネオン', 'ノゾミ', 'ハクア', 'ヒビキ', 'フブキ', 'ヘキル', 'ホノカ', 'マトイ', 'ミハル', 'ムクロ', 'メノウ', 'モミジ', 'ヤマト', 'ユズハ', 'ヨミ', 'ライカ', 'リンネ', 'ルリ', 'レオ', 'ロゼ', 'ワカナ', 'アマネ', 'イサナ', 'ウツギ', 'エコウ', 'オリト', 'カナデ'];
  const spName = (id: string) => SPECIES[id]?.name ?? id;
  const prevRaw = RANKED_DISCOVERED_RAW.filter((t) => !t.id.startsWith(`dsc_g${gen}_`));
  const newTeams: RankedOpponentTeam[] = admitted.map((vi, n) => {
    const v = V.variants[vi];
    const p = ALL[v.parent];
    const id = `dsc_g${gen}_${String(n + 1).padStart(4, '0')}`;
    const changes = v.swaps.map((s) => {
      const c = C.cands[s.cand];
      const old = p.team[s.slot];
      return old.species === c.sp ? `${spName(c.sp)}の 型を 変更` : `${spName(old.species)}→${spName(c.sp)}`;
    }).join('・');
    const t: RankedOpponentTeam = {
      id,
      cls: p.cls,
      name: NAMES[hash(gen, n) % NAMES.length],
      archetype: `${p.archetype}（発掘型）`,
      concept: `第${gen}世代の 型発掘で 見つかった 型を 「${p.name}」の 構築に 組みこんだ 派生構築（${changes}）。親構築との 対照試合で 勝率 +${(100 * meanOf(Cf.aggs[vi])).toFixed(1)} ポイント。`,
      sprite: p.sprite,
      bgm: p.bgm,
      rating: p.rating,
      intro: p.intro,
      lose: p.lose,
      team: v.team.team.map((m) => ({ ...m, moves: [...m.moves], ...(m.customEvs ? { customEvs: { ...m.customEvs } } : {}) })) as unknown as RankedOpponentTeam['team'],
    };
    return t;
  });
  const allDisc = [...prevRaw, ...newTeams];
  if (writeSrc) {
    const body = allDisc.map((t) => '  ' + JSON.stringify(t)).join(',\n');
    fs.writeFileSync(path.resolve('src/data/rankedDiscovered.ts'), `/**
 * 超大規模 型発掘（tools/dev/meta_forge.mts）で 見つかり、親構築との 対照試合で 強いと 確かめられた 派生構築。
 * 自動生成ファイル（手で 編集しない）。世代ごとの 報告は docs/ranked-sim/forge/gen-N/。
 * 現在 ${allDisc.length} 構築（${[...new Set(allDisc.map((t) => t.id.split('_')[1]))].join('・')}）。
 */
import type { RankedOpponentTeam } from './rankedTeams';

export const RANKED_DISCOVERED_RAW: readonly RankedOpponentTeam[] = [
${body}${body ? ',' : ''}
];
`);
    log(`src/data/rankedDiscovered.ts: ${prevRaw.length} → ${allDisc.length} 構築`);
  }

  // ---- 報告 ----
  fs.mkdirSync(docsDir, { recursive: true });
  const csvCell = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = (rows: unknown[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
  const pct = (x: number) => (100 * x).toFixed(1);
  const evs = (m: RankedMember) => (m.customEvs && Object.keys(m.customEvs).length ? JSON.stringify(m.customEvs) : m.ev);
  const setRows: unknown[][] = [['cand', 'species', 'species_name', 'origin', 'team_usage', 'ability', 'item', 'nature', 'ev', 'moves', 'role', 'hosts', 'screen_games', 'screen_delta_pct', 'screen_ci95', 'holdout_games', 'holdout_delta_pct', 'holdout_ci95', 'holdout_forced_wr_pct', 'validated']];
  const vset = new Set(validated);
  const order = [...C.cands.keys()].sort((x, y) => (Hd.aggs[y].n ? meanOf(Hd.aggs[y]) : -9) - (Hd.aggs[x].n ? meanOf(Hd.aggs[x]) : -9) || meanOf(S.aggs[y]) - meanOf(S.aggs[x]));
  for (const ci of order) {
    const c = C.cands[ci]; const a = S.aggs[ci]; const h = Hd.aggs[ci];
    setRows.push([ci, c.sp, spName(c.sp), c.origin, c.usage, c.member.ability, c.member.item, c.member.nature, evs(c.member), c.member.moves.join(' '), c.member.role,
      c.hosts.map((u) => `${ALL[u.host].id}#${u.slot}${u.kind === 'generic' ? 'g' : ''}`).join(' '),
      a.n, pct(meanOf(a)), pct(1.96 * seOf(a)), h.n || '', h.n ? pct(meanOf(h)) : '', h.n ? pct(1.96 * seOf(h)) : '', h.n ? pct(h.win / h.n) : '', vset.has(ci) ? 1 : 0]);
  }
  fs.writeFileSync(path.join(docsDir, 'sets.csv'), csv(setRows));
  // 種族ごと: 既存の 最良型と 新しい 最良型
  const spRows: unknown[][] = [['species', 'species_name', 'teams_with_species', 'candidates', 'reached_holdout', 'validated', 'best_validated_delta_pct', 'best_validated_origin', 'best_validated_set']];
  const teamsWith = new Map<string, number>();
  for (const t of ALL) for (const m of t.team) teamsWith.set(m.species, (teamsWith.get(m.species) ?? 0) + 1);
  for (const sp of C.species) {
    const cs = C.cands.filter((c) => c.sp === sp);
    const vs = validated.filter((ci) => C.cands[ci].sp === sp);
    const best = vs[0];
    spRows.push([sp, spName(sp), teamsWith.get(sp) ?? 0, cs.length, cs.filter((c) => Hd.aggs[c.id].n > 0).length, vs.length,
      best !== undefined ? pct(meanOf(Hd.aggs[best])) : '', best !== undefined ? C.cands[best].origin : '',
      best !== undefined ? `${C.cands[best].member.ability} / ${C.cands[best].member.item} / ${C.cands[best].member.nature} ${evs(C.cands[best].member)} / ${C.cands[best].member.moves.join(' ')}` : '']);
  }
  fs.writeFileSync(path.join(docsDir, 'species.csv'), csv(spRows));
  const vRows: unknown[][] = [['variant', 'parent_id', 'parent_rating', 'swaps', 'screen_games', 'screen_delta_pct', 'screen_ci95', 'confirm_games', 'confirm_delta_pct', 'confirm_ci95', 'admitted_id']];
  const admittedId = new Map(admitted.map((vi, n) => [vi, newTeams[n].id]));
  V.variants.forEach((v, i) => {
    const a = V.aggs[i]; const c = Cf.aggs[i];
    vRows.push([i, ALL[v.parent].id, ALL[v.parent].rating, v.swaps.map((s) => `${s.slot}:${ALL[v.parent].team[s.slot].species}→${C.cands[s.cand].sp}#${s.cand}`).join(' '),
      a.n, pct(meanOf(a)), pct(1.96 * seOf(a)), c.n || '', c.n ? pct(meanOf(c)) : '', c.n ? pct(1.96 * seOf(c)) : '', admittedId.get(i) ?? '']);
  });
  fs.writeFileSync(path.join(docsDir, 'variants.csv'), csv(vRows));
  const totalBattles = Object.values(ledger).reduce((a, b) => a + b, 0);
  const manifest = {
    generatedAt: new Date().toISOString(), generator: 'tools/dev/meta_forge.mts', gen, commit: gitHead(),
    teamsAtStart: ALL.length, discoveredBefore: prevRaw.length, admitted: newTeams.length,
    refLeague: { totalMatches: RANKED_SIM_META.totalMatches, pairing: RANKED_SIM_META.pairing ?? 'stride', reps: RANKED_SIM_META.reps ?? 1 },
    cfg, battles: ledger, totalBattles,
    counts: {
      species: C.species.length, candidates: C.cands.length,
      byOrigin: Object.fromEntries(['incumbent', 'mutant', 'fresh'].map((o) => [o, C.cands.filter((c) => c.origin === o).length])),
      screenRounds: S.rounds, holdout: Hd.ids.length, validated: validated.length,
      validatedByOrigin: Object.fromEntries(['incumbent', 'mutant', 'fresh'].map((o) => [o, validated.filter((ci) => C.cands[ci].origin === o).length])),
      variants: V.variants.length, confirmed: Cf.ids.length, passing: passing.length,
    },
  };
  saveJson(path.join(docsDir, 'manifest.json'), manifest);
  const topSets = validated.slice(0, 25).map((ci) => {
    const c = C.cands[ci]; const h = Hd.aggs[ci];
    return `| ${spName(c.sp)} | ${c.origin === 'incumbent' ? '既存' : c.origin === 'mutant' ? '変異' : '新型'} | ${c.member.ability} / ${c.member.item} / ${c.member.nature} ${evs(c.member)} | ${c.member.moves.join(' ')} | +${pct(meanOf(h))} ±${pct(1.96 * seOf(h))} | ${pct(h.win / h.n)} |`;
  }).join('\n');
  const topTeams = admitted.slice(0, 25).map((vi, n) => {
    const v = V.variants[vi]; const c = Cf.aggs[vi];
    return `| ${newTeams[n].id} | ${ALL[v.parent].id}（R${ALL[v.parent].rating}） | ${v.swaps.map((s) => `${spName(ALL[v.parent].team[s.slot].species)}→${spName(C.cands[s.cand].sp)}`).join('・')} | +${pct(meanOf(c))} ±${pct(1.96 * seOf(c))} |`;
  }).join('\n');
  fs.writeFileSync(path.join(docsDir, 'README.md'), `# 型発掘 第${gen}世代

- 生成: ${manifest.generatedAt}（tools/dev/meta_forge.mts、開始時コミット ${manifest.commit ?? '不明'}）
- 開始時の 構築数: ${ALL.length.toLocaleString()}（うち 過去の 発掘構築 ${prevRaw.length}）→ 今回 採用 **${newTeams.length}** 構築
- この 世代の 試合数: **${totalBattles.toLocaleString()}** 試合（${Object.entries(ledger).map(([k, n]) => `${k} ${n.toLocaleString()}`).join(' / ')}）
- AI の 参照データ: ${RANKED_SIM_META.totalMatches.toLocaleString()} 試合の リーグ（${RANKED_SIM_META.pairing ?? 'stride'}${RANKED_SIM_META.reps ? `×${RANKED_SIM_META.reps}` : ''}）

## 方法

1. **候補**: ${C.species.length} 種族 × 1 種族 ${cfg.perSpecies} 型 前後 ＝ ${C.cands.length.toLocaleString()} 型（既存 ${manifest.counts.byOrigin.incumbent}・既存の 変異 ${manifest.counts.byOrigin.mutant}・ゼロから 生成 ${manifest.counts.byOrigin.fresh}）。技・特性は 習得可能な ものだけ。
2. **ふるい落とし**: 候補を ホスト構築（その 種族が いる 構築。いなければ 上位構築の 選出されにくい 枠）に 入れて 強制選出し、
   入れかえ前の メンバーを 強制選出した 版と 同じ 相手・先後・シードで 比べる（Δ勝率）。${cfg.rounds.join('→')} 試合と 段階的に ふやし、
   各段階で 全体の 上位 ${Math.round(cfg.keep * 100)}%＋種族ごと 上位 ${cfg.keepPerSpecies} 型を のこす。
3. **再検証**: Δ>0 で のこった ${Hd.ids.length.toLocaleString()} 型を 新しい シード・別の 相手パネルで ${cfg.holdoutGames} 試合ずつ 測りなおし、
   片側 95% 下限が 0 を こえた **${validated.length}** 型を 「確定型」と した（段階選抜の 水増しを ふくまない 推定）。
4. **新構築**: 確定型を ホスト構築に 組みこんだ ${V.variants.length.toLocaleString()} 構築を、ゲームと 同じ ふだんの 選出で 親構築と ${cfg.variantGames} 試合ずつ ペア比較。
5. **採用**: 有望な ${Cf.ids.length} 構築を 新しい シードで ${cfg.confirmGames} 試合 再確認し、Δ ≥ +${pct(cfg.minGain)} かつ 片側 95% 下限 > 0 の ものを 採用（親ごとに 最大 ${cfg.maxChildren}）。
6. 採用構築は src/data/rankedDiscovered.ts に 追記。その あと 全構築の 完全総当たりで レートと AI の 参照データを 更新する。

## 確定型（再検証 Δ の 上位 25）

Δ は 「その 枠の もとの メンバーを 出した とき」との 勝率差（ポイント、±は 95% 信頼区間）。勝率は 強制選出時。

| 種族 | 出自 | 特性 / 持ち物 / 性格 努力値 | 技 | Δ | 勝率 |
|---|---|---|---|---|---|
${topSets}

## 採用構築（上位 25）

| id | 親構築 | 変更 | 親との Δ（ふだんの 選出） |
|---|---|---|---|
${topTeams}

## ファイル

- sets.csv: 全候補の ふるい・再検証の 結果（validated=1 が 確定型）
- species.csv: 種族ごとの 候補数・確定型数・最良の 確定型
- variants.csv: 新構築の 候補と 判定（admitted_id が 採用構築）
- manifest.json: 設定・試合数・件数

## 注意

- 評価は AI4 同士の 対戦に よる（ゲーム内 CPU と 同じ AI）。AI が 使いこなせない 型（いたずらごころ 補助型など）は 低く 出やすい。
- AI は 相手の 型を 前回リーグの 統計から 読むので、新しい 型には 「読まれない」分の 上乗せが ありうる。
  次の 総当たりで 統計が 更新されると その 分は 消えるので、次世代の 結果で 安定性を 確かめる。
- 再生成: \`node tmp/meta_forge.mjs --gen ${gen}\`（開始時コミットの データで。シードは 世代番号から 決まる）
`);
  log(`報告: ${docsDir}（合計 ${totalBattles.toLocaleString()} 試合）`);
}

function gitHead(): string | null {
  try { return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim(); } catch { return null; }
}
function loadJson<T>(p: string, d: T): T { return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) as T : d; }
function saveJson(p: string, v: unknown): void { fs.writeFileSync(p + '.tmp', JSON.stringify(v)); fs.renameSync(p + '.tmp', p); }
