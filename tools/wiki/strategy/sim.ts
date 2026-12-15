/**
 * 攻略ページの シミュレーション（おもい ので ビルドでは まわさず、npm run wiki:sim で tools/wiki/strategy/simcache.json に のこす）。
 *
 * 1. 型の えらびかた: 最終進化ごとに きまりで つくった 型の 候補（species.ts の ruleBuilds）を、やかたの ランク 3〜5 の
 *    あいて 40 ぴきと 1 たい 1 で 3 かいずつ たたかわせ、かちが いちばん おおい 型を「しせつ むけ」に する。
 * 2. ルールごとの つよさ（ティア）: その ルールで だせる 種族の「しせつ むけ」の 型で、でたらめな 3 たい 3 を たくさん。
 *    でた かいすうと かった かいすう から かちの わりあいと そのぶれ（95% の はば）を だす。
 * 3. おすすめ チーム: つよい 種族から あいしょうの よい 3 びきを くみ、でたらめな あいてチームと 800 かい。
 * 4. ものがたり: ステージごとの おすすめ パーティー（stages.ts）を その ころの レベルで ボスと 40 かいずつ。
 *
 * どれも シードつきの 乱数なので おなじ データなら おなじ 結果に なる。データが かわったかは inputHash で しらべる
 * （tests/wikiSimCache.test.ts が おちたら npm run wiki:sim を まわす）。
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ABILITIES } from '../../../src/data/abilities';
import { EV_SPREADS, FACILITY_SETS, type FacilitySet } from '../../../src/data/facility';
import { ITEMS } from '../../../src/data/items';
import { MOVES } from '../../../src/data/moves';
import { ALL_SPECIES_LIST, SPECIES } from '../../../src/data/species';
import { trainerBattleOpts } from '../../../src/game/difficulty';
import { rulesFor, type FacilityRuleset } from '../../../src/game/facility';
import { TRAINERS } from '../../../src/world/trainers/index';
import { bst, eff } from './data';
import { learnable } from './moves';
import { buildScore, FINALS, KIND_NAME, ruleBuilds, type Build } from './species';
import type { analyzeStory, Fighter } from './stages';
import { hashStr, type Job, type JobResult, type MonSpec } from './simwork';

export const RULESETS: FacilityRuleset[] = ['open', 'mihate', 'standard', 'ubers'];
const DUEL_SEEDS = 3;
const GAUNTLET = 40;
const META_N = 24000;
const META_SPLIT = 24;
const TEAM_N = 800;
const BOSS_N = 40;

export const SETTINGS = { DUEL_SEEDS, GAUNTLET, META_N, TEAM_N, BOSS_N, level: 50 };

export function specOf(b: Pick<FacilitySet, 'species' | 'ability' | 'item' | 'nature' | 'ev' | 'moves'>, level = 50): MonSpec {
  return { sp: b.species, level, ability: b.ability, item: b.item || null, nature: b.nature, evs: { ...EV_SPREADS[b.ev] } as Record<string, number>, moves: [...b.moves] };
}
export const fighterSpec = (f: Fighter): MonSpec => ({ sp: f.sp, level: f.level, ability: f.ability, item: f.item, nature: f.nature, evs: f.evs, moves: f.moves });
export const buildKey = (b: Pick<Build, 'species' | 'ability' | 'item' | 'nature' | 'ev' | 'moves'>) => `${b.species}|${b.ability}|${b.item}|${b.nature}|${b.ev}|${b.moves.join(',')}`;

/** シミュで くらべる 型の 候補（しゅるいごとに いちばん よい 特性の もの ＋ 2 ばんめ。6 つまで） */
export function simCandidates(sp: string): Build[] {
  const all = ruleBuilds(SPECIES[sp]).map((b) => ({ b, v: buildScore(b) })).sort((a, z) => z.v - a.v);
  const out: Build[] = [];
  for (const k of Object.keys(KIND_NAME) as Build['kind'][]) { const x = all.find((y) => y.b.kind === k); if (x) out.push(x.b); }
  for (const x of all) { if (out.length >= 6) break; if (!out.includes(x.b)) out.push(x.b); }
  return out.slice(0, 6);
}

