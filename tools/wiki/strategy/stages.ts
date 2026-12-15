/**
 * ものがたりの だんかい（ステージ）ごとの 分析: その ときに 手に はいる モンスター・その ころの レベル・ボスとの 相性・
 * おすすめの モンスターと パーティー・ボスの たいさく。ゲームの データ（攻略ページの データ）と ダメージの 計算から つくる。
 *
 * 相性（duel）: 1 たい 1 で、おたがいの いちばん つよい 技で なんかいで たおせるか（乱数 まんなか・命中を かける）と すばやさで
 *   0〜1 の 点に する。ボスの 1 ぴきずつと くらべて へいきん（エースは おもく）。
 * レベル: ミハテは tools/dev/balance.mts の「ふつうに あそぶ 人」の チームの へいきん。体験版は ボスの エース −3。
 */
import { ITEMS } from '../../../src/data/items';
import { MOVES } from '../../../src/data/moves';
import { NATURE_BY_ID } from '../../../src/data/natures';
import type { SpeciesData } from '../../../src/data/schema';
import { SPECIES } from '../../../src/data/species';
import { learnsetOf } from '../../../src/data/learnsets';
import { adjustTrainerMon } from '../../../src/game/difficulty';
import { trainerPartyFor } from '../../../src/battle/party';
import { MH_STARTERS } from '../../../src/world/mihate/story';
import { STARTERS } from '../../../src/world/story';
import { TRAINERS } from '../../../src/world/trainers/index';
import type { TrainerDef, TrainerMon } from '../../../src/world/types';
import { run, storyPlan, PROFILES, type BossRow } from '../../dev/balance.mts';
import { combatant, damageRolls, field, speedOf } from '../ui/dmg.js';
import type { WikiData } from '../collect';
import { dmgLookup, eff } from './data';
import { learnable } from './moves';
import { attackMoves, buildScore, ruleBuilds, type Build } from './species';

export type Camp = 'mihate' | 'trial';

/** ステージ（区域の まとまり） */
export interface StageDef { id: string; c: Camp; name: string; areas: string[]; free?: boolean }
export const STAGES: StageDef[] = [
  { id: 'm0', c: 'mihate', name: 'じょしょう〜モトイ', areas: ['prologue', 'motoi'] },
  { id: 'm1', c: 'mihate', name: 'だい1まく（ハテナシ・アシナミ・ベニガラ）', areas: ['hatenashi', 'ashinami', 'benigara'], free: true },
  { id: 'm2', c: 'mihate', name: 'ちゅうばん（ヒトスジ・ヨツツジ）', areas: ['midpoint', 'yotsutsuji'] },
  { id: 'm3', c: 'mihate', name: 'だい2まく（イサゴ・ネユキ・ソコゾラ）', areas: ['isago', 'neyuki', 'sokozora'], free: true },
  { id: 'm4', c: 'mihate', name: 'だい3まく（ノロシ・ミシラズ・あまのふち）', areas: ['noroshi', 'mishirazu', 'amanofuchi'], free: true },
  { id: 'm5', c: 'mihate', name: 'やまば（きりの ね）', areas: ['climax'] },
  { id: 'm6', c: 'mihate', name: 'しゅうしょう（トオミじま・てんそくの とう）', areas: ['toomi', 'tensoku'] },
  { id: 'm7', c: 'mihate', name: 'クリアご', areas: ['postgame', 'utsuroi', 'postgame2', 'irai'] },
  { id: 't0', c: 'trial', name: 'じょしょう（サトヤマ）', areas: ['ch0'] },
  { id: 't1', c: 'trial', name: 'だい1しょう', areas: ['ch1'] },
  { id: 't2', c: 'trial', name: 'だい2しょう', areas: ['ch2'] },
  { id: 't3', c: 'trial', name: 'だい3しょう', areas: ['ch3'] },
];
/** balance.mts の 区画 → ステージ */
const SEG_STAGE: Record<string, string> = {
  prologue: 'm0', hatenashi: 'm1', ashinami: 'm1', benigara: 'm1', kei2: 'm1', midpoint: 'm2', isago: 'm3', neyuki: 'm3', sokozora: 'm3', kei3: 'm3',
  act2end: 'm4', mishirazu: 'm4', amanofuchi: 'm4', c56: 'm4', kiri: 'm5', toomi: 'm6', tensoku: 'm6', post_a: 'm7', post_b: 'm7',
};

export const startersOf = (c: Camp) => (c === 'mihate' ? MH_STARTERS : STARTERS);

