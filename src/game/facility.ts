/**
 * バトル施設「かざしるべの やかた」の しくみ（画面を もたない。テストで そのまま 動かせる）。
 * - たたかいかた: シングル（3 匹）と ダブル（4 匹・2 たい 2）。どちらも 7 せんで 1 ラウンド、ランク・どりょくち・AI の 上がりかたも おなじ
 * - ルール: 手持ちから 3 匹／4 匹（同じ種族・同じ もちものは だめ、ひんしと FACILITY_BANNED は 出せない）。レベルは 50 に そろえる
 * - レベルを そろえる: もとの モンスターは さわらず、写しを 作って レベル・けいけんち・HP を 50 の ものに する（どりょくち・せいかくは そのまま）
 * - あいて: シード つきの 乱数で、ラウンド（7 せん）ごとに 7 人を きめる。ラウンドが すすむと ランク・どりょくち・AI が 上がる
 *   （ラウンド 1 は どりょくち なしの ならし、2 は はんぶん、3 から ほんき。AI は 2、4 ラウンドめから 3）。
 *   ダブルの あいては ダブル向けの くみあわせ（FACILITY_DOUBLE_SETS）と、シングルの うち ダブルにも むくもの（fitsDoubles）から 4 匹。
 *   21 せんめ・49 せんめ（その あとは 49 せんごと）は やかたの あるじ（ダブルは 4 匹の てもち）
 * - きろく: BP は ふたつで ひとつ。れんしょう・さいこう きろく・あるじとの 勝ち負け（しるし）は たたかいかたごと（records.single / records.double）。
 *   ちょうせんの とちゅう（やすむ で セーブして おわる、つぎに つづきから）は 1 つだけ（challenge.format で どちらか）
 * - 「ミハテの ルール」（本編 ミハテの クリア後。ruleset: 'mihate'）: 出せるのは ミハテ図鑑の 種族だけ（MIHATE_RULE_BANNED は のぞく）。
 *   あいても ミハテ図鑑の 種族の くみあわせだけ、あるじは FACILITY_MASTER_MIHATE。レベル 50・シングル／ダブル・BP は おなじ。
 *   きろくは べつ（records とは べつの mihate[format]。challenge.ruleset で どちらか）
 */
import {
  EV_SPREADS, FACILITY_BANNED, FACILITY_CLASSES, FACILITY_DOUBLE_SETS, FACILITY_MASTER, FACILITY_MASTER_MIHATE, FACILITY_MASTER_UBERS,
  FACILITY_NAMES, FACILITY_POINTS, FACILITY_SETS, FACILITY_UBER_SETS, MIHATE_RULE_BANNED, resolveSetEvs, type FacilitySet,
} from '../data/facility';
import { DOUBLES_ARCHETYPES } from '../data/facilityDoubles';
import { MIHATE_DEX } from '../data/dexMihate';
import { expForLevel } from '../data/growth';
import { isSpread, MOVES, targetOf } from '../data/moves';
import type { Stats } from '../data/schema';
import { SPECIES } from '../data/species';
import type { SaveData } from '../save/save';
import type { TrainerDef } from '../world/types';
import { createMonster, fullHeal, isFainted, maxHp, speciesOf, type Monster } from './monster';

// ------------------------------------------------------------ ルール
/** たたかいかた（シングル = 3 匹で 1 たい 1、ダブル = 4 匹で 2 たい 2） */
export type FacilityFormat = 'single' | 'double';
export const FACILITY_FORMATS: readonly FacilityFormat[] = ['single', 'double'];
/** たたかいかたの よびな */
export const FORMAT_NAME: Record<FacilityFormat, string> = { single: 'シングル', double: 'ダブル' };

/** ルールの 組（open = かざしるべ、mihate = ミハテ、standard = いっぱんせん、factory = レンタルバトル、ubers = てんかいせん） */
export type FacilityRuleset = 'open' | 'mihate' | 'standard' | 'factory' | 'ubers';
export const RULESET_NAME: Record<FacilityRuleset, string> = {
  open: 'かざしるべの ルール',
  mihate: 'ミハテの ルール',
  standard: 'いっぱんせん',
  factory: 'レンタルバトル',
  ubers: 'てんかいせん',
};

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
  /** ルールの 組（省略は open） */
  ruleset?: FacilityRuleset;
  /** 出せる 種族（省略は ぜんぶ。あいての くみあわせも この 種族だけ） */
  allowed?: ReadonlySet<string>;
  /** 合計種族値の 上限（いっぱんせん: 574 以下。600族・準伝説・伝説を のぞく） */
  maxBst?: number;
  /** レンタルバトル（バトルファクトリー形式: 6匹から選んで 勝利後に相手と 1匹交換可） */
  rental?: boolean;
  /** 伝説・幻セット（FACILITY_UBER_SETS）を ランク 4〜5 に まぜる */
  allowUbers?: boolean;
  /** えらぶ 画面の 下に 出す よびな（省略は シングル／ダブル） */
  label?: string;
}