/** 1 たい 1 の あいて（やかたの ランク 3〜5 から タイプが ちらばる ように 40） */
export function gauntlet(): MonSpec[] {
  const pool = FACILITY_SETS.filter((s) => s.tier >= 3).sort((a, b) => hashStr(a.species + a.item) - hashStr(b.species + b.item));
  const out: FacilitySet[] = [];
  const seen = new Set<string>();
  for (const s of pool) { if (out.length >= GAUNTLET) break; if (!seen.has(s.species)) { seen.add(s.species); out.push(s); } }
  return out.map((s) => specOf(s));
}

/** ルールで だせる 最終進化 */
export function eligible(rs: FacilityRuleset): string[] {
  const r = rulesFor('single', rs);
  return FINALS.filter((s) => !r.banned.includes(s.id) && (!r.allowed || r.allowed.has(s.id)) && (r.maxBst === undefined || bst(s) <= r.maxBst)).map((s) => s.id);
}

// ------------------------------------------------------------ しごとの 計画
type Story = ReturnType<typeof analyzeStory>;

function bagFor(lv: number): string[] {
  if (lv < 25) return ['drop_m', 'drop_m'];
  if (lv < 45) return ['drop_l', 'drop_l', 'drop_m'];
  if (lv < 65) return ['drop_max', 'drop_l', 'drop_l'];
  return ['drop_max', 'drop_max', 'drop_l'];
}

export function storyJobs(story: Story): Job[] {
  const jobs: Job[] = [];
  const bossBy = new Map(story.bosses.map((b) => [b.id, b]));
  for (const p of story.simPlan) {
    const tr = TRAINERS[p.boss];
    const b = bossBy.get(p.boss);
    if (!tr || !b) continue;
    const opts = trainerBattleOpts(tr, 'hard', { battleStyle: 'set' }, p.boss.startsWith('mh_') ? 'mihate' : 'soratsugi');
    jobs.push({
      k: 'boss', id: `story:${p.party.key}>${p.boss}`, party: p.fighters.map(fighterSpec),
      enemy: b.team.map((m) => ({ sp: m.sp, level: m.level, ability: m.ability, item: m.item, nature: m.nature, evs: m.evs, moves: m.moves })),
      aiB: (opts.aiLevel ?? 1) as 0 | 1 | 2 | 3, itemsA: bagFor(p.level), itemsB: tr.items ?? [], double: tr.format === 'double', n: BOSS_N, seed: hashStr(p.party.key + p.boss),
    });
  }
  return jobs;
}

export function phase1(story: Story): Job[] {
  const g = gauntlet();
  const jobs: Job[] = [];
  for (const s of FINALS) for (const b of simCandidates(s.id)) jobs.push({ k: 'duel', id: `build:${buildKey(b)}`, a: specOf(b), opps: g, seeds: DUEL_SEEDS });
  return [...jobs, ...storyJobs(story)];
}

/** 型の 結果から 種族ごとの いちばん よい 型 */
export function bestBuilds(res: Map<string, JobResult>) {
  const out: Record<string, { set: Build; w: number; n: number; alt: { set: Build; w: number; n: number }[] }> = {};
  for (const s of FINALS) {
    const rows = simCandidates(s.id).map((b) => {
      const r = res.get(`build:${buildKey(b)}`) as Extract<JobResult, { k: 'duel' }> | undefined;
      const n = r ? r.w + r.l + r.d : 0;
      return { set: b, w: r ? r.w + r.d / 2 : 0, n };
    }).sort((a, b) => b.w / Math.max(1, b.n) - a.w / Math.max(1, a.n) || buildScore(b.set) - buildScore(a.set));
    if (!rows.length) continue;
    out[s.id] = { ...rows[0], alt: rows.slice(1) };
  }
  return out;
}

