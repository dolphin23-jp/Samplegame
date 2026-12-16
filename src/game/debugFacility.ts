/**
 * デバッグ検証用バトル施設テスト機能。
 * - ストーリー中からでも、かざしるべの館（5ルール × シングル／ダブル、1〜49+戦目の銀・金あるじ含む）・
 *   PWT オールスターとうぎじょう（3カップ全24名）・ダブル専用アーキタイプ（全8種）の
 *   実戦 Lv50 施設バトルを即座に起動できる。
 * - 手持ちは自動的に Lv50 の写し（全回復）で出場するため、元のストーリー手持ちや施設の連勝記録を汚さない。
 * - 施設の館ロビーへの直行ワープ／元の場所への帰還、BP 付与にも対応。
 */
import { EV_SPREADS } from '../data/facility';
import { DOUBLES_ARCHETYPES, type DoublesArchetype } from '../data/facilityDoubles';
import { CUPS_BY_ID, TOURNAMENT_CUPS, type CupId, type TournamentEntrant } from '../data/tournament';
import type { Game } from '../engine/scene';
import type { SaveData } from '../save/save';
type Facing = SaveData['player']['facing'];
import {
  evScaleOf,
  flatLevelCopy,
  getFacility,
  opponentFor,
  rentalDraft,
  roundOf,
  rulesFor,
  validateTeam,
  type FacilityFormat,
  type FacilityOpponent,
  type FacilityRules,
  type FacilityRuleset,
  type TeamIssue,
} from './facility';
import { isEgg, type Monster } from './monster';
import { buildTournamentOpponent, tournamentRules } from './tournament';

export type DebugFacilityMode = 'tower' | 'pwt' | 'archetype';

export type DebugFacilityOpponentSpec =
  | {
    kind: 'tower';
    ruleset: FacilityRuleset;
    format: FacilityFormat;
    battleNo: number;
    seed: number;
  }
  | {
    kind: 'pwt';
    cup: CupId;
    entrantId: string;
    format: FacilityFormat;
  }
  | {
    kind: 'archetype';
    archetypeId: string;
  };

export interface DebugFacilityPreview {
  opponent: FacilityOpponent;
  rules: FacilityRules;
  format: FacilityFormat;
  ai: number;
  evScale: number;
  subtitle: string;
}

export const BATTLE_NO_PRESETS: readonly { label: string; battleNo: number }[] = [
  { label: '1戦目 (R1 ならし)', battleNo: 1 },
  { label: '15戦目 (R3 EV100%)', battleNo: 15 },
  { label: '21戦目 (銀あるじ)', battleNo: 21 },
  { label: '22戦目 (R4 本気AI3)', battleNo: 22 },
  { label: '35戦目 (R5 Tier5)', battleNo: 35 },
  { label: '49戦目 (金あるじ)', battleNo: 49 },
];

export const ISSUE_LABEL: Record<TeamIssue, string> = {
  fainted: 'ひんし／タマゴあり',
  banned: '禁止種族／種族値上限超過',
  outside: 'ミハテ図鑑外の種族あり',
  dupSpecies: '同じ種族の重複あり',
  dupItem: '同じもちものの重複あり',
  size: '出場匹数がルールと不一致',
};

/** すべての PWT 参加者（24 名）を一覧で返す */
export function allPwtEntrants(): { cup: CupId; cupName: string; entrant: TournamentEntrant }[] {
  return TOURNAMENT_CUPS.flatMap((c) => c.entrants.map((entrant) => ({ cup: c.id, cupName: c.name, entrant })));
}

/** すべてのダブル専用アーキタイプ（8 種）を返す */
export function allDoublesArchetypes(): readonly DoublesArchetype[] {
  return DOUBLES_ARCHETYPES;
}

/** ダブル専用アーキタイプから FacilityOpponent を構築する */
export function buildArchetypeOpponent(arch: DoublesArchetype): FacilityOpponent {
  const sets = [...arch.sets];
  return {
    battleNo: 28,
    master: null,
    sets,
    trainer: {
      id: `debug_arch_${arch.id}`,
      cls: 'ダブルけんきゅうか',
      name: arch.name,
      sprite: 'ace_m',
      ai: 3,
      format: 'double',
      prize: 0,
      intro: `「${arch.name}」の れんけい、 とめてみせろ！`,
      lose: 'みごとな たいおうだ……！',
      after: 'みごとな たいおうだ……！',
      bgm: 'leader_battle',
      party: sets.map((s) => ({
        species: s.species,
        level: 50,
        moves: [...s.moves],
        item: s.item,
        ability: s.ability,
        nature: s.nature,
        evs: { ...EV_SPREADS[s.ev] },
      })),
    },
  };
}

