/**
 * 手持ちの画面（6 匹）。
 *  - menu:   スタートメニューから（つよさを みる・ならびかえ・もちもの）
 *  - select: 1 匹えらぶ（イベント・戦闘中にバッグの道具を使う相手など）。check があれば、だめな理由を出して選びなおし
 *  - battle: 戦闘中の入れかえ（check で だめな理由。canCancel === false なら たおれたあとの交代）
 *  - item:   バッグの道具を使う（フィールド）。使えたら道具を減らして閉じる（わざのまきものは減らさない）
 *  - give:   バッグの道具を持たせる
 * タップだけでも、ボタンだけでも操作できる。技を選ぶ・性格を選ぶ・レベルアップの能力の窓もここに置く。
 * タッチ: 1 回目のタップで選び、選んでいる枠を もう一度タップで決める。長押しで つよさを みる。
 * menu では 枠を ドラッグして ほかの枠に はなすと ならびかえ（あいている枠なら いちばん うしろへ）。
 */
import { inRect, type DragInfo } from '../engine/hits';
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import type { FieldScene } from '../overworld/field';
import { ITEMS } from '../data/items';
import { spriteOf } from '../data/forms';
import { MOVES } from '../data/moves';
import { NATURES } from '../data/natures';
import type { Stats } from '../data/schema';
import {
  displayName, evolutionTarget, isFainted, maxHp, maxPp, STAT_KEYS, type LevelUpResult, type Monster,
} from '../game/monster';
import { addItem, itemCount, removeItem } from '../game/state';
import { canUseOutside, needsMoveChoice, NO_EFFECT, STAT_NAMES, tmCompat, useOutside } from '../game/useItem';
import { EvolutionScene } from '../scenes/evolution';
import { eggStageShort } from '../game/daycare';
import { BagScene, type BagPick } from './bag';
import { ChoiceScene } from './choice';
import { LearnMoveScene } from './learnMove';
import { MessageScene, MSG_BOX } from './message';
import {
  DOWN_COLOR, drawBadge, drawButton, drawHpBar, drawMenuBg, drawMonSprite, drawStatusBadge, drawTypeBadge, fillRound,
  hitRect, natureEffect, SummaryScene, UP_COLOR, type Rect,
} from './summary';
import { RelearnScene, relearnableMoves } from './relearn';
import { drawCursor, drawNextArrow, drawWindow, MENU_ROW, UI } from './window';

export type PartyMode = 'menu' | 'select' | 'battle' | 'item' | 'give';
export interface PartyOpts {
  mode: PartyMode;
  prompt?: string;
  item?: string;
  active?: number;
  /** 戦闘で 最初の カーソルを 置かない 枠（ダブルで もう 場に いる・入れかえに えらばれた モンスター） */
  skip?: readonly number[];
  check?: (i: number) => string | null;
  onPick?: (i: number) => void;
  onClose?: () => void;
  canCancel?: boolean;
  field?: FieldScene;
}

/** 6 匹の枠（2 列 × 3 段）と下の説明欄 */
function slotRect(i: number): Rect {
  return { x: 6 + (i % 2) * 316, y: 6 + Math.floor(i / 2) * 100, w: 312, h: 96 };
}
const BOTTOM: Rect = { x: 6, y: 306, w: W - 12, h: 50 };
const BACK_BTN: Rect = { x: W - 12 - 104, y: 313, w: 104, h: 36 };
/** メッセージ欄の右に置く「もどる」 */
const MSG_BACK: Rect = { x: MSG_BOX.x + MSG_BOX.w - 120, y: MSG_BOX.y + 18, w: 106, h: 36 };

interface SubMenu { title: string; items: { label: string; run: () => void }[]; cursor: number }

/** 枠のまわりの色つきの線（選んでいる・入れかえ元） */
function drawFrame(ctx: CanvasRenderingContext2D, r: Rect, color: string, t = 3): void {
  ctx.fillStyle = color;
  ctx.fillRect(r.x + 2, r.y, r.w - 4, t);
  ctx.fillRect(r.x + 2, r.y + r.h - t, r.w - 4, t);
  ctx.fillRect(r.x, r.y + 2, t, r.h - 4);
  ctx.fillRect(r.x + r.w - t, r.y + 2, t, r.h - 4);
}

/** 持ち物を持っている印（小さな金色の札） */
function drawItemMark(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  fillRound(ctx, x, y, 14, 14, '#383848', 2);
  fillRound(ctx, x + 1, y + 1, 12, 12, '#f0c030', 1);
  ctx.fillStyle = '#fff4b0';
  ctx.fillRect(x + 3, y + 3, 4, 3);
  ctx.fillStyle = '#b87818';
  ctx.fillRect(x + 6, y + 9, 5, 2);
}

