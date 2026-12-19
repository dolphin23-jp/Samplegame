/**
 * レート戦（ランクマッチ・6→3 見せ合い）専用の直近 30 戦・詳細バトルログ記録＆JSON 書き出し。
 *
 * - 通常のストーリー戦・野生戦・フリーマッチには一切関与せず、レート戦のみ詳細ログを記録する。
 * - 1 戦ごとに双方の 6 体フル構成（特性・持ち物・性格・努力値・技 4 つ・選出順）と
 *   Turn 0（初手登場）〜決着までの全イベント（使用技・交代・HP増減/残％・急所/相性・能力変化・状態異常・天候/フィールド・メッセージ）を保持。
 * - セーブデータ書き出し（src/save/save.ts: exportSave）と同じ JSON ダウンロード方式で、
 *   直近最大 30 戦まとめ（自動集計サマリー付き）または 1 戦単体を出力できる。
 */
import type { Battle } from '../battle/engine/battle';
import type { BattleEvent, Side } from '../battle/engine/state';
import { ABILITIES } from '../data/abilities';
import { resolveSetEvs } from '../data/facility';
import { ITEMS } from '../data/items';
import { MOVES } from '../data/moves';
import type { RankedMember, RankedOpponentTeam } from '../data/rankedTeams';
import type { BoostKey, MajorStatus, Stats, Terrain, Weather } from '../data/schema';
import { SPECIES } from '../data/species';
import type { SaveData } from '../save/save';
import type { Monster } from './monster';

export const RANKED_LOG_VERSION = 1 as const;
export const RANKED_LOG_LIMIT = 30;

export interface RankedMonSnapshot {
  species: string;
  name: string;
  ability: string;
  abilityName: string;
  item: string | null;
  itemName: string | null;
  nature: string;
  evs: Partial<Stats>;
  moves: string[];
  moveNames: string[];
  /** 0 = 先発, 1 = 2番手, 2 = 3番手, -1 = 未選出（控え） */
  pickedOrder: number;
}

export type RankedLogSide = 'P' | 'E';

export type RankedLogEvent =
  | { t: 'send'; side: RankedLogSide; species: string; name: string; hp: number; maxHp: number }
  | { t: 'recall'; side: RankedLogSide; species: string; name: string }
  | { t: 'use'; side: RankedLogSide; species: string; name: string; move: string; moveName: string }
  | { t: 'hit'; side: RankedLogSide; eff: number; crit: boolean }
  | { t: 'hp'; side: RankedLogSide; species: string; hp: number; maxHp: number; delta: number; pct: number }
  | { t: 'faint'; side: RankedLogSide; species: string; name: string }
  | { t: 'status'; side: RankedLogSide; species: string; status: MajorStatus | null }
  | { t: 'boost'; side: RankedLogSide; species: string; stat: BoostKey; delta: number }
  | { t: 'weather'; weather: Weather | null }
  | { t: 'terrain'; terrain: Terrain | null }
  | { t: 'msg'; text: string };

export interface RankedTurnLog {
  /** 0 = 開戦・初手登場時、1〜 = 各ターン */
  turn: number;
  events: RankedLogEvent[];
}

export interface RankedBattleLog {
  version: typeof RANKED_LOG_VERSION;
  playedAt: string;
  won: boolean;
  forfeited: boolean;
  turns: number;
  aiLevel: number;
  isRental: boolean;
  ratingBefore: number;
  ratingAfter: number;
  delta: number;
  opponent: {
    id: string;
    name: string;
    archetype: string;
    rating: number;
  };
  playerRoster: RankedMonSnapshot[];
  opponentRoster: RankedMonSnapshot[];
  playerRemaining: number;
  opponentRemaining: number;
  turnLogs: RankedTurnLog[];
}

export interface RankedLogSpeciesSummary {
  species: string;
  name: string;
  picked: number;
  leads: number;
  wins: number;
  losses: number;
  pickRatePct: number;
  leadRatePct: number;
  winRatePct: number;
}

export interface RankedLogOpponentSummary {
  species: string;
  name: string;
  games: number;
  wins: number;
  losses: number;
  winRatePct: number;
}

export interface RankedLogsExport {
  format: 'samplegame-ranked-logs';
  version: typeof RANKED_LOG_VERSION;
  exportedAt: string;
  playerName: string;
  profile: {
    rating: number;
    peakRating: number;
    tier: string;
    standing: { rank: number; total: number };
    wins: number;
    losses: number;
    winRatePct: number;
  };
  summary: {
    loggedMatches: number;
    wins: number;
    losses: number;
    winRatePct: number;
    avgTurns: number;
    playerSpeciesStats: RankedLogSpeciesSummary[];
    vsOpponentSpeciesStats: RankedLogOpponentSummary[];
  };
  matches: RankedBattleLog[];
}