// ------------------------------------------------------------ 手に はいる もの
export interface Avail { sp: string; how: string; map?: string; lv?: number; legend?: boolean; from?: string }

interface Ctx {
  d: WikiData;
  camp: WikiData['camps'][number];
  areaOf: Map<string, string>;
  stageOfArea: Map<string, string>;
  /** 区域 → その 区域で 手に はいる 道具 */
  itemsByArea: Map<string, Set<string>>;
  /** 区域 → その 区域で であう モンスター */
  monsByArea: Map<string, Avail[]>;
  rows: BossRow[];
}

function context(d: WikiData, c: Camp): Ctx {
  const camp = d.camps.find((x) => x.id === c)!;
  const areaOf = new Map(camp.maps.map((m) => [m.id, m.area]));
  const stageOfArea = new Map(STAGES.filter((s) => s.c === c).flatMap((s) => s.areas.map((a) => [a, s.id] as const)));
  const itemsByArea = new Map<string, Set<string>>();
  const monsByArea = new Map<string, Avail[]>();
  const addI = (a: string, i: string) => (itemsByArea.get(a) ?? itemsByArea.set(a, new Set()).get(a)!).add(i);
  const addM = (a: string, x: Avail) => (monsByArea.get(a) ?? monsByArea.set(a, []).get(a)!).push(x);
  for (const m of camp.maps) {
    for (const it of m.items) addI(m.area, it.item);
    for (const s of m.slots) addM(m.area, { sp: s.sp, how: `やせい（${s.how}）`, map: m.id, lv: s.max });
    for (const s of m.symbols) addM(m.area, { sp: s.sp, how: s.legend ? 'でんせつ' : 'ぬし', map: m.id, lv: s.lv, legend: s.legend });
    for (const n of m.npcs) {
      for (const sh of Object.values(n.shops)) for (const i of sh) addI(m.area, i);
      for (const e of n.ev) {
        if (e.k === 'give') addI(m.area, e.item);
        else if (e.k === 'giveMon') addM(m.area, { sp: e.sp, how: 'もらう', map: m.id, lv: e.lv });
        else if (e.k === 'starter') for (const sp of e.choices) addM(m.area, { sp, how: 'さいしょの 1ぴき', map: m.id, lv: 5 });
        else if (e.k === 'wild' && !e.noCatch) addM(m.area, { sp: e.sp, how: e.legend ? 'でんせつ（イベント）' : 'イベント', map: m.id, lv: e.lv, legend: e.legend });
      }
      if (n.herd) addM(m.area, { sp: n.herd.sp, how: 'むれ', map: m.id, lv: n.herd.lv[1] });
    }
  }
  for (const q of camp.quests) for (const [i] of q.reward.items) addI(areaOf.get(q.giver.map) ?? 'irai', i);
  if (c === 'mihate') {
    // うつろいの いせき・やかたの こうかん（クリアご）
    for (const sp of d.utsuroi.ruinsOnly) addM('utsuroi', { sp, how: 'うつろいの いせき' });
    for (const e of d.utsuroi.exchange) if (e.kind === 'mon') addM('utsuroi', { sp: e.id, how: 'かけら こうかん', lv: e.level });
    for (const [f, sp] of Object.entries(d.utsuroi.fossils)) addM('utsuroi', { sp: sp as string, how: `かせき（${ITEMS[f]?.name ?? f}）`, lv: d.utsuroi.fossilLevel });
    for (const tab of d.facility.exchange) for (const x of tab.items) addI('postgame', x.id);
    // トコハルの さけめ（あかし 8こ から。めやすとして クリアごに いれる）と いせきの さけめ枠
    for (const sp of d.tokoharu.rift) addM('postgame', { sp, how: 'トコハルの さけめ', lv: d.tokoharu.riftLv });
    for (const [sp, list] of Object.entries(d.tokoharu.ruins)) {
      const g = list.find((r) => r.rule === 'genchi') ?? list[0];
      if (g) addM('utsuroi', { sp, how: `いせきの さけめ枠（${g.floor}かい〜）`, lv: g.min });
    }
  }
  const rows = c === 'mihate' ? run(storyPlan(), PROFILES.typical).rows : [];
  return { d, camp, areaOf, stageOfArea, itemsByArea, monsByArea, rows };
}

