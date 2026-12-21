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
 * タッグバトル（opts.partner）: ダブルの 一種。こちらの 1 枠めは プレイヤー、2 枠めは 味方トレーナー（AI が うごかす）。
 * こちらの 手持ち（sides[0].party）は [プレイヤーの 手持ち…, 味方の 手持ち…] と ならべ、番号で もちぬしを わける
 * （ownerOf・slotOwner）。たおれた 枠は その もちぬしの 控えだけで うめ（味方は 自動）、控えが なければ その 枠は あく。
 * 負けは 両方の 手持ちが ぜんぶ たおれた とき。経験値・努力値・なつき・道具は プレイヤーの モンスターだけ。
 *
 * 計算は現行世代の式（設計書 §6.3）。補正は 4096 分率の代わりに小数で掛け、要所で丸める。
 * 天気（battle.field.weather）と フィールド（battle.terrain）は 5 ターン。始まり・終わりは 'weather'・'terrain' イベントで知らせる。
 * 相手に 見せた 特性・技・モンスターは記録しておき、AI（ai.ts）は それだけを 手がかりにする（abilityKnown など）。
 *
 * このクラスは 状態と 公開 API を もつ。中身は 次の ファイルに 分けてある（どれも Battle を うけとる 関数）:
 * - turn.ts       ターンの 進行（はじめる・行動を うけとる・行動の 順・行動する・おわりの 入れかえ）
 * - moveFlow.ts   技を つかう 流れ（行動できるか・ため技・まもる・命中・ダブルの 対象）
 * - attack.ts     攻撃技（ダメージ・追加効果・接触・反動）
 * - statusMove.ts 変化技
 * - calc.ts       計算（ダメージ・相性・命中・急所・すばやさ・順）
 * - effects.ts    HP・状態異常・能力ランク・天気・フィールドを 変える
 * - switching.ts  くりだす・交代・登場時の 効果
 * - faint.ts      ひんし・経験値・決着
 * - turnEnd.ts    ターンの おわり
 * - actions.ts    にげる・カプセル・道具
 */
import { MOVES, targetOf } from '../../data/moves';
import type { TimeOfDay } from '../../game/clock';
import type { BoostKey, MajorStatus, MoveData, Stats, Weather } from '../../data/schema';
import { TYPE_NAMES, type TypeId } from '../../data/types';
import { displayName, isFainted, type Monster } from '../../game/monster';
import * as calc from './calc';
import { other } from './calc';
import * as effects from './effects';
import * as moveFlow from './moveFlow';
import * as switching from './switching';
import * as turn from './turn';
import type { QueuedAction } from './turn';
import * as turnEnd from './turnEnd';
import type {
  Action, BattleEvent, BattleFormat, BattleResult, Combatant, FieldState, Phase, Pos, Side, SideState, TerrainState,
} from './state';

/** タッグバトルの 味方トレーナー（こちらの 2 枠めを うけもつ。手持ちは この 戦いの ための もの） */
export interface PartnerOpts {
  /** 名前（「ハコベ」。ことばに つかう） */
  name: string;
  party: Monster[];
  /** 0〜3（aiDouble.ts。省略は 2） */
  aiLevel?: 0 | 1 | 2 | 3;
}

