/**
 * PWT 型「オールスターとうぎじょう」進行ロジック（8 人ノックアウト・3 連戦）。
 * 画面を持たない純粋なロジックで、テストから直接検証できる。
 */
import { CUPS_BY_ID, type CupDef, type CupId, type TournamentEntrant } from '../data/tournament';
import type { SaveData } from '../save/save';
import type { TrainerDef } from '../world/types';
import {
  FACILITY_RULES, flatLevelCopy, getFacility, seededRng, type FacilityFormat, type FacilityOpponent, type FacilityRules,
} from './facility';
import type { Monster } from './monster';
import { awardRibbons } from './ribbons';

export type BracketSlot = TournamentEntrant | 'player';

export const ROUND_NAMES: readonly [string, string, string] = ['じゅんじゅんけっしょう', 'じゅんけっしょう', 'けっしょうせん'];

export interface TournamentBracket {
  cup: CupId;
  format: FacilityFormat;
  /** 0 = 準々決勝, 1 = 準決勝, 2 = 決勝, 3 = 終了 */
  round: 0 | 1 | 2 | 3;
  /** 8 枠（slot 0 は常に 'player'、slot 1..7 はカップ参加者 8 名からランダムに選んだ 7 名） */
  entrants: BracketSlot[];
  /** 準決勝の 4 枠 */
  semis: (BracketSlot | null)[];
  /** 決勝の 2 枠 */
  finals: (BracketSlot | null)[];
  /** 優勝者 */
  champion: BracketSlot | null;
  /** 敗退フラグ */
  eliminated: boolean;
  /** Lv50 に揃えたプレイヤーのチーム写し */
  team: Monster[];
  seed: number;
}

/** PWT 用の参加ルール（シングル 3 匹・ダブル 4 匹、Lv50、一般伝説禁止） */
export function tournamentRules(format: FacilityFormat): FacilityRules {
  const base = FACILITY_RULES[format];
  return { ...base, roundLength: 3, label: `オールスター・${format === 'double' ? 'ダブル' : 'シングル'}` };
}

/** 8 人トーナメント表を生成する（決定的 RNG） */
export function createBracket(cupId: CupId, format: FacilityFormat, picked: readonly Monster[], seed: number): TournamentBracket {
  const cup = CUPS_BY_ID[cupId];
  const rng = seededRng(seed ^ 0x51a7);
  const pool = [...cup.entrants];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const entrants: BracketSlot[] = ['player', ...pool.slice(0, 7)];
  return {
    cup: cupId,
    format,
    round: 0,
    entrants,
    semis: [null, null, null, null],
    finals: [null, null],
    champion: null,
    eliminated: false,
    team: picked.map((m) => flatLevelCopy(m, 50)),
    seed: seed >>> 0,
  };
}

/** 現在のラウンドでプレイヤーが対戦する相手（終了・敗退済みなら null） */
export function currentOpponent(br: TournamentBracket): TournamentEntrant | null {
  if (br.eliminated || br.round >= 3) return null;
  const foe = br.round === 0 ? br.entrants[1] : br.round === 1 ? br.semis[1] : br.finals[1];
  return foe && foe !== 'player' ? foe : null;
}

/** 現在の試合結果を反映し、他ブロックの CPU 戦も決定的に進行させる */
export function advanceBracket(br: TournamentBracket, playerWon: boolean): void {
  if (br.eliminated || br.round >= 3) return;
  const rng = seededRng(br.seed ^ ((br.round + 1) * 0x9e3779b1));
  const pick = (a: BracketSlot, b: BracketSlot): BracketSlot => (rng() < 0.5 ? a : b);
  if (br.round === 0) {
    br.semis[0] = playerWon ? 'player' : br.entrants[1];
    br.semis[1] = pick(br.entrants[2], br.entrants[3]);
    br.semis[2] = pick(br.entrants[4], br.entrants[5]);
    br.semis[3] = pick(br.entrants[6], br.entrants[7]);
    if (!playerWon) { br.eliminated = true; br.round = 3; return; }
    br.round = 1;
    return;
  }
  if (br.round === 1) {
    br.finals[0] = playerWon ? 'player' : br.semis[1]!;
    br.finals[1] = pick(br.semis[2]!, br.semis[3]!);
    if (!playerWon) { br.eliminated = true; br.round = 3; return; }
    br.round = 2;
    return;
  }
  // 決勝
  br.champion = playerWon ? 'player' : br.finals[1]!;
  if (!playerWon) br.eliminated = true;
  br.round = 3;
}

/** トーナメント対戦相手を FacilityOpponent 形式に変換（startFacilityBattle にそのまま渡せる） */
export function buildTournamentOpponent(entrant: TournamentEntrant, format: FacilityFormat, round: number): FacilityOpponent {
  const sets = format === 'double' ? [...entrant.double] : [...entrant.single];
  const trainer: TrainerDef = {
    id: `${entrant.id}_${format}_r${round}`,
    cls: entrant.cls,
    name: entrant.name,
    sprite: entrant.sprite,
    bgm: entrant.bgm,
    ai: entrant.ai,
    prize: 0,
    intro: entrant.quote,
    lose: entrant.winQuote,
    after: entrant.winQuote,
    ...(format === 'double' ? { format: 'double' as const } : {}),
    party: sets.map((s) => ({
      species: s.species,
      level: 50,
      moves: [...s.moves],
      item: s.item,
      nature: s.nature,
      ability: s.ability,
      evs: s.ev === 'AS' ? { hp: 4, atk: 252, spe: 252 }
        : s.ev === 'CS' ? { hp: 4, spa: 252, spe: 252 }
        : s.ev === 'HA' ? { hp: 252, atk: 252, spd: 4 }
        : s.ev === 'HC' ? { hp: 252, spa: 252, def: 4 }
        : s.ev === 'HB' ? { hp: 252, def: 252, spd: 4 }
        : s.ev === 'HD' ? { hp: 252, spd: 252, def: 4 }
        : { hp: 252, spe: 252, def: 4 },
    })),
  };
  return {
    battleNo: round + 1,
    trainer,
    sets,
    master: null,
  };
}

/** カップごとの優勝回数を返す */
export function tournamentWinsOf(save: SaveData, cup: CupId, format: FacilityFormat): number {
  return save.facility?.pwt?.[cup]?.[format] ?? 0;
}

export interface TournamentReward {
  cup: CupDef;
  bp: number;
  wins: number;
  newRibbons: string[];
}

/** 優勝時の記録更新・BP 付与・種族リボン刻印 */
export function recordTournamentWin(save: SaveData, cupId: CupId, format: FacilityFormat, team: readonly Monster[]): TournamentReward {
  const cup = CUPS_BY_ID[cupId];
  const f = getFacility(save);
  const pwt = (f.pwt ??= {});
  const cur = (pwt[cupId] ??= { single: 0, double: 0 });
  cur[format]++;
  f.points += cup.bpReward;
  f.earned += cup.bpReward;
  const newRibbons = awardRibbons(save, team.map((m) => m.species), cup.ribbon);
  return { cup, bp: cup.bpReward, wins: cur[format], newRibbons };
}
