/**
 * バトルエンジン（シングルバトルと ダブルバトル）。画面に依存しない純粋な TypeScript。
 *
 * 使い方:
 *   const b = new Battle({ player, enemy, kind: 'wild', playerName });
 *   events = b.start();                 // くりだす・登場時の特性
 *   events = b.submit({ kind: 'move', slot: 0 });   // 1 ターン進める（相手の行動は AI が選ぶ）
 *   b.phase が 'switch' なら b.submitSwitch(i)、'pivot' なら（とんぼ返り系のあと）b.submitSwitch(i)
 *   b.phase が 'end' なら b.result を見る
 *
 * ダブルバトル（opts.format === 'double'）: 場は 2 つずつ（sides[s].slots）。submit には 場の 順に 行動の 配列を わたす
 * （技は aim で ねらう 位置）。たおれた 場所は ターンの 終わりに 控えから うめる（phase 'switch' で b.switchSlot を うめる）。
 * 控えが いなければ その 場所は あく（1 体だけで たたかう）。シングルの 計算・乱数の 順・イベントは 変わらない。
 *
 * 計算は現行世代の式（設計書 §6.3）。補正は 4096 分率の代わりに小数で掛け、要所で丸める。
 * 天気（battle.field.weather）と フィールド（battle.terrain）は 5 ターン。始まり・終わりは 'weather'・'terrain' イベントで知らせる。
 * 相手に 見せた 特性・技・モンスターは記録しておき、AI（ai.ts）は それだけを 手がかりにする（abilityKnown など）。
 */
import { ABILITIES } from '../../data/abilities';
import { expGain } from '../../data/growth';
import { ITEMS } from '../../data/items';
import { isSpread, MOVES, targetOf } from '../../data/moves';
import type { BoostKey, MajorStatus, MoveData, StatKey, Terrain, Weather } from '../../data/schema';
import { SPECIES } from '../../data/species';
import { effectiveness, TYPE_NAMES, type TypeId } from '../../data/types';
import {
  addEvs, addExp, calcStats, displayName, expProgress, isFainted, maxHp, maxPp, speciesOf, type Monster,
} from '../../game/monster';
import { chooseEnemyAction, chooseEnemyReplacement } from './ai';
import { chooseDoubleActions, chooseReplacementDouble } from './aiDouble';
import {
  freshBoosts, freshVolatile, TERRAIN_NAMES, type Action, type BattleEvent, type BattleFormat, type BattleResult, type Combatant,
  type FieldState, type Phase, type Pos, type Side, type SideState, type TerrainState,
} from './state';

export interface BattleOpts {
  player: Monster[];
  enemy: Monster[];
  kind: 'wild' | 'trainer';
  playerName: string;
  /** トレーナー名（「たんけんか ユウ」など） */
  trainerName?: string;
  /** 0: でたらめ 1: 相性を見る 2: かしこい 3: 試練の主・最終戦 */
  aiLevel?: 0 | 1 | 2 | 3;
  rng?: () => number;
  /** 戦っていない仲間にも経験値（がくしゅうのわ） */
  expShare?: boolean;
  /** つかまえたことのある種族（リピートカプセル・捕獲クリティカル用） */
  caught?: Set<string>;
  /** 場所（よるカプセル・もぐりカプセル用） */
  place?: 'grass' | 'cave' | 'water' | 'night' | 'other';
  weather?: Weather | null;
  /** 賞金の基準（トレーナーごと） */
  prizeBase?: number;
  /** にげられない（伝説など） */
  noRun?: boolean;
  /** シンボル個体（メッセージが変わる） */
  symbol?: boolean;
  /** 相手トレーナーが使う回復の道具（AI レベル 2 以上） */
  enemyItems?: string[];
  /** 入れかえ戦（相手が次を出す前に、こちらも入れかえるか聞く。シングルだけ） */
  shift?: boolean;
  /** ダブルバトル（2 対 2）。省略は シングル */
  format?: BattleFormat;
  /** ぬし・伝説: 戦闘の はじめに 相手に かかる 能力ランク（「つよい オーラを まとっている！」） */
  startBoosts?: Partial<Record<BoostKey, number>>;
  /** プレイヤーが バッグの 道具を つかえない（むずかしさ しんげき の 試練・ボス戦） */
  noItems?: boolean;
  /** がくしゅうのわ で 戦っていない 仲間が もらう 割合（ふだんは 0.5） */
  expShareRate?: number;
  /** 経験値・努力値を くばらない（バトル施設など。レベルを 一時的に そろえた たたかい） */
  noExp?: boolean;
  /** 勝っても 賞金を もらわない（バトル施設など） */
  noPrize?: boolean;
}

const STAT_NAMES: Record<BoostKey, string> = {
  atk: 'こうげき', def: 'ぼうぎょ', spa: 'とくこう', spd: 'とくぼう', spe: 'すばやさ', acc: 'めいちゅう', eva: 'かいひ',
};
const STATUS_TEXT: Record<MajorStatus, string> = {
  brn: 'は やけどを おった！', par: 'は まひして うごきにくく なった！', psn: 'は どくに おかされた！',
  tox: 'は もうどくに おかされた！', slp: 'は ねむって しまった！', frz: 'は こおりついて しまった！',
};
const WEATHER_START: Record<Weather, string> = {
  sun: 'ひざしが つよく なった！', rain: 'あめが ふりはじめた！', sand: 'すなあらしが ふきはじめた！', snow: 'ゆきが ふりはじめた！',
};
const WEATHER_END: Record<Weather, string> = {
  sun: 'ひざしが もとに もどった。', rain: 'あめが やんだ。', sand: 'すなあらしが おさまった。', snow: 'ゆきが やんだ。',
};
/** 天気を 8 ターンに のばす 持ち物（道具が あれば） */
const WEATHER_ROCK: Record<Weather, string> = { sun: 'heat_rock', rain: 'damp_rock', sand: 'smooth_rock', snow: 'icy_rock' };
const TERRAIN_START: Record<Terrain, string> = {
  electric: 'あしもとを でんきが かけめぐった！', grassy: 'あしもとに わかばが しげった！',
  psychic: 'あしもとが ふしぎな ちからに つつまれた！', misty: 'あしもとに あさもやが たちこめた！',
};
const TERRAIN_END: Record<Terrain, string> = {
  electric: 'あしもとの でんきが きえた。', grassy: 'あしもとの わかばが かれた。',
  psychic: 'あしもとの ふしぎな ちからが きえた。', misty: 'あしもとの あさもやが はれた。',
};
/** フィールドで つよくなる タイプ（地面に いる モンスターの 技だけ） */
const TERRAIN_TYPE: Record<Terrain, TypeId | null> = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: null };
/** にわのこだま の タイプ */
const TERRAIN_PULSE: Record<Terrain, TypeId> = { electric: 'electric', grassy: 'grass', psychic: 'psychic', misty: 'fairy' };
const SURGE: Record<string, Terrain> = { electric_surge: 'electric', grassy_surge: 'grassy', psychic_surge: 'psychic', misty_surge: 'misty' };

export function stageMult(n: number): number {
  return n >= 0 ? (2 + n) / 2 : 2 / (2 - n);
}
export function accMult(n: number): number {
  const c = Math.max(-6, Math.min(6, n));
  return c >= 0 ? (3 + c) / 3 : 3 / (3 - c);
}
/** 0.5 ちょうどは切り捨てる丸め */
export function pokeRound(x: number): number {
  return Math.ceil(x - 0.5);
}

const CONTACT_PUNISH = new Set(['rough_skin', 'iron_barbs']);
/** おかまいなし（mold_breaker）で無視される、守りの特性 */
const BREAKABLE = new Set([
  'levitate', 'sturdy', 'thick_fat', 'water_absorb', 'volt_absorb', 'flash_fire', 'sap_sipper', 'lightning_rod', 'storm_drain',
  'clear_body', 'hyper_cutter', 'inner_focus', 'shield_dust', 'marvel_scale', 'multiscale', 'solid_rock', 'insomnia', 'immunity',
  'limber', 'water_veil', 'own_tempo', 'overcoat', 'unaware', 'soundproof', 'dry_skin', 'keen_eye', 'sky_sovereign', 'rune_ward',
]);

/** 相手を対象にしない（まもるで防がれず、命中判定もない）変化技 */
const FIELD_SPECIALS = new Set([
  'stealth_rock', 'spikes', 'toxic_spikes', 'reflect', 'light_screen', 'tailwind', 'trick_room', 'haze', 'heal_bell',
  'protect', 'endure', 'rest', 'focus_energy', 'belly_drum', 'weather_heal', 'roost',
]);

interface QueuedAction { side: Side; action: Action; prio: number; speed: number; tie: number; c?: Combatant }

const other = (s: Side): Side => (s === 0 ? 1 : 0);

export class Battle {
  readonly opts: BattleOpts;
  readonly sides: [SideState, SideState];
  readonly field: FieldState;
  phase: Phase = 'action';
  result: BattleResult | null = null;
  /** つかまえたモンスター（result === 'caught'） */
  caughtMon: Monster | null = null;
  /** 戦闘中にレベルが上がったモンスター（進化の確認用） */
  readonly leveled = new Set<string>();
  /** 相手 1 匹ずつ、その相手と戦った味方（経験値の分配用） */
  private participants = new Set<number>();
  private ev: BattleEvent[] = [];
  private rng: () => number;
  private queue: QueuedAction[] = [];
  private escapeTries = 0;
  private turnsElapsed = 0;
  private pendingPivot: Side | null = null;
  private pendingEnemy = -1;
  /** 相手の行動（不意打ち系の判定用） */
  private chosen: [Action | null, Action | null] = [null, null];
  private ended = false;
  readonly format: BattleFormat;
  /** ダブル: 相手 1 体ずつ（uid）、その相手と 場に いっしょに いた 味方（経験値の分配用） */
  private foeParticipants = new Map<string, Set<number>>();
  /** ダブル: 行動を えらんだ モンスターごとの 行動（不意打ち系の判定用） */
  private chosenBy = new Map<Combatant, Action>();
  /** ダブル: うめる 場所（phase 'switch'） */
  private pendingSwitch: number[] = [];
  /** とんぼ返り系で 交代する 場所 */
  private pivotSlot = 0;
  /** いま 行動している モンスター */
  private acting: Combatant | null = null;
  /** 相手に はたきおとされた・うばわれた・いれかえられた 味方の持ち物（戦闘後に戻す） */
  private restoreItems = new Map<string, string | null>();
  private enemyItems: string[];
  /** 相手に 知られた 特性・技・モンスター（uid ごと。AI は これだけを 見る） */
  private shownAbility = new Set<string>();
  private shownMoves = new Map<string, Set<string>>();
  private shownMons = new Set<string>();

  constructor(opts: BattleOpts) {
    this.opts = opts;
    this.rng = opts.rng ?? Math.random;
    this.format = opts.format ?? 'single';
    const n = this.format === 'double' ? 2 : 1;
    const side = (party: Monster[]): SideState => ({
      party, active: null, slots: Array.from({ length: n }, () => null), hazards: { rocks: false, spikes: 0, tspikes: 0 },
      reflect: 0, lightScreen: 0, tailwind: 0, spreadGuard: false,
    });
    this.sides = [side(opts.player), side(opts.enemy)];
    this.field = { weather: opts.weather ?? null, weatherTurns: opts.weather ? 9999 : 0, terrain: null, trickRoom: 0, turn: 0 };
    this.enemyItems = [...(opts.enemyItems ?? [])];
  }

  // ------------------------------------------------------------ 公開 API
  get player(): Combatant { return this.lead(0)!; }
  get enemy(): Combatant { return this.lead(1)!; }
  get isDouble(): boolean { return this.format === 'double'; }

  /** 場の 先頭（シングルは active。ダブルは たおれていない 方を 先に） */
  private lead(s: Side): Combatant | null {
    const sd = this.sides[s];
    if (!this.isDouble) return sd.active;
    return sd.slots.find((c) => !!c && !isFainted(c.mon)) ?? sd.slots.find((c) => !!c) ?? null;
  }

  /** 場に いる（たおれていない）モンスター。場の 順 */
  fielded(s: Side): Combatant[] {
    return this.sides[s].slots.filter((c): c is Combatant => !!c && !isFainted(c.mon));
  }

  /** その 位置の モンスター（いなければ null） */
  at(p: Pos): Combatant | null {
    return this.sides[p.side].slots[p.slot] ?? null;
  }

  /** 味方（ダブルの となり。いなければ null） */
  allyOf(c: Combatant): Combatant | null {
    if (!this.isDouble) return null;
    return this.fielded(c.side).find((x) => x !== c) ?? null;
  }

  /** 場に 出ている 手持ちの 番号（たおれていても 場に いれば ふくむ） */
  onField(s: Side): number[] {
    return this.sides[s].slots.filter((c): c is Combatant => !!c).map((c) => c.index);
  }

  /** 控え（場に いない、たたかえる モンスターの 番号） */
  benchOf(s: Side): number[] {
    const on = this.onField(s);
    return this.sides[s].party.map((_m, i) => i).filter((i) => !isFainted(this.sides[s].party[i]) && !on.includes(i));
  }

  /** phase が 'switch'・'pivot' の とき、うめる 場所 */
  get switchSlot(): number {
    if (this.phase === 'pivot') return this.pivotSlot;
    return this.pendingSwitch[0] ?? 0;
  }

  /**
   * ダブル: その技で えらべる ねらい（相手 1 体の技は 場の 相手、だれでもの技は 味方も）。
   * えらばない技（まとめて・自分・場）は あたる 位置を かえす（画面の しるし用）。
   */
  targetOptions(c: Combatant, mv: MoveData): { pick: boolean; targets: Pos[] } {
    const tg = targetOf(mv);
    const pos = (x: Combatant): Pos => ({ side: x.side, slot: x.slot });
    const foes = this.fielded(other(c.side)).map(pos);
    const ally = this.allyOf(c);
    switch (tg) {
      case 'foe': case 'randomFoe': return { pick: tg === 'foe' && foes.length > 1, targets: foes };
      case 'any': {
        const t = [...foes, ...(ally ? [pos(ally)] : [])];
        return { pick: t.length > 1, targets: t };
      }
      case 'ally': return { pick: false, targets: ally ? [pos(ally)] : [] };
      case 'foes': case 'foeSide': return { pick: false, targets: foes };
      case 'all': return { pick: false, targets: [...foes, ...(ally ? [pos(ally)] : [])] };
      case 'allySide': return { pick: false, targets: [pos(c), ...(ally ? [pos(ally)] : [])] };
      case 'field': return { pick: false, targets: [...foes, pos(c), ...(ally ? [pos(ally)] : [])] };
      default: return { pick: false, targets: [pos(c)] };
    }
  }
  get isWild(): boolean { return this.opts.kind === 'wild'; }
  /** いまの フィールド（なければ null）。turns は のこりの ターン数 */
  get terrain(): TerrainState | null { return this.field.terrain; }