/** 進化の 条件を その ときに みたせるか（level: チームの いちばん 上の レベル） */
function canEvolve(e: NonNullable<SpeciesData['evo']>[number], c: Camp, level: number, items: Set<string>, areas: Set<string>, ctx: Ctx, from: SpeciesData): string | null {
  const r = e as unknown as Record<string, unknown>;
  if (r.campaign && c !== 'mihate') return null;
  if (r.trade) return null;
  const parts: string[] = [];
  if (typeof r.level === 'number') { if (level < r.level) return null; parts.push(`Lv${r.level}`); }
  if (typeof r.item === 'string') { if (!items.has(r.item)) return null; parts.push(`${ITEMS[r.item]?.name ?? r.item}`); }
  if (typeof r.heldItem === 'string') { if (!items.has(r.heldItem)) return null; parts.push(`${ITEMS[r.heldItem]?.name ?? r.heldItem}を もたせる`); }
  if (r.friendship) { if (level < 18) return null; parts.push('なつき'); }
  if (typeof r.levelMove === 'string') {
    const at = learnsetOf(from).find(([, id]) => id === r.levelMove)?.[0];
    if (at === undefined || at > level) return null;
    parts.push(`${MOVES[r.levelMove]?.name ?? r.levelMove}を おぼえて`);
  }
  if (Array.isArray(r.area)) {
    const ok = (r.area as string[]).some((a) => ctx.camp.maps.some((m) => (m.id === a || m.wArea === a) && areas.has(m.area)));
    if (!ok) return null;
    parts.push('ばしょ');
  }
  if (Array.isArray(r.time)) parts.push('じかん');
  if (Array.isArray(r.weather)) parts.push('てんき');
  return parts.join('・') || 'レベルアップ';
}

/** 区域の あつまりで 手に はいる モンスター（進化も ふくむ。level は チームの いちばん 上） */
function availableIn(ctx: Ctx, c: Camp, areas: Set<string>, level: number): Map<string, Avail> {
  const out = new Map<string, Avail>();
  const items = new Set<string>();
  for (const a of areas) for (const i of ctx.itemsByArea.get(a) ?? []) items.add(i);
  for (const a of areas) for (const x of ctx.monsByArea.get(a) ?? []) if (SPECIES[x.sp] && !out.has(x.sp)) out.set(x.sp, x);
  for (let guard = 0; guard < 4; guard++) {
    let more = false;
    for (const [id, src] of [...out]) {
      const s = SPECIES[id];
      for (const e of s.evo ?? []) {
        if (out.has(e.to) || !SPECIES[e.to]) continue;
        const how = canEvolve(e, c, level, items, areas, ctx, s);
        if (how) { out.set(e.to, { sp: e.to, how: `しんか（${how}）`, from: id, map: src.map }); more = true; }
      }
    }
    if (!more) break;
  }
  return out;
}

function itemsIn(ctx: Ctx, areas: Set<string>): Set<string> {
  const items = new Set<string>();
  for (const a of areas) for (const i of ctx.itemsByArea.get(a) ?? []) items.add(i);
  return items;
}

// ------------------------------------------------------------ 相性
export interface Fighter { sp: string; level: number; ability: string; item: string | null; nature: string; evs: Record<string, number>; moves: string[] }
const L = dmgLookup('mihate');
const FIELD = field({ time: 'day' });

function cb(f: Fighter, side: 0 | 1) {
  const s = SPECIES[f.sp];
  return combatant({ species: f.sp, base: s.base, types: s.types, level: f.level, nature: NATURE_BY_ID[f.nature] ?? null, evs: f.evs, ability: f.ability, item: f.item, side });
}

/** a が b に あたえる いちばん 大きい ダメージの わりあい（1 回の 行動。命中 込み） */
function bestHit(a: Fighter, ca: ReturnType<typeof cb>, cbb: ReturnType<typeof cb>): { frac: number; move: string | null; prio: boolean } {
  let best = 0, mv: string | null = null, prio = false;
  for (const id of a.moves) {
    const m = MOVES[id];
    if (!m || m.cat === 'status' || !m.power) continue;
    const r = damageRolls(L, FIELD, ca, cbb, m, {});
    if (!r.rolls.length) continue;
    const avg = r.rolls.reduce((x, y) => x + y, 0) / r.rolls.length;
    let f = (avg * Math.min(1, (m.acc || 100) / 100)) / cbb.stats.hp;
    if (m.special === 'recharge' || m.special === 'charge_turn') f *= 0.55;
    if (f > best) { best = f; mv = id; prio = (m.prio ?? 0) > 0; }
  }
  return { frac: best, move: mv, prio };
}

