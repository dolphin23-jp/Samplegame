/**
 * バトルチームプリセット（最大 8 チーム保存・手持ち＋ボックス横断呼出）。
 * UID でメンバーを参照するため、ボックスへ預けたり順番を入れ替えてもチームが壊れない。
 */
import type { SaveData } from '../save/save';
import { canAdd, FORMAT_NAME, getFacility, type FacilityFormat, type FacilityRules, type TeamIssue } from './facility';
import type { Monster } from './monster';
import { preparePlayerRoster, rankedRules } from './ranked';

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
}

export const TEAM_PRESET_NAMES: readonly string[] = [
  'お気に入り', 'ランク用', 'シングル用', 'ダブル用', 'あめ・かぜ', 'さかさま部屋', 'いっぱんせん', 'てんかいせん', 'トーナメント',
];

export function defaultTeamName(slot: number, format: BattleTeamFormat): string {
  return `チーム${slot + 1} (${BATTLE_TEAM_FORMAT_NAME[format]})`;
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

/** 保存済みバトルチーム 8 枠を返す */
export function getBattleTeams(save: SaveData): (BattleTeam | null)[] {
  const f = getFacility(save);
  const raw = f.teams ?? [];
  return Array.from({ length: BATTLE_TEAM_SLOTS }, (_, i) => {
    const t = raw[i];
    if (!t || !Array.isArray(t.members) || !t.members.length) return null;
    const format: BattleTeamFormat = t.format === 'ranked' ? 'ranked' : t.format === 'double' ? 'double' : 'single';
    return { name: t.name || defaultTeamName(i, format), format, members: [...t.members] };
  });
}

/** 指定スロット（0..7）にチームを保存する */
export function saveBattleTeam(save: SaveData, slot: number, team: BattleTeam): void {
  if (slot < 0 || slot >= BATTLE_TEAM_SLOTS) return;
  const f = getFacility(save);
  const list = getBattleTeams(save);
  list[slot] = {
    name: team.name.trim() || defaultTeamName(slot, team.format),
    format: team.format,
    members: [...team.members],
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

export interface ResolvedBattleTeam {
  monsters: Monster[];
  missing: number;
  issue: TeamIssue | null;
  ready: boolean;
}

/** 保存済みチームを現在の手持ち＋ボックスから解決し、指定ルールへの適合を検証する */
export function resolveBattleTeam(save: SaveData, team: BattleTeam, rules: FacilityRules): ResolvedBattleTeam {
  const monsters: Monster[] = [];
  let missing = 0;
  let issue: TeamIssue | null = null;
  for (const uid of team.members) {
    const m = findOwnedMonster(save, uid);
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
  /** 解決された元の所持モンスター */
  monsters: Monster[];
  missing: number;
  reason?: string;
  ready: boolean;
}

/** 保存済みチームを 6→3 見せ合いランクバトル用に解決・検証する（ボックス内の個体もそのまま出場可） */
export function resolveRankedBattleTeam(
  save: SaveData,
  team: BattleTeam,
  rules: FacilityRules = rankedRules(),
): ResolvedRankedBattleTeam {
  const monsters: Monster[] = [];
  let missing = 0;
  for (const uid of team.members) {
    const m = findOwnedMonster(save, uid);
    if (!m) { missing++; continue; }
    monsters.push(m);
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