  /** その特性が 相手にも わかっているか（はたらいて 見えた） */
  abilityKnown(m: Monster): boolean { return this.shownAbility.has(m.uid); }
  /** 相手にも 見えた 技（つかった技） */
  knownMoves(m: Monster): string[] { return [...(this.shownMoves.get(m.uid) ?? [])]; }
  /** 場に 出たことが あるか（相手に 見えたか） */
  wasSeen(m: Monster): boolean { return this.shownMons.has(m.uid); }

  start(): BattleEvent[] {
    this.ev = [];
    if (this.isDouble) return this.startDouble();
    const e = this.sides[1].party.findIndex((m) => !isFainted(m));
    const p = this.sides[0].party.findIndex((m) => !isFainted(m));
    if (this.opts.kind === 'wild') {
      const m = this.sides[1].party[e];
      this.msg(this.opts.symbol ? `つよい けはいの ${displayName(m)}が あらわれた！` : `やせいの ${displayName(m)}が とびだして きた！`);
    } else {
      this.msg(`${this.opts.trainerName}が しょうぶを しかけて きた！`);
    }
    this.sendOut(1, e, false);
    this.sendOut(0, p, false);
    const aura = this.opts.startBoosts;
    if (aura && Object.values(aura).some((v) => v)) {
      const foe = this.sides[1].active!;
      this.msg(`${this.nameOf(foe)}は つよい オーラを まとっている！`);
      this.boost(foe, aura, true);
    }
    const first = this.order();
    this.entryEffectsOf(this.sides[first[0]].active);
    this.entryEffectsOf(this.sides[first[1]].active);
    this.phase = 'action';
    return this.flush();
  }

  /** ダブル: 2 体ずつ くりだす（1 体しか いなければ 1 体） */
  private startDouble(): BattleEvent[] {
    this.msg(this.opts.kind === 'wild' ? 'やせいの モンスターが あらわれた！' : `${this.opts.trainerName}が しょうぶを しかけて きた！`);
    for (const side of [1, 0] as Side[]) {
      const ids = this.sides[side].party.map((_m, i) => i).filter((i) => !isFainted(this.sides[side].party[i])).slice(0, 2);
      ids.forEach((idx, slot) => this.sendOut(side, idx, false, slot));
    }
    // オーラ（startBoosts）は 相手 2 体とも
    const aura = this.opts.startBoosts;
    if (aura && Object.values(aura).some((v) => v)) {
      for (const foe of this.fielded(1)) {
        this.msg(`${this.nameOf(foe)}は つよい オーラを まとっている！`);
        this.boost(foe, aura, true);
      }
    }
    for (const c of this.orderAll()) this.entryEffectsOf(c);
    this.markParticipants();
    this.phase = 'action';
    return this.flush();
  }

  /** プレイヤーが 道具を つかえない ときの ことば（つかえるなら null） */
  get itemBlockReason(): string | null {
    return this.opts.noItems ? 'この しょうぶでは どうぐを つかえない！' : null;
  }

  /** プレイヤーが選べる技（PP・ちょうはつ・こだわり・いくさのベストを考慮） */
  usableMoves(): boolean[] {
    return this.usableMovesOf(this.player);
  }

  /** そのモンスターが 選べる技（ダブルで 場の 2 体目にも つかう） */
  usableMovesOf(c: Combatant): boolean[] {
    return c.mon.moves.map((s) => this.moveUsable(c, s.id, s.pp));
  }

  mustStruggle(c: Combatant = this.player): boolean {
    return this.usableMovesOf(c).every((x) => !x);
  }

  canSwitchTo(i: number): boolean {
    const m = this.sides[0].party[i];
    if (this.isDouble) return !!m && !isFainted(m) && !this.onField(0).includes(i);
    return !!m && !isFainted(m) && i !== this.player?.index;
  }

  canRun(): boolean {
    return this.isWild && !this.opts.noRun;
  }

  /** 反動・ため技などで、このターンの行動が決まっている */
  isForced(side: Side, slot = 0): boolean {
    const c = this.sides[side].slots[slot];
    return !!c && !!this.forcedAction(c);
  }

  /** その技を今えらべるか */
  canUseMove(c: Combatant, slot: number): boolean {
    const s = c.mon.moves[slot];
    return !!s && this.moveUsable(c, s.id, s.pp);
  }

  /** 場に出したときの姿（AI の見積もり用。状態は変えない） */
  previewCombatant(side: Side, index: number): Combatant {
    return this.makeCombatant(side, index);
  }

  /** 相手トレーナーの残りの道具（AI 用） */
  get enemyBag(): readonly string[] {
    return this.enemyItems;
  }

  takeEnemyItem(i: number): void {
    this.enemyItems.splice(i, 1);
  }

  random(): number {
    return this.rng();
  }

  /** 1 ターン 進める。ダブルでは 場の 順に 行動の 配列（あいた 場所は 何でもよい） */
  submit(actions: Action | (Action | null)[]): BattleEvent[] {
    if (this.phase !== 'action') return [];
    if (this.isDouble) return this.submitDouble(Array.isArray(actions) ? actions : [actions]);
    const action = Array.isArray(actions) ? actions[0]! : actions;
    this.ev = [];
    const pa = this.forcedAction(this.player) ?? action;
    const ea = this.forcedAction(this.enemy) ?? chooseEnemyAction(this);
    this.chosen = [pa, ea];
    this.field.turn++;
    this.turnsElapsed++;
    for (const s of [0, 1] as Side[]) {
      const c = this.sides[s].active!;
      c.v.moved = false;
      c.v.damageTaken = null;
      c.v.flinch = false;
      c.v.turnsOut++;
    }
    this.queue = this.orderActions([{ side: 0, action: pa }, { side: 1, action: ea }]);
    this.runQueue();
    return this.flush();
  }

  private submitDouble(acts: (Action | null)[]): BattleEvent[] {
    this.ev = [];
    const foeActs = chooseDoubleActions(this, 1);
    this.field.turn++;
    this.turnsElapsed++;
    this.chosenBy.clear();
    const list: { side: Side; action: Action; c: Combatant }[] = [];
    for (const side of [0, 1] as Side[]) {
      this.sides[side].spreadGuard = false;
      this.sides[side].slots.forEach((c, slot) => {
        if (!c || isFainted(c.mon)) return;
        const pick = side === 0 ? acts[slot] : foeActs[slot];
        const action = this.forcedAction(c) ?? pick ?? this.fallbackAction(c);
        this.chosenBy.set(c, action);
        c.v.moved = false;
        c.v.damageTaken = null;
        c.v.flinch = false;
        c.v.cheer = false;
        c.v.drawFire = false;
        c.v.turnsOut++;
        list.push({ side, action, c });
      });
    }
    this.markParticipants();
    this.queue = this.orderActions(list);
    this.runQueue();
    return this.flush();
  }

  /** 行動が わたされなかった ときの 技（つかえる 最初の技。なければ やけっぱち） */
  private fallbackAction(c: Combatant): Action {
    return { kind: 'move', slot: this.usableMovesOf(c).indexOf(true) };
  }

  /** ひんしの後の交代、またはとんぼ返り系の交代先を選ぶ（ダブルは b.switchSlot の 場所に 出す） */
  submitSwitch(index: number): BattleEvent[] {
    this.ev = [];
    if (this.phase === 'pivot') {
      this.switchTo(0, index, true, false, this.pivotSlot);
      this.pendingPivot = null;
      this.phase = 'action';
      this.runQueue();
      return this.flush();
    }
    if (this.phase !== 'switch') return [];
    if (this.isDouble) {
      const slot = this.pendingSwitch.shift() ?? 0;
      this.switchTo(0, index, false, false, slot);
      if (!this.ended && !this.pendingSwitch.length) this.afterTurnDouble(true);
      return this.flush();
    }
    this.switchTo(0, index, false);
    if (!this.ended) this.afterTurnReplacements();
    return this.flush();
  }

  /** 入れかえ戦: 相手が次を出す前に、こちらも入れかえる（null なら入れかえない） */
  submitShift(index: number | null): BattleEvent[] {
    this.ev = [];
    if (this.phase !== 'shift') return [];
    if (index !== null && this.canSwitchTo(index)) this.switchTo(0, index);
    const next = this.pendingEnemy;
    this.pendingEnemy = -1;
    if (!this.ended && next >= 0) this.switchTo(1, next, false);
    if (!this.ended) this.enemyReplace();
    if (!this.ended) {
      if (this.sides[0].active && isFainted(this.sides[0].active.mon)) this.phase = 'switch';
      else this.phase = 'action';
      this.checkEnd();
    }
    return this.flush();
  }

  /** 戦闘中に覚える技を決めた（replaceSlot が null なら覚えない） */
  learnMove(index: number, moveId: string, replaceSlot: number | null): void {
    const m = this.sides[0].party[index];
    if (!m || replaceSlot === null) return;
    const mv = MOVES[moveId];
    if (!mv) return;
    m.moves[replaceSlot] = { id: moveId, pp: mv.pp, ppUp: 0 };
  }

  // ------------------------------------------------------------ 進行
  private runQueue(): void {
    while (this.queue.length && !this.ended) {
      const q = this.queue.shift()!;
      if (this.isDouble) {
        // 交代・ひんしで 場を はなれた モンスターの 行動は とばす
        const qc = q.c!;
        if (this.sides[q.side].slots[qc.slot] !== qc || isFainted(qc.mon)) continue;
        this.doAction(q.side, q.action, qc);
        if (this.ended) return;
        if (this.pendingPivot === 0) { this.phase = 'pivot'; return; }
        continue;
      }
      const c = this.sides[q.side].active;
      if (!c || isFainted(c.mon)) continue;
      this.doAction(q.side, q.action);
      if (this.ended) return;
      if (this.pendingPivot === 0) { this.phase = 'pivot'; return; }
    }
    if (this.ended) return;
    this.endOfTurn();
    if (this.ended) return;
    if (this.isDouble) this.afterTurnDouble();
    else this.afterTurnReplacements();
  }

  /**
   * ダブル: ターンの 終わりに あいた 場所を 控えから うめる（プレイヤーが 先、相手が あと）。
   * 控えが たりなければ その 場所は あける。playerDone は プレイヤーが 出し終えた とき。
   */
  private afterTurnDouble(playerDone = false): void {
    if (this.checkEnd()) return;
    if (!playerDone) {
      this.pendingSwitch = [];
      let bench = this.benchOf(0).length;
      this.sides[0].slots.forEach((c, slot) => {
        if (c && !isFainted(c.mon)) return;
        if (bench > 0) { this.pendingSwitch.push(slot); bench--; } else if (c) this.place(0, slot, null);
      });
      if (this.pendingSwitch.length) { this.phase = 'switch'; return; }
    }
    this.enemyFillDouble();
    if (this.ended) return;
    this.phase = 'action';
  }

  private enemyFillDouble(): void {
    // 出てすぐ しかけで たおれたら、続けて次を出す
    for (let guard = 0; guard < 12 && !this.ended; guard++) {
      const sd = this.sides[1];
      const slot = sd.slots.findIndex((c) => !c || isFainted(c.mon));
      if (slot < 0) return;
      const next = this.benchOf(1).length ? chooseReplacementDouble(this, 1, slot, false) : -1;
      if (next < 0) {
        sd.slots.forEach((c, i) => { if (c && isFainted(c.mon)) this.place(1, i, null); });
        return;
      }
      this.switchTo(1, next, false, false, slot);
    }
  }

  private afterTurnReplacements(): void {
    if (this.checkEnd()) return;
    const playerDown = this.sides[0].active && isFainted(this.sides[0].active.mon);
    if (playerDown) { this.phase = 'switch'; return; }
    const enemyDown = this.sides[1].active && isFainted(this.sides[1].active.mon);
    if (enemyDown && this.opts.shift && this.opts.kind === 'trainer' && this.sides[0].party.some((m, i) => !isFainted(m) && i !== this.player.index)) {
      const next = chooseEnemyReplacement(this);
      if (next >= 0) {
        this.pendingEnemy = next;
        this.msg(`${this.opts.trainerName}は ${displayName(this.sides[1].party[next])}を くりだそうと している。`);
        this.phase = 'shift';
        return;
      }
    }
    if (enemyDown) this.enemyReplace();
    if (this.ended) return;
    if (this.sides[0].active && isFainted(this.sides[0].active.mon)) { this.phase = 'switch'; return; }
    this.phase = 'action';
  }

  private enemyReplace(): void {
    // 出てすぐ ステルスロックなどで たおれたら、続けて次を出す
    for (let guard = 0; guard < 6; guard++) {
      const a = this.sides[1].active;
      if (this.ended || (a && !isFainted(a.mon))) return;
      const next = chooseEnemyReplacement(this);
      if (next < 0) return;
      this.switchTo(1, next, false);
    }
  }

  /** 勝ち負けの判定。決着していれば true */
  private checkEnd(): boolean {
    if (this.ended) return true;
    const alive = (s: Side) => this.sides[s].party.some((m) => !isFainted(m));
    if (!alive(1)) {
      if (this.opts.kind === 'trainer') {
        this.msg(`${this.opts.trainerName}との しょうぶに かった！`);
      }
      if (this.opts.kind === 'trainer' && !this.opts.noPrize) {
        const last = this.sides[1].party[this.sides[1].party.length - 1];
        let prize = (this.opts.prizeBase ?? 40) * (last?.level ?? 5);
        if (this.sides[0].party.some((m) => m.item && ITEMS[m.item]?.held === 'amulet_coin')) prize *= 2;
        this.ev.push({ t: 'money', amount: prize });
        this.msg(`${prize}リン もらった！`);
      }
      this.finish('win');
      return true;
    }
    if (!alive(0)) {
      this.msg('てもちの モンスターが みんな たおれて しまった……');
      this.finish('lose');
      return true;
    }
    return false;
  }

  private finish(r: BattleResult): void {
    this.ended = true;
    this.result = r;
    this.phase = 'end';
    // 戦闘中だけの変化を戻す（能力ランクなどはモンスター側に残らない）
    for (const m of this.sides[0].party) {
      if (m.status === 'tox') m.status = 'psn';
      if (this.restoreItems.has(m.uid)) m.item = this.restoreItems.get(m.uid) ?? null;
    }
    this.ev.push({ t: 'end', result: r });
  }

  private forcedAction(c: Combatant): Action | null {
    if (c.v.recharge) return { kind: 'move', slot: -2 };
    if (c.v.charging) {
      const slot = c.mon.moves.findIndex((s) => s.id === c.v.charging);
      return { kind: 'move', slot: slot >= 0 ? slot : -1 };
    }
    return null;
  }

  private orderActions(list: { side: Side; action: Action; c?: Combatant }[]): QueuedAction[] {
    const q = list.map(({ side, action, c: who }): QueuedAction => {
      const c = who ?? this.sides[side].active!;
      let prio = 0;
      if (action.kind === 'switch') prio = 7;
      else if (action.kind === 'item' || action.kind === 'ball' || action.kind === 'run') prio = 8;
      else if (action.kind === 'move') prio = this.priorityOf(c, this.moveForSlot(c, action.slot));
      return { side, action, prio, speed: this.speedOf(c), tie: this.rng(), ...(who ? { c: who } : {}) };
    });
    const tr = this.field.trickRoom > 0;
    q.sort((a, b) => {
      if (a.prio !== b.prio) return b.prio - a.prio;
      if (a.speed !== b.speed) return tr && a.prio < 7 ? a.speed - b.speed : b.speed - a.speed;
      return a.tie - b.tie;
    });
    return q;
  }