export class PartyScene extends Scene {
  private cursor = 0;
  private sub: SubMenu | null = null;
  /** ならびかえで最初に選んだ枠（-1 = ならびかえ中ではない） */
  private swapFrom = -1;
  private busy = 0;
  private closed = false;
  private t = 0;
  /** 表示している HP（回復のときに少しずつ増やす） */
  private shown = new Map<Monster, number>();
  private waiters: { until: () => boolean; resolve: () => void }[] = [];
  /** 能力の窓を出しているあいだ 下に のこしておく メッセージ */
  private note = '';
  /** ドラッグで ならびかえ中（元の枠と 指の位置） */
  private dragging: { from: number; x: number; y: number } | null = null;

  constructor(game: Game, private opts: PartyOpts) {
    super(game);
    if (opts.mode === 'battle') {
      const next = this.party.findIndex((m, i) => i !== opts.active && !opts.skip?.includes(i) && !isFainted(m));
      this.cursor = Math.max(0, next);
    }
  }

  private get party(): Monster[] {
    return this.game.save.party;
  }

  /** B・もどるで閉じられるか */
  private get canCancel(): boolean {
    const m = this.opts.mode;
    return (m !== 'select' && m !== 'battle') || this.opts.canCancel !== false;
  }

  private get showBack(): boolean {
    return this.canCancel || this.swapFrom >= 0;
  }

  // ------------------------------------------------------------ 流れの道具
  /** 画面を積み、閉じたら値を返す */
  private push<T>(make: (done: (v: T) => void) => Scene): Promise<T> {
    return new Promise((resolve) => this.game.scenes.push(make(resolve)));
  }

  private say(text: string): Promise<void> {
    return this.push<void>((done) => new MessageScene(this.game, text, () => done()));
  }

  private ask(text: string): Promise<boolean> {
    return this.push<boolean>((done) => new ChoiceScene(this.game, text, ['はい', 'いいえ'], (i) => done(i === 0)));
  }

  private until(cond: () => boolean): Promise<void> {
    return new Promise((resolve) => this.waiters.push({ until: cond, resolve }));
  }

  /** 入力を止めて、順番の処理を走らせる */
  private flow(fn: () => Promise<void>): void {
    this.busy++;
    void fn().catch((e) => console.error('手持ちの画面でエラー', e)).finally(() => { this.busy--; });
  }

  private finish(i: number): void {
    if (this.closed) return;
    this.closed = true;
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.opts.onPick?.(i);
    this.opts.onClose?.();
  }

  // ------------------------------------------------------------ 更新
  update(): void {
    this.t++;
    this.animateHp();
    for (const w of [...this.waiters]) {
      if (w.until()) {
        this.waiters.splice(this.waiters.indexOf(w), 1);
        w.resolve();
      }
    }
    if (this.busy || this.closed) { this.dragging = null; return; }
    if (this.sub) { this.updateSub(); return; }
    const inp = this.game.input;
    if (inp.pressed('b')) { this.back(); return; }
    this.moveCursor();
    if (inp.pressed('a') && this.party.length) { this.choose(this.cursor); return; }
    this.touch();
  }

  // ------------------------------------------------------------ タッチ
  private touch(): void {
    const hits = this.game.hits;
    if (this.showBack) hits.add('party:back', BACK_BTN, { tap: () => this.back() });
    const reorder = this.opts.mode === 'menu';
    for (let i = 0; i < this.party.length; i++) {
      hits.add(`party:${i}`, slotRect(i), {
        tap: () => this.tapSlot(i),
        long: () => {
          if (this.swapFrom >= 0) return;
          this.cursor = i;
          this.game.audio.sfx('confirm');
          this.showSummary(i);
        },
        drag: reorder ? (d) => this.dragSlot(i, d) : undefined,
      });
    }
    hits.dispatch(this.game.input);
  }

  /** 1 回目のタップで選び、選んでいる枠を もう一度タップで決める（ならびかえ中は すぐ いどう） */
  private tapSlot(i: number): void {
    if (this.swapFrom >= 0) { this.choose(i); return; }
    if (i !== this.cursor) { this.cursor = i; this.game.audio.sfx('cursor'); return; }
    if (this.opts.mode === 'battle') {
      // 戦闘の入れかえは 2 回目のタップで すぐ くりだす（つよさは 長押しで みられる）
      this.game.audio.sfx('confirm');
      this.flow(() => this.pickChecked(i));
      return;
    }
    this.choose(i);
  }

  /** その点の枠（あいている枠も ふくむ。どこでもなければ -1） */
  private slotAt(x: number, y: number): number {
    for (let i = 0; i < 6; i++) if (inRect({ x, y }, slotRect(i))) return i;
    return -1;
  }

