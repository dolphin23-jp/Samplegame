/**
 * 1,200 構築環境 大規模 AI4 6→3 対戦シミュレーション（60,000 試合 ＝ 各構築 100 戦 ／ 延べ 360,000 体選出）。
 *
 * 出力ファイル:
 * - `src/data/rankedRatings.ts`   : 全 1,200 構築の Bradley-Terry / Elo 実測キャリブレーションレート
 * - `src/data/rankedSimStats.ts`  : 環境メタ統計（全種族 選出率・先発率・選出勝率・人気持ち物/特性/技、
 *                                   アーキタイプ別勝率＆相性マトリクス、最強2体コンビ、持ち物/特性/技ランキング、
 *                                   全 1,200 構築の実測勝敗・平均ターン・最多先発・最多選出3体）
 *
 * 実行方法:
 *   npx rolldown tools/dev/sim_ranked_500.mts --platform=node --format=esm -o /tmp/sim_ranked_500.mjs && node /tmp/sim_ranked_500.mjs
 *
 * 個別対戦ログの再生成:
 *   node /tmp/sim_ranked_500.mjs --log-dir tmp/ranked-logs/<名前> [--log-level summary|text|full] [--no-write-src]
 *   ※ コミット済みの 集計に 対応する ログが ほしいときは `npm run ranked:logs`（tools/dev/ranked_logs.mjs）を 使う。
 *     この スクリプトは 前回の 集計を AI の 入力に 使うので、そのまま 回すと「次の 世代」の 結果に なる。
 *
 *   --log-dir DIR     DIR に 全試合の 個別ログを 書き出す（中身は DIR/README.md）。
 *                     - manifest.json        : 生成日時・git コミット・設定・件数
 *                     - teams.json           : 構築インデックス → id・名前・アーキタイプ・分類・6体の型
 *                     - matches.csv          : 1 試合 1 行の 結果表（勝者・ターン・残数・選出3体・シード）
 *                     - ratings.csv          : 構築ごとの 勝敗と 実測レート
 *                     - battles/*.jsonl.gz   : 1 試合 1 行の 詳細ログ（選出した 型・ステップごとの 実況）
 *   --log-level       summary = battles/ を 書かない / text = 実況文と 主な イベント（既定） / full = 全イベント
 *   --no-write-src    src/data/rankedRatings.ts と rankedSimStats.ts を 上書きしない（ログだけ ほしいとき）
 *
 *   シード・AI・構築データ・入力の 集計が 同じなら 結果は 決定的なので、ログは リポジトリに 入れず 必要な たびに 再生成する。
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';
import readline from 'node:readline';
import os from 'node:os';
import path from 'node:path';
import { simulateBattle } from '../../src/battle/engine/sim';
import type { BattleEvent } from '../../src/battle/engine/state';
import {
  ALL_RANKED_TEAMS,
  RANKED_SAMPLE_PARTIES,
  RANKED_TEAMS,
  type RankedOpponentTeam,
} from '../../src/data/rankedTeams';
import { SPECIES } from '../../src/data/species';
import { monsterFromSet, seededRng } from '../../src/game/facility';
import { buildSampleRoster, selectCpuThree } from '../../src/game/ranked';

// 50 unique strides in [1, 442] (s1 + s2 <= 884 < 1200) =>
// Every single one of the 1,200 teams plays 100 distinct opponents (50 as Side A, 50 as Side B) = 60,000 unique AI4 battles.
const STRIDES: readonly number[] = Array.from({ length: 50 }, (_, k) => 1 + k * 9);

export type ArchetypeBucketId =
  | 'stan'
  | 'cycle'
  | 'offense'
  | 'antimeta'
  | 'rain'
  | 'snow'
  | 'sun_sand'
  | 'hazard_screens'
  | 'stall'
  | 'disrupt_poison'
  | 'terrain'
  | 'tr';

const BUCKET_META: readonly { id: ArchetypeBucketId; name: string; short: string }[] = [
  { id: 'stan', name: '王道スタン・対面', short: 'スタン' },
  { id: 'cycle', name: 'サイクル・バランス', short: 'サイクル' },
  { id: 'offense', name: 'ハイパーオフェンス・役割集中', short: '攻め集中' },
  { id: 'antimeta', name: 'アンチメタ・身代わり崩し', short: '対上位メタ' },
  { id: 'rain', name: '雨展開', short: '雨' },
  { id: 'snow', name: '雪・しもやけ', short: '雪/毒氷' },
  { id: 'sun_sand', name: '晴れ・砂・スチーム', short: '晴/砂' },
  { id: 'hazard_screens', name: '設置・壁積み・ネット', short: '設置/壁' },
  { id: 'stall', name: '現代版受けループ', short: '受け' },
  { id: 'disrupt_poison', name: '妨害・トリック・毒菱', short: '妨害/毒' },
  { id: 'terrain', name: 'フィールド展開', short: 'フィールド' },
  { id: 'tr', name: 'トリックルーム', short: 'トリル' },
];

function classifyTeam(t: RankedOpponentTeam): ArchetypeBucketId {
  const id = t.id;
  const ar = t.archetype;
  if (id.startsWith('ld_apex_stan_')) return 'stan';
  if (id.startsWith('ld_apex_cycle_')) return 'cycle';
  if (id.startsWith('ld_apex_offense_')) return 'offense';
  if (id.startsWith('ld_apex_antimeta_')) return 'antimeta';
  if (id.startsWith('ld_apex_weather_')) {
    const sp0 = t.team[0]?.species;
    if (sp0 === 'raiun') return 'rain';
    if (sp0 === 'ginsetsu' || sp0 === 'ruribana') return 'snow';
    return 'sun_sand';
  }
  if (id.startsWith('ld_open_meta') || id.startsWith('ld_new_era_stan') || id === 'newera_apex_nuegami' || id === 'newera_old_meets_new') return 'stan';
  if (id.startsWith('ld_new_era_bulk') || id === 'newera_bulky_wave1' || id === 'newera_mirror_gold') return 'cycle';
  if (id.startsWith('ld_gravity') || id === 'newera_gravity_tundra') return 'tr';
  if (id.startsWith('ld_crit_contrary') || id === 'newera_sniper_crit' || id === 'newera_contrary_twin') return 'antimeta';
  if (id === 'newera_skilllink_smash' || id === 'newera_speed_protean') return 'offense';
  if (id === 'newera_electric_grass') return 'terrain';
  if (id === 'newera_sand_obsidian') return 'sun_sand';
  if (id === 'newera_snow_veil') return 'snow';
  if (id === 'revenge_snow_anti_sun') return 'snow';
  if (id === 'revenge_kuwamogu_sand_claws') return 'sun_sand';
  if (id === 'revenge_suiryuu_steam_dragon' || id === 'revenge_matsuryu_tamate_regen' || id === 'revenge_sabiwaka_kineusa_core') return 'cycle';
  if (id === 'revenge_harukaze_hoshiryu_star' || id === 'revenge_terrain_misty_tokowaka') return 'terrain';
  if (id === 'revenge_jaodori_kagegatana_prio') return 'offense';
  if (id === 'sleeper_dokugasa_kamakuran_sun' || id === 'sleeper_gokousou_yuagari_sun' || id === 'sleeper_yamibi_gokousou_tamate') return 'sun_sand';
  if (id === 'sleeper_sabiwaka_dengasa_tenkuu' || id === 'sleeper_dengasa_kamakuran_ice' || id === 'sleeper_tamate_tenkuu_fortress') return 'cycle';
  if (id === 'sleeper_mine_kine_bugaku_beat' || id === 'sleeper_hauchiwa_mizusashi_volt') return 'offense';
  if (id === 'sample_big5_hybrid' || id === 'sample_mstar_oboro_fuyugane' || id === 'sample_kumoei_big5' || id === 'sample_ai_stars' || id === 'sample_newera_30_stan' || id === 'sample_big6') return 'stan';
  if (id === 'sample_contrary_sniper' || id === 'sample_contrary_kumoei' || id === 'sample_contrary_prankster' || id === 'sample_prankster_sasorion' || id === 'sample_shinkaiou_fuyugane') return 'antimeta';
  if (id === 'sample_psychic_mahoroba' || id === 'sample_electric_grass_surge') return 'terrain';
  if (id === 'sample_gravity_tundra' || id === 'sample_sun_tr_enzan') return 'tr';
  if (id === 'sample_skilllink_smash' || id === 'sample_protean_speed') return 'offense';
  if (id === 'sample_poison_bounce_cycle') return 'cycle';
  if (id === 'sample_sun_solar_offense') return 'sun_sand';
  if (id.startsWith('anti_') || id.startsWith('ld_antimeta') || id.startsWith('ld_sub_encore')) return 'antimeta';
  if (id.startsWith('ld_rain') || id.startsWith('rain_') || id.startsWith('weather_rain') || id === 'sample_switch_rain') return 'rain';
  if (id.startsWith('ld_snow') || id.startsWith('snow_') || id.startsWith('weather_snow') || id === 'sample_frost_venom') return 'snow';
  if (id.startsWith('ld_sun') || id.startsWith('ld_sand') || id.startsWith('sun_') || id.startsWith('sand_') || id.startsWith('weather_dual') || id === 'sample_steam_fwg' || id === 'sample_sand_antimeta') return 'sun_sand';
  if (id.startsWith('ld_tr') || id.startsWith('trick_room') || id === 'sample_switch_tr' || id.startsWith('tactic_switch_tr')) return 'tr';
  if (id.startsWith('ld_stall') || id === 'sample_modern_stall') return 'stall';
  if (id.startsWith('ld_terrain') || id.startsWith('terrain_')) return 'terrain';
  if (id.startsWith('ld_hazard') || id.startsWith('ld_screens') || id.startsWith('ld_web') || id.startsWith('hazard_') || id.startsWith('sticky_web') || id.startsWith('tactic_hazard') || id === 'sample_wind_wall') return 'hazard_screens';
  if (id.startsWith('ld_disrupt') || id.startsWith('ld_poison_rust') || id.startsWith('status_') || id.startsWith('tactic_tspikes') || id.startsWith('tactic_trick') || id.startsWith('tactic_redcard') || id.startsWith('tactic_status')) return 'disrupt_poison';
  if (id.startsWith('ld_ho') || id.startsWith('ld_overload') || id === 'hyper_offense' || id === 'stan_dragmag_overload' || id === 'stan_priority_beat' || id === 'stan_special_overload' || id === 'stan_physical_overload' || id === 'tactic_tailwind_hyper') return 'offense';
  if (id.startsWith('ld_cycle') || id.startsWith('ld_voltturn') || id.startsWith('ld_eject') || id === 'stan_tsuwamono' || id === 'stan_shinkaiou_intimidate' || id === 'stan_balance_bulky' || id === 'bulky_balance' || id === 'pivot_voltturn' || id === 'tactic_eject_pivot' || id === 'mid_silver_cycle') return 'cycle';
  // ld_mirror / ld_challenger 等はアーキタイプ名から分類
  if (ar.includes('重力')) return 'tr';
  if (ar.includes('スナイパー') || ar.includes('あまのじゃく')) return 'antimeta';
  if (ar.includes('雨')) return 'rain';
  if (ar.includes('雪') || ar.includes('しもやけ')) return 'snow';
  if (ar.includes('トリル')) return 'tr';
  if (ar.includes('受けループ')) return 'stall';
  if (ar.includes('アンチメタ') || ar.includes('逆張りメタ') || ar.includes('対妖龍') || ar.includes('身代わり')) return 'antimeta';
  if (ar.includes('フィールド')) return 'terrain';
  if (ar.includes('晴れ') || ar.includes('砂') || ar.includes('スチーム')) return 'sun_sand';
  if (ar.includes('設置') || ar.includes('壁') || ar.includes('ネット') || ar.includes('ステロ')) return 'hazard_screens';
  if (ar.includes('毒菱') || ar.includes('トリック') || ar.includes('おいはらい') || ar.includes('状態異常')) return 'disrupt_poison';
  if (ar.includes('役割集中') || ar.includes('ハイパー') || ar.includes('先制技') || ar.includes('超対面') || ar.includes('奇襲')) return 'offense';
  if (ar.includes('サイクル') || ar.includes('バランス') || ar.includes('脱出') || ar.includes('とんボル') || ar.includes('要塞')) return 'cycle';
  return 'stan';
}

interface CompactMatch {
  a: number;
  b: number;
  scoreA: number; // 1 | 0 | 0.5
  turns: number;
  pickA: [number, number, number]; // indices into teamA.team (0..5), pickA[0] is lead
  pickB: [number, number, number]; // indices into teamB.team (0..5), pickB[0] is lead
  /** 以下は ログ用（集計には 使わない。古い チャンクファイルには 無い） */
  stride?: number; // index into STRIDES（stride モード）
  mid?: number; // 試合番号（どの モードでも 一意・決定的）
  seed?: number;
  left?: [number, number];
}

