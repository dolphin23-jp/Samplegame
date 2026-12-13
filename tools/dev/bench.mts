/**
 * ボスの 勝率を はかる（バランス調整用）。物語の その時点で ありそうな プレイヤーの チームを つくって、
 * AI どうしで 何度も 戦わせる（src/battle/engine/sim.ts）。
 *
 * - レベル: level_curve.mts の 先頭（最初の 1 匹）と 控え（ほか）の 列。控えの 列は「いちども 戦わず 経験値を
 *   わけて もらうだけ」の 下限なので、2 匹めだけ 先頭と 控えの あいだ（よく いれかえて 戦わせる 子）に する
 * - 種族: それまでに 通った 場所の 出現表から（level_curve の PLAN の W:）。強い ものを えらびがちな「ふつうに うまい」人
 * - 技: レベルで おぼえる 技（movesAtLevel）。努力値は それまでに 倒した 数から おおまかに
 * - 道具: 回復の くすりを すこし。持ち物は 2 つめの 場所から（heldFor）。プレイヤーの 側の AI は レベル 2
 *
 *   npx tsx tools/dev/bench.mts                 （1 ボス 200 戦）
 *   N=60 ONLY=leader_ npx tsx tools/dev/bench.mts
 *   DIFF=normal npx tsx tools/dev/bench.mts     （むずかしさ ふつう／しんげき extreme）
 *   SHIFT=leader_hayate:-2,rival3_:-1 npx tsx tools/dev/bench.mts  （ためしに 相手の レベルを ずらす。id の 先頭で えらぶ）
 *   EXTRA=trial1_2 ONLY=trial1_ SHOW=3 npx tsx tools/dev/bench.mts    （ほかの トレーナーも はかる・チームを 3 つ 見せる）
 *   AIA=3 AIB=2 npx tsx tools/dev/bench.mts     （AI の レベルを かえて くらべる。A: プレイヤー、B: 相手）
 *   DOUBLES=1 ONLY=_pair npx tsx tools/dev/bench.mts  （ダブルの 2 人組も はかる。format: 'double' の トレーナーは 2 対 2 で 戦う）
 *   TIER=3 ONLY=leader_ npx tsx tools/dev/bench.mts    （証の 数で かわる 相手を 段 3 で はかる。下を 見よ）
 *
 * TIER=n（証の 数 n。docs/v2/FEATURES.md §11）: 相手は 証が n こ の ときの 段（TrainerDef.tiers の n 以下で いちばん 大きい 段。
 *   段が 無ければ party）。プレイヤーの チームも「証を n こ もって つぎの ボスに いどむ ころ」の もの
 *   （PLAN で 試練の主を n 人 たおした あとの 最初の ボスの まえの レベルと 出現表。8 こ いじょうは クリアの あと）。
 *   どの 段を つかったかは 行の さいごに 出す（段なし = party）。SHIFT も 段の 手持ちに かかる。
 *
 * めやす（むずかしい）: 序盤 45〜65%、終盤 30〜55%。
 */
import { TRAINERS } from '../../src/world/trainers/index';
import { ALL_MAPS } from '../../src/world/maps/index';
import { SPECIES } from '../../src/data/species';
import { movesAtLevel } from '../../src/data/learnsets';
import { createMonster, type Monster } from '../../src/game/monster';
import { simulateBattle } from '../../src/battle/engine/sim';
import { buildTrainerParty, pickTier } from '../../src/battle/party';
import { trainerBattleOpts, type Difficulty } from '../../src/game/difficulty';
import { STARTERS } from '../../src/world/story';
import type { SpeciesData, TypeId } from '../../src/data/schema';
import type { TrainerDef } from '../../src/world/types';
import { PLAN, runCurve } from './level_curve.mts';