export function phase2(best: ReturnType<typeof bestBuilds>): Job[] {
  const jobs: Job[] = [];
  for (const rs of RULESETS) {
    const pool = eligible(rs).filter((id) => best[id]).map((id) => specOf(best[id].set));
    for (let k = 0; k < META_SPLIT; k++) jobs.push({ k: 'meta', id: `meta:${rs}:${k}`, pool, n: Math.ceil(META_N / META_SPLIT), seed: hashStr(`${rs}:${k}`), size: 3 });
  }
  // レンタルバトル: やかたの くみあわせ（ランク 2 いじょう）
  const rental = FACILITY_SETS.filter((s) => s.tier >= 2).map((s) => specOf(s));
  for (let k = 0; k < META_SPLIT; k++) jobs.push({ k: 'meta', id: `meta:factory:${k}`, pool: rental, n: Math.ceil(META_N / META_SPLIT), seed: hashStr(`factory:${k}`), size: 3 });
  return jobs;
}

export function metaOf(res: Map<string, JobResult>, best: ReturnType<typeof bestBuilds>) {
  const out: Record<string, { n: number; mons: Record<string, [number, number]> }> = {};
  for (const rs of [...RULESETS, 'factory' as const]) {
    const ids = rs === 'factory' ? FACILITY_SETS.filter((s) => s.tier >= 2).map((s, i) => `${s.species}#${i}`) : eligible(rs).filter((id) => best[id]);
    const w = ids.map(() => 0), g = ids.map(() => 0);
    let n = 0;
    for (let k = 0; k < META_SPLIT; k++) {
      const r = res.get(`meta:${rs}:${k}`) as Extract<JobResult, { k: 'meta' }> | undefined;
      if (!r) continue;
      r.w.forEach((x, i) => { w[i] += x; }); r.g.forEach((x, i) => { g[i] += x; });
      n += Math.ceil(META_N / META_SPLIT);
    }
    out[rs] = { n, mons: Object.fromEntries(ids.map((id, i) => [id, [w[i], g[i]] as [number, number]])) };
  }
  return out;
}

/** あいしょう: a の 弱点を b が うける・b の 弱点を a が うける */
export function synergy(a: string, b: string): number {
  const A = SPECIES[a].types, B = SPECIES[b].types;
  let v = 0;
  for (const t of Object.keys(TYPE_SET)) {
    const ea = eff(t, A), eb = eff(t, B);
    if (ea > 1 && eb < 1) v += 1;
    if (eb > 1 && ea < 1) v += 1;
    if (ea > 1 && eb > 1) v -= 1.2;
  }
  return v;
}
const TYPE_SET: Record<string, 1> = Object.fromEntries(['normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'].map((t) => [t, 1]));

/** おすすめ チームの 候補（つよい 種族 ＋ あいしょう） */
export function teamCandidates(rs: FacilityRuleset, meta: ReturnType<typeof metaOf>): string[][] {
  const m = meta[rs]?.mons ?? {};
  const wr = (id: string) => (m[id]?.[1] ? m[id][0] / m[id][1] : 0);
  const top = Object.keys(m).sort((a, b) => wr(b) - wr(a)).slice(0, 18);
  const teams: string[][] = [];
  const key = (t: string[]) => [...t].sort().join(',');
  const seen = new Set<string>();
  for (const anchor of top.slice(0, 12)) {
    const t = [anchor];
    while (t.length < 3) {
      let best = '', bv = -Infinity;
      for (const c of top) {
        if (t.includes(c)) continue;
        const v = wr(c) * 12 + t.reduce((a, x) => a + synergy(x, c), 0) * 0.6;
        if (v > bv) { bv = v; best = c; }
      }
      if (!best) break;
      t.push(best);
    }
    if (t.length === 3 && !seen.has(key(t))) { seen.add(key(t)); teams.push(t); }
  }
  // いちばん つよい 3 びき そのまま
  const raw = top.slice(0, 3);
  if (raw.length === 3 && !seen.has(key(raw))) teams.push(raw);
  return teams.slice(0, 14);
}

/**
 * チームの 型: しせつは おなじ 持ち物を 2 つ もてない ので、かぶったら つぎに よい 型（ちがう 持ち物）に する
 */
export function teamSets(members: string[], best: ReturnType<typeof bestBuilds>): Build[] {
  const used = new Set<string>();
  return members.map((id) => {
    const opts = [best[id], ...best[id].alt].sort((a, b) => b.w / Math.max(1, b.n) - a.w / Math.max(1, a.n));
    const pick = opts.find((o) => !used.has(o.set.item))?.set ?? best[id].set;
    used.add(pick.item);
    return pick;
  });
}