type LogLevel = 'summary' | 'text' | 'full';

/** 一意で 決定的な 試合番号（構築 a × ストライド番号） */
const matchIdOf = (a: number, stride: number): number => a * STRIDES.length + stride;

/**
 * 対戦の 組み方。
 * - stride: 各構築が 50 ストライド先の 相手と 先後 1 戦ずつ（各構築 100 戦・計 60,000 戦）。従来の 方式で、コミット済みデータは これ
 * - rr    : 完全総当たり。全ペア（n(n-1)/2）を reps 回ずつ、先後を 交互に（各構築 (n-1)×reps 戦）
 */
type Pairing = 'stride' | 'rr';

interface MatchJob { mid: number; a: number; b: number; seed: number; stride?: number }

/** stride: 構築 [lo, hi) が A 側の 試合。rr: 試合番号 [lo, hi) */
function forEachJob(pairing: Pairing, reps: number, lo: number, hi: number, total: number, cb: (j: MatchJob) => void): void {
  if (pairing === 'stride') {
    for (let i = lo; i < hi; i++) {
      for (let sIdx = 0; sIdx < STRIDES.length; sIdx++) {
        const j = (i + STRIDES[sIdx]) % total;
        const seed = (((i + 1) * 73856093) ^ ((j + 1) * 19349663) ^ ((sIdx + 1) * 83492791)) >>> 0 || 1;
        cb({ mid: matchIdOf(i, sIdx), a: i, b: j, seed, stride: sIdx });
      }
    }
    return;
  }
  // rr: k = 試合番号。i < j の 順に ならべ、各ペアの 中で r = 0..reps-1（r が 奇数なら 先後を 入れかえる）
  const perI = (i: number) => (total - 1 - i) * reps;
  let k = 0;
  for (let i = 0; i < total - 1; i++) {
    const n = perI(i);
    if (k + n <= lo) { k += n; continue; }
    if (k >= hi) return;
    for (let j = i + 1; j < total; j++) {
      for (let r = 0; r < reps; r++, k++) {
        if (k < lo) continue;
        if (k >= hi) return;
        const seed = (((i + 1) * 73856093) ^ ((j + 1) * 19349663) ^ Math.imul(r + 1, 0x9e3779b1) ^ 0x2f6b3c1d) >>> 0 || 1;
        const [a, b] = r % 2 === 0 ? [i, j] : [j, i];
        cb({ mid: k, a, b, seed });
      }
    }
  }
}

const totalJobs = (pairing: Pairing, reps: number, total: number): number =>
  pairing === 'stride' ? total * STRIDES.length : ((total * (total - 1)) / 2) * reps;

/** text レベルで 残す イベント（msg は 文として 別に 持つ） */
function compactEvent(e: BattleEvent): unknown[] | null {
  switch (e.t) {
    case 'send': return ['send', e.side, e.snap.species, e.snap.hp, e.snap.maxHp];
    case 'use': return ['use', e.side, e.move];
    case 'hit': return ['hit', e.side, e.eff, e.crit ? 1 : 0];
    case 'hp': return ['hp', e.side, e.hp];
    case 'faint': return ['faint', e.side];
    case 'status': return ['status', e.side, e.status];
    case 'boost': return ['boost', e.side, e.stat, e.delta];
    case 'weather': return ['weather', e.weather];
    case 'terrain': return ['terrain', e.terrain];
    case 'end': return ['end', e.result];
    default: return null;
  }
}

