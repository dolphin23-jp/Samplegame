/**
 * バトル画面。バトルエンジン（engine/battle.ts）が返すイベントの列を、演出つきで順に再生する。
 * エンジンは手持ち（save.party）のモンスターを直接書きかえる。画面はイベントの中身だけを見て表示を進める。
 *
 * ダブルバトル（setup.format === 'double'）: 場に 2 体ずつ。表示の 状態（Disp）・演出・能力ランクは
 * 表示の 番号 p = slot * 2 + side で もつ（シングルは 0 = みかた・1 = あいて で、これまでと 同じ）。
 * コマンドは 場の 左の 味方から 1 体ずつ えらび（2 体目で B なら 1 体目に もどる）、相手 1 体の技は
 * 相手を タップ（または カーソル）で えらぶ。まとめて あたる技は あたる 全員を 光らせて たしかめる。
 *
 * このクラスは 状態と、ステップ（演出の部品）・入力の 順番を もつ まとめ役。中身は 次の ファイルに 分けてある
 * （どれも BattleScene を うけとる 関数。状態は ここに 置いたまま）:
 * - battleLayout.ts   画面の 配置・表示の 番号（posOf など）・ボタンの 四角
 * - battlePlayback.ts イベントの 再生（くりだす・ひっこめる・たおれる・経験値・レベル・カプセル）
 * - battleCommand.ts  コマンド・わざ・ようすの窓・ダブルの ねらいの 入力
 * - battleFlow.ts     交代先えらび・入れかえ戦の 問い・戦闘の おわり（名前・ボックス・進化）
 * - battleDraw.ts     描画
 * - battleHud.ts      タッチ向けの 部品（ボタン・札・くわしい窓）
 *
 * タッグバトル（setup.partner）: ダブルの 一種。こちらの 右（slot 1）は 味方トレーナーの モンスターで、AI が うごかす。
 * コマンドは プレイヤーの 1 体（slot 0）だけ きく。はじまりは プレイヤーと 味方トレーナーが ならんで すべりこむ。
 * 味方の モンスターの HP の 窓には 味方の 名前の 札（経験値の 線は ない）。
 */
import { playCry } from '../audio/cry';
import { spriteOf } from '../data/forms';
import type { MajorStatus, Weather } from '../data/schema';
import { Scene, type Game } from '../engine/scene';
import type { Monster } from '../game/monster';
import { monsterSprite, spriteBounds, type Img } from '../game/sprites';
import { hasItem, takeNewlySeen } from '../game/state';
import { MessageBox, MSG_BOX } from '../ui/message';
import type { PartnerDef, TrainerDef } from '../world/types';
import { askShift, chooseSwitch, finish } from './battleFlow';
import { beginChoices, openCommand, updateCommand, updateMoves, updateTarget } from './battleCommand';
import { renderBattle } from './battleDraw';
import { BattleHud } from './battleHud';
import { ALLY, ALLY_HIDE, D_ALLY, D_ALLY_HIDE, D_ENEMY, ENEMY, posOf, sideOf, slotOf } from './battleLayout';
import { playEvents, setFromSnap } from './battlePlayback';
import { Battle, type BattleOpts } from './engine/battle';
import { BattleFx } from './fx/battleFx';
import type { Action, BattleEvent, BattleFormat, BattleResult, Combatant, Pos, Side, Snap } from './engine/state';

export { drawCapsuleIcon } from './battleDraw';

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
  /**
   * タッグバトル（味方トレーナーと 2 対 2。format は 'double' に なる）。party は この 戦いの ための 手持ち
   * （launch.ts の buildPartnerParty。セーブには 入らない）。
   */
  partner?: { def: PartnerDef; party: Monster[] };
  /** バトルエンジンが返したイベント列を外部で記録するための任意フック（レート戦ログ等） */
  onEvents?: (evs: readonly BattleEvent[], b: Battle) => void;
}

/** 演出の 部品。毎フレーム よばれ、おわったら true */
export type Step = () => boolean;

/** 片側の表示の状態（エンジンの状態とは別に、演出に合わせて少しずつ進める） */
export interface Disp {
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

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; shape: 'dot' | 'star' | 'ring' | 'arrow' }