export interface BattleOpts {
  player: Monster[];
  enemy: Monster[];
  kind: 'wild' | 'trainer';
  playerName: string;
  /** トレーナー名（「たんけんか ユウ」など） */
  trainerName?: string;
  /** 0: でたらめ 1: 相性を見る 2: かしこい 3: 試練の主・最終戦 4: ランク戦マスター（型・選出・交代読み） */
  aiLevel?: 0 | 1 | 2 | 3 | 4;
  rng?: () => number;
  /** 戦っていない仲間にも経験値（がくしゅうのわ） */
  expShare?: boolean;
  /** つかまえたことのある種族（リピートカプセル・捕獲クリティカル用） */
  caught?: Set<string>;
  /** 場所（よるカプセル・もぐりカプセル用） */
  place?: 'grass' | 'cave' | 'water' | 'night' | 'other';
  weather?: Weather | null;
  /** 時間帯（本編の 技の 条件。省略は フィールドの いまの 時間帯。engine/mihate.ts） */
  time?: TimeOfDay;
  /** 賞金の基準（トレーナーごと） */
  prizeBase?: number;
  /** にげられない（伝説など） */
  noRun?: boolean;
  /** 野生でも カプセルを つかえない（伝説の 試しの 戦い。docs/v2/FEATURES.md §19） */
  noCatch?: boolean;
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
  /** タッグバトル（2 対 2。こちらの 2 枠めは 味方トレーナー）。format は いつも 'double' に なる */
  partner?: PartnerOpts;
  /** 野生が にげる（うろつく 準伝説。ねむり・こおり で なければ さいしょの ターンに にげだす。shingle だけ） */
  wildFlee?: boolean;
  /** 6→3 見せ合いで公開済みの種族一覧（[0] = プレイヤー側, [1] = 相手側）。AI レベル 4 が控え候補・構築傾向をフェアに読むために使用 */
  previewRoster?: [readonly string[], readonly string[]];
  /** ランク戦等で「こうさん（降参）」を許可するか */
  allowForfeit?: boolean;
}