export interface SingleRankedLogExport {
  format: 'samplegame-ranked-match';
  version: typeof RANKED_LOG_VERSION;
  exportedAt: string;
  playerName: string;
  match: RankedBattleLog;
}

const sideTag = (s: Side): RankedLogSide => (s === 0 ? 'P' : 'E');
const spNameOf = (id: string): string => SPECIES[id]?.name ?? id;
const abNameOf = (id: string): string => ABILITIES[id]?.name ?? id;
const itNameOf = (id: string | null): string | null => (id ? (ITEMS[id]?.name ?? id) : null);
const mvNameOf = (id: string): string => MOVES[id]?.name ?? id;
const round1 = (n: number): number => Math.round(n * 10) / 10;

function compactEvs(evs: Partial<Stats>): Partial<Stats> {
  const out: Partial<Stats> = {};
  for (const k of ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const) {
    const v = evs[k];
    if (v && v > 0) out[k] = v;
  }
  return out;
}

/** プレイヤー側の見せ合い 6 体＋選出 3 体からスナップショット配列を生成する */
export function snapshotPlayerRoster(
  roster: readonly Monster[],
  picked: readonly Monster[],
): RankedMonSnapshot[] {
  const pickedUids = picked.map((m) => m.uid);
  const pickedSpecies = picked.map((m) => m.species);
  return roster.map((m) => {
    let pickedOrder = pickedUids.indexOf(m.uid);
    if (pickedOrder < 0) pickedOrder = pickedSpecies.indexOf(m.species);
    const moveIds = m.moves.map((mv) => mv.id);
    return {
      species: m.species,
      name: spNameOf(m.species),
      ability: m.ability,
      abilityName: abNameOf(m.ability),
      item: m.item ?? null,
      itemName: itNameOf(m.item ?? null),
      nature: m.nature,
      evs: compactEvs(m.evs),
      moves: moveIds,
      moveNames: moveIds.map(mvNameOf),
      pickedOrder,
    };
  });
}

/** 相手（CPU）側の 6 体＋CPU 選出 3 体からスナップショット配列を生成する */
export function snapshotOpponentRoster(
  opponent: RankedOpponentTeam,
  cpuPicked: readonly RankedMember[],
): RankedMonSnapshot[] {
  const pickedSpecies = cpuPicked.map((m) => m.species);
  return opponent.team.map((m) => {
    const moveIds = [...m.moves];
    return {
      species: m.species,
      name: spNameOf(m.species),
      ability: m.ability,
      abilityName: abNameOf(m.ability),
      item: m.item ?? null,
      itemName: itNameOf(m.item ?? null),
      nature: m.nature,
      evs: compactEvs(resolveSetEvs(m)),
      moves: moveIds,
      moveNames: moveIds.map(mvNameOf),
      pickedOrder: pickedSpecies.indexOf(m.species),
    };
  });
}

/**
 * 1 試合ぶんの BattleEvent 列を受け取り、ターン構造化ログへ記録するレコーダー。
 * BattleScene.setup.onEvents に渡してレート戦中のみ稼働させる。
 */
export class RankedBattleLogRecorder {
  private readonly turnsMap = new Map<number, RankedLogEvent[]>();
  private readonly activeSpecies: [string, string] = ['', ''];
  private readonly activeHp: [number, number] = [0, 0];
  private readonly activeMaxHp: [number, number] = [1, 1];
  private lastTurns = 0;
  private forfeited = false;
  private remaining: [number, number] = [3, 3];

  private bucket(turn: number): RankedLogEvent[] {
    let list = this.turnsMap.get(turn);
    if (!list) {
      list = [];
      this.turnsMap.set(turn, list);
    }
    return list;
  }

  /** Battle.start() / submit() / submitSwitch() / forfeit() のたびに呼ばれる */
  record(evs: readonly BattleEvent[], b: Battle): void {
    const turn = b.turnsElapsed;
    if (turn > this.lastTurns) this.lastTurns = turn;
    this.remaining = [
      b.sides[0].party.filter((m) => m.hp > 0).length,
      b.sides[1].party.filter((m) => m.hp > 0).length,
    ];
    const out = this.bucket(turn);

