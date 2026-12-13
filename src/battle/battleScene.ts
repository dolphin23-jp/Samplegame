/**
 * バトル画面。バトルエンジン（engine/battle.ts）が返すイベントの列を、演出つきで順に再生する。
 * エンジンは手持ち（save.party）のモンスターを直接書きかえる。画面はイベントの中身だけを見て表示を進める。
 *
 * ダブルバトル（setup.format === 'double'）: 場に 2 体ずつ。表示の 状態（Disp）・演出・能力ランクは
 * 表示の 番号 p = slot * 2 + side で もつ（シングルは 0 = みかた・1 = あいて で、これまでと 同じ）。
 * コマンドは 場の 左の 味方から 1 体ずつ えらび（2 体目で B なら 1 体目に もどる）、相手 1 体の技は
 * 相手を タップ（または カーソル）で えらぶ。まとめて あたる技は あたる 全員を 光らせて たしかめる。
 */
import { playCry } from '../audio/cry';
import { ITEMS } from '../data/items';
import { isSpread, MOVES, targetOf } from '../data/moves';
import type { MajorStatus, Weather } from '../data/schema';
import { effectiveness, TYPE_COLORS, type TypeId } from '../data/types';
import { Scene, type Game } from '../engine/scene';
import { H, W } from '../engine/screen';
import { displayName, evolutionTarget, isFainted, speciesOf, type Monster } from '../game/monster';
import { monsterSprite, spriteBounds, type Img } from '../game/sprites';
import { addItem, addMoney, giveMonster, hasItem, markSeen, removeItem, takeNewlySeen } from '../game/state';
import { trainerSprite } from '../game/trainerSprites';
import { EvolutionScene } from '../scenes/evolution';
import { ChoiceScene } from '../ui/choice';
import { BagScene, LearnMoveScene, NameInputScene, PartyScene, type BagPick } from '../ui/menus';
import { MessageBox, MSG_BOX } from '../ui/message';
import { drawWindow, UI } from '../ui/window';
import type { Rect } from '../engine/hits';
import type { TrainerDef } from '../world/types';
import { battleBackground, drawPlatform } from './backdrop';
import { BattleHud, drawChip, drawChipColumn, drawChipRow, drawChipsRight, drawColorButton, drawMonInfo, drawMoveButton, drawMoveDetail, effectChip, chipWidth, type Chip } from './battleHud';
import { Battle, type BattleOpts } from './engine/battle';
import { BattleFx } from './fx/battleFx';
import type { Action, BattleEvent, BattleFormat, BattleResult, Combatant, Pos, Side, Snap } from './engine/state';

export interface BattleSetup {
  kind: 'wild' | 'trainer';
  enemy: Monster[];
  trainer?: TrainerDef;
  bg: string;
  bgm: string;
  noRun?: boolean;
  legend?: boolean;
  symbol?: boolean;
  /** 負けても全滅あつかいにしない（イベント戦） */
  canLose?: boolean;
  place: 'grass' | 'cave' | 'water' | 'other';
  weather: Weather | null;
  /** むずかしさ・ぬしの オーラなど（launch.ts が きめる。下の 既定値を うわがき） */
  opts?: Partial<BattleOpts>;
  /**
   * バトル施設の しょうぶ（src/game/facility.ts）。経験値・賞金なし、バッグは つかえない（にげる・つかまえるは トレーナー戦なので もとから できない）。
   * 手持ちは 呼ぶ側が レベルを そろえた 写しに さしかえておく。
   */
  facility?: boolean;
  /** ダブルバトル（2 対 2。トレーナー戦だけ）。省略は シングル */
  format?: BattleFormat;
}

/**
 * 画面の配置（640×360）。敵は右奥、味方は左手前。x は絵の左右の中央、y は絵の下端（足元）。
 * モンスターの絵の大きさは種族のサイズクラスで変わる（src/data/sizes.ts。96〜224px、どれも 1 ドット = 2px）。
 * - 敵: 足元を足場の中央にそろえる。いちばん大きい絵（高さ 176px）でも画面の上と HP の枠に かからない
 * - 味方: 背面の絵は一段大きく、下の方（ALLY_HIDE の割合）がメッセージ欄に隠れる
 */
const ENEMY = { x: 470, y: 180 };
const ALLY = { x: 172, y: MSG_BOX.y };
const ALLY_HIDE = 0.1;
/** 足場（だ円）の中心と横の半径 */
const ENEMY_PLAT = { x: ENEMY.x, y: ENEMY.y - 4, rx: 118 };
const ALLY_PLAT = { x: ALLY.x, y: 288, rx: 136 };
const INFO_W = 276;
const ENEMY_BOX = { x: 14, y: 16, w: INFO_W, h: 60 };
const ALLY_BOX = { x: W - INFO_W - 12, y: 192, w: INFO_W, h: 84 };
/** 技をえらぶときの「もどる」（タップ用。味方の HP の枠と重ならない左はし） */
const BACK_BTN = { x: MSG_BOX.x, y: MSG_BOX.y - 32, w: 70, h: 30 };
const CMD_BOX = { x: W - 266, y: MSG_BOX.y, w: 262, h: MSG_BOX.h };
/**
 * ダブルの 配置。絵の 大きさは シングルと 同じ（1 ドット = 2px。拡大縮小は しない）ので、2 体を 横に ならべる。
 * slot 0 が 左、slot 1 が 右。右の 敵・右の 味方は すこし 奥（上）に 立つ。HP の 窓は 小さく 2 つずつ
 * （敵は 左上、味方は 右下。上が slot 0）。
 */
const D_ENEMY = [{ x: 404, y: 188 }, { x: 552, y: 174 }];
const D_ALLY = [{ x: 98, y: MSG_BOX.y }, { x: 258, y: MSG_BOX.y - 8 }];
const D_ENEMY_RX = 80;
const D_ALLY_RX = 92;
const D_BOX_W = 232;
const D_BOX_H = 44;
/** ダブルの HP の 窓（味方の 下の 窓は メッセージ欄の すぐ上まで） */
function dBox(side: Side, slot: number): Rect {
  return side === 1
    ? { x: 10, y: 6 + slot * (D_BOX_H + 2), w: D_BOX_W, h: D_BOX_H }
    : { x: W - D_BOX_W - 8, y: MSG_BOX.y - 2 * D_BOX_H - 2 + slot * (D_BOX_H + 2), w: D_BOX_W, h: D_BOX_H };
}
/** 相手の 手持ちの 数（カプセルの 列）の 中心の 高さ（ダブル） */
const D_BALLS_Y = 6 + 2 * (D_BOX_H + 2) + 8;
/** 奥から 描く 順（表示の 番号） */
const DRAW_ORDER = [3, 1, 2, 0];
/** ようすの窓を 左右で めぐる 順（あいて → みかた） */
const INFO_ORDER = [1, 3, 0, 2];
/** 表示の 番号（slot * 2 + side。シングルは side と おなじ） */
const posOf = (side: Side, slot = 0): number => slot * 2 + side;
const sideOf = (p: number): Side => (p & 1) as Side;
const slotOf = (p: number): number => p >> 1;
const evPos = (e: { side: Side; slot?: number }): number => posOf(e.side, e.slot ?? 0);
const CMD = ['たたかう', 'バッグ', 'モンスター', 'にげる'];
const CMD_COLORS = ['#e06048', '#e0a030', '#48a860', '#4878d8'];
/** わざの長押しで くわしい窓が出ると 一度でも知ったか（知るまでは「ながおしで せつめい」を出す） */
let peekLearned = false;

const STATUS_LABEL: Record<MajorStatus, [string, string]> = {
  psn: ['どく', '#a050b0'], tox: ['もうどく', '#802890'], brn: ['やけど', '#e06830'], par: ['まひ', '#c8a820'],
  slp: ['ねむり', '#8890a0'], frz: ['こおり', '#58a8d8'],
};

type Step = () => boolean;

/** 片側の表示の状態（エンジンの状態とは別に、演出に合わせて少しずつ進める） */
interface Disp {
  snap: Snap | null;
  index: number;
  name: string;
  hp: number;
  shownHp: number;
  maxHp: number;
  status: MajorStatus | null;
  level: number;
  exp: number;
  shownExp: number;
  /** 表示するか（たおれた・ひっこめた・まだ出していない） */
  visible: boolean;
  /** 情報の窓を出すか */
  info: boolean;
  offX: number;
  offY: number;
  scale: number;
  white: number;
  flash: number;
  sink: number;
}

function newDisp(): Disp {
  return {
    snap: null, index: 0, name: '', hp: 0, shownHp: 0, maxHp: 1, status: null, level: 1, exp: 0, shownExp: 0,
    visible: false, info: false, offX: 0, offY: 0, scale: 1, white: 0, flash: 0, sink: 0,
  };
}

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; shape: 'dot' | 'star' | 'ring' | 'arrow' }

