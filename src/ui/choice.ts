/**
 * 選択肢（はい／いいえ、店の品物などの縦のリスト）。メッセージの右上に出す。
 * 質問の文は MessageBox で出し、文が出きったら選択肢を出す。
 * タップで えらび、えらんでいる行を もう一度タップで けってい。窓の外のタップは「やめる」（cancel のとき）。
 */
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { MessageBox, MSG_BOX } from './message';
import { drawCursor, drawWindow, MENU_ROW, selectOrConfirm, UI } from './window';

/** 一度に見せる行の数（メッセージの窓に重ならないように） */
const MAX_VISIBLE = 8;

export class ChoiceScene extends Scene {
  private msg: MessageBox;
  private cursor = 0;
  private ready = false;

  /** start: はじめの カーソルの 位置（省略は 0） */
  constructor(game: Game, private text: string, private options: string[], private onPick: (i: number) => void, private cancel = true, start = 0) {
    super(game);
    this.overlay = true;
    this.cursor = Math.max(0, Math.min(options.length - 1, start));
    this.msg = new MessageBox(game);
    if (text) this.msg.show(text, true);
    else this.ready = true;
  }

  private box() {
    const f = this.game.font;
    const w = Math.max(96, ...this.options.map((o) => f.measure(o))) + 44;
    const visible = Math.min(this.options.length, MAX_VISIBLE);
    const h = visible * MENU_ROW + 16;
    return { x: W - w - 6, y: Math.max(4, MSG_BOX.y - h - 2), w, h, visible };
  }

  update(): void {
    const g = this.game;
    const inp = g.input;
    if (!this.ready) {
      this.msg.update();
      if (this.msg.done || this.msg.waitingLast) this.ready = true;
      return;
    }
    const n = this.options.length;
    const prev = this.cursor;
    if (inp.repeat('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.repeat('up')) this.cursor = (this.cursor + n - 1) % n;
    if (prev !== this.cursor) g.audio.sfx('cursor');
    const b = this.box();
    const top = this.topRow();
    if (inp.pressed('a')) { this.pick(this.cursor); return; }
    if (this.cancel && inp.pressed('b')) { this.cancelPick(); return; }
    const hits = g.hits;
    // 問いの文の窓のタップは なにもしない（文を送るつもりで「やめる」に ならないように）
    if (this.text) hits.add('choice:msg', MSG_BOX, { highlight: false, tap: () => undefined });
    hits.add('choice:box', b, { highlight: false, tap: () => undefined });
    for (let i = 0; i < b.visible; i++) {
      const k = top + i;
      hits.add(`choice:${k}`, { x: b.x + 4, y: b.y + 8 + i * MENU_ROW, w: b.w - 8, h: MENU_ROW }, {
        tap: () => selectOrConfirm(g, k, this.cursor, (j) => { this.cursor = j; }, (j) => this.pick(j)),
      });
    }
    hits.dispatch(inp, () => { if (this.cancel) this.cancelPick(); });
  }

  private topRow(): number {
    const n = this.options.length;
    const b = this.box();
    return Math.max(0, Math.min(n - b.visible, this.cursor - b.visible + 1));
  }

  private pick(i: number): void {
    if (this.game.scenes.top !== this) return;
    this.game.audio.sfx('confirm');
    this.game.scenes.pop();
    this.onPick(i);
  }

  private cancelPick(): void {
    if (this.game.scenes.top !== this) return;
    this.game.audio.sfx('cancel');
    this.game.scenes.pop();
    this.onPick(-1);
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.text) this.msg.render(ctx);
    if (!this.ready) return;
    const b = this.box();
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    const top = this.topRow();
    for (let i = 0; i < b.visible; i++) {
      const k = top + i;
      const y = b.y + 8 + i * MENU_ROW + 6;
      this.game.font.draw(ctx, this.options[k], b.x + 30, y, UI.text, UI.shadow);
      if (k === this.cursor) drawCursor(ctx, b.x + 14, y);
    }
  }
}