export interface Duel { score: number; tA: number; tB: number; faster: boolean; moveA: string | null; moveB: string | null; fracA: number; fracB: number }
/** 1 たい 1 の 相性（a から みた 0〜1） */
export function duel(a: Fighter, b: Fighter): Duel {
  const ca = cb(a, 0), cbb = cb(b, 1);
  const A = bestHit(a, ca, cbb), B = bestHit(b, cbb, ca);
  const tA = A.frac > 0 ? Math.min(9, Math.ceil(1 / A.frac - 1e-9)) : 9;
  const tB = B.frac > 0 ? Math.min(9, Math.ceil(1 / B.frac - 1e-9)) : 9;
  const sa = speedOf(L, FIELD, ca), sb = speedOf(L, FIELD, cbb);
  const faster = sa > sb || (A.prio && tA === 1);
  const margin = tB - tA + (sa === sb ? 0 : faster ? 0.5 : -0.5);
  return { score: 1 / (1 + Math.exp(-1.3 * margin)), tA, tB, faster, moveA: A.move, moveB: B.move, fracA: A.frac, fracB: B.frac };
}

// ------------------------------------------------------------ ボス
export interface BossInfo { id: string; stage: string; badges: number; level: number; team: Fighter[]; variant: number | null; double: boolean; tag: boolean; source: 'balance' | 'ace' }
const FLAT_STORY_EV = 64;

function trainerFighters(t: TrainerDef, badges: number): Fighter[] {
  return trainerPartyFor(t, badges).map((p0: TrainerMon) => {
    const p = adjustTrainerMon(p0, t, 'hard');
    const s = SPECIES[p.species];
    const moves = p.moves ?? learnsetOf(s).filter(([lv, id]) => lv <= p.level && !MOVES[id]?.doubles).map(([, id]) => id).filter((x, i, a) => a.indexOf(x) === i).slice(-4);
    return { sp: p.species, level: p.level, ability: p.ability ?? s.abilities[0], item: p.item ?? null, nature: p.nature ?? 'まじめ', evs: { ...(p.evs ?? {}) }, moves };
  });
}

/** ボスでは ないが はじめの だいじな しょうぶ（ライバルの 1 かいめ） */
const KEY_BATTLE = /^(mh_kei1_[abc]|rival1_[abc])$/;
const variantOf = (id: string) => { const m = /_([abc])$/.exec(id); return m && /kei|rival/.test(id) ? 'abc'.indexOf(m[1]) : null; };

function bossesOf(ctx: Ctx): BossInfo[] {
  const out: BossInfo[] = [];
  const byBase = new Map<string, BossInfo>();
  const base = (id: string) => id.replace(/_[abc]$/, '');
  const rowOf = new Map(ctx.rows.map((r) => [r.id, r]));
  // balance.mts の 行が ある ボスを 先に
  const ts = [...ctx.camp.trainers].filter((t) => t.boss || KEY_BATTLE.test(t.id)).sort((a, b) => Number(!rowOf.has(a.id)) - Number(!rowOf.has(b.id)));
  for (const t of ts) {
    const tr = TRAINERS[t.id];
    if (!tr) continue;
    const row = rowOf.get(t.id);
    const area = t.where.map((w) => ctx.areaOf.get(w.map)).find(Boolean);
    let stage = row ? SEG_STAGE[STAGE_SEG(row.seg)] : /^mh_pg/.test(t.id) ? 'm7' : undefined;
    const sib = byBase.get(base(t.id));
    if (!stage && sib) stage = sib.stage;
    if (!stage && area) stage = ctx.stageOfArea.get(area);
    if (!stage) continue;
    const st = STAGES.find((s) => s.id === stage)!;
    const badges = row?.badges ?? sib?.badges ?? stageBadges(st);
    const team = trainerFighters(tr, badges);
    if (!team.length) continue;
    const ace = Math.max(...team.map((m) => m.level));
    const level = row ? Math.round(row.team6) : sib ? sib.level : Math.max(5, ace - 3);
    const info: BossInfo = { id: t.id, stage, badges, level, team, variant: variantOf(t.id), double: !!t.double, tag: t.where.some((w) => !!w.partner) || /tag/.test(t.id), source: row || sib?.source === 'balance' ? 'balance' : 'ace' };
    out.push(info);
    if (!byBase.has(base(t.id))) byBase.set(base(t.id), info);
  }
  return out;
}
/** balance.mts の 区画の ラベル → id */
const SEG_LABEL = new Map<string, string>();
function STAGE_SEG(label: string): string {
  if (!SEG_LABEL.size) for (const s of storyPlan()) SEG_LABEL.set(s.label, s.id);
  return SEG_LABEL.get(label) ?? '';
}
function stageBadges(st: StageDef): number {
  return ({ m0: 0, m1: 1, m2: 3, m3: 4, m4: 6, m5: 8, m6: 8, m7: 8, t0: 0, t1: 1, t2: 4, t3: 7 } as Record<string, number>)[st.id] ?? 0;
}

