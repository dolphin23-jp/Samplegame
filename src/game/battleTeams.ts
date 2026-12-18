/**
 * バトルチームプリセット（最大 8 チーム保存・手持ち＋ボックス横断呼出・レンタル構築のコピー＆改変）。
 * - 通常チーム: UID でメンバーを参照するため、ボックスへ預けたり順番を入れ替えてもチームが壊れない。
 * - カスタムチーム（customMonsters）: レンタル構築などを独立 Lv50 コピーとして保存し、
 *   ストーリーの手持ち・ボックスや所持アイテムに影響を与えずに、種族入替・技・持ち物・特性・性格・努力値・並び順を自由に改変できる。
 */
import { FACILITY_BANNED, FACILITY_SETS, type FacilitySet } from '../data/facility';
import { ITEM_LIST, ITEMS } from '../data/items';
import { EXTRA_COMPETITIVE_SETS } from '../data/rankedSets';
import type { RankedOpponentTeam } from '../data/rankedTeams';
import { SPECIES, SPECIES_LIST } from '../data/species';
import type { SaveData } from '../save/save';
import {
  canAdd, flatLevelCopy, FORMAT_NAME, getFacility, monsterFromSet,
  type FacilityFormat, type FacilityRules, type TeamIssue,
} from './facility';
import { createMonster, displayName, fullHeal, newUid, type Monster } from './monster';
import { buildSampleRoster, preparePlayerRoster, rankedRules } from './ranked';

export const BATTLE_TEAM_SLOTS = 8;

/** バトルチームの形式（single = 3 匹 / double = 4 匹 / ranked = 6 体見せ合い用 3〜6 匹） */
export type BattleTeamFormat = FacilityFormat | 'ranked';

export const BATTLE_TEAM_FORMAT_NAME: Record<BattleTeamFormat, string> = {
  ...FORMAT_NAME,
  ranked: 'ランク6体',
};

export interface BattleTeam {
  name: string;
  format: BattleTeamFormat;
  /** Monster.uid の並び（シングルは 3 匹・ダブルは 4 匹・ランクは 3〜6 匹） */
  members: string[];
  /** レンタル構築からコピーして保存した独立 Lv50 メンバー（存在するときはこちらを優先解決し、自由に改変可能） */
  customMonsters?: Monster[];
  /** コピー元レンタル構築の ID（任意のメタ情報） */
  sourceRentalId?: string;
}

export const TEAM_PRESET_NAMES: readonly string[] = [
  'お気に入り', 'ランク用', 'シングル用', 'ダブル用', 'あめ・かぜ', 'さかさま部屋', 'いっぱんせん', 'てんかいせん', 'トーナメント',
];

export function defaultTeamName(slot: number, format: BattleTeamFormat): string {
  return `チーム${slot + 1} (${BATTLE_TEAM_FORMAT_NAME[format]})`;
}

/** レンタル由来の独立カスタムチームかどうか */
export function isCustomBattleTeam(team: BattleTeam | null | undefined): boolean {
  return !!team && Array.isArray(team.customMonsters) && team.customMonsters.length > 0;
}

/** 手持ち＋全ボックスの所持モンスター（タマゴを除く） */
export function allOwnedMonsters(save: SaveData): Monster[] {
  const out: Monster[] = [];
  for (const m of save.party) if (m && !m.egg) out.push(m);
  for (const box of save.boxes) for (const m of box) if (m && !m.egg) out.push(m);
  return out;
}

/** UID から手持ち・ボックス内のモンスターを探す */
export function findOwnedMonster(save: SaveData, uid: string): Monster | undefined {
  for (const m of save.party) if (m?.uid === uid && !m.egg) return m;
  for (const box of save.boxes) for (const m of box) if (m?.uid === uid && !m.egg) return m;
  return undefined;
}

/** チームの表示用モンスター一覧を取得する（カスタムチームは customMonsters、通常チームは所持個体から解決） */
export function teamDisplayMonsters(save: SaveData, team: BattleTeam): (Monster | undefined)[] {
  if (isCustomBattleTeam(team)) return team.customMonsters!.map((m) => m);
  return team.members.map((uid) => findOwnedMonster(save, uid));
}