  /** 技の優先度（いたずらずき・かぜきりを ふくむ） */
  priorityOf(c: Combatant, mv: MoveData): number {
    let prio = mv.prio ?? 0;
    if (c.ability === 'prankster' && mv.cat === 'status') prio += 1;
    if (c.ability === 'gale_wings' && mv.type === 'flying' && c.mon.hp === c.stats.hp) prio += 1;
    return prio;
  }

  /** 場に出たときの特性・ターンの終わりの順（速い順。同じなら でたらめ。さかさまのへやでは 遅い順） */
  private order(): [Side, Side] {
    const a = this.speedOf(this.sides[0].active!);
    const b = this.speedOf(this.sides[1].active!);
    let first: Side;
    if (a === b) first = this.rng() < 0.5 ? 0 : 1;
    else first = (a > b) !== (this.field.trickRoom > 0) ? 0 : 1;
    return first === 0 ? [0, 1] : [1, 0];
  }

  /** ダブル: 場の 全員を 速い順に（同じなら でたらめ。さかさまのへやでは 遅い順） */
  private orderAll(): Combatant[] {
    const tr = this.field.trickRoom > 0;
    const list = [...this.fielded(0), ...this.fielded(1)].map((c) => ({ c, s: this.speedOf(c), tie: this.rng() }));
    list.sort((a, b) => (a.s !== b.s ? (tr ? a.s - b.s : b.s - a.s) : a.tie - b.tie));
    return list.map((x) => x.c);
  }

  /** 相手（場に いて たおれていない。シングルは 正面の 1 体） */
  private foesOf(c: Combatant): Combatant[] {
    if (this.isDouble) return this.fielded(other(c.side));
    const f = this.sides[other(c.side)].active;
    return f && !isFainted(f.mon) ? [f] : [];
  }

  /** ダブル: 相手と 場に いっしょに いる 味方を、その相手の 経験値の 分配先に くわえる */
  private markParticipants(): void {
    const mine = this.fielded(0).map((c) => c.index);
    for (const f of this.fielded(1)) {
      let set = this.foeParticipants.get(f.mon.uid);
      if (!set) this.foeParticipants.set(f.mon.uid, (set = new Set()));
      for (const i of mine) set.add(i);
    }
  }

  private place(side: Side, slot: number, c: Combatant | null): void {
    this.sides[side].slots[slot] = c;
    if (slot === 0) this.sides[side].active = c;
  }

  // ------------------------------------------------------------ 行動
  private doAction(side: Side, a: Action, c: Combatant = this.sides[side].active!): void {
    this.acting = c;
    switch (a.kind) {
      case 'switch':
        if (this.isDouble && !this.benchOf(side).includes(a.to)) return; // もう 場に いる・たおれた
        this.switchTo(side, a.to, true, false, c.slot);
        return;
      case 'run':
        this.tryRun();
        return;
      case 'ball':
        this.throwBall(a.item);
        return;
      case 'item':
        this.useItemInBattle(side, a.item, a.target, a.moveSlot);
        return;
      case 'move': {
        if (a.slot === -2) { // 反動で動けない
          c.v.recharge = false;
          this.msg(`${this.nameOf(c)}は はんどうで うごけない！`);
          c.v.moved = true;
          return;
        }
        this.useMove(c, a.slot, a.aim);
        c.v.moved = true;
      }
    }
  }

  private moveForSlot(c: Combatant, slot: number): MoveData {
    if (slot < 0) return MOVES['struggle'] ?? STRUGGLE;
    return MOVES[c.mon.moves[slot]?.id] ?? STRUGGLE;
  }

  private moveUsable(c: Combatant, id: string, pp: number): boolean {
    const mv = MOVES[id];
    if (!mv || pp <= 0) return false;
    if (c.v.taunt > 0 && mv.cat === 'status') return false;
    if (c.v.choiceLock && c.v.choiceLock !== id) return false;
    if (c.mon.item && ITEMS[c.mon.item]?.held === 'assault_vest' && mv.cat === 'status') return false;
    return true;
  }

  private useMove(c: Combatant, slot: number, aim?: Pos): void {
    const foeSide: Side = c.side === 0 ? 1 : 0;
    const t = this.sides[foeSide].active!;
    let mv = this.moveForSlot(c, slot);
    const charging = !!c.v.charging;

    // ---- 行動できるか（ねむり・こおり・まひ・ひるみ・こんらん）
    if (c.mon.status === 'slp') {
      c.mon.sleep = (c.mon.sleep ?? 1) - (c.ability === 'early_bird' ? 2 : 1);
      if ((c.mon.sleep ?? 0) <= 0) {
        this.setStatus(c, null);
        this.msg(`${this.nameOf(c)}は めを さました！`);
      } else if (mv.special !== 'sleep_talk') {
        this.msg(`${this.nameOf(c)}は ぐうぐう ねむっている。`);
        c.v.charging = null; c.v.semi = false;
        return;
      }
    } else if (c.mon.status === 'frz') {
      if (this.rng() < 0.2 || mv.flags?.includes('thaw')) {
        this.setStatus(c, null);
        this.msg(`${this.nameOf(c)}の こおりが とけた！`);
      } else {
        this.msg(`${this.nameOf(c)}は こおって しまって うごけない！`);
        return;
      }
    }
    if (c.v.flinch) {
      this.msg(`${this.nameOf(c)}は ひるんで うごけなかった！`);
      c.v.charging = null; c.v.semi = false;
      return;
    }
    if (c.v.confusion > 0) {
      c.v.confusion--;
      if (c.v.confusion === 0) this.msg(`${this.nameOf(c)}の こんらんが とけた！`);
      else {
        this.msg(`${this.nameOf(c)}は こんらんしている！`);
        if (this.rng() < 1 / 3) {
          const dmg = this.confusionDamage(c);
          this.msg('わけも わからず じぶんを こうげきした！');
          this.damage(c, dmg);
          c.v.charging = null; c.v.semi = false;
          return;
        }
      }
    }
    if (c.mon.status === 'par' && this.rng() < 0.25) {
      this.msg(`${this.nameOf(c)}は からだが しびれて うごけない！`);
      c.v.charging = null; c.v.semi = false;
      return;
    }

    // ---- ねごと
    if (mv.special === 'sleep_talk') {
      if (c.mon.status !== 'slp') { this.announce(c, mv); this.msg('しかし うまく きまらなかった！'); this.spendPp(c, slot); return; }
      const others = c.mon.moves.filter((s) => s.id !== mv.id && !MOVES[s.id]?.special?.match(/charge_turn|solar_beam|sleep_talk|recharge/));
      this.announce(c, mv);
      this.spendPp(c, slot);
      if (!others.length) { this.msg('しかし うまく きまらなかった！'); return; }
      mv = MOVES[others[Math.floor(this.rng() * others.length)].id];
      slot = -3; // PP は消費しない
    }

    // ---- ちょうはつ
    if (c.v.taunt > 0 && mv.cat === 'status' && !charging) {
      this.msg(`${this.nameOf(c)}は ちょうはつされて ${mv.name}を だせない！`);
      return;
    }

    // ---- ためる技（1 ターン目）
    if (!charging && (mv.special === 'charge_turn' || (mv.special === 'solar_beam' && this.field.weather !== 'sun'))) {
      this.announce(c, mv);
      c.v.lastMove = mv.id;
      if (slot >= 0) this.spendPp(c, slot);
      c.v.charging = mv.id;
      if (this.isDouble) c.v.aim = aim ?? null;
      if (mv.special === 'charge_turn') {
        c.v.semi = true;
        this.msg(mv.type === 'ground' ? `${this.nameOf(c)}は じめんに もぐった！` : `${this.nameOf(c)}は そらたかく とびあがった！`);
      } else this.msg(`${this.nameOf(c)}は ひかりを あつめている！`);
      return;
    }
    if (charging) { c.v.charging = null; c.v.semi = false; } else if (slot >= 0) this.spendPp(c, slot);
    if (this.isDouble) {
      const targets = this.resolveTargets(c, mv, aim ?? c.v.aim);
      c.v.aim = null;
      this.announce(c, mv, targets);
      c.v.lastMove = mv.id;
      if (slot >= 0 && c.mon.item && ITEMS[c.mon.item]?.held?.startsWith('choice')) c.v.choiceLock = mv.id;
      this.executeDouble(c, mv, targets);
      return;
    }
    this.announce(c, mv);
    c.v.lastMove = mv.id;
    if (slot >= 0 && c.mon.item && ITEMS[c.mon.item]?.held?.startsWith('choice')) c.v.choiceLock = mv.id;

    // ---- 対象への命中判定
    if (this.targetsFoe(mv)) {
      if (isFainted(t.mon)) { this.msg('しかし あいてが いない！'); return; }
      if (t.v.protect && mv.special !== 'roar') {
        this.msg(`${this.nameOf(t)}は まもりを かためている！`);
        return;
      }
      if (this.sides[t.side].spreadGuard && isSpread(targetOf(mv))) {
        this.msg(`${this.nameOf(t)}は いわの かべに まもられている！`);
        return;
      }
      // ゆめうつつのにわ: 地面に いる 相手には 先制の技が とどかない
      if (this.field.terrain?.id === 'psychic' && this.grounded(t) && this.priorityOf(c, mv) > 0) {
        this.msg(`${this.nameOf(t)}は ふしぎな ちからに まもられている！`);
        return;
      }
      // いたずらずきで 先に だした 変化技は あくタイプに きかない
      if (mv.cat === 'status' && c.ability === 'prankster' && t.types.includes('dark')) {
        this.msg(`${this.nameOf(t)}には きかない みたいだ……`);
        return;
      }
      if (!this.checkSpecialPrecondition(c, t, mv)) return;
      if (!this.hits(c, t, mv)) {
        this.msg(`しかし ${this.nameOf(t)}には あたらなかった！`);
        if (mv.special === 'explosion') this.faintUser(c);
        return;
      }
    }

    if (mv.cat === 'status') {
      this.statusMove(c, t, mv);
      return;
    }
    this.attack(c, t, mv);
  }

  /**
   * ダブル: 技の 対象を きめる。相手 1 体の技は ねらった 相手が いなければ もう 1 体へ。
   * ひきつける技（draw_fire）と かみなりよせ・みずよせの 特性は 相手 1 体の技を よせる。自分・場の技は 空。
   */
  private resolveTargets(c: Combatant, mv: MoveData, aim: Pos | null): Combatant[] {
    const tg = targetOf(mv);
    const foes = this.fielded(other(c.side));
    const ally = this.allyOf(c);
    switch (tg) {
      case 'self': case 'allySide': case 'foeSide': case 'field': return [];
      case 'ally': return ally ? [ally] : [];
      case 'foes': return foes;
      case 'all': return ally ? [...foes, ally] : foes;
      case 'randomFoe': return foes.length ? [foes[Math.floor(this.rng() * foes.length)]] : [];
    }
    // 1 体を ねらう技（foe・any）
    if (aim && aim.side === c.side) {
      const a = this.at(aim);
      return tg === 'any' && a && a !== c && !isFainted(a.mon) ? [a] : [];
    }
    let t = foes.find((f) => f.slot === (aim?.slot ?? c.slot)) ?? foes[0];
    if (!t) return [];
    if (!t.v.drawFire) {
      const lure = foes.find((f) => f.v.drawFire);
      if (lure) t = lure;
      else {
        const type = this.moveType(c, mv);
        const rod = type === 'electric' ? 'lightning_rod' : type === 'water' ? 'storm_drain' : null;
        if (rod && t.ability !== rod) {
          const r = [...foes, ...(ally ? [ally] : [])].find((x) => x !== t && x.ability === rod && !this.ignoresAbility(c, x));
          if (r) t = r;
        }
      }
    }
    return [t];
  }

  /** ダブル: 対象ごとに まもる・命中を しらべてから、まとめて あてる（2 体以上なら 威力 0.75 倍） */
  private executeDouble(c: Combatant, mv: MoveData, targets: Combatant[]): void {
    const tg = targetOf(mv);
    if (tg === 'self' || tg === 'allySide' || tg === 'foeSide' || tg === 'field') {
      this.statusMove(c, c, mv);
      return;
    }
    if (!targets.length) {
      this.msg(tg === 'ally' ? 'しかし うまく きまらなかった！' : 'しかし あいてが いない！');
      return;
    }
    const spread = isSpread(tg);
    const hit: Combatant[] = [];
    for (const t of targets) {
      if (isFainted(t.mon)) continue;
      const foe = t.side !== c.side;
      if (t.v.protect && mv.special !== 'roar') { this.msg(`${this.nameOf(t)}は まもりを かためている！`); continue; }
      if (spread && this.sides[t.side].spreadGuard) { this.msg(`${this.nameOf(t)}は いわの かべに まもられている！`); continue; }
      if (foe && this.field.terrain?.id === 'psychic' && this.grounded(t) && this.priorityOf(c, mv) > 0) {
        this.msg(`${this.nameOf(t)}は ふしぎな ちからに まもられている！`);
        continue;
      }
      if (foe && mv.cat === 'status' && c.ability === 'prankster' && t.types.includes('dark')) {
        this.msg(`${this.nameOf(t)}には きかない みたいだ……`);
        continue;
      }
      if (!this.checkSpecialPrecondition(c, t, mv)) continue;
      if (!this.hits(c, t, mv)) { this.msg(`しかし ${this.nameOf(t)}には あたらなかった！`); continue; }
      hit.push(t);
    }
    if (!hit.length) {
      if (mv.special === 'explosion') { this.faintUser(c); this.checkFaints(c); }
      return;
    }
    if (mv.cat === 'status') {
      for (const t of hit) {
        if (this.ended) return;
        this.statusMove(c, t, mv);
      }
      return;
    }
    this.attackMulti(c, hit, mv, spread && hit.length > 1);
  }

  /** 相手に 向けて 出す技か（場や自分に はたらく 変化技は false。まもる・命中判定の 対象外） */
  targetsFoe(mv: MoveData): boolean {
    return !(mv.cat === 'status' && (FIELD_SPECIALS.has(mv.special ?? '') || mv.weather || mv.terrain || this.selfTargeted(mv)));
  }

  private selfTargeted(mv: MoveData): boolean {
    const tg = mv.target;
    if (tg === 'self' || tg === 'field' || tg === 'allySide' || tg === 'foeSide' || tg === 'ally') return true;
    if (mv.heal) return true;
    if (mv.boosts && mv.boostSelf) return true;
    return false;
  }

