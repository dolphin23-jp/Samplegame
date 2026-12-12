/**
 * 選択肢（はい／いいえ、店の品物などの縦のリスト）。メッセージの右上に出す。
 * 質問の文は MessageBox で出し、文が出きったら選択肢を出す。
 */
import { Scene, type Game } from '../engine/scene';
import { W } from '../engine/screen';
import { MessageBox, MSG_BOX } from './message';
import { drawCursor, drawWindow, hit, ROW_H, UI } from './window';

export class ChoiceScene extends Scene {
  private msg: MessageBox;
  private cursor = 0;
  private ready = false;

  constructor(game: Game, private text: string, private options: string[], private onPick: (i: number) => void, private cancel = true) {
    super(game);
    this.overlay = true;
    this.msg = new MessageBox(game);
    if (text) this.msg.show(text, true);
    else this.ready = true;
  }

  private box() {
    const f = this.game.font;
    const w = Math.max(96, ...this.options.map((o) => f.measure(o))) + 44;
    const visible = Math.min(this.options.length, 9);
    const h = visible * ROW_H + 16;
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
    const top = Math.max(0, Math.min(n - b.visible, this.cursor - b.visible + 1));
    let chosen = inp.pressed('a') ? this.cursor : -1;
    for (let i = 0; i < b.visible; i++) {
      if (hit(inp.tap, b.x, b.y + 8 + i * ROW_H, b.w, ROW_H)) chosen = top + i;
    }
    if (chosen >= 0) {
      g.audio.sfx('confirm');
      g.scenes.pop();
      this.onPick(chosen);
      return;
    }
    if (this.cancel && (inp.pressed('b') || (inp.tap && !hit(inp.tap, b.x, b.y, b.w, b.h)))) {
      g.audio.sfx('cancel');
      g.scenes.pop();
      this.onPick(-1);
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.text) this.msg.render(ctx);
    if (!this.ready) return;
    const b = this.box();
    drawWindow(ctx, b.x, b.y, b.w, b.h);
    const n = this.options.length;
    const top = Math.max(0, Math.min(n - b.visible, this.cursor - b.visible + 1));
    for (let i = 0; i < b.visible; i++) {
      const k = top + i;
      this.game.font.draw(ctx, this.options[k], b.x + 30, b.y + 9 + i * ROW_H, UI.text, UI.shadow);
      if (k === this.cursor) drawCursor(ctx, b.x + 14, b.y + 9 + i * ROW_H);
    }
  }
}