  private dragSlot(i: number, d: DragInfo): void {
    if (d.phase === 'start') {
      this.dragging = { from: i, x: d.x, y: d.y };
      this.swapFrom = -1;
      this.cursor = i;
      this.game.audio.sfx('cursor');
      return;
    }
    const dr = this.dragging;
    if (!dr) return;
    dr.x = d.x;
    dr.y = d.y;
    if (d.phase !== 'end') return;
    this.dragging = null;
    const to = this.slotAt(d.x, d.y);
    const p = this.party;
    if (to < 0 || to === dr.from) { this.game.audio.sfx('cancel'); return; }
    if (to >= p.length) {
      // あいている枠: いちばん うしろへ
      if (dr.from === p.length - 1) { this.game.audio.sfx('cancel'); return; }
      const [m] = p.splice(dr.from, 1);
      p.push(m);
      this.cursor = p.length - 1;
      this.game.audio.sfx('confirm');
      return;
    }
    this.swapFrom = dr.from;
    this.doSwap(to);
  }

  private animateHp(): void {
    for (const m of this.party) {
      const s = this.shown.get(m);
      if (s === undefined || s > m.hp) this.shown.set(m, m.hp);
      else if (s < m.hp) this.shown.set(m, Math.min(m.hp, s + Math.max(0.5, maxHp(m) / 45)));
    }
  }

  /** 2 列 × 3 段の中でカーソルを動かす */
  private moveCursor(): void {
    const inp = this.game.input;
    const n = this.party.length;
    if (!n) return;
    const c = this.cursor;
    if (inp.repeat('right') && c % 2 === 0 && c + 1 < n) this.cursor = c + 1;
    else if (inp.repeat('left') && c % 2 === 1) this.cursor = c - 1;
    else if (inp.repeat('down')) this.cursor = c + 2 < n ? c + 2 : c % 2;
    else if (inp.repeat('up')) {
      if (c >= 2) this.cursor = c - 2;
      else { let k = c; while (k + 2 < n) k += 2; this.cursor = k; }
    }
    if (c !== this.cursor) this.game.audio.sfx('cursor');
  }

  private back(): void {
    if (this.swapFrom >= 0) { this.swapFrom = -1; this.game.audio.sfx('cancel'); return; }
    if (!this.canCancel) return;
    this.game.audio.sfx('cancel');
    this.finish(-1);
  }

  private openSub(title: string, entries: [string, () => void][]): void {
    this.sub = { title, items: entries.map(([label, run]) => ({ label, run })), cursor: 0 };
  }

  private subBox(): Rect {
    const s = this.sub!;
    const f = this.game.font;
    const w = Math.max(96, ...s.items.map((it) => f.measure(it.label))) + 44;
    const h = s.items.length * MENU_ROW + 16;
    return { x: W - 6 - w, y: BOTTOM.y - h - 2, w, h };
  }

  private subRow(i: number): Rect {
    const b = this.subBox();
    return { x: b.x + 6, y: b.y + 8 + i * MENU_ROW, w: b.w - 12, h: MENU_ROW };
  }

  private updateSub(): void {
    const s = this.sub!;
    const inp = this.game.input;
    const n = s.items.length;
    const prev = s.cursor;
    if (inp.repeat('down')) s.cursor = (s.cursor + 1) % n;
    if (inp.repeat('up')) s.cursor = (s.cursor + n - 1) % n;
    if (prev !== s.cursor) this.game.audio.sfx('cursor');
    let chosen = inp.pressed('a') ? s.cursor : -1;
    let cancel = inp.pressed('b');
    // タッチ: 行を タップで すぐ決める（窓の外を タップで とじる）
    const hits = this.game.hits;
    hits.add('party:sub', this.subBox());
    for (let i = 0; i < n; i++) hits.add(`party:sub:${i}`, this.subRow(i), { tap: () => { s.cursor = i; chosen = i; } });
    hits.dispatch(inp, () => { cancel = true; });
    if (chosen >= 0) {
      const it = s.items[chosen];
      this.sub = null;
      this.game.audio.sfx(it.label === 'やめる' ? 'cancel' : 'confirm');
      it.run();
      return;
    }
    if (cancel) {
      this.game.audio.sfx('cancel');
      this.sub = null;
    }
  }

  /** わざを おもいだす（いつでも。おもいだせる わざが なければ そう言う） */
  private relearn(i: number): void {
    const m = this.party[i];
    if (!m) return;
    if (!relearnableMoves(m).length) {
      this.flow(() => this.say(`${displayName(m)}は\nおもいだせる わざが ないようだ。`));
      return;
    }
    this.flow(() => this.push<void>((done) => new RelearnScene(this.game, () => done(), i)));
  }