  /** 技を使う前の条件（ふいうち・ねこだまし・ゆめくい など）。失敗なら false */
  private checkSpecialPrecondition(c: Combatant, t: Combatant, mv: MoveData): boolean {
    const fail = () => { this.msg('しかし うまく きまらなかった！'); return false; };
    switch (mv.special) {
      case 'sucker_punch': {
        const ta = this.isDouble ? this.chosenBy.get(t) : this.chosen[t.side];
        if (t.v.moved || !ta || ta.kind !== 'move') return fail();
        const tm = this.moveForSlot(t, ta.slot);
        if (tm.cat === 'status') return fail();
        return true;
      }
      case 'fake_out':
        if (c.v.turnsOut > 1) return fail();
        return true;
      case 'dream_eater':
        if (t.mon.status !== 'slp') return fail();
        return true;
      case 'counter':
        if (!c.v.damageTaken || c.v.damageTaken.cat !== 'phys') return fail();
        return true;
      case 'mirror_coat':
        if (!c.v.damageTaken || c.v.damageTaken.cat !== 'spec') return fail();
        return true;
    }
    return true;
  }

  private hits(c: Combatant, t: Combatant, mv: MoveData): boolean {
    const acc = this.accuracyRaw(c, t, mv);
    if (acc === 'always') return true;
    return this.rng() * 100 < acc;
  }

  /** 当たる確率（0〜1。AI の見積もり用） */
  accuracyOf(c: Combatant, t: Combatant, mv: MoveData): number {
    const acc = this.accuracyRaw(c, t, mv);
    return acc === 'always' ? 1 : Math.max(0, Math.min(1, acc / 100));
  }

  /** 命中（% の数。'always' は 判定なしで 当たる） */
  private accuracyRaw(c: Combatant, t: Combatant, mv: MoveData): number | 'always' {
    if (c.ability === 'no_guard' || t.ability === 'no_guard') return 'always';
    // どくタイプが つかう もうどくの技は 必ず 当たる
    if (mv.cat === 'status' && mv.status === 'tox' && c.types.includes('poison')) return 'always';
    if (t.v.semi) return 0;
    const w = this.field.weather;
    const wAcc = w ? mv.weatherAcc?.[w] : undefined;
    const base = wAcc ?? mv.acc;
    if (!base) return 'always';
    if (mv.cat === 'status' && t.side === c.side) return 'always';
    let acc = base;
    const ignoreEva = c.ability === 'keen_eye';
    const stage = c.boosts.acc - (ignoreEva || c.ability === 'unaware' ? 0 : t.boosts.eva);
    acc *= accMult(stage);
    if (c.ability === 'compound_eyes') acc *= 1.3;
    if (c.ability === 'hustle' && mv.cat === 'phys') acc *= 0.8;
    if (c.mon.item && ITEMS[c.mon.item]?.held === 'wide_lens') acc *= 1.1;
    return acc;
  }

  // ------------------------------------------------------------ 攻撃技
  private attack(c: Combatant, t: Combatant, mv: MoveData): void {
    const type = this.moveType(c, mv);
    const r = this.strike(c, t, mv, type, false);
    if (r === 'absorbed') return;
    if (r === 'immune') {
      if (mv.special === 'explosion') this.faintUser(c);
      return;
    }
    if (mv.special === 'struggle') this.recoil(c, Math.max(1, Math.round(c.stats.hp / 4)), true);
    else this.afterHit(c, t, mv, r.dealt, r.crit);
  }

  /** ダブル: 何体かに まとめて あてる（ダメージを ぜんぶ 先に、追加効果と 自分への 効果は あとで） */
  private attackMulti(c: Combatant, targets: Combatant[], mv: MoveData, spread: boolean): void {
    const type = this.moveType(c, mv);
    const done: [Combatant, number][] = [];
    for (const t of targets) {
      const r = this.strike(c, t, mv, type, spread);
      if (typeof r === 'object') done.push([t, r.dealt]);
    }
    if (mv.special === 'struggle') {
      if (done.length) this.recoil(c, Math.max(1, Math.round(c.stats.hp / 4)), true);
      this.checkFaints(c, ...targets);
      return;
    }
    let total = 0;
    for (const [t, dealt] of done) {
      this.afterHit(c, t, mv, dealt, false, true);
      total += dealt;
    }
    this.afterUser(c, mv, total, done.length > 0);
    this.checkFaints(c, ...targets);
  }

  /**
   * 1 体への ダメージ（連続攻撃も ふくむ）。吸収されたら 'absorbed'、きかなければ 'immune'。
   * 追加効果は まだ（afterHit）。spread は まとめて あたる 技が 2 体以上に あたる とき。
   */
  private strike(c: Combatant, t: Combatant, mv: MoveData, type: TypeId, spread: boolean): { dealt: number; crit: boolean } | 'absorbed' | 'immune' {
    // 吸収・無効の特性
    if (this.absorbs(c, t, mv, type)) return 'absorbed';
    let eff = this.effectiveness(c, t, mv, type);
    if (mv.special === 'fixed_level' || mv.special === 'half_hp' || mv.special === 'super_fang' || mv.special === 'counter'
      || mv.special === 'mirror_coat' || mv.special === 'struggle') {
      if (eff === 0 && mv.special !== 'struggle') {
        this.msg(`${this.nameOf(t)}には きかない みたいだ……`);
        if (type === 'ground' && !t.types.includes('flying')) this.reveal(t);
        return 'immune';
      }
      let dmg = 0;
      if (mv.special === 'fixed_level') dmg = c.mon.level;
      else if (mv.special === 'half_hp' || mv.special === 'super_fang') dmg = Math.max(1, Math.floor(t.mon.hp / 2));
      else if (mv.special === 'counter' || mv.special === 'mirror_coat') dmg = (c.v.damageTaken?.amount ?? 0) * 2;
      else dmg = this.calcDamage(c, t, mv, type, false, 1, spread).damage;
      this.ev.push({ t: 'hit', ...this.pos(t), eff: 1, crit: false });
      return { dealt: this.damage(t, dmg, mv), crit: false };
    }
    if (eff === 0) {
      this.msg(`${this.nameOf(t)}には きかない みたいだ……`);
      // ひこうタイプでないのに じめんの技が きかない → 浮いている 特性だと わかる
      if (type === 'ground' && !t.types.includes('flying')) this.reveal(t);
      return 'immune';
    }
    // 連続攻撃
    let hitsN = 1;
    if (mv.hits) {
      const [lo, hi] = mv.hits;
      if (c.ability === 'skill_link') hitsN = hi;
      else if (lo === 2 && hi === 5) { const r = this.rng(); hitsN = r < 0.35 ? 2 : r < 0.7 ? 3 : r < 0.85 ? 4 : 5; }
      else hitsN = lo + Math.floor(this.rng() * (hi - lo + 1));
    }
    let total = 0;
    let anyCrit = false;
    let count = 0;
    for (let i = 0; i < hitsN; i++) {
      if (isFainted(t.mon) || isFainted(c.mon)) break;
      const crit = this.rollCrit(c, t, mv);
      const roll = 85 + Math.floor(this.rng() * 16);
      const r = this.calcDamage(c, t, mv, type, crit, roll / 100, spread);
      eff = r.eff;
      this.ev.push({ t: 'hit', ...this.pos(t), eff, crit });
      const dealt = this.damage(t, r.damage, mv);
      total += dealt;
      anyCrit ||= crit;
      count++;
      if (crit) this.msg('きゅうしょを とらえた！');
    }
    if (hitsN > 1) this.msg(`${count}かい あたった！`);
    if (eff > 1) this.msg(this.isDouble ? `${this.nameOf(t)}に ばつぐんに きいた！` : 'ばつぐんに きいた！');
    else if (eff < 1) this.msg(this.isDouble ? `${this.nameOf(t)}には あまり きいていない ようだ……` : 'あまり きいていない ようだ……');
    return { dealt: total, crit: anyCrit };
  }

  /**
   * ダメージのあとの処理（反動・吸収・追加効果・接触の特性・持ち物）。
   * multi（ダブルで まとめて あてた とき）は 相手ごとの 効果だけ。自分への 効果は afterUser で 1 回。
   */
  private afterHit(c: Combatant, t: Combatant, mv: MoveData, dealt: number, _crit: boolean, multi = false): void {
    if (dealt > 0) {
      t.v.damageTaken = { amount: dealt, cat: mv.cat };
      // こおりは ほのおの技で とける
      if (t.mon.status === 'frz' && this.moveType(c, mv) === 'fire' && !isFainted(t.mon)) {
        this.setStatus(t, null);
        this.msg(`${this.nameOf(t)}の こおりが とけた！`);
      }
    }
    // 吸収
    if (mv.drain && dealt > 0 && !isFainted(c.mon)) {
      const amt = Math.max(1, Math.floor(dealt * mv.drain));
      if (this.heal(c, amt)) this.msg(`${this.nameOf(t)}から たいりょくを すいとった！`);
    }
    if (!multi) this.recoilAndOrb(c, mv, dealt);
    // 接触の特性・持ち物
    if (dealt > 0 && mv.flags?.includes('contact') && !isFainted(c.mon)) this.contactEffects(c, t);
    // 受けたときの特性
    if (dealt > 0 && !isFainted(t.mon)) {
      if (t.ability === 'weak_armor' && mv.cat === 'phys') { this.reveal(t); this.boost(t, { def: -1, spe: 2 }, true); }
      if (t.ability === 'justified' && this.moveType(c, mv) === 'dark') { this.reveal(t); this.boost(t, { atk: 1 }, true); }
    }
    // 追加効果
    if (dealt > 0 && !isFainted(t.mon)) this.secondary(c, t, mv);
    else if (dealt > 0 && mv.boosts && mv.boostSelf && !isFainted(c.mon)) this.secondary(c, t, mv);
    // 技ごとの特別な効果
    switch (mv.special) {
      case 'knock_off':
        if (t.mon.item && !isFainted(t.mon) && dealt > 0) {
          this.msg(`${this.nameOf(t)}の ${ITEMS[t.mon.item]?.name ?? 'もちもの'}を はたきおとした！`);
          if (t.side === 0) this.rememberItem(t.mon);
          t.mon.item = null;
        }
        break;
      case 'thief':
        if (!c.mon.item && t.mon.item && dealt > 0) {
          this.msg(`${this.nameOf(c)}は ${ITEMS[t.mon.item]?.name ?? 'もちもの'}を うばいとった！`);
          if (t.side === 0) this.rememberItem(t.mon);
          else if (this.opts.kind === 'trainer') this.rememberItem(c.mon);
          c.mon.item = t.mon.item;
          t.mon.item = null;
        }
        break;
      case 'rapid_spin':
      case 'recharge':
      case 'explosion':
      case 'pivot':
        if (!multi) this.userSpecial(c, mv);
        break;
      case 'fake_out':
        if (!isFainted(t.mon) && t.ability !== 'inner_focus') t.v.flinch = true;
        break;
    }
    if (!multi) this.checkFaints(c, t);
  }

  /** 技を 出した 自分に はたらく 効果（はらう・反動で うごけない・ばくはつ・交代） */
  private userSpecial(c: Combatant, mv: MoveData): void {
    switch (mv.special) {
      case 'rapid_spin':
        if (!isFainted(c.mon)) {
          const h = this.sides[c.side].hazards;
          if (h.rocks || h.spikes || h.tspikes || c.v.leechSeed) this.msg(`${this.nameOf(c)}は まわりの ものを はらいのけた！`);
          h.rocks = false; h.spikes = 0; h.tspikes = 0; c.v.leechSeed = false;
          this.boost(c, { spe: 1 }, true);
        }
        break;
      case 'recharge':
        if (!isFainted(c.mon)) c.v.recharge = true;
        break;
      case 'explosion':
        this.faintUser(c);
        break;
      case 'pivot':
        if (this.isDouble) {
          if (isFainted(c.mon) || !this.benchOf(c.side).length) break;
          if (c.side === 0) { this.pendingPivot = 0; this.pivotSlot = c.slot; } else {
            const next = chooseReplacementDouble(this, 1, c.slot, true);
            if (next >= 0) this.switchTo(1, next, true, false, c.slot);
          }
          break;
        }
        if (!isFainted(c.mon) && this.sides[c.side].party.some((m, i) => !isFainted(m) && i !== c.index)) {
          if (c.side === 0) this.pendingPivot = 0;
          else {
            const next = chooseEnemyReplacement(this, true);
            if (next >= 0) this.switchTo(1, next);
          }
        }
        break;
    }
  }

  /** 反動と ちからのほうじゅ */
  private recoilAndOrb(c: Combatant, mv: MoveData, dealt: number): void {
    // 反動
    if (mv.recoil && dealt > 0 && c.ability !== 'rock_head' && c.ability !== 'magic_guard') {
      this.recoil(c, Math.max(1, Math.floor(dealt * mv.recoil)), false);
    }
    // ちからのほうじゅ
    if (dealt > 0 && c.mon.item && ITEMS[c.mon.item]?.held === 'life_orb' && c.ability !== 'magic_guard' && !isFainted(c.mon)) {
      this.damage(c, Math.max(1, Math.floor(c.stats.hp / 10)));
      this.msg(`${this.nameOf(c)}は いのちを すこし けずった！`);
    }
  }

  /** ダブル: まとめて あてた あとの 自分への 効果（反動・ほうじゅ・はらう・反動で うごけない・ばくはつ・交代）。any は 1 体でも あたった */
  private afterUser(c: Combatant, mv: MoveData, total: number, any: boolean): void {
    this.recoilAndOrb(c, mv, total);
    if (any || mv.special === 'explosion') this.userSpecial(c, mv);
  }

  private rememberItem(m: Monster): void {
    if (!this.restoreItems.has(m.uid)) this.restoreItems.set(m.uid, m.item);
  }

  private contactEffects(c: Combatant, t: Combatant): void {
    const ab = t.ability;
    if (CONTACT_PUNISH.has(ab) && c.ability !== 'magic_guard') {
      this.reveal(t);
      this.damage(c, Math.max(1, Math.floor(c.stats.hp / 8)));
      this.msg(`${this.nameOf(c)}は ${ABILITIES[ab].name}で きずついた！`);
    }
    if (t.mon.item && ITEMS[t.mon.item]?.held === 'rocky_helmet' && c.ability !== 'magic_guard' && !isFainted(c.mon)) {
      this.damage(c, Math.max(1, Math.floor(c.stats.hp / 6)));
      this.msg(`${this.nameOf(c)}は とげとげかぶとで きずついた！`);
    }
    if (this.rng() < 0.3 && !isFainted(c.mon)) {
      let ok = false;
      if (ab === 'static') ok = this.tryStatus(t, c, 'par', true);
      else if (ab === 'flame_body') ok = this.tryStatus(t, c, 'brn', true);
      else if (ab === 'poison_point') ok = this.tryStatus(t, c, 'psn', true);
      if (ok) this.reveal(t);
    }
    if (ab === 'stamina' && !isFainted(t.mon)) { this.reveal(t); this.boost(t, { def: 1 }, true); }
  }