export class BattleScene extends Scene {
  // ---- ここから 下の 状態は 分けた ファイル（battle*.ts）からも さわる
  declare game: Game;
  b: Battle;
  /** 表示の 番号ごと（シングルは 0・1 だけ 使う） */
  disp: Disp[] = [newDisp(), newDisp(), newDisp(), newDisp()];
  msg: MessageBox;
  private steps: Step[] = [];
  mode: 'steps' | 'command' | 'moves' | 'target' | 'wait' = 'steps';
  /** ダブル: いま 行動を えらんでいる 味方の 場所（slot）と、えらんだ 行動 */
  chooser = 0;
  picks: (Action | null)[] = [null, null];
  /** ダブル: ねらいを えらぶ（技の 番号・あたる 位置（画面の 左から）・えらぶか・カーソル） */
  aim: { slot: number; targets: Pos[]; pick: boolean; cursor: number } | null = null;
  cursor = 0;
  moveCursor = 0;
  t = 0;
  fade = 1;
  bars = 1;
  particles: Particle[] = [];
  weather: Weather | null;
  /** トレーナーの 絵の ずれ（はじまりに すべりこみ、くりだすと 画面の 外へ）。partner は タッグの 味方トレーナー */
  trainerOff = { enemy: -420, player: 420, partner: 420 };
  showTrainer = { enemy: false, player: true, partner: false };
  capsule: { x: number; y: number; rot: number; item: string; visible: boolean } = { x: 0, y: 0, rot: 0, item: 'capsule', visible: false };
  levelWin: { name: string; before: number[]; after: number[]; showTotals: boolean } | null = null;
  private trainerName: string;
  /** タッグの 味方トレーナーの 名前（タッグで なければ 空） */
  readonly partnerName: string;
  /** 技の演出・手ごたえ・状態異常や天気の見た目・モンスターの動き（fx/battleFx.ts） */
  fx: BattleFx;
  batch: BattleEvent[] = [];
  expPlan = { to: 0, remaining: 0 };
  done = false;
  /** タッチ向けの表示（能力ランク・場の ようす・わざや あいての くわしい窓） */
  hud = new BattleHud();
  /** この たたかいの前から ずかんで 見たことのあった種類（わざの こうかの札を出すか決める） */
  known: Set<string>;
  /** わざの くわしい窓を タッチの長押しで出しているか（はなしたら閉じる） */
  peekTouch = false;