/** 保存済みバトルチーム 8 枠を返す */
export function getBattleTeams(save: SaveData): (BattleTeam | null)[] {
  const f = getFacility(save);
  const raw = f.teams ?? [];
  return Array.from({ length: BATTLE_TEAM_SLOTS }, (_, i) => {
    const t = raw[i];
    if (!t) return null;
    const hasCustom = Array.isArray(t.customMonsters) && t.customMonsters.length > 0;
    const hasMembers = Array.isArray(t.members) && t.members.length > 0;
    if (!hasCustom && !hasMembers) return null;
    const format: BattleTeamFormat = t.format === 'ranked' ? 'ranked' : t.format === 'double' ? 'double' : 'single';
    const customMonsters = hasCustom
      ? t.customMonsters!.filter((m) => m && typeof m.species === 'string' && !!SPECIES[m.species]).map((m) => structuredClone(m))
      : undefined;
    const members = customMonsters?.length
      ? customMonsters.map((m) => m.uid)
      : [...t.members];
    if (!members.length) return null;
    return {
      name: t.name || defaultTeamName(i, format),
      format,
      members,
      ...(customMonsters?.length ? { customMonsters } : {}),
      ...(t.sourceRentalId ? { sourceRentalId: t.sourceRentalId } : {}),
    };
  });
}

/** 指定スロット（0..7）にチームを保存する */
export function saveBattleTeam(save: SaveData, slot: number, team: BattleTeam): void {
  if (slot < 0 || slot >= BATTLE_TEAM_SLOTS) return;
  const f = getFacility(save);
  const list = getBattleTeams(save);
  const customMonsters = team.customMonsters?.length
    ? team.customMonsters.slice(0, 6).map((m) => flatLevelCopy(m, 50))
    : undefined;
  const members = customMonsters?.length
    ? customMonsters.map((m) => m.uid)
    : [...team.members];
  list[slot] = {
    name: team.name.trim() || defaultTeamName(slot, team.format),
    format: team.format,
    members,
    ...(customMonsters?.length ? { customMonsters } : {}),
    ...(team.sourceRentalId ? { sourceRentalId: team.sourceRentalId } : {}),
  };
  f.teams = list;
}

/** 指定スロット（0..7）のチームを削除する */
export function deleteBattleTeam(save: SaveData, slot: number): void {
  if (slot < 0 || slot >= BATTLE_TEAM_SLOTS) return;
  const f = getFacility(save);
  const list = getBattleTeams(save);
  list[slot] = null;
  f.teams = list;
}

/** 手持ちの先頭から形式に合う人数（シングル 3 / ダブル 4 / ランク 3〜6 匹）でチームを組んで保存する */
export function saveCurrentPartyAsTeam(save: SaveData, slot: number, format: BattleTeamFormat, name?: string): BattleTeam | null {
  const minNeed = format === 'double' ? 4 : 3;
  const maxTake = format === 'ranked' ? 6 : minNeed;
  const picked = save.party.filter((m) => m && !m.egg).slice(0, maxTake);
  if (picked.length < minNeed) return null;
  const team: BattleTeam = {
    name: name ?? defaultTeamName(slot, format),
    format,
    members: picked.map((m) => m.uid),
  };
  saveBattleTeam(save, slot, team);
  return team;
}

/** レンタル構築名をチーム名向けにコンパクト整形する */
function rentalDefaultTeamName(rental: RankedOpponentTeam): string {
  const raw = rental.archetype.trim();
  return raw.length > 14 ? raw.slice(0, 14) : raw;
}

/**
 * 公式レンタル 6 体構築を自分のバトルチーム枠（0..7）へ独立コピー保存する。
 * ストーリーの手持ち・ボックスには一切触れず、保存後は技・持ち物・特性・性格・努力値・種族を自由に改変できる。
 */
export function copyRentalToBattleTeam(
  save: SaveData,
  rental: RankedOpponentTeam,
  slot: number,
  name?: string,
  seed = Date.now() >>> 0,
): BattleTeam | null {
  if (slot < 0 || slot >= BATTLE_TEAM_SLOTS) return null;
  const roster = buildSampleRoster(rental, seed).map((m) => {
    const copy = flatLevelCopy(m, 50);
    copy.uid = newUid();
    return copy;
  });
  const team: BattleTeam = {
    name: (name?.trim() || rentalDefaultTeamName(rental)),
    format: 'ranked',
    members: roster.map((m) => m.uid),
    customMonsters: roster,
    sourceRentalId: rental.id,
  };
  saveBattleTeam(save, slot, team);
  return getBattleTeams(save)[slot];
}

