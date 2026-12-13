/**
 * バトル施設「かざしるべの やかた」の しくみ（画面を もたない。テストで そのまま 動かせる）。
 * - ルール: 手持ちから 3 匹（同じ種族・同じ もちものは だめ、ひんしと FACILITY_BANNED は 出せない）。レベルは 50 に そろえる
 * - レベルを そろえる: もとの モンスターは さわらず、写しを 作って レベル・けいけんち・HP を 50 の ものに する（どりょくち・せいかくは そのまま）
 * - あいて: シード つきの 乱数で、ラウンド（7 せん）ごとに 7 人を きめる。ラウンドが すすむと ランク・どりょくち・AI が 上がる
 *   （ラウンド 1 は どりょくち なしの ならし、2 は はんぶん、3 から ほんき。AI は 2、4 ラウンドめから 3）。
 *   21 せんめ・49 せんめ（その あとは 49 せんごと）は やかたの あるじ
 * - きろく: れんしょう・さいこう きろく・BP・ちょうせんの とちゅう（やすむ で セーブして おわる、つぎに つづきから）は save.facility
 * ダブルの ルールを 足すときは FacilityFormat に 'double' を くわえ、FACILITY_RULES に ならべる。
 */
import {
  EV_SPREADS, FACILITY_BANNED, FACILITY_CLASSES, FACILITY_MASTER, FACILITY_NAMES, FACILITY_POINTS, FACILITY_SETS,
  type FacilitySet,
} from '../data/facility';
import { expForLevel } from '../data/growth';
import type { Stats } from '../data/schema';
import type { SaveData } from '../save/save';
import type { TrainerDef } from '../world/types';
import { fullHeal, isFainted, maxHp, speciesOf, type Monster } from './monster';

// ------------------------------------------------------------ ルール
/** たたかいかた（いまは シングルだけ。ダブルは あとで） */
export type FacilityFormat = 'single';

export interface FacilityRules {
  format: FacilityFormat;
  /** えらぶ 数 */
  teamSize: number;
  /** そろえる レベル */
  level: number;
  /** 1 ラウンドの しょうぶの 数 */
  roundLength: number;
  /** 出せない 種族 */
  banned: readonly string[];
}

export const FACILITY_RULES: Record<FacilityFormat, FacilityRules> = {
  single: { format: 'single', teamSize: 3, level: 50, roundLength: 7, banned: FACILITY_BANNED },
};

// ------------------------------------------------------------ 乱数（シード つき）
/** 32 ビットの 小さな 乱数（mulberry32）。おなじ シードなら おなじ 並び */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** いくつかの 数を まぜて 1 つの シードに する */
export function mixSeed(...parts: number[]): number {
  let h = 0x811c9dc5;
  for (const p of parts) {
    h ^= p >>> 0;
    h = Math.imul(h, 0x01000193) >>> 0;
    h ^= h >>> 13;
  }
  return h >>> 0;
}

// ------------------------------------------------------------ レベルを そろえる
/** もとの モンスターを さわらずに、レベルを そろえた 写しを 作る（全回復。どりょくち・せいかく・わざ・もちものは そのまま） */
export function flatLevelCopy(m: Monster, level: number): Monster {
  const c = structuredClone(m);
  c.level = level;
  c.exp = expForLevel(speciesOf(c).growth, level);
  fullHeal(c);
  c.hp = maxHp(c);
  return c;
}

/** しょうぶ 1 回ぶんの 手持ち（ちょうせんの はじめに 作った 写しを さらに 写して 全回復） */
export function battleParty(team: Monster[]): Monster[] {
  return team.map((m) => {
    const c = structuredClone(m);
    fullHeal(c);
    return c;
  });
}

/**
 * しょうぶの あいだだけ save.party を 写し（全回復）に さしかえる。おわったら（エラーでも）かならず もとの 手持ちに もどす。
 * 戦闘画面は save.party を じかに 読み書きするので、もとの モンスターには なにも おきない。
 */
export async function withFacilityParty<T>(save: SaveData, team: Monster[], fn: (party: Monster[]) => Promise<T> | T): Promise<T> {
  const original = save.party;
  const party = battleParty(team);
  save.party = party;
  try {
    return await fn(party);
  } finally {
    save.party = original;
  }
}

// ------------------------------------------------------------ 手持ちの えらび方
export type TeamIssue = 'fainted' | 'banned' | 'dupSpecies' | 'dupItem' | 'size';

/** この 1 匹は 出られるか（ほかの 仲間との かさなりは みない） */
export function eligibility(m: Monster, rules: FacilityRules): 'ok' | 'fainted' | 'banned' {
  if (rules.banned.includes(m.species)) return 'banned';
  if (isFainted(m)) return 'fainted';
  return 'ok';
}