export function phase3(best: ReturnType<typeof bestBuilds>, meta: ReturnType<typeof metaOf>): Job[] {
  const jobs: Job[] = [];
  for (const rs of RULESETS) {
    const pool = eligible(rs).filter((id) => best[id]).map((id) => specOf(best[id].set));
    for (const t of teamCandidates(rs, meta)) {
      jobs.push({ k: 'team', id: `team:${rs}:${t.join(',')}`, team: teamSets(t, best).map((b) => specOf(b)), pool, n: TEAM_N, seed: hashStr(`${rs}:${t.join(',')}`) });
    }
  }
  return jobs;
}

// ------------------------------------------------------------ かわったか（入力の ハッシュ）
// エンジンの ソースは いれない（コメントや 整理で まいかい ふるく なるのを さける。たたかいの 中身の 変更は
// 種族・技・特性・持ち物・トレーナーの データで ほぼ つかまる）。この 分析の ソースは いれる
const SRC = ['tools/wiki/strategy/moves.ts', 'tools/wiki/strategy/species.ts', 'tools/wiki/strategy/stages.ts', 'tools/wiki/strategy/sim.ts', 'tools/wiki/strategy/simwork.ts'];

function srcText(root: string): string {
  const out: string[] = [];
  for (const p of SRC) {
    const abs = path.join(root, p);
    if (fs.existsSync(abs)) out.push(`${p}\n${fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n')}`);
  }
  return out.join('\n');
}

/**
 * シミュの 入力の ハッシュ: 1 だんめの しごと（型の 候補・あいて・ものがたりの パーティーと ボス）と、
 * 種族・技・特性・持ち物・やかたの くみあわせ・この 分析の ソース。どれかが かわれば ちがう 値に なる
 */
export function inputHash(root: string, story: Story): string {
  const h = createHash('sha256');
  const data = {
    species: ALL_SPECIES_LIST.map((s) => [s.id, s.types, s.base, s.abilities, s.hidden ?? null, s.evo ?? null, [...learnable(s).keys()]]),
    moves: MOVES, abilities: Object.keys(ABILITIES), items: Object.values(ITEMS).filter((i) => i.held).map((i) => [i.id, i.held, i.heldType ?? null]),
    facility: FACILITY_SETS, settings: SETTINGS,
  };
  h.update(JSON.stringify(data));
  for (const j of phase1(story)) h.update(JSON.stringify(j));
  h.update(srcText(root));
  return h.digest('hex').slice(0, 24);
}

// ------------------------------------------------------------ キャッシュ
export interface SimCache {
  hash: string;
  built: string;
  settings: typeof SETTINGS;
  builds: ReturnType<typeof bestBuilds>;
  meta: ReturnType<typeof metaOf>;
  teams: Record<string, { members: string[]; w: number; n: number; sets: Build[] }[]>;
  story: Record<string, Record<string, [number, number, number]>>;
}

export const CACHE_PATH = 'tools/wiki/strategy/simcache.json';

export function readCache(root: string): SimCache | null {
  const p = path.join(root, CACHE_PATH);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, 'utf8')) as SimCache; } catch { return null; }
}

export function assemble(hash: string, res: Map<string, JobResult>, best: ReturnType<typeof bestBuilds>, meta: ReturnType<typeof metaOf>): SimCache {
  const teams: SimCache['teams'] = {};
  for (const [id, r] of res) {
    if (r.k !== 'team') continue;
    const [, rs, list] = id.split(':');
    const members = list.split(',');
    (teams[rs] ??= []).push({ members, w: r.w + r.d / 2, n: r.w + r.l + r.d, sets: teamSets(members, best) });
  }
  for (const rs of Object.keys(teams)) teams[rs].sort((a, b) => b.w / b.n - a.w / a.n);
  const story: SimCache['story'] = {};
  for (const [id, r] of res) {
    if (r.k !== 'boss') continue;
    const [pk, boss] = id.slice('story:'.length).split('>');
    (story[pk] ??= {})[boss] = [r.w, r.n, r.left];
  }
  return { hash, built: new Date().toISOString(), settings: SETTINGS, builds: best, meta, teams, story };
}
