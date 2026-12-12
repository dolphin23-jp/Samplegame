/**
 * 新しい技を覚える（レベルアップ・わざのまきもの・進化のあと）。戦闘中にも上に重ねて使う。
 * 技が 4 つのときは、忘れさせる技を一覧から選ぶ（タップでも ボタンでも）。
 */
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { MOVES } from '../data/moves';
import { displayName, maxPp, slotFor, type Monster } from '../game/monster';
import { ChoiceScene } from './choice';
import { MessageBox, MSG_BOX } from './message';
import { drawButton, drawMoveDetail, drawTypeBadge, fillRound, hitRect, TYPE_BADGE_W, type Rect } from './summary';
import { drawCursor, drawWindow, UI } from './window';

const LIST: Rect = { x: 4, y: 4, w: 318, h: MSG_BOX.y - 8 };
const DETAIL: Rect = { x: 326, y: 4, w: W - 330, h: MSG_BOX.y - 8 };
const ROW = 46;
/** 一覧の 1 行（0〜3 が覚えている技、4 が新しい技） */
function rowRect(k: number): Rect {
  return { x: LIST.x + 8, y: LIST.y + 10 + k * ROW + (k === 4 ? 12 : 0), w: LIST.w - 16, h: ROW - 4 };
}
const FORGET_BTN: Rect = { x: DETAIL.x + 14, y: DETAIL.y + DETAIL.h - 54, w: DETAIL.w - 28, h: 40 };
const CANCEL_BTN: Rect = { x: MSG_BOX.x + MSG_BOX.w - 120, y: MSG_BOX.y + 18, w: 106, h: 36 };

export class LearnMoveScene extends Scene {
  private msg: MessageBox;
  private mode: 'msg' | 'list' = 'msg';
  private cursor = 0;
  private picked: ((k: number) => void) | null = null;
  private waiters: { until: () => boolean; resolve: () => void }[] = [];
  private finished = false;

  constructor(game: Game, private mon: Monster, private moveId: string, private onDone: (learned: boolean) => void) {
    super(game);
    this.overlay = true;
    this.msg = new MessageBox(game);
  }

  enter(): void {
    void this.run().catch((e) => {
      console.error('わざを おぼえる処理でエラー', e);
      this.finish(false);
    });
  }

  // ------------------------------------------------------------ 流れ
  private async run(): Promise<void> {
    const m = this.mon;
    const mv = MOVES[this.moveId];
    const name = displayName(m);
    if (!mv || m.moves.some((s) => s.id === this.moveId)) { this.finish(false); return; }
    if (m.moves.length < 4) {
      m.moves.push(slotFor(this.moveId));
      this.game.audio.sfx('sparkle');
      await this.say(`${name}は あたらしく ${mv.name}を おぼえた！`);
      this.finish(true);
      return;
    }
    await this.say(`${name}は あたらしく ${mv.name}を おぼえたい……`);
    await this.say('しかし わざを 4つ おぼえるのが せいいっぱいだ！');
    let forget = await this.ask(`${mv.name}の かわりに\nほかの わざを わすれさせますか？`);
    for (;;) {
      if (forget) {
        const k = await this.pickForget();
        if (k >= 0 && k < 4) {
          const old = MOVES[m.moves[k].id]?.name ?? 'わざ';
          this.game.audio.sfx('bump');
          await this.say('1 2の…… ポカン！');
          await this.say(`${name}は ${old}の つかいかたを\nきれいに わすれた！`);
          await this.say('そして……');
          m.moves[k] = slotFor(this.moveId);
          this.game.audio.sfx('sparkle');
          await this.say(`${name}は あたらしく ${mv.name}を おぼえた！`);
          this.finish(true);
          return;
        }
      }
      if (await this.ask(`${mv.name}を おぼえるのを\nあきらめますか？`)) {
        await this.say(`${name}は ${mv.name}を\nおぼえずに おわった！`);
        this.finish(false);
        return;
      }
      forget = true; // いいえ → わざの一覧へ戻る
    }
  }

  private finish(learned: boolean): void {
    if (this.finished) return;
    this.finished = true;
    if (this.game.scenes.top === this) this.game.scenes.pop();
    this.onDone(learned);
  }

  private until(cond: () => boolean): Promise<void> {
    return new Promise((resolve) => this.waiters.push({ until: cond, resolve }));
  }

  private say(text: string): Promise<void> {
    this.mode = 'msg';
    this.msg.show(text);
    return this.until(() => this.msg.done);
  }

  private ask(text: string): Promise<boolean> {
    this.mode = 'msg';
    // 自分のメッセージ欄は隠して、選択肢の画面（ChoiceScene）の欄だけを見せる
    this.msg.done = true;
    this.msg.autoClose = false;
    return new Promise((resolve) => {
      this.game.scenes.push(new ChoiceScene(this.game, text, ['はい', 'いいえ'], (i) => resolve(i === 0)));
    });
  }