export class BattleScene extends Scene {
  private b: Battle;
  /** 表示の 番号ごと（シングルは 0・1 だけ 使う） */
  private disp: Disp[] = [newDisp(), newDisp(), newDisp(), newDisp()];
  private msg: MessageBox;
  private steps: Step[] = [];
  private mode: 'steps' | 'command' | 'moves' | 'target' | 'wait' = 'steps';
  /** ダブル: いま 行動を えらんでいる 味方の 場所（slot）と、えらんだ 行動 */
  private chooser = 0;
  private picks: (Action | null)[] = [null, null];
  /** ダブル: ねらいを えらぶ（技の 番号・あたる 位置（画面の 左から）・えらぶか・カーソル） */
  private aim: { slot: number; targets: Pos[]; pick: boolean; cursor: number } | null = null;
  private cursor = 0;
  private moveCursor = 0;
  private t = 0;
  private fade = 1;
  private bars = 1;
  private particles: Particle[] = [];
  private weather: Weather | null;
  private trainerOff = { enemy: -420, player: 420 };
  private showTrainer = { enemy: false, player: true };
  private capsule: { x: number; y: number; rot: number; item: string; visible: boolean } = { x: 0, y: 0, rot: 0, item: 'capsule', visible: false };
  private levelWin: { name: string; before: number[]; after: number[]; showTotals: boolean } | null = null;
  private trainerName: string;
  /** 技の演出・手ごたえ・状態異常や天気の見た目・モンスターの動き（fx/battleFx.ts） */
  private fx: BattleFx;
  private batch: BattleEvent[] = [];
  private expPlan = { to: 0, remaining: 0 };
  private done = false;
  /** タッチ向けの表示（能力ランク・場の ようす・わざや あいての くわしい窓） */
  private hud = new BattleHud();
  /** この たたかいの前から ずかんで 見たことのあった種類（わざの こうかの札を出すか決める） */
  private known: Set<string>;
  /** わざの くわしい窓を タッチの長押しで出しているか（はなしたら閉じる） */
  private peekTouch = false;