  private secondary(c: Combatant, t: Combatant, mv: MoveData): void {
    if (c.ability === 'sheer_force' && (mv.statusChance || mv.flinch || mv.confuse || (mv.boosts && !mv.boostSelf && mv.boostChance))) return;
    const shield = t.ability === 'shield_dust' && !this.ignoresAbility(c, t);
    const mult = c.ability === 'serene_grace' ? 2 : 1;
    const roll = (p: number) => this.rng() * 100 < p * mult;
    if (mv.status && mv.statusChance && !shield && !isFainted(t.mon) && roll(mv.statusChance)) this.tryStatus(c, t, mv.status, false);
    if (mv.flinch && !shield && !isFainted(t.mon) && !t.v.moved && t.ability !== 'inner_focus' && roll(mv.flinch)) t.v.flinch = true;
    if (mv.confuse && !shield && !isFainted(t.mon) && roll(mv.confuse)) this.confuse(t);
    if (mv.boosts) {
      if (mv.boostSelf) { if (!isFainted(c.mon) && roll(mv.boostChance ?? 100)) this.boost(c, mv.boosts, true); }
      else if (!shield && !isFainted(t.mon) && roll(mv.boostChance ?? 100)) this.boost(t, mv.boosts, false, c);
    }
  }

  // ------------------------------------------------------------ 変化技
  private statusMove(c: Combatant, t: Combatant, mv: MoveData): void {
    const fail = () => this.msg('しかし うまく きまらなかった！');
    const self = this.selfTargeted(mv);
    if (!self && t.ability === 'soundproof' && mv.flags?.includes('sound') && !this.ignoresAbility(c, t)) {
      this.reveal(t);
      this.msg(`${this.nameOf(t)}には きこえて いない みたいだ……`); return;
    }
    if (!self && mv.flags?.includes('powder') && (t.types.includes('grass') || t.ability === 'overcoat')) {
      if (!t.types.includes('grass')) this.reveal(t);
      this.msg(`${this.nameOf(t)}には きかない みたいだ……`); return;
    }
    // でんきの 変化技（まひの技）は じめんタイプに きかない
    if (!self && mv.status && mv.type === 'electric' && effectiveness('electric', t.types) === 0) {
      this.msg(`${this.nameOf(t)}には きかない みたいだ……`); return;
    }
    if (mv.weather) { this.setWeather(mv.weather, c, true); return; }
    if (mv.terrain) { this.setTerrain(mv.terrain, c, true); return; }
    switch (mv.special) {
      case 'protect':
      case 'endure': {
        const p = c.v.protectChain === 0 ? 1 : 1 / Math.pow(3, c.v.protectChain);
        if (this.rng() < p && this.queue.length > 0) {
          if (mv.special === 'protect') { c.v.protect = true; this.msg(`${this.nameOf(c)}は まもりの たいせいに はいった！`); }
          else { c.v.endure = true; this.msg(`${this.nameOf(c)}は こらえる たいせいに はいった！`); }
          c.v.protectChain++;
        } else { c.v.protectChain = 0; fail(); }
        return;
      }
      case 'spread_guard': {
        const p = c.v.protectChain === 0 ? 1 : 1 / Math.pow(3, c.v.protectChain);
        if (this.rng() < p && this.queue.length > 0) {
          this.sides[c.side].spreadGuard = true;
          this.msg(`${this.sideName(c.side)}の まえに いわの かべが そびえたった！`);
          c.v.protectChain++;
        } else { c.v.protectChain = 0; fail(); }
        return;
      }
      case 'ally_cheer':
        if (!this.isDouble || t.side !== c.side || t === c || isFainted(t.mon) || t.v.moved) return fail();
        t.v.cheer = true;
        this.msg(`${this.nameOf(c)}は ${this.nameOf(t)}を おうえんしている！`);
        return;
      case 'draw_fire':
        if (!this.isDouble) return fail();
        c.v.drawFire = true;
        this.msg(`${this.nameOf(c)}は ちゅうもくの まとに なった！`);
        return;
      case 'leech_seed':
        if (t.types.includes('grass') || t.v.leechSeed) return fail();
        t.v.leechSeed = true;
        this.msg(`${this.nameOf(t)}に たねを うえつけた！`);
        return;
      case 'rest':
        if (c.mon.hp >= c.stats.hp || c.ability === 'insomnia' || this.terrainBlocks(c, 'slp')) return fail();
        c.mon.status = null;
        this.setStatus(c, 'slp');
        c.mon.sleep = 3;
        this.heal(c, c.stats.hp);
        this.msg(`${this.nameOf(c)}は ぐっすり ねむって げんきに なった！`);
        return;
      case 'roar': {
        if (this.isWild) {
          if (this.opts.noRun && c.side === 0) return fail();
          this.msg(c.side === 0 ? `${this.nameOf(t)}は おどろいて にげだした！` : `${this.nameOf(t)}は おいはらわれて しまった！`);
          this.finish(c.side === 0 ? 'flee' : 'run');
          return;
        }
        const cand = this.isDouble ? this.benchOf(t.side)
          : this.sides[t.side].party.map((_m, i) => i).filter((i) => i !== t.index && !isFainted(this.sides[t.side].party[i]));
        if (!cand.length) return fail();
        this.switchTo(t.side, cand[Math.floor(this.rng() * cand.length)], true, true, t.slot);
        return;
      }
      case 'stealth_rock': {
        const fs = other(c.side);
        const h = this.sides[fs].hazards;
        if (h.rocks) return fail();
        h.rocks = true;
        this.msg(`${this.sideName(fs)}の まわりに とがった いわが ういた！`);
        return;
      }
      case 'spikes': {
        const fs = other(c.side);
        const h = this.sides[fs].hazards;
        if (h.spikes >= 3) return fail();
        h.spikes++;
        this.msg(`${this.sideName(fs)}の あしもとに とげが ちらばった！`);
        return;
      }
      case 'toxic_spikes': {
        const fs = other(c.side);
        const h = this.sides[fs].hazards;
        if (h.tspikes >= 2) return fail();
        h.tspikes++;
        this.msg(`${this.sideName(fs)}の あしもとに どくの とげが ちらばった！`);
        return;
      }
      case 'reflect':
      case 'light_screen': {
        const s = this.sides[c.side];
        const key = mv.special === 'reflect' ? 'reflect' : 'lightScreen';
        if (s[key] > 0) return fail();
        s[key] = c.mon.item && ITEMS[c.mon.item]?.held === 'light_clay' ? 8 : 5;
        this.msg(mv.special === 'reflect' ? 'ぶつりこうげきに つよい かべが できた！' : 'とくしゅこうげきに つよい かべが できた！');
        return;
      }
      case 'tailwind': {
        const s = this.sides[c.side];
        if (s.tailwind > 0) return fail();
        s.tailwind = 4;
        this.msg('うしろから つよい かぜが ふきはじめた！');
        return;
      }
      case 'trick_room':
        if (this.field.trickRoom > 0) { this.field.trickRoom = 0; this.msg('ゆがんだ くうかんが もとに もどった！'); }
        else { this.field.trickRoom = 5; this.msg('くうかんが ゆがんで おそい ものから うごくように なった！'); }
        return;
      case 'haze':
        for (const s of [0, 1] as Side[]) for (const x of this.sides[s].slots) if (x) x.boosts = freshBoosts();
        this.msg('すべての のうりょくの へんかが もとに もどった！');
        return;
      case 'focus_energy':
        if (c.v.focusEnergy) return fail();
        c.v.focusEnergy = true;
        this.msg(`${this.nameOf(c)}は きあいを みなぎらせた！`);
        return;
      case 'belly_drum':
        if (c.mon.hp <= c.stats.hp / 2 || c.boosts.atk >= 6) return fail();
        this.damage(c, Math.floor(c.stats.hp / 2));
        c.boosts.atk = 6;
        this.ev.push({ t: 'boost', ...this.pos(c), stat: 'atk', delta: 6 });
        this.msg(`${this.nameOf(c)}は たいりょくを けずって こうげきを さいだいまで あげた！`);
        return;
      case 'pain_split': {
        const avg = Math.floor((c.mon.hp + t.mon.hp) / 2);
        this.setHp(c, Math.min(c.stats.hp, avg));
        this.setHp(t, Math.min(t.stats.hp, avg));
        this.msg('おたがいの たいりょくを わけあった！');
        return;
      }
      case 'heal_bell':
        for (const m of this.sides[c.side].party) { m.status = null; m.sleep = undefined; }
        for (const x of this.isDouble ? this.fielded(c.side) : [c]) this.ev.push({ t: 'status', ...this.pos(x), status: null });
        this.msg('なかまの じょうたいいじょうが すべて なおった！');
        return;
      case 'taunt':
        if (t.v.taunt > 0) return fail();
        t.v.taunt = 3;
        this.msg(`${this.nameOf(t)}は ちょうはつに のって しまった！`);
        return;
      case 'yawn':
        if (t.v.yawn > 0 || t.mon.status || this.terrainBlocks(t, 'slp')) return fail();
        t.v.yawn = 2;
        this.msg(`${this.nameOf(t)}の まぶたが おもく なってきた……`);
        return;
      case 'weather_heal': {
        const w = this.field.weather;
        const frac = w === 'sun' ? 2 / 3 : w ? 1 / 4 : 1 / 2;
        if (!this.heal(c, Math.max(1, Math.floor(c.stats.hp * frac)))) return fail();
        this.msg(`${this.nameOf(c)}の たいりょくが かいふくした！`);
        return;
      }
      case 'roost':
        if (!this.heal(c, Math.floor(c.stats.hp / 2))) return fail();
        if (c.types.includes('flying')) { c.v.roost = true; c.types = c.types.filter((x) => x !== 'flying'); if (!c.types.length) c.types = ['normal']; }
        this.msg(`${this.nameOf(c)}は はねを やすめて かいふくした！`);
        return;
      case 'trick': {
        if (!c.mon.item && !t.mon.item) return fail();
        if (this.opts.kind === 'trainer' || c.side === 1) this.rememberItem(c.side === 0 ? c.mon : t.mon);
        const a = c.mon.item; c.mon.item = t.mon.item; t.mon.item = a;
        this.msg('おたがいの もちものを いれかえた！');
        return;
      }
      case 'defog': {
        for (const s of [0, 1] as Side[]) {
          const h = this.sides[s].hazards; h.rocks = false; h.spikes = 0; h.tspikes = 0;
          this.sides[s].reflect = 0; this.sides[s].lightScreen = 0;
        }
        this.msg('きりを はらって ばを きれいに した！');
        this.boost(t, { eva: -1 }, false, c);
        return;
      }
    }
    // 汎用: 回復・状態異常・こんらん・能力変化
    let did = false;
    if (mv.heal) {
      if (this.heal(c, Math.max(1, Math.floor(c.stats.hp * mv.heal)))) { this.msg(`${this.nameOf(c)}の たいりょくが かいふくした！`); did = true; }
    }
    if (mv.status) did = this.tryStatus(c, t, mv.status, false) || did;
    if (mv.confuse) did = this.confuse(t) || did;
    if (mv.boosts) did = this.boost(mv.boostSelf || self ? c : t, mv.boosts, !!(mv.boostSelf || self), c) || did;
    if (!did) fail();
  }

  // ------------------------------------------------------------ ダメージ計算
  moveType(c: Combatant, mv: MoveData): TypeId {
    if (mv.special === 'terrain_pulse') {
      const tr = this.field.terrain?.id;
      if (tr && this.grounded(c)) return TERRAIN_PULSE[tr];
    }
    if (mv.special === 'weather_ball') {
      const w = this.field.weather;
      return w === 'sun' ? 'fire' : w === 'rain' ? 'water' : w === 'sand' ? 'rock' : w === 'snow' ? 'ice' : 'normal';
    }
    if (mv.type === 'normal' && mv.special !== 'struggle') {
      if (c.ability === 'pixilate') return 'fairy';
      if (c.ability === 'aerilate') return 'flying';
      if (c.ability === 'refrigerate') return 'ice';
    }
    return mv.type;
  }

  effectiveness(c: Combatant, t: Combatant, mv: MoveData, type = this.moveType(c, mv)): number {
    if (mv.special === 'struggle') return 1;
    let e = 1;
    for (const d of t.types) {
      let m = effectiveness(type, [d]);
      if (m === 0 && c.ability === 'scrappy' && d === 'ghost' && (type === 'normal' || type === 'fighting')) m = 1;
      if (mv.special === 'freeze_dry' && d === 'water') m = 2;
      e *= m;
    }
    if (type === 'ground' && !this.grounded(t) && !this.ignoresAbility(c, t)) e = 0;
    if (type === 'ground' && !this.grounded(t) && t.types.includes('flying')) e = 0;
    return e;
  }

  private ignoresAbility(c: Combatant, t: Combatant): boolean {
    return c.ability === 'mold_breaker' && BREAKABLE.has(t.ability);
  }

  grounded(c: Combatant): boolean {
    if (c.types.includes('flying')) return false;
    if (c.ability === 'levitate' || c.ability === 'sky_sovereign') return false;
    return true;
  }

  /** 吸収・無効の特性。吸収したら true */
  private absorbs(c: Combatant, t: Combatant, mv: MoveData, type: TypeId): boolean {
    if (this.ignoresAbility(c, t)) return false;
    const ab = t.ability;
    const healIt = () => {
      this.reveal(t);
      if (!this.heal(t, Math.floor(t.stats.hp / 4))) this.msg(`${this.nameOf(t)}には きかない みたいだ……`);
      else this.msg(`${this.nameOf(t)}は ${ABILITIES[ab].name}で かいふくした！`);
      return true;
    };
    if (type === 'water' && (ab === 'water_absorb' || ab === 'dry_skin')) return healIt();
    if (type === 'electric' && ab === 'volt_absorb') return healIt();
    if (type === 'fire' && ab === 'flash_fire') {
      this.reveal(t);
      t.v.flashFire = true;
      this.msg(`${this.nameOf(t)}の ほのおの いきおいが ました！`);
      return true;
    }
    const catchIt = (b: Partial<Record<BoostKey, number>>) => {
      this.reveal(t);
      this.msg(`${this.nameOf(t)}は ${ABILITIES[ab].name}で わざを うけとめた！`);
      this.boost(t, b, true);
      return true;
    };
    if (type === 'grass' && ab === 'sap_sipper') return catchIt({ atk: 1 });
    if (type === 'electric' && ab === 'lightning_rod') return catchIt({ spa: 1 });
    if (type === 'water' && ab === 'storm_drain') return catchIt({ spa: 1 });
    if (mv.flags?.includes('sound') && ab === 'soundproof') { this.reveal(t); this.msg(`${this.nameOf(t)}には きこえて いない みたいだ……`); return true; }
    return false;
  }

  private rollCrit(c: Combatant, t: Combatant, mv: MoveData): boolean {
    void t;
    let stage = mv.crit ?? 0;
    if (c.v.focusEnergy) stage += 2;
    if (c.ability === 'super_luck') stage += 1;
    if (c.mon.item && ITEMS[c.mon.item]?.held === 'scope_lens') stage += 1;
    const p = stage <= 0 ? 1 / 24 : stage === 1 ? 1 / 8 : stage === 2 ? 1 / 2 : 1;
    return this.rng() < p;
  }