export { accMult, roundHalfDown, stageMult } from './calc';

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
  /** 1 戦闘に 1 度だけの トコハル特性（うつせみ・かえりざき）の使用済み記録 */
  readonly tokoharuUsed = new Set<string>();
  // ---- ここから 下は 内部の 状態（分けた ファイル turn.ts などからも さわる。format を のぞき、外からは つかわない）
  /** 相手 1 匹ずつ、その相手と戦った味方（経験値の分配用） */
  participants = new Set<number>();
  ev: BattleEvent[] = [];
  rng: () => number;
  queue: QueuedAction[] = [];
  escapeTries = 0;
  turnsElapsed = 0;
  pendingPivot: Side | null = null;
  pendingEnemy = -1;
  /** 相手の行動（不意打ち系の判定用） */
  chosen: [Action | null, Action | null] = [null, null];
  ended = false;
  readonly format: BattleFormat;
  /** プレイヤーの 手持ちの 数（タッグでは これより うしろの 番号が 味方トレーナーの 手持ち） */
  readonly playerCount: number;
  /** ダブル: 相手 1 体ずつ（uid）、その相手と 場に いっしょに いた 味方（経験値の分配用） */
  foeParticipants = new Map<string, Set<number>>();
  /** ダブル: 行動を えらんだ モンスターごとの 行動（不意打ち系の判定用） */
  chosenBy = new Map<Combatant, Action>();
  /** ダブル: うめる 場所（phase 'switch'） */
  pendingSwitch: number[] = [];
  /** とんぼ返り系で 交代する 場所 */
  pivotSlot = 0;
  /** いま 行動している モンスター */
  acting: Combatant | null = null;
  /** 相手に はたきおとされた・うばわれた・いれかえられた 味方の持ち物（戦闘後に戻す） */
  restoreItems = new Map<string, string | null>();
  private enemyItems: string[];
  /** 相手に 知られた 特性・技・モンスター・持ち物（uid ごと。AI は これだけを 見る） */
  private shownAbility = new Set<string>();
  private shownItem = new Set<string>();
  private shownItemId = new Map<string, string>();
  shownMoves = new Map<string, Set<string>>();
  shownMons = new Set<string>();

  constructor(opts: BattleOpts) {
    this.opts = opts;
    this.rng = opts.rng ?? Math.random;
    this.format = opts.partner ? 'double' : opts.format ?? 'single';
    this.playerCount = opts.player.length;
    const n = this.format === 'double' ? 2 : 1;
    const side = (party: Monster[]): SideState => ({
      party, active: null, slots: Array.from({ length: n }, () => null), hazards: { rocks: false, spikes: 0, tspikes: 0 },
      reflect: 0, lightScreen: 0, tailwind: 0, spreadGuard: false,
    });
    // タッグ: こちらの 手持ちは プレイヤー → 味方トレーナーの 順に つなぐ（モンスターは 同じ もの）
    this.sides = [side(opts.partner ? [...opts.player, ...opts.partner.party] : opts.player), side(opts.enemy)];
    this.field = { weather: opts.weather ?? null, weatherTurns: opts.weather ? 9999 : 0, terrain: null, trickRoom: 0, turn: 0 };
    this.enemyItems = [...(opts.enemyItems ?? [])];
  }

  // ------------------------------------------------------------ 公開 API
  get player(): Combatant { return this.lead(0)!; }
  get enemy(): Combatant { return this.lead(1)!; }
  get isDouble(): boolean { return this.format === 'double'; }
  /** タッグバトル（こちらの 2 枠めは 味方トレーナー） */
  get isTag(): boolean { return !!this.opts.partner; }
  /** タッグの 味方トレーナーの AI レベル */
  get partnerLevel(): 0 | 1 | 2 | 3 { return this.opts.partner?.aiLevel ?? 2; }

  /** 手持ちの 番号の もちぬし（0 = プレイヤー、1 = タッグの 味方トレーナー。相手の 側と タッグで ない 戦いは いつも 0） */
  ownerOf(s: Side, index: number): 0 | 1 {
    return s === 0 && this.isTag && index >= this.playerCount ? 1 : 0;
  }

  /** 場の 枠の もちぬし（タッグは こちらの 2 枠めが 味方トレーナー） */
  slotOwner(s: Side, slot: number): 0 | 1 {
    return s === 0 && this.isTag && slot === 1 ? 1 : 0;
  }

  /** タッグの 味方トレーナーの モンスターか */
  isPartnerMon(c: Combatant): boolean {
    return this.ownerOf(c.side, c.index) === 1;
  }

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

  /** 控え（場に いない、たたかえる モンスターの 番号）。slot を わたすと その 枠の もちぬしの 控えだけ（タッグ） */
  benchOf(s: Side, slot?: number): number[] {
    const on = this.onField(s);
    const owner = slot === undefined ? null : this.slotOwner(s, slot);
    return this.sides[s].party.map((_m, i) => i)
      .filter((i) => !isFainted(this.sides[s].party[i]) && !on.includes(i) && (owner === null || this.ownerOf(s, i) === owner));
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
  /** 持ち物が 相手にも わかったか（発動・トリック・拘りロック等） */
  itemKnown(m: Monster): boolean { return this.shownItem.has(m.uid); }
  /** 判明済みの 持ち物 ID（消費済み・はたきおとし済みでも記録を返す） */
  knownItem(m: Monster): string | null { return this.shownItemId.get(m.uid) ?? (this.shownItem.has(m.uid) ? m.item : null); }
  /** 見せ合いで 公開されていた 種族一覧（なければ空） */
  previewSpecies(side: Side): readonly string[] { return this.opts.previewRoster?.[side] ?? []; }

  start(): BattleEvent[] {
    return turn.start(this);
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
    return c.mon.moves.map((s) => moveFlow.moveUsable(c, s.id, s.pp));
  }

  mustStruggle(c: Combatant = this.player): boolean {
    return this.usableMovesOf(c).every((x) => !x);
  }

  /** プレイヤーが その 手持ちを 場に 出せるか（タッグの 味方トレーナーの モンスターは 出せない） */
  canSwitchTo(i: number): boolean {
    const m = this.sides[0].party[i];
    if (this.ownerOf(0, i) !== 0) return false;
    if (this.isDouble) return !!m && !isFainted(m) && !this.onField(0).includes(i);
    return !!m && !isFainted(m) && i !== this.player?.index;
  }

  canRun(): boolean {
    return this.isWild && !this.opts.noRun;
  }

  /** ランク戦などで こうさん（降参）できるか */
  canForfeit(): boolean {
    return !!this.opts.allowForfeit && !this.ended;
  }

  /** こうさん（降参）して はいぼく で 終了する */
  forfeit(): BattleEvent[] {
    if (!this.canForfeit()) return [];
    this.ev = [];
    this.msg(`${this.opts.playerName}は しょうぶに こうさん した！`);
    this.result = 'lose';
    this.ended = true;
    this.phase = 'end';
    this.ev.push({ t: 'end', result: 'lose' });
    return this.flush();
  }

  /** 反動・ため技などで、このターンの行動が決まっている */
  isForced(side: Side, slot = 0): boolean {
    const c = this.sides[side].slots[slot];
    return !!c && !!turn.forcedAction(c);
  }

  /** その技を今えらべるか */
  canUseMove(c: Combatant, slot: number): boolean {
    const s = c.mon.moves[slot];
    return !!s && moveFlow.moveUsable(c, s.id, s.pp);
  }

  /** 場に出したときの姿（AI の見積もり用。状態は変えない） */
  previewCombatant(side: Side, index: number): Combatant {
    return switching.makeCombatant(this, side, index);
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
    return turn.submit(this, actions);
  }

  /** ひんしの後の交代、またはとんぼ返り系の交代先を選ぶ（ダブルは b.switchSlot の 場所に 出す） */
  submitSwitch(index: number): BattleEvent[] {
    return turn.submitSwitch(this, index);
  }

  /** 入れかえ戦: 相手が次を出す前に、こちらも入れかえる（null なら入れかえない） */
  submitShift(index: number | null): BattleEvent[] {
    return turn.submitShift(this, index);
  }

  /** AI4 先読み専用: 双方の行動を明示してシングル 1 ターンを厳密実行する */
  stepSimPair(act0: Action | null, act1: Action | null): void {
    turn.stepSimPair(this, act0, act1);
  }

  /**
   * AI4 先読み専用の軽量フェア複製（シングル専用）。
   * - side（自軍）は実データを浅く複製し、相手側（1 - side）は呼び出し側が公開情報のみから組んだ
   *   仮想パーティー・仮想能力・仮想特性だけで構成する（未公開の努力値・持ち物・技・控えは一切覗かない）。
   */
  cloneFairForRollout(
    side: Side,
    fairFoeParty: Monster[],
    fairFoeActiveIndex: number,
    fairFoeActiveStats: Stats,
    fairFoeActiveAbility: string,
  ): Battle {
    const cloneMon = (m: Monster): Monster => ({
      ...m,
      evs: { ...m.evs },
      moves: m.moves.map((mv) => ({ ...mv })),
    });
    const cloneCombatant = (c: Combatant, mon: Monster, stats: Stats, ability: string, index: number): Combatant => ({
      ...c,
      mon,
      index,
      stats: { ...stats },
      boosts: { ...c.boosts },
      types: [...c.types],
      ability,
      v: {
        ...c.v,
        encore: c.v.encore ? { ...c.v.encore } : undefined,
        damageTaken: c.v.damageTaken ? { ...c.v.damageTaken } : null,
        aim: c.v.aim ? { ...c.v.aim } : null,
        allyHitTarget: c.v.allyHitTarget ? { ...c.v.allyHitTarget } : null,
      },
    });
    const os: Side = side === 0 ? 1 : 0;
    const myParty = this.sides[side].party.map(cloneMon);
    const foeParty = fairFoeParty.map(cloneMon);
    const sim = new Battle({
      player: side === 0 ? myParty : foeParty,
      enemy: side === 0 ? foeParty : myParty,
      kind: 'trainer',
      playerName: this.opts.playerName,
      trainerName: this.opts.trainerName,
      aiLevel: 4,
      rng: () => 0.49,
      previewRoster: this.opts.previewRoster,
    });
    sim.phase = this.phase;
    sim.result = this.result;
    sim.ended = this.ended;
    sim.turnsElapsed = this.turnsElapsed;
    sim.field.weather = this.field.weather;
    sim.field.weatherTurns = this.field.weatherTurns;
    sim.field.terrain = this.field.terrain ? { ...this.field.terrain } : null;
    sim.field.trickRoom = this.field.trickRoom;
    sim.field.gravity = this.field.gravity;
    sim.field.turn = this.field.turn;

    // 場の状態（設置罠・壁・追い風等）を双方コピー
    for (const s of [0, 1] as Side[]) {
      const src = this.sides[s];
      const dst = sim.sides[s];
      dst.hazards = { ...src.hazards };
      dst.reflect = src.reflect;
      dst.lightScreen = src.lightScreen;
      dst.tailwind = src.tailwind;
      dst.spreadGuard = src.spreadGuard;
      dst.fastGuard = src.fastGuard;
      dst.survey = src.survey;
      dst.guidepost = src.guidepost;
      dst.tidepool = src.tidepool;
      dst.shimenawa = src.shimenawa;
      dst.mindMap = src.mindMap;
    }

    // 自軍アクティブ
    const myAct = this.sides[side].active;
    if (myAct) {
      const mc = cloneCombatant(myAct, myParty[myAct.index], myAct.stats, myAct.ability, myAct.index);
      sim.sides[side].active = mc;
      sim.sides[side].slots[0] = mc;
    }
    // 相手アクティブ（公開情報から組んだ仮想個体・仮想能力・仮想特性のみ）
    const foeAct = this.sides[os].active;
    if (foeAct && foeParty[fairFoeActiveIndex]) {
      const fc = cloneCombatant(
        foeAct,
        foeParty[fairFoeActiveIndex],
        fairFoeActiveStats,
        fairFoeActiveAbility,
        fairFoeActiveIndex,
      );
      sim.sides[os].active = fc;
      sim.sides[os].slots[0] = fc;
    }

    // 1戦1度特性の使用済み記録（自軍＋既に公開発動済みの相手のみ）
    const allowedUids = new Set<string>([
      ...myParty.map((m) => m.uid),
      ...foeParty.map((m) => m.uid),
    ]);
    for (const key of this.tokoharuUsed) {
      const uid = key.slice(key.indexOf(':') + 1);
      if (allowedUids.has(uid)) sim.tokoharuUsed.add(key);
    }
    for (const u of this.shownAbility) sim.shownAbility.add(u);
    for (const u of this.shownItem) sim.shownItem.add(u);
    for (const [u, id] of this.shownItemId) sim.shownItemId.set(u, id);
    for (const [u, set] of this.shownMoves) sim.shownMoves.set(u, new Set(set));
    for (const u of this.shownMons) sim.shownMons.add(u);
    return sim;
  }

  /** 戦闘中に覚える技を決めた（replaceSlot が null なら覚えない） */
  learnMove(index: number, moveId: string, replaceSlot: number | null): void {
    const m = this.sides[0].party[index];
    if (!m || replaceSlot === null) return;
    const mv = MOVES[moveId];
    if (!mv) return;
    m.moves[replaceSlot] = { id: moveId, pp: mv.pp, ppUp: 0 };
  }

  // ------------------------------------------------------------ 計算（中身は calc.ts）
  /** 技の優先度（いたずらずき・かぜきりを ふくむ） */
  priorityOf(c: Combatant, mv: MoveData): number {
    return calc.priorityOf(c, mv, this);
  }

  /** 相手に 向けて 出す技か（場や自分に はたらく 変化技は false。まもる・命中判定の 対象外） */
  targetsFoe(mv: MoveData): boolean {
    return calc.targetsFoe(mv);
  }

  /** 当たる確率（0〜1。AI の見積もり用） */
  accuracyOf(c: Combatant, t: Combatant, mv: MoveData): number {
    return calc.accuracyOf(this, c, t, mv);
  }

  moveType(c: Combatant, mv: MoveData): TypeId {
    return calc.moveType(this, c, mv);
  }

  effectiveness(c: Combatant, t: Combatant, mv: MoveData, type = this.moveType(c, mv)): number {
    return calc.moveEffectiveness(this, c, t, mv, type);
  }

  grounded(c: Combatant): boolean {
    return calc.grounded(c, this);
  }

  basePower(c: Combatant, t: Combatant, mv: MoveData): number {
    return calc.basePower(this, c, t, mv);
  }

  /** spread: まとめて あたる 技が 2 体以上に あたる（ダブル。0.75 倍） */
  calcDamage(c: Combatant, t: Combatant, mv: MoveData, type: TypeId, crit: boolean, roll: number, spread = false): { damage: number; eff: number } {
    return calc.calcDamage(this, c, t, mv, type, crit, roll, spread);
  }

  speedOf(c: Combatant): number {
    return calc.speedOf(this, c);
  }

  /** フィールドが その状態異常を ふせぐか（地面に いる モンスターだけ） */
  terrainBlocks(c: Combatant, s: MajorStatus): boolean {
    return calc.terrainBlocks(this, c, s);
  }

  /** AI 用: 予想ダメージ（乱数は中央値、急所なし） */
  estimate(c: Combatant, t: Combatant, mv: MoveData): number {
    return calc.estimate(this, c, t, mv);
  }

  typeNameOf(t: TypeId): string { return TYPE_NAMES[t]; }

  // ------------------------------------------------------------ テストから 呼ぶ しくみ（中身は 分けた ファイル）
  rollCrit(c: Combatant, t: Combatant, mv: MoveData): boolean {
    return calc.rollCrit(this, c, t, mv);
  }

  /** 場に出たときの特性・ターンの終わりの順（速い順。同じなら でたらめ。さかさまのへやでは 遅い順） */
  order(): [Side, Side] {
    return calc.orderSides(this);
  }

  /** こんらんの 自分への こうげき（威力 40 の タイプなし 物理。乱数 85〜100%） */
  confusionDamage(c: Combatant): number {
    return calc.confusionDamage(this, c);
  }

  endOfTurn(): void {
    turnEnd.endOfTurn(this);
  }

  /** 天気を変える（5 ターン。天気を のばす 持ち物なら 8 ターン）。fromMove は 技（失敗の言葉を出す） */
  setWeather(w: Weather, by: Combatant | null, fromMove: boolean): void {
    effects.setWeather(this, w, by, fromMove);
  }

  // ------------------------------------------------------------ 小物（分けた ファイルからも 呼ぶ）
  nameOf(c: Combatant): string {
    const n = displayName(c.mon);
    if (c.side === 0) return this.isPartnerMon(c) ? `${this.opts.partner!.name}の ${n}` : n;
    return this.isWild ? `やせいの ${n}` : `あいての ${n}`;
  }

  /** 特性が 相手にも わかった（はたらいて 見えた） */
  reveal(c: Combatant): void {
    this.shownAbility.add(c.mon.uid);
  }

  /** 持ち物が 相手にも わかった（発動して 見えた） */
  revealItem(c: Combatant, itemId?: string | null): void {
    this.shownItem.add(c.mon.uid);
    const id = itemId ?? c.mon.item;
    if (id) this.shownItemId.set(c.mon.uid, id);
  }

  sideName(s: Side): string {
    return s === 0 ? 'みかた' : 'あいて';
  }

  msg(text: string): void {
    this.ev.push({ t: 'msg', text });
  }

  flush(): BattleEvent[] {
    const e = this.ev;
    this.ev = [];
    return e;
  }
}