  // ------------------------------------------------------------ 選んだとき
  private choose(i: number): void {
    const m = this.party[i];
    if (!m) return;
    if (this.swapFrom >= 0) { this.doSwap(i); return; }
    const g = this.game;
    const name = displayName(m);
    g.audio.sfx('confirm');
    switch (this.opts.mode) {
      case 'menu':
        // タマゴは ようすを みる・ならびかえ だけ（docs/v2/FEATURES.md §7）
        if (m.egg) {
          this.openSub(`${name}を どうする？`, [
            ['ようすを みる', () => this.showSummary(i)],
            ['ならびかえ', () => { this.swapFrom = i; }],
            ['やめる', () => undefined],
          ]);
          return;
        }
        this.openSub(`${name}を どうする？`, [
          ['つよさを みる', () => this.showSummary(i)],
          ['ならびかえ', () => { this.swapFrom = i; }],
          ['わざを おもいだす', () => this.relearn(i)],
          ['もちもの', () => this.itemMenu(i)],
          ['やめる', () => undefined],
        ]);
        return;
      case 'battle':
        this.openSub(`${name}を どうする？`, [
          ['いれかえる', () => this.flow(() => this.pickChecked(i))],
          ['つよさを みる', () => this.showSummary(i)],
          ['やめる', () => undefined],
        ]);
        return;
      case 'select':
        this.flow(() => this.pickChecked(i));
        return;
      case 'give':
        this.flow(() => this.give(i, this.opts.item ?? '', true));
        return;
      case 'item':
        this.flow(() => this.useItem(i));
    }
  }

  /** 選べないときの理由（opts.check。戦闘では未指定でも ひんし・場に出ている を断る） */
  private checkPick(i: number): string | null {
    if (this.opts.check) return this.opts.check(i);
    if (this.opts.mode !== 'battle') return null;
    const m = this.party[i];
    if (i === this.opts.active) return `${displayName(m)}は もう たたかっている！`;
    if (isFainted(m)) return `${displayName(m)}は たたかえる じょうたいでは ない！`;
    return null;
  }

  private async pickChecked(i: number): Promise<void> {
    const err = this.checkPick(i);
    if (err) { await this.say(err); return; }
    this.finish(i);
  }

  private showSummary(i: number): void {
    // 手持ちの画面（たたかいの外）から 開いたときは、わざのページから わざを おもいだせる
    const relearn = this.opts.mode === 'menu' ? { count: (m: Monster) => relearnableMoves(m).length, open: (k: number) => this.relearn(k) } : undefined;
    this.game.scenes.push(new SummaryScene(this.game, this.party, i, undefined, relearn));
  }

  private doSwap(j: number): void {
    const i = this.swapFrom;
    this.swapFrom = -1;
    const p = this.party;
    if (i === j || !p[i] || !p[j]) { this.game.audio.sfx('cancel'); return; }
    [p[i], p[j]] = [p[j], p[i]];
    this.cursor = j;
    this.game.audio.sfx('confirm');
  }

  // ------------------------------------------------------------ もちもの
  private itemMenu(i: number): void {
    const m = this.party[i];
    const title = m.item ? `${ITEMS[m.item]?.name ?? 'どうぐ'}を もっている。` : `${displayName(m)}は なにも もっていない。`;
    this.openSub(title, [
      ['もたせる', () => this.flow(() => this.giveFromBag(i))],
      ['あずかる', () => this.flow(() => this.takeItem(i))],
      ['やめる', () => undefined],
    ]);
  }

  private async giveFromBag(i: number): Promise<void> {
    const pick = await this.push<BagPick | null>((done) => new BagScene(this.game, { mode: 'give', field: this.opts.field, onPick: done }));
    if (pick) await this.give(i, pick.item, false);
  }

  /** 道具を持たせる（持っていた道具はバッグへ）。closeAfter なら持たせたあと閉じる */
  private async give(i: number, item: string, closeAfter: boolean): Promise<void> {
    const save = this.game.save;
    const m = this.party[i];
    const it = ITEMS[item];
    if (!m || !it || itemCount(save, item) <= 0) return;
    const name = displayName(m);
    if (it.pocket === 'key' || it.pocket === 'tm') { await this.say('それは もたせられない。'); return; }
    if (m.egg) { await this.say('タマゴには もたせられない。'); return; }
    if (m.item) {
      const old = m.item;
      const oldName = ITEMS[old]?.name ?? 'どうぐ';
      if (old === item) { await this.say(`${name}は もう ${it.name}を もっている。`); return; }
      if (!(await this.ask(`${name}は ${oldName}を もっている。\n${it.name}と いれかえますか？`))) return;
      removeItem(save, item);
      if (ITEMS[old]) addItem(save, old);
      m.item = item;
      this.game.audio.sfx('confirm');
      await this.say(`${oldName}を バッグに もどして\n${it.name}を もたせた。`);
    } else {
      removeItem(save, item);
      m.item = item;
      this.game.audio.sfx('confirm');
      await this.say(`${name}に ${it.name}を もたせた。`);
    }
    if (closeAfter) this.finish(i);
  }