  basePower(c: Combatant, t: Combatant, mv: MoveData): number {
    let p = mv.power;
    switch (mv.special) {
      case 'facade': if (c.mon.status) p *= 2; break;
      case 'hex': if (t.mon.status) p *= 2; break;
      case 'knock_off': if (t.mon.item) p = Math.floor(p * 1.5); break;
      case 'venoshock': if (t.mon.status === 'psn' || t.mon.status === 'tox') p *= 2; break;
      case 'brine': if (t.mon.hp * 2 <= t.stats.hp) p *= 2; break;
      case 'acrobatics': if (!c.mon.item) p *= 2; break;
      case 'payback': if (t.v.moved) p *= 2; break;
      case 'weather_ball': if (this.field.weather) p *= 2; break;
      case 'terrain_pulse': if (this.field.terrain && this.grounded(c)) p *= 2; break;
      // ひだまりほう: あめ・すなあらし・ゆきでは 威力が 半分
      case 'solar_beam': if (this.field.weather && this.field.weather !== 'sun') p = Math.floor(p / 2); break;
      case 'stored_power': p = 20 + 20 * Object.values(c.boosts).reduce((a, v) => a + Math.max(0, v), 0); break;
      case 'gyro_ball': p = Math.min(150, Math.floor((25 * this.speedOf(t)) / Math.max(1, this.speedOf(c))) + 1); break;
      case 'eruption': p = Math.max(1, Math.floor((150 * c.mon.hp) / c.stats.hp)); break;
      case 'reversal': {
        const x = Math.floor((48 * c.mon.hp) / c.stats.hp);
        p = x <= 1 ? 200 : x <= 4 ? 150 : x <= 9 ? 100 : x <= 16 ? 80 : x <= 32 ? 40 : 20;
        break;
      }
    }
    return p;
  }

  /** spread: まとめて あたる 技が 2 体以上に あたる（ダブル。0.75 倍） */
  calcDamage(c: Combatant, t: Combatant, mv: MoveData, type: TypeId, crit: boolean, roll: number, spread = false): { damage: number; eff: number } {
    const eff = this.effectiveness(c, t, mv, type);
    if (eff === 0) return { damage: 0, eff };
    const phys = mv.cat === 'phys';
    let power = this.basePower(c, t, mv);
    const ab = c.ability;
    const item = c.mon.item ? ITEMS[c.mon.item] : undefined;
    // 威力の補正
    if (ab === 'technician' && power <= 60) power *= 1.5;
    if (ab === 'iron_fist' && mv.flags?.includes('punch')) power *= 1.2;
    if (ab === 'strong_jaw' && mv.flags?.includes('bite')) power *= 1.5;
    if (ab === 'mega_launcher' && mv.flags?.includes('pulse')) power *= 1.5;
    if (ab === 'tough_claws' && mv.flags?.includes('contact')) power *= 1.3;
    if (ab === 'reckless' && mv.recoil) power *= 1.2;
    if (ab === 'sheer_force' && (mv.statusChance || mv.flinch || mv.confuse || (mv.boosts && !mv.boostSelf && mv.boostChance))) power *= 1.3;
    if ((ab === 'pixilate' || ab === 'aerilate' || ab === 'refrigerate') && mv.type === 'normal') power *= 1.2;
    if (ab === 'sand_force' && this.field.weather === 'sand' && ['rock', 'ground', 'steel'].includes(type)) power *= 1.3;
    if (ab === 'analytic' && t.v.moved) power *= 1.3;
    if (ab === 'sky_sovereign' && type === 'flying') power *= 1.3;
    if (ab === 'tide_heart' && type === 'water') power *= 1.3;
    if (item?.held === 'type_boost' && item.heldType === type) power *= 1.2;
    if (item?.held === 'muscle_band' && phys) power *= 1.1;
    if (item?.held === 'wise_glasses' && !phys) power *= 1.1;
    const low = c.mon.hp * 3 <= c.stats.hp;
    if (low && ((ab === 'overgrow' && type === 'grass') || (ab === 'blaze' && type === 'fire') || (ab === 'torrent' && type === 'water') || (ab === 'swarm' && type === 'bug'))) power *= 1.5;
    if (c.v.flashFire && type === 'fire') power *= 1.5;
    if (c.v.cheer) power *= 1.5;
    if (!this.ignoresAbility(c, t)) {
      if (t.ability === 'thick_fat' && (type === 'fire' || type === 'ice')) power *= 0.5;
      if (t.ability === 'dry_skin' && type === 'fire') power *= 1.25;
    }
    // フィールド: 地面に いる 側の 技が 1.3 倍。あさもやは ドラゴンの技、わかばは 地面を ゆらす技を 半分に
    const terr = this.field.terrain?.id;
    if (terr) {
      if (TERRAIN_TYPE[terr] === type && this.grounded(c)) power *= 1.3;
      if (terr === 'misty' && type === 'dragon' && this.grounded(t)) power *= 0.5;
      if (terr === 'grassy' && mv.flags?.includes('quake') && this.grounded(t)) power *= 0.5;
    }
    power = Math.max(1, Math.floor(power));

    // 攻撃と防御
    let atkSrc: Combatant = c;
    let atkKey: StatKey = phys ? 'atk' : 'spa';
    if (mv.special === 'foul_play') { atkSrc = t; atkKey = 'atk'; }
    if (mv.special === 'body_press') atkKey = 'def';
    const defKey: StatKey = phys || mv.special === 'psyshock' ? 'def' : 'spd';
    let aStage = atkSrc.boosts[atkKey];
    let dStage = t.boosts[defKey];
    if (t.ability === 'unaware' && !this.ignoresAbility(c, t)) aStage = 0;
    if (c.ability === 'unaware') dStage = 0;
    if (crit) { aStage = Math.max(0, aStage); dStage = Math.min(0, dStage); }
    let A = Math.floor(atkSrc.stats[atkKey] * stageMult(aStage));
    let D = Math.floor(t.stats[defKey] * stageMult(dStage));
    if (atkSrc === c) {
      if (phys && (ab === 'huge_power')) A *= 2;
      if (phys && ab === 'guts' && c.mon.status) A = Math.floor(A * 1.5);
      if (phys && ab === 'hustle') A = Math.floor(A * 1.5);
      if (!phys && ab === 'solar_power' && this.field.weather === 'sun') A = Math.floor(A * 1.5);
      if (item?.held === 'choice_band' && phys) A = Math.floor(A * 1.5);
      if (item?.held === 'choice_specs' && !phys) A = Math.floor(A * 1.5);
    }
    const tItem = t.mon.item ? ITEMS[t.mon.item] : undefined;
    if (defKey === 'def' && t.ability === 'marvel_scale' && t.mon.status && !this.ignoresAbility(c, t)) D = Math.floor(D * 1.5);
    if (tItem?.held === 'eviolite' && SPECIES[t.mon.species]?.evo?.length) D = Math.floor(D * 1.5);
    if (defKey === 'spd' && tItem?.held === 'assault_vest') D = Math.floor(D * 1.5);
    if (defKey === 'spd' && this.field.weather === 'sand' && t.types.includes('rock')) D = Math.floor(D * 1.5);
    if (defKey === 'def' && this.field.weather === 'snow' && t.types.includes('ice')) D = Math.floor(D * 1.5);
    D = Math.max(1, D);

    let dmg = Math.floor(Math.floor((Math.floor((2 * c.mon.level) / 5 + 2) * power * A) / D) / 50) + 2;
    if (spread) dmg = pokeRound(dmg * 0.75);
    // 天気
    const w = this.field.weather;
    if (w === 'sun') { if (type === 'fire') dmg = pokeRound(dmg * 1.5); else if (type === 'water') dmg = pokeRound(dmg * 0.5); }
    if (w === 'rain') { if (type === 'water') dmg = pokeRound(dmg * 1.5); else if (type === 'fire') dmg = pokeRound(dmg * 0.5); }
    if (crit) dmg = Math.floor(dmg * (ab === 'sniper' ? 2.25 : 1.5));
    dmg = Math.floor(dmg * roll);
    // タイプ一致
    if (mv.special !== 'struggle' && c.types.includes(type)) dmg = pokeRound(dmg * (ab === 'adaptability' ? 2 : 1.5));
    dmg = Math.floor(dmg * eff);
    if (phys && c.mon.status === 'brn' && ab !== 'guts' && mv.special !== 'facade') dmg = pokeRound(dmg * 0.5);
    // その他の補正
    let other = 1;
    const sideT = this.sides[t.side];
    // かべ: シングルは 半分、ダブルは 2/3 ほど
    if (!crit && ((phys && sideT.reflect > 0) || (!phys && sideT.lightScreen > 0))) other *= this.isDouble ? 2732 / 4096 : 0.5;
    if (!this.ignoresAbility(c, t)) {
      if (t.ability === 'multiscale' && t.mon.hp >= t.stats.hp) other *= 0.5;
      if ((t.ability === 'solid_rock' || t.ability === 'rune_ward') && eff > 1) other *= 0.75;
    }
    if (ab === 'tinted_lens' && eff < 1) other *= 2;
    if (item?.held === 'expert_belt' && eff > 1) other *= 1.2;
    if (item?.held === 'life_orb') other *= 1.3;
    dmg = pokeRound(dmg * other);
    return { damage: Math.max(1, dmg), eff };
  }

  /** こんらんの 自分への こうげき（威力 40 の タイプなし 物理。乱数 85〜100%） */
  private confusionDamage(c: Combatant): number {
    const A = Math.floor(c.stats.atk * stageMult(c.boosts.atk));
    const D = Math.max(1, Math.floor(c.stats.def * stageMult(c.boosts.def)));
    const base = Math.floor(Math.floor((Math.floor((2 * c.mon.level) / 5 + 2) * 40 * A) / D) / 50) + 2;
    const roll = 85 + Math.floor(this.rng() * 16);
    return Math.max(1, Math.floor((base * roll) / 100));
  }

  speedOf(c: Combatant): number {
    let s = Math.floor(c.stats.spe * stageMult(c.boosts.spe));
    const w = this.field.weather;
    if ((c.ability === 'swift_swim' && w === 'rain') || (c.ability === 'chlorophyll' && w === 'sun')
      || (c.ability === 'sand_rush' && w === 'sand') || (c.ability === 'slush_rush' && w === 'snow')) s *= 2;
    if (c.mon.item && ITEMS[c.mon.item]?.held === 'choice_scarf') s = Math.floor(s * 1.5);
    if (this.sides[c.side].tailwind > 0) s *= 2;
    if (c.mon.status === 'par') s = Math.floor(s / 2);
    return s;
  }

  // ------------------------------------------------------------ HP・状態
  /** ダメージを与えて、実際に減った量を返す（こらえる・ふんばり・たすきを考慮） */
  private damage(c: Combatant, amount: number, mv?: MoveData): number {
    if (amount <= 0 || isFainted(c.mon)) return 0;
    let dmg = Math.min(amount, c.mon.hp);
    if (mv && dmg >= c.mon.hp) {
      const full = c.mon.hp === c.stats.hp;
      const sash = c.mon.item && ITEMS[c.mon.item]?.held === 'focus_sash' && full;
      if (c.v.endure) { dmg = c.mon.hp - 1; this.pushHp(c, c.mon.hp - dmg); this.msg(`${this.nameOf(c)}は こらえた！`); c.mon.hp -= dmg; return dmg; }
      if (full && c.ability === 'sturdy') { this.reveal(c); dmg = c.mon.hp - 1; c.mon.hp -= dmg; this.pushHp(c, c.mon.hp); this.msg(`${this.nameOf(c)}は ふんばって もちこたえた！`); return dmg; }
      if (sash) { dmg = c.mon.hp - 1; c.mon.hp -= dmg; this.pushHp(c, c.mon.hp); this.msg(`${this.nameOf(c)}は こらえのたすきで もちこたえた！`); c.mon.item = null; return dmg; }
    }
    c.mon.hp -= dmg;
    this.pushHp(c, c.mon.hp);
    this.berryCheck(c);
    return dmg;
  }

  private recoil(c: Combatant, amount: number, force: boolean): void {
    if (isFainted(c.mon)) return;
    if (!force && (c.ability === 'rock_head' || c.ability === 'magic_guard')) return;
    this.damage(c, amount);
    this.msg(`${this.nameOf(c)}は はんどうで ダメージを うけた！`);
  }

  private heal(c: Combatant, amount: number): boolean {
    if (isFainted(c.mon) || c.mon.hp >= c.stats.hp) return false;
    c.mon.hp = Math.min(c.stats.hp, c.mon.hp + amount);
    this.pushHp(c, c.mon.hp);
    return true;
  }

  private setHp(c: Combatant, hp: number): void {
    c.mon.hp = Math.max(0, Math.min(c.stats.hp, hp));
    this.pushHp(c, c.mon.hp);
  }

  private pushHp(c: Combatant, hp: number): void {
    this.ev.push({ t: 'hp', ...this.pos(c), hp });
  }

  /** イベント用の 位置（slot 0 は はぶく。シングルの イベントは 前と おなじ 形） */
  private pos(c: Combatant): { side: Side; slot?: number } {
    return c.slot ? { side: c.side, slot: c.slot } : { side: c.side };
  }

  private berryCheck(c: Combatant): void {
    const it = c.mon.item ? ITEMS[c.mon.item] : undefined;
    if (!it || isFainted(c.mon)) return;
    if ((it.held === 'berry_10' || it.held === 'berry_quarter') && c.mon.hp * 2 <= c.stats.hp) {
      const amt = it.held === 'berry_10' ? 10 : Math.floor(c.stats.hp / 4);
      c.mon.item = null;
      this.heal(c, amt);
      this.msg(`${this.nameOf(c)}は ${it.name}を たべて かいふくした！`);
    }
  }

  private faintUser(c: Combatant): void {
    if (isFainted(c.mon)) return;
    c.mon.hp = 0;
    this.pushHp(c, 0);
  }

  /** 状態異常にできるかを調べてかける。成功で true */
  private tryStatus(src: Combatant, t: Combatant, s: MajorStatus, fromAbility: boolean): boolean {
    if (isFainted(t.mon)) return false;
    if (t.mon.status) { if (src.side !== t.side && !fromAbility) this.msg(`${this.nameOf(t)}は すでに じょうたいいじょうだ。`); return false; }
    const ign = this.ignoresAbility(src, t);
    const ab = ign ? '' : t.ability;
    const immuneType = (s === 'brn' && t.types.includes('fire')) || (s === 'par' && t.types.includes('electric'))
      || ((s === 'psn' || s === 'tox') && (t.types.includes('poison') || t.types.includes('steel')))
      || (s === 'frz' && t.types.includes('ice'));
    const immuneAb = (s === 'slp' && ab === 'insomnia') || ((s === 'psn' || s === 'tox') && ab === 'immunity')
      || (s === 'par' && ab === 'limber') || (s === 'brn' && ab === 'water_veil') || ab === 'rune_ward';
    const immuneSun = s === 'frz' && this.field.weather === 'sun';
    if (immuneType || immuneAb || immuneSun) {
      if (immuneAb && !immuneType) this.reveal(t);
      if (!fromAbility) this.msg(`${this.nameOf(t)}には きかない みたいだ……`);
      return false;
    }
    if (this.terrainBlocks(t, s)) {
      if (!fromAbility) this.msg(`${this.nameOf(t)}は ${TERRAIN_NAMES[this.field.terrain!.id]}に まもられている！`);
      return false;
    }
    this.setStatus(t, s);
    if (s === 'slp') t.mon.sleep = 2 + Math.floor(this.rng() * 3);
    if (s === 'tox') t.v.toxic = 1;
    this.msg(`${this.nameOf(t)}${STATUS_TEXT[s]}`);
    this.lumCheck(t);
    return true;
  }