// ------------------------------------------------------------ ものがたりの 型
/** ステージの ころの 型（その レベルまでに おぼえる 技と 手に はいる まきもの・持ち物） */
const SF = new Map<string, { f: Fighter; build: Build } | null>();
export function storyFighter(sp: string, level: number, items: Set<string>, evTotal = FLAT_STORY_EV * 6): { f: Fighter; build: Build } | null {
  const s = SPECIES[sp];
  if (!s) return null;
  const tmOk = new Set([...items].map((i) => ITEMS[i]?.tmMove).filter(Boolean) as string[]);
  const lm = learnable(s);
  const rel = [...items].filter((i) => ITEMS[i]?.held || (ITEMS[i]?.tmMove && lm.has(ITEMS[i].tmMove!))).sort().join(',');
  const key = `${sp}|${level}|${evTotal}|${rel}`;
  if (SF.has(key)) return SF.get(key)!;
  const r = storyFighter0(s, level, items, tmOk, lm, evTotal);
  SF.set(key, r);
  return r;
}
function storyFighter0(s: SpeciesData, level: number, items: Set<string>, tmOk: Set<string>, lm: ReturnType<typeof learnable>, evTotal: number): { f: Fighter; build: Build } | null {
  const sp = s.id;
  const filter = (id: string) => { const h = lm.get(id); return !!h && ((h.lv !== undefined && h.lv <= level) || tmOk.has(id)); };
  const builds = ruleBuilds(s, { filter, items }).filter((b) => b.kind !== 'scarf' && b.kind !== 'support');
  if (!builds.length) return null;
  const build = builds.sort((a, b) => buildScore(b) - buildScore(a))[0];
  const keys = build.ev === 'AS' ? ['atk', 'spe'] : build.ev === 'CS' ? ['spa', 'spe'] : build.ev === 'HA' ? ['hp', 'atk'] : build.ev === 'HC' ? ['hp', 'spa'] : build.ev === 'HB' ? ['hp', 'def'] : ['hp', 'spd'];
  const evs: Record<string, number> = {};
  for (const k of keys) evs[k] = Math.min(252, Math.floor(evTotal / 2 / 4) * 4);
  return { f: { sp, level, ability: build.ability, item: build.item && items.has(build.item) ? build.item : null, nature: build.nature, evs, moves: build.moves }, build };
}

// ------------------------------------------------------------ まとめ
export interface MonScore { sp: string; score: number; wins: number; avail: Avail; build: Build; f: Fighter; best: { boss: string; mon: number; score: number }[]; vs: Map<string, number> }
export interface Party { starter: number; members: string[]; level: number; why: { sp: string; text: string }[]; weak: string[]; cover: number; key: string; sets: MiniSet[] }
/** ページに だす 型（とくせい・もちもの・せいかく・わざ・レベル） */
export interface MiniSet { ab: string; it: string | null; na: string; mv: string[]; lv: number }
const miniSet = (f: Fighter): MiniSet => ({ ab: f.ability, it: f.item, na: f.nature, mv: f.moves, lv: f.level });
export interface StageOut {
  id: string; c: Camp; name: string; level: number; free: boolean;
  bosses: string[]; top: MonScore[]; parties: Party[]; avail: number;
}
export interface BossOut {
  id: string; stage: string; badges: number; level: number; source: string; double: boolean; tag: boolean; variant: number | null;
  team: { sp: string; level: number; ability: string; item: string | null; nature: string; evs: Record<string, number>; moves: string[]; spe: number; power: number; setup: string[]; status: string[] }[];
  threat: { biggest: number; fastest: number; notes: string[] };
  counters: { sp: string; score: number; vs: { mon: number; score: number; tA: number; tB: number; move: string | null }[]; how: string }[];
  perMon: { mon: number; best: { sp: string; score: number; move: string | null }[] }[];
  partyKey: (string | null)[];
}

const MAX_CANDS = 40;