  private async takeItem(i: number): Promise<void> {
    const m = this.party[i];
    const name = displayName(m);
    if (!m.item) { await this.say(`${name}は なにも もっていない。`); return; }
    const id = m.item;
    const itemName = ITEMS[id]?.name ?? 'どうぐ';
    if (ITEMS[id]) addItem(this.game.save, id);
    m.item = null;
    this.game.audio.sfx('confirm');
    await this.say(`${name}から ${itemName}を あずかった。`);
  }

  // ------------------------------------------------------------ 道具を使う（フィールド）
  private async useItem(i: number): Promise<void> {
    const g = this.game;
    const save = g.save;
    const id = this.opts.item ?? '';
    const it = ITEMS[id];
    const m = this.party[i];
    if (!it || !m) return;
    if (itemCount(save, id) <= 0) { await this.say('もう ない！'); this.finish(-1); return; }
    // 1 つの技だけ PP を回復する道具: 技を選ぶ
    let moveSlot: number | undefined;
    if (needsMoveChoice(id)) {
      if (!canUseOutside(m, id)) { await this.say(NO_EFFECT); return; }
      const k = await this.push<number>((done) => new MovePickScene(g, m, 'どの わざを かいふくする？', done,
        (s) => (canUseOutside(m, id, s) ? null : NO_EFFECT)));
      if (k < 0) return;
      moveSlot = k;
    }
    // きまぐれミント: 性格を選ぶ
    let nature: string | undefined;
    if (it.mint === 'choose') {
      const n = await this.push<string | null>((done) => new NaturePickScene(g, m, done));
      if (!n) return;
      nature = n;
    }
    const hpBefore = m.hp;
    const r = useOutside(save, m, id, moveSlot, nature);
    if (!r.ok) { await this.say(r.text); return; }
    // わざのまきもの（なくならない）
    if (r.learn) {
      const learn = r.learn;
      await this.push<boolean>((done) => new LearnMoveScene(g, m, learn, done));
      this.finish(i);
      return;
    }
    removeItem(save, id);
    // 進化の石（とめられない）
    if (it.evolve && r.evolveTo) {
      const to = r.evolveTo;
      await this.push<boolean>((done) => new EvolutionScene(g, m, to, done, false));
      this.finish(i);
      return;
    }
    if (r.levels) {
      await this.levelUpFlow(m, r.levels, r.text);
      this.finish(i);
      return;
    }
    if (m.hp > hpBefore) {
      // HP のバーが のびるのを見せてから
      this.shown.set(m, hpBefore);
      g.audio.sfx('heal');
      await this.until(() => (this.shown.get(m) ?? m.hp) >= m.hp);
    } else if (it.ev) {
      g.audio.sfx(Object.values(it.ev).some((v) => (v ?? 0) < 0) ? 'statDown' : 'statUp');
    } else {
      g.audio.sfx(it.mint || it.abilityChange || it.ivZero ? 'sparkle' : 'heal');
    }
    await this.say(r.text);
    this.finish(i);
  }

  /** レベルアップ: 能力の窓 → 覚えた技 → 覚えたい技 → 進化 */
  private async levelUpFlow(m: Monster, levels: LevelUpResult[], text: string): Promise<void> {
    const g = this.game;
    const name = displayName(m);
    this.shown.set(m, m.hp);
    await Promise.all([this.say(text), Promise.race([g.audio.jingle('levelup'), g.wait(240)])]);
    for (const lv of levels) {
      this.note = text;
      await this.push<void>((done) => new LevelStatsScene(g, lv.before, lv.after, () => done()));
      this.note = '';
      for (const mv of lv.learned) {
        g.audio.sfx('sparkle');
        await this.say(`${name}は あたらしく ${MOVES[mv]?.name ?? mv}を おぼえた！`);
      }
      for (const mv of lv.pending) await this.push<boolean>((done) => new LearnMoveScene(g, m, mv, done));
    }
    // 技を覚えたあとに確かめる（技で進化するものがあるため）
    const to = evolutionTarget(m, { level: true });
    if (to) await this.push<boolean>((done) => new EvolutionScene(g, m, to, done));
  }

  // ------------------------------------------------------------ 描画
  private prompt(): string {
    if (this.sub) return this.sub.title;
    if (this.swapFrom >= 0) return 'どこに いどうする？';
    const o = this.opts;
    if (o.prompt) return o.prompt;
    const it = o.item ? ITEMS[o.item] : undefined;
    switch (o.mode) {
      case 'item':
        if (it?.tmMove) return `${MOVES[it.tmMove]?.name ?? 'わざ'}を だれに おぼえさせる？`;
        return `${it?.name ?? 'どうぐ'}を だれに つかう？`;
      case 'give': return `${it?.name ?? 'どうぐ'}を だれに もたせる？`;
      case 'battle': return o.canCancel === false ? 'つぎに くりだす モンスターを えらんでください。' : 'だれと いれかえる？';
      default: return 'モンスターを えらんでください。';
    }
  }