if (!isMainThread && parentPort) {
  const { lo, hi, workerId, logDir, logLevel, pairing, reps } = workerData as {
    lo: number; hi: number; workerId: number; logDir: string | null; logLevel: LogLevel; pairing: Pairing; reps: number;
  };
  const wantDetail = !!logDir && logLevel !== 'summary';
  const total = ALL_RANKED_TEAMS.length;
  const rosters = ALL_RANKED_TEAMS.map((t, i) => buildSampleRoster(t, 100 + i * 17));
  const records: CompactMatch[] = [];
  const tStart = Date.now();
  const nJobs = pairing === 'stride' ? (hi - lo) * STRIDES.length : hi - lo;

  // 詳細ログは まとめて gzip して 追記する（gzip の 連結は そのまま 1 つの gzip として 読める）
  const pad = (n: number, w: number) => String(n).padStart(w, '0');
  const detailFile = logDir
    ? path.join(logDir, 'battles', pairing === 'stride'
      ? `teams-${pad(lo, 4)}-${pad(hi - 1, 4)}.jsonl.gz`
      : `matches-${pad(lo, 8)}-${pad(hi - 1, 8)}.jsonl.gz`)
    : '';
  if (wantDetail) {
    fs.mkdirSync(path.dirname(detailFile), { recursive: true });
    fs.writeFileSync(detailFile, '');
  }
  let detailLines: string[] = [];
  let detailCount = 0;
  const flushDetail = () => {
    if (!detailLines.length) return;
    fs.appendFileSync(detailFile, zlib.gzipSync(Buffer.from(detailLines.join('\n') + '\n', 'utf8'), { level: 6 }));
    detailCount += detailLines.length;
    detailLines = [];
  };

  forEachJob(pairing, reps, lo, hi, total, ({ mid, a: i, b: j, seed, stride }) => {
    const teamA = ALL_RANKED_TEAMS[i];
    const teamB = ALL_RANKED_TEAMS[j];
    const pickA = selectCpuThree(teamA, rosters[j], seed ^ 0x1111, 1880);
    const pickB = selectCpuThree(teamB, rosters[i], seed ^ 0x2222, 1880);
    const monsA = pickA.map((m, idx) => monsterFromSet(m, 50, 1, ((seed + idx * 31) >>> 0) || 1));
    const monsB = pickB.map((m, idx) => monsterFromSet(m, 50, 1, ((seed + idx * 73 + 9) >>> 0) || 1));
    const steps: { turn: number; msgs: string[]; ev: unknown[] }[] = [];
    const res = simulateBattle(monsA, monsB, {
      onEvents: wantDetail
        ? (events, turn) => {
          const msgs: string[] = [];
          const ev: unknown[] = [];
          for (const e of events) {
            if (e.t === 'msg') msgs.push(e.text);
            if (logLevel === 'full') ev.push(e);
            else {
              const c = compactEvent(e);
              if (c) ev.push(c);
            }
          }
          steps.push({ turn, msgs, ev });
        }
        : undefined,
      levelA: 4,
      levelB: 4,
      maxTurns: 60,
      rng: seededRng(seed ^ 0x3333),
      battle: {
        noExp: true,
        noPrize: true,
        time: 'day',
        previewRoster: [teamA.team.map((m) => m.species), teamB.team.map((m) => m.species)],
      },
    });
    const scoreA = res.winner === 0 ? 1 : res.winner === 1 ? 0 : 0.5;
    const idxA: [number, number, number] = [
      teamA.team.findIndex((m) => m.species === pickA[0].species),
      teamA.team.findIndex((m) => m.species === pickA[1].species),
      teamA.team.findIndex((m) => m.species === pickA[2].species),
    ];
    const idxB: [number, number, number] = [
      teamB.team.findIndex((m) => m.species === pickB[0].species),
      teamB.team.findIndex((m) => m.species === pickB[1].species),
      teamB.team.findIndex((m) => m.species === pickB[2].species),
    ];
    records.push({ a: i, b: j, scoreA, turns: res.turns, pickA: idxA, pickB: idxB, stride, mid, seed, left: res.left });
    if (wantDetail) {
      const setOf = (m: (typeof pickA)[number]) => ({
        species: m.species, name: SPECIES[m.species]?.name ?? m.species,
        ability: m.ability, item: m.item, nature: m.nature, ev: m.ev, moves: [...m.moves],
      });
      detailLines.push(JSON.stringify({
        matchId: mid,
        seed,
        a: { idx: i, id: teamA.id, name: teamA.name, picks: pickA.map(setOf) },
        b: { idx: j, id: teamB.id, name: teamB.name, picks: pickB.map(setOf) },
        winner: res.winner === 0 ? 'A' : res.winner === 1 ? 'B' : 'draw',
        turns: res.turns,
        left: res.left,
        steps,
      }));
      if (detailLines.length >= 2000) flushDetail();
    }
    const done = records.length;
    if (done % 10000 === 0) {
      const sec = (Date.now() - tStart) / 1000;
      const eta = (sec / done) * (nJobs - done);
      console.log(`[worker ${workerId}] ${done.toLocaleString()}/${nJobs.toLocaleString()} matches in ${sec.toFixed(0)}s (ETA ${(eta / 60).toFixed(1)} min)`);
    }
  });
  if (wantDetail) {
    flushDetail();
    console.log(`[worker ${workerId}] wrote ${detailCount} battle logs -> ${detailFile}`);
  }
  parentPort.postMessage(records);
} else {
  const t0 = Date.now();
  const total = ALL_RANKED_TEAMS.length;
  const nWorkers = Math.max(1, Math.min(os.cpus().length, 8));
  const args = process.argv.slice(2);
  const chunkArgIdx = args.indexOf('--chunk');
  const mergeArgIdx = args.indexOf('--merge');
  const argVal = (name: string): string | null => {
    const k = args.indexOf(name);
    return k !== -1 && args[k + 1] && !args[k + 1].startsWith('--') ? args[k + 1] : null;
  };
  const logDirArg = argVal('--log-dir');
  const logDir = logDirArg ? path.resolve(logDirArg) : null;
  const logLevel = (argVal('--log-level') ?? 'text') as LogLevel;
  if (!['summary', 'text', 'full'].includes(logLevel)) throw new Error(`--log-level は summary|text|full: ${logLevel}`);
  const writeSrc = !args.includes('--no-write-src');
  const pairing = (argVal('--pairing') ?? 'stride') as Pairing;
  if (pairing !== 'stride' && pairing !== 'rr') throw new Error(`--pairing は stride|rr: ${pairing}`);
  const reps = Math.max(1, Number(argVal('--reps') ?? (pairing === 'rr' ? 2 : 1)));
  if (pairing === 'stride' && reps !== 1) throw new Error('--reps は --pairing rr の ときだけ');
  if (pairing === 'rr' && args.includes('--chunk')) throw new Error('--chunk は stride モードだけ');
  // --range lo:hi（rr のみ）: 試合番号 [lo, hi) だけを 回して 詳細ログを 足す（集計は しない。途中で 落ちた 分の 補完用）
  const rangeArg = argVal('--range');
  if (rangeArg && pairing !== 'rr') throw new Error('--range は --pairing rr の ときだけ');
  if (rangeArg && !logDir) throw new Error('--range には --log-dir が 必要');
  // --from-logs DIR: シミュレーションせず、DIR/battles/*.jsonl.gz の 詳細ログから 集計する
  const fromLogsArg = argVal('--from-logs');
  const fromLogs = fromLogsArg ? path.resolve(fromLogsArg) : null;
  if (logDir) {
    // 新しく 全部 回す ときだけ 古い 詳細ログを 消す
    if (!rangeArg && !fromLogs && fs.existsSync(path.join(logDir, 'battles'))) fs.rmSync(path.join(logDir, 'battles'), { recursive: true });
    fs.mkdirSync(logDir, { recursive: true });
    console.log(`Battle logs -> ${logDir} (level: ${logLevel})`);
  }
  const allMatches: CompactMatch[] = [];
  // 大きな 配列を push(...xs) すると 引数が 多すぎて スタックが あふれるので 1 つずつ 足す
  const appendAll = (xs: readonly CompactMatch[]) => { for (const x of xs) allMatches.push(x); };

  if (fromLogs) {
    const dir = path.join(fromLogs, 'battles');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl.gz')).sort();
    const idOf = new Map(ALL_RANKED_TEAMS.map((t, i) => [t.id, i]));
    const seen = new Set<number>();
    let dup = 0;
    for (const f of files) {
      const rl = readline.createInterface({ input: fs.createReadStream(path.join(dir, f)).pipe(zlib.createGunzip()), crlfDelay: Infinity });
      for await (const line of rl) {
        if (!line) continue;
        const m = JSON.parse(line) as {
          matchId: number; seed: number; winner: 'A' | 'B' | 'draw'; turns: number; left: [number, number];
          a: { idx: number; id: string; picks: { species: string }[] }; b: { idx: number; id: string; picks: { species: string }[] };
        };
        if (seen.has(m.matchId)) { dup++; continue; }
        seen.add(m.matchId);
        if (idOf.get(m.a.id) !== m.a.idx || idOf.get(m.b.id) !== m.b.idx) throw new Error(`構築データが ログと 一致しない: match ${m.matchId}`);
        const idx = (t: number, ps: { species: string }[]) =>
          ps.map((p) => ALL_RANKED_TEAMS[t].team.findIndex((x) => x.species === p.species)) as [number, number, number];
        allMatches.push({
          a: m.a.idx, b: m.b.idx, scoreA: m.winner === 'A' ? 1 : m.winner === 'B' ? 0 : 0.5, turns: m.turns,
          pickA: idx(m.a.idx, m.a.picks), pickB: idx(m.b.idx, m.b.picks),
          mid: m.matchId, seed: m.seed, left: m.left,
          stride: pairing === 'stride' ? m.matchId % STRIDES.length : undefined,
        });
      }
      console.log(`read ${f}: total ${allMatches.length.toLocaleString()}`);
    }
    const expected = totalJobs(pairing, reps, total);
    console.log(`Loaded ${allMatches.length.toLocaleString()} matches from logs (expected ${expected.toLocaleString()}, duplicates skipped ${dup}).`);
    if (allMatches.length !== expected) {
      // 足りない 試合番号の 範囲を 表示する（--range で 補える）
      const ids = [...seen].sort((x, y) => x - y);
      const gaps: string[] = [];
      let prev = -1;
      for (const id of ids) { if (id !== prev + 1) gaps.push(`${prev + 1}:${id}`); prev = id; }
      if (prev + 1 < expected) gaps.push(`${prev + 1}:${expected}`);
      throw new Error(`試合が 足りない（--pairing / --reps を 確かめるか、--range で 補う）。欠けた 範囲: ${gaps.slice(0, 10).join(' ')}`);
    }
  } else if (mergeArgIdx !== -1 && args[mergeArgIdx + 1]) {
    const files = args[mergeArgIdx + 1].split(',');
    for (const f of files) {
      const recs = JSON.parse(fs.readFileSync(f, 'utf8')) as CompactMatch[];
      appendAll(recs);
    }
    console.log(`Merged ${allMatches.length.toLocaleString()} AI4 matches from ${files.length} chunk files.`);
  } else {
    let rangeStart = 0;
    let rangeEnd = total;
    let chunkOut: string | null = null;
    if (chunkArgIdx !== -1 && args[chunkArgIdx + 1]) {
      const [s, e, outPath] = args[chunkArgIdx + 1].split(':');
      rangeStart = Math.max(0, Number(s));
      rangeEnd = Math.min(total, Number(e));
      chunkOut = outPath;
    }
    // stride: 構築の 範囲を わける / rr: 試合番号の 範囲を わける
    if (pairing === 'rr') {
      rangeStart = 0; rangeEnd = totalJobs('rr', reps, total);
      if (rangeArg) {
        const [s0, e0] = rangeArg.split(':').map(Number);
        rangeStart = Math.max(0, s0); rangeEnd = Math.min(rangeEnd, e0);
      }
    }
    const rangeLen = rangeEnd - rangeStart;
    const chunk = Math.ceil(rangeLen / nWorkers);

    console.log(pairing === 'stride'
      ? `Starting ${total}-build mega AI4 simulation [${rangeStart}..${rangeEnd}): ${rangeLen} teams × ${STRIDES.length} = ${rangeLen * STRIDES.length} battles on ${nWorkers} workers...`
      : `Starting ${total}-build FULL ROUND-ROBIN AI4 simulation: ${((total * (total - 1)) / 2).toLocaleString()} pairs × ${reps} = ${rangeLen.toLocaleString()} battles on ${nWorkers} workers...`);

    const promises: Promise<void>[] = [];
    for (let w = 0; w < nWorkers; w++) {
      const lo = rangeStart + w * chunk;
      const hi = Math.min(rangeEnd, lo + chunk);
      if (lo >= hi) break;
      promises.push(new Promise((resolve, reject) => {
        const wk = new Worker(new URL(import.meta.url), { workerData: { lo, hi, workerId: w, logDir, logLevel, pairing, reps } });
        wk.on('message', (recs: CompactMatch[]) => {
          appendAll(recs);
          resolve();
        });
        wk.on('error', reject);
      }));
    }

    await Promise.all(promises);
    const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`\nCompleted ${allMatches.length.toLocaleString()} AI4 matches [${rangeStart}..${rangeEnd}) in ${elapsedSec}s!`);
    if (rangeArg) {
      console.log(`--range ${rangeStart}:${rangeEnd} の 詳細ログを 書きました（集計は --from-logs で）。`);
      process.exit(0);
    }
    if (chunkOut) {
      fs.writeFileSync(chunkOut, JSON.stringify(allMatches), 'utf8');
      console.log(`Saved chunk to ${chunkOut}`);
      process.exit(0);
    }
  }

  // ワーカーの 終わる 順は 毎回 ちがうので、集計の 前に 対戦順へ そろえる（同率の 並びまで 毎回 同じに なる）
  const midOf = (m: CompactMatch) => m.mid ?? (m.stride != null ? matchIdOf(m.a, m.stride) : null);
  allMatches.sort((x, y) => {
    const mx = midOf(x);
    const my = midOf(y);
    return mx != null && my != null ? mx - my : x.a - y.a || x.b - y.b;
  });
  const matchesPerTeam = Math.round((allMatches.length * 2) / total);

  // 1) Team-level stats + Bradley-Terry / Elo solver
  const oppList: { opp: number; score: number }[][] = Array.from({ length: total }, () => []);
  const teamWins = new Array<number>(total).fill(0);
  const teamLosses = new Array<number>(total).fill(0);
  const teamDraws = new Array<number>(total).fill(0);
  const teamTurns = new Array<number>(total).fill(0);
  const teamLeadCounts: Map<string, number>[] = Array.from({ length: total }, () => new Map());
  const teamTrioCounts: Map<string, number>[] = Array.from({ length: total }, () => new Map());

  // 2) Species, Item, Ability, Move, Pair, Archetype & Matchup stats
  const teamBuckets: ArchetypeBucketId[] = ALL_RANKED_TEAMS.map(classifyTeam);
  interface SpAgg {
    teams: number;
    sets: Set<string>;
    offered: number;
    picked: number;
    leads: number;
    wins: number;
    losses: number;
    items: Map<string, number>;
    abilities: Map<string, number>;
    moves: Map<string, number>;
  }
  const spAgg = new Map<string, SpAgg>();
  const ensureSp = (id: string): SpAgg => {
    let s = spAgg.get(id);
    if (!s) {
      s = { teams: 0, sets: new Set(), offered: 0, picked: 0, leads: 0, wins: 0, losses: 0, items: new Map(), abilities: new Map(), moves: new Map() };
      spAgg.set(id, s);
    }
    return s;
  };
  const itemTeams = new Map<string, number>();
  const abTeams = new Map<string, number>();
  const mvTeams = new Map<string, number>();
  for (const t of ALL_RANKED_TEAMS) {
    for (const m of t.team) {
      const s = ensureSp(m.species);
      s.teams++;
      s.sets.add(`${m.ability}|${m.item}|${m.ev}|${[...m.moves].sort().join(',')}`);
      itemTeams.set(m.item, (itemTeams.get(m.item) ?? 0) + 1);
      abTeams.set(m.ability, (abTeams.get(m.ability) ?? 0) + 1);
      for (const mv of m.moves) mvTeams.set(mv, (mvTeams.get(mv) ?? 0) + 1);
    }
  }

  const itemAgg = new Map<string, { picked: number; wins: number; losses: number }>();
  const abAgg = new Map<string, { picked: number; wins: number; losses: number }>();
  const mvAgg = new Map<string, { picked: number; wins: number; losses: number }>();
  const pairAgg = new Map<string, { a: string; b: string; picked: number; wins: number; losses: number }>();
  const archAgg = new Map<ArchetypeBucketId, { teams: number; wins: number; losses: number; draws: number; turns: number }>();
  for (const b of BUCKET_META) archAgg.set(b.id, { teams: 0, wins: 0, losses: 0, draws: 0, turns: 0 });
  for (const bk of teamBuckets) archAgg.get(bk)!.teams++;

  const matchupAgg = new Map<string, { a: ArchetypeBucketId; b: ArchetypeBucketId; wA: number; wB: number; d: number }>();
  let totalTurns = 0;

  const bump = (map: Map<string, { picked: number; wins: number; losses: number }>, key: string, win: boolean, lose: boolean) => {
    let e = map.get(key);
    if (!e) { e = { picked: 0, wins: 0, losses: 0 }; map.set(key, e); }
    e.picked++;
    if (win) e.wins++;
    else if (lose) e.losses++;
  };

  const recordSide = (
    teamIdx: number,
    pickIdx: [number, number, number],
    score: number,
    turns: number,
  ) => {
    const t = ALL_RANKED_TEAMS[teamIdx];
    const win = score === 1;
    const lose = score === 0;
    if (win) teamWins[teamIdx]++;
    else if (lose) teamLosses[teamIdx]++;
    else teamDraws[teamIdx]++;
    teamTurns[teamIdx] += turns;

    const bk = archAgg.get(teamBuckets[teamIdx])!;
    if (win) bk.wins++;
    else if (lose) bk.losses++;
    else bk.draws++;
    bk.turns += turns;

    for (const m of t.team) ensureSp(m.species).offered++;

    const pickedMembers = pickIdx.map((idx) => t.team[idx]);
    const leadSp = pickedMembers[0].species;
    teamLeadCounts[teamIdx].set(leadSp, (teamLeadCounts[teamIdx].get(leadSp) ?? 0) + 1);
    const trioKey = pickedMembers.map((m) => m.species).sort().join('|');
    teamTrioCounts[teamIdx].set(trioKey, (teamTrioCounts[teamIdx].get(trioKey) ?? 0) + 1);

    for (let pos = 0; pos < 3; pos++) {
      const m = pickedMembers[pos];
      const sp = ensureSp(m.species);
      sp.picked++;
      if (pos === 0) sp.leads++;
      if (win) sp.wins++;
      else if (lose) sp.losses++;
      sp.items.set(m.item, (sp.items.get(m.item) ?? 0) + 1);
      sp.abilities.set(m.ability, (sp.abilities.get(m.ability) ?? 0) + 1);
      for (const mv of m.moves) sp.moves.set(mv, (sp.moves.get(mv) ?? 0) + 1);

      bump(itemAgg, m.item, win, lose);
      bump(abAgg, m.ability, win, lose);
      for (const mv of m.moves) bump(mvAgg, mv, win, lose);
    }

    // 3 pairs inside picked trio
    const spIds = pickedMembers.map((m) => m.species);
    for (let p = 0; p < 3; p++) {
      for (let q = p + 1; q < 3; q++) {
        const [x, y] = spIds[p] < spIds[q] ? [spIds[p], spIds[q]] : [spIds[q], spIds[p]];
        const pk = `${x}|${y}`;
        let pe = pairAgg.get(pk);
        if (!pe) { pe = { a: x, b: y, picked: 0, wins: 0, losses: 0 }; pairAgg.set(pk, pe); }
        pe.picked++;
        if (win) pe.wins++;
        else if (lose) pe.losses++;
      }
    }
  };

  for (const m of allMatches) {
    totalTurns += m.turns;
    oppList[m.a].push({ opp: m.b, score: m.scoreA });
    oppList[m.b].push({ opp: m.a, score: 1 - m.scoreA });
    recordSide(m.a, m.pickA, m.scoreA, m.turns);
    recordSide(m.b, m.pickB, 1 - m.scoreA, m.turns);

    const bA = teamBuckets[m.a];
    const bB = teamBuckets[m.b];
    if (bA !== bB) {
      const [first, second, swapped] = bA < bB ? [bA, bB, false] : [bB, bA, true];
      const mk = `${first}|${second}`;
      let me = matchupAgg.get(mk);
      if (!me) { me = { a: first, b: second, wA: 0, wB: 0, d: 0 }; matchupAgg.set(mk, me); }
      const sFirst = swapped ? 1 - m.scoreA : m.scoreA;
      if (sFirst === 1) me.wA++;
      else if (sFirst === 0) me.wB++;
      else me.d++;
    }
  }

  // Bradley-Terry / Elo solver (regularized prior = 6 virtual draws at 1700 on 100-game sample)
  const PRIOR_CENTER = 1700;
  const PRIOR_GAMES = 6;
  const SCALE = 400 / Math.LN10;
  const elo = new Array<number>(total).fill(PRIOR_CENTER);
  for (let iter = 0; iter < 80; iter++) {
    const next = elo.slice();
    for (let i = 0; i < total; i++) {
      let actual = 0.5 * PRIOR_GAMES;
      const p0 = 1 / (1 + 10 ** ((PRIOR_CENTER - elo[i]) / 400));
      let expected = PRIOR_GAMES * p0;
      let info = PRIOR_GAMES * p0 * (1 - p0);
      for (const e of oppList[i]) {
        const p = 1 / (1 + 10 ** ((elo[e.opp] - elo[i]) / 400));
        actual += e.score;
        expected += p;
        info += p * (1 - p);
      }
      const step = SCALE * ((actual - expected) / Math.max(1e-6, info));
      next[i] = elo[i] + 0.7 * step;
    }
    const mean = next.reduce((a, b) => a + b, 0) / total;
    for (let i = 0; i < total; i++) elo[i] = next[i] - (mean - PRIOR_CENTER);
  }

  const rawMin = Math.min(...elo);
  const rawMax = Math.max(...elo);
  const rawMean = elo.reduce((a, b) => a + b, 0) / total;
  const rawStd = Math.sqrt(elo.reduce((a, x) => a + (x - rawMean) ** 2, 0) / total);
  const TARGET_MEAN = 1660;
  const TARGET_STD = 150;

  const calibratedRatings: number[] = [];
  for (let i = 0; i < total; i++) {
    const z = rawStd > 1e-6 ? (elo[i] - rawMean) / rawStd : 0;
    calibratedRatings.push(Math.max(1350, Math.min(2100, Math.round((TARGET_MEAN + z * TARGET_STD) / 10) * 10)));
  }

  const tierCounts = {
    bronze: calibratedRatings.filter((r) => r < 1450).length,
    silver: calibratedRatings.filter((r) => r >= 1450 && r < 1550).length,
    gold: calibratedRatings.filter((r) => r >= 1550 && r < 1650).length,
    platinum: calibratedRatings.filter((r) => r >= 1650 && r < 1800).length,
    master: calibratedRatings.filter((r) => r >= 1800).length,
  };
  const gm1950 = calibratedRatings.filter((r) => r >= 1950).length;

  console.log(`Raw BT Elo (100g/team): min=${rawMin.toFixed(1)}, max=${rawMax.toFixed(1)}, std=${rawStd.toFixed(1)}`);
  console.log('Calibrated Tier Distribution:', { ...tierCounts, gm1950Plus: gm1950 });

  // Build sorted summaries
  const topMap = (m: Map<string, number>, n: number): [string, number][] =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

  const speciesStats = [...spAgg.entries()]
    .map(([id, s]) => {
      const dec = s.wins + s.losses;
      return {
        id,
        teams: s.teams,
        sets: s.sets.size,
        offered: s.offered,
        picked: s.picked,
        leads: s.leads,
        wins: s.wins,
        losses: s.losses,
        pickRate: s.offered ? Math.round((s.picked / s.offered) * 1000) / 10 : 0,
        leadRate: s.picked ? Math.round((s.leads / s.picked) * 1000) / 10 : 0,
        wr: dec ? Math.round((s.wins / dec) * 1000) / 10 : 0,
        topItems: topMap(s.items, 3),
        topAbilities: topMap(s.abilities, 2),
        topMoves: topMap(s.moves, 4),
      };
    })
    .sort((a, b) => b.picked - a.picked || b.teams - a.teams);

  const archStats = BUCKET_META.map((b) => {
    const st = archAgg.get(b.id)!;
    const dec = st.wins + st.losses;
    const g = dec + st.draws;
    const ratings = ALL_RANKED_TEAMS
      .map((_, i) => (teamBuckets[i] === b.id ? calibratedRatings[i] : -1))
      .filter((r) => r >= 0);
    const avgRating = ratings.length ? Math.round(ratings.reduce((a, x) => a + x, 0) / ratings.length) : 1700;
    return {
      id: b.id,
      name: b.name,
      short: b.short,
      teams: st.teams,
      share: Math.round((st.teams / total) * 1000) / 10,
      avgRating,
      wins: st.wins,
      losses: st.losses,
      wr: dec ? Math.round((st.wins / dec) * 1000) / 10 : 50,
      avgTurns: g ? Math.round((st.turns / g) * 10) / 10 : 0,
    };
  }).sort((a, b) => b.wr - a.wr);

  const matchupRows = [...matchupAgg.values()]
    .filter((x) => x.wA + x.wB >= 40)
    .map((x) => ({
      a: x.a,
      b: x.b,
      wA: x.wA,
      wB: x.wB,
      n: x.wA + x.wB,
      wrA: Math.round((x.wA / (x.wA + x.wB)) * 1000) / 10,
    }))
    .sort((a, b) => b.n - a.n);

  const pairStats = [...pairAgg.values()]
    .filter((p) => p.picked >= 400)
    .map((p) => {
      const dec = p.wins + p.losses;
      return {
        a: p.a,
        b: p.b,
        picked: p.picked,
        wins: p.wins,
        wr: dec ? Math.round((p.wins / dec) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.picked - a.picked)
    .slice(0, 25);

  const topPairsByWr = [...pairAgg.values()]
    .filter((p) => p.picked >= 400)
    .map((p) => {
      const dec = p.wins + p.losses;
      return {
        a: p.a,
        b: p.b,
        picked: p.picked,
        wins: p.wins,
        wr: dec ? Math.round((p.wins / dec) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.wr - a.wr || b.picked - a.picked)
    .slice(0, 20);

  const itemStats = [...itemAgg.entries()]
    .map(([id, st]) => {
      const dec = st.wins + st.losses;
      return { id, teams: itemTeams.get(id) ?? 0, picked: st.picked, wr: dec ? Math.round((st.wins / dec) * 1000) / 10 : 0 };
    })
    .sort((a, b) => b.picked - a.picked)
    .slice(0, 25);

  const abilityStats = [...abAgg.entries()]
    .map(([id, st]) => {
      const dec = st.wins + st.losses;
      return { id, teams: abTeams.get(id) ?? 0, picked: st.picked, wr: dec ? Math.round((st.wins / dec) * 1000) / 10 : 0 };
    })
    .sort((a, b) => b.picked - a.picked)
    .slice(0, 25);

  const moveStats = [...mvAgg.entries()]
    .map(([id, st]) => {
      const dec = st.wins + st.losses;
      return { id, teams: mvTeams.get(id) ?? 0, picked: st.picked, wr: dec ? Math.round((st.wins / dec) * 1000) / 10 : 0 };
    })
    .sort((a, b) => b.picked - a.picked)
    .slice(0, 30);

  const teamStatsMap: Record<string, { w: number; l: number; d: number; wr: number; avgTurns: number; bucket: ArchetypeBucketId; topLead: string; topTrio: [string, string, string] }> = {};
  for (let i = 0; i < total; i++) {
    const t = ALL_RANKED_TEAMS[i];
    const w = teamWins[i];
    const l = teamLosses[i];
    const d = teamDraws[i];
    const dec = w + l;
    const g = dec + d;
    const topLead = topMap(teamLeadCounts[i], 1)[0]?.[0] ?? t.team[0].species;
    const topTrioRaw = topMap(teamTrioCounts[i], 1)[0]?.[0] ?? t.team.slice(0, 3).map((m) => m.species).join('|');
    const trioParts = topTrioRaw.split('|');
    teamStatsMap[t.id] = {
      w,
      l,
      d,
      wr: dec ? Math.round((w / dec) * 1000) / 10 : 50,
      avgTurns: g ? Math.round((teamTurns[i] / g) * 10) / 10 : 0,
      bucket: teamBuckets[i],
      topLead,
      topTrio: [trioParts[0], trioParts[1], trioParts[2]],
    };
  }

  const topBuilds = ALL_RANKED_TEAMS
    .map((t, i) => ({
      id: t.id,
      name: t.name,
      archetype: t.archetype,
      bucket: teamBuckets[i],
      rating: calibratedRatings[i],
      w: teamWins[i],
      l: teamLosses[i],
      wr: teamStatsMap[t.id].wr,
      avgTurns: teamStatsMap[t.id].avgTurns,
      species: t.team.map((m) => m.species),
    }))
    .sort((a, b) => b.rating - a.rating || b.wr - a.wr)
    .slice(0, 20);

  // Print concise executive summary to stdout
  console.log(`\n=== Top 15 Species by Real 3v3 Picks (${allMatches.length.toLocaleString()} AI4 battles / ${(allMatches.length * 6).toLocaleString()} picks) ===`);
  for (const s of speciesStats.slice(0, 15)) {
    console.log(`  ${String(s.picked).padStart(6)}p (${String(s.pickRate).padStart(4)}% pick, ${String(s.leadRate).padStart(4)}% lead) | WR ${String(s.wr).padStart(4)}% | ${String(s.teams).padStart(3)}/${total} | ${s.id.padEnd(15)} (${SPECIES[s.id]?.name})`);
  }
  console.log('\n=== Archetype Meta Share & Win Rates ===');
  for (const a of archStats) {
    console.log(`  ${a.wr.toFixed(1).padStart(5)}% WR | R${a.avgRating} | ${String(a.teams).padStart(3)} teams (${a.share.toFixed(1).padStart(4)}%) | T:${a.avgTurns.toFixed(1)} | ${a.name}`);
  }
  console.log(`\n=== Top 15 Builds Across All ${total} ===`);
  for (const b of topBuilds.slice(0, 15)) {
    console.log(`  R${b.rating} | ${b.wr.toFixed(1).padStart(5)}% (${b.w}W/${b.l}L) | ${b.id.padEnd(32)} ${b.archetype}`);
  }

  const root = process.cwd();
  // Write src/data/rankedRatings.ts
  const ratingLines: string[] = [
    '/**',
    ` * ${total.toLocaleString()} 構築 AI4 大規模リーグ（${allMatches.length.toLocaleString()} 試合・各構築 ${matchesPerTeam} 戦${pairing === 'rr' ? `・完全総当たり×${reps}` : ''}・Bradley-Terry / Elo 推定）による実測キャリブレーションレート。`,
    ` * 分布: ブロンズ(<1450): ${tierCounts.bronze} / シルバー(1450-1540): ${tierCounts.silver} / ゴールド(1550-1640): ${tierCounts.gold} / プラチナ(1650-1790): ${tierCounts.platinum} / マスター(1800+): ${tierCounts.master}`,
    ' */',
    'export const RANKED_EMPIRICAL_RATINGS: Readonly<Record<string, number>> = {',
  ];
  for (let i = 0; i < total; i++) {
    ratingLines.push(`  '${ALL_RANKED_TEAMS[i].id}': ${calibratedRatings[i]},`);
  }
  ratingLines.push('};', '');
  if (writeSrc) fs.writeFileSync(path.join(root, 'src/data/rankedRatings.ts'), ratingLines.join('\n'), 'utf8');

  // Write src/data/rankedSimStats.ts
  const simMeta = {
    totalMatches: allMatches.length,
    matchesPerTeam,
    totalTeams: total,
    totalPicks: allMatches.length * 6,
    uniqueSpecies: speciesStats.length,
    avgTurns: Math.round((totalTurns / allMatches.length) * 10) / 10,
    tierCounts,
    // 再生成（tools/dev/ranked_logs.mjs）が 同じ 組み方で 回せるように 記録する
    pairing,
    reps,
  };

  const statsTs = [
    '/**',
    ` * ${total.toLocaleString()} 構築環境・大規模 AI4 6→3 シミュレーション（${simMeta.totalMatches.toLocaleString()} 試合・各構築 ${simMeta.matchesPerTeam} 戦${pairing === 'rr' ? `・完全総当たり×${reps}` : ''}・延べ ${simMeta.totalPicks.toLocaleString()} 体選出）の実測統計データ。`,
    ' * 生成スクリプト: tools/dev/sim_ranked_500.mts',
    ' */',
    '',
    'export type RankedArchetypeBucketId =',
    "  | 'stan' | 'cycle' | 'offense' | 'antimeta' | 'rain' | 'snow'",
    "  | 'sun_sand' | 'hazard_screens' | 'stall' | 'disrupt_poison' | 'terrain' | 'tr';",
    '',
    'export interface RankedSimMeta {',
    '  totalMatches: number;',
    '  matchesPerTeam: number;',
    '  totalTeams: number;',
    '  totalPicks: number;',
    '  uniqueSpecies: number;',
    '  avgTurns: number;',
    '  tierCounts: { bronze: number; silver: number; gold: number; platinum: number; master: number };',
    "  /** 対戦の 組み方（stride = 50 ストライド×先後 / rr = 完全総当たり）。古い データには 無い（stride） */",
    "  pairing?: 'stride' | 'rr';",
    '  /** rr の 各ペアの 試合数 */',
    '  reps?: number;',
    '}',
    '',
    'export interface RankedSpeciesSimStat {',
    '  id: string;',
    '  teams: number;',
    '  sets: number;',
    '  offered: number;',
    '  picked: number;',
    '  leads: number;',
    '  wins: number;',
    '  losses: number;',
    '  pickRate: number;',
    '  leadRate: number;',
    '  wr: number;',
    '  topItems: [string, number][];',
    '  topAbilities: [string, number][];',
    '  topMoves: [string, number][];',
    '}',
    '',
    'export interface RankedArchetypeSimStat {',
    '  id: RankedArchetypeBucketId;',
    '  name: string;',
    '  short: string;',
    '  teams: number;',
    '  share: number;',
    '  avgRating: number;',
    '  wins: number;',
    '  losses: number;',
    '  wr: number;',
    '  avgTurns: number;',
    '}',
    '',
    'export interface RankedMatchupSimStat {',
    '  a: RankedArchetypeBucketId;',
    '  b: RankedArchetypeBucketId;',
    '  wA: number;',
    '  wB: number;',
    '  n: number;',
    '  wrA: number;',
    '}',
    '',
    'export interface RankedPairSimStat {',
    '  a: string;',
    '  b: string;',
    '  picked: number;',
    '  wins: number;',
    '  wr: number;',
    '}',
    '',
    'export interface RankedUsageSimStat {',
    '  id: string;',
    '  teams: number;',
    '  picked: number;',
    '  wr: number;',
    '}',
    '',
    'export interface RankedTeamSimStat {',
    '  w: number;',
    '  l: number;',
    '  d: number;',
    '  wr: number;',
    '  avgTurns: number;',
    '  bucket: RankedArchetypeBucketId;',
    '  topLead: string;',
    '  topTrio: [string, string, string];',
    '}',
    '',
    'export interface RankedTopBuildStat {',
    '  id: string;',
    '  name: string;',
    '  archetype: string;',
    '  bucket: RankedArchetypeBucketId;',
    '  rating: number;',
    '  w: number;',
    '  l: number;',
    '  wr: number;',
    '  avgTurns: number;',
    '  species: string[];',
    '}',
    '',
    `export const RANKED_SIM_META: RankedSimMeta = ${JSON.stringify(simMeta)};`,
    `export const RANKED_SPECIES_STATS: readonly RankedSpeciesSimStat[] = ${JSON.stringify(speciesStats)};`,
    `export const RANKED_ARCHETYPE_STATS: readonly RankedArchetypeSimStat[] = ${JSON.stringify(archStats)};`,
    `export const RANKED_ARCHETYPE_MATCHUPS: readonly RankedMatchupSimStat[] = ${JSON.stringify(matchupRows)};`,
    `export const RANKED_PAIR_STATS: readonly RankedPairSimStat[] = ${JSON.stringify(pairStats)};`,
    `export const RANKED_TOP_PAIRS_BY_WR: readonly RankedPairSimStat[] = ${JSON.stringify(topPairsByWr)};`,
    `export const RANKED_ITEM_STATS: readonly RankedUsageSimStat[] = ${JSON.stringify(itemStats)};`,
    `export const RANKED_ABILITY_STATS: readonly RankedUsageSimStat[] = ${JSON.stringify(abilityStats)};`,
    `export const RANKED_MOVE_STATS: readonly RankedUsageSimStat[] = ${JSON.stringify(moveStats)};`,
    `export const RANKED_TOP_BUILDS: readonly RankedTopBuildStat[] = ${JSON.stringify(topBuilds)};`,
    `export const RANKED_TEAM_STATS: Readonly<Record<string, RankedTeamSimStat>> = ${JSON.stringify(teamStatsMap)};`,
    '',
  ].join('\n');

  if (writeSrc) {
    fs.writeFileSync(path.join(root, 'src/data/rankedSimStats.ts'), statsTs, 'utf8');
    console.log(`\nWrote src/data/rankedRatings.ts (${total} teams) & src/data/rankedSimStats.ts (${(statsTs.length / 1024).toFixed(1)} KB).`);
  } else {
    console.log('\n--no-write-src: src/data/rankedRatings.ts と rankedSimStats.ts は 上書きしていません。');
  }

  if (logDir) {
    writeLogSummary({
      logDir, logLevel, root, matches: allMatches, buckets: teamBuckets, calibratedRatings,
      teamWins, teamLosses, teamDraws, teamTurns, elapsedSec: (Date.now() - t0) / 1000, pairing, reps,
    });
  }

  // Also print Representative top & Revenge builds for report
  const repIds = new Set([...RANKED_TEAMS, ...RANKED_SAMPLE_PARTIES].map((t) => t.id));
  const repRows = ALL_RANKED_TEAMS
    .map((t, i) => ({ id: t.id, arch: t.archetype, rating: calibratedRatings[i], w: teamWins[i], l: teamLosses[i], wr: teamStatsMap[t.id].wr }))
    .filter((r) => repIds.has(r.id))
    .sort((a, b) => b.rating - a.rating || b.wr - a.wr);
  console.log(`\n=== Representative ${repIds.size} Top 15 (${matchesPerTeam} AI4 games each) ===`);
  for (const r of repRows.slice(0, 15)) {
    console.log(`  R${r.rating} | ${r.wr.toFixed(1).padStart(5)}% (${r.w}W/${r.l}L) | ${r.id.padEnd(32)} ${r.arch}`);
  }
  console.log('\n=== Revenge 8 Representative Builds ===');
  for (const r of repRows.filter((x) => x.id.startsWith('revenge_'))) {
    console.log(`  R${r.rating} | ${r.wr.toFixed(1).padStart(5)}% (${r.w}W/${r.l}L) | ${r.id.padEnd(32)} ${r.arch}`);
  }
}

/** ログ一式（manifest / teams / matches / ratings / README）を 書く */
function writeLogSummary(o: {
  logDir: string;
  logLevel: LogLevel;
  root: string;
  matches: CompactMatch[];
  buckets: ArchetypeBucketId[];
  calibratedRatings: number[];
  teamWins: number[];
  teamLosses: number[];
  teamDraws: number[];
  teamTurns: number[];
  elapsedSec: number;
  pairing: Pairing;
  reps: number;
}): void {
  const { logDir, matches } = o;
  const csvCell = (v: unknown): string => {
    const str = String(v ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = (rows: unknown[][]): string => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
  const git = (cmd: string): string | null => {
    try { return execSync(cmd, { cwd: o.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
  };
  const bucketName = new Map(BUCKET_META.map((b) => [b.id, b.name]));

  // teams.json
  const teams = ALL_RANKED_TEAMS.map((t, i) => ({
    idx: i, id: t.id, name: t.name, archetype: t.archetype, bucket: o.buckets[i], listedRating: t.rating,
    team: t.team.map((m) => ({ species: m.species, name: SPECIES[m.species]?.name ?? m.species, ability: m.ability, item: m.item, nature: m.nature, ev: m.ev, moves: [...m.moves] })),
  }));
  fs.writeFileSync(path.join(logDir, 'teams.json'), JSON.stringify(teams, null, 1), 'utf8');

  // matches.csv（試合番号順）
  const midOf = (m: CompactMatch): number | null => m.mid ?? (m.stride != null ? matchIdOf(m.a, m.stride) : null);
  const sorted = matches; // 呼び出し側で 試合番号順に ならべ済み
  const sp = (team: number, k: number) => ALL_RANKED_TEAMS[team].team[k]?.species ?? '';
  // 大きく なるので 5 万行ずつ 書く
  const matchesCsv = path.join(logDir, 'matches.csv');
  let matchRows: unknown[][] = [[
    'match_id', 'a_idx', 'a_id', 'b_idx', 'b_id', 'winner', 'score_a', 'turns', 'left_a', 'left_b',
    'a_lead', 'a_back1', 'a_back2', 'b_lead', 'b_back1', 'b_back2', 'seed',
  ]];
  fs.writeFileSync(matchesCsv, '');
  for (const m of sorted) {
    matchRows.push([
      midOf(m) ?? '',
      m.a, ALL_RANKED_TEAMS[m.a].id, m.b, ALL_RANKED_TEAMS[m.b].id,
      m.scoreA === 1 ? 'A' : m.scoreA === 0 ? 'B' : 'draw', m.scoreA, m.turns, m.left?.[0] ?? '', m.left?.[1] ?? '',
      sp(m.a, m.pickA[0]), sp(m.a, m.pickA[1]), sp(m.a, m.pickA[2]),
      sp(m.b, m.pickB[0]), sp(m.b, m.pickB[1]), sp(m.b, m.pickB[2]),
      m.seed ?? '',
    ]);
    if (matchRows.length >= 50000) { fs.appendFileSync(matchesCsv, csv(matchRows)); matchRows = []; }
  }
  if (matchRows.length) fs.appendFileSync(matchesCsv, csv(matchRows));

  // ratings.csv（実測レート順）
  const ratingRows: unknown[][] = [['rank', 'idx', 'id', 'name', 'bucket', 'bucket_name', 'games', 'wins', 'losses', 'draws', 'win_rate_pct', 'avg_turns', 'calibrated_rating', 'listed_rating']];
  const order = ALL_RANKED_TEAMS.map((_, i) => i).sort((x, y) => o.calibratedRatings[y] - o.calibratedRatings[x] || x - y);
  order.forEach((i, r) => {
    const g = o.teamWins[i] + o.teamLosses[i] + o.teamDraws[i];
    const t = ALL_RANKED_TEAMS[i];
    ratingRows.push([
      r + 1, i, t.id, t.name, o.buckets[i], bucketName.get(o.buckets[i]), g, o.teamWins[i], o.teamLosses[i], o.teamDraws[i],
      g ? ((100 * (o.teamWins[i] + 0.5 * o.teamDraws[i])) / g).toFixed(1) : '', g ? (o.teamTurns[i] / g).toFixed(2) : '',
      o.calibratedRatings[i], t.rating,
    ]);
  });
  fs.writeFileSync(path.join(logDir, 'ratings.csv'), csv(ratingRows), 'utf8');

  const battleDir = path.join(logDir, 'battles');
  const battleFiles = fs.existsSync(battleDir) ? fs.readdirSync(battleDir).filter((f) => f.endsWith('.jsonl.gz')).sort() : [];
  const winsA = matches.filter((m) => m.scoreA === 1).length;
  const draws = matches.filter((m) => m.scoreA === 0.5).length;
  const manifest = {
    generatedAt: new Date().toISOString(),
    generator: 'tools/dev/sim_ranked_500.mts',
    git: {
      commit: git('git rev-parse HEAD'),
      branch: git('git rev-parse --abbrev-ref HEAD'),
      dirty: (git('git status --porcelain') ?? '') !== '',
    },
    settings: {
      format: '6→3 single', level: 50, aiLevelA: 4, aiLevelB: 4, maxTurns: 60, pairing: o.pairing, reps: o.reps, strides: o.pairing === 'stride' ? STRIDES.length : null,
      selectionRating: 1880, logLevel: o.logLevel,
    },
    counts: {
      teams: ALL_RANKED_TEAMS.length, matches: matches.length, winsA, winsB: matches.length - winsA - draws, draws,
      avgTurns: +(matches.reduce((acc, m) => acc + m.turns, 0) / Math.max(1, matches.length)).toFixed(2),
    },
    elapsedSec: +o.elapsedSec.toFixed(1),
    files: {
      'teams.json': 'teams', 'matches.csv': 'per-match results', 'ratings.csv': 'per-team results & ratings',
      battles: battleFiles.map((f) => `battles/${f}`),
    },
  };
  fs.writeFileSync(path.join(logDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  fs.writeFileSync(path.join(logDir, 'README.md'), logReadme(), 'utf8');
  console.log(`\nWrote battle logs to ${logDir}: ${matches.length} matches, ${battleFiles.length} detail files.`);
}

/** 関数宣言は 巻き上げられるので、上の 処理（モジュール 読み込み中に 走る）からも 呼べる */
function logReadme(): string {
  return `# レート戦 個別対戦ログ（tools/dev/sim_ranked_500.mts が 生成）

1,200 構築 × 各 100 戦（50 ストライド × 先後）＝ 60,000 試合の AI4 対 AI4 シングル 6→3 対戦。
シード・AI・構築データが 同じなら 決定的に 再現される。

## ファイル

| ファイル | 中身 |
|---|---|
| manifest.json | 生成日時・git コミット（dirty なら 未コミットの 変更あり）・設定・件数 |
| teams.json | 構築インデックス（idx）→ id・名前・アーキタイプ・分類（bucket）・6体の 型 |
| matches.csv | 1 試合 1 行。winner は A / B / draw、left_* は 終了時の 残り体数、a_lead/a_back* は 選出 3 体（先発→控え）、seed は 再現用 |
| ratings.csv | 構築ごとの 勝敗・勝率・平均ターン・実測レート（calibrated_rating）・登録レート（listed_rating） |
| battles/*.jsonl.gz | 1 試合 1 行の 詳細ログ（gzip の JSON Lines）。ファイル名は 担当した 構築 A の idx 範囲 |

## battles の 1 行

\`\`\`
{ matchId, seed, winner, turns, left: [A残, B残],
  a: { idx, id, name, picks: [{ species, name, ability, item, nature, ev, moves }] x3 },
  b: { ...同じ },
  steps: [{ turn, msgs: [実況文...], ev: [イベント...] }] }
\`\`\`

- steps は 入力 1 回（行動・交代）ごと。turn は その 処理の あとの ターン数（0 は 対戦開始時）。
- msgs は ゲーム画面と 同じ 実況文。A の 側が「みかた」、B の 側が「あいての」と 表示される。
- ev（text レベル）は 配列: ['use', side, 技id] / ['hit', side, 相性倍率, 急所] / ['hp', side, 残りHP] /
  ['send', side, 種族id, HP, 最大HP] / ['faint', side] / ['status', side, 状態] / ['boost', side, 能力, 段階] /
  ['weather', 天気] / ['terrain', フィールド] / ['end', 結果]。side は 0 = A、1 = B。
- full レベルでは ev は エンジンの BattleEvent そのもの。

## 読み方の 例

\`\`\`sh
# 試合番号 12345 の 実況を 読む
zcat battles/*.jsonl.gz | jq -c 'select(.matchId == 12345)' | jq -r '.steps[] | "[T\\(.turn)] " + (.msgs | join(" / "))'
# ある 構築が A 側で 負けた 試合を 数える（B 側は $5 と $6 == "A"）
awk -F, '$3 == "stan_royal" && $6 == "B"' matches.csv | wc -l
\`\`\`
`;
}