export const FACILITY_RULES: Record<FacilityFormat, FacilityRules> = {
  single: { format: 'single', teamSize: 3, level: 50, roundLength: 7, banned: FACILITY_BANNED },
  double: { format: 'double', teamSize: 4, level: 50, roundLength: 7, banned: FACILITY_BANNED },
};

const MIHATE_ALLOWED: ReadonlySet<string> = new Set(MIHATE_DEX);
/** 「ミハテの ルール」（シングル 3 匹・ダブル 4 匹。レベル 50） */
export const FACILITY_RULES_MIHATE: Record<FacilityFormat, FacilityRules> = {
  single: { ...FACILITY_RULES.single, banned: MIHATE_RULE_BANNED, ruleset: 'mihate', allowed: MIHATE_ALLOWED, label: 'ミハテの ルール・シングル' },
  double: { ...FACILITY_RULES.double, banned: MIHATE_RULE_BANNED, ruleset: 'mihate', allowed: MIHATE_ALLOWED, label: 'ミハテの ルール・ダブル' },
};

/** 「いっぱんせん」（種族値 574 以下限定。一般モンスターの 腕くらべ） */
export const FACILITY_RULES_STANDARD: Record<FacilityFormat, FacilityRules> = {
  single: { ...FACILITY_RULES.single, banned: [...FACILITY_BANNED, ...MIHATE_RULE_BANNED], ruleset: 'standard', maxBst: 574, label: 'いっぱんせん・シングル' },
  double: { ...FACILITY_RULES.double, banned: [...FACILITY_BANNED, ...MIHATE_RULE_BANNED], ruleset: 'standard', maxBst: 574, label: 'いっぱんせん・ダブル' },
};

/** 「レンタルバトル」（エメラルドのバトルファクトリー風: 6匹のレンタルから選び 勝利後に相手と1匹交換可） */
export const FACILITY_RULES_FACTORY: Record<FacilityFormat, FacilityRules> = {
  single: { ...FACILITY_RULES.single, ruleset: 'factory', rental: true, label: 'レンタルバトル・シングル' },
  double: { ...FACILITY_RULES.double, ruleset: 'factory', rental: true, label: 'レンタルバトル・ダブル' },
};

/** 「てんかいせん」（伝説・幻すべて解禁の 総力戦） */
export const FACILITY_RULES_UBERS: Record<FacilityFormat, FacilityRules> = {
  single: { ...FACILITY_RULES.single, banned: [], ruleset: 'ubers', allowUbers: true, label: 'てんかいせん・シングル' },
  double: { ...FACILITY_RULES.double, banned: [], ruleset: 'ubers', allowUbers: true, label: 'てんかいせん・ダブル' },
};

/** ルールの 組と たたかいかたから ルール */
export function rulesFor(format: FacilityFormat, ruleset: FacilityRuleset = 'open'): FacilityRules {
  const map = ruleset === 'mihate' ? FACILITY_RULES_MIHATE
    : ruleset === 'standard' ? FACILITY_RULES_STANDARD
    : ruleset === 'factory' ? FACILITY_RULES_FACTORY
    : ruleset === 'ubers' ? FACILITY_RULES_UBERS
    : FACILITY_RULES;
  return map[format] ?? FACILITY_RULES.single;
}

/** えらぶ 画面などの よびな（シングル／ダブル、特別ルールは その よびな） */
export function rulesName(rules: FacilityRules): string {
  return rules.label ?? FORMAT_NAME[rules.format];
}

const bstOf = (speciesId: string): number => SPECIES[speciesId]?.base.reduce((a, b) => a + b, 0) ?? 0;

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
export type TeamIssue = 'fainted' | 'banned' | 'outside' | 'dupSpecies' | 'dupItem' | 'size';