/** 最初に空いているバトルチームスロット番号（0..7）を返す。すべて埋まっていれば -1 */
export function firstEmptyBattleTeamSlot(save: SaveData): number {
  return getBattleTeams(save).findIndex((t) => !t);
}

/** 既存の通常バトルチーム（手持ち・ボックス参照）を独立改変可能なカスタムチームへ変換コピーする */
export function convertTeamToCustomCopy(save: SaveData, slot: number): BattleTeam | null {
  const t = getBattleTeams(save)[slot];
  if (!t) return null;
  if (isCustomBattleTeam(t)) return t;
  const resolved = resolveRankedBattleTeam(save, t);
  if (!resolved.monsters.length) return null;
  const copies = resolved.monsters.slice(0, 6).map((m) => {
    const c = flatLevelCopy(m, 50);
    c.uid = newUid();
    return c;
  });
  const next: BattleTeam = {
    name: t.name,
    format: 'ranked',
    members: copies.map((m) => m.uid),
    customMonsters: copies,
  };
  saveBattleTeam(save, slot, next);
  return getBattleTeams(save)[slot];
}

// ------------------------------------------------------------ カスタムチーム改変ヘルパー
let cachedLegalHeldItems: string[] | null = null;
/** 対戦で持たせられる全もちもの（held 属性つきアイテム・きのみ）の ID 一覧 */
export function allLegalHeldItems(): string[] {
  if (!cachedLegalHeldItems) {
    cachedLegalHeldItems = ITEM_LIST.filter((it) => !!it.held).map((it) => it.id);
  }
  return cachedLegalHeldItems;
}

let cachedRankedSpecies: string[] | null = null;
/** ランクバトル標準ルール（禁止伝説除外）で使用可能な全種族 ID（最終進化を優先し、図鑑順） */
export function allRankedLegalSpecies(): string[] {
  if (!cachedRankedSpecies) {
    const banned = new Set(FACILITY_BANNED);
    const finals: string[] = [];
    const preEvos: string[] = [];
    for (const sp of SPECIES_LIST) {
      if (banned.has(sp.id)) continue;
      if (sp.evo && sp.evo.length > 0) preEvos.push(sp.id);
      else finals.push(sp.id);
    }
    cachedRankedSpecies = [...finals, ...preEvos];
  }
  return cachedRankedSpecies;
}

let cachedDefaultSetBySpecies: Map<string, FacilitySet> | null = null;
function defaultCompetitiveSetFor(speciesId: string): FacilitySet | undefined {
  if (!cachedDefaultSetBySpecies) {
    cachedDefaultSetBySpecies = new Map();
    for (const s of EXTRA_COMPETITIVE_SETS) {
      if (!cachedDefaultSetBySpecies.has(s.species)) cachedDefaultSetBySpecies.set(s.species, s);
    }
    for (const s of FACILITY_SETS) {
      if (!cachedDefaultSetBySpecies.has(s.species)) cachedDefaultSetBySpecies.set(s.species, s);
    }
  }
  return cachedDefaultSetBySpecies.get(speciesId);
}

/**
 * カスタムチームのメンバー入替用に、指定種族の Lv50 合法モンスターを生成する。
 * 競技用セットが存在する種族は即戦力の基本型（重複持ち物は自動で外す）で初期化し、
 * それ以外の種族も Lv50 習得技と標準努力値で生成する。
 */
export function buildLegalCustomMember(
  speciesId: string,
  opts: { usedItems?: ReadonlySet<string>; seed?: number } = {},
): Monster | null {
  const sp = SPECIES[speciesId];
  if (!sp || FACILITY_BANNED.includes(speciesId)) return null;
  const set = defaultCompetitiveSetFor(speciesId);
  let mon: Monster;
  if (set) {
    mon = monsterFromSet(set, 50, 1, opts.seed ?? ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0));
  } else {
    mon = createMonster(speciesId, 50);
  }
  mon.uid = newUid();
  if (mon.item && opts.usedItems?.has(mon.item)) {
    mon.item = null;
  }
  fullHeal(mon);
  return mon;
}

