/**
 * バトルチームプリセット（最大 8 チーム保存・手持ち＋ボックス横断呼出）。
 * UID でメンバーを参照するため、ボックスへ預けたり順番を入れ替えてもチームが壊れない。
 */
import type { SaveData } from '../save/save';
import { canAdd, FORMAT_NAME, getFacility, type FacilityFormat, type FacilityRules, type TeamIssue } from './facility';
import type { Monster } from './monster';

export const BATTLE_TEAM_SLOTS = 8;

export interface BattleTeam {
  name: string;
  format: FacilityFormat;
  /** Monster.uid の並び（シングルは 3 匹・ダブルは 4 匹） */
  members: string[];
}

export const TEAM_PRESET_NAMES: readonly string[] = [
  'お気に入り', 'シングル用', 'ダブル用', 'あめ・かぜ', 'さかさま部屋', 'いっぱんせん', 'てんかいせん', 'トーナメント',
];

export function defaultTeamName(slot: number, format: FacilityFormat): string {
  return `チーム${slot + 1} (${FORMAT_NAME[format]})`;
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
    const format: FacilityFormat = t.format === 'double' ? 'double' : 'single';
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

/** 手持ちの先頭から形式に合う人数（3 or 4 匹）でチームを組んで保存する */
export function saveCurrentPartyAsTeam(save: SaveData, slot: number, format: FacilityFormat, name?: string): BattleTeam | null {
  const need = format === 'double' ? 4 : 3;
  const picked = save.party.filter((m) => m && !m.egg).slice(0, need);
  if (picked.length < need) return null;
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