  private lumCheck(c: Combatant): void {
    const it = c.mon.item ? ITEMS[c.mon.item] : undefined;
    if (it?.held === 'berry_cure' && c.mon.status) {
      c.mon.item = null;
      this.setStatus(c, null);
      this.msg(`${this.nameOf(c)}は ${it.name}で げんきに なった！`);
    }
  }

  private setStatus(c: Combatant, s: MajorStatus | null): void {
    c.mon.status = s;
    if (!s) c.mon.sleep = undefined;
    this.ev.push({ t: 'status', ...this.pos(c), status: s });
  }

  private confuse(t: Combatant): boolean {
    if (t.v.confusion > 0 || isFainted(t.mon)) return false;
    if (t.ability === 'own_tempo') { this.reveal(t); return false; }
    if (this.field.terrain?.id === 'misty' && this.grounded(t)) return false;
    t.v.confusion = 2 + Math.floor(this.rng() * 4);
    this.msg(`${this.nameOf(t)}は こんらんした！`);
    return true;
  }

  /** 能力ランクを変える。変化があれば true */
  private boost(c: Combatant, b: Partial<Record<BoostKey, number>>, self: boolean, src?: Combatant): boolean {
    let any = false;
    for (const [k, d0] of Object.entries(b) as [BoostKey, number][]) {
      let d = d0;
      if (!d) continue;
      if (d < 0 && !self && src && src.side !== c.side) {
        const ign = this.ignoresAbility(src, c);
        if (!ign && (c.ability === 'clear_body' || c.ability === 'rune_ward')) { this.reveal(c); this.msg(`${this.nameOf(c)}の のうりょくは さがらなかった！`); continue; }
        if (!ign && c.ability === 'hyper_cutter' && k === 'atk') { this.reveal(c); this.msg(`${this.nameOf(c)}の こうげきは さがらなかった！`); continue; }
        if (!ign && c.ability === 'keen_eye' && k === 'acc') { this.reveal(c); this.msg(`${this.nameOf(c)}の めいちゅうは さがらなかった！`); continue; }
      }
      const cur = c.boosts[k];
      const next = Math.max(-6, Math.min(6, cur + d));
      d = next - cur;
      if (d === 0) { this.msg(`${this.nameOf(c)}の ${STAT_NAMES[k]}は もう ${d0 > 0 ? 'あがらない' : 'さがらない'}！`); continue; }
      c.boosts[k] = next;
      any = true;
      this.ev.push({ t: 'boost', ...this.pos(c), stat: k, delta: d });
      const deg = Math.abs(d) >= 3 ? 'ものすごく ' : Math.abs(d) === 2 ? 'ぐんと ' : '';
      this.msg(`${this.nameOf(c)}の ${STAT_NAMES[k]}が ${deg}${d > 0 ? 'あがった！' : 'さがった！'}`);
      if (d < 0 && src && src.side !== c.side) {
        if (c.ability === 'defiant') { this.reveal(c); this.boost(c, { atk: 2 }, true); }
        if (c.ability === 'competitive') { this.reveal(c); this.boost(c, { spa: 2 }, true); }
      }
    }
    return any;
  }

  /** 天気を変える（5 ターン。天気を のばす 持ち物なら 8 ターン）。fromMove は 技（失敗の言葉を出す） */
  private setWeather(w: Weather, by: Combatant | null, fromMove: boolean): void {
    if (this.field.weather === w) { if (fromMove) this.msg('しかし うまく きまらなかった！'); return; }
    const rock = !!by?.mon.item && ITEMS[by.mon.item]?.held === WEATHER_ROCK[w];
    this.field.weather = w;
    this.field.weatherTurns = rock ? 8 : 5;
    this.ev.push({ t: 'weather', weather: w });
    this.msg(WEATHER_START[w]);
  }

  /** フィールドを変える（5 ターン。のばす 持ち物なら 8 ターン） */
  private setTerrain(id: Terrain, by: Combatant | null, fromMove: boolean): void {
    if (this.field.terrain?.id === id) { if (fromMove) this.msg('しかし うまく きまらなかった！'); return; }
    const ext = !!by?.mon.item && ITEMS[by.mon.item]?.held === 'terrain_extender';
    this.field.terrain = { id, turns: ext ? 8 : 5 };
    this.ev.push({ t: 'terrain', terrain: id });
    this.msg(TERRAIN_START[id]);
  }

  /** フィールドが その状態異常を ふせぐか（地面に いる モンスターだけ） */
  terrainBlocks(c: Combatant, s: MajorStatus): boolean {
    const tr = this.field.terrain?.id;
    if (!tr || !this.grounded(c)) return false;
    return tr === 'misty' || (tr === 'electric' && s === 'slp');
  }

  private checkFaints(...cs: Combatant[]): void {
    for (const c of cs) {
      if (!isFainted(c.mon) || c.v.faintDone) continue;
      c.v.faintDone = true;
      c.v.charging = null;
      c.v.semi = false;
      this.ev.push({ t: 'faint', ...this.pos(c) });
      this.msg(`${this.nameOf(c)}は めを まわした！`);
      c.mon.status = null;
      c.mon.sleep = undefined;
      if (c.side === 0) c.mon.friendship = Math.max(0, c.mon.friendship - 1);
      // いきおいづく: シングルは 正面の 相手、ダブルは たおした 相手
      const foe = this.isDouble ? (this.acting && this.acting.side !== c.side ? this.acting : null) : this.sides[c.side === 0 ? 1 : 0].active;
      if (foe && !isFainted(foe.mon) && foe.ability === 'moxie') { this.reveal(foe); this.boost(foe, { atk: 1 }, true); }
      if (c.side === 1) this.awardExp(c);
      else if (this.isDouble) for (const set of this.foeParticipants.values()) set.delete(c.index);
      else this.participants.delete(c.index);
      const alive = (s: Side) => this.sides[s].party.some((m) => !isFainted(m));
      if (!alive(0) || !alive(1)) this.checkEnd();
    }
  }

  // ------------------------------------------------------------ 経験値
  /**
   * たおした・つかまえた 相手 1 匹ぶんの 経験値と努力値を くばる（現行世代: つかまえても もらえる）。
   * その相手と 戦った 仲間は まるごと、がくしゅうのわ が オンなら 戦っていない 仲間も 半分。
   */
  private awardExp(foe: Combatant): void {
    if (this.opts.noExp) return;
    const s = speciesOf(foe.mon);
    const party = this.sides[0].party;
    // ダブル: その相手と 場に いっしょに いた 味方が 戦った ことになる
    const foughtSet = this.isDouble ? this.foeParticipants.get(foe.mon.uid) ?? new Set<number>() : this.participants;
    party.forEach((m, i) => {
      if (isFainted(m)) return;
      const fought = foughtSet.has(i);
      if (!fought && !this.opts.expShare) return;
      const lucky = !!m.item && ITEMS[m.item]?.held === 'lucky_egg';
      const gained = expGain(s.expYield, foe.mon.level, m.level, { lucky, share: fought ? undefined : this.opts.expShareRate ?? 0.5 });
      addEvs(m, s.evYield);
      if (m.level >= 100) return;
      const from = expProgress(m);
      const ups = addExp(m, gained);
      this.ev.push({ t: 'exp', index: i, gained, from, to: expProgress(m), levels: ups.length });
      this.msg(`${displayName(m)}は ${gained}の けいけんちを もらった！`);
      for (const u of ups) {
        this.leveled.add(m.uid);
        this.ev.push({ t: 'level', index: i, level: u.level, before: u.before, after: u.after });
        this.msg(`${displayName(m)}は レベル ${u.level}に あがった！`);
        for (const act of this.sides[0].slots) {
          if (act && act.index === i) {
            act.stats = calcStats(m);
            this.pushHp(act, m.hp);
          }
        }
        for (const id of u.learned) this.msg(`${displayName(m)}は ${MOVES[id]?.name}を おぼえた！`);
        for (const id of u.pending) this.ev.push({ t: 'learn', index: i, move: id });
      }
    });
    if (this.isDouble) { this.foeParticipants.delete(foe.mon.uid); return; }
    // 次の相手に向けて、いま場にいる味方だけを参加者にする
    this.participants.clear();
    const act = this.sides[0].active;
    if (act && !isFainted(act.mon)) this.participants.add(act.index);
  }

  // ------------------------------------------------------------ 交代
  private makeCombatant(side: Side, index: number, slot = 0): Combatant {
    const mon = this.sides[side].party[index];
    const s = speciesOf(mon);
    return {
      mon, index, side, slot, stats: calcStats(mon), boosts: freshBoosts(), types: [...s.types], ability: mon.ability, v: freshVolatile(),
    };
  }

  private sendOut(side: Side, index: number, effects = true, slot = 0): void {
    const c = this.makeCombatant(side, index, slot);
    this.place(side, slot, c);
    this.shownMons.add(c.mon.uid);
    if (this.isDouble) this.markParticipants();
    if (side === 0) {
      if (!this.isDouble) this.participants.add(index);
      this.msg(`ゆけっ！ ${displayName(c.mon)}！`);
    } else if (this.opts.kind === 'trainer') {
      this.msg(`${this.opts.trainerName}は ${displayName(c.mon)}を くりだした！`);
    }
    const m = c.mon;
    this.ev.push({ t: 'send', ...this.pos(c), index, snap: { species: m.species, level: m.level, hp: m.hp, maxHp: c.stats.hp, status: m.status, exp: expProgress(m), shiny: m.shiny } });
    this.pushHp(c, c.mon.hp);
    if (effects) {
      this.hazardDamage(c);
      if (!isFainted(c.mon)) this.entryEffectsOf(c);
    }
  }

  private switchTo(side: Side, index: number, announce = true, forced = false, slot = 0): void {
    const old = this.sides[side].slots[slot];
    if (old && !isFainted(old.mon)) {
      if (old.ability === 'natural_cure' && old.mon.status) old.mon.status = null;
      if (old.ability === 'regenerator') old.mon.hp = Math.min(old.stats.hp, old.mon.hp + Math.floor(old.stats.hp / 3));
      if (old.v.roost) old.types = [...speciesOf(old.mon).types];
      if (announce && !forced) this.msg(side === 0 ? `もどれ！ ${displayName(old.mon)}！` : `${this.opts.trainerName}は ${displayName(old.mon)}を ひっこめた！`);
      this.ev.push({ t: 'recall', ...this.pos(old) });
    }
    if (forced) this.msg(`${displayName(this.sides[side].party[index])}は ばに ひきずりだされた！`);
    this.sendOut(side, index, true, slot);
    this.checkFaints(this.sides[side].slots[slot]!);
  }

  private hazardDamage(c: Combatant): void {
    const h = this.sides[c.side].hazards;
    if (c.ability === 'magic_guard') return;
    if (h.rocks) {
      const mult = effectiveness('rock', c.types);
      this.damage(c, Math.max(1, Math.floor((c.stats.hp * mult) / 8)));
      this.msg(`${this.nameOf(c)}に とがった いわが くいこんだ！`);
    }
    if (h.spikes && this.grounded(c) && !isFainted(c.mon)) {
      const frac = h.spikes === 1 ? 1 / 8 : h.spikes === 2 ? 1 / 6 : 1 / 4;
      this.damage(c, Math.max(1, Math.floor(c.stats.hp * frac)));
      this.msg(`${this.nameOf(c)}は とげを ふんで しまった！`);
    }
    if (h.tspikes && this.grounded(c) && !isFainted(c.mon)) {
      if (c.types.includes('poison')) { h.tspikes = 0; this.msg(`${this.nameOf(c)}が どくの とげを とりのぞいた！`); }
      else this.tryStatus(c, c, h.tspikes >= 2 ? 'tox' : 'psn', true);
    }
  }

  /** 場に 出たときの 特性（すごみは 場の 相手 全員に） */
  private entryEffectsOf(c: Combatant | null): void {
    if (!c || isFainted(c.mon)) return;
    const weather: Record<string, Weather> = { drought: 'sun', drizzle: 'rain', sand_stream: 'sand', snow_warning: 'snow' };
    switch (c.ability) {
      case 'intimidate': {
        const foes = this.foesOf(c);
        if (!foes.length) break;
        this.reveal(c);
        this.msg(`${this.nameOf(c)}の すごみ！`);
        for (const foe of foes) {
          if (foe.ability === 'inner_focus' || foe.ability === 'own_tempo') { this.reveal(foe); this.msg(`${this.nameOf(foe)}には きかなかった！`); }
          else this.boost(foe, { atk: -1 }, false, c);
        }
        break;
      }
      case 'drought': case 'drizzle': case 'sand_stream': case 'snow_warning':
        this.reveal(c);
        this.setWeather(weather[c.ability], c, false);
        break;
      case 'electric_surge': case 'grassy_surge': case 'psychic_surge': case 'misty_surge':
        this.reveal(c);
        if (this.field.terrain?.id !== SURGE[c.ability]) this.msg(`${this.nameOf(c)}の ${ABILITIES[c.ability].name}！`);
        this.setTerrain(SURGE[c.ability], c, false);
        break;
      case 'pressure': this.reveal(c); this.msg(`${this.nameOf(c)}は おもくるしい ふんいきを はなっている！`); break;
    }
  }