/** えらんだ 並びを しらべる（issues の index は えらんだ 並びの 何番目か） */
export function validateTeam(team: Monster[], rules: FacilityRules): { ok: boolean; issues: { index: number; reason: TeamIssue }[] } {
  const issues: { index: number; reason: TeamIssue }[] = [];
  team.forEach((m, i) => {
    const e = eligibility(m, rules);
    if (e !== 'ok') { issues.push({ index: i, reason: e }); return; }
    if (team.slice(0, i).some((o) => o.species === m.species)) issues.push({ index: i, reason: 'dupSpecies' });
    else if (m.item && team.slice(0, i).some((o) => o.item === m.item)) issues.push({ index: i, reason: 'dupItem' });
  });
  if (team.length !== rules.teamSize) issues.push({ index: -1, reason: 'size' });
  return { ok: issues.length === 0, issues };
}

/** 手持ちから、いまの えらびに 足せるか（足せないなら そのわけ） */
export function canAdd(team: Monster[], m: Monster, rules: FacilityRules): TeamIssue | null {
  const e = eligibility(m, rules);
  if (e !== 'ok') return e;
  if (team.some((o) => o.species === m.species)) return 'dupSpecies';
  if (m.item && team.some((o) => o.item === m.item)) return 'dupItem';
  if (team.length >= rules.teamSize) return 'size';
  return null;
}

/** 手持ちで ルールに あう くみあわせが 1 つでも あるか */
export function hasValidTeam(party: Monster[], rules: FacilityRules): boolean {
  const ok = party.filter((m) => eligibility(m, rules) === 'ok');
  const pick = (from: number, team: Monster[]): boolean => {
    if (team.length === rules.teamSize) return true;
    for (let i = from; i < ok.length; i++) if (!canAdd(team, ok[i], rules) && pick(i + 1, [...team, ok[i]])) return true;
    return false;
  };
  return pick(0, []);
}

// ------------------------------------------------------------ あいて
export type MasterKind = 'silver' | 'gold';

/** n せんめ（1 から）の ラウンド（0 から） */
export function roundOf(battleNo: number, rules: FacilityRules): number {
  return Math.floor((battleNo - 1) / rules.roundLength);
}

/** ラウンドの ランク（1〜5） */
export function tierOf(round: number): FacilitySet['tier'] {
  return Math.min(5, round + 1) as FacilitySet['tier'];
}

/** ラウンドの AI レベル（3 ラウンドめまで 2、その あと 3） */
export function aiOf(round: number): 2 | 3 {
  return round >= 3 ? 3 : 2;
}

/** ラウンドの どりょくちの かけりつ（1 ラウンドめ 0・2 ラウンドめ 0.5・その あと 1）。あるじは いつも 1 */
export function evScaleOf(round: number): number {
  return round <= 0 ? 0 : round === 1 ? 0.5 : 1;
}

/** n せんめが あるじなら その しるし（21 = 銀、49 = 金、その あとは 49 せんごとに 金） */
export function masterAt(battleNo: number): MasterKind | null {
  if (battleNo === 21) return 'silver';
  if (battleNo >= 49 && battleNo % 49 === 0) return 'gold';
  return null;
}

export interface FacilityOpponent {
  /** n せんめ（1 から） */
  battleNo: number;
  trainer: TrainerDef;
  sets: FacilitySet[];
  master: MasterKind | null;
}

function pickWeighted<T>(rng: () => number, list: { v: T; w: number }[]): T {
  const total = list.reduce((a, b) => a + b.w, 0);
  let r = rng() * total;
  for (const e of list) {
    r -= e.w;
    if (r < 0) return e.v;
  }
  return list[list.length - 1].v;
}

/** ランク t の くみあわせを 3:1 で t と t-1 から えらぶ（ランク 1 は 1 だけ） */
function candidates(tier: number): { v: FacilitySet; w: number }[] {
  return FACILITY_SETS.filter((s) => s.tier === tier || s.tier === tier - 1).map((s) => ({ v: s, w: s.tier === tier ? 3 : 1 }));
}

/** 1 人ぶんの 3 匹（チームの中で 種族・もちものが かさならない。ラウンドの中で 出た 種族は できるだけ さける） */
function pickTeam(rng: () => number, tier: number, used: Set<string>, size: number): FacilitySet[] {
  const all = candidates(tier);
  const team: FacilitySet[] = [];
  for (let k = 0; k < size; k++) {
    const fits = (c: FacilitySet, avoidUsed: boolean) => !team.some((t) => t.species === c.species || t.item === c.item)
      && (!avoidUsed || !used.has(c.species));
    let pool = all.filter((c) => fits(c.v, true));
    if (!pool.length) pool = all.filter((c) => fits(c.v, false));
    const s = pickWeighted(rng, pool);
    team.push(s);
    used.add(s.species);
  }
  return team;
}