const N = Number(process.env.N ?? 200);
const ONLY = process.env.ONLY ?? '';
const DIFF = (process.env.DIFF ?? 'hard') as Difficulty;
const SEED = Number(process.env.SEED ?? 1);
/** さいしょの いくつかの チームを 表示する */
const SHOW = Number(process.env.SHOW ?? 0);
/** 1 つの チームで 何戦 するか（チームは N / これ 通り） */
const PER_TEAM = 5;
/** ためしに ずらす レベル（id の 先頭 → ずれ） */
const SHIFT: [string, number][] = (process.env.SHIFT ?? '').split(',').filter(Boolean).map((x) => {
  const [k, v] = x.split(':');
  return [k, Number(v)];
});
const shiftOf = (id: string) => SHIFT.filter(([k]) => id.startsWith(k)).reduce((a, [, v]) => a + v, 0);
/** 証の 数（TIER=n。省略なら 段を つかわず、ボスごとの 時点で はかる） */
const TIER = process.env.TIER === undefined || process.env.TIER === '' ? null : Number(process.env.TIER);
if (TIER !== null && !(Number.isInteger(TIER) && TIER >= 0)) throw new Error(`TIER は 0 いじょうの 整数: ${process.env.TIER}`);

/** 手持ち（party と すべての 段）の レベルを ずらす */
function shiftTrainer(tr: TrainerDef, sh: number): TrainerDef {
  const up = (list: TrainerDef['party']) => list.map((x) => ({ ...x, level: x.level + sh }));
  return { ...tr, party: up(tr.party), ...(tr.tiers ? { tiers: Object.fromEntries(Object.entries(tr.tiers).map(([k, v]) => [k, up(v)])) } : {}) };
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const maps = Object.fromEntries(ALL_MAPS.map((m) => [m.id, m]));
const bst = (s: SpeciesData) => s.base.reduce((a, b) => a + b, 0);

/** そのレベルで なれる いちばん 先の 姿（石は 25 から、なつきなどは 20 から） */
function evolveTo(id: string, lv: number): string {
  let cur = SPECIES[id];
  for (let guard = 0; guard < 4; guard++) {
    const ok = (cur.evo ?? []).filter((e) => ('level' in e ? lv >= e.level : 'item' in e ? lv >= 25 : lv >= 20));
    if (!ok.length) break;
    cur = SPECIES[ok[0].to];
  }
  return cur.id;
}

/** ボス（と うでききトレーナー）の 前に 手に はいる 種族と、それまでに 倒した 数 */
function poolsByStep(): Record<string, { pool: string[]; kos: number; areas: number }> {
  const out: Record<string, { pool: string[]; kos: number; areas: number }> = {};
  const pool = new Set<string>();
  let kos = 0, areas = 0;
  for (const step of PLAN) {
    if (step.startsWith('W:')) {
      const e = maps[step.slice(2)]?.encounters ?? {};
      for (const t of Object.values(e)) for (const x of t ?? []) pool.add(x.species);
      kos += 10;
      areas++;
      continue;
    }
    const id = step.replace(/^!/, '');
    out[id] = { pool: [...pool], kos, areas };
    kos += TRAINERS[id]?.party.length ?? 0;
  }
  return out;
}

/** 努力値（倒した 数 × 1.5 を でたらめに ふりわけ。上限 510） */
function randomEvs(total: number, rng: () => number): Monster['evs'] {
  const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
  const w = keys.map(() => rng() + 0.2);
  const sum = w.reduce((a, b) => a + b, 0);
  const evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  keys.forEach((k, i) => { evs[k] = Math.min(252, Math.floor((total * w[i]) / sum)); });
  return evs;
}

/**
 * 持たせる 道具。はじめは なし、2 つめの 場所から ひとくちのみ、もちもの屋（ミナト）から あとは
 * きのみ・タイプの おまもり・バンドか めがね・いやしのこけ から でたらめに
 */
function heldFor(sp: string, areas: number, rng: () => number): string | undefined {
  if (areas < 2) return undefined;
  if (areas < 7) return 'bite_berry';
  const s = SPECIES[sp];
  const phys = s.base[1] >= s.base[3];
  const opts = ['full_berry', `charm_${s.types[0]}`, phys ? 'power_band' : 'wise_glasses', 'moss'];
  return opts[Math.floor(rng() * opts.length)];
}

/** プレイヤーの チーム（最初の 1 匹 ＋ 出現表の 強めの 種族。タイプが かぶらないように） */
function makeTeam(starter: string, pool: string[], size: number, lead: number, bench: number, kos: number, areas: number, rng: () => number): Monster[] {
  const evTotal = Math.min(510, Math.round(kos * 1.5));
  const mk = (sp: string, lv: number) => {
    const m = createMonster(sp, lv, { rng, shinyChance: 0, moves: movesAtLevel(SPECIES[sp], lv), item: heldFor(sp, areas, rng) });
    m.evs = randomEvs(evTotal, rng);
    return m;
  };
  const team = [mk(evolveTo(starter, lead), lead)];
  const used = new Set<TypeId>(SPECIES[team[0].species].types);
  const cands = [...new Set(pool.map((p) => evolveTo(p, bench)))]
    .filter((p) => SPECIES[p].rarity !== 'special')
    .sort((a, b) => bst(SPECIES[b]) - bst(SPECIES[a]));
  // 強い ほう 12 しゅ から でたらめに（タイプが かぶる ものは あとまわし）
  const top = cands.slice(0, 12);
  while (team.length < size && top.length) {
    const fresh = top.filter((p) => !SPECIES[p].types.some((t) => used.has(t)));
    const from = fresh.length ? fresh : top;
    const pick = from[Math.floor(rng() * from.length)];
    top.splice(top.indexOf(pick), 1);
    // 2 匹めは 先頭と 控えの あいだ（ほかは 控えの 列）
    const lv = team.length === 1 ? Math.round((lead + bench) / 2) : bench;
    team.push(mk(evolveTo(pick, lv), lv));
    for (const t of SPECIES[pick].types) used.add(t);
  }
  return team;
}

/** 回復の くすり（すこし） */
function bagFor(lv: number): string[] {
  if (lv < 25) return ['drop_m', 'drop_m'];
  if (lv < 45) return ['drop_l', 'drop_l', 'drop_m'];
  if (lv < 65) return ['drop_max', 'drop_l', 'drop_l'];
  return ['drop_max', 'drop_max', 'drop_all'];
}

/** 2 戦目からの ライバルは 主人公の 最初の 1 匹で きまる（_a: くさ、_b: ほのお、_c: みず） */
function starterFor(tr: TrainerDef, rng: () => number): string {
  const m = tr.id.match(/^rival\d_([abc])$/);
  if (m) return STARTERS['abc'.indexOf(m[1])];
  return STARTERS[Math.floor(rng() * 3)];
}

const BOSSES = [
  ...PLAN.filter((s) => s.startsWith('!')).map((s) => s.slice(1)),
  'r4_ace', 'sr6_ace', 'yukimi_ace', 'sea7_ace', 'ruins_ace',
  // ライバルの ほかの 2 つ
  'rival2_b', 'rival2_c', 'rival3_b', 'rival3_c', 'rival4_b', 'rival4_c',
  // ダブルの 2 人組（DOUBLES=1）
  ...(process.env.DOUBLES ? Object.values(TRAINERS).filter((t) => t.format === 'double' && !PLAN.includes(`!${t.id}`)).map((t) => t.id) : []),
  // ほかに はかりたい もの（EXTRA=trial1_2,route3_1）
  ...(process.env.EXTRA ?? '').split(',').filter(Boolean),
];
/** クリアの あと（控えは さいごの 先頭の レベルまで きたえた として） */
const POST = ['rival5_a', 'rival5_b', 'rival5_c', 'elite_hyoka_2', 'elite_gouki_2', 'elite_yami_2', 'elite_hime_2', 'champion_sorane_2'];

/**
 * 証を n こ もって つぎの ボスに いどむ ころ: PLAN で 試練の主（leader_）を n 人 たおした あとの、さいしょの ボスの id
 * （そこまで いかない n は null = クリアの あと）
 */
function pointForBadges(n: number): string | null {
  let leaders = 0;
  for (const step of PLAN) {
    if (!step.startsWith('!')) continue;
    const id = step.slice(1);
    if (leaders >= n) return id;
    if (id.startsWith('leader_')) leaders++;
  }
  return null;
}

const curve = runCurve();
const pools = poolsByStep();
const order = PLAN.map((s) => s.replace(/^[!]/, ''));
const rows: string[] = [];
const tierPoint = TIER === null ? undefined : pointForBadges(TIER);
if (TIER !== null) console.log(`段 TIER=${TIER}: チームは ${tierPoint ? `${tierPoint} の まえ` : 'クリアの あと'} の ころ`);
const head = `${'ボス'.padEnd(18)} エース 控え 先頭 数  勝率   のこり${TIER !== null ? '  段' : ''}`;
console.log(head);
for (const id of [...BOSSES.sort((a, b) => order.indexOf(a.replace(/_[bc]$/, '_a')) - order.indexOf(b.replace(/_[bc]$/, '_a'))), ...POST]) {
  if (ONLY && !id.startsWith(ONLY) && !id.includes(ONLY)) continue;
  const tr = TRAINERS[id];
  if (!tr) continue;
  // TIER=n: どの 相手も 証 n この ころの チームで はかる
  const key = tierPoint !== undefined ? tierPoint ?? 'champion_sorane' : id.replace(/^(rival\d)_[bc]$/, '$1_a');
  const post = tierPoint !== undefined ? tierPoint === null : POST.includes(id);
  const c = post ? { lead: curve.lead, bench: curve.lead - 2 } : curve.before[key];
  const p = post ? pools['champion_sorane'] : pools[key];
  if (!c || !p) { console.log(`?? ${id}`); continue; }
  const size = Math.min(6, 1 + 2 * p.areas);
  const rng = mulberry(SEED * 7919 + id.length * 131 + id.charCodeAt(0));
  const sh = shiftOf(id);
  const enemy = buildTrainerParty(sh ? shiftTrainer(tr, sh) : tr, DIFF, TIER ?? 0);
  const tierLabel = TIER === null ? '' : `  ${pickTier(tr.tiers, TIER) ?? '段なし'}`;
  const opts = trainerBattleOpts(tr, DIFF, { battleStyle: 'set' });
  let win = 0, left = 0, team: Monster[] = [];
  for (let i = 0; i < N; i++) {
    if (i % PER_TEAM === 0) {
      team = makeTeam(starterFor(tr, rng), p.pool, size, c.lead, c.bench, post ? 999 : p.kos, p.areas, rng);
      if (SHOW && i < SHOW * PER_TEAM) console.log('   ', team.map((m) => `${m.species}:${m.level}`).join(' '));
    }
    const r = simulateBattle(team, enemy, {
      levelA: Number(process.env.AIA ?? 2), levelB: Number(process.env.AIB ?? opts.aiLevel), rng, itemsA: opts.noItems ? [] : bagFor(c.bench), itemsB: tr.items, battle: { expShare: false, format: tr.format },
    });
    if (r.winner === 0) { win++; left += r.left[0]; }
  }
  const ace = Math.max(...enemy.map((m) => m.level));
  const line = `${id.padEnd(18)} ${String(ace).padStart(4)} ${String(c.bench).padStart(4)} ${String(c.lead).padStart(4)} ${size}  ${((win / N) * 100).toFixed(0).padStart(4)}%  ${win ? (left / win).toFixed(1) : '-'}${tierLabel}`;
  rows.push(line);
  console.log(line);
}