export function analyzeStory(d: WikiData) {
  const stages: StageOut[] = [];
  const bosses: BossOut[] = [];
  /** 種族ごとの ステージの 点（ずかんの ページ） */
  const perMon: Record<string, { stage: string; score: number; rank: number; n: number; how: string; set: MiniSet }[]> = {};
  const first: Record<string, Record<Camp, { stage: string; how: string; map?: string; from?: string } | null>> = {};
  /** シミュの しごと（パーティー × ボス） */
  const simPlan: { stage: string; party: Party; fighters: Fighter[]; boss: string; badges: number; level: number }[] = [];

  for (const c of ['mihate', 'trial'] as Camp[]) {
    const ctx = context(d, c);
    const allBosses = bossesOf(ctx);
    const sts = STAGES.filter((s) => s.c === c);
    const seen = new Set<string>();
    sts.forEach((st, k) => {
      const prevAreas = sts.slice(0, k).flatMap((x) => x.areas);
      const areas = new Set([...prevAreas, ...st.areas]);
      const sb = allBosses.filter((b) => b.stage === st.id);
      const main = sb.filter((b) => (b.variant === null || b.variant === 0) && !KEY_BATTLE.test(b.id));
      const lvls = (main.length ? main : sb).map((b) => b.level).sort((a, b) => a - b);
      const prevSt = stages.filter((x) => x.c === c).at(-1);
      const level = lvls.length ? lvls[Math.floor(lvls.length / 2)] : prevSt ? prevSt.level + 3 : 8;
      const items = itemsIn(ctx, areas);
      const avail = availableIn(ctx, c, areas, level + 3);
      for (const [sp, a] of avail) {
        if (seen.has(sp)) continue;
        seen.add(sp);
        (first[sp] ??= { mihate: null, trial: null })[c] = { stage: st.id, how: a.how, ...(a.map ? { map: a.map } : {}), ...(a.from ? { from: a.from } : {}) };
      }
      // ならべる 候補: 進化の さきが ある ものは その さき だけ（いまの ステージで 進化できない ものは のこす）
      const cands = [...avail.keys()].filter((sp) => !(SPECIES[sp].evo ?? []).some((e) => avail.has(e.to)));
      const fighters = new Map<string, { f: Fighter; build: Build }>();
      for (const sp of cands) { const x = storyFighter(sp, level, items); if (x) fighters.set(sp, x); }
      const bossMons = sb.filter((b) => !b.tag).flatMap((b) => b.team.map((m, i) => ({ b, i, m, w: i === b.team.length - 1 ? 1.5 : 1 })));
      const scoreOf = new Map<string, MonScore>();
      for (const [sp, x] of fighters) {
        let sum = 0, wsum = 0, wins = 0;
        const best: MonScore['best'] = [];
        const vs = new Map<string, number>();
        for (const bm of bossMons) {
          const du = duel(x.f, bm.m);
          vs.set(`${bm.b.id}#${bm.i}`, du.score);
          sum += du.score * bm.w; wsum += bm.w;
          if (du.score >= 0.7) wins++;
          best.push({ boss: bm.b.id, mon: bm.i, score: Math.round(du.score * 100) / 100 });
        }
        const score = wsum ? sum / wsum : 0;
        scoreOf.set(sp, { sp, score, wins, avail: avail.get(sp)!, build: x.build, f: x.f, best: best.sort((a, b) => b.score - a.score).slice(0, 4), vs });
      }
      const ranked = [...scoreOf.values()].sort((a, b) => b.score - a.score);
      ranked.forEach((m, i) => (perMon[m.sp] ??= []).push({ stage: st.id, score: Math.round(m.score * 100) / 100, rank: i + 1, n: ranked.length, how: m.avail.how, set: miniSet(m.f) }));
      // パーティー（さいしょの 1 ぴきごと）
      const parties: Party[] = [];
      startersOf(c).forEach((st0, si) => {
        const line = lineOf(st0);
        const starterNow = [...line].reverse().find((x) => scoreOf.has(x));
        if (!starterNow) return;
        const myBossMons = bossMons.filter((bm) => bm.b.variant === null || bm.b.variant === si);
        const otherStarters = new Set(startersOf(c).filter((_, j) => j !== si).flatMap(lineOf));
        const pool = ranked.filter((m) => !otherStarters.has(m.sp) && !m.avail.legend && m.sp !== starterNow).slice(0, MAX_CANDS);
        const members = [starterNow];
        const value = (set: string[]) => teamValue(set.map((x) => scoreOf.get(x)!), myBossMons);
        while (members.length < 6) {
          let best: string | null = null, bv = -Infinity;
          for (const m of pool) {
            if (members.includes(m.sp) || members.some((x) => sameLine(x, m.sp))) continue;
            const v = value([...members, m.sp]);
            if (v > bv) { bv = v; best = m.sp; }
          }
          if (!best) break;
          members.push(best);
        }
        const why = members.map((sp) => ({ sp, text: whyText(scoreOf.get(sp)!, myBossMons, members) }));
        const weak = teamWeak(members);
        const cover = teamCover(members.map((x) => scoreOf.get(x)!.f));
        parties.push({ starter: si, members, level, why, weak, cover, key: `${st.id}:${si}:${members.join(',')}@${level}`, sets: members.map((x) => miniSet(scoreOf.get(x)!.f)) });
        for (const b of sb) {
          if (b.variant !== null && b.variant !== si) continue;
          if (b.tag) continue;
          simPlan.push({ stage: st.id, party: parties.at(-1)!, fighters: members.map((x) => ({ ...scoreOf.get(x)!.f, level: b.level + (x === starterNow ? 2 : 0) })), boss: b.id, badges: b.badges, level: b.level });
        }
      });
      stages.push({ id: st.id, c, name: st.name, level, free: !!st.free, bosses: sb.map((b) => b.id), top: ranked.slice(0, 12), parties, avail: avail.size });
      // ボスの たいさく
      for (const b of sb) {
        const myAreas = new Set([...prevAreas, ...(st.free ? b.team.length && areaOfBoss(ctx, b.id) ? [areaOfBoss(ctx, b.id)!] : st.areas : st.areas)]);
        const bAvail = st.free && areaOfBoss(ctx, b.id) && st.areas.includes(areaOfBoss(ctx, b.id)!) ? availableIn(ctx, c, myAreas, b.level + 3) : avail;
        const bItems = itemsIn(ctx, myAreas);
        const bc = [...bAvail.keys()].filter((sp) => !(SPECIES[sp].evo ?? []).some((e) => bAvail.has(e.to)) && !bAvail.get(sp)!.legend);
        const fs = bc.map((sp) => {
          const x = fighters.get(sp) ?? storyFighter(sp, level, bItems);
          return { sp, x: x ? { ...x, f: { ...x.f, level: b.level } } : null };
        }).filter((x) => x.x) as { sp: string; x: { f: Fighter; build: Build } }[];
        const rows = fs.map(({ sp, x }) => {
          const vs = b.team.map((m, i) => { const du = duel(x.f, m); return { mon: i, score: du.score, tA: du.tA, tB: du.tB, move: du.moveA }; });
          const w = b.team.map((_, i) => (i === b.team.length - 1 ? 1.5 : 1));
          const score = vs.reduce((a, v, i) => a + v.score * w[i], 0) / w.reduce((a, x) => a + x, 0);
          return { sp, score, vs, how: bAvail.get(sp)!.how };
        }).sort((a, z) => z.score - a.score);
        const team = b.team.map((m) => {
          const s = SPECIES[m.sp];
          const cm = cb(m, 1);
          const setup = m.moves.filter((id) => MOVES[id]?.boosts && MOVES[id].boostSelf && MOVES[id].cat === 'status');
          const status = m.moves.filter((id) => MOVES[id]?.cat === 'status' && (MOVES[id].status || MOVES[id].special === 'yawn'));
          const atks = attackMoves(s, m.ability, (id) => m.moves.includes(id));
          return { sp: m.sp, level: m.level, ability: m.ability, item: m.item, nature: m.nature, evs: m.evs, moves: m.moves, spe: cm.stats.spe, power: Math.round((atks[0]?.val ?? 0) * (m.level / 50)), setup, status };
        });
        // いちばんの きょうい: 候補の 上位に たいして いちばん つよい ボスの 1 ぴき
        const top = rows.slice(0, 15);
        const threatScore = b.team.map((_, i) => top.reduce((a, r) => a + (1 - r.vs[i].score), 0));
        const biggest = threatScore.indexOf(Math.max(...threatScore));
        const fastest = team.map((t) => t.spe).indexOf(Math.max(...team.map((t) => t.spe)));
        const notes: string[] = [];
        for (const [i, t] of team.entries()) {
          if (t.setup.length) notes.push(`${i}:setup:${t.setup.join(',')}`);
          if (t.status.length) notes.push(`${i}:status:${t.status.join(',')}`);
        }
        const perMonBest = b.team.map((_, i) => ({ mon: i, best: [...rows].sort((a, z) => z.vs[i].score - a.vs[i].score).slice(0, 3).map((r) => ({ sp: r.sp, score: Math.round(r.vs[i].score * 100) / 100, move: r.vs[i].move })) }));
        bosses.push({
          id: b.id, stage: st.id, badges: b.badges, level: b.level, source: b.source, double: b.double, tag: b.tag, variant: b.variant,
          team, threat: { biggest, fastest, notes },
          counters: rows.slice(0, 8).map((r) => ({ sp: r.sp, score: Math.round(r.score * 100) / 100, vs: r.vs.map((v) => ({ ...v, score: Math.round(v.score * 100) / 100 })), how: r.how })),
          perMon: perMonBest,
          partyKey: startersOf(c).map((_, si) => (b.variant === null || b.variant === si ? parties.find((p) => p.starter === si)?.key ?? null : null)),
        });
      }
    });
  }
  return { stages, bosses, perMon, first, simPlan };
}