  /** 道具を使う画面で、HP のかわりに出す札（わざのまきもの・進化の石） */
  private slotLabel(m: Monster): { text: string; color: string } | null {
    if (this.opts.mode !== 'item' || !this.opts.item) return null;
    const it = ITEMS[this.opts.item];
    if (it?.tmMove) {
      const c = tmCompat(m, it.tmMove);
      if (c === 'ok') return { text: 'おぼえられる', color: '#38a058' };
      if (c === 'known') return { text: 'おぼえている', color: '#8088a0' };
      return { text: 'おぼえられない', color: '#a85858' };
    }
    if (it?.evolve) {
      return evolutionTarget(m, { item: it.id }) ? { text: 'しんかできる', color: '#38a058' } : { text: 'しんかできない', color: '#a85858' };
    }
    return null;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawMenuBg(ctx, this.game.frame);
    for (let i = 0; i < 6; i++) this.drawSlot(ctx, i);
    if (this.note) {
      // メッセージの窓と 同じ見た目で 最後の 2 行を のこす
      drawWindow(ctx, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h);
      f.wrap(this.note, MSG_BOX.w - 40).slice(-2).forEach((line, i) => {
        f.draw(ctx, line, MSG_BOX.x + 20, MSG_BOX.y + 15 + i * 24, UI.text, UI.shadow);
      });
    } else {
      drawWindow(ctx, BOTTOM.x, BOTTOM.y, BOTTOM.w, BOTTOM.h);
      f.draw(ctx, this.prompt(), BOTTOM.x + 16, BOTTOM.y + 16, UI.text, UI.shadow);
      if (this.showBack) drawButton(ctx, f, this.swapFrom >= 0 ? 'やめる' : 'もどる', BACK_BTN);
    }
    if (this.sub) {
      const b = this.subBox();
      drawWindow(ctx, b.x, b.y, b.w, b.h);
      this.sub.items.forEach((it, i) => {
        const r = this.subRow(i);
        if (i === this.sub!.cursor) {
          fillRound(ctx, r.x, r.y + 1, r.w, r.h - 2, '#fff0c0', 2);
          drawCursor(ctx, b.x + 14, r.y + 6);
        }
        f.draw(ctx, it.label, b.x + 30, r.y + 6, UI.text, UI.shadow);
      });
    }
    // ドラッグ中の モンスター（指の位置）と、はなす先の枠
    const dr = this.dragging;
    if (dr) {
      const m = this.party[dr.from];
      const to = this.slotAt(dr.x, dr.y);
      if (to >= 0 && to !== dr.from) drawFrame(ctx, slotRect(to), '#40b060', 4);
      if (m) drawMonSprite(ctx, spriteOf(m), m.shiny, dr.x, dr.y + 36, 72, 0.92);
    }
  }

  private drawSlot(ctx: CanvasRenderingContext2D, i: number): void {
    const f = this.game.font;
    const r = slotRect(i);
    const m = this.party[i];
    if (!m) {
      fillRound(ctx, r.x, r.y, r.w, r.h, 'rgba(40,48,72,0.22)', 2);
      fillRound(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 'rgba(255,255,255,0.12)', 1);
      return;
    }
    const fainted = isFainted(m) && !m.egg;
    const sel = i === this.cursor;
    const active = this.opts.mode === 'battle' && i === this.opts.active;
    drawWindow(ctx, r.x, r.y, r.w, r.h);
    if (fainted) { ctx.fillStyle = 'rgba(200,72,72,0.16)'; ctx.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); }
    else if (active) { ctx.fillStyle = 'rgba(80,120,220,0.14)'; ctx.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); }
    if (this.swapFrom === i) drawFrame(ctx, r, '#40b060');
    else if (sel) drawFrame(ctx, r, Math.floor(this.t / 20) % 2 ? '#f8a030' : '#f8c050');
    if (this.dragging?.from === i) {
      // ドラッグ中の元の枠は うすく
      ctx.fillStyle = 'rgba(232,236,244,0.7)';
      ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
      return;
    }
    if (m.egg) { this.drawEggSlot(ctx, r, m, sel); return; }
    // 絵（選んでいると はねる。ひんしは うすく）
    const bob = sel && !fainted ? (Math.floor(this.t / 10) % 2) * -3 : 0;
    drawMonSprite(ctx, spriteOf(m), m.shiny, r.x + 52, r.y + 90 + bob, 80, fainted ? 0.4 : 1);
    if (m.item) drawItemMark(ctx, r.x + 80, r.y + 70);
    // 名前・レベル
    const tc = fainted ? UI.dim : active ? '#3050a8' : UI.text;
    f.draw(ctx, displayName(m), r.x + 100, r.y + 12, tc, UI.shadow);
    f.drawRight(ctx, `Lv${m.level}`, r.x + r.w - 14, r.y + 12, tc, UI.shadow);
    // HP（数字は バーといっしょに のびる）
    const max = maxHp(m);
    const hp = Math.round(this.shown.get(m) ?? m.hp);
    drawHpBar(ctx, f, r.x + 100, r.y + 44, r.w - 114, hp, max);
    const label = this.slotLabel(m);
    if (label) drawBadge(ctx, f, label.text, r.x + 100, r.y + 62, f.measure(label.text) + 12, label.color);
    else drawStatusBadge(ctx, f, m, r.x + 100, r.y + 62);
    f.drawRight(ctx, `${hp}/${max}`, r.x + r.w - 14, r.y + 64, tc, UI.shadow);
  }

  /** タマゴの 枠（絵と なまえと かえるまでの ようす。レベル・HP は 出さない） */
  private drawEggSlot(ctx: CanvasRenderingContext2D, r: Rect, m: Monster, sel: boolean): void {
    const f = this.game.font;
    const bob = sel ? (Math.floor(this.t / 10) % 2) * -3 : 0;
    drawMonSprite(ctx, spriteOf(m), false, r.x + 52, r.y + 90 + bob, 80);
    f.draw(ctx, displayName(m), r.x + 100, r.y + 12, UI.text, UI.shadow);
    f.draw(ctx, eggStageShort(m), r.x + 100, r.y + 44, UI.dim);
  }
}