/** この 1 匹は 出られるか（ほかの 仲間との かさなりは みない）。outside は ルールの 種族（allowed）の 外 */
export function eligibility(m: Monster, rules: FacilityRules): 'ok' | 'fainted' | 'banned' | 'outside' {
  if (rules.banned.includes(m.species)) return 'banned';
  if (rules.maxBst !== undefined && bstOf(m.species) > rules.maxBst) return 'banned';
  if (rules.allowed && !rules.allowed.has(m.species)) return 'outside';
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

/**
 * ラウンドの AI レベル（シングル: 3 ラウンドめまで 2、その あと 3）。
 * ダブルは 2 体 ずつ 出るぶん 強い がわが おしきりやすく、同じ のぼりかたでは 1〜3 ラウンドめが やさしく なるので、1 ラウンド はやく 3 に する
 */
export function aiOf(round: number, format: FacilityFormat = 'single'): 2 | 3 {
  return round >= (format === 'double' ? 2 : 3) ? 3 : 2;
}

/**
 * ラウンドの どりょくちの かけりつ（シングル: 1 ラウンドめ 0・2 ラウンドめ 0.5・その あと 1）。あるじは いつも 1。
 * ダブルは すこし はやい（1 ラウンドめ 0.25・2 ラウンドめ 0.75・その あと 1）
 */
export function evScaleOf(round: number, format: FacilityFormat = 'single'): number {
  if (format === 'double') return round <= 0 ? 0.25 : round === 1 ? 0.75 : 1;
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

// ---- ダブルの くみあわせ
/** 天気・にわを よぶ 特性 */
const SETTER_ABILITY: Record<string, string> = {
  drought: 'weather', drizzle: 'weather', snow_warning: 'weather', sand_stream: 'weather',
  misty_surge: 'terrain', grassy_surge: 'terrain', electric_surge: 'terrain', psychic_surge: 'terrain',
};
/** ダブルで はたらく 技（場の 2 体を たすける・まもる・すばやさを かえる・かべ） */
const DOUBLES_SPECIAL = new Set([
  'protect', 'tailwind', 'trick_room', 'fake_out', 'ally_cheer', 'draw_fire', 'spread_guard', 'reflect', 'light_screen',
  'ally_switch', 'fast_guard', 'coaching', 'life_dew', 'pollen_puff', 'after_you', 'psych_up_ally', 'focus_fire',
]);

/**
 * シングルの くみあわせを ダブルでも つかうか: まとめて あたる 攻撃（威力 60 いじょう、または 相手 2 体の 能力を さげる もの）・
 * まもる・ダブルで はたらく 技・天気や にわを よぶ 技か 特性・すごみ・かみなりよせ／みずよせ の どれかが ある。
 */
export function fitsDoubles(s: FacilitySet): boolean {
  if (SETTER_ABILITY[s.ability] || s.ability === 'intimidate' || s.ability === 'storm_drain' || s.ability === 'lightning_rod') return true;
  return s.moves.some((id) => {
    const m = MOVES[id];
    if (!m) return false;
    if (m.cat !== 'status' && isSpread(targetOf(m)) && (m.power >= 60 || (!m.boostSelf && !!m.boosts))) return true;
    return !!m.weather || !!m.terrain || DOUBLES_SPECIAL.has(m.special ?? '');
  });
}

/**
 * ダブルの チームで 1 人だけに したい やくわり（天気・にわ・そよかぜマーチ・さかさまのへや・ひきつけ・おうえん）。
 * 2 体が おなじ 場を よんで けしあったり、ひきつけ どうしで ならんだり しないように つかう
 */
export function doubleRoles(s: FacilitySet): string[] {
  const out = new Set<string>();
  if (SETTER_ABILITY[s.ability]) out.add(SETTER_ABILITY[s.ability]);
  for (const id of s.moves) {
    const m = MOVES[id];
    if (!m) continue;
    if (m.weather) out.add('weather');
    if (m.terrain) out.add('terrain');
    if (m.special === 'tailwind' || m.special === 'trick_room' || m.special === 'draw_fire' || m.special === 'ally_cheer') out.add(m.special);
  }
  return [...out];
}

/**
 * たたかいかたごとの くみあわせ（ダブル向けの ものは シングルから つかう ものの 2 ばい 出やすい）。
 * ルールに 出せる 種族（allowed）が あれば その 種族の ものだけ（ミハテの ルール）
 */
export function setPool(rules: FacilityRules): { set: FacilitySet; w: number }[] {
  const ok = (x: FacilitySet) => !rules.banned.includes(x.species)
    && (!rules.allowed || rules.allowed.has(x.species))
    && (rules.maxBst === undefined || bstOf(x.species) <= rules.maxBst);
  const singles = FACILITY_SETS.filter(ok);
  const ubers = rules.allowUbers ? FACILITY_UBER_SETS.filter(ok) : [];
  if (rules.format === 'single') {
    return [...singles.map((set) => ({ set, w: 1 })), ...ubers.map((set) => ({ set, w: 2 }))];
  }
  return [
    ...FACILITY_DOUBLE_SETS.filter(ok).map((set) => ({ set, w: 2 })),
    ...singles.filter(fitsDoubles).map((set) => ({ set, w: 1 })),
    ...ubers.filter(fitsDoubles).map((set) => ({ set, w: 2 })),
  ];
}
const POOLS = new Map<string, { set: FacilitySet; w: number }[]>();

/** ランク t の くみあわせを 3:1 で t と t-1 から えらぶ（ランク 1 は 1 だけ） */
function candidates(tier: number, rules: FacilityRules): { v: FacilitySet; w: number }[] {
  const key = `${rules.ruleset ?? 'open'}:${rules.format}`;
  let pool = POOLS.get(key);
  if (!pool) POOLS.set(key, (pool = setPool(rules)));
  const near = pool.filter((p) => p.set.tier === tier || p.set.tier === tier - 1);
  // maxBst ルールでは ランク 5 が薄くなりうるので、足りなければ ランク 4・3 からも補う
  const list = near.length >= rules.teamSize * 3 ? near : pool.filter((p) => p.set.tier <= tier);
  return list.map((p) => ({ v: p.set, w: (p.set.tier === tier ? 3 : 1) * p.w }));
}

/**
 * 1 人ぶんの チーム（チームの中で 種族・もちものが かさならない。ラウンドの中で 出た 種族は できるだけ さける）。
 * ダブルは さらに doubleRoles が かさならないように（どうしても なければ かさなって よい）
 */
function pickTeam(rng: () => number, tier: number, used: Set<string>, rules: FacilityRules): FacilitySet[] {
  const dbl = rules.format === 'double';
  if (dbl && tier >= 3 && rules.teamSize === 4 && rng() < 0.35) {
    const banned = new Set(rules.banned);
    const fitsArch = (s: FacilitySet) => {
      if (banned.has(s.species)) return false;
      if (rules.allowed && !rules.allowed.has(s.species)) return false;
      if (rules.maxBst != null) {
        const sp = SPECIES[s.species];
        if (!sp) return false;
        const bst = sp.base.reduce((a, b) => a + b, 0);
        if (bst > rules.maxBst) return false;
      }
      return true;
    };
    const legal = DOUBLES_ARCHETYPES.filter((a) => (a.tier === tier || a.tier === tier - 1)
      && a.sets.every(fitsArch)
      && a.sets.every((s) => !used.has(s.species)));
    if (legal.length) {
      const arch = pickWeighted(rng, legal.map((v) => ({ v, w: v.tier === tier ? 3 : 1 })));
      for (const s of arch.sets) used.add(s.species);
      return [...arch.sets];
    }
  }
  const all = candidates(tier, rules);
  const team: FacilitySet[] = [];
  const roles = new Set<string>();
  for (let k = 0; k < rules.teamSize; k++) {
    const fits = (c: FacilitySet, avoidUsed: boolean, avoidRoles: boolean) => !team.some((t) => t.species === c.species || t.item === c.item)
      && (!avoidUsed || !used.has(c.species)) && (!avoidRoles || !doubleRoles(c).some((r) => roles.has(r)));
    // ダブルは やくわりが かさならない ことを ラウンドで 種族が かさならない ことより 先に まもる
    let pool = all.filter((c) => fits(c.v, true, dbl));
    if (!pool.length && dbl) pool = all.filter((c) => fits(c.v, false, true));
    if (!pool.length) pool = all.filter((c) => fits(c.v, true, false));
    if (!pool.length) pool = all.filter((c) => fits(c.v, false, false));
    const s = pickWeighted(rng, pool);
    team.push(s);
    used.add(s.species);
    if (dbl) for (const r of doubleRoles(s)) roles.add(r);
  }
  return team;
}

/** いっぱんせん（種族値 574 以下）用の 金あるじ チーム（銀は FACILITY_MASTER.silver がそのまま 574 以下） */
const STANDARD_GOLD_SINGLE: readonly FacilitySet[] = [
  { tier: 5, species: 'kenkadako', ability: 'aerilate', item: 'one_scarf', nature: 'ようき', ev: 'AS', moves: ['zenryoku_randa', 'nobori_kiryuu', 'mochimono_otoshi', 'togari_iwa'] },
  { tier: 5, species: 'shiokaze', ability: 'multiscale', item: 'one_glasses', nature: 'おくびょう', ev: 'CS', moves: ['hoshifuru_ryuu', 'uminari_ikari', 'hibikiwataru_koe', 'reiki_beam'] },
  { tier: 5, species: 'kazebukuro', ability: 'aerilate', item: 'wide_lens', nature: 'おくびょう', ev: 'CS', moves: ['hibikiwataru_koe', 'ookaze_uzu', 'reiki_beam', 'hane_tatamu'] },
];
const STANDARD_GOLD_DOUBLE: readonly FacilitySet[] = [
  { tier: 5, species: 'kenkadako', ability: 'aerilate', item: 'clear_amulet', nature: 'ようき', ev: 'AS', moves: ['bikkuri_pachin', 'soyokaze_march', 'zenryoku_randa', 'gacchiri_guard'] },
  { tier: 5, species: 'raiun', ability: 'drizzle', item: 'amaoto_rock', nature: 'ひかえめ', ev: 'CS', moves: ['ooikazuchi', 'ookaze_uzu', 'reiki_beam', 'gacchiri_guard'] },
  { tier: 5, species: 'shiokaze', ability: 'swift_swim', item: 'wide_lens', nature: 'ひかえめ', ev: 'CS', moves: ['uminari_ikari', 'hoshifuru_ryuu', 'shimokaze', 'gacchiri_guard'] },
  { tier: 5, species: 'kazebukuro', ability: 'aerilate', item: 'super_belt', nature: 'おくびょう', ev: 'CS', moves: ['hibikiwataru_koe', 'reiki_beam', 'kogarashi_yaiba', 'gacchiri_guard'] },
];

/** あるじの てもち（たたかいかた・しるし・ルールの 組で ちがう） */
export function masterTeam(kind: MasterKind, format: FacilityFormat, ruleset: FacilityRuleset = 'open'): readonly FacilitySet[] {
  if (ruleset === 'ubers') return format === 'double' ? FACILITY_MASTER_UBERS.double[kind] : FACILITY_MASTER_UBERS[kind];
  if (ruleset === 'standard' && kind === 'gold') return format === 'double' ? STANDARD_GOLD_DOUBLE : STANDARD_GOLD_SINGLE;
  const M = ruleset === 'mihate' ? FACILITY_MASTER_MIHATE : FACILITY_MASTER;
  return format === 'double' ? M.double[kind] : M[kind];
}

/** どりょくちを k ばいに（4 の ばいすうに きりすて） */
function scaleEvs(ev: Partial<Stats>, k: number): Partial<Stats> {
  const out: Partial<Stats> = {};
  for (const [stat, v] of Object.entries(ev) as [keyof Stats, number][]) out[stat] = Math.floor((v * k) / 4) * 4;
  return out;
}

/** FacilitySet から レベルをそろえた Monster を 1 匹つくる（レンタルバトルの ドラフト・勝利後交換用） */
export function monsterFromSet(s: FacilitySet, level = 50, evScale = 1, seed = 1): Monster {
  const rng = seededRng(seed);
  const sp = SPECIES[s.species];
  const hidden = !!sp?.hidden && s.ability === sp.hidden && !sp.abilities.includes(s.ability);
  const m = createMonster(s.species, level, {
    nature: s.nature,
    hidden,
    item: s.item,
    moves: [...s.moves],
    evs: scaleEvs(resolveSetEvs(s), evScale),
    shinyChance: 0,
    rng,
  });
  m.ability = s.ability;
  m.hiddenAbility = hidden;
  fullHeal(m);
  return m;
}

/** レンタルバトル: シードと ラウンドに応じた レンタル候補（既定 6 匹。種族・もちもの重複なし） */
export function rentalDraft(seed: number, round: number, rules: FacilityRules, count = 6): Monster[] {
  const rng = seededRng(mixSeed(seed, round, rules.format === 'double' ? 0xfac2 : 0xfac1));
  const tier = Math.min(5, Math.max(2, round + 2));
  const all = candidates(tier, rules);
  const picked: FacilitySet[] = [];
  for (let k = 0; k < count; k++) {
    let pool = all.filter((c) => !picked.some((p) => p.species === c.v.species || p.item === c.v.item));
    if (!pool.length) pool = all.filter((c) => !picked.some((p) => p.species === c.v.species));
    if (!pool.length) break;
    picked.push(pickWeighted(rng, pool));
  }
  const evScale = Math.max(0.5, evScaleOf(round, rules.format));
  return picked.map((s, i) => monsterFromSet(s, rules.level, evScale, mixSeed(seed, round, i + 11)));
}

/** レンタルバトル: 勝利後に 自分の 1 匹と 相手の 1 匹を 交換した 新しいチームを返す（種族・道具の重複は不可） */
export function swapRental(team: Monster[], outIndex: number, incoming: Monster, level = 50): Monster[] | null {
  if (outIndex < 0 || outIndex >= team.length) return null;
  const others = team.filter((_, i) => i !== outIndex);
  if (others.some((m) => m.species === incoming.species)) return null;
  if (incoming.item && others.some((m) => m.item === incoming.item)) return null;
  const next = team.map((m) => flatLevelCopy(m, level));
  next[outIndex] = flatLevelCopy(incoming, level);
  return next;
}

function toTrainer(id: string, cls: string, name: string, sprite: string, sets: readonly FacilitySet[], ai: 0 | 1 | 2 | 3,
  rules: FacilityRules, intro: string, lose: string, evScale: number, bgm?: string): TrainerDef {
  return {
    id, cls, name, sprite, ai, intro, lose, after: lose, prize: 0, bgm,
    ...(rules.format === 'double' ? { format: 'double' as const } : {}),
    party: sets.map((s) => ({
      species: s.species, level: rules.level, moves: [...s.moves], item: s.item, ability: s.ability, nature: s.nature,
      evs: scaleEvs(EV_SPREADS[s.ev], evScale),
    })),
  };
}

const RULESET_SALT: Record<FacilityRuleset, number> = { open: 0, mihate: 0x3a7e, standard: 0x57ad, factory: 0xfac7, ubers: 0x0be5 };

/** そのラウンドの 7 人（シードと ラウンドで きまる。ダブルは べつの ならび） */
export function roundOpponents(seed: number, round: number, rules: FacilityRules): FacilityOpponent[] {
  const salt = rules.format === 'double' ? 0xd0b1e : 0x5eed;
  const rSalt = RULESET_SALT[rules.ruleset ?? 'open'];
  const rng = seededRng(rSalt ? mixSeed(seed, round, salt, rSalt) : mixSeed(seed, round, salt));
  const tier = tierOf(round);
  const ai = aiOf(round, rules.format);
  const used = new Set<string>();
  const usedNames = new Set<string>();
  const out: FacilityOpponent[] = [];
  // あるじの ラウンドは、あるじの 種族を さきに よけておく
  for (let k = 0; k < rules.roundLength; k++) {
    const m = masterAt(round * rules.roundLength + k + 1);
    if (m) for (const s of masterTeam(m, rules.format, rules.ruleset)) used.add(s.species);
  }
  for (let k = 0; k < rules.roundLength; k++) {
    const battleNo = round * rules.roundLength + k + 1;
    const master = masterAt(battleNo);
    if (master) {
      const sets = [...masterTeam(master, rules.format, rules.ruleset)];
      const intro = rules.format === 'double' ? FACILITY_MASTER.introDouble[master] : FACILITY_MASTER.intro[master];
      out.push({
        battleNo, master, sets,
        trainer: toTrainer(`facility_master_${master}`, FACILITY_MASTER.cls, FACILITY_MASTER.name, FACILITY_MASTER.sprite, sets, 3, rules,
          intro, FACILITY_MASTER.lose[master], 1, master === 'gold' ? 'champion_battle' : 'leader_battle'),
      });
      continue;
    }
    const classes = FACILITY_CLASSES.filter((c) => c.minTier <= tier);
    const c = classes[Math.floor(rng() * classes.length)];
    const names = FACILITY_NAMES[c.names].filter((n) => !usedNames.has(n));
    const name = names[Math.floor(rng() * names.length)] ?? FACILITY_NAMES[c.names][0];
    usedNames.add(name);
    const sets = pickTeam(rng, tier, used, rules);
    out.push({ battleNo, master: null, sets, trainer: toTrainer(`facility_${battleNo}`, c.cls, name, c.sprite, sets, ai, rules, c.intro, c.lose, evScaleOf(round, rules.format)) });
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
  /** ルールの 組（省略は open） */
  ruleset?: FacilityRuleset;
  /** えらんだ 3 匹（ダブルは 4 匹）の もとの uid（並び順） */
  uids: string[];
  /** レベルを そろえた 写し（はじめに 作る。とちゅうで 手持ちが かわっても これで たたかう） */
  team: Monster[];
  /** この ちょうせんで かった 数 */
  wins: number;
  seed: number;
  /** active: たたかっている とちゅう（この まま 読みこまれたら とちゅうで おわった あつかい） / resting: やすむ で セーブした */
  status: 'active' | 'resting';
}

export interface MasterRecord { wins: number; losses: number }

/** たたかいかた 1 つぶんの きろく */
export interface FacilityRecord {
  /** さいこう れんしょう */
  best: number;
  /** さいごに おわった ちょうせんの れんしょう */
  last: number;
  /** あるじとの きろく（かった・まけた かず。かつと トレーナーカードに しるし） */
  master: Record<MasterKind, MasterRecord>;
}

export type ExtraRuleset = 'standard' | 'factory' | 'ubers';

/**
 * save.facility。v1（シングル だけの ころ）は あるじの きろくが 上の だんの `master` に あった。
 * v2 で たたかいかたごとの records[format].master に うつした（getFacility が 読むときに うつす）
 */
export interface FacilitySave {
  v: 2;
  /** もっている BP（すべての ルールで ひとつ） */
  points: number;
  /** これまでに もらった BP の ごうけい */
  earned: number;
  records: Record<FacilityFormat, FacilityRecord>;
  /** 「ミハテの ルール」の きろく（はじめて いどむまで 無い。recordOf で 読む） */
  mihate?: Record<FacilityFormat, FacilityRecord>;
  /** フロンティア追加モード（standard / factory / ubers）の きろく */
  extra?: Partial<Record<ExtraRuleset, Record<FacilityFormat, FacilityRecord>>>;
  /** ちょうせんの とちゅう（どれか 1 つ） */
  challenge: FacilityChallenge | null;
  /** バトルチームプリセット（最大 8 チーム。src/game/battleTeams.ts） */
  teams?: ({
    name: string;
    format: FacilityFormat | 'ranked';
    members: string[];
    customMonsters?: Monster[];
    sourceRentalId?: string;
  } | null)[];
  /** 種族別リボン記録（種族 id -> RibbonId[]。src/game/ribbons.ts） */
  ribbons?: Record<string, string[]>;
  /** オールスターとうぎじょう（PWT）の記録（src/game/tournament.ts） */
  pwt?: Record<string, { single: number; double: number }>;
  /** 6→3 見せ合いランクバトルの記録（src/game/ranked.ts） */
  ranked?: {
    rating: number;
    peakRating: number;
    wins: number;
    losses: number;
    lastOpponentId?: string;
    history: {
      opponentId: string;
      opponentName: string;
      archetype: string;
      won: boolean;
      delta: number;
      ratingAfter: number;
      opponentRating?: number;
      cpuPickedSpecies?: string[];
      playerPickedSpecies?: string[];
    }[];
  };
}

const newRecord = (): FacilityRecord => ({ best: 0, last: 0, master: { silver: { wins: 0, losses: 0 }, gold: { wins: 0, losses: 0 } } });

export function newFacility(): FacilitySave {
  return { v: 2, points: 0, earned: 0, records: { single: newRecord(), double: newRecord() }, challenge: null };
}

const count = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

function fillRecord(r: Partial<FacilityRecord> | undefined): FacilityRecord {
  const m = r?.master;
  return {
    best: count(r?.best), last: count(r?.last),
    master: { silver: { wins: count(m?.silver?.wins), losses: count(m?.silver?.losses) }, gold: { wins: count(m?.gold?.wins), losses: count(m?.gold?.losses) } },
  };
}

/** save.facility を 読む（無ければ 作る。古い セーブ〈v1〉や 足りない 項目も ここで うめる） */
export function getFacility(save: SaveData): FacilitySave {
  // おなじ 入れものを つかいつづける（よびだすたびに 作りなおさない）。足りない 項目だけ うめる
  const f = (save.facility ??= newFacility()) as FacilitySave & { v?: number; master?: Partial<Record<MasterKind, Partial<MasterRecord>>> };
  if (f.v === 2 && f.records?.single?.master && f.records?.double?.master && f.challenge !== undefined) return f;
  const raw = (f.records ?? {}) as Partial<Record<FacilityFormat, Partial<FacilityRecord>>>;
  // v1: あるじの きろくは シングルの もの
  const single: Partial<FacilityRecord> = { ...raw.single, master: (raw.single?.master ?? f.master) as FacilityRecord['master'] | undefined };
  f.records = { single: fillRecord(single), double: fillRecord(raw.double) };
  delete f.master;
  f.v = 2;
  f.points = count(f.points);
  f.earned = count(f.earned);
  f.challenge ??= null;
  if (f.challenge && !FACILITY_FORMATS.includes(f.challenge.format)) f.challenge.format = 'single';
  return f;
}

/** ルールの 組と たたかいかたの きろく（追加ルールは はじめて よんだ ときに 作る） */
export function recordOf(f: FacilitySave, format: FacilityFormat, ruleset: FacilityRuleset = 'open'): FacilityRecord {
  if (ruleset === 'open') return f.records[format];
  if (ruleset === 'mihate') {
    const m = (f.mihate ??= { single: newRecord(), double: newRecord() });
    m.single = fillRecord(m.single);
    m.double = fillRecord(m.double);
    return m[format];
  }
  const ex = (f.extra ??= {});
  const cur = (ex[ruleset] ??= { single: newRecord(), double: newRecord() });
  cur.single = fillRecord(cur.single);
  cur.double = fillRecord(cur.double);
  return cur[format];
}

/** その ちょうせんの ルール */
export function challengeRules(ch: FacilityChallenge): FacilityRules {
  return rulesFor(ch.format, ch.ruleset);
}

/** ちょうせんを はじめる（えらんだ 3 匹・4 匹の 写しを 作る）。seed は 呼ぶ側が きめる（テストで そろえるため） */
export function startChallenge(save: SaveData, picked: Monster[], rules: FacilityRules, seed: number): FacilityChallenge {
  const f = getFacility(save);
  const ch: FacilityChallenge = {
    format: rules.format, uids: picked.map((m) => m.uid), team: picked.map((m) => flatLevelCopy(m, rules.level)), wins: 0, seed: seed >>> 0, status: 'active',
    ...(rules.ruleset && rules.ruleset !== 'open' ? { ruleset: rules.ruleset } : {}),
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
  const rec = recordOf(f, ch.format, ch.ruleset);
  const newBest = ch.wins > rec.best;
  if (newBest) rec.best = ch.wins;
  const m = masterAt(battleNo);
  const firstMasterWin = !!m && rec.master[m].wins === 0;
  if (m) rec.master[m].wins++;
  const roundClear = battleNo % rules.roundLength === 0;
  // ラウンド制覇・あるじ撃破時に出場種族へリボンを刻印
  if (roundClear || m) {
    const rs = ch.ruleset ?? 'open';
    const rib = rs === 'open' ? (ch.format === 'double' ? 'open_double' : 'open_single')
      : rs === 'mihate' ? (ch.format === 'double' ? 'mihate_double' : 'mihate_single')
      : rs;
    const map = (f.ribbons ??= {});
    for (const mon of ch.team) {
      const list = (map[mon.species] ??= []);
      if (!list.includes(rib)) list.push(rib);
    }
  }
  return { ...pts, battleNo, roundClear, masterKind: m, firstMasterWin, newBest };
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
  const rec = recordOf(f, ch?.format ?? 'single', ch?.ruleset);
  rec.last = streak;
  if (streak > rec.best) rec.best = streak;
  let firstMasterLoss: MasterKind | null = null;
  if (lostTo) {
    if (rec.master[lostTo].losses === 0) firstMasterLoss = lostTo;
    rec.master[lostTo].losses++;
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

/** トレーナーカードの しるし（その たたかいかたで あるじに かった いちばん よい もの。やかたに 入る まえは なし） */
export function facilitySymbol(save: SaveData, format: FacilityFormat = 'single'): MasterKind | null {
  if (!save.facility) return null;
  const m = getFacility(save).records[format].master;
  if (m.gold.wins) return 'gold';
  if (m.silver.wins) return 'silver';
  return null;
}