  constructor(game: Game, private setup: BattleSetup, private onEnd: (r: BattleResult) => void) {
    super(game);
    const fresh = takeNewlySeen();
    this.known = new Set(game.save.seen.filter((sp) => !fresh.has(sp)));
    this.msg = new MessageBox(game);
    const s = game.save;
    const tr = setup.trainer;
    const fill = (t: string) => t.replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival);
    this.trainerName = tr ? fill(`${tr.cls} ${tr.name}`).trim() : '';
    this.weather = setup.weather;
    this.b = new Battle({
      player: s.party,
      enemy: setup.enemy,
      kind: setup.kind,
      playerName: s.name,
      trainerName: this.trainerName,
      aiLevel: tr ? (tr.ai ?? 1) : 0,
      expShare: hasItem(s, 'learn_ring') && !!s.flags.learn_ring_on,
      caught: new Set(s.caught),
      place: setup.place,
      weather: setup.weather,
      prizeBase: tr?.prize ?? 40,
      noRun: setup.noRun,
      symbol: setup.symbol,
      enemyItems: tr?.items,
      shift: s.settings.battleStyle === 'shift',
      noExp: setup.facility,
      noPrize: setup.facility,
      format: setup.format,
      ...setup.opts,
    });
    this.showTrainer.enemy = setup.kind === 'trainer';
    if (setup.kind === 'wild') {
      // 野生は最初から姿が見えている（左からすべりこむ）
      const d = this.disp[1];
      const m = setup.enemy[0];
      this.setFromSnap(d, 0, { species: m.species, level: m.level, hp: m.hp, maxHp: 1, status: m.status, exp: 0, shiny: m.shiny });
      d.visible = true;
      d.offX = -420;
    }
    this.fx = new BattleFx({
      game, disp: this.disp, double: this.double, rect: (p) => this.monRect(sideOf(p), slotOf(p)), queue: (...st) => this.queue(...st),
      hidden: (p) => !!this.combatantAt(p)?.v.semi, bg: setup.bg, weather: setup.weather, parties: [s.party, setup.enemy],
    });
  }

  /** ダブルバトル */
  private get double(): boolean {
    return this.b.isDouble;
  }

  /** その 表示の 番号に いる モンスター（エンジンの 状態。シングルの 0・1 は active） */
  private combatantAt(p: number): Combatant | null {
    const sd = this.b.sides[sideOf(p)];
    return slotOf(p) === 0 ? sd.active : sd.slots[slotOf(p)] ?? null;
  }

  enter(): void {
    const evs = this.b.start();
    const wild = this.setup.kind === 'wild';
    this.queue(
      this.wait(24),
      () => { this.bars = Math.max(0, this.bars - 0.06); this.fade = Math.max(0, this.fade - 0.08); return this.bars === 0 && this.fade === 0; },
      () => {
        const d = this.disp[1];
        this.trainerOff.player = Math.max(0, this.trainerOff.player - 14);
        if (wild) d.offX = Math.min(0, d.offX + 14);
        else this.trainerOff.enemy = Math.min(0, this.trainerOff.enemy + 14);
        return this.trainerOff.player === 0;
      },
    );
    if (wild) this.queue(this.call(() => { const sp = this.disp[1].snap; if (sp) void playCry(this.game, sp.species); }));
    this.play(evs);
  }

  // ------------------------------------------------------------ ステップ（演出の部品）
  private queue(...s: Step[]): void { this.steps.push(...s); }
  private wait(n: number): Step { let i = 0; return () => ++i >= n; }
  private call(fn: () => void): Step { return () => { fn(); return true; }; }
  private tween(n: number, fn: (p: number) => void): Step {
    let i = 0;
    return () => { i++; fn(Math.min(1, i / n)); return i >= n; };
  }
  /** メッセージを出す。読み終わったら少し待って次へ（A・タップで早送り） */
  private say(text: string, hold = 40): Step {
    let started = false;
    let n = 0;
    return () => {
      if (!started) { this.msg.show(text, true); started = true; }
      this.msg.update();
      if (!this.msg.done) return false;
      const inp = this.game.input;
      return ++n >= hold || inp.pressed('a') || !!inp.tap || this.msg.holding;
    };
  }
  /** 上に画面を積んで、閉じるまで待つ */
  private sceneStep(make: (done: () => void) => Scene): Step {
    let started = false;
    let finished = false;
    return () => {
      if (!started) {
        started = true;
        this.game.scenes.push(make(() => { finished = true; }));
      }
      return finished;
    };
  }

  // ------------------------------------------------------------ イベントの再生
  private play(evs: BattleEvent[]): void {
    this.mode = 'steps';
    this.batch = this.fx.arrange(reorder(evs));
    this.hud.scan(evs, this.b, this.setup.enemy);
    for (let i = 0; i < this.batch.length; i++) this.queueEvent(this.batch[i], i);
    this.queue(this.call(() => this.next()));
  }

  private queueEvent(e: BattleEvent, i: number): void {
    switch (e.t) {
      case 'msg':
        this.fx.msg(e.text, i, this.batch);
        this.queue(this.say(e.text, this.fx.hold(i)));
        break;
      case 'send': {
        const p = evPos(e);
        this.queue(this.call(() => { this.hud.reset(p); this.fx.reset(p); }));
        this.queueSend(p, e.index, e.snap);
        break;
      }
      case 'recall': {
        const p = evPos(e);
        this.queue(this.call(() => this.fx.reset(p)));
        this.queueRecall(p);
        break;
      }
      // ---- 技・当たり・HP・状態異常は 演出（fx/battleFx.ts）が ステップを積む
      case 'use':
        this.fx.use(e, i, this.batch);
        break;
      case 'hit':
        this.fx.hit(e, i, this.batch);
        break;
      case 'hp':
        this.fx.hp(e, i, this.batch);
        break;
      case 'faint':
        this.queueFaint(evPos(e), i);
        break;
      case 'status':
        this.fx.status(e);
        break;
      case 'boost':
        this.queue(this.call(() => {
          const up = e.delta > 0;
          const p = evPos(e);
          this.hud.boost(p, e.stat, e.delta);
          this.game.audio.sfx(up ? 'statUp' : 'statDown');
          this.fx.boost(p, up);
        }), this.fx.wait(28, 6));
        break;
      case 'weather':
        this.queue(this.call(() => { this.weather = e.weather; this.fx.weather(e.weather); }));
        break;
      case 'terrain':
        this.fx.terrain(e, i, this.batch);
        break;
      case 'ball':
        this.queueBall(e.item, e.shakes, e.caught, e.crit);
        break;
      case 'exp':
        this.queueExp(e.index, e.from, e.to, e.levels);
        break;
      case 'level':
        this.queueLevel(e.index, e.level, e.before, e.after);
        break;
      case 'learn':
        this.queue(this.sceneStep((done) => new LearnMoveScene(this.game, this.game.save.party[e.index], e.move, () => done())));
        break;
      case 'money':
        this.queueMoney(e.amount);
        break;
      case 'end':
        // 賞金の ない しょうぶ（バトル施設）でも 負けた トレーナーの ひとことは 出す
        if (this.setup.facility && e.result === 'win') this.queueTrainerLose();
        break;
    }
  }

  private setFromSnap(d: Disp, index: number, s: Snap): void {
    d.snap = s;
    d.index = index;
    d.hp = s.hp;
    d.shownHp = s.hp;
    d.maxHp = Math.max(1, s.maxHp);
    d.status = s.status;
    d.level = s.level;
    d.exp = s.exp;
    d.shownExp = s.exp;
    d.offX = 0;
    d.offY = 0;
    d.sink = 0;
    d.scale = 1;
    d.white = 0;
  }

  private nameFor(side: Side, index: number): string {
    const party = side === 0 ? this.game.save.party : this.setup.enemy;
    const m = party[index];
    return m ? displayName(m) : '';
  }

  private queueSend(p: number, index: number, snap: Snap): void {
    const side = sideOf(p);
    const d = this.disp[p];
    const wildIntro = side === 1 && this.setup.kind === 'wild' && d.snap && !d.info;
    if (wildIntro) {
      this.queue(this.call(() => {
        this.setFromSnap(d, index, snap);
        d.name = this.nameFor(side, index);
        d.visible = true;
        d.info = true;
        markSeen(this.game.save, snap.species);
      }), this.wait(6));
      return;
    }
    // トレーナーが画面の外へ下がる → カプセルが開いて出てくる
    const tkey = side === 0 ? 'player' : 'enemy';
    if (this.showTrainer[tkey]) {
      const dir = side === 0 ? -1 : 1;
      this.queue(this.tween(16, (p) => { this.trainerOff[tkey] = dir * 320 * p; }), this.call(() => { this.showTrainer[tkey] = false; }));
    }
    this.queue(
      this.call(() => {
        this.setFromSnap(d, index, snap);
        d.name = this.nameFor(side, index);
        d.visible = true;
        d.info = false;
        d.scale = 0.05;
        d.white = 1;
        this.game.audio.sfx('ballOpen');
        this.burst(p, '#ffffff', 'star', 14);  // 出てくる絵の中心から
        if (side === 1) markSeen(this.game.save, snap.species);
      }),
      this.tween(12, (p) => { d.scale = 0.05 + 0.95 * p; }),
      this.tween(10, (p) => { d.white = 1 - p; }),
      this.call(() => { d.info = true; void playCry(this.game, snap.species); }),
      this.wait(18),
    );
  }

  private queueRecall(p: number): void {
    const d = this.disp[p];
    this.queue(
      this.call(() => { d.white = 0.8; this.game.audio.sfx('ballClick'); }),
      this.tween(12, (p) => { d.scale = 1 - 0.95 * p; }),
      this.call(() => { d.visible = false; d.info = false; d.scale = 1; d.white = 0; }),
      this.wait(8),
    );
  }

  private queueFaint(p: number, i: number): void {
    const d = this.disp[p];
    const lastEnemy = sideOf(p) === 1 && this.b.result === 'win' && !this.batch.slice(i + 1).some((e) => e.t === 'faint' && e.side === 1);
    this.queue(
      this.call(() => { if (d.snap) void playCry(this.game, d.snap.species, 0.72); }),
      this.wait(14),
      this.call(() => this.game.audio.sfx('faint')),
      this.fx.faint(p),
      this.call(() => { d.visible = false; d.info = false; d.sink = 0; }),
      this.wait(10),
    );
    if (lastEnemy) {
      this.queue(this.call(() => { void this.game.audio.jingle(this.setup.kind === 'trainer' ? 'trainerVictory' : 'victory', false); }));
    }
  }

  /** 場に 出ている その 手持ちの 味方の 表示の 番号（いなければ -1） */
  private allyPos(index: number): number {
    for (const p of [0, 2]) {
      const d = this.disp[p];
      if (d.visible && d.index === index) return p;
    }
    return -1;
  }

  private queueExp(index: number, from: number, to: number, levels: number): void {
    this.queue(this.call(() => {
      this.expPlan = { to, remaining: levels };
      const p = this.allyPos(index);
      if (p >= 0) { const d = this.disp[p]; d.shownExp = from; d.exp = levels > 0 ? 1 : to; }
    }), () => {
      const p = this.allyPos(index);
      if (p < 0) return true;
      const d = this.disp[p];
      if (this.game.input.pressed('a') || this.game.input.tap) d.shownExp = d.exp;
      if (d.shownExp < d.exp) {
        d.shownExp = Math.min(d.exp, d.shownExp + 0.012);
        if (this.t % 4 === 0) this.game.audio.sfx('expTick');
        return false;
      }
      return true;
    });
  }

  private queueLevel(index: number, level: number, before: Record<string, number>, after: Record<string, number>): void {
    const keys = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
    this.queue(this.call(() => {
      this.game.audio.sfx('sparkle');
      this.game.audio.sfx('statUp');
      const p = this.allyPos(index);
      if (p >= 0) {
        const d = this.disp[p];
        d.level = level;
        const gain = after.hp - before.hp;
        d.maxHp = after.hp;
        d.hp = Math.min(after.hp, d.hp + gain);
        d.shownHp = d.hp;
        this.expPlan.remaining = Math.max(0, this.expPlan.remaining - 1);
        d.shownExp = 0;
        d.exp = this.expPlan.remaining > 0 ? 1 : this.expPlan.to;
        this.burst(p, '#f8e070', 'star', 12);
      }
      this.levelWin = { name: this.nameFor(0, index), before: keys.map((k) => before[k]), after: keys.map((k) => after[k]), showTotals: false };
    }), () => {
      const inp = this.game.input;
      if (!(inp.pressed('a') || inp.tap)) return false;
      this.game.audio.sfx('cursor');
      if (this.levelWin && !this.levelWin.showTotals) { this.levelWin.showTotals = true; return false; }
      this.levelWin = null;
      return true;
    });
    // 経験値バーの続き（次のレベルまで、または最後の位置まで）
    this.queue(() => {
      const p = this.allyPos(index);
      if (p < 0) return true;
      const d = this.disp[p];
      if (d.shownExp < d.exp) {
        d.shownExp = Math.min(d.exp, d.shownExp + 0.012);
        if (this.t % 4 === 0) this.game.audio.sfx('expTick');
        return false;
      }
      return true;
    });
  }

  private queueMoney(amount: number): void {
    this.queueTrainerLose();
    this.queue(this.call(() => addMoney(this.game.save, amount)));
  }

  /** 負けた トレーナーが もどってきて ひとこと */
  private queueTrainerLose(): void {
    const tr = this.setup.trainer;
    if (tr) {
      const s = this.game.save;
      const lose = tr.lose.replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival);
      this.queue(
        this.call(() => { this.showTrainer.enemy = true; this.trainerOff.enemy = 320; }),
        this.tween(18, (p) => { this.trainerOff.enemy = 320 * (1 - p); }),
        this.say(lose, 90),
      );
    }
  }

  // ---- カプセルを投げる
  private queueBall(item: string, shakes: number, caught: boolean, crit: boolean): void {
    const d = this.disp[1];
    const c = this.capsule;
    const sx = 120;
    const sy = 250;
    // 敵の絵の中心に当たり、足場に落ちる（絵の大きさで高さが変わる）
    const { x: tx, y: ty } = this.center(1);
    const groundY = ENEMY.y - 12;
    this.queue(
      this.call(() => { c.item = item; c.visible = true; c.x = sx; c.y = sy; this.game.audio.sfx('ballThrow'); }),
      this.tween(26, (p) => {
        c.x = sx + (tx - sx) * p;
        c.y = sy + (ty - sy) * p - Math.sin(p * Math.PI) * 120;
        c.rot = p * Math.PI * 4;
      }),
    );
    if (crit) {
      this.queue(this.call(() => { this.game.audio.sfx('shine'); this.burst(1, '#f8f0a0', 'star', 12, tx, ty); }), this.tween(24, (p) => { c.rot = p * Math.PI * 6; }));
    }
    this.queue(
      this.call(() => { this.game.audio.sfx('ballOpen'); d.white = 1; this.burst(1, '#ffffff', 'dot', 16, tx, ty); }),
      this.tween(12, (p) => { d.scale = 1 - 0.95 * p; d.offY = (ty - ENEMY.y) * p; }),  // カプセルの位置へ吸いこまれる
      this.call(() => { d.visible = false; d.offY = 0; }),
      this.wait(8),
      this.tween(12, (p) => { c.y = ty + (groundY - ty) * p * p; c.rot = 0; }),
      this.call(() => this.game.audio.sfx('thud')),
      this.tween(8, (p) => { c.y = groundY - Math.sin(p * Math.PI) * 10; }),
      this.wait(16),
    );
    for (let i = 0; i < shakes; i++) {
      this.queue(
        this.call(() => this.game.audio.sfx('ballShake')),
        this.tween(18, (p) => { c.rot = Math.sin(p * Math.PI * 2) * 0.45; c.x = tx + Math.sin(p * Math.PI * 2) * 3; }),
        this.wait(20),
      );
    }
    if (caught) {
      this.queue(
        this.call(() => { this.game.audio.sfx('ballClick'); this.burst(1, '#f8e070', 'star', 10, tx, groundY - 8); }),
        this.wait(24),
        this.call(() => { void this.game.audio.jingle('catch', false); }),
        this.wait(10),
      );
    } else {
      this.queue(
        this.call(() => {
          c.visible = false;
          this.game.audio.sfx('ballOpen');
          this.burst(1, '#ffffff', 'dot', 16, tx, groundY - 8);
          d.visible = true;
          d.white = 1;
          d.scale = 0.05;
        }),
        this.tween(12, (p) => { d.scale = 0.05 + 0.95 * p; }),
        this.tween(8, (p) => { d.white = 1 - p; }),
        this.call(() => { if (d.snap) void playCry(this.game, d.snap.species); }),
      );
    }
  }

  /** その 表示の 番号の モンスターの絵（いま出ている種族。正面・背面・強い個体用の大きい正面） */
  private monImg(p: number): Img | null {
    const snap = this.disp[p].snap;
    if (!snap) return null;
    const view = sideOf(p) === 0 ? 'back' : this.setup.symbol || this.setup.legend ? 'front_big' : 'front';
    return monsterSprite(snap.species, view, snap.shiny);
  }

  /** 立つ 位置（絵の下端の中央。味方は メッセージ欄の 上はし） */
  private anchor(p: number): { x: number; y: number } {
    if (!this.double) return sideOf(p) === 1 ? ENEMY : ALLY;
    return sideOf(p) === 1 ? D_ENEMY[slotOf(p)] : D_ALLY[slotOf(p)];
  }

  /** 絵の下端の中央（足元）。味方は大きさに応じて下の方がメッセージ欄に隠れる */
  private monBase(p: number, img: Img): { x: number; y: number } {
    const a = this.anchor(p);
    return sideOf(p) === 1 ? a : { x: a.x, y: a.y + Math.round(img.height * ALLY_HIDE) };
  }

  /**
   * モンスターの見える部分の四角（休んでいるときの位置。ゆれ・技の動き・出し入れの拡大縮小は含めない）。
   * 味方はメッセージ欄に隠れた下の方を除く。技の演出は これと center() を基準にする。
   */
  monRect(side: Side, slot = 0): { x: number; y: number; w: number; h: number } {
    const p = posOf(side, slot);
    const img = this.monImg(p);
    if (!img) {
      // まだ出ていない: ふつうの大きさ（M）の目安
      const base = this.anchor(p);
      return { x: base.x - 60, y: base.y - 130, w: 120, h: 126 };
    }
    const base = this.monBase(p, img);
    const b = spriteBounds(img);
    const x = Math.round(base.x - img.width / 2) + b.x;
    const y = base.y - img.height + b.y;
    const bottom = side === 0 ? Math.min(y + b.h, MSG_BOX.y) : y + b.h;
    return { x, y, w: b.w, h: Math.max(1, bottom - y) };
  }

  /** モンスターの見える部分の中心（技の演出・カプセル・光の粒の基準） */
  center(side: Side, slot = 0): { x: number; y: number } {
    const r = this.monRect(side, slot);
    return { x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2) };
  }

  /** p は 表示の 番号 */
  private burst(p: number, color: string, shape: Particle['shape'], n: number, cx?: number, cy?: number): void {
    const c = cx !== undefined && cy !== undefined ? { x: cx, y: cy } : this.center(sideOf(p), slotOf(p));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const v = 1.5 + Math.random() * 2.5;
      this.particles.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 22, max: 22, color, size: shape === 'ring' ? 3 : 4, shape });
    }
  }

  // ------------------------------------------------------------ 次の入力
  private next(): void {
    const b = this.b;
    switch (b.phase) {
      case 'action':
        if (this.double) { this.beginChoices(); return; }
        if (b.isForced(0)) { this.submit({ kind: 'move', slot: 0 }); return; }
        this.openCommand();
        return;
      case 'switch':
        this.chooseSwitch(false);
        return;
      case 'pivot':
        this.chooseSwitch(true);
        return;
      case 'shift':
        this.askShift();
        return;
      case 'end':
        this.finish();
        return;
    }
  }

  private submit(a: Action): void {
    this.play(this.b.submit(a));
  }

  // ---- ダブル: 味方 1 体ずつ 行動を えらぶ
  /** その 場所の 味方が 行動を えらぶか（いない・たおれた・ため技などで きまっている ときは えらばない） */
  private needsChoice(slot: number): boolean {
    const c = this.b.sides[0].slots[slot];
    return !!c && !isFainted(c.mon) && !this.b.isForced(0, slot);
  }

  private beginChoices(): void {
    this.picks = [null, null];
    this.aim = null;
    const first = [0, 1].find((s) => this.needsChoice(s));
    if (first === undefined) { this.submitPicks(); return; }
    this.chooser = first;
    this.openCommand();
  }

  /** ひとつ前に えらんだ 味方（いなければ -1） */
  private prevChooser(): number {
    if (!this.double) return -1;
    for (let s = this.chooser - 1; s >= 0; s--) if (this.needsChoice(s)) return s;
    return -1;
  }

  /** 行動を きめる（シングルは すぐ ターンを 進める。ダブルは つぎの 味方へ、2 体 そろったら 進める） */
  private commit(a: Action): void {
    if (!this.double) { this.submit(a); return; }
    this.picks[this.chooser] = a;
    this.aim = null;
    for (let s = this.chooser + 1; s < 2; s++) {
      if (this.needsChoice(s)) { this.chooser = s; this.openCommand(); return; }
    }
    this.submitPicks();
  }

  private submitPicks(): void {
    this.mode = 'steps';
    this.play(this.b.submit(this.picks));
  }

  /** 2 体目で B: 1 体目の えらびなおし（つかう つもりだった 道具は バッグに もどす） */
  private undoChoice(): boolean {
    const pv = this.prevChooser();
    if (pv < 0) return false;
    const a = this.picks[pv];
    if (a && (a.kind === 'item' || a.kind === 'ball')) addItem(this.game.save, a.item, 1);
    this.picks[pv] = null;
    this.chooser = pv;
    this.game.audio.sfx('cancel');
    this.openCommand();
    return true;
  }

  /** いま 行動を えらんでいる 味方（シングルは 場の 味方） */
  private chooserMon(): Combatant {
    return this.double ? this.b.sides[0].slots[this.chooser] ?? this.b.player : this.b.player;
  }

  /** いま 行動を えらんでいる 味方の 表示の 番号 */
  private get chooserPos(): number {
    return this.double ? posOf(0, this.chooser) : 0;
  }

  private openCommand(): void {
    this.mode = 'command';
    this.aim = null;
    this.hud.sync(this.b);
    this.hud.info = null;
    this.hud.detail = null;
    this.peekTouch = false;
    this.msg.show(`${this.disp[this.chooserPos].name}は どうする？`, true);
  }

  private chooseSwitch(pivot: boolean): void {
    this.mode = 'wait';
    const b = this.b;
    const save = this.game.save;
    this.game.scenes.push(new PartyScene(this.game, {
      mode: 'battle',
      prompt: pivot ? 'こうたいする モンスターを えらんでください' : 'つぎの モンスターを えらんでください',
      active: (this.double ? b.sides[0].slots[b.switchSlot]?.index : b.player?.index) ?? -1,
      skip: this.double ? b.onField(0) : undefined,
      canCancel: false,
      check: (i) => {
        const m = save.party[i];
        if (!m) return 'えらべません';
        if (isFainted(m)) return `${displayName(m)}は たたかえる じょうたいでは ない！`;
        if (!b.canSwitchTo(i)) return `${displayName(m)}は もう でている！`;
        return null;
      },
      onPick: (i) => {
        if (i < 0 || !b.canSwitchTo(i)) { this.chooseSwitch(pivot); return; }
        this.play(b.submitSwitch(i));
      },
    }));
  }

  private askShift(): void {
    this.mode = 'wait';
    const b = this.b;
    const save = this.game.save;
    this.game.scenes.push(new ChoiceScene(this.game, `${save.name}も モンスターを いれかえますか？`, ['いれかえる', 'そのまま'], (c) => {
      if (c !== 0) { this.play(b.submitShift(null)); return; }
      this.game.scenes.push(new PartyScene(this.game, {
        mode: 'battle',
        prompt: 'いれかえる モンスターを えらんでください',
        active: b.player.index,
        check: (i) => {
          const m = save.party[i];
          if (!m || isFainted(m)) return m ? `${displayName(m)}は たたかえる じょうたいでは ない！` : 'えらべません';
          if (!b.canSwitchTo(i)) return `${displayName(m)}は もう でている！`;
          return null;
        },
        onPick: (i) => this.play(b.submitShift(i >= 0 ? i : null)),
      }));
    }, false));
  }

  // ------------------------------------------------------------ 終わり
  private finish(): void {
    if (this.done) return;
    this.done = true;
    this.mode = 'steps';
    const r = this.b.result ?? 'run';
    const save = this.game.save;
    if (r === 'run') this.game.audio.sfx('run');
    if (r === 'caught' && this.b.caughtMon) {
      const m = this.b.caughtMon;
      const sp = speciesOf(m);
      const isNew = !save.caught.includes(m.species);
      if (isNew && hasItem(save, 'dex')) this.queue(this.say(`${sp.name}の データが あたらしく\nずかんに とうろくされた！`, 60));
      this.queue(this.sceneStep((done) => new ChoiceScene(this.game, `つかまえた ${sp.name}に\nニックネームを つけますか？`, ['はい', 'いいえ'], (c) => {
        if (c !== 0) { done(); return; }
        this.game.scenes.push(new NameInputScene(this.game, `${sp.name}の ニックネームは？`, sp.name, 6, (name) => {
          if (name && name !== sp.name) m.nickname = name;
          done();
        }));
      }, false)));
      this.queue(this.call(() => {
        m.status = m.status === 'tox' ? 'psn' : m.status;
        const where = giveMonster(save, m);
        if (where?.where === 'box') this.queue(this.say(`${displayName(m)}は ボックス ${(where.box ?? 0) + 1}に おくられた！`, 70));
        this.queue(this.call(() => this.closeOut(r)));
      }));
      return;
    }
    this.queue(this.wait(20), this.call(() => this.closeOut(r)));
  }

  private closeOut(r: BattleResult): void {
    this.queue(
      this.call(() => { this.game.audio.stopJingle(0.4); this.game.audio.stopBgm(0.4); }),
      () => { this.fade = Math.min(1, this.fade + 0.05); return this.fade >= 1; },
      this.call(() => {
        this.game.scenes.pop();
        void this.evolveAfter(r).then(() => this.onEnd(r));
      }),
    );
  }

  /** 戦闘のあとで進化を確かめる（レベルが上がった仲間だけ） */
  private async evolveAfter(r: BattleResult): Promise<void> {
    if (r === 'lose') return;
    const save = this.game.save;
    for (const m of [...save.party]) {
      if (!this.b.leveled.has(m.uid) || isFainted(m)) continue;
      const to = evolutionTarget(m, { level: true });
      if (!to) continue;
      await new Promise<void>((res) => this.game.scenes.push(new EvolutionScene(this.game, m, to, () => res())));
    }
  }

  // ------------------------------------------------------------ 入力
  update(): void {
    this.t++;
    for (const d of this.disp) if (d.flash > 0) d.flash--;
    this.fx.update(this.mode === 'command' || this.mode === 'moves' || this.mode === 'target');
    this.particles = this.particles.filter((p) => {
      p.x += p.vx; p.y += p.vy; p.life--;
      if (p.shape !== 'arrow') { p.vx *= 0.94; p.vy *= 0.94; }
      return p.life > 0;
    });
    if (this.mode === 'command') return this.updateCommand();
    if (this.mode === 'moves') return this.updateMoves();
    if (this.mode === 'target') return this.updateTarget();
    if (this.mode === 'wait') return;
    const s = this.steps[0];
    if (s && s()) this.steps.shift();
  }

  private cmdRect(i: number): Rect {
    return { x: CMD_BOX.x + 4 + (i % 2) * 129, y: CMD_BOX.y + 4 + Math.floor(i / 2) * 34, w: 125, h: 32 };
  }

  private moveRect(i: number): Rect {
    return { x: MSG_BOX.x + 4 + (i % 2) * 313, y: MSG_BOX.y + 4 + Math.floor(i / 2) * 34, w: 309, h: 32 };
  }

  /** あいて・みかたの すがたと HP の窓（タップで ようすの窓） */
  private touchTargets(): void {
    const hits = this.game.hits;
    const open = (p: number) => () => {
      if (!this.disp[p].info || !this.combatantAt(p)) return;
      this.hud.info = p;
      this.game.audio.sfx('cursor');
    };
    if (this.double) {
      // 手前に 描く ものほど あとに（あとから 登録した 方が 上）
      for (const p of DRAW_ORDER) if (this.disp[p].info) hits.add(`bt:mon:${p}`, this.tapRect(p), { tap: open(p), highlight: false });
      for (const p of INFO_ORDER) if (this.disp[p].info) hits.add(`bt:box:${p}`, dBox(sideOf(p), slotOf(p)), { tap: open(p) });
      return;
    }
    hits.add('bt:foe-mon', { x: ENEMY.x - 80, y: ENEMY.y - 150, w: 160, h: 150 }, { tap: open(1), highlight: false });
    hits.add('bt:ally-mon', { x: ALLY.x - 80, y: ALLY.y - 140, w: 160, h: 140 }, { tap: open(0), highlight: false });
    hits.add('bt:foe-box', ENEMY_BOX, { tap: open(1) });
    hits.add('bt:ally-box', ALLY_BOX, { tap: open(0) });
  }

  /**
   * ようすの窓（コマンドで select、または すがたを タップで開く）。開いているあいだは ほかの入力を止める。
   * 左右で あいて・みかたを かえ、a・b・select・どこかを タップで閉じる。
   */
  private updateInfo(): boolean {
    const inp = this.game.input;
    if (this.hud.info === null) {
      const first = this.double ? INFO_ORDER.find((p) => sideOf(p) === 1 && this.disp[p].info && this.combatantAt(p)) : 1;
      if (this.mode !== 'command' || !inp.pressed('select') || first === undefined || !this.disp[first].info) return false;
      this.hud.info = first;
      this.game.audio.sfx('cursor');
      return true;
    }
    if (inp.pressed('left') || inp.pressed('right')) {
      // あいて → みかたの 順に めぐる（シングルは あいて ⇔ みかた）
      const list = INFO_ORDER.filter((p) => this.disp[p].info && this.combatantAt(p));
      const i = list.indexOf(this.hud.info);
      const nx = list[(i + (inp.pressed('right') ? 1 : list.length - 1)) % list.length];
      if (list.length > 1 && nx !== undefined && nx !== this.hud.info) { this.hud.info = nx; this.game.audio.sfx('cursor'); }
    }
    let close = inp.pressed('a') || inp.pressed('b') || inp.pressed('select');
    this.game.hits.add('bt:info-close', { x: 0, y: 0, w: W, h: H }, { tap: () => { close = true; }, highlight: false });
    this.game.hits.dispatch(inp);
    if (close) { this.hud.info = null; this.game.audio.sfx('cancel'); }
    return true;
  }

  private updateCommand(): void {
    const inp = this.game.input;
    this.msg.update();
    if (this.updateInfo()) return;
    const prev = this.cursor;
    if (inp.repeat('right') && this.cursor % 2 === 0) this.cursor++;
    if (inp.repeat('left') && this.cursor % 2 === 1) this.cursor--;
    if (inp.repeat('down') && this.cursor < 2) this.cursor += 2;
    if (inp.repeat('up') && this.cursor >= 2) this.cursor -= 2;
    if (prev !== this.cursor) this.game.audio.sfx('cursor');
    let chosen = inp.pressed('a') ? this.cursor : -1;
    // ダブルの 2 体目: B・もどるで 1 体目へ
    const canBack = this.prevChooser() >= 0;
    let back = canBack && inp.pressed('b');
    this.touchTargets();
    for (let i = 0; i < 4; i++) this.game.hits.add(`bt:cmd:${i}`, this.cmdRect(i), { tap: () => { this.cursor = i; chosen = i; } });
    if (canBack) this.game.hits.add('bt:back', BACK_BTN, { tap: () => { back = true; } });
    this.game.hits.dispatch(inp);
    if (back && this.undoChoice()) return;
    if (chosen < 0) return;
    this.game.audio.sfx('confirm');
    const b = this.b;
    const save = this.game.save;
    const me = this.chooserMon();
    switch (chosen) {
      case 0:
        if (b.mustStruggle(me)) { this.mode = 'steps'; this.commit({ kind: 'move', slot: -1 }); return; }
        this.mode = 'moves';
        if (this.moveCursor >= me.mon.moves.length) this.moveCursor = 0;
        return;
      case 1:
        const itemBlock = this.setup.facility ? 'この しょうぶでは どうぐは つかえない！' : b.itemBlockReason;
        if (itemBlock) {
          this.mode = 'steps';
          this.queue(this.say(itemBlock), this.call(() => this.openCommand()));
          return;
        }
        this.mode = 'wait';
        this.game.scenes.push(new BagScene(this.game, {
          mode: 'battle',
          battle: { wild: b.isWild, active: me.index },
          onPick: (p: BagPick | null) => this.useBag(p),
        }));
        return;
      case 2:
        this.mode = 'wait';
        this.game.scenes.push(new PartyScene(this.game, {
          mode: 'battle',
          prompt: 'どの モンスターと いれかえる？',
          active: me.index,
          skip: this.double ? [...b.onField(0), ...this.picks.flatMap((a) => (a?.kind === 'switch' ? [a.to] : []))] : undefined,
          check: (i) => {
            const m = save.party[i];
            if (!m) return 'えらべません';
            if (this.double ? b.onField(0).includes(i) : i === b.player.index) return `${displayName(m)}は もう でている！`;
            if (isFainted(m)) return `${displayName(m)}は たたかえる じょうたいでは ない！`;
            if (this.switchPicked(i)) return `${displayName(m)}は もう えらばれている！`;
            return null;
          },
          onPick: (i) => {
            if (i < 0 || !b.canSwitchTo(i) || this.switchPicked(i)) { this.openCommand(); return; }
            this.commit({ kind: 'switch', to: i });
          },
        }));
        return;
      case 3:
        if (!b.canRun()) {
          this.mode = 'steps';
          this.queue(this.say(b.isWild ? 'にげられない！' : 'だめだ！ トレーナーとの しょうぶから\nにげる ことは できない！'), this.call(() => this.openCommand()));
          return;
        }
        this.mode = 'steps';
        this.submit({ kind: 'run' });
    }
  }

  /** ダブル: もう 1 体が その 手持ちとの 入れかえを えらんでいる */
  private switchPicked(i: number): boolean {
    return this.double && this.picks.some((a, s) => s !== this.chooser && a?.kind === 'switch' && a.to === i);
  }

  private useBag(p: BagPick | null): void {
    if (!p) { this.openCommand(); return; }
    const it = ITEMS[p.item];
    if (!it) { this.openCommand(); return; }
    removeItem(this.game.save, p.item, 1);
    if (it.pocket === 'balls') this.commit({ kind: 'ball', item: p.item });
    else this.commit({ kind: 'item', item: p.item, target: p.target, moveSlot: p.moveSlot });
  }

  private updateMoves(): void {
    const inp = this.game.input;
    const b = this.b;
    const me = this.chooserMon();
    const n = me.mon.moves.length;
    if (this.updateInfo()) return;
    // タッチの長押しで出した くわしい窓は、指を はなしたら閉じる
    if (this.peekTouch && !inp.pointer.down) { this.peekTouch = false; this.hud.detail = null; }
    const prev = this.moveCursor;
    if (inp.repeat('right') && this.moveCursor % 2 === 0 && this.moveCursor + 1 < n) this.moveCursor++;
    if (inp.repeat('left') && this.moveCursor % 2 === 1) this.moveCursor--;
    if (inp.repeat('down') && this.moveCursor + 2 < n) this.moveCursor += 2;
    if (inp.repeat('up') && this.moveCursor >= 2) this.moveCursor -= 2;
    if (prev !== this.moveCursor) {
      this.game.audio.sfx('cursor');
      if (this.hud.detail !== null && !this.peekTouch) this.hud.detail = this.moveCursor;
    }
    // select で くわしい窓の 開け閉め（キーボード）
    if (inp.pressed('select')) {
      this.hud.detail = this.hud.detail === null ? this.moveCursor : null;
      this.peekTouch = false;
      this.game.audio.sfx('cursor');
      return;
    }
    if (inp.pressed('b') && this.hud.detail !== null) { this.hud.detail = null; this.peekTouch = false; this.game.audio.sfx('cancel'); return; }
    let back = inp.pressed('b');
    let chosen = inp.pressed('a') ? this.moveCursor : -1;
    const hits = this.game.hits;
    this.touchTargets();
    hits.add('bt:back', BACK_BTN, { tap: () => { back = true; } });
    for (let i = 0; i < n; i++) {
      hits.add(`bt:move:${i}`, this.moveRect(i), {
        tap: () => { chosen = i; this.moveCursor = i; },
        long: () => {
          this.moveCursor = i;
          this.hud.detail = i;
          this.peekTouch = true;
          peekLearned = true;
          this.game.audio.sfx('cursor');
        },
      });
    }
    hits.dispatch(inp);
    if (back) { this.game.audio.sfx('cancel'); this.openCommand(); return; }
    if (chosen >= 0) this.hud.detail = null;
    if (chosen < 0) return;
    const usable = b.usableMovesOf(me);
    const slot = me.mon.moves[chosen];
    if (!usable[chosen]) {
      this.game.audio.sfx('bump');
      this.mode = 'steps';
      this.queue(this.say(slot && slot.pp <= 0 ? 'わざの PPが のこっていない！' : 'その わざは いま だせない！'), this.call(() => { this.mode = 'moves'; }));
      return;
    }
    this.game.audio.sfx('confirm');
    if (this.double) { this.chooseTarget(me, chosen); return; }
    this.submit({ kind: 'move', slot: chosen });
  }

  // ---- ダブル: ねらいを えらぶ
  /**
   * 相手 1 体の技（相手が 2 体）・だれでもの技は ねらいを えらぶ。まとめて あたる技は あたる 全員を 光らせて たしかめる。
   * それ以外（自分・味方・場の技、相手が 1 体だけ）は すぐ きめる。
   */
  private chooseTarget(me: Combatant, slot: number): void {
    const mv = MOVES[me.mon.moves[slot]?.id ?? ''];
    if (!mv) { this.commit({ kind: 'move', slot }); return; }
    const o = this.b.targetOptions(me, mv);
    const spread = isSpread(targetOf(mv)) && o.targets.length > 1;
    if (!o.pick && !spread) { this.commit({ kind: 'move', slot }); return; }
    // 画面の 左から（キーの 左右で うごく 順）
    const targets = [...o.targets].sort((a, b) => this.center(a.side, a.slot).x - this.center(b.side, b.slot).x);
    // はじめは 正面の 相手（いなければ 左の 相手）
    let cursor = targets.findIndex((t) => t.side === 1 && t.slot === this.chooser);
    if (cursor < 0) cursor = Math.max(0, targets.findIndex((t) => t.side === 1));
    this.aim = { slot, targets, pick: o.pick, cursor };
    this.mode = 'target';
    const ally = o.targets.some((t) => t.side === 0);
    this.msg.show(o.pick ? `${mv.name}を だれに つかう？` : ally ? `${mv.name}は みかたにも あたる！` : `${mv.name}は あいて 2ひきに あたる！`, true);
  }

  private updateTarget(): void {
    const inp = this.game.input;
    const a = this.aim;
    if (!a) { this.mode = 'moves'; return; }
    this.msg.update();
    const n = a.targets.length;
    if (a.pick) {
      const prev = a.cursor;
      if (inp.repeat('right')) a.cursor = (a.cursor + 1) % n;
      if (inp.repeat('left')) a.cursor = (a.cursor + n - 1) % n;
      // 上は 相手、下は 味方
      for (const [key, side] of [['up', 1], ['down', 0]] as const) {
        if (!inp.repeat(key) || a.targets[a.cursor].side === side) continue;
        const j = a.targets.findIndex((t) => t.side === side);
        if (j >= 0) a.cursor = j;
      }
      if (prev !== a.cursor) this.game.audio.sfx('cursor');
    }
    let chosen = inp.pressed('a') ? a.cursor : -1;
    let back = inp.pressed('b');
    const hits = this.game.hits;
    hits.add('bt:back', BACK_BTN, { tap: () => { back = true; } });
    // すがた（手前に 描く ものほど あと）と HP の 窓を タップ
    const order = DRAW_ORDER.map((p) => a.targets.findIndex((t) => posOf(t.side, t.slot) === p)).filter((i) => i >= 0);
    for (const i of order) {
      const t = a.targets[i];
      const pick = (): void => { a.cursor = i; chosen = i; };
      hits.add(`bt:tgt:${i}`, this.tapRect(posOf(t.side, t.slot)), { tap: pick, highlight: false });
      hits.add(`bt:tgtbox:${i}`, dBox(t.side, t.slot), { tap: pick });
    }
    hits.dispatch(inp);
    if (back) { this.game.audio.sfx('cancel'); this.aim = null; this.mode = 'moves'; return; }
    if (chosen < 0) return;
    this.game.audio.sfx('confirm');
    const t = a.targets[chosen];
    this.commit(a.pick ? { kind: 'move', slot: a.slot, aim: { side: t.side, slot: t.slot } } : { kind: 'move', slot: a.slot });
  }

  /** すがたを タップする 的（見える 部分。味方は メッセージ欄の 上まで） */
  private tapRect(p: number): Rect {
    const r = this.monRect(sideOf(p), slotOf(p));
    const pad = 6;
    return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: Math.min(r.h + pad * 2, MSG_BOX.y - (r.y - pad)) };
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    this.fx.camera(ctx);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(battleBackground(this.setup.symbol || this.setup.legend ? this.setup.bg : this.setup.bg), 0, 0, W, H);
    if (this.setup.symbol || this.setup.legend) {
      ctx.fillStyle = 'rgba(40,20,80,0.18)';
      ctx.fillRect(0, 0, W, H);
    }
    if (this.double) {
      // 1 体ずつの 足場（奥から）
      for (const p of DRAW_ORDER) {
        const a = this.anchor(p);
        if (sideOf(p) === 1) drawPlatform(ctx, this.setup.bg, a.x, a.y - 4, D_ENEMY_RX);
        else drawPlatform(ctx, this.setup.bg, a.x, a.y + 4, D_ALLY_RX);
      }
    } else {
      drawPlatform(ctx, this.setup.bg, ENEMY_PLAT.x, ENEMY_PLAT.y, ENEMY_PLAT.rx);
      drawPlatform(ctx, this.setup.bg, ALLY_PLAT.x, ALLY_PLAT.y, ALLY_PLAT.rx);
    }
    this.fx.drawGround(ctx);
    this.drawTrainers(ctx);
    if (this.double) {
      this.drawMon(ctx, 3);
      this.drawMon(ctx, 1);
      this.drawCapsule(ctx);
      this.drawMon(ctx, 2);
      this.drawMon(ctx, 0);
    } else {
      this.drawMon(ctx, 1);
      this.drawCapsule(ctx);
      this.drawMon(ctx, 0);
    }
    this.drawParticles(ctx);
    this.fx.drawFront(ctx);
    ctx.restore();
    this.fx.drawOverlay(ctx);

    if (this.double) this.drawSlotBoxes(ctx);
    else {
      if (this.disp[1].info) this.drawEnemyInfo(ctx);
      if (this.disp[0].info) this.drawAllyInfo(ctx);
    }
    if (this.bars === 0) this.drawHud(ctx);
    if (this.mode === 'target') this.drawTargets(ctx);
    if (this.mode === 'moves') this.drawMoves(ctx);
    else {
      this.msg.render(ctx);
      if (this.mode === 'command') this.drawCommand(ctx);
      if (this.mode === 'target') drawColorButton(ctx, this.game.font, 'もどる', BACK_BTN, '#707890', false);
    }
    this.drawPopups(ctx);
    if (this.levelWin) this.drawLevelWin(ctx);
    if (this.bars > 0) {
      const hb = Math.round((H / 2) * this.bars);
      ctx.fillStyle = '#101018';
      ctx.fillRect(0, 0, W, hb);
      ctx.fillRect(0, H - hb, W, hb);
    }
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(16,16,24,${this.fade})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  private drawTrainers(ctx: CanvasRenderingContext2D): void {
    const tr = this.setup.trainer;
    if (this.showTrainer.enemy && tr && this.double && tr.sprite2) {
      // 2 人組（ダブル）: 2 体の 立つ 所に 1 人ずつ
      [tr.sprite, tr.sprite2].forEach((sp, k) => {
        const img = trainerSprite(sp);
        const a = D_ENEMY[k];
        ctx.drawImage(img, Math.round(a.x - img.width / 2 + this.trainerOff.enemy), Math.round(a.y - img.height + 4));
      });
    } else if (this.showTrainer.enemy && tr) {
      const img = trainerSprite(tr.sprite);
      ctx.drawImage(img, Math.round(ENEMY.x - img.width / 2 + this.trainerOff.enemy), Math.round(ENEMY.y - img.height + 4));
    }
    if (this.showTrainer.player) {
      const img = trainerSprite('player_back');
      ctx.drawImage(img, Math.round(ALLY.x - img.width / 2 + this.trainerOff.player - 20), Math.round(ALLY_PLAT.y + 22 - img.height));
    }
  }

  /** p は 表示の 番号 */
  private drawMon(ctx: CanvasRenderingContext2D, p: number): void {
    const d = this.disp[p];
    if (!d.visible || !d.snap) return;
    const img = this.monImg(p)!;
    this.fx.drawMon(ctx, p, img, this.monBase(p, img), d);
  }

  private drawCapsule(ctx: CanvasRenderingContext2D): void {
    const c = this.capsule;
    if (!c.visible) return;
    drawCapsuleIcon(ctx, c.x, c.y, 8, c.item, c.rot);
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const a = p.life / p.max;
      ctx.globalAlpha = Math.min(1, a * 1.4);
      ctx.fillStyle = p.color;
      const s = p.size;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      if (p.shape === 'star') {
        ctx.fillRect(x - s, y, s * 2 + 1, 1);
        ctx.fillRect(x, y - s, 1, s * 2 + 1);
        ctx.fillRect(x - 1, y - 1, 3, 3);
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, (1 - a) * 18 + 2, 0, Math.PI * 2); ctx.stroke();
      } else if (p.shape === 'arrow') {
        const up = p.vy < 0;
        for (let i = 0; i < 5; i++) ctx.fillRect(x - i, y + (up ? i : -i), i * 2 + 1, 1);
        ctx.fillRect(x - 1, up ? y + 5 : y - 11, 3, 7);
      } else {
        ctx.fillRect(x - (s >> 1), y - (s >> 1), s, s);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number): void {
    ctx.fillStyle = '#383848';
    ctx.fillRect(x - 1, y - 1, w + 2, 10);
    ctx.fillStyle = '#f0f0e8';
    ctx.fillRect(x, y, w, 8);
    const r = Math.max(0, Math.min(1, ratio));
    const fill = Math.round(w * r);
    ctx.fillStyle = r > 0.5 ? '#40c060' : r > 0.2 ? '#f0c030' : '#f05038';
    ctx.fillRect(x, y, fill, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x, y, fill, 2);
  }

  private drawStatus(ctx: CanvasRenderingContext2D, st: MajorStatus | null, x: number, y: number): void {
    if (!st) return;
    const [label, color] = STATUS_LABEL[st];
    const f = this.game.font;
    const w = f.measure(label) + 10;
    ctx.fillStyle = '#303040';
    ctx.fillRect(x - 1, y - 1, w + 2, 20);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, 18);
    f.draw(ctx, label, x + 5, y + 1, '#ffffff');
  }

  private drawTypeBadges(ctx: CanvasRenderingContext2D, types: readonly TypeId[], x: number, y: number): void {
    types.forEach((t, i) => {
      const px = x + i * 22;
      ctx.fillStyle = '#383848';
      ctx.fillRect(px, y, 18, 12);
      ctx.fillStyle = TYPE_COLORS[t] ?? '#888';
      ctx.fillRect(px + 1, y + 1, 16, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(px + 2, y + 2, 14, 3);
    });
  }

  private drawEnemyInfo(ctx: CanvasRenderingContext2D): void {
    const d = this.disp[1];
    const { x, y, w, h } = ENEMY_BOX;
    drawWindow(ctx, x, y, w, h);
    const f = this.game.font;
    f.draw(ctx, d.name, x + 16, y + 9, UI.text, UI.shadow);
    f.drawRight(ctx, `Lv${d.level}`, x + w - 16, y + 9, UI.text, UI.shadow);
    const sp = d.snap ? speciesOf({ species: d.snap.species } as Monster) : null;
    let bx = x + 24 + f.measure(d.name);
    if (this.setup.kind === 'wild' && d.snap && this.game.save.caught.includes(d.snap.species)) {
      drawCapsuleIcon(ctx, bx + 6, y + 18, 5, 'capsule', 0);
      bx += 16;
    }
    if (sp) this.drawTypeBadges(ctx, sp.types, bx, y + 13);
    f.draw(ctx, 'HP', x + 16, y + 30, '#d86020', UI.shadow);
    this.drawBar(ctx, x + 44, y + 36, w - 60, d.shownHp / d.maxHp);
    this.drawStatus(ctx, d.status, x + w - 84, y + h - 2);
    if (this.setup.kind === 'trainer') {
      // 相手の残りの数（カプセルの列）
      this.setup.enemy.forEach((m, i) => {
        const cx = x + 20 + i * 16;
        const cy = y + h + 9;
        if (isFainted(m) && !(d.visible && d.index === i)) {
          ctx.fillStyle = '#585868';
          ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
        } else drawCapsuleIcon(ctx, cx, cy, 5, 'capsule', 0);
      });
    }
  }

  private drawAllyInfo(ctx: CanvasRenderingContext2D): void {
    const d = this.disp[0];
    const { x, y, w, h } = ALLY_BOX;
    drawWindow(ctx, x, y, w, h);
    const f = this.game.font;
    f.draw(ctx, d.name, x + 16, y + 9, UI.text, UI.shadow);
    f.drawRight(ctx, `Lv${d.level}`, x + w - 16, y + 9, UI.text, UI.shadow);
    f.draw(ctx, 'HP', x + 16, y + 30, '#d86020', UI.shadow);
    this.drawBar(ctx, x + 44, y + 36, w - 60, d.shownHp / d.maxHp);
    f.drawRight(ctx, `${Math.ceil(d.shownHp)}/${d.maxHp}`, x + w - 16, y + 48, UI.text, UI.shadow);
    this.drawStatus(ctx, d.status, x + 16, y + 49);
    // 経験値
    const ex = x + 44;
    const ew = w - 60;
    ctx.fillStyle = '#383848';
    ctx.fillRect(ex - 1, y + h - 15, ew + 2, 6);
    ctx.fillStyle = '#e0e0d8';
    ctx.fillRect(ex, y + h - 14, ew, 4);
    ctx.fillStyle = '#48a8f0';
    ctx.fillRect(ex, y + h - 14, Math.round(ew * Math.max(0, Math.min(1, d.shownExp))), 4);
    f.draw(ctx, 'EXP', x + 12, y + h - 22, '#4888c8');
  }

  private drawCommand(ctx: CanvasRenderingContext2D): void {
    drawWindow(ctx, CMD_BOX.x, CMD_BOX.y, CMD_BOX.w, CMD_BOX.h);
    CMD.forEach((c, i) => {
      const dim = i === 3 && !this.b.canRun();
      drawColorButton(ctx, this.game.font, c, this.cmdRect(i), CMD_COLORS[i], i === this.cursor, dim);
    });
    // ダブルの 2 体目: 1 体目に もどる
    if (this.prevChooser() >= 0) drawColorButton(ctx, this.game.font, 'もどる', BACK_BTN, '#707890', false);
  }

  /** わざの こうかの札を出すか（設定が「だす」で、たたかう前から ずかんで 見たことのある あいて。p は 表示の 番号） */
  private showEffect(p = 1): boolean {
    const sp = this.disp[p].snap?.species;
    return this.game.save.settings.typeHints !== false && !!sp && this.known.has(sp);
  }

  /** わざの ボタンの こうかの札（ダブルは 場の 相手 みんなに おなじ ときだけ。ちがえば ねらいを えらぶ ときに 出す） */
  private moveChip(type: TypeId): Chip | null {
    if (!this.double) return this.showEffect() ? effectChip(effectiveness(type, this.b.enemy.types)) : null;
    const foes = [1, 3].filter((p) => this.disp[p].info && this.combatantAt(p));
    if (!foes.length || !foes.every((p) => this.showEffect(p))) return null;
    const effs = foes.map((p) => effectiveness(type, this.combatantAt(p)!.types));
    return effs.every((e) => e === effs[0]) ? effectChip(effs[0]) : null;
  }

  private drawMoves(ctx: CanvasRenderingContext2D): void {
    const b = MSG_BOX;
    const f = this.game.font;
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    // もどるボタン（タップ用）
    drawColorButton(ctx, f, 'もどる', BACK_BTN, '#707890', false);
    if (!peekLearned && this.hud.detail === null) {
      drawChip(ctx, f, { text: 'わざを ながおしで せつめい', color: '#485070' }, BACK_BTN.x + BACK_BTN.w + 6, BACK_BTN.y + 6);
    }
    const c = this.chooserMon();
    const usable = this.b.usableMovesOf(c);
    for (let i = 0; i < 4; i++) {
      const s = c.mon.moves[i];
      const mv = s ? MOVES[s.id] : undefined;
      const type = mv ? this.b.moveType(c, mv) : null;
      const chip = mv && type && mv.cat !== 'status' ? this.moveChip(type) : null;
      drawMoveButton(ctx, f, this.moveRect(i), mv, s, type, i === this.moveCursor, !!usable[i], chip);
    }
  }

  /** 能力ランク・かべ・しかけ・てんきの札（いつも出す） */
  private drawHud(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawChipsRight(ctx, f, this.hud.fieldChips(this.weather), W - 6, 6);
    if (this.double) {
      // 能力ランクは HP の 窓の よこ（相手は 右・味方は 左）。かべ・しかけは 相手は カプセルの 列の 右、味方は 窓の 上
      for (const slot of [0, 1]) {
        const e = posOf(1, slot);
        const eb = dBox(1, slot);
        if (this.disp[e].info) drawChipRow(ctx, f, this.hud.stageChips(e), eb.x + eb.w + 4, eb.y + 13, eb.x + eb.w + 150, eb.x + eb.w + 4);
        const a = posOf(0, slot);
        const ab = dBox(0, slot);
        if (this.disp[a].info) drawChipsRight(ctx, f, this.hud.stageChips(a), ab.x - 4, ab.y + 13);
      }
      const fx = this.setup.kind === 'trainer' ? 10 + 14 + this.setup.enemy.length * 16 : 10;
      drawChipRow(ctx, f, this.hud.sideChips(1), fx, D_BALLS_Y - 9, 10 + D_BOX_W + 40, 10);
      const ab = dBox(0, 0);
      drawChipsRight(ctx, f, this.hud.sideChips(0), ab.x + ab.w, ab.y - 21);
      return;
    }
    const foe = [...(this.disp[1].info ? this.hud.stageChips(1) : []), ...this.hud.sideChips(1)];
    const fx = this.setup.kind === 'trainer' ? ENEMY_BOX.x + 14 + this.setup.enemy.length * 16 : ENEMY_BOX.x;
    drawChipRow(ctx, f, foe, fx, ENEMY_BOX.y + ENEMY_BOX.h + 4, ENEMY_BOX.x + ENEMY_BOX.w + 40, ENEMY_BOX.x);
    const ally = [...(this.disp[0].info ? this.hud.stageChips(0) : []), ...this.hud.sideChips(0)];
    drawChipColumn(ctx, f, ally, ALLY_BOX.x - 4, ALLY_BOX.y, ALLY_BOX.y + ALLY_BOX.h);
  }

  /** わざの くわしい窓・ようすの窓 */
  private drawPopups(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    if (this.mode === 'moves' && this.hud.detail !== null) {
      const c = this.chooserMon();
      const s = c.mon.moves[this.hud.detail];
      const mv = s ? MOVES[s.id] : undefined;
      if (s && mv) drawMoveDetail(ctx, f, mv, this.b.moveType(c, mv), s, MSG_BOX.y);
    }
    const p = this.hud.info;
    if ((this.mode === 'command' || this.mode === 'moves') && p !== null) {
      const c = this.combatantAt(p);
      if (!c) return;
      const known = sideOf(p) === 0 || this.hud.revealed.has(c.index);
      const d = this.disp[p];
      if (sideOf(p) === 1) {
        const y = this.double ? D_BALLS_Y + 12 : ENEMY_BOX.y + ENEMY_BOX.h + 6;
        drawMonInfo(ctx, f, d.name, c, known, this.hud.stages[p], d.status, ENEMY_BOX.x, y);
      } else drawMonInfo(ctx, f, d.name, c, known, this.hud.stages[p], d.status, W - 348, 16);
    }
  }

  // ---- ダブルの HP の 窓・ねらいの しるし
  /** ダブル: HP の 窓（2 つずつ）と 相手の 手持ちの 数 */
  private drawSlotBoxes(ctx: CanvasRenderingContext2D): void {
    for (const p of INFO_ORDER) if (this.disp[p].info) this.drawSlotBox(ctx, p);
    if (this.setup.kind !== 'trainer' || !(this.disp[1].info || this.disp[3].info)) return;
    this.setup.enemy.forEach((m, i) => {
      const cx = 10 + 20 + i * 16;
      const out = [1, 3].some((p) => this.disp[p].visible && this.disp[p].index === i);
      if (isFainted(m) && !out) {
        ctx.fillStyle = '#585868';
        ctx.beginPath(); ctx.arc(cx, D_BALLS_Y, 5, 0, Math.PI * 2); ctx.fill();
      } else drawCapsuleIcon(ctx, cx, D_BALLS_Y, 5, 'capsule', 0);
    });
  }

  /** 枠を 光らせるか（行動を えらんでいる 味方は 水色、ねらう 相手は 黄色の 点滅） */
  private boxMark(p: number): string | null {
    const a = this.aim;
    if (this.mode === 'target' && a) {
      const i = a.targets.findIndex((t) => posOf(t.side, t.slot) === p);
      if (i >= 0 && (!a.pick || i === a.cursor)) return Math.floor(this.t / 16) % 2 ? '#f8e070' : '#fff8c8';
    }
    if ((this.mode === 'command' || this.mode === 'moves' || this.mode === 'target') && p === this.chooserPos) return '#78c8f8';
    return null;
  }

  /** ダブルの 小さな HP の 窓（1 行目: 名前・タイプ（相手）・状態（味方）・レベル、2 行目: HP の バー・数（味方）・状態（相手）） */
  private drawSlotBox(ctx: CanvasRenderingContext2D, p: number): void {
    const d = this.disp[p];
    const side = sideOf(p);
    const { x, y, w, h } = dBox(side, slotOf(p));
    const f = this.game.font;
    const mark = this.boxMark(p);
    if (mark) {
      ctx.fillStyle = mark;
      ctx.fillRect(x - 2, y, w + 4, h);
      ctx.fillRect(x, y - 2, w, h + 4);
    }
    drawWindow(ctx, x, y, w, h);
    f.draw(ctx, d.name, x + 12, y + 5, UI.text, UI.shadow);
    f.drawRight(ctx, `Lv${d.level}`, x + w - 12, y + 5, UI.text, UI.shadow);
    const after = x + 18 + f.measure(d.name);
    const ratio = d.shownHp / d.maxHp;
    if (side === 1) {
      const sp = d.snap ? speciesOf({ species: d.snap.species } as Monster) : null;
      if (sp) this.drawTypeBadges(ctx, sp.types, after, y + 9);
      const sw = d.status ? f.measure(STATUS_LABEL[d.status][0]) + 10 : 0;
      this.drawBar(ctx, x + 12, y + 27, w - 24 - (sw ? sw + 6 : 0), ratio);
      this.drawSmallStatus(ctx, d.status, x + w - 12 - sw, y + 23);
    } else {
      this.drawSmallStatus(ctx, d.status, after, y + 5);
      this.drawBar(ctx, x + 12, y + 27, w - 24 - 72, ratio);
      f.drawRight(ctx, `${Math.ceil(d.shownHp)}/${d.maxHp}`, x + w - 12, y + 21, UI.text, UI.shadow);
      // 経験値（下の ふちに 細く）
      const ew = w - 24;
      ctx.fillStyle = '#383848';
      ctx.fillRect(x + 12, y + h - 5, ew, 2);
      ctx.fillStyle = '#48a8f0';
      ctx.fillRect(x + 12, y + h - 5, Math.round(ew * Math.max(0, Math.min(1, d.shownExp))), 2);
    }
  }

  /** 小さな 状態異常の 札（高さ 16） */
  private drawSmallStatus(ctx: CanvasRenderingContext2D, st: MajorStatus | null, x: number, y: number): void {
    if (!st) return;
    const [label, color] = STATUS_LABEL[st];
    const f = this.game.font;
    const w = f.measure(label) + 10;
    ctx.fillStyle = '#303040';
    ctx.fillRect(x - 1, y - 1, w + 2, 18);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, 16);
    f.draw(ctx, label, x + 5, y - 1, '#ffffff');
  }

  /** ねらいの しるし（あたる モンスターの 上の 矢じるし・四すみ・こうかの札） */
  private drawTargets(ctx: CanvasRenderingContext2D): void {
    const a = this.aim;
    if (!a) return;
    const f = this.game.font;
    const me = this.chooserMon();
    const mv = MOVES[me.mon.moves[a.slot]?.id ?? ''];
    const type = mv && mv.cat !== 'status' ? this.b.moveType(me, mv) : null;
    a.targets.forEach((t, i) => {
      const p = posOf(t.side, t.slot);
      const r = this.monRect(t.side, t.slot);
      const bottom = Math.min(r.y + r.h, MSG_BOX.y - 2);
      const on = !a.pick || i === a.cursor;
      const color = on ? '#f8e070' : 'rgba(255,255,255,0.8)';
      const cx = Math.round(r.x + r.w / 2);
      const ay = Math.max(4, r.y - 20) + (on ? Math.round(Math.sin(this.t / 6) * 2) : 0);
      // 下向きの 矢じるし（ふちどり つき）
      for (let k = 0; k < 8; k++) {
        ctx.fillStyle = '#202030';
        ctx.fillRect(cx - (9 - k), ay + k - 1, (9 - k) * 2 + 1, 2);
      }
      ctx.fillStyle = color;
      for (let k = 0; k < 7; k++) ctx.fillRect(cx - (7 - k), ay + k, (7 - k) * 2 + 1, 1);
      // 四すみ
      if (on) {
        const L = 12;
        const x0 = r.x - 4;
        const y0 = Math.max(2, r.y - 4);
        const x1 = r.x + r.w + 4;
        const y1 = bottom + 2;
        ctx.fillStyle = color;
        for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
          ctx.fillRect(dx > 0 ? x : x - L, dy > 0 ? y : y - 2, L, 2);
          ctx.fillRect(dx > 0 ? x : x - 2, dy > 0 ? y : y - L, 2, L);
        }
      }
      // こうかの札（ずかんで 見たことのある 相手）
      const c = this.combatantAt(p);
      if (type && c && t.side === 1 && this.showEffect(p)) {
        const chip = effectChip(effectiveness(type, c.types));
        if (chip) {
          // 矢じるしの 右（画面の 右はしでは 左）
          const w = chipWidth(f, chip);
          drawChip(ctx, f, chip, cx + 12 + w > W - 4 ? cx - 12 - w : cx + 12, ay - 4);
        }
      }
    });
  }

  private drawLevelWin(ctx: CanvasRenderingContext2D): void {
    const lw = this.levelWin!;
    const names = ['HP', 'こうげき', 'ぼうぎょ', 'とくこう', 'とくぼう', 'すばやさ'];
    const x = W - 236;
    const y = 30;
    drawWindow(ctx, x, y, 224, 168);
    const f = this.game.font;
    names.forEach((n, i) => {
      const yy = y + 12 + i * 24;
      f.draw(ctx, n, x + 16, yy, UI.text, UI.shadow);
      const v = lw.showTotals ? `${lw.after[i]}` : `+${lw.after[i] - lw.before[i]}`;
      f.drawRight(ctx, v, x + 208, yy, UI.text, UI.shadow);
    });
  }
}