function areaOfBoss(ctx: Ctx, id: string): string | undefined {
  const t = ctx.camp.trainers.find((x) => x.id === id);
  return t?.where.map((w) => ctx.areaOf.get(w.map)).find(Boolean);
}

function lineOf(id: string): string[] {
  const out = [id];
  const walk = (x: string) => { for (const e of SPECIES[x]?.evo ?? []) if (!out.includes(e.to)) { out.push(e.to); walk(e.to); } };
  walk(id);
  return out;
}
function rootOf(id: string): string { let r = id; for (let g = 0; g < 4 && SPECIES[r]?.prevo; g++) r = SPECIES[r].prevo!; return r; }
const sameLine = (a: string, b: string) => rootOf(a) === rootOf(b);

type BM = { b: BossInfo; i: number; m: Fighter; w: number };
/** チームの よさ: ボスの 1 ぴきずつに いちばん あう 子の 点 ＋ みんなの 点 − 弱点の かさなり */
function teamValue(ms: MonScore[], bms: BM[]): number {
  let v = 0;
  for (const bm of bms) {
    let best = 0;
    for (const m of ms) { const sc = m.vs.get(`${bm.b.id}#${bm.i}`) ?? 0; if (sc > best) best = sc; }
    v += best * bm.w;
  }
  v += 0.15 * ms.reduce((a, m) => a + m.score, 0) * (bms.length / 6 || 1);
  const types = Object.keys(EFF_TYPES);
  let pen = 0;
  for (const t of types) {
    const weak = ms.filter((m) => eff(t, SPECIES[m.sp].types) > 1).length;
    const res = ms.filter((m) => eff(t, SPECIES[m.sp].types) < 1).length;
    if (weak >= 3) pen += 0.6 * (weak - 2);
    if (weak > res + 1) pen += 0.3;
  }
  const prim = new Map<string, number>();
  for (const m of ms) for (const t of SPECIES[m.sp].types) prim.set(t, (prim.get(t) ?? 0) + 1);
  for (const n of prim.values()) if (n >= 3) pen += 0.5 * (n - 2);
  return v - pen * Math.max(1, bms.length / 8);
}
const EFF_TYPES: Record<string, true> = Object.fromEntries(['normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'].map((t) => [t, true]));