    for (const e of evs) {
      switch (e.t) {
        case 'send': {
          const s = e.side;
          this.activeSpecies[s] = e.snap.species;
          this.activeHp[s] = e.snap.hp;
          this.activeMaxHp[s] = Math.max(1, e.snap.maxHp);
          out.push({
            t: 'send',
            side: sideTag(s),
            species: e.snap.species,
            name: spNameOf(e.snap.species),
            hp: e.snap.hp,
            maxHp: e.snap.maxHp,
          });
          break;
        }
        case 'recall': {
          const s = e.side;
          const sp = this.activeSpecies[s];
          out.push({ t: 'recall', side: sideTag(s), species: sp, name: spNameOf(sp) });
          break;
        }
        case 'use': {
          const s = e.side;
          const sp = this.activeSpecies[s];
          out.push({
            t: 'use',
            side: sideTag(s),
            species: sp,
            name: spNameOf(sp),
            move: e.move,
            moveName: mvNameOf(e.move),
          });
          break;
        }
        case 'hit': {
          out.push({ t: 'hit', side: sideTag(e.side), eff: e.eff, crit: e.crit });
          break;
        }
        case 'hp': {
          const s = e.side;
          const prev = this.activeHp[s];
          const maxHp = this.activeMaxHp[s];
          this.activeHp[s] = e.hp;
          out.push({
            t: 'hp',
            side: sideTag(s),
            species: this.activeSpecies[s],
            hp: e.hp,
            maxHp,
            delta: e.hp - prev,
            pct: round1((e.hp / maxHp) * 100),
          });
          break;
        }
        case 'faint': {
          const s = e.side;
          const sp = this.activeSpecies[s];
          this.activeHp[s] = 0;
          out.push({ t: 'faint', side: sideTag(s), species: sp, name: spNameOf(sp) });
          break;
        }
        case 'status': {
          const s = e.side;
          out.push({ t: 'status', side: sideTag(s), species: this.activeSpecies[s], status: e.status });
          break;
        }
        case 'boost': {
          const s = e.side;
          out.push({ t: 'boost', side: sideTag(s), species: this.activeSpecies[s], stat: e.stat, delta: e.delta });
          break;
        }
        case 'weather': {
          out.push({ t: 'weather', weather: e.weather });
          break;
        }
        case 'terrain': {
          out.push({ t: 'terrain', terrain: e.terrain });
          break;
        }
        case 'msg': {
          const text = e.text.trim();
          if (text) {
            if (text.includes('こうさん')) this.forfeited = true;
            out.push({ t: 'msg', text });
          }
          break;
        }
        default:
          break;
      }
    }
  }

  /** 試合終了後にメタ情報・双方ロスターを結合して完全な RankedBattleLog を確定する */
  finalize(meta: {
    playedAt?: string;
    won: boolean;
    aiLevel: number;
    isRental: boolean;
    ratingBefore: number;
    ratingAfter: number;
    delta: number;
    opponent: RankedOpponentTeam;
    playerRoster: readonly Monster[];
    playerPicked: readonly Monster[];
    cpuPicked: readonly RankedMember[];
  }): RankedBattleLog {
    const turnLogs: RankedTurnLog[] = [...this.turnsMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([turn, events]) => ({ turn, events }));
    return {
      version: RANKED_LOG_VERSION,
      playedAt: meta.playedAt ?? new Date().toISOString(),
      won: meta.won,
      forfeited: this.forfeited,
      turns: this.lastTurns,
      aiLevel: meta.aiLevel,
      isRental: meta.isRental,
      ratingBefore: meta.ratingBefore,
      ratingAfter: meta.ratingAfter,
      delta: meta.delta,
      opponent: {
        id: meta.opponent.id,
        name: meta.opponent.name,
        archetype: meta.opponent.archetype,
        rating: meta.opponent.rating,
      },
      playerRoster: snapshotPlayerRoster(meta.playerRoster, meta.playerPicked),
      opponentRoster: snapshotOpponentRoster(meta.opponent, meta.cpuPicked),
      playerRemaining: this.remaining[0],
      opponentRemaining: this.remaining[1],
      turnLogs,
    };
  }
}