/** 指定条件から対戦相手とルール情報を組み立てる */
export function buildDebugFacilityOpponent(spec: DebugFacilityOpponentSpec): DebugFacilityPreview {
  if (spec.kind === 'pwt') {
    const cup = CUPS_BY_ID[spec.cup] ?? TOURNAMENT_CUPS[0];
    const entrant = cup.entrants.find((e) => e.id === spec.entrantId) ?? cup.entrants[0];
    const rules = tournamentRules(spec.format);
    const opponent = buildTournamentOpponent(entrant, spec.format, 2);
    return {
      opponent,
      rules,
      format: spec.format,
      ai: entrant.ai,
      evScale: 1,
      subtitle: `${cup.name} / ${entrant.hint}`,
    };
  }
  if (spec.kind === 'archetype') {
    const arch = DOUBLES_ARCHETYPES.find((a) => a.id === spec.archetypeId) ?? DOUBLES_ARCHETYPES[0];
    const rules = rulesFor('double', 'open');
    const opponent = buildArchetypeOpponent(arch);
    return {
      opponent,
      rules,
      format: 'double',
      ai: 3,
      evScale: 1,
      subtitle: `ダブル構築 Tier ${arch.tier}（フル育成・AI3）`,
    };
  }
  const battleNo = Math.max(1, Math.min(999, Math.floor(spec.battleNo) || 1));
  const seed = (spec.seed >>> 0) || 1;
  const rules = rulesFor(spec.format, spec.ruleset);
  const opponent = opponentFor(seed, battleNo, rules);
  const round = roundOf(battleNo, rules);
  const evScale = opponent.master ? 1 : evScaleOf(round, spec.format);
  const tag = opponent.master === 'gold'
    ? '金あるじ戦'
    : opponent.master === 'silver'
      ? '銀あるじ戦'
      : `R${round + 1}（${battleNo}戦目）`;
  const ai = opponent.trainer.ai ?? 2;
  return {
    opponent,
    rules,
    format: spec.format,
    ai,
    evScale,
    subtitle: `${tag} / AI ${ai} / 努力値 ${Math.round(evScale * 100)}%`,
  };
}

export interface DebugTeamResult {
  team: Monster[];
  ruleOk: boolean;
  issueLabels: string[];
}

/** 選択されたモンスター群から Lv50 統一・全回復の施設テスト用チームを作成する（元個体は変更しない） */
export function buildDebugFacilityTeam(
  pool: readonly Monster[],
  selectedIndices: readonly number[],
  rules: FacilityRules,
): DebugTeamResult {
  const picked: Monster[] = [];
  for (const idx of selectedIndices) {
    const m = pool[idx];
    if (m && !isEgg(m)) picked.push(flatLevelCopy(m, rules.level));
  }
  const check = validateTeam(picked, rules);
  const issueLabels = [...new Set(check.issues.map((x) => ISSUE_LABEL[x.reason]))];
  return { team: picked, ruleOk: check.ok, issueLabels };
}

/** レンタルバトル検証用に 6 匹のレンタル候補を生成する */
export function buildDebugRentalPool(seed: number, battleNo: number, format: FacilityFormat): Monster[] {
  const rules = rulesFor(format, 'factory');
  const round = roundOf(Math.max(1, battleNo), rules);
  return rentalDraft((seed >>> 0) || 1, round, rules, 6);
}

/** 施設テスト戦を起動する（元の手持ち・連勝記録・お金・経験値には一切影響しない） */
export async function runDebugFacilityBattle(
  game: Game,
  opponent: FacilityOpponent,
  team: Monster[],
  format: FacilityFormat,
): Promise<'win' | 'lose'> {
  if (!team.length) throw new Error('出場するモンスターを 1 匹以上選んでください');
  const { startFacilityBattle } = await import('../battle/facilityLaunch');
  return startFacilityBattle(game, opponent, team, format);
}

// ------------------------------------------------------------ ロビーワープ & BP 付与
interface SavedSpot {
  map: string;
  x: number;
  y: number;
  facing: Facing;
}

let savedReturnSpot: SavedSpot | null = null;

/** 元の場所への帰還座標を保持しているか */
export function hasFacilityReturnSpot(): boolean {
  return savedReturnSpot !== null;
}

interface FieldLike {
  map?: { def: { id: string } };
  player?: { x: number; y: number; facing: Facing };
  loadMap?: (id: string, x: number, y: number, facing: Facing, first?: boolean) => Promise<void>;
}

function activeFieldOf(game: Game): FieldLike | null {
  const bottom = game.scenes.bottom as unknown as FieldLike | undefined;
  return bottom && typeof bottom.loadMap === 'function' ? bottom : null;
}

/** 現在のキャンペーンに対応する「かざしるべの館」ロビーのマップ ID */
export function facilityLobbyMapId(save: SaveData): string {
  return save.campaign === 'mihate' ? 'sg_kazashirube_lobby' : 'kazashirube_lobby';
}