// ============================================================ 技を 1 つ選ぶ

/** 技を 1 つ選ぶ（PP を回復する道具など）。check が理由を返す技は選べない（理由を出して選びなおし） */
export class MovePickScene extends Scene {
  private cursor = 0;
  private busy = false;

  constructor(game: Game, private mon: Monster, private prompt: string, private onPick: (k: number) => void,
    private check?: (k: number) => string | null) {
    super(game);
    this.overlay = true;
  }

  private box(): Rect {
    const h = 4 * 34 + 16;
    return { x: W - 6 - 360, y: MSG_BOX.y - h - 4, w: 360, h };
  }

  private row(k: number): Rect {
    const b = this.box();
    return { x: b.x + 8, y: b.y + 8 + k * 34, w: b.w - 16, h: 34 };
  }

  private done(k: number): void {
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.onPick(k);
  }

  update(): void {
    if (this.busy) return;
    const inp = this.game.input;
    const tap = inp.tap;
    const n = this.mon.moves.length;
    if (!n) { this.done(-1); return; }
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) this.game.audio.sfx('cursor');
    if (inp.pressed('b') || hitRect(tap, MSG_BACK)) { this.game.audio.sfx('cancel'); this.done(-1); return; }
    let chosen = inp.pressed('a') ? this.cursor : -1;
    for (let k = 0; k < n; k++) if (hitRect(tap, this.row(k))) { this.cursor = k; chosen = k; }
    if (chosen < 0) {
      if (tap && !hitRect(tap, this.box()) && !hitRect(tap, MSG_BOX)) { this.game.audio.sfx('cancel'); this.done(-1); }
      return;
    }
    const err = this.check?.(chosen) ?? null;
    if (err) {
      this.busy = true;
      this.game.scenes.push(new MessageScene(this.game, err, () => { this.busy = false; }));
      return;
    }
    this.game.audio.sfx('confirm');
    this.done(chosen);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawWindow(ctx, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h);
    f.draw(ctx, this.prompt, MSG_BOX.x + 20, MSG_BOX.y + 15, UI.text, UI.shadow);
    drawButton(ctx, f, 'もどる', MSG_BACK);
    const b = this.box();
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    this.mon.moves.forEach((s, k) => {
      const r = this.row(k);
      const mv = MOVES[s.id];
      if (k === this.cursor) {
        fillRound(ctx, r.x, r.y + 1, r.w, r.h - 2, '#fff0c0', 2);
        drawCursor(ctx, r.x + 4, r.y + 8, UI.accent);
      }
      if (mv) drawTypeBadge(ctx, f, mv.type, r.x + 16, r.y + 7);
      f.draw(ctx, mv?.name ?? s.id, r.x + 110, r.y + 8, UI.text, UI.shadow);
      const max = maxPp(s);
      f.drawRight(ctx, `${s.pp}/${max}`, r.x + r.w - 8, r.y + 8, s.pp < max ? '#d86020' : UI.text, UI.shadow);
    });
  }
}

// ============================================================ 性格を選ぶ（きまぐれミント）

const NAT_WIN: Rect = { x: 6, y: 6, w: W - 12, h: MSG_BOX.y - 12 };
const NAT_OK: Rect = { x: W - 18 - 150, y: 226, w: 150, h: 40 };

function natCell(i: number): Rect {
  return { x: 18 + (i % 5) * 122, y: 18 + Math.floor(i / 5) * 34, w: 118, h: 30 };
}