/** 直近最大 30 戦のログ配列から、自軍選出率・勝率・対相手種族勝率の自動サマリーを計算する */
export function summarizeRankedLogs(matches: readonly RankedBattleLog[]): RankedLogsExport['summary'] {
  const n = matches.length;
  const wins = matches.filter((m) => m.won).length;
  const losses = n - wins;
  const totalTurns = matches.reduce((s, m) => s + m.turns, 0);

  const playerMap = new Map<string, { offered: number; picked: number; leads: number; wins: number; losses: number }>();
  const oppMap = new Map<string, { games: number; wins: number; losses: number }>();

  for (const m of matches) {
    for (const mon of m.playerRoster) {
      const cur = playerMap.get(mon.species) ?? { offered: 0, picked: 0, leads: 0, wins: 0, losses: 0 };
      cur.offered++;
      if (mon.pickedOrder >= 0) {
        cur.picked++;
        if (mon.pickedOrder === 0) cur.leads++;
        if (m.won) cur.wins++;
        else cur.losses++;
      }
      playerMap.set(mon.species, cur);
    }
    for (const oppMon of m.opponentRoster) {
      if (oppMon.pickedOrder < 0) continue;
      const cur = oppMap.get(oppMon.species) ?? { games: 0, wins: 0, losses: 0 };
      cur.games++;
      if (m.won) cur.wins++;
      else cur.losses++;
      oppMap.set(oppMon.species, cur);
    }
  }

  const playerSpeciesStats: RankedLogSpeciesSummary[] = [...playerMap.entries()]
    .map(([species, st]) => ({
      species,
      name: spNameOf(species),
      picked: st.picked,
      leads: st.leads,
      wins: st.wins,
      losses: st.losses,
      pickRatePct: st.offered ? round1((st.picked * 100) / st.offered) : 0,
      leadRatePct: st.picked ? round1((st.leads * 100) / st.picked) : 0,
      winRatePct: st.picked ? round1((st.wins * 100) / st.picked) : 0,
    }))
    .sort((a, b) => b.picked - a.picked || b.winRatePct - a.winRatePct);

  const vsOpponentSpeciesStats: RankedLogOpponentSummary[] = [...oppMap.entries()]
    .map(([species, st]) => ({
      species,
      name: spNameOf(species),
      games: st.games,
      wins: st.wins,
      losses: st.losses,
      winRatePct: st.games ? round1((st.wins * 100) / st.games) : 0,
    }))
    .sort((a, b) => b.games - a.games || a.winRatePct - b.winRatePct);

  return {
    loggedMatches: n,
    wins,
    losses,
    winRatePct: n ? round1((wins * 100) / n) : 0,
    avgTurns: n ? round1(totalTurns / n) : 0,
    playerSpeciesStats,
    vsOpponentSpeciesStats,
  };
}

/** 書き出し用のファイル名を生成する（セーブ書き出しと同じ YYYYMMDD-HHMM 形式） */
export function rankedLogFileName(prefix: 'logs' | 'match', suffix = '', d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const cleanSuffix = suffix ? `-${suffix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}` : '';
  return `samplegame-ranked-${prefix}-${stamp}${cleanSuffix}.json`;
}

/** JSON をブラウザのファイルダウンロードとして書き出す（Safari タップ内実行対応） */
function triggerJsonDownload(payload: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.download = filename;
  a.href = URL.createObjectURL(blob);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** 書き出し用ドキュメントを組み立てる（テスト可能な純粋関数） */
export function buildRankedLogsExport(
  save: SaveData,
  profile: {
    rating: number;
    peakRating: number;
    tierName: string;
    standing: { rank: number; total: number };
    wins: number;
    losses: number;
  },
  matches: readonly RankedBattleLog[],
  now = new Date(),
): RankedLogsExport {
  const total = profile.wins + profile.losses;
  const trimmed = matches.slice(0, RANKED_LOG_LIMIT);
  return {
    format: 'samplegame-ranked-logs',
    version: RANKED_LOG_VERSION,
    exportedAt: now.toISOString(),
    playerName: save.name,
    profile: {
      rating: profile.rating,
      peakRating: profile.peakRating,
      tier: profile.tierName,
      standing: profile.standing,
      wins: profile.wins,
      losses: profile.losses,
      winRatePct: total ? round1((profile.wins * 100) / total) : 0,
    },
    summary: summarizeRankedLogs(trimmed),
    matches: [...trimmed],
  };
}

/** 直近最大 30 戦の詳細ログを JSON ファイルとしてダウンロード書き出しする */
export function exportRankedLogsFile(
  save: SaveData,
  profile: Parameters<typeof buildRankedLogsExport>[1],
  matches: readonly RankedBattleLog[],
  now = new Date(),
): RankedLogsExport {
  const payload = buildRankedLogsExport(save, profile, matches, now);
  triggerJsonDownload(payload, rankedLogFileName('logs', '', now));
  return payload;
}

/** 1 試合だけの詳細ログを JSON ファイルとしてダウンロード書き出しする */
export function exportSingleRankedLogFile(
  save: SaveData,
  match: RankedBattleLog,
  now = new Date(),
): SingleRankedLogExport {
  const payload: SingleRankedLogExport = {
    format: 'samplegame-ranked-match',
    version: RANKED_LOG_VERSION,
    exportedAt: now.toISOString(),
    playerName: save.name,
    match,
  };
  triggerJsonDownload(payload, rankedLogFileName('match', match.opponent.id, now));
  return payload;
}