/** みんなが 弱い タイプ（2 ひき いじょう 弱く、うける 子が いない） */
export function teamWeak(members: string[]): string[] {
  return Object.keys(EFF_TYPES).filter((t) => {
    const w = members.filter((m) => eff(t, SPECIES[m].types) > 1).length;
    const r = members.filter((m) => eff(t, SPECIES[m].types) < 1).length;
    return w >= 2 && r === 0;
  });
}
/** チームの 技で ばつぐんを とれる タイプの 数（18 の うち） */
function teamCover(fs: Fighter[]): number {
  const ts = new Set<string>();
  for (const f of fs) for (const id of f.moves) { const m = MOVES[id]; if (m && m.cat !== 'status' && m.power >= 50) ts.add(m.type); }
  return Object.keys(EFF_TYPES).filter((d) => [...ts].some((t) => eff(t, [d]) > 1)).length;
}

/** その 子を えらんだ わけ（ボスの どの 1 ぴきに つよいか）。ページで ことばに する ための かたち: "trainer#i,..." */
function whyText(m: MonScore, bms: BM[], members: string[]): string {
  void members;
  const good = bms.map((bm) => ({ bm, s: m.vs.get(`${bm.b.id}#${bm.i}`) ?? 0 })).filter((x) => x.s >= 0.65).sort((a, b) => b.s - a.s).slice(0, 3);
  return good.map((g) => `${g.bm.b.id}#${g.bm.i}`).join(',');
}