/** 25 の性格から 1 つ選ぶ。1 回目のタップで選び、もう一度タップ（または けってい）で決める */
export class NaturePickScene extends Scene {
  private cursor: number;

  constructor(game: Game, private mon: Monster, private onPick: (natureId: string | null) => void) {
    super(game);
    this.overlay = true;
    this.cursor = Math.max(0, NATURES.findIndex((n) => n.id === mon.nature));
  }

  private done(id: string | null): void {
    this.game.audio.sfx(id ? 'confirm' : 'cancel');
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.onPick(id);
  }

  update(): void {
    const inp = this.game.input;
    const tap = inp.tap;
    const n = NATURES.length;
    const prev = this.cursor;
    if (inp.repeat('right')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('left')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.repeat('down')) this.cursor = (this.cursor + 5) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 5) % n;
    if (prev !== this.cursor) this.game.audio.sfx('cursor');
    if (inp.pressed('b') || hitRect(tap, MSG_BACK)) { this.done(null); return; }
    if (inp.pressed('a') || hitRect(tap, NAT_OK)) { this.done(NATURES[this.cursor].id); return; }
    for (let i = 0; i < n; i++) {
      if (!hitRect(tap, natCell(i))) continue;
      if (this.cursor === i) this.done(NATURES[i].id);
      else { this.cursor = i; this.game.audio.sfx('cursor'); }
      return;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawWindow(ctx, NAT_WIN.x, NAT_WIN.y, NAT_WIN.w, NAT_WIN.h);
    NATURES.forEach((nat, i) => {
      const r = natCell(i);
      const cur = nat.id === this.mon.nature;
      if (i === this.cursor) {
        fillRound(ctx, r.x, r.y, r.w, r.h, '#f8a030', 2);
        fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, '#fff0c0', 1);
      } else {
        fillRound(ctx, r.x, r.y, r.w, r.h, cur ? '#b8c8f0' : UI.fillShade, 2);
      }
      f.drawCenter(ctx, nat.name, r.x + r.w / 2, r.y + 6, UI.text, UI.shadow);
    });
    // 選んでいる性格の補正
    const nat = NATURES[this.cursor];
    const y = 18 + 5 * 34 + 12;
    f.draw(ctx, nat.name, 24, y, UI.text, UI.shadow);
    let x = 24 + f.measure(nat.name) + 16;
    const eff = natureEffect(nat.id);
    if (eff) {
      f.draw(ctx, eff.up, x, y, UP_COLOR, UI.shadow);
      x += f.measure(eff.up) + 10;
      f.draw(ctx, eff.down, x, y, DOWN_COLOR, UI.shadow);
    } else f.draw(ctx, 'ほせい なし', x, y, UI.dim, UI.shadow);
    if (nat.id === this.mon.nature) f.draw(ctx, '（いまの せいかく）', 24, y + 26, UI.dim, UI.shadow);
    drawButton(ctx, f, 'けってい', NAT_OK, true);
    drawWindow(ctx, MSG_BOX.x, MSG_BOX.y, MSG_BOX.w, MSG_BOX.h);
    f.draw(ctx, `${displayName(this.mon)}の のうりょくの のびかたを`, MSG_BOX.x + 20, MSG_BOX.y + 15, UI.text, UI.shadow);
    f.draw(ctx, 'どの せいかくと おなじに する？', MSG_BOX.x + 20, MSG_BOX.y + 39, UI.text, UI.shadow);
    drawButton(ctx, f, 'もどる', MSG_BACK);
  }
}

// ============================================================ レベルアップの能力

/** レベルアップで上がった能力（1 回目は上がった量、2 回目は新しい値）。A・B・タップで進む */
export class LevelStatsScene extends Scene {
  private page = 0;

  constructor(game: Game, private before: Stats, private after: Stats, private onDone: () => void) {
    super(game);
    this.overlay = true;
  }

  private box(): Rect {
    return { x: W - 6 - 236, y: 6, w: 236, h: STAT_KEYS.length * 26 + 30 };
  }

  update(): void {
    const inp = this.game.input;
    if (!(inp.pressed('a') || inp.pressed('b') || inp.tap)) return;
    this.game.audio.sfx('cursor');
    if (this.page === 0) { this.page = 1; return; }
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.onDone();
  }

  render(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    const b = this.box();
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    STAT_KEYS.forEach((k, i) => {
      const y = b.y + 14 + i * 26;
      f.draw(ctx, STAT_NAMES[k], b.x + 18, y, UI.text, UI.shadow);
      if (this.page === 0) f.drawRight(ctx, `+${this.after[k] - this.before[k]}`, b.x + b.w - 34, y, '#d84838', UI.shadow);
      else f.drawRight(ctx, String(this.after[k]), b.x + b.w - 34, y, UI.text, UI.shadow);
    });
    drawNextArrow(ctx, b.x + b.w - 24, b.y + b.h - 18, this.game.frame);
  }
}