  /** 忘れさせる技を選ぶ（0〜3）。新しい技（4）を選ぶと あきらめる確認へ */
  private pickForget(): Promise<number> {
    this.mode = 'list';
    this.cursor = 0;
    this.msg.show('どの わざを わすれさせる？', true);
    return new Promise((resolve) => { this.picked = resolve; });
  }

  private pick(k: number): void {
    const cb = this.picked;
    if (!cb) return;
    this.game.audio.sfx(k === 4 ? 'cancel' : 'confirm');
    this.picked = null;
    this.mode = 'msg';
    cb(k);
  }

  // ------------------------------------------------------------ 入力
  update(): void {
    this.msg.update();
    if (this.mode === 'list' && this.picked) this.updateList();
    for (const w of [...this.waiters]) {
      if (w.until()) {
        this.waiters.splice(this.waiters.indexOf(w), 1);
        w.resolve();
      }
    }
  }

  private updateList(): void {
    const inp = this.game.input;
    const tap = inp.tap;
    const prev = this.cursor;
    if (inp.repeat('up')) this.cursor = (this.cursor + 4) % 5;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % 5;
    if (prev !== this.cursor) this.game.audio.sfx('cursor');
    for (let k = 0; k < 5; k++) {
      if (!hitRect(tap, rowRect(k))) continue;
      // 1 回目のタップで選び（説明を出す）、もう一度タップで決定
      if (this.cursor === k) this.pick(k);
      else { this.cursor = k; this.game.audio.sfx('cursor'); }
      return;
    }
    if (inp.pressed('a') || hitRect(tap, FORGET_BTN)) { this.pick(this.cursor); return; }
    if (inp.pressed('b') || hitRect(tap, CANCEL_BTN)) this.pick(4);
  }

  // ------------------------------------------------------------ 描画
  render(ctx: CanvasRenderingContext2D): void {
    if (this.mode === 'list') this.drawList(ctx);
    this.msg.render(ctx);
    if (this.mode === 'list') drawButton(ctx, this.game.font, 'やめる', CANCEL_BTN);
  }

  private drawList(ctx: CanvasRenderingContext2D): void {
    const f = this.game.font;
    drawWindow(ctx, LIST.x, LIST.y, LIST.w, LIST.h);
    const ids = [...this.mon.moves.map((s) => s.id), this.moveId];
    ids.forEach((id, k) => {
      const r = rowRect(k);
      const mv = MOVES[id];
      if (k === 4) {
        ctx.fillStyle = UI.fillShade;
        ctx.fillRect(r.x + 4, r.y - 8, r.w - 8, 2);
        fillRound(ctx, r.x, r.y, r.w, r.h, '#e0f4e0', 2);
      }
      if (k === this.cursor) {
        fillRound(ctx, r.x, r.y, r.w, r.h, '#f8e0a0', 2);
        fillRound(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, '#fff6d8', 1);
        drawCursor(ctx, r.x + 4, r.y + 12, UI.accent);
      }
      if (mv) drawTypeBadge(ctx, f, mv.type, r.x + 16, r.y + 11);
      f.draw(ctx, mv?.name ?? id, r.x + 20 + TYPE_BADGE_W, r.y + 12, k === 4 ? '#287838' : UI.text, UI.shadow);
      const slot = k < 4 ? this.mon.moves[k] : slotFor(id);
      f.drawRight(ctx, `${slot.pp}/${maxPp(slot)}`, r.x + r.w - 8, r.y + 12, UI.text, UI.shadow);
    });
    // 選んでいる技の説明
    drawWindow(ctx, DETAIL.x, DETAIL.y, DETAIL.w, DETAIL.h);
    const id = ids[this.cursor];
    const mv = MOVES[id];
    if (mv) {
      f.draw(ctx, this.cursor === 4 ? 'あたらしい わざ' : 'おぼえている わざ', DETAIL.x + 14, DETAIL.y + 12, '#5868a8', UI.shadow);
      f.draw(ctx, mv.name, DETAIL.x + 14, DETAIL.y + 36, UI.text, UI.shadow);
      const slot = this.cursor < 4 ? this.mon.moves[this.cursor] : slotFor(id);
      drawMoveDetail(ctx, f, id, DETAIL.x + 14, DETAIL.y + 62, DETAIL.w - 28, 4, { cur: slot.pp, max: maxPp(slot) });
    }
    drawButton(ctx, f, this.cursor === 4 ? 'おぼえるのを あきらめる' : 'この わざを わすれさせる', FORGET_BTN, true);
  }
}
