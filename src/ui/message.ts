/**
 * 会話・メッセージウィンドウ。1 文字ずつ表示し、A（または画面のどこかをタップ）で次へ進む。
 * 画面を押しつづけると早送り（文字を すぐに出し、ページも どんどん進める）。
 * 単独のシーンとしても、バトル画面などに埋め込む部品としても使える。
 */
import { H, W } from '../engine/screen';
import { Scene, type Game } from '../engine/scene';
import { drawNextArrow, drawWindow, UI } from './window';

export const MSG_BOX = { x: 4, y: H - 76, w: W - 8, h: 72 };
/** メッセージの行送り（ドット） */
const MSG_LINE = 24;
/** 押しつづけて早送りになるまで（ミリ秒） */
const HOLD_MS = 300;
/** 早送りのとき 1 ページを見せる フレーム数 */
const HOLD_PAGE = 7;

/**
 * 早送りに使う「押しかた」の番号。メッセージが出ているあいだに押した指だけで早送りする
 * （フィールドで歩くために押していた指で、急に会話が とばされないように）。会話が続けば次の窓にも引きつぐ。
 */
let holdPress = -1;

export class MessageBox {
  private pages: string[][] = [];
  private page = 0;
  private shown = 0;
  private waitFrames = 0;
  done = true;
  /** true なら最後のページで入力を待たずに完了扱いにする（選択肢の前置きなど） */
  autoClose = false;

  constructor(private game: Game, private box = MSG_BOX) {}

  show(text: string, autoClose = false): void {
    const lines = this.game.font.wrap(text, this.box.w - 40);
    this.pages = [];
    for (let i = 0; i < lines.length; i += 2) this.pages.push(lines.slice(i, i + 2));
    this.page = 0;
    this.shown = 0;
    this.done = false;
    this.autoClose = autoClose;
  }

  private get pageText(): string {
    return (this.pages[this.page] ?? []).join('\n');
  }

  private get speed(): number {
    return [1, 2, 4, 999][this.game.save.settings.textSpeed] ?? 2;
  }

  /** 画面を押しつづけて早送りしている */
  get holding(): boolean {
    const p = this.game.input.pointer;
    return p.down && p.press === holdPress && p.ms >= HOLD_MS;
  }

  update(): void {
    if (this.done) return;
    const total = [...this.pageText].length;
    const g = this.game;
    const p = g.input.pointer;
    if (g.input.gestures.some((e) => e.kind === 'down')) holdPress = p.press;
    const hold = this.holding;
    // 早送りした指は はなしても タップにしない（次の画面を押してしまわないように）
    if (hold) g.input.claimLong();
    const advance = g.input.pressed('a') || g.input.pressed('b') || !!g.input.tap;
    if (this.shown < total) {
      if (this.waitFrames > 0 && !hold) { this.waitFrames--; return; }
      this.shown = Math.min(total, this.shown + this.speed);
      if (advance || hold || g.input.down('b')) { this.shown = total; if (hold) this.waitFrames = HOLD_PAGE; }
      return;
    }
    const last = this.page >= this.pages.length - 1;
    if (last && this.autoClose) { this.done = true; return; }
    if (hold && this.waitFrames > 0) { this.waitFrames--; return; }
    if (advance || hold) {
      if (!hold) g.audio.sfx('cursor');
      if (last) this.done = true;
      else { this.page++; this.shown = 0; }
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.done && !this.autoClose) return;
    const { x, y, w, h } = this.box;
    drawWindow(ctx, x, y, w, h);
    const text = [...this.pageText].slice(0, this.shown).join('');
    text.split('\n').forEach((line, i) => {
      this.game.font.draw(ctx, line, x + 20, y + 15 + i * MSG_LINE, UI.text, UI.shadow);
    });
    const total = [...this.pageText].length;
    if (this.shown >= total && !this.autoClose) drawNextArrow(ctx, x + w - 26, y + h - 20, this.game.frame);
  }

  get waitingLast(): boolean {
    return this.shown >= [...this.pageText].length && this.page >= this.pages.length - 1;
  }
}

/** メッセージを表示して、読み終わったら閉じるシーン */
export class MessageScene extends Scene {
  private box: MessageBox;
  constructor(game: Game, text: string, private onDone?: () => void, private speaker?: string) {
    super(game);
    this.overlay = true;
    this.box = new MessageBox(game);
    this.box.show(text);
  }
  update(): void {
    this.box.update();
    if (this.box.done) {
      this.game.scenes.pop();
      this.onDone?.();
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    if (this.speaker) drawSpeaker(ctx, this.game, this.speaker);
    this.box.render(ctx);
  }
}

/** 話している人の名前（メッセージ欄の左上に小さな札） */
export function drawSpeaker(ctx: CanvasRenderingContext2D, game: Game, name: string): void {
  const w = game.font.measure(name) + 28;
  drawWindow(ctx, MSG_BOX.x + 8, MSG_BOX.y - 30, w, 34);
  game.font.draw(ctx, name, MSG_BOX.x + 22, MSG_BOX.y - 21, UI.accent, UI.shadow);
}