/** どりょくちを k ばいに（4 の ばいすうに きりすて） */
function scaleEvs(ev: Partial<Stats>, k: number): Partial<Stats> {
  const out: Partial<Stats> = {};
  for (const [stat, v] of Object.entries(ev) as [keyof Stats, number][]) out[stat] = Math.floor((v * k) / 4) * 4;
  return out;
}

function toTrainer(id: string, cls: string, name: string, sprite: string, sets: readonly FacilitySet[], ai: 0 | 1 | 2 | 3,
  rules: FacilityRules, intro: string, lose: string, evScale: number, bgm?: string): TrainerDef {
  return {
    id, cls, name, sprite, ai, intro, lose, after: lose, prize: 0, bgm,
    party: sets.map((s) => ({
      species: s.species, level: rules.level, moves: [...s.moves], item: s.item, ability: s.ability, nature: s.nature,
      evs: scaleEvs(EV_SPREADS[s.ev], evScale),
    })),
  };
}

/** そのラウンドの 7 人（シードと ラウンドで きまる） */
export function roundOpponents(seed: number, round: number, rules: FacilityRules): FacilityOpponent[] {
  const rng = seededRng(mixSeed(seed, round, 0x5eed));
  const tier = tierOf(round);
  const ai = aiOf(round);
  const used = new Set<string>();
  const usedNames = new Set<string>();
  const out: FacilityOpponent[] = [];
  // あるじの ラウンドは、あるじの 種族を さきに よけておく
  for (let k = 0; k < rules.roundLength; k++) {
    const m = masterAt(round * rules.roundLength + k + 1);
    if (m) for (const s of FACILITY_MASTER[m]) used.add(s.species);
  }
  for (let k = 0; k < rules.roundLength; k++) {
    const battleNo = round * rules.roundLength + k + 1;
    const master = masterAt(battleNo);
    if (master) {
      const sets = [...FACILITY_MASTER[master]];
      out.push({
        battleNo, master, sets,
        trainer: toTrainer(`facility_master_${master}`, FACILITY_MASTER.cls, FACILITY_MASTER.name, FACILITY_MASTER.sprite, sets, 3, rules,
          FACILITY_MASTER.intro[master], FACILITY_MASTER.lose[master], 1, master === 'gold' ? 'champion_battle' : 'leader_battle'),
      });
      continue;
    }
    const classes = FACILITY_CLASSES.filter((c) => c.minTier <= tier);
    const c = classes[Math.floor(rng() * classes.length)];
    const names = FACILITY_NAMES[c.names].filter((n) => !usedNames.has(n));
    const name = names[Math.floor(rng() * names.length)] ?? FACILITY_NAMES[c.names][0];
    usedNames.add(name);
    const sets = pickTeam(rng, tier, used, rules.teamSize);
    out.push({ battleNo, master: null, sets, trainer: toTrainer(`facility_${battleNo}`, c.cls, name, c.sprite, sets, ai, rules, c.intro, c.lose, evScaleOf(round)) });
  }
  return out;
}

/** n せんめの あいて */
export function opponentFor(seed: number, battleNo: number, rules: FacilityRules): FacilityOpponent {
  const round = roundOf(battleNo, rules);
  return roundOpponents(seed, round, rules)[(battleNo - 1) % rules.roundLength];
}

// ------------------------------------------------------------ BP
export interface WinPoints { base: number; round: number; master: number; total: number }

/** n せんめに かったときの BP */
export function pointsForWin(battleNo: number, rules: FacilityRules): WinPoints {
  const P = FACILITY_POINTS;
  const r = roundOf(battleNo, rules);
  const base = Math.min(P.winMax, 1 + r);
  const round = battleNo % rules.roundLength === 0 ? Math.min(P.roundMax, P.roundBase + P.roundStep * r) : 0;
  const m = masterAt(battleNo);
  const master = m ? P.master[m] : 0;
  return { base, round, master, total: base + round + master };
}

// ------------------------------------------------------------ セーブ
export interface FacilityChallenge {
  format: FacilityFormat;
  /** えらんだ 3 匹の もとの uid（並び順） */
  uids: string[];
  /** レベルを そろえた 写し（はじめに 作る。とちゅうで 手持ちが かわっても これで たたかう） */
  team: Monster[];
  /** この ちょうせんで かった 数 */
  wins: number;
  seed: number;
  /** active: たたかっている とちゅう（この まま 読みこまれたら とちゅうで おわった あつかい） / resting: やすむ で セーブした */
  status: 'active' | 'resting';
}

export interface FacilityRecord {
  /** さいこう れんしょう */
  best: number;
  /** さいごに おわった ちょうせんの れんしょう */
  last: number;
}