/** カスタムチームの指定メンバーへもちものを装備する（バッグ非消費・held アイテムのみ許可） */
export function setCustomTeamMemberItem(monsters: Monster[], index: number, itemId: string | null): boolean {
  const m = monsters[index];
  if (!m) return false;
  if (itemId !== null && !ITEMS[itemId]?.held) return false;
  if (m.item === itemId) return false;
  m.item = itemId;
  return true;
}

/** カスタムチームの指定スロットを別のモンスター（Lv50 写し）で差し替える */
export function replaceCustomTeamMember(monsters: Monster[], index: number, next: Monster): boolean {
  if (index < 0 || index >= monsters.length) return false;
  const copy = flatLevelCopy(next, 50);
  copy.uid = newUid();
  monsters[index] = copy;
  return true;
}

/** カスタムチームのメンバー順を入れ替える */
export function swapCustomTeamOrder(monsters: Monster[], indexA: number, indexB: number): boolean {
  if (indexA < 0 || indexB < 0 || indexA >= monsters.length || indexB >= monsters.length || indexA === indexB) return false;
  const tmp = monsters[indexA];
  monsters[indexA] = monsters[indexB];
  monsters[indexB] = tmp;
  return true;
}

/** チーム内で他のメンバーが既に使用しているもちもの（itemId -> 持ち主表示名）を返す */
export function duplicateItemOwners(monsters: readonly Monster[], excludeIdx: number): Map<string, string> {
  const map = new Map<string, string>();
  monsters.forEach((m, i) => {
    if (i === excludeIdx || !m?.item) return;
    if (!map.has(m.item)) map.set(m.item, displayName(m));
  });
  return map;
}

/** チーム内で他のメンバーが既に使用している種族 ID 集合を返す */
export function duplicateSpeciesSet(monsters: readonly Monster[], excludeIdx: number): Set<string> {
  const set = new Set<string>();
  monsters.forEach((m, i) => {
    if (i !== excludeIdx && m?.species) set.add(m.species);
  });
  return set;
}

// ------------------------------------------------------------ 解決・検証
export interface ResolvedBattleTeam {
  monsters: Monster[];
  missing: number;
  issue: TeamIssue | null;
  ready: boolean;
}

/** 保存済みチームを現在の手持ち＋ボックス（またはカスタムコピー）から解決し、指定ルールへの適合を検証する */
export function resolveBattleTeam(save: SaveData, team: BattleTeam, rules: FacilityRules): ResolvedBattleTeam {
  const monsters: Monster[] = [];
  let missing = 0;
  let issue: TeamIssue | null = null;
  const source: (Monster | undefined)[] = isCustomBattleTeam(team)
    ? team.customMonsters!.map((m) => flatLevelCopy(m, rules.level))
    : team.members.map((uid) => findOwnedMonster(save, uid));
  for (const m of source) {
    if (!m) { missing++; continue; }
    if (!issue) {
      const why = canAdd(monsters, m, rules);
      if (why) issue = why;
    }
    monsters.push(m);
  }
  if (!issue && monsters.length !== rules.teamSize) issue = 'size';
  return { monsters, missing, issue, ready: missing === 0 && issue === null && monsters.length === rules.teamSize };
}

export interface ResolvedRankedBattleTeam {
  /** Lv50 に揃えた対戦用写し（3〜6 匹） */
  roster: Monster[];
  /** 解決された元のモンスター */
  monsters: Monster[];
  missing: number;
  reason?: string;
  ready: boolean;
}

/** 保存済みチームを 6→3 見せ合いランクバトル用に解決・検証する（ボックス内の個体・カスタムコピーの両対応） */
export function resolveRankedBattleTeam(
  save: SaveData,
  team: BattleTeam,
  rules: FacilityRules = rankedRules(),
): ResolvedRankedBattleTeam {
  const monsters: Monster[] = [];
  let missing = 0;
  if (isCustomBattleTeam(team)) {
    for (const m of team.customMonsters!) monsters.push(m);
  } else {
    for (const uid of team.members) {
      const m = findOwnedMonster(save, uid);
      if (!m) { missing++; continue; }
      monsters.push(m);
    }
  }
  if (missing > 0) {
    return { roster: [], monsters, missing, reason: 'いなくなった モンスターが います。 とうろくしなおしてね。', ready: false };
  }
  const prep = preparePlayerRoster(monsters, rules);
  return {
    roster: prep.roster,
    monsters,
    missing: 0,
    reason: prep.reason,
    ready: prep.ok,
  };
}