  // ------------------------------------------------------------ ターンの終わり
  private endOfTurn(): void {
    this.acting = null;
    // 速い順（シングルは 2 体の 順、ダブルは 場の 全員）
    const order: (Combatant | null)[] = this.isDouble ? this.orderAll() : this.order().map((s) => this.sides[s].active);
    const w = this.field.weather;
    // 天気
    if (w && this.field.weatherTurns < 9999) {
      this.field.weatherTurns--;
      if (this.field.weatherTurns <= 0) {
        this.msg(WEATHER_END[w]);
        this.field.weather = null;
        this.ev.push({ t: 'weather', weather: null });
      }
    }
    const w2 = this.field.weather;
    for (const c of order) {
      if (!c || isFainted(c.mon)) continue;
      if (w2 === 'sand' && !c.types.some((t) => t === 'rock' || t === 'ground' || t === 'steel')
        && !['sand_rush', 'sand_force', 'overcoat', 'magic_guard'].includes(c.ability)) {
        this.damage(c, Math.max(1, Math.floor(c.stats.hp / 16)));
        this.msg(`すなあらしが ${this.nameOf(c)}を おそう！`);
      }
      if (w2 === 'rain' && (c.ability === 'rain_dish' || c.ability === 'tide_heart') && this.heal(c, Math.floor(c.stats.hp / 16))) { this.reveal(c); this.msg(`${this.nameOf(c)}は あまつゆで かいふくした！`); }
      if (w2 === 'rain' && c.ability === 'dry_skin' && this.heal(c, Math.floor(c.stats.hp / 8))) { this.reveal(c); this.msg(`${this.nameOf(c)}は あめで うるおった！`); }
      if (w2 === 'sun' && (c.ability === 'dry_skin' || c.ability === 'solar_power')) { this.reveal(c); this.damage(c, Math.max(1, Math.floor(c.stats.hp / 8))); this.msg(`${this.nameOf(c)}は ひざしで たいりょくが へった！`); }
      if (w2 === 'snow' && c.ability === 'ice_body' && this.heal(c, Math.floor(c.stats.hp / 16))) { this.reveal(c); this.msg(`${this.nameOf(c)}は ゆきで かいふくした！`); }
      if (w2 === 'rain' && c.ability === 'hydration' && c.mon.status) { this.reveal(c); this.setStatus(c, null); this.msg(`${this.nameOf(c)}の じょうたいが なおった！`); }
      this.checkFaints(c);
      if (this.ended) return;
    }
    for (const c of order) {
      if (!c || isFainted(c.mon)) continue;
      const it = c.mon.item ? ITEMS[c.mon.item] : undefined;
      // わかばのにわ: 地面に いる モンスターは 1/16 かいふく
      if (this.field.terrain?.id === 'grassy' && this.grounded(c) && this.heal(c, Math.max(1, Math.floor(c.stats.hp / 16)))) this.msg(`${this.nameOf(c)}は わかばの めぐみで かいふくした！`);
      if (it?.held === 'leftovers' && this.heal(c, Math.max(1, Math.floor(c.stats.hp / 16)))) this.msg(`${this.nameOf(c)}は いやしのこけで すこし かいふくした。`);
      // やどりぎ
      if (c.v.leechSeed) {
        const fs = this.fielded(other(c.side));
        const foe = this.isDouble ? fs.find((f) => f.slot === c.slot) ?? fs[0] ?? null : this.sides[other(c.side)].active;
        if (foe && !isFainted(foe.mon) && c.ability !== 'magic_guard') {
          const d = this.damage(c, Math.max(1, Math.floor(c.stats.hp / 8)));
          this.heal(foe, d);
          this.msg(`やどりぎが ${this.nameOf(c)}の たいりょくを うばう！`);
        }
      }
      // 状態異常のダメージ
      if (!isFainted(c.mon) && c.ability !== 'magic_guard') {
        if (c.mon.status === 'brn') { this.damage(c, Math.max(1, Math.floor(c.stats.hp / 16))); this.msg(`${this.nameOf(c)}は やけどの いたみに たえている！`); }
        if (c.mon.status === 'psn' || c.mon.status === 'tox') {
          if (c.ability === 'poison_heal') { if (this.heal(c, Math.floor(c.stats.hp / 8))) { this.reveal(c); this.msg(`${this.nameOf(c)}は どくで げんきに なった！`); } }
          else if (c.mon.status === 'psn') { this.damage(c, Math.max(1, Math.floor(c.stats.hp / 8))); this.msg(`${this.nameOf(c)}は どくで くるしんでいる！`); }
          else {
            // もうどく: n/16（n は 1 から 1 ターンごとに ふえ、15 まで）
            c.v.toxic = Math.min(15, Math.max(1, c.v.toxic));
            this.damage(c, Math.max(1, Math.floor((c.stats.hp * c.v.toxic) / 16)));
            c.v.toxic++;
            this.msg(`${this.nameOf(c)}は もうどくで くるしんでいる！`);
          }
        }
      }
      // あくび
      if (c.v.yawn > 0 && !isFainted(c.mon)) {
        c.v.yawn--;
        if (c.v.yawn === 0) this.tryStatus(c, c, 'slp', true);
      }
      if (c.v.taunt > 0) { c.v.taunt--; if (c.v.taunt === 0) this.msg(`${this.nameOf(c)}の ちょうはつの こうかが とけた。`); }
      if (!isFainted(c.mon)) {
        if (c.ability === 'speed_boost' && c.v.turnsOut > 0) { this.reveal(c); this.boost(c, { spe: 1 }, true); }
        if (c.ability === 'shed_skin' && c.mon.status && this.rng() < 1 / 3) { this.reveal(c); this.setStatus(c, null); this.msg(`${this.nameOf(c)}は ぬけがわって げんきに なった！`); }
        if (it?.held === 'flame_orb' && !c.mon.status) this.tryStatus(c, c, 'brn', true);
        if (it?.held === 'toxic_orb' && !c.mon.status) this.tryStatus(c, c, 'tox', true);
      }
      if (c.v.roost) { c.v.roost = false; c.types = [...speciesOf(c.mon).types]; }
      c.v.protect = false;
      c.v.endure = false;
      if (c.v.lastMove && !['protect', 'endure', 'spread_guard'].includes(MOVES[c.v.lastMove]?.special ?? '')) c.v.protectChain = 0;
      this.checkFaints(c);
      if (this.ended) return;
    }
    for (const s of [0, 1] as Side[]) {
      const sd = this.sides[s];
      sd.spreadGuard = false;
      if (sd.reflect > 0 && --sd.reflect === 0) this.msg(`${this.sideName(s)}の ぶつりの かべが きえた。`);
      if (sd.lightScreen > 0 && --sd.lightScreen === 0) this.msg(`${this.sideName(s)}の とくしゅの かべが きえた。`);
      if (sd.tailwind > 0 && --sd.tailwind === 0) this.msg(`${this.sideName(s)}の おいかぜが やんだ。`);
    }
    if (this.field.trickRoom > 0 && --this.field.trickRoom === 0) this.msg('ゆがんだ くうかんが もとに もどった！');
    const tr = this.field.terrain;
    if (tr && --tr.turns <= 0) {
      this.field.terrain = null;
      this.ev.push({ t: 'terrain', terrain: null });
      this.msg(TERRAIN_END[tr.id]);
    }
  }

  // ------------------------------------------------------------ 逃げる・カプセル・道具
  private tryRun(): void {
    if (!this.canRun()) {
      this.msg(this.isWild ? 'にげられない！' : 'だめだ！ トレーナーとの しょうぶから にげることは できない！');
      return;
    }
    this.escapeTries++;
    const me = this.player;
    const foe = this.enemy;
    const a = this.speedOf(me);
    const b = Math.max(1, this.speedOf(foe));
    const odds = Math.floor((a * 128) / b + 30 * this.escapeTries) / 256;
    if (me.ability === 'run_away' || a >= b || this.rng() < odds) {
      this.msg('なんとか にげきった！');
      this.finish('run');
    } else {
      this.msg('にげられなかった！');
    }
  }

  /** カプセルを投げる */
  private throwBall(itemId: string): void {
    const it = ITEMS[itemId];
    const t = this.enemy;
    this.msg(`${this.opts.playerName}は ${it?.name ?? 'カプセル'}を なげた！`);
    if (this.opts.kind === 'trainer') {
      this.msg('ひとの モンスターは つかまえられない！');
      return;
    }
    const s = speciesOf(t.mon);
    let ball = it?.ball ?? 1;
    const turn = this.turnsElapsed;
    switch (it?.ballKind) {
      case 'quick': ball = turn <= 1 ? 5 : 1; break;
      case 'dusk': ball = this.opts.place === 'cave' || this.opts.place === 'night' ? 3 : 1; break;
      case 'net': ball = t.types.includes('water') || t.types.includes('bug') ? 3.5 : 1; break;
      case 'repeat': ball = this.opts.caught?.has(s.id) ? 3.5 : 1; break;
      case 'timer': ball = Math.min(4, 1 + (turn - 1) * 0.3); break;
      case 'dive': ball = this.opts.place === 'water' ? 3.5 : 1; break;
    }
    const master = it?.ballKind === 'master';
    const maxH = t.stats.hp;
    const statusMod = t.mon.status === 'slp' || t.mon.status === 'frz' ? 2.5 : t.mon.status ? 1.5 : 1;
    const a = master ? 255 : Math.floor((((3 * maxH - 2 * t.mon.hp) * s.catchRate * ball) / (3 * maxH)) * statusMod);
    const caughtCount = this.opts.caught?.size ?? 0;
    const critChance = caughtCount > 120 ? 2.5 : caughtCount > 90 ? 2 : caughtCount > 60 ? 1.5 : caughtCount > 30 ? 1 : caughtCount > 10 ? 0.5 : 0;
    const crit = !master && this.rng() * 256 < Math.min(255, a) * critChance / 6;
    let shakes = 0;
    let caught = false;
    if (a >= 255) { shakes = 3; caught = true; }
    else {
      const b = Math.floor(65536 / Math.pow(255 / Math.max(1, a), 0.1875));
      const checks = crit ? 1 : 4;
      caught = true;
      for (let i = 0; i < checks; i++) {
        if (this.rng() * 65536 >= b) { caught = false; break; }
        shakes++;
      }
      if (crit && caught) shakes = 1;
      shakes = Math.min(3, shakes);
    }
    this.ev.push({ t: 'ball', item: itemId, shakes, caught, crit });
    if (caught) {
      this.msg(`やった！ ${displayName(t.mon)}を つかまえた！`);
      t.mon.ball = itemId;
      if (it?.ballKind === 'heal') { t.mon.hp = maxHp(t.mon); t.mon.status = null; for (const sl of t.mon.moves) sl.pp = maxPp(sl); }
      this.caughtMon = t.mon;
      // 現行世代: つかまえても たおしたときと 同じ 経験値と努力値が もらえる
      this.awardExp(t);
      this.finish('caught');
    } else {
      this.msg(['ああっ！ カプセルから でて しまった！', 'おしい！ もうすこしだったのに！', 'あと ちょっとで つかまえられたのに！', 'くっ！ しくじった！'][Math.min(3, shakes)]);
    }
  }

  private useItemInBattle(side: Side, itemId: string, target: number, moveSlot?: number): void {
    const it = ITEMS[itemId];
    const m = this.sides[side].party[target];
    if (!it || !m) return;
    if (side === 0 && this.opts.noItems) { this.msg(this.itemBlockReason!); return; }
    const who = side === 0 ? this.opts.playerName : this.opts.trainerName ?? 'あいて';
    this.msg(`${who}は ${it.name}を つかった！`);
    const c = this.sides[side].slots.find((x) => !!x && x.index === target) ?? null;
    if (it.battleBoost && c) { this.boost(c, it.battleBoost, true); return; }
    if (it.revive && isFainted(m)) {
      m.hp = Math.max(1, Math.floor(maxHp(m) * it.revive));
      this.msg(`${displayName(m)}は げんきを とりもどした！`);
      return;
    }
    let did = false;
    if (it.heal || it.healPct) {
      const max = maxHp(m);
      const amt = it.heal ? it.heal : Math.floor(max * (it.healPct ?? 0));
      const before = m.hp;
      m.hp = Math.min(max, m.hp + amt);
      if (m.hp > before) { did = true; if (c) this.pushHp(c, m.hp); this.msg(`${displayName(m)}の HPが ${m.hp - before} かいふくした！`); }
    }
    if (it.cure) {
      const ok = it.cure === 'all' || (Array.isArray(it.cure) && m.status && it.cure.includes(m.status));
      if (ok && m.status) { m.status = null; m.sleep = undefined; if (c) this.ev.push({ t: 'status', ...this.pos(c), status: null }); this.msg(`${displayName(m)}の じょうたいいじょうが なおった！`); did = true; }
      if (it.cure === 'all' && c && c.v.confusion) { c.v.confusion = 0; did = true; }
    }
    if (it.pp) {
      const slots = it.ppAll ? m.moves : moveSlot !== undefined ? [m.moves[moveSlot]] : [];
      for (const sl of slots) if (sl) { sl.pp = Math.min(maxPp(sl), sl.pp + it.pp); did = true; }
      if (did) this.msg('わざの PPが かいふくした！');
    }
    if (!did) this.msg('しかし こうかが なかった……');
  }

  // ------------------------------------------------------------ 小物
  private spendPp(c: Combatant, slot: number): void {
    const s = c.mon.moves[slot];
    if (!s) return;
    const foes = this.isDouble ? this.fielded(other(c.side)) : [this.sides[c.side === 0 ? 1 : 0].active];
    const cost = foes.some((foe) => foe && foe.ability === 'pressure') ? 2 : 1;
    s.pp = Math.max(0, s.pp - cost);
  }

  private announce(c: Combatant, mv: MoveData, targets?: Combatant[]): void {
    this.ev.push({ t: 'use', ...this.pos(c), move: mv.id, ...(targets ? { targets: targets.map((x) => ({ side: x.side, slot: x.slot })) } : {}) });
    if (MOVES[mv.id] && mv.special !== 'struggle') {
      let set = this.shownMoves.get(c.mon.uid);
      if (!set) this.shownMoves.set(c.mon.uid, (set = new Set()));
      set.add(mv.id);
    }
    this.msg(`${this.nameOf(c)}の ${mv.name}！`);
  }

  nameOf(c: Combatant): string {
    const n = displayName(c.mon);
    if (c.side === 0) return n;
    return this.isWild ? `やせいの ${n}` : `あいての ${n}`;
  }

  /** 特性が 相手にも わかった（はたらいて 見えた） */
  private reveal(c: Combatant): void {
    this.shownAbility.add(c.mon.uid);
  }

  private sideName(s: Side): string {
    return s === 0 ? 'みかた' : 'あいて';
  }

  private msg(text: string): void {
    this.ev.push({ t: 'msg', text });
  }

  private flush(): BattleEvent[] {
    const e = this.ev;
    this.ev = [];
    return e;
  }

  /** AI 用: 予想ダメージ（乱数は中央値、急所なし） */
  estimate(c: Combatant, t: Combatant, mv: MoveData): number {
    if (mv.cat === 'status') return 0;
    const type = this.moveType(c, mv);
    if (mv.special === 'fixed_level') return c.mon.level;
    if (mv.special === 'half_hp' || mv.special === 'super_fang') return Math.floor(t.mon.hp / 2);
    const r = this.calcDamage(c, t, mv, type, false, 0.925);
    let d = r.eff === 0 ? 0 : r.damage;
    if (mv.hits) d *= (mv.hits[0] + mv.hits[1]) / 2;
    if (!this.ignoresAbility(c, t)) {
      const ab = t.ability;
      if ((type === 'water' && ['water_absorb', 'storm_drain', 'dry_skin'].includes(ab)) || (type === 'electric' && ['volt_absorb', 'lightning_rod'].includes(ab))
        || (type === 'fire' && ab === 'flash_fire') || (type === 'grass' && ab === 'sap_sipper')) d = 0;
    }
    return d * ((mv.acc || 100) / 100);
  }

  typeNameOf(t: TypeId): string { return TYPE_NAMES[t]; }
}

const STRUGGLE: MoveData = {
  id: 'struggle', name: 'やけっぱち', type: 'normal', cat: 'phys', power: 50, acc: 0, pp: 1, special: 'struggle',
  flags: ['contact'], desc: 'ほかに だせる わざが ない ときに つかう。じぶんも ダメージを うける。',
};