/** ストーリー中から直接「かざしるべの館」ロビーへワープする（現在地を記憶して戻れる） */
export async function warpToFacilityLobby(game: Game): Promise<boolean> {
  const field = activeFieldOf(game);
  if (!field?.loadMap) return false;
  const lobbyId = facilityLobbyMapId(game.save);
  const curMap = field.map?.def.id ?? game.save.player.map;
  if (curMap !== lobbyId && field.player) {
    savedReturnSpot = {
      map: curMap,
      x: field.player.x,
      y: field.player.y,
      facing: field.player.facing,
    };
  }
  await field.loadMap(lobbyId, 7, 7, 'up');
  return true;
}

/** ワープ前のストーリー地点へ戻る */
export async function returnFromFacilityLobby(game: Game): Promise<boolean> {
  if (!savedReturnSpot) return false;
  const field = activeFieldOf(game);
  if (!field?.loadMap) return false;
  const spot = savedReturnSpot;
  savedReturnSpot = null;
  await field.loadMap(spot.map, spot.x, spot.y, spot.facing);
  return true;
}

/** デバッグ検証用に BP を加算する（BP 交換やロビー施設確認向け） */
export function grantDebugBp(save: SaveData, amount = 500): number {
  const fac = getFacility(save);
  fac.points = Math.max(0, Math.min(99999, fac.points + Math.floor(amount)));
  return fac.points;
}

/** __game.debug に施設バトル検証用ショートカットを追加する */
export function attachFacilityDebugApi(game: Game & { debug?: Record<string, unknown> }): void {
  const api = {
    async facilityBattle(opts: {
      ruleset?: FacilityRuleset;
      format?: FacilityFormat;
      battleNo?: number;
      seed?: number;
      slots?: number[];
    } = {}): Promise<'win' | 'lose'> {
      const format = opts.format ?? 'single';
      const ruleset = opts.ruleset ?? 'open';
      const battleNo = opts.battleNo ?? 21;
      const seed = opts.seed ?? ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0);
      const preview = buildDebugFacilityOpponent({ kind: 'tower', ruleset, format, battleNo, seed });
      const wantCount = preview.rules.teamSize;
      const slots = opts.slots ?? game.save.party
        .map((m, i) => (isEgg(m) ? -1 : i))
        .filter((i) => i >= 0)
        .slice(0, wantCount);
      const { team } = buildDebugFacilityTeam(game.save.party, slots, preview.rules);
      return runDebugFacilityBattle(game, preview.opponent, team, format);
    },
    async pwtBattle(entrantId: string, format: FacilityFormat = 'single', slots?: number[]): Promise<'win' | 'lose'> {
      const hit = allPwtEntrants().find((x) => x.entrant.id === entrantId || x.entrant.name === entrantId);
      const cup = hit?.cup ?? 'champions';
      const id = hit?.entrant.id ?? TOURNAMENT_CUPS[2].entrants[0].id;
      const preview = buildDebugFacilityOpponent({ kind: 'pwt', cup, entrantId: id, format });
      const wantCount = preview.rules.teamSize;
      const pickedSlots = slots ?? game.save.party
        .map((m, i) => (isEgg(m) ? -1 : i))
        .filter((i) => i >= 0)
        .slice(0, wantCount);
      const { team } = buildDebugFacilityTeam(game.save.party, pickedSlots, preview.rules);
      return runDebugFacilityBattle(game, preview.opponent, team, format);
    },
    warpFacility(): Promise<boolean> {
      return warpToFacilityLobby(game);
    },
    returnFromFacility(): Promise<boolean> {
      return returnFromFacilityLobby(game);
    },
    addBp(amount = 500): number {
      return grantDebugBp(game.save, amount);
    },
    async listSampleParties() {
      const { RANKED_SAMPLE_PARTIES } = await import('../data/rankedTeams');
      return RANKED_SAMPLE_PARTIES.map((t) => ({
        id: t.id,
        archetype: t.archetype,
        concept: t.concept ?? '',
        members: t.team.map((m) => m.species),
      }));
    },
    async loadSampleParty(idOrName: string) {
      const { findSampleParty, loadSamplePartyIntoSave } = await import('./ranked');
      const team = findSampleParty(idOrName);
      if (!team) return { ok: false, error: `unknown sample party: ${idOrName}` };
      return loadSamplePartyIntoSave(game.save, team);
    },
    async rankedBattle(teamId?: string, rated = false, samplePartyId?: string): Promise<unknown> {
      const [{ buildSampleRoster, findRankedTeam, findSampleParty }, { runRankedMatch }] = await Promise.all([
        import('./ranked'),
        import('../script/ranked'),
      ]);
      const opponent = teamId ? findRankedTeam(teamId) : undefined;
      const sample = samplePartyId ? findSampleParty(samplePartyId) : undefined;
      const playerRoster = sample ? buildSampleRoster(sample, Date.now() >>> 0) : undefined;
      return runRankedMatch(game, { opponent, playerRoster, rated, allowRelaxedRoster: true });
    },
  };
  game.debug = { ...(game.debug ?? {}), ...api };
}