/** カプセルの絵（上半分が色、下半分が白、まんなかに帯とボタン） */
export function drawCapsuleIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, item: string, rot: number): void {
  const top: Record<string, string> = {
    capsule: '#e85848', good_capsule: '#4878d8', high_capsule: '#f0c030', quick_capsule: '#48b8e8', dusk_capsule: '#405048',
    net_capsule: '#48a0a0', repeat_capsule: '#e89030', timer_capsule: '#e8e8e8', heal_capsule: '#f088b8', dive_capsule: '#3868b8',
    rune_capsule: '#8058d0',
  };
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rot);
  ctx.fillStyle = '#202028';
  ctx.beginPath(); ctx.arc(0, 0, r + 1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f4f0';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI); ctx.fill();
  ctx.fillStyle = top[item] ?? top.capsule;
  ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#202028';
  ctx.fillRect(-r, -1, r * 2, 2);
  ctx.fillStyle = '#f4f4f0';
  ctx.fillRect(-2, -2, 4, 4);
  ctx.restore();
}

/**
 * 経験値やレベルのイベントは、エンジンでは「数字 → 文」の順に出る。画面では「文 → バーが動く」にしたいので、
 * [exp, msg] と [level, msg] の並びを入れかえる。
 */
function reorder(evs: BattleEvent[]): BattleEvent[] {
  const out = [...evs];
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i];
    const b = out[i + 1];
    if ((a.t === 'exp' || a.t === 'level') && b.t === 'msg') {
      out[i] = b;
      out[i + 1] = a;
      i++;
    }
  }
  return out;
}
