/**
 * バトルエンジンの状態とイベントの型。エンジンは画面を知らず、起きたことを BattleEvent の列で返す。
 * 画面（src/battle/battleScene.ts）はそれを順に再生する。
 */
import type { BoostKey, MajorStatus, MoveCategory, Stats, Terrain, Weather } from '../../data/schema';
import type { TypeId } from '../../data/types';
import type { Monster } from '../../game/monster';

export type Side = 0 | 1; // 0 = プレイヤー、1 = 相手

/** シングル（1 対 1）か ダブル（2 対 2） */
export type BattleFormat = 'single' | 'double';

/** 場の 位置（ダブルでは slot 0・1。シングルは いつも 0） */
export interface Pos { side: Side; slot: number }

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
  /** ダブル: このターン 味方に おうえんされた（技の 威力 1.5 倍） */
  cheer: boolean;
  /** ダブル: このターン 相手の 技を ひきつけている */
  drawFire: boolean;
  /** ダブル: ためる技の ねらい（2 ターン目に つかう） */
  aim: Pos | null;
  /** 本編: 浮いている のこりの ターン（ふわりいと。engine/mihate.ts） */
  float?: number;
  /** 本編: ねらいを つけた のこりの ターン（さぐりのふりこ。のこりが あるあいだ 技が 必ず 当たる） */
  lockOn?: number;
  /** 本編: ふきつなおみくじで ひいた 威力（その 技を つかう あいだだけ） */
  rollPower?: number;
  /** みがわりの 残り HP（0 や undefined は みがわり なし） */
  subHp?: number;
  /** アンコール（同じ 技しか 出せない 状態） */
  encore?: { move: string; turns: number };
  /** ふうせんが 割れた */
  balloonPopped?: boolean;
  /** まわりだす: 自分の 風技による とくこう +1 を この 場出しで 使ったか */
  mawaridasuUsed?: boolean;
  /** トコハル: りょうとうづかい（直前の攻撃分類）/ ほしあつめ / おくれざき / みきりステップ / 影縫い / ひきこみ / 薄い殻 / うつせみ待機 */
  lastCat?: 'phys' | 'spec';
  starCharged?: boolean;
  lateHit?: boolean;
  parryPrio?: boolean;
  noPrio?: number;
  delayed?: boolean;
  shellGuard?: boolean;
  moltPending?: boolean;
  /** 戦術もちもの第2弾・ダブル拡張: リズムメトロ連続技 / ひきかえしパック待機・交代先1ターン保護 / れんけいアタック直前対象 */
  metronomeMove?: string;
  metronomeCount?: number;
  ejectPackPending?: boolean;
  ejectGuard?: boolean;
  allyHitTarget?: Pos | null;
  /** 新環境: かがみがえし反射中の再帰防止フラグ */
  bouncing?: boolean;
}

export function freshVolatile(): Volatile {
  return {
    confusion: 0, flinch: false, protect: false, protectChain: 0, endure: false, leechSeed: false, taunt: 0, yawn: 0,
    charging: null, semi: false, recharge: false, focusEnergy: false, choiceLock: null, flashFire: false, roost: false,
    turnsOut: 0, toxic: 0, lastMove: null, damageTaken: null, moved: false, faintDone: false,
    cheer: false, drawFire: false, aim: null,
  };
}

export interface Combatant {
  mon: Monster;
  index: number; // 手持ちの何番目か
  side: Side;
  /** 場の 位置（ダブルで 0・1。シングルは 0） */
  slot: number;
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
  /** 場の 1 番目（slots[0] と 同じもの。シングルでは これだけ） */
  active: Combatant | null;
  /** 場の モンスター（シングルは 1 つ、ダブルは 2 つ。あいた 場所は null） */
  slots: (Combatant | null)[];
  /** crack: ひびわれのち（本編。engine/mihate.ts）、web: ねばねばネット、mire: ぬかるみ（トコハル） */
  hazards: { rocks: boolean; spikes: number; tspikes: number; crack?: boolean; web?: boolean; mire?: boolean };
  reflect: number;
  lightScreen: number;
  tailwind: number;
  /** ダブル: このターン まとめて ねらう 技を ふせぐ / せんせいわざを ふせぐ */
  spreadGuard: boolean;
  fastGuard?: boolean;
  /** 本編の 場の 状態の のこり ターン（ちずをひろげる・しるべいし・しおだまり。engine/mihate.ts） */
  survey?: number;
  guidepost?: number;
  tidepool?: number;
  /** 第 3 幕の 場の 状態（まもりのしめなわ・こころのちず。engine/mihateAct3.ts） */
  shimenawa?: number;
  mindMap?: number;
  /** トコハル: ひきぎわ（次の交代先の設置無効）/ ぬけがらがえりの殻 / かぜよみ延長回数 / ひきかえしパック保護 */
  cleanExit?: boolean;
  shellGuardNext?: boolean;
  ejectGuardNext?: boolean;
  windKept?: number;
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
  /** 重力状態の残りターン（全技命中 5/3 倍・飛行/浮遊/風船も接地） */
  gravity?: number;
  turn: number;
}

export type Action =
  /** slot -1 = わるあがき（やけっぱち）。aim はダブルで ねらう 位置（省略なら 正面の 相手） */
  | { kind: 'move'; slot: number; aim?: Pos }
  | { kind: 'switch'; to: number }
  | { kind: 'item'; item: string; target: number; moveSlot?: number }
  | { kind: 'ball'; item: string }
  | { kind: 'run' };

export type BattleResult = 'win' | 'lose' | 'run' | 'caught' | 'flee';

/**
 * side と slot で モンスターを さす イベントは、slot が 0 なら slot を はぶく（シングルは いつも はぶかれる）。
 * use の targets は ダブルで ねらった 位置（まとめて あたる 技は 全員）。
 */
export type BattleEvent =
  | { t: 'msg'; text: string }
  /** くりだした（snap はその時点の見た目。画面はこれを表示する） */
  | { t: 'send'; side: Side; slot?: number; index: number; snap: Snap }
  | { t: 'recall'; side: Side; slot?: number }
  | { t: 'use'; side: Side; slot?: number; move: string; targets?: Pos[] }
  | { t: 'hit'; side: Side; slot?: number; eff: number; crit: boolean }
  | { t: 'hp'; side: Side; slot?: number; hp: number }
  | { t: 'faint'; side: Side; slot?: number }
  | { t: 'status'; side: Side; slot?: number; status: MajorStatus | null }
  | { t: 'boost'; side: Side; slot?: number; stat: BoostKey; delta: number }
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
export interface Snap {
  species: string; level: number; hp: number; maxHp: number; status: MajorStatus | null; exp: number; shiny: boolean;
  /** 姿の 絵の id（種族の 絵と ちがう 姿の ときだけ。data/forms.ts） */
  sprite?: string;
}

/** shift: 相手が次を出す前に、こちらも入れかえるか聞く（入れかえ戦） */
export type Phase = 'action' | 'switch' | 'pivot' | 'shift' | 'end';