export interface FacilitySave {
  v: 1;
  /** もっている BP */
  points: number;
  /** これまでに もらった BP の ごうけい */
  earned: number;
  records: Record<FacilityFormat, FacilityRecord>;
  challenge: FacilityChallenge | null;
  /** あるじとの きろく（かった・まけた かず） */
  master: Record<MasterKind, { wins: number; losses: number }>;
}

export function newFacility(): FacilitySave {
  return {
    v: 1, points: 0, earned: 0, records: { single: { best: 0, last: 0 } }, challenge: null,
    master: { silver: { wins: 0, losses: 0 }, gold: { wins: 0, losses: 0 } },
  };
}

/** save.facility を 読む（無ければ 作る。古い セーブや 足りない 項目も ここで うめる） */
export function getFacility(save: SaveData): FacilitySave {
  const base = newFacility();
  // おなじ 入れものを つかいつづける（よびだすたびに 作りなおさない）。足りない 項目だけ うめる
  const f = (save.facility ??= base) as Partial<FacilitySave> & FacilitySave;
  f.v = 1;
  f.points = Math.max(0, Math.floor(f.points ?? 0));
  f.earned = Math.max(0, Math.floor(f.earned ?? 0));
  f.records = { ...base.records, ...(f.records ?? {}) };
  f.records.single = { ...base.records.single, ...f.records.single };
  f.challenge ??= null;
  f.master = { ...base.master, ...(f.master ?? {}) };
  f.master.silver = { ...base.master.silver, ...f.master.silver };
  f.master.gold = { ...base.master.gold, ...f.master.gold };
  return f;
}

/** ちょうせんを はじめる（えらんだ 3 匹の 写しを 作る）。seed は 呼ぶ側が きめる（テストで そろえるため） */
export function startChallenge(save: SaveData, picked: Monster[], rules: FacilityRules, seed: number): FacilityChallenge {
  const f = getFacility(save);
  const ch: FacilityChallenge = {
    format: rules.format, uids: picked.map((m) => m.uid), team: picked.map((m) => flatLevelCopy(m, rules.level)), wins: 0, seed: seed >>> 0, status: 'active',
  };
  f.challenge = ch;
  return ch;
}

/** つぎの しょうぶの 番号（1 から） */
export function nextBattleNo(ch: FacilityChallenge): number {
  return ch.wins + 1;
}

export interface WinResult extends WinPoints {
  battleNo: number;
  /** 7 せんめ だった（ラウンドの おわり） */
  roundClear: boolean;
  masterKind: MasterKind | null;
  /** あるじに はじめて かった */
  firstMasterWin: boolean;
  newBest: boolean;
}

/** かった: れんしょうを のばし、BP を わたす */
export function recordWin(save: SaveData, rules: FacilityRules): WinResult {
  const f = getFacility(save);
  const ch = f.challenge;
  if (!ch) throw new Error('facility: ちょうせんしていない');
  const battleNo = nextBattleNo(ch);
  const pts = pointsForWin(battleNo, rules);
  ch.wins = battleNo;
  f.points += pts.total;
  f.earned += pts.total;
  const rec = f.records[ch.format];
  const newBest = ch.wins > rec.best;
  if (newBest) rec.best = ch.wins;
  const m = masterAt(battleNo);
  const firstMasterWin = !!m && f.master[m].wins === 0;
  if (m) f.master[m].wins++;
  return { ...pts, battleNo, roundClear: battleNo % rules.roundLength === 0, masterKind: m, firstMasterWin, newBest };
}

export interface EndResult {
  /** この ちょうせんの れんしょう */
  streak: number;
  best: number;
  /** あるじに はじめて まけた */
  firstMasterLoss: MasterKind | null;
}

/** まけた・リタイア・とちゅうで おわった: れんしょうを とめる（さいこう きろくは のこる） */
export function endChallenge(save: SaveData, lostTo: MasterKind | null = null): EndResult {
  const f = getFacility(save);
  const ch = f.challenge;
  const streak = ch?.wins ?? 0;
  const rec = f.records[ch?.format ?? 'single'];
  rec.last = streak;
  if (streak > rec.best) rec.best = streak;
  let firstMasterLoss: MasterKind | null = null;
  if (lostTo) {
    if (f.master[lostTo].losses === 0) firstMasterLoss = lostTo;
    f.master[lostTo].losses++;
  }
  f.challenge = null;
  return { streak, best: rec.best, firstMasterLoss };
}

/** BP を つかう（たりなければ false） */
export function spendPoints(save: SaveData, n: number): boolean {
  const f = getFacility(save);
  if (n < 0 || f.points < n) return false;
  f.points -= n;
  return true;
}

/** トレーナーカードの しるし（あるじに かった いちばん よい もの） */
export function facilitySymbol(save: SaveData): MasterKind | null {
  const m = save.facility?.master;
  if (m?.gold?.wins) return 'gold';
  if (m?.silver?.wins) return 'silver';
  return null;
}