  constructor(game: Game, readonly setup: BattleSetup, readonly onEnd: (r: BattleResult) => void) {
    super(game);
    const fresh = takeNewlySeen();
    this.known = new Set(game.save.seen.filter((sp) => !fresh.has(sp)));
    this.msg = new MessageBox(game);
    const s = game.save;
    const tr = setup.trainer;
    const fill = (t: string) => t.replace(/\{player\}/g, s.name).replace(/\{rival\}/g, s.rival);
    this.trainerName = tr ? fill(`${tr.cls} ${tr.name}`).trim() : '';
    const pt = setup.partner;
    this.partnerName = pt ? fill(pt.def.name) : '';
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
      format: pt ? 'double' : setup.format,
      ...setup.opts,
      ...(pt ? { partner: { name: this.partnerName, party: pt.party, aiLevel: pt.def.ai } } : {}),
    });
    this.showTrainer.enemy = setup.kind === 'trainer';
    this.showTrainer.partner = !!pt;
    if (setup.kind === 'wild') {
      // 野生は最初から姿が見えている（左からすべりこむ）
      const d = this.disp[1];
      const m = setup.enemy[0];
      setFromSnap(d, 0, { species: m.species, ...(m.formKey ? { sprite: spriteOf(m) } : {}), level: m.level, hp: m.hp, maxHp: 1, status: m.status, exp: 0, shiny: m.shiny });
      d.visible = true;
      d.offX = -420;
    }
    this.fx = new BattleFx({
      game, disp: this.disp, double: this.double, rect: (p) => this.monRect(sideOf(p), slotOf(p)), queue: (...st) => this.queue(...st),
      hidden: (p) => !!this.combatantAt(p)?.v.semi, bg: setup.bg, weather: setup.weather, parties: [this.b.sides[0].party, setup.enemy],
    });
  }

  /** ダブルバトル（タッグも ふくむ） */
  get double(): boolean {
    return this.b.isDouble;
  }

  /** タッグバトル */
  get tag(): boolean {
    return this.b.isTag;
  }

  /** その 表示の 番号の モンスターが タッグの 味方トレーナーの ものか */
  isPartnerPos(p: number): boolean {
    return this.tag && sideOf(p) === 0 && this.b.ownerOf(0, this.disp[p].index) === 1;
  }

  /** その 表示の 番号に いる モンスター（エンジンの 状態。シングルの 0・1 は active） */
  combatantAt(p: number): Combatant | null {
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
        this.trainerOff.partner = Math.max(0, this.trainerOff.partner - 14);
        if (wild) d.offX = Math.min(0, d.offX + 14);
        else this.trainerOff.enemy = Math.min(0, this.trainerOff.enemy + 14);
        return this.trainerOff.player === 0;
      },
    );
    if (wild) this.queue(this.call(() => { const sp = this.disp[1].snap; if (sp) void playCry(this.game, sp.species); }));
    this.play(evs);
  }

  // ------------------------------------------------------------ ステップ（演出の部品）
  queue(...s: Step[]): void { this.steps.push(...s); }
  wait(n: number): Step { let i = 0; return () => ++i >= n; }
  call(fn: () => void): Step { return () => { fn(); return true; }; }
  tween(n: number, fn: (p: number) => void): Step {
    let i = 0;
    return () => { i++; fn(Math.min(1, i / n)); return i >= n; };
  }
  /** メッセージを出す。読み終わったら少し待って次へ（A・タップで早送り） */
  say(text: string, hold = 40): Step {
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
  sceneStep(make: (done: () => void) => Scene): Step {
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

  // ------------------------------------------------------------ イベントの再生（中身は battlePlayback.ts）
  play(evs: BattleEvent[]): void {
    this.setup.onEvents?.(evs, this.b);
    playEvents(this, evs);
  }

  // ------------------------------------------------------------ 次の入力
  next(): void {
    const b = this.b;
    switch (b.phase) {
      case 'action':
        if (this.double) { beginChoices(this); return; }
        if (b.isForced(0)) { this.submit({ kind: 'move', slot: 0 }); return; }
        openCommand(this);
        return;
      case 'switch':
        chooseSwitch(this, false);
        return;
      case 'pivot':
        chooseSwitch(this, true);
        return;
      case 'shift':
        askShift(this);
        return;
      case 'end':
        finish(this);
        return;
    }
  }

  submit(a: Action): void {
    this.play(this.b.submit(a));
  }

  /** いま 行動を えらんでいる 味方（シングルは 場の 味方） */
  chooserMon(): Combatant {
    return this.double ? this.b.sides[0].slots[this.chooser] ?? this.b.player : this.b.player;
  }

  /** いま 行動を えらんでいる 味方の 表示の 番号 */
  get chooserPos(): number {
    return this.double ? posOf(0, this.chooser) : 0;
  }

  // ------------------------------------------------------------ モンスターの 絵の 位置
  /** その 表示の 番号の モンスターの絵（いま出ている種族。正面・背面・強い個体用の大きい正面） */
  monImg(p: number): Img | null {
    const snap = this.disp[p].snap;
    if (!snap) return null;
    const view = sideOf(p) === 0 ? 'back' : this.setup.symbol || this.setup.legend ? 'front_big' : 'front';
    return monsterSprite(snap.sprite ?? snap.species, view, snap.shiny);
  }

  /** 立つ 位置（絵の下端の中央。味方は メッセージ欄の 上はし） */
  anchor(p: number): { x: number; y: number } {
    if (!this.double) return sideOf(p) === 1 ? ENEMY : ALLY;
    return sideOf(p) === 1 ? D_ENEMY[slotOf(p)] : D_ALLY[slotOf(p)];
  }

  /** 絵の下端の中央（足元）。味方は大きさに応じて下の方がメッセージ欄に隠れる */
  monBase(p: number, img: Img): { x: number; y: number } {
    const a = this.anchor(p);
    return sideOf(p) === 1 ? a : { x: a.x, y: a.y + Math.round(img.height * (this.double ? D_ALLY_HIDE : ALLY_HIDE)) };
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

  /** 光の粒を 飛ばす（p は 表示の 番号。cx・cy を わたせば その 位置から） */
  burst(p: number, color: string, shape: Particle['shape'], n: number, cx?: number, cy?: number): void {
    const c = cx !== undefined && cy !== undefined ? { x: cx, y: cy } : this.center(sideOf(p), slotOf(p));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const v = 1.5 + Math.random() * 2.5;
      this.particles.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 22, max: 22, color, size: shape === 'ring' ? 3 : 4, shape });
    }
  }

  // ------------------------------------------------------------ 毎フレーム
  update(): void {
    this.t++;
    for (const d of this.disp) if (d.flash > 0) d.flash--;
    this.fx.update(this.mode === 'command' || this.mode === 'moves' || this.mode === 'target');
    this.particles = this.particles.filter((p) => {
      p.x += p.vx; p.y += p.vy; p.life--;
      if (p.shape !== 'arrow') { p.vx *= 0.94; p.vy *= 0.94; }
      return p.life > 0;
    });
    if (this.mode === 'command') return updateCommand(this);
    if (this.mode === 'moves') return updateMoves(this);
    if (this.mode === 'target') return updateTarget(this);
    if (this.mode === 'wait') return;
    const s = this.steps[0];
    if (s && s()) this.steps.shift();
  }

  // ------------------------------------------------------------ 描画（中身は battleDraw.ts）
  render(ctx: CanvasRenderingContext2D): void {
    renderBattle(this, ctx);
  }
}
