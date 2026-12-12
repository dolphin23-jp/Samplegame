/**
 * バトルエンジンの状態とイベントの型。エンジンは画面を知らず、起きたことを BattleEvent の列で返す。
 * 画面（src/battle/battleScene.ts）はそれを順に再生する。
 */
import type { BoostKey, MajorStatus, MoveCategory, Stats, Terrain, Weather } from '../../data/schema';
import type { TypeId } from '../../data/types';
import type { Monster } from '../../game/monster';

export type Side = 0 | 1; // 0 = プレイヤー、1 = 相手

export interface Volatile {
  confusion: number;
  flinch: boolean;
  protect: boolean;
  protectChain: number;
  endure: boolean;
  leechSeed: boolean;
  taunt: number;
  yawn: number;
  charging: string | null;
  semi: boolean;
  recharge: boolean;
  focusEnergy: boolean;
  choiceLock: string | null;
  flashFire: boolean;
  roost: boolean;
  turnsOut: number;
  toxic: number;
  lastMove: string | null;
  damageTaken: { amount: number; cat: MoveCategory } | null;
  moved: boolean;
  /** ひんしの処理を済ませた */
  faintDone: boolean;
}

export function freshVolatile(): Volatile {
  return {
    confusion: 0, flinch: false, protect: false, protectChain: 0, endure: false, leechSeed: false, taunt: 0, yawn: 0,
    charging: null, semi: false, recharge: false, focusEnergy: false, choiceLock: null, flashFire: false, roost: false,
    turnsOut: 0, toxic: 0, lastMove: null, damageTaken: null, moved: false, faintDone: false,
  };
}

export interface Combatant {
  mon: Monster;
  index: number; // 手持ちの何番目か
  side: Side;
  stats: Stats;
  boosts: Record<BoostKey, number>;
  types: TypeId[];
  ability: string;
  v: Volatile;
}

export function freshBoosts(): Record<BoostKey, number> {
  return { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 };
}

export interface SideState {
  party: Monster[];
  active: Combatant | null;
  hazards: { rocks: boolean; spikes: number; tspikes: number };
  reflect: number;
  lightScreen: number;
  tailwind: number;
}

/** いまの フィールド（画面は Battle.terrain をそのまま 表示する） */
export interface TerrainState { id: Terrain; turns: number }

/** フィールドの 名前（技の名前と同じ） */
export const TERRAIN_NAMES: Record<Terrain, string> = {
  electric: 'いなずまのにわ', grassy: 'わかばのにわ', psychic: 'ゆめうつつのにわ', misty: 'あさもやのにわ',
};

export interface FieldState {
  weather: Weather | null;
  weatherTurns: number;
  terrain: TerrainState | null;
  trickRoom: number;
  turn: number;
}

export type Action =
  | { kind: 'move'; slot: number } // slot -1 = わるあがき（やけっぱち）
  | { kind: 'switch'; to: number }
  | { kind: 'item'; item: string; target: number; moveSlot?: number }
  | { kind: 'ball'; item: string }
  | { kind: 'run' };

export type BattleResult = 'win' | 'lose' | 'run' | 'caught' | 'flee';

export type BattleEvent =
  | { t: 'msg'; text: string }
  /** くりだした（snap はその時点の見た目。画面はこれを表示する） */
  | { t: 'send'; side: Side; index: number; snap: Snap }
  | { t: 'recall'; side: Side }
  | { t: 'use'; side: Side; move: string }
  | { t: 'hit'; side: Side; eff: number; crit: boolean }
  | { t: 'hp'; side: Side; hp: number }
  | { t: 'faint'; side: Side }
  | { t: 'status'; side: Side; status: MajorStatus | null }
  | { t: 'boost'; side: Side; stat: BoostKey; delta: number }
  | { t: 'weather'; weather: Weather | null }
  /** フィールドが はじまった・おわった（null） */
  | { t: 'terrain'; terrain: Terrain | null }
  | { t: 'ball'; item: string; shakes: number; caught: boolean; crit: boolean }
  /** 経験値（from/to はバーの割合。levels 回レベルが上がる） */
  | { t: 'exp'; index: number; gained: number; from: number; to: number; levels: number }
  | { t: 'level'; index: number; level: number; before: Stats; after: Stats }
  | { t: 'learn'; index: number; move: string }
  | { t: 'money'; amount: number }
  | { t: 'end'; result: BattleResult };

/** くりだした時点の見た目 */
export interface Snap { species: string; level: number; hp: number; maxHp: number; status: MajorStatus | null; exp: number; shiny: boolean }

/** shift: 相手が次を出す前に、こちらも入れかえるか聞く（入れかえ戦） */
export type Phase = 'action' | 'switch' | 'pivot' | 'shift' | 'end';
